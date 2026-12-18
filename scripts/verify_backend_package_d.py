#!/usr/bin/env python3
"""
Offline regression suite for Nur Pazar FastAPI backend (Audit Package D).
Uses ASGI TestClient / direct async calls with local temp DB — ZERO live network calls.
"""
from __future__ import annotations

import asyncio
import os
import sys
import tempfile
from pathlib import Path

# Isolate local snapshot & disable GitHub sync during offline tests
os.environ["NUR_GITHUB_PAT"] = ""
os.environ["NUR_DB_REPO"] = ""
os.environ["NUR_LOCAL_DB_PATH"] = str(Path(tempfile.gettempdir()) / "nur_pkg_d_test_db.json")
os.environ.pop("NUR_TRUST_PROXY", None)

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

import importlib.util
import types

if importlib.util.find_spec("httpx") is None:
    _httpx_stub = types.ModuleType("httpx")

    class _DummyAsyncClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

        async def post(self, *args, **kwargs):
            return types.SimpleNamespace(status_code=200, text="ok")

    _httpx_stub.AsyncClient = _DummyAsyncClient  # type: ignore[attr-defined]
    sys.modules["httpx"] = _httpx_stub

from fastapi import HTTPException  # noqa: E402
from starlette.requests import Request  # noqa: E402
from backend import server  # noqa: E402


def make_req(client_host: str = "198.51.100.10", headers: dict[str, str] | None = None) -> Request:
    raw_headers = [(k.lower().encode(), v.encode()) for k, v in (headers or {}).items()]
    scope = {
        "type": "http",
        "method": "POST",
        "path": "/api/orders",
        "headers": raw_headers,
        "client": (client_host, 12345),
    }
    return Request(scope)


async def run() -> None:
    # Reset clean store state
    server.STORE.data = server.default_snapshot()
    server.STORE.data["productOverrides"]["al-rehab-choco-musk"] = {"stockQty": 2, "inStock": True}
    server.STORE.data["productOverrides"]["al-rehab-blue"] = {"hidden": True}

    # 1. Server-side authoritative pricing ignores tampered client priceEur (0.01) & forces source="storefront"
    payload = server.OrderCreateIn(
        orderNumber="#NUR-777001",
        customer=server.CustomerIn(
            name="Тест Клиент",
            phone="0888123456",
            city="Варна",
            office="Еконт Варна Център",
        ),
        items=[
            server.OrderItemIn(
                productId="al-rehab-choco-musk",
                name="Fake Name",
                priceEur=0.01,  # tampered!
                qty=2,
            )
        ],
        source="admin_demo",  # tampered! must be forced to "storefront"
    )
    res = await server.api_create_order(payload, make_req())
    order = res["order"]
    assert order["source"] == "storefront", f"Public order must force storefront source, got {order['source']}"
    assert order["items"][0]["priceEur"] == 9.0, f"Server must enforce authoritative 9.0 EUR price, got {order['items'][0]['priceEur']}"
    assert order["itemsSubtotalEur"] == 18.0
    assert order["discountEur"] == 2.0
    assert order["subtotalEur"] == 16.0
    assert server.STORE.data["productOverrides"]["al-rehab-choco-musk"]["stockQty"] == 0
    assert server.STORE.data["productOverrides"]["al-rehab-choco-musk"]["inStock"] is False
    print("  [OK] 1. Public POST /api/orders enforces server-side price, storefront source, and stock deduction")

    # 2. Idempotent retry with same orderNumber & phone returns existing order without failing or duplicating
    retry_res = await server.api_create_order(payload, make_req())
    assert retry_res.get("idempotent") is True
    assert len(server.STORE.data["orders"]) == 1
    print("  [OK] 2. Order retry with same orderNumber & phone is idempotent (no duplicate order)")

    # 3. Out-of-stock order (stockQty now 0) MUST fail with HTTP 409
    oos_payload = server.OrderCreateIn(
        orderNumber="#NUR-777002",
        customer=server.CustomerIn(name="Втори Клиент", phone="0888999888", city="София", office="Еконт София"),
        items=[server.OrderItemIn(productId="al-rehab-choco-musk", name="Choco", priceEur=9.0, qty=1)],
    )
    try:
        await server.api_create_order(oos_payload, make_req())
        raise AssertionError("Expected 409 for out-of-stock item")
    except HTTPException as exc:
        assert exc.status_code == 409, f"Expected 409, got {exc.status_code}"

    # Hidden product MUST fail with HTTP 400
    hidden_payload = server.OrderCreateIn(
        orderNumber="#NUR-777003",
        customer=server.CustomerIn(name="Трети Клиент", phone="0888777666", city="София", office="Еконт София"),
        items=[server.OrderItemIn(productId="al-rehab-blue", name="Blue", priceEur=9.0, qty=1)],
    )
    try:
        await server.api_create_order(hidden_payload, make_req())
        raise AssertionError("Expected 400 for hidden product")
    except HTTPException as exc:
        assert exc.status_code == 400, f"Expected 400, got {exc.status_code}"
    print("  [OK] 3. Out-of-stock (409) and hidden/unknown (400) items rejected cleanly")

    # 4. Override stockQty=0 with inStock=True MUST keep inStock=False
    ov_res = await server.api_admin_override_product(
        "al-rehab-white-musk",
        server.ProductOverrideIn(stockQty=0, inStock=True),
    )
    assert ov_res["productOverrides"]["al-rehab-white-musk"]["stockQty"] == 0
    assert ov_res["productOverrides"]["al-rehab-white-musk"]["inStock"] is False
    print("  [OK] 4. Override invariant stockQty==0 enforces inStock==False")

    # 5. Invalid Telegram bot token rejected with HTTP 400
    try:
        await server.api_admin_update_settings(server.AdminSettingsIn(telegramBotToken="not-a-valid-token"))
        raise AssertionError("Expected 400 for malformed Telegram bot token")
    except HTTPException as exc:
        assert exc.status_code == 400
    print("  [OK] 5. Malformed Telegram bot token rejected")

    # 6. X-Forwarded-For ignored when TRUST_PROXY_HEADERS is False, /admin redirects 307, IndexNow key whitelisted
    spoof_req = make_req("203.0.113.5", headers={"X-Forwarded-For": "1.2.3.4"})
    assert server.get_client_ip(spoof_req) == "203.0.113.5", "X-Forwarded-For must be ignored unless NUR_TRUST_PROXY=1"
    admin_resp = await server.serve_admin_short()
    assert admin_resp.status_code == 307 and admin_resp.headers["location"] == "/admin.html"
    assert "e4c9a71b8f2d4e609c3a5b1d7f8e2c40.txt" in server.ALLOWED_STATIC_FILES
    print("  [OK] 6. Proxy IP spoofing blocked, /admin redirects 307, IndexNow key file whitelisted")

    print("\nALL 6 NUR PAZAR BACKEND PACKAGE D TESTS PASSED!")


if __name__ == "__main__":
    asyncio.run(run())
