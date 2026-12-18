"""
НУР ПАЗАР — Cloud Order & Admin API Server
Persists all customer orders, product overrides/additions, and salted PBKDF2 admin
credentials to a private GitHub repository snapshot while serving instant responses
from memory + local cache.
"""

from __future__ import annotations

import asyncio
import base64
import hashlib
import hmac
import json
import logging
import os
import random
import re
import secrets
import time
from contextlib import asynccontextmanager
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Literal, Optional
from zoneinfo import ZoneInfo

import httpx
from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, PlainTextResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("nur_pazar")

ROOT_DIR = Path(__file__).resolve().parent.parent
LOCAL_CACHE_PATH = Path(os.environ.get("NUR_LOCAL_DB_PATH", "/tmp/nur_db_snapshot.json"))
GITHUB_PAT = os.environ.get("NUR_GITHUB_PAT", "").strip()
GITHUB_DB_REPO = os.environ.get("NUR_DB_REPO", "orhanislam/nur-parfums-db").strip()
GITHUB_DB_FILE = "db_snapshot.json"
TRUST_PROXY_HEADERS = os.environ.get("NUR_TRUST_PROXY", "").strip().lower() in ("1", "true", "yes")
SOFIA_TZ = ZoneInfo("Europe/Sofia")
BGN_PER_EUR = 1.95583

# Authoritative built-in storefront catalog prices (matches app.js DEFAULT_PRODUCTS & build_seo.py)
DEFAULT_CATALOG_PRODUCTS: Dict[str, Dict[str, Any]] = {
    "al-rehab-choco-musk": {"name": "Al-Rehab Choco Musk (Шоко Муск)", "priceEur": 9.0, "type": "perfume"},
    "al-rehab-musk-al-madinah": {"name": "Al-Rehab Musk Al Madinah (Муск Ал Медина)", "priceEur": 9.0, "type": "perfume"},
    "al-rehab-white-musk": {"name": "Al-Rehab White Musk (Бял Муск)", "priceEur": 9.0, "type": "perfume"},
    "al-rehab-zahrat-hawaii": {"name": "Al-Rehab Zahrat Hawaii (Захрат Хавай)", "priceEur": 9.0, "type": "perfume"},
    "al-rehab-diala": {"name": "Al-Rehab Diala (Диала)", "priceEur": 9.0, "type": "perfume"},
    "al-rehab-strovolos": {"name": "Al-Rehab Strovolos (Струволос)", "priceEur": 9.0, "type": "perfume"},
    "al-rehab-diwan": {"name": "Al-Rehab Diwan (Диван)", "priceEur": 9.0, "type": "perfume"},
    "al-rehab-blue": {"name": "Al-Rehab Blue (Блу Ал-Рехаб)", "priceEur": 9.0, "type": "perfume"},
    "rug-cream-copper-gold": {
        "name": "Кадифен Килим (Сеждаде) с Противоплъзгаща Основа",
        "priceEur": 14.0,
        "type": "rug",
    },
}

TELEGRAM_BOT_TOKEN_RE = re.compile(r"^\d+:[A-Za-z0-9_-]{20,}$")

OrderStatus = Literal["new", "confirmed", "shipped", "delivered", "cancelled"]

STATUS_LABELS: Dict[str, str] = {
    "new": "Нова",
    "confirmed": "Потвърдена",
    "shipped": "Изпратена",
    "delivered": "Доставена",
    "cancelled": "Отказана",
}


def now_sofia() -> datetime:
    return datetime.now(SOFIA_TZ)


def format_bg_datetime(dt: Optional[datetime] = None) -> str:
    d = dt or now_sofia()
    return d.strftime("%d.%m.%Y г., %H:%M")


def default_snapshot() -> Dict[str, Any]:
    init_pw = os.environ.get("NUR_INIT_ADMIN_PASSWORD", "NurAdmin2026!")
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", init_pw.encode("utf-8"), salt.encode("utf-8"), 200_000).hex()
    return {
        "version": 1,
        "auth": {
            "salt": salt,
            "passwordHash": dk,
            "iterations": 200_000,
            "tokenSecret": secrets.token_hex(32),
            "passwordChangedAt": None,
            "isDefaultPassword": True,
        },
        "orders": [],
        "customProducts": [],
        "productOverrides": {},
        "catalogSettings": {
            "stockDisplayMode": "exact",
            "lowStockThreshold": 3,
        },
        "settings": {
            "telegramBotToken": "",
            "telegramChatId": "",
            "storePhone": "",
        },
    }


class StoreState:
    def __init__(self) -> None:
        self.data: Dict[str, Any] = default_snapshot()
        self.remote_sha: Optional[str] = None
        self.sync_lock = asyncio.Lock()
        self.pending_sync = False
        self.last_synced_at: Optional[str] = None
        self.last_sync_error: Optional[str] = None
        self.login_attempts: Dict[str, List[float]] = {}
        self.order_attempts: Dict[str, List[float]] = {}

    def save_local(self) -> None:
        tmp_path: Optional[Path] = None
        try:
            LOCAL_CACHE_PATH.parent.mkdir(parents=True, exist_ok=True)
            tmp_path = LOCAL_CACHE_PATH.parent / f"{LOCAL_CACHE_PATH.name}.{os.getpid()}.{secrets.token_hex(4)}.tmp"
            tmp_path.write_text(json.dumps(self.data, ensure_ascii=False, indent=2), encoding="utf-8")
            tmp_path.replace(LOCAL_CACHE_PATH)
        except Exception as exc:
            logger.warning("Local cache write failed: %s", exc)
            if tmp_path is not None and tmp_path.exists():
                try:
                    tmp_path.unlink()
                except Exception:
                    pass

    def load_local(self) -> bool:
        if not LOCAL_CACHE_PATH.exists():
            return False
        try:
            loaded = json.loads(LOCAL_CACHE_PATH.read_text(encoding="utf-8"))
            if isinstance(loaded, dict) and "orders" in loaded and "auth" in loaded:
                self._merge_loaded(loaded)
                return True
        except Exception as exc:
            logger.warning("Local cache load failed: %s", exc)
        return False

    def _merge_loaded(self, loaded: Dict[str, Any]) -> None:
        base = default_snapshot()
        base.update(loaded)
        base.setdefault("orders", [])
        base.setdefault("customProducts", [])
        base.setdefault("productOverrides", {})
        base.setdefault("catalogSettings", {"stockDisplayMode": "exact", "lowStockThreshold": 3})
        base.setdefault("settings", {"telegramBotToken": "", "telegramChatId": "", "storePhone": ""})
        self.data = base

    async def load_from_github(self) -> bool:
        if not GITHUB_PAT or not GITHUB_DB_REPO:
            logger.info("No GITHUB_PAT configured; running with local snapshot storage.")
            return self.load_local()

        headers = {
            "Authorization": f"Bearer {GITHUB_PAT}",
            "Accept": "application/vnd.github+json",
            "User-Agent": "nur-pazar-server",
        }
        url = f"https://api.github.com/repos/{GITHUB_DB_REPO}/contents/{GITHUB_DB_FILE}"
        needs_init_sync = False
        async with self.sync_lock:
            try:
                async with httpx.AsyncClient(timeout=15.0) as client:
                    resp = await client.get(url, headers=headers)
                    if resp.status_code == 404:
                        logger.info("Remote db_snapshot.json not found yet; creating initial snapshot.")
                        self.load_local()
                        needs_init_sync = True
                    else:
                        resp.raise_for_status()
                        body = resp.json()
                        self.remote_sha = body.get("sha")
                        b64_text = (body.get("content") or "").replace("\n", "")
                        if b64_text:
                            raw_bytes = base64.b64decode(b64_text)
                        elif body.get("git_url"):
                            blob_resp = await client.get(body["git_url"], headers=headers)
                            blob_resp.raise_for_status()
                            blob_b64 = (blob_resp.json().get("content") or "").replace("\n", "")
                            raw_bytes = base64.b64decode(blob_b64)
                        else:
                            raise RuntimeError("Empty content in GitHub response")

                        loaded = json.loads(raw_bytes.decode("utf-8"))
                        self._merge_loaded(loaded)
                        self.save_local()
                        self.last_synced_at = format_bg_datetime()
                        self.last_sync_error = None
                        logger.info(
                            "Loaded %d orders and %d custom products from private repo %s.",
                            len(self.data.get("orders", [])),
                            len(self.data.get("customProducts", [])),
                            GITHUB_DB_REPO,
                        )
                        return True
            except Exception as exc:
                self.last_sync_error = str(exc)
                logger.error("Failed loading remote snapshot: %s", exc)
                return self.load_local()

        if needs_init_sync:
            await self.sync_to_github("chore: initialize db_snapshot.json")
            return True
        return False

    def _merge_remote_conflict(self, remote: Dict[str, Any]) -> None:
        """Merge remote snapshot changes into local state on 409/422 conflict without dropping orders."""
        if not isinstance(remote, dict):
            return
        local_orders = self.data.setdefault("orders", [])
        seen_ids = {
            (o.get("id") or o.get("orderNumber"))
            for o in local_orders
            if isinstance(o, dict)
        }
        for ro in remote.get("orders") or []:
            if not isinstance(ro, dict):
                continue
            key = ro.get("id") or ro.get("orderNumber")
            if key and key not in seen_ids:
                local_orders.append(ro)
                seen_ids.add(key)
        local_orders.sort(key=lambda x: str(x.get("createdAtIso") or ""), reverse=True)

        # Preserve any remote-only overrides or custom products not touched locally
        local_ov = self.data.setdefault("productOverrides", {})
        for pid, ov in (remote.get("productOverrides") or {}).items():
            if pid not in local_ov and isinstance(ov, dict):
                local_ov[pid] = ov

        local_customs = self.data.setdefault("customProducts", [])
        local_custom_ids = {p.get("id") for p in local_customs if isinstance(p, dict)}
        for rcp in remote.get("customProducts") or []:
            if isinstance(rcp, dict) and rcp.get("id") and rcp["id"] not in local_custom_ids:
                local_customs.append(rcp)
                local_custom_ids.add(rcp["id"])

    async def sync_to_github(self, commit_msg: str = "chore: sync Nur Pazar store state") -> None:
        self.save_local()
        if not GITHUB_PAT or not GITHUB_DB_REPO:
            return

        async with self.sync_lock:
            headers = {
                "Authorization": f"Bearer {GITHUB_PAT}",
                "Accept": "application/vnd.github+json",
                "User-Agent": "nur-pazar-server",
            }
            url = f"https://api.github.com/repos/{GITHUB_DB_REPO}/contents/{GITHUB_DB_FILE}"

            for attempt in range(3):
                try:
                    raw_bytes = json.dumps(self.data, ensure_ascii=False, indent=2).encode("utf-8")
                    payload: Dict[str, Any] = {
                        "message": commit_msg,
                        "content": base64.b64encode(raw_bytes).decode("ascii"),
                    }
                    if self.remote_sha:
                        payload["sha"] = self.remote_sha

                    async with httpx.AsyncClient(timeout=20.0) as client:
                        if not self.remote_sha:
                            g = await client.get(url, headers=headers)
                            if g.status_code == 200:
                                self.remote_sha = g.json().get("sha")
                                if self.remote_sha:
                                    payload["sha"] = self.remote_sha

                        put_resp = await client.put(url, headers=headers, json=payload)
                        if put_resp.status_code in (409, 422) and attempt < 2:
                            # Fetch remote snapshot, merge non-conflicting orders/products, refresh SHA and retry
                            g = await client.get(url, headers=headers)
                            if g.status_code == 200:
                                body = g.json()
                                self.remote_sha = body.get("sha")
                                b64_text = (body.get("content") or "").replace("\n", "")
                                if b64_text:
                                    try:
                                        remote_loaded = json.loads(base64.b64decode(b64_text).decode("utf-8"))
                                        self._merge_remote_conflict(remote_loaded)
                                        self.save_local()
                                    except Exception as merge_exc:
                                        logger.warning("Remote conflict merge parse warning: %s", merge_exc)
                            await asyncio.sleep(0.4 * (attempt + 1))
                            continue

                        put_resp.raise_for_status()
                        res_json = put_resp.json()
                        new_sha = (res_json.get("content") or {}).get("sha")
                        if new_sha:
                            self.remote_sha = new_sha
                        self.last_synced_at = format_bg_datetime()
                        self.last_sync_error = None
                        return
                except Exception as exc:
                    self.last_sync_error = str(exc)
                    logger.error("GitHub sync error (attempt %d): %s", attempt + 1, exc)
                    await asyncio.sleep(0.5 * (attempt + 1))

    def schedule_sync(self, commit_msg: str) -> None:
        self.save_local()
        asyncio.create_task(self.sync_to_github(commit_msg))


STORE = StoreState()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    await STORE.load_from_github()
    yield


app = FastAPI(title="НУР ПАЗАР API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==============================================================================
# Security & Rate Limiting Helpers
# ==============================================================================


def get_client_ip(request: Request) -> str:
    if TRUST_PROXY_HEADERS:
        xff = request.headers.get("x-forwarded-for")
        if xff:
            hops = [h.strip() for h in xff.split(",") if h.strip()]
            if hops:
                return hops[-1][:80]
    return request.client.host if request.client else "unknown"


def check_rate_limit(bucket: Dict[str, List[float]], key: str, max_hits: int, window_sec: float) -> bool:
    now = time.time()
    # Periodically prune expired IP entries so rate-limit maps stay bounded in memory
    if len(bucket) > 500:
        stale_keys = [
            k for k, ts_list in bucket.items() if not any(now - t < window_sec for t in ts_list)
        ]
        for k in stale_keys:
            bucket.pop(k, None)
    arr = [t for t in bucket.get(key, []) if now - t < window_sec]
    if len(arr) >= max_hits:
        bucket[key] = arr
        return False
    arr.append(now)
    bucket[key] = arr
    return True


def verify_admin_password(password: str) -> bool:
    auth = STORE.data.get("auth") or {}
    salt = auth.get("salt", "")
    expected_hash = auth.get("passwordHash", "")
    iterations = int(auth.get("iterations", 200_000))
    if not salt or not expected_hash:
        return False
    candidate = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), iterations).hex()
    return hmac.compare_digest(candidate, expected_hash)


def issue_admin_token(remember_me: bool = True) -> str:
    secret = (STORE.data.get("auth") or {}).get("tokenSecret") or "fallback-secret"
    ttl = 30 * 86400 if remember_me else 24 * 3600
    payload_obj = {
        "role": "admin",
        "iat": int(time.time()),
        "exp": int(time.time()) + ttl,
        "nonce": secrets.token_hex(8),
    }
    payload_b64 = base64.urlsafe_b64encode(json.dumps(payload_obj).encode("utf-8")).decode("ascii").rstrip("=")
    sig = hmac.new(secret.encode("utf-8"), payload_b64.encode("ascii"), hashlib.sha256).hexdigest()
    return f"{payload_b64}.{sig}"


def verify_admin_token(token: str) -> bool:
    if not token or "." not in token:
        return False
    payload_b64, sig = token.split(".", 1)
    secret = (STORE.data.get("auth") or {}).get("tokenSecret") or ""
    if not secret:
        return False
    expected_sig = hmac.new(secret.encode("utf-8"), payload_b64.encode("ascii"), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(sig, expected_sig):
        return False
    try:
        padded = payload_b64 + "=" * (-len(payload_b64) % 4)
        payload = json.loads(base64.urlsafe_b64decode(padded.encode("ascii")).decode("utf-8"))
        if payload.get("role") != "admin":
            return False
        if int(payload.get("exp", 0)) < int(time.time()):
            return False
        return True
    except Exception:
        return False


def require_admin(authorization: Optional[str] = Header(default=None)) -> None:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Необходим е вход в Админ панела.")
    token = authorization.split(" ", 1)[1].strip()
    if not verify_admin_token(token):
        raise HTTPException(status_code=401, detail="Сесията е изтекла. Моля, влезте отново.")


# ==============================================================================
# Pydantic Schemas
# ==============================================================================


class OrderItemIn(BaseModel):
    productId: str = Field(..., min_length=1, max_length=120)
    name: str = Field(..., min_length=1, max_length=220)
    subtitle: str = Field(default="", max_length=220)
    image: str = Field(default="", max_length=400_000)
    priceEur: float = Field(..., gt=0, le=5000)
    qty: int = Field(..., ge=1, le=200)


class CustomerIn(BaseModel):
    name: str = Field(..., min_length=2, max_length=140)
    phone: str = Field(..., min_length=6, max_length=40)
    city: str = Field(..., min_length=2, max_length=120)
    office: str = Field(..., min_length=2, max_length=260)
    note: str = Field(default="", max_length=500)


class OrderCreateIn(BaseModel):
    orderNumber: Optional[str] = Field(default=None, max_length=40)
    deliveryMethod: str = Field(default="econt_office", max_length=40)
    deliveryLabel: Optional[str] = Field(default=None, max_length=100)
    customer: CustomerIn
    items: List[OrderItemIn] = Field(..., min_length=1, max_length=50)
    source: Optional[str] = Field(default="storefront", max_length=40)


class OrderStatusLookupItem(BaseModel):
    orderNumber: str = Field(..., max_length=40)
    lookupKey: Optional[str] = Field(default=None, max_length=80)
    phoneLast4: Optional[str] = Field(default=None, max_length=10)


class OrderStatusCheckIn(BaseModel):
    lookups: List[OrderStatusLookupItem] = Field(default_factory=list, max_length=50)


class AdminLoginIn(BaseModel):
    password: str = Field(..., min_length=1, max_length=200)
    rememberMe: bool = True


class AdminOrderPatchIn(BaseModel):
    status: Optional[OrderStatus] = None
    trackingNumber: Optional[str] = Field(default=None, max_length=80)
    courier: Optional[str] = Field(default=None, max_length=40)
    adminNote: Optional[str] = Field(default=None, max_length=1000)
    customerName: Optional[str] = Field(default=None, max_length=140)
    customerPhone: Optional[str] = Field(default=None, max_length=40)
    customerCity: Optional[str] = Field(default=None, max_length=120)
    customerOffice: Optional[str] = Field(default=None, max_length=260)
    customerNote: Optional[str] = Field(default=None, max_length=500)


class CustomProductIn(BaseModel):
    id: Optional[str] = Field(default=None, max_length=120)
    type: Literal["perfume", "rug"]
    name: str = Field(..., min_length=2, max_length=200)
    subtitle: Optional[str] = Field(default=None, max_length=220)
    badge: Optional[str] = Field(default=None, max_length=100)
    priceEur: float = Field(..., gt=0, le=5000)
    image: str = Field(..., min_length=3, max_length=600_000)
    shortNotes: str = Field(..., min_length=2, max_length=350)
    description: Optional[str] = Field(default=None, max_length=1500)
    inStock: bool = True
    stockQty: Optional[int] = Field(default=None, ge=0, le=99999)


class ProductOverrideIn(BaseModel):
    inStock: Optional[bool] = None
    stockQty: Optional[int] = Field(default=None, ge=0, le=99999)
    clearStockQty: Optional[bool] = None
    hidden: Optional[bool] = None
    priceEur: Optional[float] = Field(default=None, gt=0, le=5000)
    name: Optional[str] = Field(default=None, max_length=200)
    shortNotes: Optional[str] = Field(default=None, max_length=350)
    badge: Optional[str] = Field(default=None, max_length=100)


class CatalogSettingsIn(BaseModel):
    stockDisplayMode: Optional[Literal["exact", "low_only", "status_only"]] = None
    lowStockThreshold: Optional[int] = Field(default=None, ge=1, le=100)


class BatchStockIn(BaseModel):
    stocks: Dict[str, Optional[int]] = Field(default_factory=dict)
    catalogSettings: Optional[CatalogSettingsIn] = None


class PasswordChangeIn(BaseModel):
    currentPassword: str = Field(..., min_length=1, max_length=200)
    newPassword: str = Field(..., min_length=6, max_length=200)


class AdminSettingsIn(BaseModel):
    telegramBotToken: Optional[str] = Field(default=None, max_length=200)
    telegramChatId: Optional[str] = Field(default=None, max_length=100)
    storePhone: Optional[str] = Field(default=None, max_length=40)
    testTelegram: bool = False


# ==============================================================================
# Domain Helpers
# ==============================================================================


def normalize_stock_qty(val: Any) -> Optional[int]:
    if val is None or val == "":
        return None
    try:
        n = int(val)
    except (TypeError, ValueError):
        return None
    return max(0, min(99999, n))


def adjust_server_stock(items: List[Dict[str, Any]], direction: int = -1) -> Dict[str, int]:
    overrides = STORE.data.setdefault("productOverrides", {})
    customs = STORE.data.get("customProducts", [])
    adjusted: Dict[str, int] = {}
    for item in items:
        pid = str(item.get("productId") or "").strip()
        qty = max(0, int(item.get("qty") or 0))
        if not pid or qty <= 0:
            continue
        cur_ov = overrides.get(pid, {})
        custom_match = next((cp for cp in customs if cp.get("id") == pid), None)
        raw_qty = cur_ov.get("stockQty")
        if raw_qty is None and custom_match is not None:
            raw_qty = custom_match.get("stockQty")
        cur_qty = normalize_stock_qty(raw_qty)
        if cur_qty is None:
            continue
        next_qty = max(0, min(99999, cur_qty + qty * (-1 if direction < 0 else 1)))
        cur_ov["stockQty"] = next_qty
        cur_ov["inStock"] = next_qty > 0
        overrides[pid] = cur_ov
        if custom_match is not None:
            custom_match["stockQty"] = next_qty
            custom_match["inStock"] = next_qty > 0
        adjusted[pid] = adjusted.get(pid, 0) + qty
    return adjusted


def detect_courier(office_text: str) -> str:
    low = (office_text or "").lower()
    if "спиди" in low or "speedy" in low:
        return "speedy"
    if "еконт" in low or "еконтомат" in low or "econt" in low:
        return "econt"
    return "econt"


def generate_unique_order_number(preferred: Optional[str] = None) -> str:
    existing = {o.get("orderNumber") for o in STORE.data.get("orders", [])}
    if preferred and preferred.startswith("#NUR-") and len(preferred) <= 20 and preferred not in existing:
        return preferred
    for _ in range(20):
        candidate = f"#NUR-{random.randint(100000, 999999)}"
        if candidate not in existing:
            return candidate
    return f"#NUR-{int(time.time()) % 1000000:06d}"


def compute_stats(orders: List[Dict[str, Any]]) -> Dict[str, Any]:
    today_prefix = now_sofia().strftime("%d.%m.%Y")
    stats = {
        "totalOrders": len(orders),
        "newCount": 0,
        "confirmedCount": 0,
        "shippedCount": 0,
        "deliveredCount": 0,
        "cancelledCount": 0,
        "todayCount": 0,
        "activeRevenueEur": 0.0,
        "activeRevenueBgn": 0.0,
        "completedRevenueEur": 0.0,
    }
    for o in orders:
        st = o.get("status", "new")
        amt = float(o.get("subtotalEur") or 0.0)
        if str(o.get("createdAt", "")).startswith(today_prefix):
            stats["todayCount"] += 1
        if st == "new":
            stats["newCount"] += 1
        elif st == "confirmed":
            stats["confirmedCount"] += 1
        elif st == "shipped":
            stats["shippedCount"] += 1
        elif st == "delivered":
            stats["deliveredCount"] += 1
        elif st == "cancelled":
            stats["cancelledCount"] += 1

        if st != "cancelled":
            stats["activeRevenueEur"] += amt
        if st in ("shipped", "delivered"):
            stats["completedRevenueEur"] += amt

    stats["activeRevenueEur"] = round(stats["activeRevenueEur"], 2)
    stats["activeRevenueBgn"] = round(stats["activeRevenueEur"] * BGN_PER_EUR, 2)
    stats["completedRevenueEur"] = round(stats["completedRevenueEur"], 2)
    return stats


async def send_telegram_order_alert(order: Dict[str, Any], is_test: bool = False) -> Optional[str]:
    settings = STORE.data.get("settings") or {}
    bot_token = (settings.get("telegramBotToken") or "").strip()
    chat_id = (settings.get("telegramChatId") or "").strip()
    if not bot_token or not chat_id:
        return "Липсва Telegram Bot Token или Chat ID."

    if is_test:
        text = (
            "✅ НУР ПАЗАР — Тестово известие!\n"
            "Връзката с Админ панела работи успешно. Ще получавате мигновено съобщение тук при всяка нова поръчка."
        )
    else:
        items_txt = "\n".join(
            f"• {i['name']} × {i['qty']} — {i['priceEur'] * i['qty']:.2f} €"
            for i in order.get("items", [])
        )
        disc_eur = float(order.get("discountEur", 0) or 0)
        disc_line = (
            f"\n🎁 Отстъпка за доп. продукти (−2 € / бр.): −{disc_eur:.2f} €"
            if disc_eur > 0
            else ""
        )
        cust = order.get("customer") or {}
        bgn = float(order.get("subtotalEur", 0)) * BGN_PER_EUR
        note_line = f"\n📝 Бележка: {cust.get('note')}" if cust.get("note") else ""
        text = (
            f"🛍 НОВА ПОРЪЧКА {order.get('orderNumber')} — НУР ПАЗАР\n"
            f"🕒 {order.get('createdAt')}\n"
            f"👤 {cust.get('name')} | 📞 {cust.get('phone')}\n"
            f"📍 {order.get('deliveryLabel')}: {cust.get('city')}, {cust.get('office')}"
            f"{note_line}\n"
            f"──────────────\n"
            f"{items_txt}{disc_line}\n"
            f"──────────────\n"
            f"💶 Наложен платеж: {order.get('subtotalEur', 0):.2f} € ({bgn:.2f} лв.) + доставка"
        )

    url = f"https://api.telegram.org/bot{bot_token}/sendMessage"
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            r = await client.post(url, json={"chat_id": chat_id, "text": text})
            if r.status_code != 200:
                return f"Telegram грешка ({r.status_code}): {r.text[:160]}"
            return None
    except Exception as exc:
        return f"Telegram връзка неуспешна: {exc}"


# ==============================================================================
# Public API Endpoints
# ==============================================================================


@app.get("/api/health")
async def api_health():
    return {
        "ok": True,
        "store": "НУР ПАЗАР",
        "persistentRepo": bool(GITHUB_PAT and GITHUB_DB_REPO),
        "lastSyncedAt": STORE.last_synced_at,
    }


@app.get("/api/catalog")
async def api_get_catalog():
    return {
        "customProducts": STORE.data.get("customProducts", []),
        "productOverrides": STORE.data.get("productOverrides", {}),
        "catalogSettings": STORE.data.get(
            "catalogSettings", {"stockDisplayMode": "exact", "lowStockThreshold": 3}
        ),
    }


EXTRA_ITEM_CART_DISCOUNT_EUR = 2.0


def resolve_catalog_product_authoritative(product_id: str) -> Optional[Dict[str, Any]]:
    pid = (product_id or "").strip()
    if not pid:
        return None
    overrides = STORE.data.get("productOverrides") or {}
    ov = overrides.get(pid) or {}
    if ov.get("hidden"):
        return None

    custom_match = next(
        (cp for cp in (STORE.data.get("customProducts") or []) if cp.get("id") == pid),
        None,
    )
    base = custom_match or DEFAULT_CATALOG_PRODUCTS.get(pid)
    if base is None:
        return None

    raw_price = ov.get("priceEur") if ov.get("priceEur") is not None else base.get("priceEur")
    if raw_price is None or float(raw_price) <= 0:
        return None

    raw_qty = ov.get("stockQty")
    if raw_qty is None and custom_match is not None:
        raw_qty = custom_match.get("stockQty")
    stock_qty = normalize_stock_qty(raw_qty)

    raw_in_stock = ov.get("inStock") if ov.get("inStock") is not None else base.get("inStock", True)
    in_stock = (stock_qty > 0 and raw_in_stock is not False) if stock_qty is not None else bool(raw_in_stock)

    return {
        "id": pid,
        "name": str(ov.get("name") or base.get("name") or pid).strip(),
        "priceEur": round(float(raw_price), 2),
        "stockQty": stock_qty,
        "inStock": in_stock,
    }


async def _create_order_internal(payload: OrderCreateIn, request: Request, *, is_admin: bool = False):
    if not is_admin:
        ip = get_client_ip(request)
        if not check_rate_limit(STORE.order_attempts, ip, max_hits=20, window_sec=600):
            raise HTTPException(status_code=429, detail="Твърде много заявки. Моля, опитайте след малко.")

    # Idempotency on retries: if exact orderNumber already exists for same phone, return it without duplicate creation
    if payload.orderNumber:
        pref_num = payload.orderNumber.strip().upper()
        req_phone_digits = "".join(ch for ch in (payload.customer.phone or "") if ch.isdigit())
        existing_match = next(
            (o for o in STORE.data.get("orders", []) if str(o.get("orderNumber") or "").upper() == pref_num),
            None,
        )
        if existing_match is not None:
            ex_digits = "".join(
                ch for ch in ((existing_match.get("customer") or {}).get("phone") or "") if ch.isdigit()
            )
            if req_phone_digits and ex_digits and req_phone_digits[-6:] == ex_digits[-6:]:
                public_existing = {k: v for k, v in existing_match.items() if k != "adminNote"}
                return {"ok": True, "order": public_existing, "idempotent": True}

    resolved_source = ("admin_demo" if payload.source == "admin_demo" else "admin_manual") if is_admin else "storefront"

    # Aggregate requested quantities per productId for accurate stock enforcement
    requested_qty_by_pid: Dict[str, int] = {}
    for item in payload.items:
        pid = item.productId.strip()
        requested_qty_by_pid[pid] = requested_qty_by_pid.get(pid, 0) + int(item.qty)

    order_items: List[Dict[str, Any]] = []
    items_subtotal_eur = 0.0
    total_qty = 0
    for item in payload.items:
        pid = item.productId.strip()
        qty = int(item.qty)
        cat_prod = resolve_catalog_product_authoritative(pid)
        if cat_prod is None:
            raise HTTPException(status_code=400, detail=f"Невалиден или скрит артикул: {pid}")
        if resolved_source != "admin_demo":
            if not cat_prod["inStock"] or (cat_prod["stockQty"] is not None and cat_prod["stockQty"] == 0):
                raise HTTPException(
                    status_code=409,
                    detail=f"Артикулът „{cat_prod['name']}“ в момента е изчерпан.",
                )
            if cat_prod["stockQty"] is not None and requested_qty_by_pid[pid] > cat_prod["stockQty"]:
                raise HTTPException(
                    status_code=409,
                    detail=f"Недостатъчна наличност за „{cat_prod['name']}“ (налични {cat_prod['stockQty']} бр.).",
                )

        # Always compute authoritative unit price from server catalog (never trust client priceEur!)
        line_price = cat_prod["priceEur"]
        items_subtotal_eur += line_price * qty
        total_qty += qty
        img_str = item.image
        if img_str.strip().lower().startswith("data:"):
            img_str = "images/choco-musk.jpg?v=3"
        order_items.append(
            {
                "productId": pid,
                "name": cat_prod["name"],
                "subtitle": item.subtitle.strip(),
                "image": img_str,
                "priceEur": line_price,
                "qty": qty,
            }
        )

    items_subtotal_eur = round(items_subtotal_eur, 2)
    extra_qty = max(0, total_qty - 1)
    discount_eur = round(min(items_subtotal_eur, extra_qty * EXTRA_ITEM_CART_DISCOUNT_EUR), 2)
    subtotal_eur = round(max(0.0, items_subtotal_eur - discount_eur), 2)
    now_dt = now_sofia()
    order_number = generate_unique_order_number(payload.orderNumber)
    delivery_label = payload.deliveryLabel or (
        "До офис на Еконт / Спиди" if payload.deliveryMethod == "econt_office" else "До личен адрес"
    )
    lookup_key = secrets.token_urlsafe(18)

    stock_deducted_map: Dict[str, int] = {}
    if resolved_source != "admin_demo":
        stock_deducted_map = adjust_server_stock(order_items, direction=-1)

    order_obj: Dict[str, Any] = {
        "id": f"ord_{int(now_dt.timestamp() * 1000)}_{secrets.token_hex(3)}",
        "orderNumber": order_number,
        "createdAt": format_bg_datetime(now_dt),
        "createdAtIso": now_dt.isoformat(),
        "updatedAt": format_bg_datetime(now_dt),
        "status": "new",
        "courier": detect_courier(payload.customer.office),
        "trackingNumber": "",
        "adminNote": "",
        "deliveryMethod": payload.deliveryMethod,
        "deliveryLabel": delivery_label,
        "customer": {
            "name": payload.customer.name.strip(),
            "phone": payload.customer.phone.strip(),
            "city": payload.customer.city.strip(),
            "office": payload.customer.office.strip(),
            "note": payload.customer.note.strip(),
        },
        "items": order_items,
        "totalQty": total_qty,
        "itemsSubtotalEur": items_subtotal_eur,
        "discountEur": discount_eur,
        "subtotalEur": subtotal_eur,
        "subtotalBgn": round(subtotal_eur * BGN_PER_EUR, 2),
        "stockDeductedMap": stock_deducted_map,
        "lookupKey": lookup_key,
        "source": resolved_source,
    }

    STORE.data.setdefault("orders", []).insert(0, order_obj)
    STORE.schedule_sync(f"order: {order_number}")
    asyncio.create_task(send_telegram_order_alert(order_obj, is_test=False))

    # Return public receipt including lookupKey for this customer's browser
    public_order = {k: v for k, v in order_obj.items() if k != "adminNote"}
    return {"ok": True, "order": public_order}


@app.post("/api/orders")
async def api_create_order(payload: OrderCreateIn, request: Request):
    # Public storefront endpoint always forces source="storefront" (never allow unauthenticated admin_demo bypass)
    return await _create_order_internal(payload, request, is_admin=False)


@app.post("/api/orders/status-check")
async def api_check_order_status(payload: OrderStatusCheckIn):
    by_number = {o.get("orderNumber"): o for o in STORE.data.get("orders", [])}
    results = []
    for req_item in payload.lookups:
        num = (req_item.orderNumber or "").strip().upper()
        if not num.startswith("#"):
            num = "#" + num
        found = by_number.get(num)
        if not found:
            continue

        authorized = False
        if req_item.lookupKey and found.get("lookupKey") and hmac.compare_digest(
            req_item.lookupKey, found["lookupKey"]
        ):
            authorized = True
        elif req_item.phoneLast4:
            digits = "".join(ch for ch in (found.get("customer", {}).get("phone") or "") if ch.isdigit())
            req_digits = "".join(ch for ch in req_item.phoneLast4 if ch.isdigit())
            if len(req_digits) >= 4 and digits.endswith(req_digits[-4:]):
                authorized = True

        if authorized:
            st = found.get("status", "new")
            results.append(
                {
                    "orderNumber": found.get("orderNumber"),
                    "createdAt": found.get("createdAt"),
                    "status": st,
                    "statusLabel": STATUS_LABELS.get(st, "Нова"),
                    "courier": found.get("courier", ""),
                    "trackingNumber": found.get("trackingNumber", ""),
                    "deliveryLabel": found.get("deliveryLabel", ""),
                    "itemsSubtotalEur": found.get("itemsSubtotalEur", found.get("subtotalEur", 0)),
                    "discountEur": found.get("discountEur", 0),
                    "subtotalEur": found.get("subtotalEur", 0),
                    "items": [
                        {"name": i.get("name"), "qty": i.get("qty"), "priceEur": i.get("priceEur")}
                        for i in found.get("items", [])
                    ],
                }
            )
    return {"ok": True, "orders": results}


# ==============================================================================
# Admin API Endpoints
# ==============================================================================


@app.post("/api/admin/login")
async def api_admin_login(payload: AdminLoginIn, request: Request):
    ip = get_client_ip(request)
    if not check_rate_limit(STORE.login_attempts, ip, max_hits=10, window_sec=900):
        raise HTTPException(
            status_code=429,
            detail="Твърде много неуспешни опити. Моля, изчакайте 15 минути.",
        )

    password_ok = await asyncio.to_thread(verify_admin_password, payload.password)
    if not password_ok:
        raise HTTPException(status_code=401, detail="Грешна админ парола.")

    # Reset failed attempts on success
    STORE.login_attempts.pop(ip, None)
    token = issue_admin_token(remember_me=payload.rememberMe)
    is_default = bool((STORE.data.get("auth") or {}).get("isDefaultPassword", False))
    return {
        "ok": True,
        "token": token,
        "isDefaultPassword": is_default,
    }


@app.get("/api/admin/bootstrap", dependencies=[Depends(require_admin)])
async def api_admin_bootstrap(refresh: int = 0):
    if refresh == 1:
        await STORE.load_from_github()

    raw_orders = STORE.data.get("orders", [])
    safe_orders = [{k: v for k, v in o.items() if k != "lookupKey"} for o in raw_orders]
    settings = STORE.data.get("settings") or {}
    auth = STORE.data.get("auth") or {}

    return {
        "ok": True,
        "orders": safe_orders,
        "stats": compute_stats(raw_orders),
        "customProducts": STORE.data.get("customProducts", []),
        "productOverrides": STORE.data.get("productOverrides", {}),
        "catalogSettings": STORE.data.get(
            "catalogSettings", {"stockDisplayMode": "exact", "lowStockThreshold": 3}
        ),
        "settings": {
            "telegramConfigured": bool(settings.get("telegramBotToken") and settings.get("telegramChatId")),
            "telegramChatId": settings.get("telegramChatId", ""),
            "telegramBotTokenMasked": (
                f"{settings['telegramBotToken'][:6]}...{settings['telegramBotToken'][-4:]}"
                if len(settings.get("telegramBotToken", "")) > 12
                else ""
            ),
            "storePhone": settings.get("storePhone", ""),
            "isDefaultPassword": bool(auth.get("isDefaultPassword", False)),
            "passwordChangedAt": auth.get("passwordChangedAt"),
        },
        "sync": {
            "persistent": bool(GITHUB_PAT and GITHUB_DB_REPO),
            "lastSyncedAt": STORE.last_synced_at,
            "lastSyncError": STORE.last_sync_error,
        },
    }


@app.post("/api/admin/orders", dependencies=[Depends(require_admin)])
async def api_admin_create_manual_order(payload: OrderCreateIn, request: Request):
    if payload.source not in ("admin_manual", "admin_demo"):
        payload.source = "admin_manual"
    return await _create_order_internal(payload, request, is_admin=True)


@app.patch("/api/admin/orders/{order_id}", dependencies=[Depends(require_admin)])
async def api_admin_update_order(order_id: str, patch: AdminOrderPatchIn):
    orders = STORE.data.get("orders", [])
    target = next((o for o in orders if o.get("id") == order_id or o.get("orderNumber") == order_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Поръчката не е намерена.")

    prev_status = target.get("status", "new")
    if patch.status is not None:
        target["status"] = patch.status
        deducted_map = target.get("stockDeductedMap") or {}
        if deducted_map and target.get("source") != "admin_demo":
            items_to_adj = [{"productId": k, "qty": v} for k, v in deducted_map.items()]
            if prev_status != "cancelled" and patch.status == "cancelled":
                adjust_server_stock(items_to_adj, direction=1)
            elif prev_status == "cancelled" and patch.status != "cancelled":
                adjust_server_stock(items_to_adj, direction=-1)
    if patch.trackingNumber is not None:
        target["trackingNumber"] = patch.trackingNumber.strip()
    if patch.courier is not None:
        target["courier"] = patch.courier.strip()
    if patch.adminNote is not None:
        target["adminNote"] = patch.adminNote.strip()

    cust = target.setdefault("customer", {})
    if patch.customerName is not None and len(patch.customerName.strip()) >= 2:
        cust["name"] = patch.customerName.strip()
    if patch.customerPhone is not None and len(patch.customerPhone.strip()) >= 6:
        cust["phone"] = patch.customerPhone.strip()
    if patch.customerCity is not None and len(patch.customerCity.strip()) >= 2:
        cust["city"] = patch.customerCity.strip()
    if patch.customerOffice is not None and len(patch.customerOffice.strip()) >= 2:
        cust["office"] = patch.customerOffice.strip()
    if patch.customerNote is not None:
        cust["note"] = patch.customerNote.strip()

    target["updatedAt"] = format_bg_datetime()
    STORE.schedule_sync(f"admin: update {target.get('orderNumber')}")

    safe_order = {k: v for k, v in target.items() if k != "lookupKey"}
    return {"ok": True, "order": safe_order, "stats": compute_stats(orders)}


@app.delete("/api/admin/orders/{order_id}", dependencies=[Depends(require_admin)])
async def api_admin_delete_order(order_id: str):
    orders = STORE.data.get("orders", [])
    idx = next(
        (i for i, o in enumerate(orders) if o.get("id") == order_id or o.get("orderNumber") == order_id),
        None,
    )
    if idx is None:
        raise HTTPException(status_code=404, detail="Поръчката не е намерена.")

    removed = orders.pop(idx)
    if removed.get("status", "new") != "cancelled" and removed.get("source") != "admin_demo":
        deducted_map = removed.get("stockDeductedMap") or {}
        if deducted_map:
            items_to_adj = [{"productId": k, "qty": v} for k, v in deducted_map.items()]
            adjust_server_stock(items_to_adj, direction=1)
    STORE.schedule_sync(f"admin: delete {removed.get('orderNumber')}")
    return {"ok": True, "stats": compute_stats(orders)}


@app.post("/api/admin/products", dependencies=[Depends(require_admin)])
async def api_admin_save_custom_product(payload: CustomProductIn):
    products = STORE.data.setdefault("customProducts", [])
    prod_id = (payload.id or "").strip() or f"custom-{int(time.time() * 1000)}"
    is_perfume = payload.type == "perfume"
    norm_stock = normalize_stock_qty(payload.stockQty)
    effective_in_stock = (norm_stock > 0) if norm_stock is not None else bool(payload.inStock)

    item_obj = {
        "id": prod_id,
        "type": payload.type,
        "name": payload.name.strip(),
        "subtitle": (payload.subtitle or "").strip()
        or (
            "6 ml рол-он шишенце • 0% Алкохол"
            if is_perfume
            else "Кадифен килим / Сеждаде • ~ 70 × 110 см"
        ),
        "badge": (payload.badge or "").strip()
        or ("0% Алкохол • 6 ml Рол-он" if is_perfume else "Меко Кадифе"),
        "priceEur": round(float(payload.priceEur), 2),
        "image": payload.image.strip(),
        "shortNotes": payload.shortNotes.strip(),
        "description": (payload.description or "").strip()
        or f"{payload.name.strip()} — {payload.shortNotes.strip()}. Изпраща се с Еконт или Спиди с опция Преглед (доставката е за сметка на купувача).",
        "inStock": effective_in_stock,
        "stockQty": norm_stock,
        "specs": {
            "format": (
                "6 ml стъклено рол-он шишенце със сребриста капачка"
                if is_perfume
                else "Стандартен размер ~ 70 × 110 см"
            ),
            "composition": (
                "Концентрирано парфюмно масло (0% алкохол)" if is_perfume else "Меко плътно кадифе"
            ),
            "scent": payload.shortNotes.strip(),
        },
    }

    existing_idx = next((i for i, p in enumerate(products) if p.get("id") == prod_id), None)
    if existing_idx is not None:
        products[existing_idx] = item_obj
    else:
        products.insert(0, item_obj)

    if norm_stock is not None:
        overrides = STORE.data.setdefault("productOverrides", {})
        cur = overrides.get(prod_id, {})
        cur["stockQty"] = norm_stock
        cur["inStock"] = effective_in_stock
        overrides[prod_id] = cur

    STORE.schedule_sync(f"admin: save product {prod_id}")
    return {
        "ok": True,
        "product": item_obj,
        "customProducts": products,
        "productOverrides": STORE.data.get("productOverrides", {}),
    }


@app.patch("/api/admin/products/override/{product_id}", dependencies=[Depends(require_admin)])
async def api_admin_override_product(product_id: str, payload: ProductOverrideIn):
    overrides = STORE.data.setdefault("productOverrides", {})
    cur = overrides.get(product_id, {})

    if payload.clearStockQty:
        cur["stockQty"] = None
    elif payload.stockQty is not None:
        norm_qty = normalize_stock_qty(payload.stockQty)
        cur["stockQty"] = norm_qty
        if norm_qty == 0:
            cur["inStock"] = False
        elif norm_qty is not None and norm_qty > 0 and payload.inStock is None:
            cur["inStock"] = True

    for field in ("inStock", "hidden", "priceEur", "name", "shortNotes", "badge"):
        val = getattr(payload, field)
        if val is not None:
            cur[field] = round(float(val), 2) if field == "priceEur" else val

    # Enforce strict invariant: stockQty == 0 ALWAYS means inStock == False
    if cur.get("stockQty") == 0 and payload.stockQty == 0:
        cur["inStock"] = False
    elif payload.inStock is False and payload.stockQty is None and not payload.clearStockQty:
        if cur.get("stockQty") is not None:
            cur["stockQty"] = 0
    elif payload.inStock is True and payload.stockQty is None and not payload.clearStockQty:
        if cur.get("stockQty") == 0:
            cur["stockQty"] = 1

    overrides[product_id] = cur

    # Also mirror onto customProducts if it's a custom item
    for cp in STORE.data.get("customProducts", []):
        if cp.get("id") == product_id:
            if "stockQty" in cur:
                cp["stockQty"] = cur["stockQty"]
            if "inStock" in cur:
                cp["inStock"] = cur["inStock"]
            if payload.priceEur is not None:
                cp["priceEur"] = round(float(payload.priceEur), 2)
            if payload.name is not None:
                cp["name"] = payload.name.strip()
            if payload.shortNotes is not None:
                cp["shortNotes"] = payload.shortNotes.strip()
            if payload.badge is not None:
                cp["badge"] = payload.badge.strip()

    STORE.schedule_sync(f"admin: override product {product_id}")
    return {
        "ok": True,
        "productOverrides": overrides,
        "customProducts": STORE.data.get("customProducts", []),
        "catalogSettings": STORE.data.get("catalogSettings", {}),
    }


@app.post("/api/admin/catalog-batch", dependencies=[Depends(require_admin)])
async def api_admin_batch_stock(payload: BatchStockIn):
    overrides = STORE.data.setdefault("productOverrides", {})
    customs = STORE.data.get("customProducts", [])
    for pid, raw_qty in payload.stocks.items():
        norm_qty = normalize_stock_qty(raw_qty)
        cur = overrides.get(pid, {})
        cur["stockQty"] = norm_qty
        if norm_qty == 0:
            cur["inStock"] = False
        elif norm_qty is not None and norm_qty > 0:
            cur["inStock"] = True
        overrides[pid] = cur
        for cp in customs:
            if cp.get("id") == pid:
                cp["stockQty"] = norm_qty
                if "inStock" in cur:
                    cp["inStock"] = cur["inStock"]

    if payload.catalogSettings is not None:
        cs = STORE.data.setdefault(
            "catalogSettings", {"stockDisplayMode": "exact", "lowStockThreshold": 3}
        )
        if payload.catalogSettings.stockDisplayMode is not None:
            cs["stockDisplayMode"] = payload.catalogSettings.stockDisplayMode
        if payload.catalogSettings.lowStockThreshold is not None:
            cs["lowStockThreshold"] = payload.catalogSettings.lowStockThreshold

    STORE.schedule_sync("admin: batch warehouse stock update")
    return {
        "ok": True,
        "productOverrides": overrides,
        "customProducts": customs,
        "catalogSettings": STORE.data.get("catalogSettings", {}),
    }


@app.post("/api/admin/catalog-settings", dependencies=[Depends(require_admin)])
async def api_admin_catalog_settings(payload: CatalogSettingsIn):
    cs = STORE.data.setdefault(
        "catalogSettings", {"stockDisplayMode": "exact", "lowStockThreshold": 3}
    )
    if payload.stockDisplayMode is not None:
        cs["stockDisplayMode"] = payload.stockDisplayMode
    if payload.lowStockThreshold is not None:
        cs["lowStockThreshold"] = payload.lowStockThreshold
    STORE.schedule_sync("admin: update catalog display settings")
    return {"ok": True, "catalogSettings": cs}


@app.delete("/api/admin/products/{product_id}", dependencies=[Depends(require_admin)])
async def api_admin_delete_product(product_id: str):
    products = STORE.data.get("customProducts", [])
    before = len(products)
    STORE.data["customProducts"] = [p for p in products if p.get("id") != product_id]
    if len(STORE.data["customProducts"]) == before:
        # Mark built-in product as hidden
        overrides = STORE.data.setdefault("productOverrides", {})
        cur = overrides.get(product_id, {})
        cur["hidden"] = True
        overrides[product_id] = cur

    STORE.schedule_sync(f"admin: remove product {product_id}")
    return {
        "ok": True,
        "customProducts": STORE.data["customProducts"],
        "productOverrides": STORE.data.get("productOverrides", {}),
    }


@app.post("/api/admin/password", dependencies=[Depends(require_admin)])
async def api_admin_change_password(payload: PasswordChangeIn):
    current_ok = await asyncio.to_thread(verify_admin_password, payload.currentPassword)
    if not current_ok:
        raise HTTPException(status_code=400, detail="Текущата парола е грешна.")

    new_pw = payload.newPassword.strip()
    if len(new_pw) < 6:
        raise HTTPException(status_code=400, detail="Новата парола трябва да бъде поне 6 символа.")

    salt = secrets.token_hex(16)
    iterations = 200_000
    dk = await asyncio.to_thread(
        lambda: hashlib.pbkdf2_hmac("sha256", new_pw.encode("utf-8"), salt.encode("utf-8"), iterations).hex()
    )

    STORE.data["auth"] = {
        "salt": salt,
        "passwordHash": dk,
        "iterations": iterations,
        "tokenSecret": secrets.token_hex(32),
        "passwordChangedAt": format_bg_datetime(),
        "isDefaultPassword": False,
    }
    await STORE.sync_to_github("admin: update password hash")
    fresh_token = issue_admin_token(remember_me=True)
    return {"ok": True, "token": fresh_token, "isDefaultPassword": False}


@app.post("/api/admin/settings", dependencies=[Depends(require_admin)])
async def api_admin_update_settings(payload: AdminSettingsIn):
    settings = STORE.data.setdefault("settings", {})
    if payload.telegramBotToken is not None:
        tok = payload.telegramBotToken.strip()
        if tok and not TELEGRAM_BOT_TOKEN_RE.match(tok):
            raise HTTPException(
                status_code=400,
                detail="Невалиден формат на Telegram Bot Token (очаква се 123456:ABC...).",
            )
        # Empty string clears it; non-empty updates it
        settings["telegramBotToken"] = tok
    if payload.telegramChatId is not None:
        settings["telegramChatId"] = payload.telegramChatId.strip()
    if payload.storePhone is not None:
        settings["storePhone"] = payload.storePhone.strip()

    STORE.schedule_sync("admin: update notification settings")

    telegram_err = None
    if payload.testTelegram:
        telegram_err = await send_telegram_order_alert({}, is_test=True)
        if telegram_err:
            raise HTTPException(status_code=400, detail=telegram_err)

    return {
        "ok": True,
        "telegramConfigured": bool(settings.get("telegramBotToken") and settings.get("telegramChatId")),
    }


# ==============================================================================
# Static Storefront & Admin UI Serving
# ==============================================================================

if (ROOT_DIR / "images").exists():
    app.mount("/images", StaticFiles(directory=str(ROOT_DIR / "images")), name="images")

ALLOWED_STATIC_FILES = {
    "index.html",
    "admin.html",
    "404.html",
    "styles.css",
    "cloud-sync.js",
    "app.js",
    "admin.js",
    "manifest.webmanifest",
    "robots.txt",
    "sitemap.xml",
    "favicon.ico",
    "e4c9a71b8f2d4e609c3a5b1d7f8e2c40.txt",
}


@app.middleware("http")
async def protect_mirror_from_duplicate_indexing(request: Request, call_next):
    response = await call_next(request)
    host = (request.headers.get("host") or "").lower()
    if host.endswith(".hf.space") or "huggingface.co" in host:
        response.headers["X-Robots-Tag"] = "noindex, nofollow"
    return response


@app.get("/")
async def serve_index():
    return FileResponse(ROOT_DIR / "index.html")


@app.get("/robots.txt")
async def serve_robots_txt(request: Request):
    host = (request.headers.get("host") or "").lower()
    if host.endswith(".hf.space") or "huggingface.co" in host:
        return PlainTextResponse("User-agent: *\nDisallow: /\n")
    return FileResponse(ROOT_DIR / "robots.txt", media_type="text/plain; charset=utf-8")


@app.get("/admin")
@app.get("/admin/")
async def serve_admin_short():
    return RedirectResponse(url="/admin.html", status_code=307)


@app.get("/musk-parfumi")
@app.get("/musk-parfumi/")
async def serve_category_musk():
    target = ROOT_DIR / "musk-parfumi" / "index.html"
    if target.is_file():
        return FileResponse(target)
    return FileResponse(ROOT_DIR / "404.html", status_code=404)


@app.get("/kilimi-sejdade")
@app.get("/kilimi-sejdade/")
async def serve_category_rugs():
    target = ROOT_DIR / "kilimi-sejdade" / "index.html"
    if target.is_file():
        return FileResponse(target)
    return FileResponse(ROOT_DIR / "404.html", status_code=404)


@app.get("/produkt/{slug}")
@app.get("/produkt/{slug}/")
async def serve_product_page(slug: str):
    if slug and all(ch.isalnum() or ch == "-" for ch in slug):
        target = ROOT_DIR / "produkt" / slug / "index.html"
        if target.is_file():
            return FileResponse(target)
    if (ROOT_DIR / "404.html").is_file():
        return FileResponse(ROOT_DIR / "404.html", status_code=404)
    return JSONResponse({"detail": "Not found"}, status_code=404)


@app.get("/{filename}")
async def serve_whitelisted_file(filename: str):
    if filename in ALLOWED_STATIC_FILES and (ROOT_DIR / filename).is_file():
        return FileResponse(ROOT_DIR / filename)
    if (ROOT_DIR / "404.html").is_file():
        return FileResponse(ROOT_DIR / "404.html", status_code=404)
    return JSONResponse({"detail": "Not found"}, status_code=404)
