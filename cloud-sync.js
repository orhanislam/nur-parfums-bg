/* ==========================================================================
   НУР ПАЗАР — End-to-End Encrypted (ECDH P-256 + AES-256-GCM) Cloud Order Sync
   --------------------------------------------------------------------------
   • Customer orders are encrypted in the browser with ECDH P-256 + AES-256-GCM
     using the Store's Public Key before transmission (zero plaintext PII).
   • Only the Admin Password can unwrap (PBKDF2-SHA256 210k + AES-256-GCM)
     the P-256 Private Key to decrypt customer orders in admin.html.
   • Chunk-safe linked-page cloud storage (< 685 bytes per object) + Live SSE
     + Permanent GitHub CDN Vault (orders-vault/encrypted_vault.json).
   ========================================================================== */

(function (global) {
  "use strict";

  const BGN_PER_EUR = 1.95583;
  const CHUNK_MAX_CHARS = 580;

  const CLOUD_CONFIG = {
    vaultCdnUrl:
      "https://raw.githubusercontent.com/orhanislam/nur-parfums-bg/orders-vault/encrypted_vault.json",
    visitorsVaultCdnUrl:
      "https://raw.githubusercontent.com/orhanislam/nur-parfums-bg/orders-vault/visitors_vault.json",
    relayBaseUrl: "https://api.restful-api.dev/objects",
    eventsIndexId: "ff808181a2289a8e01a270735e852804",
    catalogIndexId: "ff808181a2289a8e01a270735fda2805",
    sseTopic: "nur_butik_live_8e04cba273a824f9f06461f7db66",
    visitorsTopic: "nur_butik_vis_e2ee_9c41f7a2d805b3e6c194",
    catalogTopic: "nur_butik_cat_pub_4f8a2d1c9e73b605a128",
    pushAlertTopic: "nur_butik_orders_ring_73a824f9f064",
    publicKeyRawB64:
      "BCgv84t1rVsOWNeiJrWtaxsby8ZK7zWo9xu3yxGVWeuVA4PTnZcW20Exgg2U9bH275VYB4ZwmdP/3IVX/Rw4Q70=",
    fallbackWrappedPrivateKey: {
      s: "qOyen8gbuI95iIOEchdMPg==",
      v: "0DVjqlLzyOjMCGrm",
      i: 210000,
      c: "miPcTKKQLWy+rWmU9kJZ2nyjG757Nq9HzxzHe+21zJA6jKh2TtUtbFkPIuIvQw3ESCmDyg7SBZQyxieshTyJSW3vuvA4mxNph7klQrbtoYU6IeqyxHh5S4mQJ8nTJXXiuhikQQQMQx6BOdYtWAi8B5uQad1L3K0/eeptt15uNDfeU006gw5fnajaoOmtounfJzEZTccEQPKdwg==",
      d: 0,
      t: 1797202541259,
    },
    adRenderEnvelope: {
      k: "p256",
      epk: "BKOxN/UobOFxVNGKAbRmH9FibZ0TgQCNj9m9D5LUebzLhlXzdJ2HkaGorJ7cC440EJA8DdhusAXFimu0UCZw44M=",
      iv: "DMPBNdP4PFY6PXaH",
      ct: "z2p5RYcVQLzCG9nohRR87tO+V2qS955W+6EoSdjZNhbPPFFzb1lcXEVHpLWXB2P/UUkctr7zxYSroPx6ZtJ4I7Va0sVjB3ZODGxw70FZit229KKNmLZA4MPDAIbjJTI=",
    },
  };

  const ADMIN_SESSION_STORAGE = "nur_butik_e2ee_admin_session_v3";
  const CATALOG_CACHE_KEY = "nur_butik_pub_cat_cache_v4";
  const OWNER_IGNORE_DEVICE_KEY = "nur_butik_owner_ignore_device_v1";
  const DEFAULT_CATALOG_SETTINGS = {
    stockDisplayMode: "exact", // 'exact' | 'low_only' | 'status_only'
    lowStockThreshold: 3,
  };

  const subtle = global.crypto && global.crypto.subtle;

  let cachedPublicKey = null;
  let unlockedPrivateKey = null;
  let unlockedPkcs8B64 = null;
  let unlockedKeyVersionMs = 0;
  let isUsingDefaultPassword = true;
  let visitTrackedThisPageLoad = false;
  let latestMemoryCatalog = null;
  const memoryEnvelopes = new Map();
  const memoryVisitorEnvelopes = new Map();
  const decryptedVisitorCache = new Map();
  const decryptedVisitorRuleCache = new Map();
  const blobObjectCache = new Map();

  function normalizeStockQty(val) {
    if (val === null || val === undefined || val === "") return null;
    const n = Number(val);
    if (!Number.isFinite(n)) return null;
    return Math.max(0, Math.min(99999, Math.floor(n)));
  }

  function normalizeCatalogSettings(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const mode = ["exact", "low_only", "status_only"].includes(src.stockDisplayMode)
      ? src.stockDisplayMode
      : DEFAULT_CATALOG_SETTINGS.stockDisplayMode;
    const rawThresh = Number(src.lowStockThreshold);
    const lowStockThreshold =
      Number.isFinite(rawThresh) && rawThresh >= 1 && rawThresh <= 100
        ? Math.floor(rawThresh)
        : DEFAULT_CATALOG_SETTINGS.lowStockThreshold;
    return {
      stockDisplayMode: mode,
      lowStockThreshold,
    };
  }

  /* ==========================================================================
     Binary & Web Crypto Utilities (ECDH P-256 + SHA-256 + AES-256-GCM)
     ========================================================================== */

  function bytesToB64(bytes) {
    const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    let bin = "";
    for (let i = 0; i < u8.length; i++) {
      bin += String.fromCharCode(u8[i]);
    }
    return btoa(bin);
  }

  function b64ToBytes(b64) {
    const bin = atob(b64);
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      u8[i] = bin.charCodeAt(i);
    }
    return u8;
  }

  function randomHex(byteLen) {
    const arr = new Uint8Array(byteLen);
    global.crypto.getRandomValues(arr);
    return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
  }

  function formatSofiaNow() {
    try {
      return new Date().toLocaleString("bg-BG", {
        timeZone: "Europe/Sofia",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return new Date().toLocaleString("bg-BG");
    }
  }

  function sofiaTodayPrefix() {
    try {
      return new Date()
        .toLocaleDateString("bg-BG", {
          timeZone: "Europe/Sofia",
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        })
        .replace(/\s*г\.?$/, "");
    } catch {
      return "";
    }
  }

  async function sha256Hex(str) {
    const data = new TextEncoder().encode(str);
    const digest = await subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  }

  async function getOrderLookupHash(orderNumber, phoneStr) {
    const normNum = String(orderNumber || "").trim().toUpperCase();
    const digits = String(phoneStr || "").replace(/\D/g, "");
    const last4 = digits.slice(-4);
    if (!normNum || last4.length < 4) return null;
    return (await sha256Hex(`nur_st_v3:${normNum}:${last4}`)).slice(0, 28);
  }

  async function getPublicKey() {
    if (cachedPublicKey) return cachedPublicKey;
    cachedPublicKey = await subtle.importKey(
      "raw",
      b64ToBytes(CLOUD_CONFIG.publicKeyRawB64),
      { name: "ECDH", namedCurve: "P-256" },
      false,
      []
    );
    return cachedPublicKey;
  }

  async function deriveWrappingKey(password, saltBytes, iterations) {
    const baseKey = await subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      "PBKDF2",
      false,
      ["deriveKey"]
    );
    return subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: saltBytes,
        iterations: Number(iterations || 210000),
        hash: "SHA-256",
      },
      baseKey,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }

  async function deriveEcdhAesKey(privateKey, publicKey, usage) {
    const sharedBits = await subtle.deriveBits(
      { name: "ECDH", public: publicKey },
      privateKey,
      256
    );
    const keyHash = await subtle.digest("SHA-256", sharedBits);
    return subtle.importKey("raw", keyHash, { name: "AES-GCM" }, false, [usage]);
  }

  async function encryptEventEnvelope(eventPayload) {
    const recipientPub = await getPublicKey();
    const ephPair = await subtle.generateKey(
      { name: "ECDH", namedCurve: "P-256" },
      true,
      ["deriveBits"]
    );
    const ephPubRaw = await subtle.exportKey("raw", ephPair.publicKey);
    const aesKey = await deriveEcdhAesKey(ephPair.privateKey, recipientPub, "encrypt");
    const iv = global.crypto.getRandomValues(new Uint8Array(12));
    const plainBytes = new TextEncoder().encode(JSON.stringify(eventPayload));
    const ctBuf = await subtle.encrypt({ name: "AES-GCM", iv }, aesKey, plainBytes);

    return {
      id: `ev_${Date.now()}_${randomHex(3)}`,
      ts: Date.now(),
      k: "p256",
      epk: bytesToB64(ephPubRaw),
      iv: bytesToB64(iv),
      ct: bytesToB64(ctBuf),
    };
  }

  async function decryptEventEnvelope(privKey, env) {
    if (!env || env.k !== "p256" || !env.epk || !env.iv || !env.ct) return null;
    const ephPub = await subtle.importKey(
      "raw",
      b64ToBytes(env.epk),
      { name: "ECDH", namedCurve: "P-256" },
      false,
      []
    );
    const aesKey = await deriveEcdhAesKey(privKey, ephPub, "decrypt");
    const plainBuf = await subtle.decrypt(
      { name: "AES-GCM", iv: b64ToBytes(env.iv) },
      aesKey,
      b64ToBytes(env.ct)
    );
    return JSON.parse(new TextDecoder().decode(plainBuf));
  }

  /* ==========================================================================
     Chunked Linked-Object Cloud Storage (< 685 bytes per object always)
     ========================================================================== */

  async function postRelayObj(name, data) {
    const resp = await fetch(CLOUD_CONFIG.relayBaseUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, data }),
    });
    if (!resp.ok) throw new Error(`Cloud POST HTTP ${resp.status}`);
    const obj = await resp.json();
    blobObjectCache.set(obj.id, obj.data);
    return obj.id;
  }

  async function getRelayObj(id, bypassCache = false) {
    if (!bypassCache && blobObjectCache.has(id)) {
      return blobObjectCache.get(id);
    }
    const resp = await fetch(`${CLOUD_CONFIG.relayBaseUrl}/${id}`, {
      method: "GET",
      cache: "no-store",
    });
    if (!resp.ok) throw new Error(`Cloud GET HTTP ${resp.status}`);
    const obj = await resp.json();
    if (bypassCache === false && obj && obj.data) {
      blobObjectCache.set(obj.id, obj.data);
    }
    return obj ? obj.data : null;
  }

  async function getRelayObjsBatch(ids) {
    const unique = Array.from(new Set((ids || []).filter(Boolean)));
    const missing = unique.filter((id) => !blobObjectCache.has(id));
    for (let i = 0; i < missing.length; i += 15) {
      const slice = missing.slice(i, i + 15);
      const qs = slice.map((id) => `id=${encodeURIComponent(id)}`).join("&");
      const resp = await fetch(`${CLOUD_CONFIG.relayBaseUrl}?${qs}`, {
        method: "GET",
        cache: "no-store",
      });
      if (resp.ok) {
        const arr = await resp.json();
        if (Array.isArray(arr)) {
          for (const item of arr) {
            if (item && item.id && item.data) {
              blobObjectCache.set(item.id, item.data);
            }
          }
        }
      }
    }
    return unique.map((id) => blobObjectCache.get(id) || null);
  }

  async function putRelayObj(id, name, data) {
    const resp = await fetch(`${CLOUD_CONFIG.relayBaseUrl}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, data }),
    });
    if (!resp.ok) throw new Error(`Cloud PUT HTTP ${resp.status}`);
    return await resp.json();
  }

  async function storeChunkedJson(objPayload, tag = "nb_chk") {
    const raw = JSON.stringify(objPayload);
    const slices = [];
    for (let pos = 0; pos < raw.length; pos += CHUNK_MAX_CHARS) {
      slices.push(raw.slice(pos, pos + CHUNK_MAX_CHARS));
    }
    if (slices.length === 0) slices.push("{}");

    let nextId = "";
    for (let idx = slices.length - 1; idx >= 0; idx--) {
      const data = nextId ? { c: slices[idx], n: nextId } : { c: slices[idx] };
      nextId = await postRelayObj(tag, data);
    }
    return nextId;
  }

  async function readChunkedJsonMany(headIds) {
    if (!Array.isArray(headIds) || headIds.length === 0) return [];
    // Prefetch first layer in batch
    await getRelayObjsBatch(headIds);

    const results = [];
    for (const headId of headIds) {
      try {
        let curId = headId;
        let assembled = "";
        let guard = 0;
        while (curId && guard < 120) {
          guard++;
          const node = await getRelayObj(curId, false);
          if (!node || typeof node.c !== "string") break;
          assembled += node.c;
          curId = node.n || "";
        }
        if (assembled) {
          results.push(JSON.parse(assembled));
        }
      } catch {
        // skip unreadable chunk
      }
    }
    return results;
  }

  async function fetchVaultArchive() {
    try {
      const resp = await fetch(
        `${CLOUD_CONFIG.vaultCdnUrl}?t=${Math.floor(Date.now() / 30000)}`,
        { cache: "no-store" }
      );
      if (!resp.ok) return null;
      return await resp.json();
    } catch {
      return null;
    }
  }

  async function mutateEventsIndex(mutatorFn) {
    let lastErr = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        let cur = { w: null, e: [], s: [], p: null };
        try {
          const data = await getRelayObj(CLOUD_CONFIG.eventsIndexId, true);
          if (data && typeof data === "object") {
            cur = {
              w: data.w || null,
              e: Array.isArray(data.e) ? [...data.e] : [],
              s: Array.isArray(data.s) ? [...data.s] : [],
              p: data.p || null,
            };
          }
        } catch {
          // fresh index
        }

        let next = await mutatorFn(cur);

        // Keep Root Index strictly < 680 bytes by rolling overflow IDs into an immutable linked page
        if (next.e.length > 5 || next.s.length > 4) {
          const overflowPageId = await postRelayObj("nb_pg", {
            e: next.e.slice(0, Math.max(0, next.e.length - 2)),
            s: next.s.slice(0, Math.max(0, next.s.length - 2)),
            p: next.p || null,
          });
          next = {
            w: next.w,
            e: next.e.slice(-2),
            s: next.s.slice(-2),
            p: overflowPageId,
          };
        }

        await putRelayObj(CLOUD_CONFIG.eventsIndexId, "nur_e2ee_idx_v2", next);
        return next;
      } catch (err) {
        lastErr = err;
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      }
    }
    throw lastErr || new Error("Грешка при синхронизация с облака.");
  }

  async function collectAllRelayIds() {
    const eventHeadIds = [];
    const statusHeadIds = [];
    let relayWrappedKey = null;

    const root = await getRelayObj(CLOUD_CONFIG.eventsIndexId, true);
    if (!root) return { relayWrappedKey: null, eventHeadIds: [], statusHeadIds: [] };
    relayWrappedKey = root.w || null;

    let page = root;
    let depth = 0;
    const pageEventLists = [];
    const pageStatusLists = [];

    while (page && depth < 30) {
      depth++;
      if (Array.isArray(page.e)) pageEventLists.unshift(page.e);
      if (Array.isArray(page.s)) pageStatusLists.unshift(page.s);
      if (page.p) {
        try {
          page = await getRelayObj(page.p, false);
        } catch {
          break;
        }
      } else {
        break;
      }
    }

    for (const arr of pageEventLists) eventHeadIds.push(...arr);
    for (const arr of pageStatusLists) statusHeadIds.push(...arr);
    return { relayWrappedKey, eventHeadIds, statusHeadIds };
  }

  function broadcastLiveSse(envelope) {
    try {
      fetch("https://ntfy.sh/", {
        method: "POST",
        body: JSON.stringify({
          topic: CLOUD_CONFIG.sseTopic,
          message: JSON.stringify(envelope),
        }),
      }).catch(() => {});
    } catch {
      // non-blocking
    }
  }

  function sendMobileRingPush(orderNumber, subtotalEur, itemCount) {
    try {
      fetch("https://ntfy.sh/", {
        method: "POST",
        body: JSON.stringify({
          topic: CLOUD_CONFIG.pushAlertTopic,
          title: `Нова поръчка ${orderNumber} — НУР ПАЗАР`,
          priority: 4,
          tags: ["shopping_bags"],
          message: `Постъпи нова поръчка (${itemCount} бр.) за ${Number(subtotalEur).toFixed(
            2
          )} € (+ доставка). Отворете Админ панела за адрес и телефон.`,
        }),
      }).catch(() => {});
    } catch {
      // non-blocking
    }
  }

  async function resolveActiveWrappedKey(vaultOpt, relayWrappedOpt) {
    const candidates = [CLOUD_CONFIG.fallbackWrappedPrivateKey];
    const vault = vaultOpt !== undefined ? vaultOpt : await fetchVaultArchive();
    if (vault && vault.wrappedPrivateKey && vault.wrappedPrivateKey.c) {
      candidates.push(vault.wrappedPrivateKey);
    }
    if (relayWrappedOpt !== undefined) {
      if (relayWrappedOpt && relayWrappedOpt.c) candidates.push(relayWrappedOpt);
    } else {
      try {
        const root = await getRelayObj(CLOUD_CONFIG.eventsIndexId, true);
        if (root && root.w && root.w.c) candidates.push(root.w);
      } catch {
        // fallback to vault
      }
    }
    candidates.sort((a, b) => Number(b.t || 0) - Number(a.t || 0));
    return candidates[0];
  }

  /* ==========================================================================
     Public Storefront Methods
     ========================================================================== */

  async function pollNtfyCatalogUpdates() {
    if (!CLOUD_CONFIG.catalogTopic) return [];
    try {
      const resp = await fetch(
        `https://ntfy.sh/${CLOUD_CONFIG.catalogTopic}/json?poll=1&since=12h`,
        {
          method: "GET",
          credentials: "omit",
          cache: "no-store",
        }
      );
      if (!resp.ok) return [];
      const text = await resp.text();
      if (!text) return [];
      const updates = [];
      for (const line of text.split("\n")) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const outer = JSON.parse(trimmed);
          if (outer && outer.event && outer.event !== "message") continue;
          const msgStr =
            outer && typeof outer.message === "string" ? outer.message : trimmed;
          const payload = JSON.parse(msgStr);
          if (
            payload &&
            (payload.type === "catalog_snapshot" || payload.type === "catalog_overrides")
          ) {
            updates.push(payload);
          }
        } catch {
          // skip non-JSON line
        }
      }
      updates.sort((a, b) => Number(a.updatedAt || a.ts || 0) - Number(b.updatedAt || b.ts || 0));
      return updates;
    } catch {
      return [];
    }
  }

  async function publishNtfyCatalogUpdate(nextCatalog) {
    if (!CLOUD_CONFIG.catalogTopic) return false;
    try {
      const fullMsg = JSON.stringify({
        type: "catalog_snapshot",
        updatedAt: nextCatalog.updatedAt,
        catalog: nextCatalog,
      });
      const bodyStr =
        fullMsg.length <= 3700
          ? fullMsg
          : JSON.stringify({
              type: "catalog_overrides",
              updatedAt: nextCatalog.updatedAt,
              productOverrides: nextCatalog.productOverrides || {},
              catalogSettings: nextCatalog.catalogSettings || DEFAULT_CATALOG_SETTINGS,
            });
      if (bodyStr.length > 3950) return false;
      const resp = await fetch(`https://ntfy.sh/${CLOUD_CONFIG.catalogTopic}`, {
        method: "POST",
        credentials: "omit",
        cache: "no-store",
        body: bodyStr,
      });
      return resp.ok;
    } catch {
      return false;
    }
  }

  async function getPublicCatalog(forceFresh = false) {
    if (!forceFresh) {
      if (latestMemoryCatalog) {
        return latestMemoryCatalog;
      }
      try {
        const raw = sessionStorage.getItem(CATALOG_CACHE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Date.now() - Number(parsed.ts || 0) < 45000 && parsed.catalog) {
            return {
              customProducts: Array.isArray(parsed.catalog.customProducts)
                ? parsed.catalog.customProducts
                : [],
              productOverrides: parsed.catalog.productOverrides || {},
              catalogSettings: normalizeCatalogSettings(parsed.catalog.catalogSettings),
              updatedAt: Number(parsed.catalog.updatedAt || 0),
            };
          }
        }
      } catch {
        // ignore
      }
    }

    let bestCatalog = {
      customProducts: [],
      productOverrides: {},
      catalogSettings: normalizeCatalogSettings(null),
      updatedAt: 0,
    };

    const [vault, ntfyUpdates, relayCat] = await Promise.all([
      fetchVaultArchive(),
      pollNtfyCatalogUpdates(),
      (async () => {
        try {
          const catPtr = await getRelayObj(CLOUD_CONFIG.catalogIndexId, true);
          if (catPtr && catPtr.h) {
            const decoded = await readChunkedJsonMany([catPtr.h]);
            if (decoded[0]) {
              return {
                customProducts: Array.isArray(decoded[0].customProducts)
                  ? decoded[0].customProducts
                  : [],
                productOverrides: decoded[0].productOverrides || {},
                catalogSettings: normalizeCatalogSettings(decoded[0].catalogSettings),
                updatedAt: Number(catPtr.t || decoded[0].updatedAt || 0),
              };
            }
          }
        } catch {
          // ignore relay failure
        }
        return null;
      })(),
    ]);

    if (vault && vault.publicCatalog) {
      bestCatalog = {
        customProducts: Array.isArray(vault.publicCatalog.customProducts)
          ? vault.publicCatalog.customProducts
          : [],
        productOverrides: vault.publicCatalog.productOverrides || {},
        catalogSettings: normalizeCatalogSettings(vault.publicCatalog.catalogSettings),
        updatedAt: Number(vault.publicCatalog.updatedAt || 0),
      };
    }

    if (relayCat && relayCat.updatedAt >= bestCatalog.updatedAt) {
      bestCatalog = relayCat;
    }

    for (const upd of ntfyUpdates) {
      const updTs = Number(upd.updatedAt || upd.ts || 0);
      if (upd.type === "catalog_snapshot" && upd.catalog && updTs >= bestCatalog.updatedAt) {
        bestCatalog = {
          customProducts: Array.isArray(upd.catalog.customProducts)
            ? upd.catalog.customProducts
            : [],
          productOverrides: upd.catalog.productOverrides || {},
          catalogSettings: normalizeCatalogSettings(upd.catalog.catalogSettings),
          updatedAt: updTs,
        };
      } else if (upd.type === "catalog_overrides" && updTs > bestCatalog.updatedAt) {
        const mergedOverrides = upd.productOverrides || {};
        bestCatalog = {
          customProducts: (bestCatalog.customProducts || []).map((cp) => {
            const ov = mergedOverrides[cp.id];
            return ov ? { ...cp, ...ov } : cp;
          }),
          productOverrides: mergedOverrides,
          catalogSettings: normalizeCatalogSettings(
            upd.catalogSettings || bestCatalog.catalogSettings
          ),
          updatedAt: updTs,
        };
      }
    }

    if (latestMemoryCatalog && Number(latestMemoryCatalog.updatedAt || 0) >= bestCatalog.updatedAt) {
      bestCatalog = latestMemoryCatalog;
    } else {
      latestMemoryCatalog = bestCatalog;
    }

    try {
      sessionStorage.setItem(
        CATALOG_CACHE_KEY,
        JSON.stringify({ ts: Date.now(), catalog: bestCatalog })
      );
    } catch {
      // ignore
    }
    return bestCatalog;
  }

  function applyProductPatchToCatalog(cat, productId, rawPatch) {
    const patch = { ...(rawPatch || {}) };
    const cur = { ...(cat.productOverrides[productId] || {}) };
    const existingCustom = (cat.customProducts || []).find((cp) => cp.id === productId);
    const existingQty = normalizeStockQty(
      cur.stockQty !== undefined ? cur.stockQty : existingCustom ? existingCustom.stockQty : null
    );

    if (Object.prototype.hasOwnProperty.call(patch, "stockQty")) {
      const normQty = normalizeStockQty(patch.stockQty);
      cur.stockQty = normQty;
      if (normQty === 0) {
        cur.inStock = false;
      } else if (normQty !== null && normQty > 0 && patch.inStock === undefined) {
        cur.inStock = true;
      }
      delete patch.stockQty;
    }

    Object.keys(patch).forEach((k) => {
      if (patch[k] !== undefined) cur[k] = patch[k];
    });

    if (patch.inStock === false && !Object.prototype.hasOwnProperty.call(rawPatch || {}, "stockQty")) {
      if (existingQty !== null) {
        cur.stockQty = 0;
      }
    } else if (
      patch.inStock === true &&
      !Object.prototype.hasOwnProperty.call(rawPatch || {}, "stockQty")
    ) {
      if (existingQty === 0) {
        cur.stockQty = 1;
      }
    }

    cat.productOverrides[productId] = cur;
    cat.customProducts = (cat.customProducts || []).map((cp) => {
      if (cp.id !== productId) return cp;
      const merged = { ...cp, ...cur };
      return merged;
    });
  }

  async function adjustCatalogStockForItems(items, direction = -1) {
    if (!Array.isArray(items) || items.length === 0) {
      return { adjusted: {}, changed: false };
    }
    const qtyByProd = {};
    for (const item of items) {
      const pid = String(item.productId || "").trim();
      const q = Math.max(0, Math.floor(Number(item.qty || 0)));
      if (!pid || q <= 0) continue;
      qtyByProd[pid] = (qtyByProd[pid] || 0) + q;
    }
    const pids = Object.keys(qtyByProd);
    if (pids.length === 0) return { adjusted: {}, changed: false };

    const adjusted = {};
    let changed = false;

    const updated = await savePublicCatalogUpdate((cat) => {
      for (const pid of pids) {
        const curOv = cat.productOverrides[pid] || {};
        const customItem = (cat.customProducts || []).find((cp) => cp.id === pid);
        const rawStock =
          curOv.stockQty !== undefined
            ? curOv.stockQty
            : customItem && customItem.stockQty !== undefined
            ? customItem.stockQty
            : null;
        const currentQty = normalizeStockQty(rawStock);
        if (currentQty === null) continue;

        const delta = qtyByProd[pid] * (direction < 0 ? -1 : 1);
        const nextQty = Math.max(0, Math.min(99999, currentQty + delta));
        applyProductPatchToCatalog(cat, pid, {
          stockQty: nextQty,
          inStock: nextQty > 0,
        });
        adjusted[pid] = qtyByProd[pid];
        changed = true;
      }
      return cat;
    }, { skipWriteIfUnchanged: true, checkChanged: () => changed });

    return { adjusted, changed, catalog: updated };
  }

  function detectCourier(officeText) {
    const low = String(officeText || "").toLowerCase();
    if (low.includes("спиди") || low.includes("speedy")) return "speedy";
    return "econt";
  }

  async function createCustomerOrder(payload, source = "storefront") {
    const items = (payload.items || []).map((item) => {
      let img = String(item.image || "");
      if (img.startsWith("data:") && img.length > 20000) {
        img = "images/choco-musk.jpg?v=3";
      }
      return {
        productId: String(item.productId || ""),
        name: String(item.name || "").trim(),
        subtitle: String(item.subtitle || "").trim(),
        image: img,
        priceEur: Number(Number(item.priceEur || 0).toFixed(2)),
        qty: Math.max(1, Number(item.qty || 1)),
      };
    });

    const subtotalEur = Number(
      items.reduce((s, i) => s + i.priceEur * i.qty, 0).toFixed(2)
    );
    const totalQty = items.reduce((s, i) => s + i.qty, 0);
    const createdAt = formatSofiaNow();
    const orderNumber =
      payload.orderNumber || `#NUR-${Math.floor(100000 + Math.random() * 900000)}`;

    // Deduct tracked warehouse quantities automatically for real/manual orders (skip demo orders)
    let stockDeductedMap = {};
    if (source !== "admin_demo") {
      try {
        const stockRes = await adjustCatalogStockForItems(items, -1);
        if (stockRes && stockRes.changed) {
          stockDeductedMap = stockRes.adjusted;
        }
      } catch {
        // Never block order placement if stock write transiently fails
      }
    }

    const resolvedTraffic =
      payload.traffic && typeof payload.traffic === "object" && payload.traffic.src
        ? {
            src: String(payload.traffic.src || "").trim().slice(0, 48),
            ref: String(payload.traffic.ref || "").trim().slice(0, 96),
            campaign: String(payload.traffic.campaign || "").trim().slice(0, 64),
            productHint: String(payload.traffic.productHint || "").trim().slice(0, 64),
          }
        : source === "storefront"
        ? getOrCaptureTrafficAttribution()
        : { src: "Админ (Ръчна)", ref: "Ръчно въведена", campaign: "", productHint: "" };

    const orderObj = {
      id: `ord_${Date.now()}_${randomHex(3)}`,
      orderNumber,
      createdAt,
      createdAtIso: new Date().toISOString(),
      updatedAt: createdAt,
      status: "new",
      courier: detectCourier(payload.customer?.office),
      trackingNumber: "",
      adminNote: "",
      deliveryMethod: payload.deliveryMethod || "econt_office",
      deliveryLabel:
        payload.deliveryLabel ||
        (payload.deliveryMethod === "courier_address"
          ? "До личен адрес"
          : "До офис на Еконт / Спиди"),
      customer: {
        name: String(payload.customer?.name || "").trim(),
        phone: String(payload.customer?.phone || "").trim(),
        city: String(payload.customer?.city || "").trim(),
        office: String(payload.customer?.office || "").trim(),
        note: String(payload.customer?.note || "").trim(),
      },
      items,
      totalQty,
      subtotalEur,
      subtotalBgn: Number((subtotalEur * BGN_PER_EUR).toFixed(2)),
      stockDeductedMap,
      source,
      traffic: resolvedTraffic,
    };

    const envelope = await encryptEventEnvelope({
      type: "order_create",
      order: orderObj,
    });
    memoryEnvelopes.set(envelope.id, envelope);

    const envHeadId = await storeChunkedJson(envelope, "nb_ev");

    let statusHeadId = null;
    const statusHash = await getOrderLookupHash(orderNumber, orderObj.customer.phone);
    if (statusHash) {
      statusHeadId = await storeChunkedJson(
        {
          h: statusHash,
          v: {
            orderNumber,
            createdAt,
            status: "new",
            courier: orderObj.courier,
            trackingNumber: "",
            subtotalEur,
            items: items.map((i) => ({ name: i.name, qty: i.qty, priceEur: i.priceEur })),
          },
        },
        "nb_st"
      );
    }

    await mutateEventsIndex((cur) => {
      cur.e.push(envHeadId);
      if (statusHeadId) cur.s.push(statusHeadId);
      return cur;
    });

    broadcastLiveSse(envelope);
    if (source === "storefront") {
      sendMobileRingPush(orderNumber, subtotalEur, totalQty);
    }

    return orderObj;
  }

  async function checkOrderStatuses(lookups) {
    if (!Array.isArray(lookups) || lookups.length === 0) return [];
    const mergedHashes = {};

    const vault = await fetchVaultArchive();
    if (vault && vault.statusHashes) {
      Object.assign(mergedHashes, vault.statusHashes);
    }

    try {
      const { statusHeadIds } = await collectAllRelayIds();
      const statusEntries = await readChunkedJsonMany(statusHeadIds);
      for (const entry of statusEntries) {
        if (entry && entry.h && entry.v) {
          mergedHashes[entry.h] = entry.v;
        }
      }
    } catch {
      // fallback to vault
    }

    const found = [];
    for (const item of lookups) {
      const h = await getOrderLookupHash(item.orderNumber, item.phoneLast4);
      if (h && mergedHashes[h]) {
        found.push(mergedHashes[h]);
      }
    }
    return found;
  }

  /* ==========================================================================
     Admin Authentication & Session Management
     ========================================================================== */

  async function tryRestoreSavedAdminSession() {
    if (unlockedPrivateKey) return true;
    const raw =
      localStorage.getItem(ADMIN_SESSION_STORAGE) ||
      sessionStorage.getItem(ADMIN_SESSION_STORAGE);
    if (!raw) return false;

    try {
      const saved = JSON.parse(raw);
      if (!saved || !saved.pkcs8B64) return false;

      const activeWrap = await resolveActiveWrappedKey();
      if (
        saved.keyVersionMs &&
        activeWrap.t &&
        Number(saved.keyVersionMs) < Number(activeWrap.t)
      ) {
        adminLogout();
        return false;
      }

      unlockedPrivateKey = await subtle.importKey(
        "pkcs8",
        b64ToBytes(saved.pkcs8B64),
        { name: "ECDH", namedCurve: "P-256" },
        false,
        ["deriveBits"]
      );
      unlockedPkcs8B64 = saved.pkcs8B64;
      unlockedKeyVersionMs = Number(activeWrap.t || saved.keyVersionMs || 0);
      isUsingDefaultPassword = Boolean(activeWrap.d);
      return true;
    } catch {
      adminLogout();
      return false;
    }
  }

  async function adminLogin(password, rememberMe = true) {
    if (!subtle) {
      if (global.location && global.location.protocol === "http:" && global.location.hostname !== "localhost" && global.location.hostname !== "127.0.0.1") {
        global.location.href = `https://${global.location.host}${global.location.pathname}${global.location.search}`;
      }
      throw new Error(
        "Криптираният вход изисква защитена връзка (https://). Изчакайте малко активирането на SSL сертификата за https://nurpazar.com/admin.html."
      );
    }
    const activeWrap = await resolveActiveWrappedKey();
    let unwrappedBuf;
    try {
      const wrapKey = await deriveWrappingKey(
        password,
        b64ToBytes(activeWrap.s),
        activeWrap.i
      );
      unwrappedBuf = await subtle.decrypt(
        { name: "AES-GCM", iv: b64ToBytes(activeWrap.v) },
        wrapKey,
        b64ToBytes(activeWrap.c)
      );
    } catch {
      throw new Error("Грешна админ парола.");
    }

    unlockedPrivateKey = await subtle.importKey(
      "pkcs8",
      unwrappedBuf,
      { name: "ECDH", namedCurve: "P-256" },
      false,
      ["deriveBits"]
    );
    unlockedPkcs8B64 = bytesToB64(unwrappedBuf);
    unlockedKeyVersionMs = Number(activeWrap.t || Date.now());
    isUsingDefaultPassword = Boolean(activeWrap.d);

    const sessionPayload = JSON.stringify({
      pkcs8B64: unlockedPkcs8B64,
      keyVersionMs: unlockedKeyVersionMs,
    });
    if (rememberMe) {
      localStorage.setItem(ADMIN_SESSION_STORAGE, sessionPayload);
      sessionStorage.removeItem(ADMIN_SESSION_STORAGE);
    } else {
      sessionStorage.setItem(ADMIN_SESSION_STORAGE, sessionPayload);
      localStorage.removeItem(ADMIN_SESSION_STORAGE);
    }

    return {
      ok: true,
      isDefaultPassword: isUsingDefaultPassword,
    };
  }

  function adminLogout() {
    unlockedPrivateKey = null;
    unlockedPkcs8B64 = null;
    decryptedVisitorCache.clear();
    decryptedVisitorRuleCache.clear();
    localStorage.removeItem(ADMIN_SESSION_STORAGE);
    sessionStorage.removeItem(ADMIN_SESSION_STORAGE);
  }

  function isAdminUnlocked() {
    return Boolean(unlockedPrivateKey);
  }

  async function pollNtfyTopicEnvelopes(topic, idPrefix = "") {
    if (!topic) return [];
    try {
      const resp = await fetch(`https://ntfy.sh/${topic}/json?poll=1&since=12h`, {
        method: "GET",
        credentials: "omit",
        cache: "no-store",
      });
      if (!resp.ok) return [];
      const text = await resp.text();
      if (!text) return [];
      const out = [];
      const lines = text.split("\n");
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const outer = JSON.parse(trimmed);
          if (outer && outer.event && outer.event !== "message") continue;
          const msgStr = outer && typeof outer.message === "string" ? outer.message : trimmed;
          const env = JSON.parse(msgStr);
          if (env && env.id && env.k === "p256") {
            if (!idPrefix || String(env.id).startsWith(idPrefix)) {
              out.push(env);
            }
          }
        } catch {
          // skip non-JSON line
        }
      }
      return out;
    } catch {
      return [];
    }
  }

  /* ==========================================================================
     Admin State Replay & Mutations
     ========================================================================== */

  function isTikTokOrder(order) {
    const src = String(order?.traffic?.src || order?.source || "").toLowerCase();
    const ref = String(order?.traffic?.ref || "").toLowerCase();
    return src.includes("tiktok") || src === "tt" || ref.includes("tiktok");
  }

  function computeStats(orders) {
    const todayPrefix = sofiaTodayPrefix();
    const stats = {
      totalOrders: orders.length,
      newCount: 0,
      confirmedCount: 0,
      shippedCount: 0,
      deliveredCount: 0,
      cancelledCount: 0,
      todayCount: 0,
      activeRevenueEur: 0,
      activeRevenueBgn: 0,
      tiktokOrdersCount: 0,
      tiktokActiveOrdersCount: 0,
      tiktokRevenueEur: 0,
      tiktokRevenueBgn: 0,
    };

    for (const o of orders) {
      const st = o.status || "new";
      const amt = Number(o.subtotalEur || 0);
      const fromTikTok = isTikTokOrder(o);
      if (fromTikTok) {
        stats.tiktokOrdersCount++;
      }
      if (todayPrefix && String(o.createdAt || "").startsWith(todayPrefix)) {
        stats.todayCount++;
      }
      if (st === "new") stats.newCount++;
      else if (st === "confirmed") stats.confirmedCount++;
      else if (st === "shipped") stats.shippedCount++;
      else if (st === "delivered") stats.deliveredCount++;
      else if (st === "cancelled") stats.cancelledCount++;

      if (st !== "cancelled") {
        stats.activeRevenueEur += amt;
        if (fromTikTok) {
          stats.tiktokActiveOrdersCount++;
          stats.tiktokRevenueEur += amt;
        }
      }
    }

    stats.activeRevenueEur = Number(stats.activeRevenueEur.toFixed(2));
    stats.activeRevenueBgn = Number((stats.activeRevenueEur * BGN_PER_EUR).toFixed(2));
    stats.tiktokRevenueEur = Number(stats.tiktokRevenueEur.toFixed(2));
    stats.tiktokRevenueBgn = Number((stats.tiktokRevenueEur * BGN_PER_EUR).toFixed(2));
    return stats;
  }

  async function adminLoadBootstrap() {
    if (!unlockedPrivateKey) {
      const restored = await tryRestoreSavedAdminSession();
      if (!restored) throw new Error("Необходим е вход в Админ панела.");
    }

    const [vault, catalog, liveTopicEnvelopes] = await Promise.all([
      fetchVaultArchive(),
      getPublicCatalog(true),
      pollNtfyTopicEnvelopes(CLOUD_CONFIG.sseTopic, "ev_"),
    ]);

    let relayWrappedKey = null;
    let relayEnvelopes = [];
    let relayError = null;
    try {
      const collected = await collectAllRelayIds();
      relayWrappedKey = collected.relayWrappedKey;
      relayEnvelopes = await readChunkedJsonMany(collected.eventHeadIds);
    } catch (err) {
      if (!vault && liveTopicEnvelopes.length === 0) {
        relayError = err.message;
      }
    }

    const activeWrap = await resolveActiveWrappedKey(vault, relayWrappedKey);
    if (
      unlockedKeyVersionMs &&
      activeWrap.t &&
      Number(unlockedKeyVersionMs) < Number(activeWrap.t)
    ) {
      adminLogout();
      throw new Error("Паролата беше променена. Моля, влезте с новата парола.");
    }
    isUsingDefaultPassword = Boolean(activeWrap.d);

    const envById = new Map();
    for (const e of (vault && vault.archivedEvents) || []) {
      if (e && e.id) envById.set(e.id, e);
    }
    for (const e of liveTopicEnvelopes) {
      if (e && e.id) envById.set(e.id, e);
    }
    for (const e of relayEnvelopes) {
      if (e && e.id) envById.set(e.id, e);
    }
    for (const [id, e] of memoryEnvelopes.entries()) {
      envById.set(id, e);
    }

    const sortedEnvelopes = Array.from(envById.values()).sort(
      (a, b) => Number(a.ts || 0) - Number(b.ts || 0)
    );

    const ordersMap = new Map();
    for (const env of sortedEnvelopes) {
      try {
        const ev = await decryptEventEnvelope(unlockedPrivateKey, env);
        if (!ev || !ev.type) continue;

        if (ev.type === "order_create" && ev.order && ev.order.id) {
          ordersMap.set(ev.order.id, { ...ev.order });
        } else if (ev.type === "order_patch" && ev.orderId && ordersMap.has(ev.orderId)) {
          const target = ordersMap.get(ev.orderId);
          const p = ev.patch || {};
          if (p.status !== undefined) target.status = p.status;
          if (p.trackingNumber !== undefined) target.trackingNumber = p.trackingNumber;
          if (p.courier !== undefined) target.courier = p.courier;
          if (p.adminNote !== undefined) target.adminNote = p.adminNote;
          target.customer = target.customer || {};
          if (p.customerName) target.customer.name = p.customerName;
          if (p.customerPhone) target.customer.phone = p.customerPhone;
          if (p.customerCity) target.customer.city = p.customerCity;
          if (p.customerOffice) target.customer.office = p.customerOffice;
          if (p.customerNote !== undefined) target.customer.note = p.customerNote;
          target.updatedAt = ev.updatedAt || formatSofiaNow();
        } else if (ev.type === "order_delete" && ev.orderId) {
          ordersMap.delete(ev.orderId);
        }
      } catch {
        // skip undecryptable envelope
      }
    }

    const orders = Array.from(ordersMap.values()).reverse();

    return {
      ok: true,
      orders,
      stats: computeStats(orders),
      customProducts: catalog.customProducts || [],
      productOverrides: catalog.productOverrides || {},
      catalogSettings: normalizeCatalogSettings(catalog.catalogSettings),
      settings: {
        isDefaultPassword: isUsingDefaultPassword,
        pushAlertTopic: CLOUD_CONFIG.pushAlertTopic,
      },
      sync: {
        persistent: true,
        lastSyncedAt: formatSofiaNow(),
        lastSyncError: relayError,
      },
    };
  }

  function buildItemsFromDeductedMap(existingOrder) {
    if (!existingOrder || existingOrder.source === "admin_demo") return [];
    const map = existingOrder.stockDeductedMap;
    if (!map || typeof map !== "object") return [];
    return Object.entries(map)
      .map(([productId, qty]) => ({
        productId,
        qty: Math.max(0, Math.floor(Number(qty || 0))),
      }))
      .filter((x) => x.productId && x.qty > 0);
  }

  async function adminUpdateOrder(orderId, patch, existingOrder) {
    if (!unlockedPrivateKey) throw new Error("Сесията е изтекла.");
    const updatedAt = formatSofiaNow();
    const envelope = await encryptEventEnvelope({
      type: "order_patch",
      orderId,
      patch,
      updatedAt,
    });
    memoryEnvelopes.set(envelope.id, envelope);

    const envHeadId = await storeChunkedJson(envelope, "nb_ev");

    let statusHeadId = null;
    if (existingOrder && existingOrder.orderNumber) {
      const ph = patch.customerPhone || existingOrder.customer?.phone || "";
      const statusHash = await getOrderLookupHash(existingOrder.orderNumber, ph);
      if (statusHash) {
        statusHeadId = await storeChunkedJson(
          {
            h: statusHash,
            v: {
              orderNumber: existingOrder.orderNumber,
              createdAt: existingOrder.createdAt,
              status: patch.status ?? existingOrder.status ?? "new",
              courier: patch.courier ?? existingOrder.courier ?? "econt",
              trackingNumber:
                patch.trackingNumber ?? existingOrder.trackingNumber ?? "",
              subtotalEur: existingOrder.subtotalEur,
              items: (existingOrder.items || []).map((i) => ({
                name: i.name,
                qty: i.qty,
                priceEur: i.priceEur,
              })),
            },
          },
          "nb_st"
        );
      }
    }

    await mutateEventsIndex((cur) => {
      cur.e.push(envHeadId);
      if (statusHeadId) cur.s.push(statusHeadId);
      return cur;
    });

    broadcastLiveSse(envelope);

    // Sync warehouse stock automatically when order transitions to/from 'cancelled'
    let stockDeltaDirection = 0;
    let stockAdjusted = {};
    if (existingOrder && patch && patch.status !== undefined) {
      const prevSt = existingOrder.status || "new";
      const nextSt = patch.status;
      const deductedItems = buildItemsFromDeductedMap(existingOrder);
      if (deductedItems.length > 0) {
        if (prevSt !== "cancelled" && nextSt === "cancelled") {
          try {
            const res = await adjustCatalogStockForItems(deductedItems, 1);
            if (res.changed) {
              stockDeltaDirection = 1;
              stockAdjusted = res.adjusted;
            }
          } catch {
            // non-blocking
          }
        } else if (prevSt === "cancelled" && nextSt !== "cancelled") {
          try {
            const res = await adjustCatalogStockForItems(deductedItems, -1);
            if (res.changed) {
              stockDeltaDirection = -1;
              stockAdjusted = res.adjusted;
            }
          } catch {
            // non-blocking
          }
        }
      }
    }

    return { ok: true, stockDeltaDirection, stockAdjusted };
  }

  async function adminDeleteOrder(orderId, existingOrder = null) {
    if (!unlockedPrivateKey) throw new Error("Сесията е изтекла.");
    const envelope = await encryptEventEnvelope({
      type: "order_delete",
      orderId,
    });
    memoryEnvelopes.set(envelope.id, envelope);

    const envHeadId = await storeChunkedJson(envelope, "nb_ev");
    await mutateEventsIndex((cur) => {
      cur.e.push(envHeadId);
      return cur;
    });

    broadcastLiveSse(envelope);

    let stockDeltaDirection = 0;
    let stockAdjusted = {};
    if (existingOrder && (existingOrder.status || "new") !== "cancelled") {
      const deductedItems = buildItemsFromDeductedMap(existingOrder);
      if (deductedItems.length > 0) {
        try {
          const res = await adjustCatalogStockForItems(deductedItems, 1);
          if (res.changed) {
            stockDeltaDirection = 1;
            stockAdjusted = res.adjusted;
          }
        } catch {
          // non-blocking
        }
      }
    }

    return { ok: true, stockDeltaDirection, stockAdjusted };
  }

  async function savePublicCatalogUpdate(updaterFn, opts = {}) {
    const current = await getPublicCatalog(true);
    const working = {
      customProducts: (current.customProducts || []).map((p) => ({ ...p })),
      productOverrides: JSON.parse(JSON.stringify(current.productOverrides || {})),
      catalogSettings: normalizeCatalogSettings(current.catalogSettings),
    };
    const next = updaterFn(working);
    if (opts.skipWriteIfUnchanged && typeof opts.checkChanged === "function" && !opts.checkChanged()) {
      return current;
    }

    next.catalogSettings = normalizeCatalogSettings(next.catalogSettings);
    next.updatedAt = Math.max(Date.now(), Number(current.updatedAt || 0) + 1);

    let relayOk = false;
    let relayErr = null;
    try {
      const headId = await storeChunkedJson(next, "nb_cat");
      await putRelayObj(CLOUD_CONFIG.catalogIndexId, "nur_cat_idx_v2", {
        h: headId,
        t: next.updatedAt,
      });
      relayOk = true;
    } catch (err) {
      relayErr = err;
    }

    const ntfyOk = await publishNtfyCatalogUpdate(next);

    if (!relayOk && !ntfyOk) {
      throw relayErr || new Error("Грешка при запис на каталога в облака.");
    }

    latestMemoryCatalog = next;
    try {
      sessionStorage.setItem(
        CATALOG_CACHE_KEY,
        JSON.stringify({ ts: Date.now(), catalog: next })
      );
    } catch {
      // ignore
    }
    return next;
  }

  async function adminSaveProduct(payload) {
    if (!unlockedPrivateKey) throw new Error("Сесията е изтекла.");
    const prodId = payload.id || `custom-${Date.now()}`;
    const isPerfume = payload.type === "perfume";
    const normStock = normalizeStockQty(payload.stockQty);
    const effectiveInStock =
      normStock !== null ? normStock > 0 : payload.inStock !== false;
    const newItem = {
      id: prodId,
      type: payload.type,
      name: String(payload.name || "").trim(),
      subtitle: isPerfume
        ? "6 ml рол-он шишенце • 0% Алкохол"
        : "Кадифен килим / Сеждаде • ~ 70 × 110 см",
      badge: isPerfume ? "0% Алкохол • 6 ml Рол-он" : "Меко Кадифе",
      priceEur: Number(Number(payload.priceEur || 10).toFixed(2)),
      image: payload.image,
      shortNotes: String(payload.shortNotes || "").trim(),
      description: `${String(payload.name || "").trim()} — ${String(
        payload.shortNotes || ""
      ).trim()}. Изпраща се с Еконт или Спиди с опция Преглед (доставката е за сметка на купувача).`,
      inStock: effectiveInStock,
      stockQty: normStock,
      specs: {
        format: isPerfume
          ? "6 ml стъклено рол-он шишенце със сребриста капачка"
          : "Стандартен размер ~ 70 × 110 см",
        composition: isPerfume
          ? "Концентрирано парфюмно масло (0% алкохол)"
          : "Меко плътно кадифе",
        scent: String(payload.shortNotes || "").trim(),
      },
    };

    const updated = await savePublicCatalogUpdate((cat) => {
      const idx = cat.customProducts.findIndex((p) => p.id === prodId);
      if (idx !== -1) cat.customProducts[idx] = newItem;
      else cat.customProducts.unshift(newItem);
      if (normStock !== null) {
        cat.productOverrides[prodId] = {
          ...(cat.productOverrides[prodId] || {}),
          stockQty: normStock,
          inStock: effectiveInStock,
        };
      }
      return cat;
    });
    return {
      ok: true,
      product: newItem,
      customProducts: updated.customProducts,
      productOverrides: updated.productOverrides,
      catalogSettings: updated.catalogSettings,
    };
  }

  async function adminOverrideProduct(productId, patch) {
    if (!unlockedPrivateKey) throw new Error("Сесията е изтекла.");
    const updated = await savePublicCatalogUpdate((cat) => {
      applyProductPatchToCatalog(cat, productId, patch);
      return cat;
    });
    return {
      ok: true,
      customProducts: updated.customProducts,
      productOverrides: updated.productOverrides,
      catalogSettings: updated.catalogSettings,
    };
  }

  async function adminBatchUpdateStock(stockMap, catalogSettingsPatch = null) {
    if (!unlockedPrivateKey) throw new Error("Сесията е изтекла.");
    const entries = Object.entries(stockMap || {});
    const updated = await savePublicCatalogUpdate((cat) => {
      for (const [productId, rawVal] of entries) {
        if (rawVal && typeof rawVal === "object") {
          applyProductPatchToCatalog(cat, productId, rawVal);
        } else {
          const normQty = normalizeStockQty(rawVal);
          const patch = { stockQty: normQty };
          if (normQty === 0) patch.inStock = false;
          else if (normQty !== null && normQty > 0) patch.inStock = true;
          applyProductPatchToCatalog(cat, productId, patch);
        }
      }
      if (catalogSettingsPatch && typeof catalogSettingsPatch === "object") {
        cat.catalogSettings = normalizeCatalogSettings({
          ...(cat.catalogSettings || {}),
          ...catalogSettingsPatch,
        });
      }
      return cat;
    });
    return {
      ok: true,
      customProducts: updated.customProducts,
      productOverrides: updated.productOverrides,
      catalogSettings: updated.catalogSettings,
    };
  }

  async function adminUpdateCatalogSettings(settingsPatch) {
    if (!unlockedPrivateKey) throw new Error("Сесията е изтекла.");
    const updated = await savePublicCatalogUpdate((cat) => {
      cat.catalogSettings = normalizeCatalogSettings({
        ...(cat.catalogSettings || {}),
        ...(settingsPatch || {}),
      });
      return cat;
    });
    return {
      ok: true,
      catalogSettings: updated.catalogSettings,
    };
  }

  async function adminDeleteProduct(productId) {
    if (!unlockedPrivateKey) throw new Error("Сесията е изтекла.");
    const updated = await savePublicCatalogUpdate((cat) => {
      const before = cat.customProducts.length;
      cat.customProducts = cat.customProducts.filter((p) => p.id !== productId);
      if (cat.customProducts.length === before) {
        cat.productOverrides[productId] = {
          ...(cat.productOverrides[productId] || {}),
          hidden: true,
        };
      }
      return cat;
    });
    return {
      ok: true,
      customProducts: updated.customProducts,
      productOverrides: updated.productOverrides,
      catalogSettings: updated.catalogSettings,
    };
  }

  async function adminChangePassword(currentPassword, newPassword) {
    if (!unlockedPrivateKey || !unlockedPkcs8B64) {
      throw new Error("Сесията е изтекла.");
    }
    if (String(newPassword || "").trim().length < 6) {
      throw new Error("Новата парола трябва да бъде поне 6 символа.");
    }

    const activeWrap = await resolveActiveWrappedKey();
    try {
      const curKey = await deriveWrappingKey(
        currentPassword,
        b64ToBytes(activeWrap.s),
        activeWrap.i
      );
      await subtle.decrypt(
        { name: "AES-GCM", iv: b64ToBytes(activeWrap.v) },
        curKey,
        b64ToBytes(activeWrap.c)
      );
    } catch {
      throw new Error("Текущата парола е грешна.");
    }

    const newSalt = global.crypto.getRandomValues(new Uint8Array(16));
    const newIv = global.crypto.getRandomValues(new Uint8Array(12));
    const iterations = 210000;
    const newWrapKey = await deriveWrappingKey(newPassword.trim(), newSalt, iterations);
    const newCtBuf = await subtle.encrypt(
      { name: "AES-GCM", iv: newIv },
      newWrapKey,
      b64ToBytes(unlockedPkcs8B64)
    );

    const updatedAtMs = Math.max(Date.now(), Number(activeWrap.t || 0) + 1);
    const newWrapped = {
      s: bytesToB64(newSalt),
      v: bytesToB64(newIv),
      i: iterations,
      c: bytesToB64(newCtBuf),
      d: 0,
      t: updatedAtMs,
    };

    await mutateEventsIndex((cur) => {
      cur.w = newWrapped;
      return cur;
    });

    unlockedKeyVersionMs = updatedAtMs;
    isUsingDefaultPassword = false;
    localStorage.setItem(
      ADMIN_SESSION_STORAGE,
      JSON.stringify({ pkcs8B64: unlockedPkcs8B64, keyVersionMs: updatedAtMs })
    );

    return { ok: true };
  }

  /* ==========================================================================
     Cookieless E2EE Visitor Analytics (Zero Cookies, Zero LocalStorage Tracking)
     --------------------------------------------------------------------------
     • Never reads or writes document.cookie, localStorage, or sessionStorage
       when recording storefront visits (100% cookieless & GDPR-friendly).
     • Encrypts every visitor log with ECDH P-256 + AES-256-GCM before upload
       so ONLY the Admin Password can decrypt visitor locations, IPs & times.
     ========================================================================== */

  const BG_CITY_MAP = {
    sofia: "София",
    plovdiv: "Пловдив",
    varna: "Варна",
    burgas: "Бургас",
    ruse: "Русе",
    "stara zagora": "Стара Загора",
    pleven: "Плевен",
    sliven: "Сливен",
    dobrich: "Добрич",
    shumen: "Шумен",
    pernik: "Перник",
    haskovo: "Хасково",
    yambol: "Ямбол",
    pazardzhik: "Пазарджик",
    blagoevgrad: "Благоевград",
    "veliko tarnovo": "Велико Търново",
    "veliko turnovo": "Велико Търново",
    vratsa: "Враца",
    gabrovo: "Габрово",
    asenovgrad: "Асеновград",
    vidin: "Видин",
    kazanlak: "Казанлък",
    kyustendil: "Кюстендил",
    kardzhali: "Кърджали",
    kurdzhali: "Кърджали",
    montana: "Монтана",
    dimitrovgrad: "Димитровград",
    targovishte: "Търговище",
    turgovishte: "Търговище",
    lovech: "Ловеч",
    silistra: "Силистра",
    razgrad: "Разград",
    smolyan: "Смолян",
    "gotse delchev": "Гоце Делчев",
    "gornja orjahovica": "Горна Оряховица",
    "gorna oryahovitsa": "Горна Оряховица",
    petrich: "Петрич",
    sandanski: "Сандански",
    samokov: "Самоков",
    sevlievo: "Севлиево",
    lom: "Лом",
    karlovo: "Карлово",
    velingrad: "Велинград",
    troyan: "Троян",
    aytos: "Айтос",
    botevgrad: "Ботевград",
    momchilgrad: "Момчилград",
    krumovgrad: "Крумовград",
    ardino: "Ардино",
    dzhebel: "Джебел",
    kirkovo: "Кирково",
    isperih: "Исперих",
    kubrat: "Кубрат",
    dulovo: "Дулово",
    tutrakan: "Тутракан",
    omurtag: "Омуртаг",
    popovo: "Попово",
    "novi pazar": "Нови пазар",
    provadia: "Провадия",
    devin: "Девин",
    madan: "Мадан",
    rudozem: "Рудозем",
    zlatograd: "Златоград",
    yakoruda: "Якоруда",
    belitsa: "Белица",
    satovcha: "Сатовча",
    garmen: "Гърмен",
    peshtera: "Пещера",
    harmanli: "Харманли",
    svilengrad: "Свиленград",
    svishtov: "Свищов",
    dupitsa: "Дупница",
    dupnitsa: "Дупница",
  };

  function sofiaDateParts(tsMs) {
    const d = new Date(Number(tsMs || Date.now()));
    try {
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Sofia",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
      }).formatToParts(d);
      const map = {};
      for (const p of parts) {
        if (p.type !== "literal") map[p.type] = p.value;
      }
      const year = map.year || "2026";
      const month = map.month || "01";
      const day = map.day || "01";
      const hour = map.hour === "24" ? "00" : map.hour || "00";
      const minute = map.minute || "00";
      const second = map.second || "00";
      return {
        year,
        month,
        day,
        hour,
        minute,
        second,
        ymd: `${year}-${month}-${day}`,
        ym: `${year}-${month}`,
        dmy: `${day}.${month}.${year}`,
        hms: `${hour}:${minute}:${second}`,
        hm: `${hour}:${minute}`,
        fullBg: `${day}.${month}.${year} г., ${hour}:${minute}:${second}`,
      };
    } catch {
      const iso = d.toISOString();
      return {
        year: iso.slice(0, 4),
        month: iso.slice(5, 7),
        day: iso.slice(8, 10),
        hour: iso.slice(11, 13),
        minute: iso.slice(14, 16),
        second: iso.slice(17, 19),
        ymd: iso.slice(0, 10),
        ym: iso.slice(0, 7),
        dmy: `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`,
        hms: iso.slice(11, 19),
        hm: iso.slice(11, 16),
        fullBg: `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)} г., ${iso.slice(11, 19)}`,
      };
    }
  }

  function countryCodeToFlag(cc) {
    const code = String(cc || "").trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(code)) return "🌍";
    return String.fromCodePoint(
      0x1f1e6 + code.charCodeAt(0) - 65,
      0x1f1e6 + code.charCodeAt(1) - 65
    );
  }

  function localizeCountryBg(cc, fallbackName) {
    const code = String(cc || "").trim().toUpperCase();
    const overrides = {
      BG: "България",
      GB: "Великобритания",
      UK: "Великобритания",
      US: "САЩ",
      DE: "Германия",
      TR: "Турция",
      NL: "Нидерландия",
      BE: "Белгия",
      AT: "Австрия",
      ES: "Испания",
      FR: "Франция",
      IT: "Италия",
      GR: "Гърция",
      RO: "Румъния",
      CH: "Швейцария",
      SE: "Швеция",
      NO: "Норвегия",
      DK: "Дания",
      AE: "ОАЕ",
      SA: "Саудитска Арабия",
    };
    if (overrides[code]) return overrides[code];
    if (/^[A-Z]{2}$/.test(code) && typeof Intl !== "undefined" && Intl.DisplayNames) {
      try {
        const dn = new Intl.DisplayNames(["bg"], { type: "region" });
        const translated = dn.of(code);
        if (translated && translated !== code) return translated;
      } catch {
        // ignore
      }
    }
    return fallbackName || code || "Неизвестна държава";
  }

  function localizeCityName(cityRaw, cc) {
    const clean = String(cityRaw || "").trim();
    if (!clean) return "";
    const low = clean.toLowerCase();
    if (String(cc || "").toUpperCase() === "BG" || BG_CITY_MAP[low]) {
      if (BG_CITY_MAP[low]) return BG_CITY_MAP[low];
    }
    return clean;
  }

  function isKnownCrawlerBot(ua) {
    const s = String(ua || "");
    if (!s) return false;
    return /googlebot|bingbot|yandexbot|baiduspider|duckduckbot|slurp|ahrefsbot|semrushbot|mj12bot|dotbot|petalbot|bytespider|facebookexternalhit|twitterbot|telegrambot|discordbot|linkedinbot|uptimerobot|pingdom|statuscake|applebot/i.test(
      s
    );
  }

  function detectDeviceAndBrowser(uaRaw) {
    const ua = String(uaRaw || "");

    let br = "Браузър";
    if (/BytedanceWebview|musical_ly|TikTok/i.test(ua)) br = "TikTok Browser";
    else if (/Instagram/i.test(ua)) br = "Instagram Browser";
    else if (/FBAN|FBAV|FB_IAB/i.test(ua)) br = "Facebook Browser";
    else if (/Viber/i.test(ua)) br = "Viber Browser";
    else if (/SamsungBrowser\//i.test(ua)) br = "Samsung Internet";
    else if (/Edg\/|EdgA\/|EdgiOS\//i.test(ua)) br = "Edge";
    else if (/OPR\/|Opera/i.test(ua)) br = "Opera";
    else if (/CriOS\/|Chrome\//i.test(ua) && !/Chromium/i.test(ua)) br = "Chrome";
    else if (/FxiOS\/|Firefox\//i.test(ua)) br = "Firefox";
    else if (/Safari\//i.test(ua)) br = "Safari";

    let dev = "desktop";
    let os = "Компютър";
    if (/iPad/i.test(ua)) {
      dev = "tablet";
      os = "iPad (iOS)";
    } else if (/iPhone|iPod/i.test(ua)) {
      dev = "mobile";
      os = "iPhone (iOS)";
    } else if (/Android/i.test(ua)) {
      dev = /tablet|sm-t/i.test(ua) && !/mobile/i.test(ua) ? "tablet" : "mobile";
      if (/SM-|Samsung/i.test(ua)) os = "Android (Samsung)";
      else if (/Redmi|POCO|Mi /i.test(ua)) os = "Android (Xiaomi)";
      else if (/HUAWEI|HONOR/i.test(ua)) os = "Android (Huawei)";
      else if (/Pixel/i.test(ua)) os = "Android (Pixel)";
      else os = "Android";
    } else if (/Windows NT/i.test(ua)) {
      dev = "desktop";
      os = "Windows";
    } else if (/Macintosh|Mac OS X/i.test(ua)) {
      dev = "desktop";
      os = "Mac (macOS)";
    } else if (/Linux/i.test(ua)) {
      dev = "desktop";
      os = "Linux";
    }

    return { dev, os, br };
  }

  const SESSION_TRAFFIC_ATTR_KEY = "nur_session_traffic_attr_v1";

  function detectTrafficSource(referrerStr, searchStr, uaRaw) {
    const ua = String(uaRaw || "");
    let utmSource = "";
    let utmCampaign = "";
    let productHint = "";
    let hasTtclid = false;
    let hasFbclid = false;
    let hasGclid = false;
    let hasIgshid = false;

    try {
      const params = new URLSearchParams(searchStr || "");
      utmSource = (params.get("utm_source") || params.get("ref") || params.get("src") || "").trim();
      utmCampaign = (params.get("utm_campaign") || params.get("campaign") || params.get("v") || "").trim();
      productHint = (params.get("product") || params.get("p") || "").trim();
      hasTtclid = params.has("ttclid");
      hasFbclid = params.has("fbclid");
      hasGclid = params.has("gclid");
      hasIgshid = params.has("igshid") || params.has("igsh");
    } catch {
      // ignore
    }

    const withMeta = (src, ref) => ({
      src,
      ref,
      campaign: utmCampaign,
      productHint,
    });

    const lowUtm = utmSource.toLowerCase();
    if (hasTtclid || lowUtm.includes("tiktok") || lowUtm === "tt") {
      return withMeta("TikTok", utmCampaign ? `Кампания: ${utmCampaign}` : "tiktok.com");
    }
    if (hasIgshid || lowUtm.includes("instagram") || lowUtm === "ig") {
      return withMeta("Instagram", utmCampaign ? `Кампания: ${utmCampaign}` : "instagram.com");
    }
    if (lowUtm.includes("facebook") || lowUtm === "fb") {
      return withMeta("Facebook", utmCampaign ? `Кампания: ${utmCampaign}` : "facebook.com");
    }
    if (hasGclid || lowUtm.includes("google")) {
      return withMeta("Google", utmCampaign ? `Кампания: ${utmCampaign}` : "google.com");
    }
    if (lowUtm.includes("youtube") || lowUtm === "yt") {
      return withMeta("YouTube", utmCampaign || "youtube.com");
    }
    if (lowUtm.includes("viber")) {
      return withMeta("Viber", utmCampaign || "Viber");
    }
    if (lowUtm.includes("whatsapp") || lowUtm === "wa") {
      return withMeta("WhatsApp", utmCampaign || "WhatsApp");
    }
    if (lowUtm.includes("telegram") || lowUtm === "tg") {
      return withMeta("Telegram", utmCampaign || "Telegram");
    }
    if (utmSource) {
      return withMeta(utmSource, utmCampaign || utmSource);
    }

    let refHost = "";
    const rawRef = String(referrerStr || "").trim();
    if (rawRef) {
      try {
        const u = new URL(rawRef);
        refHost = u.hostname.replace(/^www\./i, "").toLowerCase();
      } catch {
        refHost = rawRef.slice(0, 80);
      }
    }

    const ownHost = (global.location && global.location.hostname || "")
      .replace(/^www\./i, "")
      .toLowerCase();

    if (refHost && refHost !== ownHost && refHost !== "nurpazar.com") {
      if (refHost.includes("tiktok."))
        return withMeta("TikTok", utmCampaign ? `Кампания: ${utmCampaign}` : refHost);
      if (refHost.includes("instagram.")) return withMeta("Instagram", refHost);
      if (refHost.includes("facebook.") || refHost.includes("fb.com") || refHost.includes("m.facebook"))
        return withMeta("Facebook", refHost);
      if (refHost.includes("google.")) return withMeta("Google", refHost);
      if (refHost.includes("youtube.") || refHost === "youtu.be")
        return withMeta("YouTube", refHost);
      if (refHost.includes("bing.")) return withMeta("Bing", refHost);
      if (refHost.includes("t.co") || refHost.includes("twitter.") || refHost.includes("x.com"))
        return withMeta("X / Twitter", refHost);
      if (refHost.includes("t.me") || refHost.includes("telegram."))
        return withMeta("Telegram", refHost);
      return withMeta(refHost, refHost);
    }

    // Fallback to In-App WebView User-Agent when social apps strip document.referrer
    if (/BytedanceWebview|musical_ly|TikTok|\btrill\b/i.test(ua)) {
      return withMeta("TikTok", utmCampaign ? `Кампания: ${utmCampaign}` : "TikTok приложение");
    }
    if (/Instagram/i.test(ua)) {
      return withMeta("Instagram", "Instagram приложение");
    }
    if (hasFbclid || /FBAN|FBAV|FB_IAB/i.test(ua)) {
      return withMeta("Facebook", "Facebook приложение");
    }
    if (/Viber/i.test(ua)) {
      return withMeta("Viber", "Viber приложение");
    }

    return withMeta("Директно", "Директно отваряне");
  }

  function getOrCaptureTrafficAttribution() {
    const loc = global.location;
    const ua = (global.navigator && global.navigator.userAgent) || "";
    const detected = detectTrafficSource(
      global.document ? global.document.referrer : "",
      loc ? loc.search : "",
      ua
    );

    let saved = null;
    try {
      if (global.sessionStorage) {
        const raw = global.sessionStorage.getItem(SESSION_TRAFFIC_ATTR_KEY);
        if (raw) saved = JSON.parse(raw);
      }
    } catch {
      // ignore
    }

    const hasExplicitNewSource =
      detected.src !== "Директно" || Boolean(detected.campaign) || Boolean(detected.productHint);

    if (hasExplicitNewSource || !saved || !saved.src) {
      const nextAttr = {
        src: detected.src || (saved && saved.src) || "Директно",
        ref:
          detected.src !== "Директно"
            ? detected.ref
            : (saved && saved.ref) || detected.ref || "Директно отваряне",
        campaign: detected.campaign || (saved && saved.campaign) || "",
        productHint: detected.productHint || (saved && saved.productHint) || "",
      };
      try {
        if (global.sessionStorage) {
          global.sessionStorage.setItem(SESSION_TRAFFIC_ATTR_KEY, JSON.stringify(nextAttr));
        }
      } catch {
        // ignore
      }
      return nextAttr;
    }

    return saved;
  }

  async function fetchJsonWithTimeoutCookieless(url, timeoutMs = 2400) {
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    try {
      const resp = await fetch(url, {
        method: "GET",
        credentials: "omit",
        cache: "no-store",
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (!resp.ok) return null;
      return await resp.json();
    } catch {
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function inferBgCityFromPostal(zipRaw) {
    const m = String(zipRaw || "").trim().match(/^(\d{4})$/);
    if (!m) return "";
    const code = Number(m[1]);
    if (code >= 9000 && code <= 9199) return "Варна";
    if (code >= 4000 && code <= 4099) return "Пловдив";
    if (code >= 8000 && code <= 8099) return "Бургас";
    if (code >= 7000 && code <= 7099) return "Русе";
    if (code >= 6000 && code <= 6099) return "Стара Загора";
    if (code >= 5800 && code <= 5899) return "Плевен";
    if (code >= 9700 && code <= 9799) return "Шумен";
    if (code >= 9300 && code <= 9399) return "Добрич";
    if (code >= 8800 && code <= 8899) return "Сливен";
    if (code >= 6300 && code <= 6399) return "Хасково";
    if (code >= 6600 && code <= 6699) return "Кърджали";
    if (code >= 7200 && code <= 7299) return "Разград";
    if (code >= 7700 && code <= 7799) return "Търговище";
    if (code >= 7500 && code <= 7599) return "Силистра";
    if (code >= 2700 && code <= 2799) return "Благоевград";
    if (code >= 5000 && code <= 5099) return "Велико Търново";
    if (code >= 4400 && code <= 4499) return "Пазарджик";
    if (code >= 2300 && code <= 2399) return "Перник";
    if (code >= 8600 && code <= 8699) return "Ямбол";
    if (code >= 3000 && code <= 3099) return "Враца";
    if (code >= 5300 && code <= 5399) return "Габрово";
    if (code >= 4230 && code <= 4249) return "Асеновград";
    if (code >= 6100 && code <= 6199) return "Казанлък";
    if (code >= 3700 && code <= 3799) return "Видин";
    if (code >= 2500 && code <= 2599) return "Кюстендил";
    if (code >= 3400 && code <= 3499) return "Монтана";
    if (code >= 4700 && code <= 4799) return "Смолян";
    return "";
  }

  function inferBgCityFromHostnameOrIsp(hostnameRaw, ispRaw) {
    const h = String(hostnameRaw || "").toLowerCase();
    const isp = String(ispRaw || "").toLowerCase();
    if (
      /\bvarna\b|\.vn\.|-vn-|varnanet|msat|interbild|ticha/i.test(h) ||
      /msat cable|interbild|ticha|varna/i.test(isp)
    ) {
      return "Варна";
    }
    if (/\bplovdiv\b|\.pd\.|-pd-|dcc\.bg/i.test(h) || /\bplovdiv\b/i.test(isp)) {
      return "Пловдив";
    }
    if (/\bburgas\b|\.bs\.|-bs-|burgasnet/i.test(h) || /\bburgas\b/i.test(isp)) {
      return "Бургас";
    }
    if (/\bruse\b|networx-bg/i.test(h)) return "Русе";
    if (/\bshumen\b/i.test(h)) return "Шумен";
    if (/\bdobrich\b/i.test(h)) return "Добрич";
    return "";
  }

  function cleanCityString(cityRaw, cc) {
    const trimmed = String(cityRaw || "")
      .replace(/\s*\([^)]*\)\s*/g, "")
      .trim();
    return localizeCityName(trimmed, cc);
  }

  async function resolveVisitorGeoCookieless() {
    // Query 3 independent cookieless GeoIP databases in parallel (CORS *, zero Set-Cookie)
    // so national BG ISPs (Vivacom / A1 / Yettel) that list Sofia HQ in one DB
    // still resolve accurately to regional cities like Варна, Пловдив, Бургас!
    const [pInfo, pFree, pWho] = await Promise.all([
      fetchJsonWithTimeoutCookieless("https://ipinfo.io/json", 2400),
      fetchJsonWithTimeoutCookieless("https://free.freeipapi.com/api/v1/json", 2400),
      fetchJsonWithTimeoutCookieless("https://ipwho.is/", 2400),
    ]);

    const candidates = [];

    if (pInfo && (pInfo.country || pInfo.ip)) {
      const cc = String(pInfo.country || "").toUpperCase();
      candidates.push({
        src: "ipinfo",
        ip: String(pInfo.ip || ""),
        cc,
        country: pInfo.country,
        city: cleanCityString(pInfo.city, cc),
        region: cleanCityString(pInfo.region, cc),
        postal: String(pInfo.postal || ""),
        hostname: String(pInfo.hostname || ""),
        isp: String(pInfo.org || "").replace(/^AS\d+\s+/i, "").slice(0, 70),
      });
    }

    if (pFree && (pFree.countryCode || pFree.ipAddress)) {
      const cc = String(pFree.countryCode || "").toUpperCase();
      candidates.push({
        src: "freeipapi",
        ip: String(pFree.ipAddress || ""),
        cc,
        country: pFree.countryName,
        city: cleanCityString(pFree.cityName, cc),
        region: cleanCityString(pFree.regionName, cc),
        postal: String(pFree.zipCode || ""),
        hostname: "",
        isp: String(pFree.asnOrganization || "").slice(0, 70),
      });
    }

    if (pWho && pWho.success !== false && (pWho.country_code || pWho.ip)) {
      const cc = String(pWho.country_code || "").toUpperCase();
      candidates.push({
        src: "ipwho",
        ip: String(pWho.ip || ""),
        cc,
        country: pWho.country,
        city: cleanCityString(pWho.city, cc),
        region: cleanCityString(pWho.region, cc),
        postal: String(pWho.postal || ""),
        hostname: "",
        isp: String((pWho.connection && (pWho.connection.isp || pWho.connection.org)) || "").slice(
          0,
          70
        ),
      });
    }

    if (candidates.length === 0) {
      const dGeo = await fetchJsonWithTimeoutCookieless("https://get.geojs.io/v1/ip/geo.json", 2300);
      if (dGeo && (dGeo.country_code || dGeo.ip)) {
        const cc = String(dGeo.country_code || "").toUpperCase();
        candidates.push({
          src: "geojs",
          ip: String(dGeo.ip || ""),
          cc,
          country: dGeo.country,
          city: cleanCityString(dGeo.city, cc),
          region: cleanCityString(dGeo.region, cc),
          postal: "",
          hostname: "",
          isp: String(dGeo.organization_name || "").slice(0, 70),
        });
      }
    }

    if (candidates.length > 0) {
      const primary = candidates[0];
      const ip = candidates.map((c) => c.ip).find(Boolean) || "";
      const cc = candidates.map((c) => c.cc).find(Boolean) || "";
      const cn = localizeCountryBg(cc, primary.country);
      const hostname = candidates.map((c) => c.hostname).find(Boolean) || "";
      let isp = candidates.map((c) => c.isp).find(Boolean) || "";
      let chosenCity = primary.city || "";
      let chosenRegion = primary.region || "";

      if (/icloud private relay/i.test(isp)) {
        isp = "Apple iCloud Private Relay";
      }

      if (cc === "BG") {
        // 1. Check reverse DNS hostname or regional ISP signature (e.g. Varna ISPs / .vn. PTR)
        const ptrCity = inferBgCityFromHostnameOrIsp(hostname, isp);
        if (ptrCity) {
          chosenCity = ptrCity;
          chosenRegion = ptrCity;
        } else {
          // 2. Non-Sofia regional specificity voting across all 3 GeoIP databases:
          // National telecoms register HQ in Sofia ("София"), so if any provider reports a
          // specific regional BG city (e.g. "Варна"), prefer the regional subnet match!
          const nonSofiaVotes = new Map();
          const regionForCity = new Map();
          for (const c of candidates) {
            if (c.city && c.city !== "София" && c.city.toLowerCase() !== "sofia") {
              nonSofiaVotes.set(c.city, (nonSofiaVotes.get(c.city) || 0) + 1);
              if (c.region && !regionForCity.has(c.city)) {
                regionForCity.set(c.city, c.region);
              }
            }
          }

          if (nonSofiaVotes.size > 0) {
            const bestRegional = Array.from(nonSofiaVotes.entries()).sort((a, b) => b[1] - a[1])[0][0];
            chosenCity = bestRegional;
            chosenRegion = regionForCity.get(bestRegional) || bestRegional;
          } else {
            // 3. Check 4-digit BG postal code (e.g. 9000–9199 -> Варна)
            for (const c of candidates) {
              const zipCity = inferBgCityFromPostal(c.postal);
              if (zipCity && zipCity !== "София") {
                chosenCity = zipCity;
                chosenRegion = zipCity;
                break;
              }
            }
          }
        }

        if (!chosenCity) {
          chosenCity = candidates.map((c) => c.city).find(Boolean) || "";
          chosenRegion = candidates.map((c) => c.region).find(Boolean) || "";
        }
      } else {
        chosenCity = candidates.map((c) => c.city).find(Boolean) || "";
        chosenRegion = candidates.map((c) => c.region).find(Boolean) || "";
      }

      return {
        ip,
        cc,
        cn,
        ci: chosenCity,
        rg: chosenRegion,
        isp,
      };
    }

    // Strict adblocker / offline timezone fallback (100% cookieless)
    let tz = "";
    try {
      tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    } catch {
      // ignore
    }
    const tzMap = {
      "Europe/Sofia": { cc: "BG", cn: "България", ci: "" },
      "Europe/Istanbul": { cc: "TR", cn: "Турция", ci: "" },
      "Europe/Berlin": { cc: "DE", cn: "Германия", ci: "" },
      "Europe/London": { cc: "GB", cn: "Великобритания", ci: "" },
      "Europe/Amsterdam": { cc: "NL", cn: "Нидерландия", ci: "" },
      "Europe/Brussels": { cc: "BE", cn: "Белгия", ci: "" },
      "Europe/Vienna": { cc: "AT", cn: "Австрия", ci: "" },
      "Europe/Madrid": { cc: "ES", cn: "Испания", ci: "" },
      "Europe/Paris": { cc: "FR", cn: "Франция", ci: "" },
      "Europe/Rome": { cc: "IT", cn: "Италия", ci: "" },
      "Europe/Athens": { cc: "GR", cn: "Гърция", ci: "" },
      "Europe/Bucharest": { cc: "RO", cn: "Румъния", ci: "" },
    };
    const fallback = tzMap[tz] || { cc: "", cn: tz || "Неизвестна локация", ci: "" };
    return {
      ip: "",
      cc: fallback.cc,
      cn: fallback.cn,
      ci: fallback.ci,
      rg: "",
      isp: "",
    };
  }

  function describeVisitedPage(loc) {
    if (!loc) return "/";
    const path = loc.pathname || "/";
    const hash = loc.hash || "";
    if (hash === "#perfumes-section") return "/#perfumes (Муск Парфюми)";
    if (hash === "#rugs-section") return "/#rugs (Килими)";
    if (hash === "#how-it-works") return "/#delivery (Доставка)";
    if (path === "/" || path.endsWith("/index.html")) return "/ (Начална страница)";
    return `${path}${hash}`.slice(0, 80);
  }

  function isLocalOwnerDeviceBlocked() {
    try {
      return Boolean(
        global.localStorage && global.localStorage.getItem(OWNER_IGNORE_DEVICE_KEY) === "1"
      );
    } catch {
      return false;
    }
  }

  function setLocalOwnerDeviceBlocked(blocked) {
    try {
      if (!global.localStorage) return;
      if (blocked) {
        global.localStorage.setItem(OWNER_IGNORE_DEVICE_KEY, "1");
      } else {
        global.localStorage.removeItem(OWNER_IGNORE_DEVICE_KEY);
      }
    } catch {
      // ignore
    }
  }

  async function computeCurrentDeviceProfile() {
    const ua = (global.navigator && global.navigator.userAgent) || "";
    const { dev, os, br } = detectDeviceAndBrowser(ua);
    const scr =
      global.screen && global.screen.width
        ? `${global.screen.width}×${global.screen.height}`
        : "";
    const lng = String((global.navigator && global.navigator.language) || "").slice(0, 16);
    const geo = await resolveVisitorGeoCookieless();
    const sigSeed = `nur_ckless_v1:${geo.ip || geo.cn}:${ua}:${scr}:${lng}`;
    const vid = (await sha256Hex(sigSeed)).slice(0, 8).toUpperCase();
    return {
      vid,
      ip: geo.ip,
      cc: geo.cc,
      flag: countryCodeToFlag(geo.cc),
      cn: geo.cn,
      ci: geo.ci,
      rg: geo.rg,
      isp: geo.isp,
      dev,
      os,
      br,
      scr,
      lng,
      localBlocked: isLocalOwnerDeviceBlocked(),
    };
  }

  async function trackStorefrontVisit() {
    if (visitTrackedThisPageLoad) return null;
    if (!subtle) return null;

    const loc = global.location;
    if (loc && /admin\.html/i.test(loc.pathname || "")) {
      return null;
    }

    // Skip if store owner explicitly blocked their own phone/computer in Admin Panel
    if (isLocalOwnerDeviceBlocked()) {
      visitTrackedThisPageLoad = true;
      return { ok: true, skippedOwnerDevice: true };
    }

    const ua = (global.navigator && global.navigator.userAgent) || "";
    if (isKnownCrawlerBot(ua)) {
      return null;
    }

    visitTrackedThisPageLoad = true;

    try {
      const nowMs = Date.now();
      const tParts = sofiaDateParts(nowMs);
      const { src, ref } = getOrCaptureTrafficAttribution();
      const pg = describeVisitedPage(loc);
      const prof = await computeCurrentDeviceProfile();

      const visitRecord = {
        vid: prof.vid,
        ip: prof.ip,
        cc: prof.cc,
        cn: prof.cn,
        ci: prof.ci,
        rg: prof.rg,
        isp: prof.isp,
        src,
        ref,
        dev: prof.dev,
        os: prof.os,
        br: prof.br,
        scr: prof.scr,
        lng: prof.lng,
        pg,
        dt: tParts.dmy,
        tm: tParts.hms,
      };

      const baseEnv = await encryptEventEnvelope({
        type: "visit",
        v: visitRecord,
      });

      const visitorEnvelope = {
        id: `vis_${nowMs}_${randomHex(3)}`,
        ts: nowMs,
        d: tParts.ymd,
        k: baseEnv.k,
        epk: baseEnv.epk,
        iv: baseEnv.iv,
        ct: baseEnv.ct,
      };

      await fetch(`https://ntfy.sh/${CLOUD_CONFIG.visitorsTopic}`, {
        method: "POST",
        credentials: "omit",
        cache: "no-store",
        keepalive: true,
        body: JSON.stringify(visitorEnvelope),
      });

      return { ok: true, id: visitorEnvelope.id };
    } catch {
      return null;
    }
  }

  async function adminPublishVisitorRule(ruleObj) {
    if (!unlockedPrivateKey) throw new Error("Сесията е изтекла.");
    const nowMs = Date.now();
    const tParts = sofiaDateParts(nowMs);
    const baseEnv = await encryptEventEnvelope({
      type: "vis_rule",
      rule: ruleObj,
    });
    const ruleEnvelope = {
      id: `vis_rule_${nowMs}_${randomHex(3)}`,
      ts: nowMs,
      d: tParts.ymd,
      k: baseEnv.k,
      epk: baseEnv.epk,
      iv: baseEnv.iv,
      ct: baseEnv.ct,
    };
    memoryVisitorEnvelopes.set(ruleEnvelope.id, ruleEnvelope);
    decryptedVisitorRuleCache.set(ruleEnvelope.id, {
      id: ruleEnvelope.id,
      ts: nowMs,
      rule: ruleObj,
    });

    await fetch(`https://ntfy.sh/${CLOUD_CONFIG.visitorsTopic}`, {
      method: "POST",
      credentials: "omit",
      cache: "no-store",
      body: JSON.stringify(ruleEnvelope),
    });

    return { ok: true, id: ruleEnvelope.id };
  }

  async function adminSetDeviceBlocked({ vid, ip, label, blocked, isThisDevice }) {
    if (isThisDevice) {
      setLocalOwnerDeviceBlocked(Boolean(blocked));
    }
    return adminPublishVisitorRule({
      op: blocked ? "block_device" : "unblock_device",
      vid: String(vid || "").trim().toUpperCase(),
      ip: String(ip || "").trim(),
      label: String(label || "").trim().slice(0, 80),
    });
  }

  async function adminSetVisitorCityOverride({ ip, vid, city, countryCode = "BG", countryName = "България" }) {
    const cleanCity = localizeCityName(String(city || "").trim(), countryCode);
    if (!cleanCity) throw new Error("Моля, въведете име на град (напр. Варна).");
    return adminPublishVisitorRule({
      op: "set_city",
      ip: String(ip || "").trim(),
      vid: String(vid || "").trim().toUpperCase(),
      ci: cleanCity,
      rg: cleanCity,
      cc: String(countryCode || "BG").toUpperCase(),
      cn: String(countryName || "България").trim(),
    });
  }

  async function adminDeleteSingleVisit(visitId) {
    if (!visitId) throw new Error("Невалиден запис.");
    return adminPublishVisitorRule({
      op: "delete_visit",
      visitId: String(visitId),
    });
  }

  async function fetchVisitorsVaultArchive() {
    try {
      const resp = await fetch(
        `${CLOUD_CONFIG.visitorsVaultCdnUrl}?t=${Math.floor(Date.now() / 30000)}`,
        {
          method: "GET",
          credentials: "omit",
          cache: "no-store",
        }
      );
      if (!resp.ok) return null;
      return await resp.json();
    } catch {
      return null;
    }
  }

  function buildSofiaPastDatesSet(yearNum, monthNum, dayNum, countDays) {
    const list = [];
    for (let i = countDays - 1; i >= 0; i--) {
      const dt = new Date(Date.UTC(yearNum, monthNum - 1, dayNum - i));
      const y = dt.getUTCFullYear();
      const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
      const d = String(dt.getUTCDate()).padStart(2, "0");
      list.push(`${y}-${m}-${d}`);
    }
    return list;
  }

  function computeVisitorAnalytics(visits, dailyRollups = {}) {
    const nowParts = sofiaDateParts(Date.now());
    const yNum = Number(nowParts.year);
    const mNum = Number(nowParts.month);
    const dNum = Number(nowParts.day);

    const todayYmd = nowParts.ymd;
    const currentYm = nowParts.ym;
    const currentYear = nowParts.year;

    const last7List = buildSofiaPastDatesSet(yNum, mNum, dNum, 7);
    const last30List = buildSofiaPastDatesSet(yNum, mNum, dNum, 30);
    const last365List = buildSofiaPastDatesSet(yNum, mNum, dNum, 365);

    const last7Set = new Set(last7List);
    const last30Set = new Set(last30List);
    const last365Set = new Set(last365List);

    // Monday-start current calendar week in Sofia
    const todayUtcDow = new Date(Date.UTC(yNum, mNum - 1, dNum)).getUTCDay();
    const daysSinceMonday = (todayUtcDow + 6) % 7;
    const calWeekSet = new Set(buildSofiaPastDatesSet(yNum, mNum, dNum, daysSinceMonday + 1));

    let todayViews = 0;
    let weekViews = 0;
    let calWeekViews = 0;
    let monthViews = 0;
    let calMonthViews = 0;
    let yearViews = 0;
    let calYearViews = 0;
    let totalViews = 0;

    const todayUniq = new Set();
    const weekUniq = new Set();
    const monthUniq = new Set();
    const yearUniq = new Set();
    const totalUniq = new Set();

    const hourlyToday = new Array(24).fill(0);
    const dailyCountsMap = {};
    const monthlyYearCounts = new Array(12).fill(0);

    const locationCounts = new Map();
    const sourceCounts = new Map();
    const deviceCounts = { mobile: 0, desktop: 0, tablet: 0 };

    // 1. Include any historical rolled-up daily view counts (if vault ever compacts >15,000 old entries)
    if (dailyRollups && typeof dailyRollups === "object") {
      for (const [ymd, cntRaw] of Object.entries(dailyRollups)) {
        const cnt = Number(cntRaw || 0);
        if (cnt <= 0) continue;
        totalViews += cnt;
        dailyCountsMap[ymd] = (dailyCountsMap[ymd] || 0) + cnt;
        if (ymd === todayYmd) todayViews += cnt;
        if (last7Set.has(ymd)) weekViews += cnt;
        if (calWeekSet.has(ymd)) calWeekViews += cnt;
        if (last30Set.has(ymd)) monthViews += cnt;
        if (ymd.startsWith(currentYm)) calMonthViews += cnt;
        if (last365Set.has(ymd)) yearViews += cnt;
        if (ymd.startsWith(currentYear)) {
          calYearViews += cnt;
          const mIdx = Number(ymd.slice(5, 7)) - 1;
          if (mIdx >= 0 && mIdx < 12) monthlyYearCounts[mIdx] += cnt;
        }
      }
    }

    // 2. Aggregate all detailed decrypted visits (excluding owner-blocked devices)
    for (const v of visits) {
      const ymd = v.ymd || todayYmd;
      const vid = v.vid || v.id;

      totalViews++;
      totalUniq.add(vid);
      dailyCountsMap[ymd] = (dailyCountsMap[ymd] || 0) + 1;

      if (ymd === todayYmd) {
        todayViews++;
        todayUniq.add(vid);
        const hr = Number((v.tm || "00").slice(0, 2));
        if (hr >= 0 && hr < 24) hourlyToday[hr]++;
      }
      if (last7Set.has(ymd)) {
        weekViews++;
        weekUniq.add(vid);
      }
      if (calWeekSet.has(ymd)) {
        calWeekViews++;
      }
      if (last30Set.has(ymd)) {
        monthViews++;
        monthUniq.add(vid);
      }
      if (ymd.startsWith(currentYm)) {
        calMonthViews++;
      }
      if (last365Set.has(ymd)) {
        yearViews++;
        yearUniq.add(vid);
      }
      if (ymd.startsWith(currentYear)) {
        calYearViews++;
        const mIdx = Number(ymd.slice(5, 7)) - 1;
        if (mIdx >= 0 && mIdx < 12) monthlyYearCounts[mIdx]++;
      }

      const flag = countryCodeToFlag(v.cc);
      const locLabel = v.ci
        ? `${v.ci}, ${v.cn || "България"}`
        : v.cn || "Неизвестна локация";
      const locKey = `${flag} ${locLabel}`;
      locationCounts.set(locKey, (locationCounts.get(locKey) || 0) + 1);

      const srcLabel = v.src || "Директно";
      sourceCounts.set(srcLabel, (sourceCounts.get(srcLabel) || 0) + 1);

      const devKey = v.dev === "desktop" ? "desktop" : v.dev === "tablet" ? "tablet" : "mobile";
      deviceCounts[devKey]++;
    }

    const BG_MONTHS_SHORT = [
      "Яну",
      "Фев",
      "Мар",
      "Апр",
      "Май",
      "Юни",
      "Юли",
      "Авг",
      "Сеп",
      "Окт",
      "Ное",
      "Дек",
    ];

    const seriesTodayHours = hourlyToday.map((count, hr) => ({
      label: `${String(hr).padStart(2, "0")}:00`,
      shortLabel: `${String(hr).padStart(2, "0")}ч`,
      count,
    }));

    const seriesLast7Days = last7List.map((ymd) => ({
      label: `${ymd.slice(8, 10)}.${ymd.slice(5, 7)}.${ymd.slice(0, 4)}`,
      shortLabel: `${ymd.slice(8, 10)}.${ymd.slice(5, 7)}`,
      count: dailyCountsMap[ymd] || 0,
    }));

    const seriesLast30Days = last30List.map((ymd) => ({
      label: `${ymd.slice(8, 10)}.${ymd.slice(5, 7)}.${ymd.slice(0, 4)}`,
      shortLabel: `${ymd.slice(8, 10)}.${ymd.slice(5, 7)}`,
      count: dailyCountsMap[ymd] || 0,
    }));

    const seriesYearMonths = monthlyYearCounts.map((count, idx) => ({
      label: `${BG_MONTHS_SHORT[idx]} ${currentYear}`,
      shortLabel: BG_MONTHS_SHORT[idx],
      count,
    }));

    const baseTotalForPct = Math.max(1, visits.length);
    const topLocations = Array.from(locationCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([label, count]) => ({
        label,
        count,
        pct: Math.round((count / baseTotalForPct) * 100),
      }));

    const topSources = Array.from(sourceCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([label, count]) => ({
        label,
        count,
        pct: Math.round((count / baseTotalForPct) * 100),
      }));

    return {
      todayYmd,
      currentYear,
      todayViews,
      todayUnique: todayUniq.size,
      weekViews,
      calWeekViews,
      weekUnique: weekUniq.size,
      monthViews,
      calMonthViews,
      monthUnique: monthUniq.size,
      yearViews,
      calYearViews,
      yearUnique: yearUniq.size,
      totalViews,
      totalUnique: totalUniq.size,
      deviceCounts,
      topLocations,
      topSources,
      charts: {
        today: seriesTodayHours,
        week: seriesLast7Days,
        month: seriesLast30Days,
        year: seriesYearMonths,
      },
      filterSets: {
        todayYmd,
        last7: Array.from(last7Set),
        last30: Array.from(last30Set),
        last365: Array.from(last365Set),
      },
    };
  }

  async function adminLoadVisitors() {
    if (!unlockedPrivateKey) {
      const restored = await tryRestoreSavedAdminSession();
      if (!restored) throw new Error("Необходим е вход в Админ панела.");
    }

    const [visVault, liveTopicVisits] = await Promise.all([
      fetchVisitorsVaultArchive(),
      pollNtfyTopicEnvelopes(CLOUD_CONFIG.visitorsTopic, "vis_"),
    ]);

    const envById = new Map();
    for (const e of (visVault && visVault.archivedVisits) || []) {
      if (e && e.id) envById.set(e.id, e);
    }
    for (const e of (visVault && visVault.archivedRules) || []) {
      if (e && e.id) envById.set(e.id, e);
    }
    for (const e of liveTopicVisits) {
      if (e && e.id) envById.set(e.id, e);
    }
    for (const [id, e] of memoryVisitorEnvelopes.entries()) {
      envById.set(id, e);
    }

    const sortedEnvelopes = Array.from(envById.values()).sort(
      (a, b) => Number(a.ts || 0) - Number(b.ts || 0)
    );

    const uncachedEnvelopes = sortedEnvelopes.filter(
      (e) => !decryptedVisitorCache.has(e.id) && !decryptedVisitorRuleCache.has(e.id)
    );

    const BATCH_SIZE = 40;
    for (let i = 0; i < uncachedEnvelopes.length; i += BATCH_SIZE) {
      const slice = uncachedEnvelopes.slice(i, i + BATCH_SIZE);
      await Promise.all(
        slice.map(async (env) => {
          try {
            const payload = await decryptEventEnvelope(unlockedPrivateKey, env);
            if (!payload) return;
            if (payload.type === "vis_rule" && payload.rule) {
              decryptedVisitorRuleCache.set(env.id, {
                id: env.id,
                ts: Number(env.ts || 0),
                rule: payload.rule,
              });
            } else if (payload.type === "visit" && payload.v) {
              const parts = sofiaDateParts(env.ts);
              decryptedVisitorCache.set(env.id, {
                id: env.id,
                ts: Number(env.ts || 0),
                ymd: env.d || parts.ymd,
                dt: payload.v.dt || parts.dmy,
                tm: payload.v.tm || parts.hms,
                vid: payload.v.vid || "ANON",
                ip: payload.v.ip || "",
                cc: payload.v.cc || "",
                flag: countryCodeToFlag(payload.v.cc),
                cn: payload.v.cn || "Неизвестна държава",
                ci: payload.v.ci || "",
                rg: payload.v.rg || "",
                isp: payload.v.isp || "",
                src: payload.v.src || "Директно",
                ref: payload.v.ref || "",
                dev: payload.v.dev || "mobile",
                os: payload.v.os || "",
                br: payload.v.br || "",
                scr: payload.v.scr || "",
                lng: payload.v.lng || "",
                pg: payload.v.pg || "/",
              });
            }
          } catch {
            // skip undecryptable envelope
          }
        })
      );
    }

    // Replay chronological E2EE rules (device blocks, city overrides, single visit deletions)
    const blockedDevicesMap = new Map(); // vid -> { vid, ip, label, ts }
    const cityByIp = new Map();
    const cityByVid = new Map();
    const deletedVisitIds = new Set();

    for (const env of sortedEnvelopes) {
      const rEntry = decryptedVisitorRuleCache.get(env.id);
      if (!rEntry || !rEntry.rule) continue;
      const r = rEntry.rule;
      if (r.op === "block_device" && r.vid) {
        blockedDevicesMap.set(r.vid, {
          vid: r.vid,
          ip: r.ip || "",
          label: r.label || "Моето устройство",
          ts: rEntry.ts,
        });
      } else if (r.op === "unblock_device" && r.vid) {
        blockedDevicesMap.delete(r.vid);
      } else if (r.op === "set_city" && r.ci) {
        const override = {
          ci: r.ci,
          rg: r.rg || r.ci,
          cc: r.cc || "BG",
          cn: r.cn || "България",
          flag: countryCodeToFlag(r.cc || "BG"),
        };
        if (r.ip) cityByIp.set(r.ip, override);
        if (r.vid) cityByVid.set(r.vid, override);
      } else if (r.op === "delete_visit" && r.visitId) {
        deletedVisitIds.add(r.visitId);
      }
    }

    const visitSeqByVid = new Map();
    const activeVisitsChrono = [];
    const hiddenVisitsChrono = [];

    for (const env of sortedEnvelopes) {
      const dec = decryptedVisitorCache.get(env.id);
      if (!dec || deletedVisitIds.has(dec.id)) continue;

      const ov = (dec.ip && cityByIp.get(dec.ip)) || cityByVid.get(dec.vid) || null;
      const merged = ov
        ? {
            ...dec,
            ci: ov.ci,
            rg: ov.rg,
            cc: ov.cc,
            cn: ov.cn,
            flag: ov.flag,
            cityOverridden: true,
          }
        : { ...dec };

      const seq = (visitSeqByVid.get(merged.vid) || 0) + 1;
      visitSeqByVid.set(merged.vid, seq);
      merged.visitNumber = seq;

      if (blockedDevicesMap.has(merged.vid)) {
        merged.isBlockedOwner = true;
        hiddenVisitsChrono.push(merged);
      } else {
        merged.isBlockedOwner = false;
        activeVisitsChrono.push(merged);
      }
    }

    const visitsNewestFirst = activeVisitsChrono.reverse();
    const hiddenVisitsNewestFirst = hiddenVisitsChrono.reverse();

    const dailyRollups = (visVault && visVault.dailyRollups) || {};
    const analytics = computeVisitorAnalytics(visitsNewestFirst, dailyRollups);

    return {
      ok: true,
      visits: visitsNewestFirst,
      hiddenVisits: hiddenVisitsNewestFirst,
      blockedDevices: Array.from(blockedDevicesMap.values()),
      cityOverrides: Object.fromEntries(cityByIp.entries()),
      cityOverridesByVid: Object.fromEntries(cityByVid.entries()),
      analytics,
    };
  }

  function adminSubscribeVisitorsLive(onVisitorEnvelopeReceived) {
    if (typeof EventSource === "undefined") return () => {};
    let es = null;
    try {
      es = new EventSource(`https://ntfy.sh/${CLOUD_CONFIG.visitorsTopic}/sse`);
      es.onmessage = (evt) => {
        try {
          const outer = JSON.parse(evt.data);
          const msgStr = outer && outer.message ? outer.message : evt.data;
          const env = JSON.parse(msgStr);
          if (
            env &&
            env.id &&
            String(env.id).startsWith("vis_") &&
            env.k === "p256" &&
            !memoryVisitorEnvelopes.has(env.id)
          ) {
            memoryVisitorEnvelopes.set(env.id, env);
            if (typeof onVisitorEnvelopeReceived === "function") {
              onVisitorEnvelopeReceived(env);
            }
          }
        } catch {
          // ignore keepalive pings
        }
      };
    } catch {
      return () => {};
    }
    return () => {
      try {
        es?.close();
      } catch {
        // ignore
      }
    };
  }

  function adminSubscribeLive(onOrderEnvelopeReceived) {
    if (typeof EventSource === "undefined") return () => {};
    let es = null;
    try {
      es = new EventSource(`https://ntfy.sh/${CLOUD_CONFIG.sseTopic}/sse`);
      es.onmessage = (evt) => {
        try {
          const outer = JSON.parse(evt.data);
          const msgStr = outer && outer.message ? outer.message : evt.data;
          const env = JSON.parse(msgStr);
          if (env && env.id && env.k === "p256" && !memoryEnvelopes.has(env.id)) {
            memoryEnvelopes.set(env.id, env);
            if (typeof onOrderEnvelopeReceived === "function") {
              onOrderEnvelopeReceived(env);
            }
          }
        } catch {
          // ignore keepalive pings
        }
      };
    } catch {
      return () => {};
    }
    return () => {
      try {
        es?.close();
      } catch {
        // ignore
      }
    };
  }

  async function adminGetAdRenderToken() {
    if (!unlockedPrivateKey) return "";
    try {
      const dec = await decryptEventEnvelope(unlockedPrivateKey, CLOUD_CONFIG.adRenderEnvelope);
      return dec && typeof dec.tok === "string" ? dec.tok.trim() : "";
    } catch {
      return "";
    }
  }

  global.NurCloud = {
    config: CLOUD_CONFIG,
    normalizeStockQty,
    normalizeCatalogSettings,
    getPublicCatalog,
    createCustomerOrder,
    checkOrderStatuses,
    trackStorefrontVisit,
    getOrCaptureTrafficAttribution,
    isTikTokOrder,
    computeCurrentDeviceProfile,
    isLocalOwnerDeviceBlocked,
    setLocalOwnerDeviceBlocked,
    tryRestoreSavedAdminSession,
    adminLogin,
    adminLogout,
    isAdminUnlocked,
    adminGetAdRenderToken,
    adminLoadBootstrap,
    adminLoadVisitors,
    adminSetDeviceBlocked,
    adminSetVisitorCityOverride,
    adminDeleteSingleVisit,
    adminUpdateOrder,
    adminDeleteOrder,
    adminSaveProduct,
    adminOverrideProduct,
    adminBatchUpdateStock,
    adminUpdateCatalogSettings,
    adminDeleteProduct,
    adminChangePassword,
    adminSubscribeLive,
    adminSubscribeVisitorsLive,
  };
})(window);
