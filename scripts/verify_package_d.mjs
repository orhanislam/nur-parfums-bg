#!/usr/bin/env node
/**
 * Offline regression suite for Nur Pazar frontend & E2EE cloud sync (Audit Package D).
 * ZERO live network calls.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { webcrypto } from "node:crypto";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

function makeStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    clear: () => m.clear(),
  };
}

function loadCloudSync(fetchImpl) {
  const src = fs.readFileSync(path.join(ROOT, "cloud-sync.js"), "utf8");
  const windowObj = {
    crypto: webcrypto,
    location: { protocol: "https:", hostname: "nurpazar.com", host: "nurpazar.com", pathname: "/admin.html", search: "" },
    localStorage: makeStorage(),
    sessionStorage: makeStorage(),
    navigator: { userAgent: "NodeTest", language: "bg-BG" },
    screen: { width: 1920, height: 1080 },
    Intl,
  };
  const sandbox = {
    window: windowObj,
    globalThis: windowObj,
    localStorage: windowObj.localStorage,
    sessionStorage: windowObj.sessionStorage,
    crypto: webcrypto,
    TextEncoder,
    TextDecoder,
    URL,
    URLSearchParams,
    fetch: fetchImpl,
    setTimeout,
    clearTimeout,
    console,
    btoa: (s) => Buffer.from(s, "binary").toString("base64"),
    atob: (s) => Buffer.from(s, "base64").toString("binary"),
  };
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox, { filename: "cloud-sync.js" });
  return { NurCloud: windowObj.NurCloud, windowObj };
}

async function run() {
  // 1. mutateEventsIndex MUST NOT wipe index on HTTP 500, and SHOULD initialize fresh on HTTP 404
  {
    let putCalledOn500 = false;
    const { NurCloud: cloud500 } = loadCloudSync(async (_url, opts = {}) => {
      if ((opts.method || "GET") === "PUT") {
        putCalledOn500 = true;
        return { ok: true, status: 200, json: async () => ({}) };
      }
      return { ok: false, status: 500, json: async () => ({}) };
    });

    let threw500 = false;
    try {
      await cloud500.mutateEventsIndex((cur) => cur);
    } catch {
      threw500 = true;
    }
    assert.equal(threw500, true, "mutateEventsIndex must reject on HTTP 500");
    assert.equal(putCalledOn500, false, "mutateEventsIndex MUST NOT PUT an empty index on HTTP 500");

    let putPayloadOn404 = null;
    const { NurCloud: cloud404 } = loadCloudSync(async (_url, opts = {}) => {
      if ((opts.method || "GET") === "PUT") {
        putPayloadOn404 = JSON.parse(opts.body);
        return { ok: true, status: 200, json: async () => ({ ok: true }) };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    });

    await cloud404.mutateEventsIndex((cur) => {
      cur.e.push("head_1");
      return cur;
    });
    assert.deepEqual(putPayloadOn404.data.e, ["head_1"], "mutateEventsIndex should initialize fresh index on HTTP 404");
    console.log("  [OK] 1. mutateEventsIndex rejects HTTP 500 without wiping index & initializes fresh on HTTP 404");
  }

  // 2. 3-pass event replay handles clock skew (patch/delete earlier than create) & deduplicates retries by orderNumber
  {
    const { NurCloud } = loadCloudSync(async () => ({ ok: false, status: 404, json: async () => ({}) }));
    const replayed = NurCloud.replayDecodedOrderEvents([
      // Clock-skewed patch arrives BEFORE create!
      { type: "order_patch", orderId: "ord_retry_dup", patch: { status: "shipped", trackingNumber: "EC12345" } },
      // Original order_create
      { type: "order_create", order: { id: "ord_1", orderNumber: "#NUR-111222", status: "new", subtotalEur: 16 } },
      // Duplicate offline retry with same orderNumber but different id
      { type: "order_create", order: { id: "ord_retry_dup", orderNumber: "#NUR-111222", status: "new", subtotalEur: 16 } },
      // Order 2: delete arrives BEFORE create due to clock skew!
      { type: "order_delete", orderId: "ord_2" },
      { type: "order_create", order: { id: "ord_2", orderNumber: "#NUR-333444", status: "new", subtotalEur: 9 } },
    ]);

    assert.equal(replayed.length, 1, "Deleted order_2 must be removed and duplicate #NUR-111222 deduplicated");
    assert.equal(replayed[0].orderNumber, "#NUR-111222");
    assert.equal(replayed[0].status, "shipped", "Clock-skewed patch targeting duplicate alias must still apply");
    assert.equal(replayed[0].trackingNumber, "EC12345");
    console.log("  [OK] 2. 3-pass order event replay handles clock skew & deduplicates retries by orderNumber");
  }

  // 3. Static assertions on app.js, admin.js, admin.html, and sync-orders-vault.yml fixes
  {
    const appSrc = fs.readFileSync(path.join(ROOT, "app.js"), "utf8");
    const adminSrc = fs.readFileSync(path.join(ROOT, "admin.js"), "utf8");
    const adminHtml = fs.readFileSync(path.join(ROOT, "admin.html"), "utf8");
    const wfSrc = fs.readFileSync(path.join(ROOT, ".github/workflows/sync-orders-vault.yml"), "utf8");

    assert.ok(appSrc.includes(`.replace(/'/g, "&#39;")`), "app.js escapeHtml must escape single quotes");
    assert.ok(!appSrc.includes("× ${i.qty}") && !appSrc.includes("×${i.qty}"), "app.js must sanitize all i.qty interpolations");
    assert.ok(appSrc.includes("isFlushingOrders"), "app.js must guard flushUnsyncedOrders with mutex");
    assert.ok(appSrc.includes("activeModalType"), "app.js must track activeModalType");
    assert.ok(appSrc.includes("history.replaceState"), "app.js must clean deep-link action query params");

    assert.ok(!adminSrc.includes("sameHardwareWrongGateway"), "admin.js must not match unrelated visitors by generic OS+screen");
    assert.ok(adminSrc.includes("auto_rotate:"), "admin.js CAMPAIGN_LABELS_BG must include auto_rotate");
    assert.ok(adminSrc.includes("/^[=+\\-@\\t\\r]/"), "admin.js CSV exports must prevent formula injection");
    assert.ok(adminHtml.includes('value="auto_rotate"'), "admin.html select must include auto_rotate");
    assert.ok(adminHtml.includes("styles.css?v=14") && /cloud-sync\.js\?v=(?:19|[2-9]\d)/.test(adminHtml), "admin.html must have updated asset versions");
    assert.ok(wfSrc.includes("concurrency:") && wfSrc.includes("Prune compacted relay IDs only after git push succeeded"), "sync-orders-vault.yml must use concurrency lock and post-push relay prune");

    console.log("  [OK] 3. Verified app.js, admin.js, admin.html, and sync-orders-vault.yml security & reliability guards");
  }

  console.log("\nALL NUR PAZAR FRONTEND & SYNC PACKAGE D TESTS PASSED!");
}

run().catch((err) => {
  console.error("PACKAGE D JS TEST FAILED:", err);
  process.exit(1);
});
