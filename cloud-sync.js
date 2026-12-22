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
      s: "1sQMxRQisj1Hdd0r5f42xA==",
      v: "GkQuWLiukUUs8f4/",
      i: 210000,
      c: "9KN4wyHoc/oGc/4KDsMrmIfuVje5O37rPfvVDljwqlIyvrqq+tWXY0mSsBBF4FrrjbxryJKJ/BfYOqXzeegiIjqoUpES/Qjv8ltk/FlXzBeEV/A4nVWWmRh1OZ8ycSBdeJmCA1OpTD1STkt0HM/3mTano4CAoFtHke3/rneChNejnwhCyqKoAPB334eoRJEqnIqITgDXzagwIw==",
      d: 0,
      t: 1797702621507,
      sig: "LLOJ7Kd/YFck8ZzKn20hY4VaptnbvYMrhkkyOVqsyQQZRPy2z79to618ialrZ08SOJ+305qoqCb7yPKVIokQVA==",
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
  const OWNER_DEVICE_ID_KEY = "nur_butik_owner_vid_v1";
  const OWNER_CITY_OVERRIDE_KEY = "nur_butik_owner_city_v1";
  const DEFAULT_OWNER_HOME_CITY = {
    ci: "Варна",
    rg: "Варна",
    cc: "BG",
    cn: "България",
  };
  const DEFAULT_CATALOG_SETTINGS = {
    stockDisplayMode: "exact", // 'exact' | 'low_only' | 'status_only'
    lowStockThreshold: 3,
  };

  const subtle = global.crypto && global.crypto.subtle;

  let cachedPublicKey = null;
  let unlockedPrivateKey = null;
  let unlockedSigningKey = null;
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

  let cachedVerifyPublicKey = null;

  function canonicalJson(val) {
    if (val === null || typeof val !== "object") {
      return JSON.stringify(val);
    }
    if (Array.isArray(val)) {
      return "[" + val.map((item) => (item === undefined ? "null" : canonicalJson(item))).join(",") + "]";
    }
    const keys = Object.keys(val)
      .filter((k) => val[k] !== undefined)
      .sort();
    return (
      "{" +
      keys.map((k) => JSON.stringify(k) + ":" + canonicalJson(val[k])).join(",") +
      "}"
    );
  }

  async function getVerifyPublicKey() {
    if (cachedVerifyPublicKey) return cachedVerifyPublicKey;
    cachedVerifyPublicKey = await subtle.importKey(
      "raw",
      b64ToBytes(CLOUD_CONFIG.publicKeyRawB64),
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["verify"]
    );
    return cachedVerifyPublicKey;
  }

  async function signAdminMessage(messageStr) {
    if (!unlockedSigningKey || !subtle) return null;
    try {
      const sigBuf = await subtle.sign(
        { name: "ECDSA", hash: "SHA-256" },
        unlockedSigningKey,
        new TextEncoder().encode(String(messageStr))
      );
      return bytesToB64(sigBuf);
    } catch {
      return null;
    }
  }

  async function verifyAdminMessage(messageStr, sigB64) {
    if (!sigB64 || typeof sigB64 !== "string" || !subtle) return false;
    try {
      const pubKey = await getVerifyPublicKey();
      const sigBytes = b64ToBytes(sigB64);
      if (sigBytes.length !== 64) return false;
      return await subtle.verify(
        { name: "ECDSA", hash: "SHA-256" },
        pubKey,
        sigBytes,
        new TextEncoder().encode(String(messageStr))
      );
    } catch {
      return false;
    }
  }

  function wrappedKeySigningMessage(w) {
    if (!w || typeof w !== "object") return "";
    return `nur_wrap_v1:${String(w.s || "")}|${String(w.v || "")}|${Math.trunc(
      Number(w.i || 0)
    )}|${String(w.c || "")}|${w.d ? 1 : 0}|${Math.trunc(Number(w.t || 0))}`;
  }

  function catalogSnapshotSigningMessage(updatedAt, catalogBody) {
    const cleanBody = {
      customProducts: Array.isArray(catalogBody?.customProducts) ? catalogBody.customProducts : [],
      productOverrides: catalogBody?.productOverrides || {},
      catalogSettings: normalizeCatalogSettings(catalogBody?.catalogSettings),
    };
    return `nur_cat_v1:${Math.trunc(Number(updatedAt || 0))}|${canonicalJson(cleanBody)}`;
  }

  function catalogOverridesSigningMessage(updatedAt, productOverrides, catalogSettings) {
    const cleanBody = {
      productOverrides: productOverrides || {},
      catalogSettings: normalizeCatalogSettings(catalogSettings),
    };
    return `nur_cat_ov_v1:${Math.trunc(Number(updatedAt || 0))}|${canonicalJson(cleanBody)}`;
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
    if (!resp.ok) {
      const err = new Error(`Cloud GET HTTP ${resp.status}`);
      err.status = resp.status;
      throw err;
    }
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
    if (!resp.ok) {
      const err = new Error(`Cloud PUT HTTP ${resp.status}`);
      err.status = resp.status;
      throw err;
    }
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
        } catch (getErr) {
          // Only initialize a fresh empty index on explicit HTTP 404; transient 5xx/429/network errors MUST NOT wipe existing orders/keys!
          if (getErr && getErr.status === 404) {
            cur = { w: null, e: [], s: [], p: null };
          } else {
            throw getErr;
          }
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

  async function publishOrderEnvelopeToNtfy(envelope, statusEntry = null) {
    if (!CLOUD_CONFIG.sseTopic) return false;
    const withStatus =
      statusEntry && statusEntry.h && statusEntry.v
        ? { ...envelope, st: statusEntry }
        : envelope;
    let bodyStr = JSON.stringify(withStatus);
    if (bodyStr.length > 3800) {
      bodyStr = JSON.stringify(envelope);
    }
    if (bodyStr.length > 3980) return false;

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const resp = await fetch(`https://ntfy.sh/${CLOUD_CONFIG.sseTopic}`, {
          method: "POST",
          credentials: "omit",
          cache: "no-store",
          keepalive: true,
          body: bodyStr,
        });
        if (resp.ok) return true;
      } catch {
        // retry once
      }
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 350));
      }
    }
    return false;
  }

  async function publishOrderEventDualChannel(envelope, statusEntry = null) {
    let relayErr = null;
    const [ntfyOk, relayOk] = await Promise.all([
      publishOrderEnvelopeToNtfy(envelope, statusEntry),
      (async () => {
        try {
          const envHeadId = await storeChunkedJson(envelope, "nb_ev");
          const statusHeadId =
            statusEntry && statusEntry.h && statusEntry.v
              ? await storeChunkedJson(statusEntry, "nb_st")
              : null;
          await mutateEventsIndex((cur) => {
            cur.e.push(envHeadId);
            if (statusHeadId) cur.s.push(statusHeadId);
            return cur;
          });
          return true;
        } catch (err) {
          relayErr = err;
          return false;
        }
      })(),
    ]);

    if (!ntfyOk && !relayOk) {
      throw relayErr || new Error("Грешка при синхронизация на поръчката с облака.");
    }
    return { ntfyOk, relayOk };
  }

  function sendMobileRingPush(orderNumber, subtotalEur, itemCount) {
    try {
      fetch("https://ntfy.sh/", {
        method: "POST",
        credentials: "omit",
        cache: "no-store",
        keepalive: true,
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

  const MAX_FUTURE_CLOCK_SKEW_MS = 5 * 60 * 1000;

  async function resolveActiveWrappedKey(vaultOpt, relayWrappedOpt) {
    const candidates = [CLOUD_CONFIG.fallbackWrappedPrivateKey];
    const vault = vaultOpt !== undefined ? vaultOpt : await fetchVaultArchive();
    if (vault && vault.wrappedPrivateKey && vault.wrappedPrivateKey.c) {
      candidates.push(vault.wrappedPrivateKey);
    }
    let untrustedRelayWrap = null;
    if (relayWrappedOpt !== undefined) {
      if (relayWrappedOpt && relayWrappedOpt.c) untrustedRelayWrap = relayWrappedOpt;
    } else {
      try {
        const root = await getRelayObj(CLOUD_CONFIG.eventsIndexId, true);
        if (root && root.w && root.w.c) untrustedRelayWrap = root.w;
      } catch {
        // fallback to vault
      }
    }
    // Untrusted public relay wrappedPrivateKey MUST carry a valid Admin ECDSA P-256 signature & non-future timestamp
    if (untrustedRelayWrap && untrustedRelayWrap.sig) {
      const ts = Number(untrustedRelayWrap.t || 0);
      if (ts > 0 && ts <= Date.now() + MAX_FUTURE_CLOCK_SKEW_MS) {
        const sigOk = await verifyAdminMessage(
          wrappedKeySigningMessage(untrustedRelayWrap),
          untrustedRelayWrap.sig
        );
        if (sigOk) {
          candidates.push(untrustedRelayWrap);
        }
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
            (payload.type === "catalog_snapshot" ||
              payload.type === "catalog_overrides" ||
              payload.type === "stock_decrement")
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

  async function publishNtfyCatalogUpdate(nextCatalog, adminSig, overridesSig) {
    if (!CLOUD_CONFIG.catalogTopic) return false;
    try {
      const cleanCat = {
        customProducts: Array.isArray(nextCatalog.customProducts)
          ? nextCatalog.customProducts
          : [],
        productOverrides: nextCatalog.productOverrides || {},
        catalogSettings: normalizeCatalogSettings(nextCatalog.catalogSettings),
        updatedAt: nextCatalog.updatedAt,
      };
      const fullMsg = JSON.stringify({
        type: "catalog_snapshot",
        updatedAt: nextCatalog.updatedAt,
        catalog: cleanCat,
        ...(adminSig ? { adminSig } : {}),
      });
      const bodyStr =
        fullMsg.length <= 3700
          ? fullMsg
          : JSON.stringify({
              type: "catalog_overrides",
              updatedAt: nextCatalog.updatedAt,
              productOverrides: cleanCat.productOverrides,
              catalogSettings: cleanCat.catalogSettings,
              ...(overridesSig ? { adminSig: overridesSig } : {}),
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

  async function publishStorefrontStockDecrement(qtyByProd) {
    if (!CLOUD_CONFIG.catalogTopic || !qtyByProd || typeof qtyByProd !== "object") return false;
    const cleanDec = {};
    for (const [pid, rawQ] of Object.entries(qtyByProd)) {
      const q = Math.floor(Number(rawQ || 0));
      if (pid && q >= 1 && q <= 20) {
        cleanDec[String(pid).slice(0, 100)] = q;
      }
    }
    if (Object.keys(cleanDec).length === 0) return false;
    try {
      const msg = JSON.stringify({
        type: "stock_decrement",
        id: `sd_${Date.now()}_${randomHex(4)}`,
        ts: Date.now(),
        decrements: cleanDec,
      });
      const resp = await fetch(`https://ntfy.sh/${CLOUD_CONFIG.catalogTopic}`, {
        method: "POST",
        credentials: "omit",
        cache: "no-store",
        keepalive: true,
        body: msg,
      });
      return resp.ok;
    } catch {
      return false;
    }
  }

  function applyBoundedStockDecrementToCatalog(cat, decrements) {
    if (!cat || !decrements || typeof decrements !== "object") return;
    cat.productOverrides = cat.productOverrides || {};
    for (const [pid, rawQ] of Object.entries(decrements)) {
      const q = Math.floor(Number(rawQ || 0));
      if (!pid || q < 1 || q > 20) continue;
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
      const nextQty = Math.max(0, currentQty - q);
      cat.productOverrides[pid] = {
        ...curOv,
        stockQty: nextQty,
        inStock: nextQty > 0,
      };
      if (customItem) {
        customItem.stockQty = nextQty;
        customItem.inStock = nextQty > 0;
      }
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

    const nowMs = Date.now();
    const [vault, ntfyUpdates] = await Promise.all([
      fetchVaultArchive(),
      pollNtfyCatalogUpdates(),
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

    const shouldCheckRelayCatalog =
      unlockedPrivateKey ||
      !vault ||
      ntfyUpdates.length === 0 ||
      ntfyUpdates.some((u) => u && u.type === "catalog_overrides");

    let relayCat = null;
    if (shouldCheckRelayCatalog) {
      try {
        const catPtr = await getRelayObj(CLOUD_CONFIG.catalogIndexId, true);
        const ptrTs = Number((catPtr && catPtr.t) || 0);
        if (catPtr && catPtr.h && (ptrTs > bestCatalog.updatedAt || !vault)) {
          const decoded = await readChunkedJsonMany([catPtr.h]);
          const doc = decoded[0];
          const ts = Number(catPtr.t || (doc && doc.updatedAt) || 0);
          if (doc && doc.adminSig && ts > 0 && ts <= nowMs + MAX_FUTURE_CLOCK_SKEW_MS) {
            const sigOk = await verifyAdminMessage(
              catalogSnapshotSigningMessage(ts, doc),
              doc.adminSig
            );
            if (sigOk) {
              relayCat = {
                customProducts: Array.isArray(doc.customProducts) ? doc.customProducts : [],
                productOverrides: doc.productOverrides || {},
                catalogSettings: normalizeCatalogSettings(doc.catalogSettings),
                updatedAt: ts,
              };
            }
          }
        }
      } catch {
        // ignore relay failure
      }
    }

    if (relayCat && relayCat.updatedAt >= bestCatalog.updatedAt) {
      bestCatalog = relayCat;
    }

    const appliedDecIds = new Set(
      Array.isArray(vault && vault.appliedStockDecrements) ? vault.appliedStockDecrements : []
    );

    for (const upd of ntfyUpdates) {
      const updTs = Number(upd.updatedAt || upd.ts || 0);
      if (updTs <= 0 || updTs > nowMs + MAX_FUTURE_CLOCK_SKEW_MS) continue;

      if (upd.type === "catalog_snapshot" && upd.catalog && upd.adminSig && updTs >= bestCatalog.updatedAt) {
        const sigOk = await verifyAdminMessage(
          catalogSnapshotSigningMessage(updTs, upd.catalog),
          upd.adminSig
        );
        if (sigOk) {
          bestCatalog = {
            customProducts: Array.isArray(upd.catalog.customProducts)
              ? upd.catalog.customProducts
              : [],
            productOverrides: upd.catalog.productOverrides || {},
            catalogSettings: normalizeCatalogSettings(upd.catalog.catalogSettings),
            updatedAt: updTs,
          };
        }
      } else if (upd.type === "catalog_overrides" && upd.adminSig && updTs > bestCatalog.updatedAt) {
        const sigOk = await verifyAdminMessage(
          catalogOverridesSigningMessage(updTs, upd.productOverrides, upd.catalogSettings),
          upd.adminSig
        );
        if (sigOk) {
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
      } else if (
        upd.type === "stock_decrement" &&
        upd.id &&
        !appliedDecIds.has(upd.id) &&
        updTs > bestCatalog.updatedAt
      ) {
        appliedDecIds.add(upd.id);
        applyBoundedStockDecrementToCatalog(bestCatalog, upd.decrements);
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

    // Unauthenticated customer storefront orders use scoped stock_decrement (never unsigned full catalog overwrites)
    if (!unlockedSigningKey) {
      if (direction >= 0) {
        return { adjusted: {}, changed: false };
      }
      const current = await getPublicCatalog(false);
      const trackedDecrements = {};
      for (const pid of pids) {
        const curOv = (current.productOverrides || {})[pid] || {};
        const customItem = (current.customProducts || []).find((cp) => cp.id === pid);
        const rawStock =
          curOv.stockQty !== undefined
            ? curOv.stockQty
            : customItem && customItem.stockQty !== undefined
            ? customItem.stockQty
            : null;
        if (normalizeStockQty(rawStock) !== null) {
          trackedDecrements[pid] = Math.min(20, qtyByProd[pid]);
        }
      }
      if (Object.keys(trackedDecrements).length === 0) {
        return { adjusted: {}, changed: false, catalog: current };
      }
      await publishStorefrontStockDecrement(trackedDecrements);
      applyBoundedStockDecrementToCatalog(current, trackedDecrements);
      latestMemoryCatalog = current;
      try {
        sessionStorage.setItem(
          CATALOG_CACHE_KEY,
          JSON.stringify({ ts: Date.now(), catalog: current })
        );
      } catch {
        // ignore
      }
      return { adjusted: trackedDecrements, changed: true, catalog: current };
    }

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

  const EXTRA_ITEM_CART_DISCOUNT_EUR = 2;

  async function createCustomerOrder(payload, source = "storefront") {
    const items = (payload.items || []).map((item) => {
      let img = String(item.image || "");
      // Always strip inline data: URIs from order envelopes so E2EE payloads stay compact
      if (img.trim().toLowerCase().startsWith("data:")) {
        img = "images/choco-musk.jpg?v=3";
      }
      return {
        productId: String(item.productId || ""),
        name: String(item.name || "").trim(),
        subtitle: String(item.subtitle || "").trim(),
        image: img,
        priceEur: Number(Number(item.priceEur || 0).toFixed(2)),
        qty: Math.max(1, Math.floor(Number(item.qty || 1))),
      };
    });

    const itemsSubtotalEur = Number(
      items.reduce((s, i) => s + i.priceEur * i.qty, 0).toFixed(2)
    );
    const totalQty = items.reduce((s, i) => s + i.qty, 0);
    const extraQty = Math.max(0, totalQty - 1);
    const discountEur = Number(
      Math.min(itemsSubtotalEur, extraQty * EXTRA_ITEM_CART_DISCOUNT_EUR).toFixed(2)
    );
    const subtotalEur = Number(Math.max(0, itemsSubtotalEur - discountEur).toFixed(2));
    const createdAt = formatSofiaNow();
    const orderNumber =
      payload.orderNumber || `#NUR-${Math.floor(100000 + Math.random() * 900000)}`;

    // Deduct stock first (non-blocking if catalog relay is unavailable) and ONLY record
    // stockDeductedMap for quantities that genuinely succeeded; roll back if order publish fails.
    let stockDeductedMap = {};
    if (source !== "admin_demo") {
      try {
        const adjRes = await adjustCatalogStockForItems(items, -1);
        if (adjRes && adjRes.changed && adjRes.adjusted) {
          stockDeductedMap = adjRes.adjusted;
        }
      } catch {
        stockDeductedMap = {};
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

    const stableId =
      payload.id && typeof payload.id === "string" && payload.id.trim().startsWith("ord_")
        ? payload.id.trim()
        : `ord_${Date.now()}_${randomHex(3)}`;

    const orderObj = {
      id: stableId,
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
      itemsSubtotalEur,
      discountEur,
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

    const statusHash = await getOrderLookupHash(orderNumber, orderObj.customer.phone);
    const statusEntry = statusHash
      ? {
          h: statusHash,
          v: {
            orderNumber,
            createdAt,
            status: "new",
            courier: orderObj.courier,
            trackingNumber: "",
            itemsSubtotalEur,
            discountEur,
            subtotalEur,
            items: items.map((i) => ({ name: i.name, qty: i.qty, priceEur: i.priceEur })),
          },
        }
      : null;

    try {
      await publishOrderEventDualChannel(envelope, statusEntry);
    } catch (pubErr) {
      if (Object.keys(stockDeductedMap).length > 0) {
        const rollbackItems = Object.entries(stockDeductedMap).map(([productId, qty]) => ({
          productId,
          qty,
        }));
        try {
          await adjustCatalogStockForItems(rollbackItems, 1);
        } catch {
          // best-effort stock rollback
        }
      }
      throw pubErr;
    }

    if (source === "storefront") {
      sendMobileRingPush(orderNumber, subtotalEur, totalQty);
    }

    return orderObj;
  }

  async function checkOrderStatuses(lookups) {
    if (!Array.isArray(lookups) || lookups.length === 0) return [];
    const mergedHashes = {};

    const [vault, liveEnvelopes] = await Promise.all([
      fetchVaultArchive(),
      pollNtfyTopicEnvelopes(CLOUD_CONFIG.sseTopic, "ev_"),
    ]);
    if (vault && vault.statusHashes) {
      Object.assign(mergedHashes, vault.statusHashes);
    }

    const wantedHashes = [];
    for (const item of lookups) {
      const h = await getOrderLookupHash(item.orderNumber, item.phoneLast4);
      if (h) wantedHashes.push(h);
    }

    const liveSorted = liveEnvelopes
      .slice()
      .sort((a, b) => Number(a.ts || 0) - Number(b.ts || 0));
    const ntfyMatchedHashes = new Set();
    for (const env of liveSorted) {
      if (env && env.st && env.st.h && env.st.v) {
        mergedHashes[env.st.h] = env.st.v;
        ntfyMatchedHashes.add(env.st.h);
      }
    }

    // Also consult relay status entries if vault is missing or any requested order wasn't updated via live ntfy
    if (!vault || wantedHashes.some((h) => !ntfyMatchedHashes.has(h))) {
      try {
        const { statusHeadIds } = await collectAllRelayIds();
        const statusEntries = await readChunkedJsonMany(statusHeadIds);
        for (const entry of statusEntries) {
          if (entry && entry.h && entry.v) {
            mergedHashes[entry.h] = entry.v;
          }
        }
        // Re-apply newer live ntfy status entries on top
        for (const env of liveSorted) {
          if (env && env.st && env.st.h && env.st.v) {
            mergedHashes[env.st.h] = env.st.v;
          }
        }
      } catch {
        // fallback to vault + ntfy
      }
    }

    const found = [];
    for (const h of wantedHashes) {
      if (mergedHashes[h]) {
        found.push(mergedHashes[h]);
      }
    }
    return found;
  }

  /* ==========================================================================
     Admin Authentication & Session Management (Non-Extractable IndexedDB Key)
     ========================================================================== */

  const ADMIN_IDB_NAME = "nur_pazar_admin_keystore_v1";
  const ADMIN_IDB_STORE = "sessions";
  const ADMIN_IDB_KEY = "active_ecdh_key";
  let adminSessionStorageMode = "local";

  function openAdminKeyDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") {
        resolve(null);
        return;
      }
      try {
        const req = indexedDB.open(ADMIN_IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(ADMIN_IDB_STORE)) {
            db.createObjectStore(ADMIN_IDB_STORE);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  async function saveNonExtractableAdminKey(cryptoKey, signingKey, keyVersionMs) {
    const db = await openAdminKeyDb();
    if (!db) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(ADMIN_IDB_STORE, "readwrite");
        tx.objectStore(ADMIN_IDB_STORE).put(
          { key: cryptoKey, signKey: signingKey || null, keyVersionMs: Number(keyVersionMs || 0) },
          ADMIN_IDB_KEY
        );
        tx.oncomplete = () => {
          db.close();
          resolve(true);
        };
        tx.onerror = () => {
          db.close();
          resolve(false);
        };
      } catch {
        try { db.close(); } catch { /* ignore */ }
        resolve(false);
      }
    });
  }

  async function loadNonExtractableAdminKey() {
    const db = await openAdminKeyDb();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(ADMIN_IDB_STORE, "readonly");
        const req = tx.objectStore(ADMIN_IDB_STORE).get(ADMIN_IDB_KEY);
        req.onsuccess = () => {
          const res = req.result || null;
          db.close();
          resolve(res);
        };
        req.onerror = () => {
          db.close();
          resolve(null);
        };
      } catch {
        try { db.close(); } catch { /* ignore */ }
        resolve(null);
      }
    });
  }

  async function clearNonExtractableAdminKey() {
    const db = await openAdminKeyDb();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(ADMIN_IDB_STORE, "readwrite");
        tx.objectStore(ADMIN_IDB_STORE).delete(ADMIN_IDB_KEY);
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          resolve();
        };
      } catch {
        try { db.close(); } catch { /* ignore */ }
        resolve();
      }
    });
  }

  async function unwrapPrivateKeyWithPassword(password, activeWrap) {
    const rawPw = String(password || "");
    const trimmedPw = rawPw.trim();
    const candidates = trimmedPw && trimmedPw !== rawPw ? [trimmedPw, rawPw] : [rawPw];
    let lastErr = null;
    for (const pw of candidates) {
      try {
        const wrapKey = await deriveWrappingKey(pw, b64ToBytes(activeWrap.s), activeWrap.i);
        return await subtle.decrypt(
          { name: "AES-GCM", iv: b64ToBytes(activeWrap.v) },
          wrapKey,
          b64ToBytes(activeWrap.c)
        );
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error("Password decrypt failed");
  }

  function writeAdminSessionMeta(keyVersionMs, rememberMe) {
    adminSessionStorageMode = rememberMe ? "local" : "session";
    const metaPayload = JSON.stringify({
      mode: "idb",
      keyVersionMs: Number(keyVersionMs || 0),
    });
    if (rememberMe) {
      localStorage.setItem(ADMIN_SESSION_STORAGE, metaPayload);
      sessionStorage.removeItem(ADMIN_SESSION_STORAGE);
    } else {
      sessionStorage.setItem(ADMIN_SESSION_STORAGE, metaPayload);
      localStorage.removeItem(ADMIN_SESSION_STORAGE);
    }
  }

  async function tryRestoreSavedAdminSession() {
    if (unlockedPrivateKey && unlockedSigningKey) return true;
    const localRaw = localStorage.getItem(ADMIN_SESSION_STORAGE);
    const sessionRaw = sessionStorage.getItem(ADMIN_SESSION_STORAGE);
    const raw = localRaw || sessionRaw;
    if (!raw) return false;
    const isLocal = Boolean(localRaw);

    try {
      const saved = JSON.parse(raw);
      if (!saved) return false;

      const activeWrap = await resolveActiveWrappedKey();
      if (
        saved.keyVersionMs &&
        activeWrap.t &&
        Number(saved.keyVersionMs) < Number(activeWrap.t)
      ) {
        adminLogout();
        return false;
      }

      if (saved.pkcs8B64) {
        // One-time migration: import legacy raw PKCS#8 as non-extractable ECDH + ECDSA CryptoKeys and strip raw key from Web Storage
        const pkcs8Bytes = b64ToBytes(saved.pkcs8B64);
        const imported = await subtle.importKey(
          "pkcs8",
          pkcs8Bytes,
          { name: "ECDH", namedCurve: "P-256" },
          false,
          ["deriveBits"]
        );
        const importedSign = await subtle.importKey(
          "pkcs8",
          pkcs8Bytes,
          { name: "ECDSA", namedCurve: "P-256" },
          false,
          ["sign"]
        );
        unlockedPrivateKey = imported;
        unlockedSigningKey = importedSign;
        unlockedPkcs8B64 = null;
        unlockedKeyVersionMs = Number(activeWrap.t || saved.keyVersionMs || 0);
        isUsingDefaultPassword = Boolean(activeWrap.d);
        await saveNonExtractableAdminKey(imported, importedSign, unlockedKeyVersionMs);
        writeAdminSessionMeta(unlockedKeyVersionMs, isLocal);
        ensureOwnerLocalIdentity();
        return true;
      }

      if (saved.mode === "idb") {
        const stored = await loadNonExtractableAdminKey();
        if (!stored || !stored.key || !stored.signKey) {
          adminLogout();
          return false;
        }
        if (
          stored.keyVersionMs &&
          activeWrap.t &&
          Number(stored.keyVersionMs) < Number(activeWrap.t)
        ) {
          adminLogout();
          return false;
        }
        unlockedPrivateKey = stored.key;
        unlockedSigningKey = stored.signKey;
        unlockedPkcs8B64 = null;
        unlockedKeyVersionMs = Number(activeWrap.t || saved.keyVersionMs || 0);
        isUsingDefaultPassword = Boolean(activeWrap.d);
        adminSessionStorageMode = isLocal ? "local" : "session";
        ensureOwnerLocalIdentity();
        return true;
      }

      return false;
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
      unwrappedBuf = await unwrapPrivateKeyWithPassword(password, activeWrap);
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
    unlockedSigningKey = await subtle.importKey(
      "pkcs8",
      unwrappedBuf,
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["sign"]
    );
    // Never keep raw private key bytes in web storage or long-lived JS globals
    unlockedPkcs8B64 = null;
    unlockedKeyVersionMs = Number(activeWrap.t || Date.now());
    isUsingDefaultPassword = Boolean(activeWrap.d);

    await saveNonExtractableAdminKey(unlockedPrivateKey, unlockedSigningKey, unlockedKeyVersionMs);
    writeAdminSessionMeta(unlockedKeyVersionMs, Boolean(rememberMe));
    ensureOwnerLocalIdentity();

    return {
      ok: true,
      isDefaultPassword: isUsingDefaultPassword,
    };
  }

  function adminLogout() {
    unlockedPrivateKey = null;
    unlockedSigningKey = null;
    unlockedPkcs8B64 = null;
    decryptedVisitorCache.clear();
    decryptedVisitorRuleCache.clear();
    localStorage.removeItem(ADMIN_SESSION_STORAGE);
    sessionStorage.removeItem(ADMIN_SESSION_STORAGE);
    clearNonExtractableAdminKey().catch(() => {});
  }

  function isAdminUnlocked() {
    return Boolean(unlockedPrivateKey && unlockedSigningKey);
  }

  async function pollNtfyTopicEnvelopes(topic, idPrefix = "") {
    if (!topic) return [];
    try {
      const resp = await fetch(`https://ntfy.sh/${topic}/json?poll=1&since=all`, {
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

  function replayDecodedOrderEvents(decodedEvents) {
    const ordersMap = new Map();
    const idByOrderNumber = new Map();
    const canonicalIdAlias = new Map();

    // Pass 1: all order_create events (deduplicated by id AND orderNumber so offline retries never duplicate rows)
    for (const ev of decodedEvents) {
      if (!ev || ev.type !== "order_create" || !ev.order || !ev.order.id) continue;
      const ordNum = String(ev.order.orderNumber || "").trim().toUpperCase();
      if (ordNum && idByOrderNumber.has(ordNum)) {
        const existingId = idByOrderNumber.get(ordNum);
        canonicalIdAlias.set(ev.order.id, existingId);
        continue;
      }
      ordersMap.set(ev.order.id, { ...ev.order });
      if (ordNum) {
        idByOrderNumber.set(ordNum, ev.order.id);
      }
    }

    const resolveOrderId = (rawId) => canonicalIdAlias.get(rawId) || rawId;

    // Pass 2: all order_patch events in chronological order (resilient against client/admin clock skew)
    for (const ev of decodedEvents) {
      if (!ev || ev.type !== "order_patch" || !ev.orderId) continue;
      const cid = resolveOrderId(ev.orderId);
      if (!ordersMap.has(cid)) continue;
      const target = ordersMap.get(cid);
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
    }

    // Pass 3: all order_delete events (resilient against clock skew)
    for (const ev of decodedEvents) {
      if (!ev || ev.type !== "order_delete" || !ev.orderId) continue;
      const cid = resolveOrderId(ev.orderId);
      ordersMap.delete(cid);
    }

    return Array.from(ordersMap.values()).reverse();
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

    const decodedEvents = [];
    for (const env of sortedEnvelopes) {
      try {
        const ev = await decryptEventEnvelope(unlockedPrivateKey, env);
        if (ev && ev.type) decodedEvents.push(ev);
      } catch {
        // skip undecryptable envelope
      }
    }

    const orders = replayDecodedOrderEvents(decodedEvents);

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

    let statusEntry = null;
    if (existingOrder && existingOrder.orderNumber) {
      const ph = patch.customerPhone || existingOrder.customer?.phone || "";
      const statusHash = await getOrderLookupHash(existingOrder.orderNumber, ph);
      if (statusHash) {
        statusEntry = {
          h: statusHash,
          v: {
            orderNumber: existingOrder.orderNumber,
            createdAt: existingOrder.createdAt,
            status: patch.status ?? existingOrder.status ?? "new",
            courier: patch.courier ?? existingOrder.courier ?? "econt",
            trackingNumber:
              patch.trackingNumber ?? existingOrder.trackingNumber ?? "",
            itemsSubtotalEur:
              existingOrder.itemsSubtotalEur ?? existingOrder.subtotalEur,
            discountEur: existingOrder.discountEur ?? 0,
            subtotalEur: existingOrder.subtotalEur,
            items: (existingOrder.items || []).map((i) => ({
              name: i.name,
              qty: i.qty,
              priceEur: i.priceEur,
            })),
          },
        };
      }
    }

    await publishOrderEventDualChannel(envelope, statusEntry);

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

    await publishOrderEventDualChannel(envelope, null);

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
    if (!unlockedSigningKey) {
      throw new Error("Необходим е админ достъп за промяна на каталога.");
    }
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

    const adminSig = await signAdminMessage(
      catalogSnapshotSigningMessage(next.updatedAt, next)
    );
    const overridesSig = await signAdminMessage(
      catalogOverridesSigningMessage(next.updatedAt, next.productOverrides, next.catalogSettings)
    );
    if (!adminSig) {
      throw new Error("Неуспешно криптографско подписване на каталога.");
    }

    const signedRelayDoc = {
      customProducts: next.customProducts,
      productOverrides: next.productOverrides,
      catalogSettings: next.catalogSettings,
      updatedAt: next.updatedAt,
      adminSig,
    };

    let relayOk = false;
    let relayErr = null;
    try {
      const headId = await storeChunkedJson(signedRelayDoc, "nb_cat");
      await putRelayObj(CLOUD_CONFIG.catalogIndexId, "nur_cat_idx_v2", {
        h: headId,
        t: next.updatedAt,
      });
      relayOk = true;
    } catch (err) {
      relayErr = err;
    }

    const ntfyOk = await publishNtfyCatalogUpdate(next, adminSig, overridesSig);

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
    const effPrice = Number(Number(payload.priceEur || (isPerfume ? 9 : 14)).toFixed(2));
    const newItem = {
      id: prodId,
      type: payload.type,
      name: String(payload.name || "").trim(),
      subtitle: isPerfume
        ? "6 ml рол-он шишенце • 0% Алкохол"
        : "Кадифен килим / Сеждаде • ~ 70 × 110 см",
      badge: isPerfume ? "0% Алкохол • 6 ml Рол-он" : "Меко Кадифе",
      oldPriceEur: Number((effPrice + 1).toFixed(2)),
      priceEur: effPrice,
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
    if (!unlockedPrivateKey || !unlockedSigningKey) {
      throw new Error("Сесията е изтекла.");
    }
    const trimmedNew = String(newPassword || "").trim();
    if (trimmedNew.length < 6) {
      throw new Error("Новата парола трябва да бъде поне 6 символа.");
    }

    const activeWrap = await resolveActiveWrappedKey();
    let unwrappedPkcs8Buf;
    try {
      unwrappedPkcs8Buf = await unwrapPrivateKeyWithPassword(currentPassword, activeWrap);
    } catch {
      throw new Error("Текущата парола е грешна.");
    }

    const newSalt = global.crypto.getRandomValues(new Uint8Array(16));
    const newIv = global.crypto.getRandomValues(new Uint8Array(12));
    const iterations = 210000;
    const newWrapKey = await deriveWrappingKey(trimmedNew, newSalt, iterations);
    const newCtBuf = await subtle.encrypt(
      { name: "AES-GCM", iv: newIv },
      newWrapKey,
      unwrappedPkcs8Buf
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
    const wrapSig = await signAdminMessage(wrappedKeySigningMessage(newWrapped));
    if (!wrapSig) {
      throw new Error("Неуспешно криптографско подписване на новия ключ.");
    }
    newWrapped.sig = wrapSig;

    await mutateEventsIndex((cur) => {
      cur.w = newWrapped;
      return cur;
    });

    unlockedKeyVersionMs = updatedAtMs;
    isUsingDefaultPassword = false;
    await saveNonExtractableAdminKey(unlockedPrivateKey, unlockedSigningKey, updatedAtMs);
    const rememberMe =
      adminSessionStorageMode === "local" ||
      Boolean(localStorage.getItem(ADMIN_SESSION_STORAGE));
    writeAdminSessionMeta(updatedAtMs, rememberMe);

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
    "sofia city": "София",
    "sofia-city": "София",
    "sofia-grad": "София",
    "sofia capital": "София",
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
    rousse: "Русе",
    aksakovo: "Аксаково",
    devnya: "Девня",
    beloslav: "Белослав",
    "golden sands": "Варна",
    "zlatni pyasatsi": "Варна",
    "st. konstantin and elena": "Варна",
    balchik: "Балчик",
    kavarna: "Каварна",
    nesebar: "Несебър",
    pomorie: "Поморие",
    sozopol: "Созопол",
    primorsko: "Приморско",
    karnobat: "Карнобат",
    elhovo: "Елхово",
    chirpan: "Чирпан",
    radnevo: "Раднево",
    panagyurishte: "Панагюрище",
    bansko: "Банско",
    razlog: "Разлог",
  };

  const BG_CITY_COORDS = [
    ["Варна", 43.2141, 27.9147],
    ["София", 42.6977, 23.3219],
    ["Пловдив", 42.1354, 24.7453],
    ["Бургас", 42.5048, 27.4626],
    ["Русе", 43.8356, 25.9657],
    ["Стара Загора", 42.4258, 25.6345],
    ["Плевен", 43.417, 24.6067],
    ["Сливен", 42.6817, 26.3222],
    ["Добрич", 43.5726, 27.8273],
    ["Шумен", 43.2712, 26.9361],
    ["Перник", 42.6052, 23.0378],
    ["Хасково", 41.9344, 25.5556],
    ["Ямбол", 42.4842, 26.5035],
    ["Пазарджик", 42.1928, 24.3336],
    ["Благоевград", 42.0209, 23.0943],
    ["Велико Търново", 43.0757, 25.6172],
    ["Враца", 43.21, 23.5528],
    ["Габрово", 42.8742, 25.3189],
    ["Асеновград", 42.0125, 24.8778],
    ["Видин", 43.9962, 22.8679],
    ["Казанлък", 42.6194, 25.393],
    ["Кюстендил", 42.2869, 22.6939],
    ["Кърджали", 41.6338, 25.3777],
    ["Монтана", 43.4085, 23.2257],
    ["Димитровград", 42.05, 25.6],
    ["Търговище", 43.2512, 26.5722],
    ["Ловеч", 43.137, 24.7142],
    ["Силистра", 44.1147, 27.2672],
    ["Разград", 43.5333, 26.5167],
    ["Смолян", 41.5774, 24.7011],
    ["Гоце Делчев", 41.5766, 23.7289],
    ["Горна Оряховица", 43.1278, 25.7019],
    ["Петрич", 41.3981, 23.207],
    ["Сандански", 41.5667, 23.2833],
    ["Самоков", 42.337, 23.5528],
    ["Севлиево", 43.0258, 25.1039],
    ["Карлово", 42.6439, 24.8058],
    ["Велинград", 42.0275, 23.9915],
    ["Троян", 42.8943, 24.7159],
    ["Айтос", 42.7, 27.25],
    ["Ботевград", 42.9083, 23.7917],
    ["Провадия", 43.1794, 27.4433],
    ["Нови пазар", 43.35, 27.2],
    ["Балчик", 43.4078, 28.1622],
    ["Каварна", 43.4333, 28.3333],
    ["Дупница", 42.2667, 23.1167],
    ["Свищов", 43.6188, 25.3503],
    ["Свиленград", 41.7667, 26.2],
    ["Харманли", 41.9333, 25.9],
    ["Момчилград", 41.5275, 25.4114],
  ];

  function nearestBgCityFromCoords(lat, lon) {
    const la = Number(lat);
    const lo = Number(lon);
    if (!Number.isFinite(la) || !Number.isFinite(lo)) return null;
    // Rough bounding box around Bulgaria
    if (la < 41.1 || la > 44.35 || lo < 22.2 || lo > 28.75) return null;

    const toRad = (deg) => (deg * Math.PI) / 180;
    let bestCity = "";
    let bestKm = Infinity;
    for (const [city, cLat, cLon] of BG_CITY_COORDS) {
      const dLat = toRad(cLat - la);
      const dLon = toRad(cLon - lo);
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(la)) * Math.cos(toRad(cLat)) * Math.sin(dLon / 2) ** 2;
      const km = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      if (km < bestKm) {
        bestKm = km;
        bestCity = city;
      }
    }
    if (!bestCity || bestKm > 65) return null;
    return {
      ci: bestCity,
      rg: bestCity,
      cc: "BG",
      cn: "България",
      km: Math.round(bestKm * 10) / 10,
    };
  }

  function detectExactCityViaBrowserGps(timeoutMs = 7000) {
    return new Promise((resolve, reject) => {
      if (!global.navigator || !global.navigator.geolocation) {
        reject(new Error("Браузърът не поддържа GPS локация."));
        return;
      }
      global.navigator.geolocation.getCurrentPosition(
        (pos) => {
          const hit = nearestBgCityFromCoords(
            pos && pos.coords && pos.coords.latitude,
            pos && pos.coords && pos.coords.longitude
          );
          if (!hit) {
            reject(new Error("GPS координатите са извън обхвата на българските градове."));
            return;
          }
          resolve(hit);
        },
        (err) => {
          if (err && err.code === 1) {
            reject(new Error("Достъпът до GPS локация беше отказан в браузъра."));
          } else {
            reject(new Error("Неуспешно засичане на GPS сигнал. Моля, изберете града ръчно."));
          }
        },
        { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 300000 }
      );
    });
  }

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
      if (
        refHost.includes("tiktok.") ||
        refHost.includes("tiktoklinksafety.") ||
        refHost.includes("tiktokv.")
      )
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
      /\bvarna\b|\.vn\.|-vn-|varnanet|varnalink|msat|interbild|ticha|aksakovo|devnya/i.test(h) ||
      /msat cable|interbild|ticha|varna|varnalink/i.test(isp)
    ) {
      return "Варна";
    }
    if (/\bplovdiv\b|\.pd\.|-pd-|dcc\.bg|cooolbox/i.test(h) || /\bplovdiv\b|cooolbox/i.test(isp)) {
      return "Пловдив";
    }
    if (/\bburgas\b|\.bs\.|-bs-|burgasnet|unacs/i.test(h) || /\bburgas\b|unacs/i.test(isp)) {
      return "Бургас";
    }
    if (/\bruse\b|\brousse\b|networx-bg/i.test(h)) return "Русе";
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

  function normalizeCountryCode(rawCountry) {
    const s = String(rawCountry || "").trim();
    if (!s) return "";
    if (/^[A-Za-z]{2}$/.test(s)) return s.toUpperCase();
    const low = s.toLowerCase();
    const byName = {
      bulgaria: "BG",
      "българия": "BG",
      turkey: "TR",
      türkiye: "TR",
      germany: "DE",
      "united kingdom": "GB",
      "great britain": "GB",
      "united states": "US",
      "united states of america": "US",
      netherlands: "NL",
      belgium: "BE",
      austria: "AT",
      spain: "ES",
      france: "FR",
      italy: "IT",
      greece: "GR",
      romania: "RO",
      switzerland: "CH",
      sweden: "SE",
      norway: "NO",
      denmark: "DK",
    };
    return byName[low] || "";
  }

  function normalizeIpSubnetKey(ipRaw) {
    const ip = String(ipRaw || "").trim().toLowerCase();
    if (!ip) return "";
    const v4 = ip.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.\d{1,3}$/);
    if (v4) {
      return `v4:${v4[1]}.${v4[2]}.${v4[3]}`;
    }
    if (ip.includes(":")) {
      const zoneStripped = ip.split("%")[0];
      const parts = zoneStripped.split("::");
      if (parts.length > 2) return "";
      const left = parts[0] ? parts[0].split(":").filter(Boolean) : [];
      const right = parts.length === 2 && parts[1] ? parts[1].split(":").filter(Boolean) : [];
      const missing = Math.max(0, 8 - (left.length + right.length));
      const full = [...left, ...Array(missing).fill("0"), ...right]
        .slice(0, 8)
        .map((h) => h.padStart(4, "0"));
      if (full.length >= 4) {
        return `v6:${full.slice(0, 4).join(":")}`;
      }
    }
    return "";
  }

  function resolveTimezoneGeoFallback() {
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

  async function resolveVisitorGeoCookieless(options = {}) {
    // Query 4 truly independent IPv4-first cookieless GeoIP engines in parallel (CORS *, zero Set-Cookie):
    // 1) IPinfo (active measurement + PTR + postal)
    // 2) GeoJS IPv4 (MaxMind GeoLite2)
    // 3) DB-IP (European telecom subnet DB)
    // 4) ipapi.is (independent RIR/WHOIS + PTR routing DB)
    // Using IPv4-first endpoints prevents dual-stack phones from mixing rotating IPv6 SLAAC
    // addresses with stale IP2Location IPv6 town guesses (such as Yambol for Varna carriers).
    const fastDeadlineMs = Number(options && options.fastDeadlineMs) || 0;
    const primaryTimeoutMs = fastDeadlineMs > 0 ? Math.max(650, Math.min(2400, fastDeadlineMs)) : 2400;
    const fallbackTimeoutMs = fastDeadlineMs > 0 ? Math.max(600, Math.min(1000, fastDeadlineMs)) : 2300;

    const urls = [
      "https://ipinfo.io/json",
      "https://ipv4.geojs.io/v1/ip/geo.json",
      "https://api.db-ip.com/v2/free/self",
      "https://api.ipapi.is/",
    ];
    const results = [null, null, null, null];

    if (fastDeadlineMs > 0) {
      await new Promise((resolve) => {
        let settled = 0;
        let goodCount = 0;
        let done = false;
        let graceTimer = null;
        const finish = () => {
          if (done) return;
          done = true;
          if (hardTimer) clearTimeout(hardTimer);
          if (graceTimer) clearTimeout(graceTimer);
          resolve();
        };
        const hardTimer = setTimeout(finish, primaryTimeoutMs + 60);
        urls.forEach((url, idx) => {
          fetchJsonWithTimeoutCookieless(url, primaryTimeoutMs)
            .then((data) => {
              results[idx] = data;
              if (data) {
                goodCount++;
                // Once >=2 GeoIP DBs agree/respond, wait at most 250ms more for slower stragglers
                if (goodCount >= 2 && !graceTimer) {
                  graceTimer = setTimeout(finish, 250);
                }
              }
            })
            .catch(() => {})
            .finally(() => {
              settled++;
              if (settled >= urls.length) finish();
            });
        });
      });
    } else {
      const all = await Promise.all(
        urls.map((u) => fetchJsonWithTimeoutCookieless(u, primaryTimeoutMs))
      );
      for (let i = 0; i < all.length; i++) results[i] = all[i];
    }

    const [pInfo, pGeoJs, pDbIp, pIpApiIs] = results;

    const candidates = [];

    if (pInfo && (pInfo.country || pInfo.ip)) {
      const cc = normalizeCountryCode(pInfo.country);
      candidates.push({
        src: "ipinfo",
        weight: 2.0,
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

    if (pGeoJs && (pGeoJs.country_code || pGeoJs.ip)) {
      const cc = normalizeCountryCode(pGeoJs.country_code);
      candidates.push({
        src: "geojs",
        weight: 1.6,
        ip: String(pGeoJs.ip || ""),
        cc,
        country: pGeoJs.country,
        city: cleanCityString(pGeoJs.city, cc),
        region: cleanCityString(pGeoJs.region, cc),
        postal: "",
        hostname: "",
        isp: String(pGeoJs.organization_name || "").slice(0, 70),
      });
    }

    if (pDbIp && (pDbIp.countryCode || pDbIp.ipAddress)) {
      const cc = normalizeCountryCode(pDbIp.countryCode);
      candidates.push({
        src: "dbip",
        weight: 1.4,
        ip: String(pDbIp.ipAddress || ""),
        cc,
        country: pDbIp.countryName,
        city: cleanCityString(pDbIp.city, cc),
        region: cleanCityString(pDbIp.stateProv, cc),
        postal: "",
        hostname: "",
        isp: "",
      });
    }

    if (pIpApiIs && !pIpApiIs.is_bogon && (pIpApiIs.ip || pIpApiIs.country || pIpApiIs.location)) {
      const locObj =
        pIpApiIs.location && typeof pIpApiIs.location === "object" ? pIpApiIs.location : pIpApiIs;
      const compObj =
        pIpApiIs.company && typeof pIpApiIs.company === "object" ? pIpApiIs.company : null;
      const rawCountry = locObj.country_code || locObj.country || pIpApiIs.country || "";
      const cc = normalizeCountryCode(rawCountry);
      const rawIsp =
        (compObj && compObj.name) ||
        (typeof pIpApiIs.company === "string" ? pIpApiIs.company : "") ||
        String(pIpApiIs.asn || "").replace(/^AS\d+\s+/i, "");
      candidates.push({
        src: "ipapi_is",
        weight: 1.3,
        ip: String(pIpApiIs.ip || ""),
        cc,
        country: rawCountry,
        city: cleanCityString(locObj.city || pIpApiIs.city, cc),
        region: cleanCityString(locObj.state || pIpApiIs.region, cc),
        postal: String(locObj.zip || ""),
        hostname: String(pIpApiIs.hostname || ""),
        isp: String(rawIsp || "").slice(0, 70),
      });
    }

    // Pure IPv6-only or strict firewall fallback
    if (candidates.length === 0) {
      const [dGeo, pFree] = await Promise.all([
        fetchJsonWithTimeoutCookieless("https://get.geojs.io/v1/ip/geo.json", fallbackTimeoutMs),
        fetchJsonWithTimeoutCookieless("https://free.freeipapi.com/api/v1/json", fallbackTimeoutMs),
      ]);
      if (dGeo && (dGeo.country_code || dGeo.ip)) {
        const cc = normalizeCountryCode(dGeo.country_code);
        candidates.push({
          src: "geojs_v6",
          weight: 1.6,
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
      if (pFree && (pFree.countryCode || pFree.ipAddress)) {
        const cc = normalizeCountryCode(pFree.countryCode);
        candidates.push({
          src: "freeipapi",
          weight: 0.9,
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
    }

    if (candidates.length > 0) {
      const primary = candidates[0];
      // Prefer clean IPv4 address when available for stable network identity
      const ipv4Match = candidates.map((c) => c.ip).find((x) => x && !x.includes(":"));
      const ip = ipv4Match || candidates.map((c) => c.ip).find(Boolean) || "";
      const cc = candidates.map((c) => c.cc).find(Boolean) || "";
      const cn = localizeCountryBg(cc, primary.country);
      let isp = candidates.map((c) => c.isp).find(Boolean) || "";
      let chosenCity = primary.city || "";
      let chosenRegion = primary.region || "";

      if (/icloud private relay/i.test(isp)) {
        isp = "Apple iCloud Private Relay";
      }

      if (cc === "BG") {
        // 1. Reverse DNS PTR hostname or regional ISP signature across all providers
        let ptrCity = "";
        for (const c of candidates) {
          ptrCity = inferBgCityFromHostnameOrIsp(c.hostname, c.isp || isp);
          if (ptrCity) break;
        }

        if (ptrCity) {
          chosenCity = ptrCity;
          chosenRegion = ptrCity;
        } else {
          // 2. Weighted regional BG consensus with single-DB hallucination protection:
          // National telecoms (Vivacom / A1 / Yettel) often list Sofia HQ for CGNAT pools.
          // Accept a non-Sofia regional city when >=2 independent DBs agree OR Tier-1 IPinfo
          // confirms it, while rejecting lone minor-DB hallucinations when >=2 DBs say Sofia.
          const regionalStats = new Map(); // city -> { count, weight, region }
          let sofiaCount = 0;

          for (const c of candidates) {
            if (!c.city) continue;
            if (c.city === "София" || /^sofia(\b|-|\s|$)/i.test(c.city)) {
              sofiaCount++;
            } else {
              const prev = regionalStats.get(c.city) || {
                count: 0,
                weight: 0,
                region: c.region || c.city,
              };
              prev.count += 1;
              prev.weight += Number(c.weight || 1);
              if (!prev.region && c.region) prev.region = c.region;
              regionalStats.set(c.city, prev);
            }
          }

          if (regionalStats.size > 0) {
            const ranked = Array.from(regionalStats.entries()).sort((a, b) => {
              const aStrong = a[1].count >= 2 ? 1 : 0;
              const bStrong = b[1].count >= 2 ? 1 : 0;
              if (bStrong !== aStrong) return bStrong - aStrong;
              return b[1].weight - a[1].weight;
            });
            const [bestCity, bestMeta] = ranked[0];
            if (bestMeta.count >= 2 || bestMeta.weight >= 2.0 || sofiaCount < 2) {
              chosenCity = bestCity;
              chosenRegion = bestMeta.region || bestCity;
            } else {
              // Before defaulting to Sofia HQ, check if a non-Sofia BG postal code confirms a regional city
              let zipCity = "";
              for (const c of candidates) {
                const zc = inferBgCityFromPostal(c.postal);
                if (zc && zc !== "София") {
                  zipCity = zc;
                  break;
                }
              }
              chosenCity = zipCity || "София";
              chosenRegion = zipCity || "София";
            }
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
    return resolveTimezoneGeoFallback();
  }

  function describeVisitedPage(loc) {
    if (!loc) return "/";
    const path = loc.pathname || "/";
    const hash = loc.hash || "";
    if (path.startsWith("/musk-parfumi")) return "/musk-parfumi/ (Категория Муск)";
    if (path.startsWith("/kilimi-sejdade")) return "/kilimi-sejdade/ (Категория Килими)";
    if (path.startsWith("/produkt/")) {
      const slug = path.replace(/^\/produkt\//, "").replace(/\/.*$/, "");
      return slug ? `/produkt/${slug}/` : path.slice(0, 80);
    }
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

  function getLocalOwnerDeviceId() {
    try {
      if (!global.localStorage) return "";
      const val = String(global.localStorage.getItem(OWNER_DEVICE_ID_KEY) || "")
        .trim()
        .toUpperCase();
      return /^[A-Z0-9]{6,12}$/.test(val) ? val : "";
    } catch {
      return "";
    }
  }

  function getLocalOwnerCityOverride() {
    try {
      if (!global.localStorage) return null;
      const raw = global.localStorage.getItem(OWNER_CITY_OVERRIDE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && parsed.ci) {
        return {
          ci: String(parsed.ci).trim(),
          rg: String(parsed.rg || parsed.ci).trim(),
          cc: String(parsed.cc || "BG").trim().toUpperCase(),
          cn: String(parsed.cn || "България").trim(),
          manual: Boolean(parsed.manual),
        };
      }
    } catch {
      // ignore
    }
    return null;
  }

  function setLocalOwnerCityOverride(cityObj) {
    try {
      if (!global.localStorage) return;
      if (!cityObj || !cityObj.ci) {
        global.localStorage.removeItem(OWNER_CITY_OVERRIDE_KEY);
        return;
      }
      const cc = String(cityObj.cc || "BG").trim().toUpperCase();
      const ci = localizeCityName(String(cityObj.ci).trim(), cc);
      global.localStorage.setItem(
        OWNER_CITY_OVERRIDE_KEY,
        JSON.stringify({
          ci,
          rg: String(cityObj.rg || ci).trim(),
          cc,
          cn: String(cityObj.cn || localizeCountryBg(cc, "България")).trim(),
          manual: Boolean(cityObj.manual),
        })
      );
    } catch {
      // ignore
    }
  }

  function ensureOwnerLocalIdentity() {
    try {
      if (!global.localStorage) return;
      let ownerVid = getLocalOwnerDeviceId();
      if (!ownerVid) {
        ownerVid = randomHex(4).toUpperCase();
        global.localStorage.setItem(OWNER_DEVICE_ID_KEY, ownerVid);
      }
      if (!getLocalOwnerCityOverride()) {
        setLocalOwnerCityOverride({
          ...DEFAULT_OWNER_HOME_CITY,
          manual: false,
        });
      }
    } catch {
      // ignore
    }
  }

  async function computeCurrentDeviceProfile(options = {}) {
    const ua = (global.navigator && global.navigator.userAgent) || "";
    const { dev, os, br } = detectDeviceAndBrowser(ua);
    const scr =
      global.screen && global.screen.width
        ? `${global.screen.width}×${global.screen.height}`
        : "";
    const lng = String((global.navigator && global.navigator.language) || "").slice(0, 16);
    const geo =
      options && options.skipGeoNetwork
        ? resolveTimezoneGeoFallback()
        : await resolveVisitorGeoCookieless(options);
    const sigSeed = `nur_ckless_v1:${geo.ip || geo.cn}:${ua}:${scr}:${lng}`;
    const networkVid = (await sha256Hex(sigSeed)).slice(0, 8).toUpperCase();
    const ownerVid = getLocalOwnerDeviceId();
    const vid = ownerVid || networkVid;
    const ipSubnet = normalizeIpSubnetKey(geo.ip);

    let ownerCity = getLocalOwnerCityOverride();

    // If Admin browser already has granted GPS permission (no popup triggered), refine city silently
    if (
      unlockedPrivateKey &&
      !(options && options.skipGeoNetwork) &&
      (!ownerCity || !ownerCity.manual) &&
      global.navigator &&
      global.navigator.permissions &&
      typeof global.navigator.permissions.query === "function"
    ) {
      try {
        const perm = await global.navigator.permissions.query({ name: "geolocation" });
        if (perm && perm.state === "granted") {
          const gpsCity = await detectExactCityViaBrowserGps(2200);
          if (gpsCity && gpsCity.ci) {
            ownerCity = { ...gpsCity, manual: false };
            setLocalOwnerCityOverride(ownerCity);
          }
        }
      } catch {
        // ignore
      }
    }

    const finalCc = (ownerCity && ownerCity.cc) || geo.cc;
    const finalCn = (ownerCity && ownerCity.cn) || geo.cn;
    const finalCi = (ownerCity && ownerCity.ci) || geo.ci;
    const finalRg = (ownerCity && ownerCity.rg) || geo.rg;

    return {
      vid,
      networkVid,
      isOwnerDevice: Boolean(ownerVid),
      ip: geo.ip,
      ipSubnet,
      cc: finalCc,
      flag: countryCodeToFlag(finalCc),
      cn: finalCn,
      ci: finalCi,
      rg: finalRg,
      rawGeoCi: geo.ci,
      isp: geo.isp,
      dev,
      os,
      br,
      scr,
      lng,
      localBlocked: isLocalOwnerDeviceBlocked(),
    };
  }

  async function postVisitorEnvelopeReliable(bodyStr, isUnloading = false) {
    const endpoint = `https://ntfy.sh/${CLOUD_CONFIG.visitorsTopic}`;
    const sendOnce = async () => {
      const resp = await fetch(endpoint, {
        method: "POST",
        credentials: "omit",
        cache: "no-store",
        keepalive: true,
        body: bodyStr,
      });
      return Boolean(resp && resp.ok);
    };

    try {
      const ok = await sendOnce();
      if (ok) return true;
    } catch {
      // retry or sendBeacon below
    }

    if (isUnloading) {
      try {
        if (global.navigator && typeof global.navigator.sendBeacon === "function") {
          return Boolean(global.navigator.sendBeacon(endpoint, bodyStr));
        }
      } catch {
        // ignore
      }
      return false;
    }

    // One short retry for transient mobile network or ntfy hiccups
    await new Promise((r) => setTimeout(r, 1200));
    try {
      return await sendOnce();
    } catch {
      return false;
    }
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

    const nowMs = Date.now();
    const tParts = sofiaDateParts(nowMs);
    const { src, ref } = getOrCaptureTrafficAttribution();
    const pg = describeVisitedPage(loc);

    let dispatchPromise = null;
    let cleanupListeners = () => {};

    const dispatchOnce = (profPromiseOrObj, isUnloading = false) => {
      if (dispatchPromise) return dispatchPromise;
      cleanupListeners();
      dispatchPromise = (async () => {
        try {
          const prof = await profPromiseOrObj;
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

          const ok = await postVisitorEnvelopeReliable(JSON.stringify(visitorEnvelope), isUnloading);
          return ok ? { ok: true, id: visitorEnvelope.id } : null;
        } catch {
          return null;
        }
      })();
      return dispatchPromise;
    };

    // If a mobile/TikTok visitor bounces before GeoIP finishes, flush immediately with timezone fallback
    const onEarlyLeave = () => {
      if (dispatchPromise) return;
      dispatchOnce(computeCurrentDeviceProfile({ skipGeoNetwork: true }), true);
    };
    const onVisChange = () => {
      if (global.document && global.document.visibilityState === "hidden") {
        onEarlyLeave();
      }
    };
    if (typeof global.addEventListener === "function") {
      global.addEventListener("pagehide", onEarlyLeave, { once: true });
      if (global.document && typeof global.document.addEventListener === "function") {
        global.document.addEventListener("visibilitychange", onVisChange);
      }
      cleanupListeners = () => {
        try {
          global.removeEventListener("pagehide", onEarlyLeave);
          if (global.document && typeof global.document.removeEventListener === "function") {
            global.document.removeEventListener("visibilitychange", onVisChange);
          }
        } catch {
          // ignore
        }
      };
    }

    try {
      const prof = await computeCurrentDeviceProfile({ fastDeadlineMs: 1100 });
      return await dispatchOnce(prof, false);
    } catch {
      return await dispatchOnce(computeCurrentDeviceProfile({ skipGeoNetwork: true }), false);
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

  async function adminSetDeviceBlocked({ vid, altVids = [], ip, label, blocked, isThisDevice }) {
    if (isThisDevice) {
      setLocalOwnerDeviceBlocked(Boolean(blocked));
    }
    const extraVids = Array.isArray(altVids)
      ? altVids.map((x) => String(x || "").trim().toUpperCase()).filter(Boolean)
      : [];
    return adminPublishVisitorRule({
      op: blocked ? "block_device" : "unblock_device",
      vid: String(vid || "").trim().toUpperCase(),
      altVids: extraVids,
      ip: String(ip || "").trim(),
      label: String(label || "").trim().slice(0, 80),
    });
  }

  async function adminSetVisitorCityOverride({
    ip,
    ips = [],
    ipSubnet,
    subs = [],
    vid,
    altVids = [],
    matchSubnet = false,
    isThisDevice = false,
    manual = true,
    city,
    countryCode = "BG",
    countryName = "България",
  }) {
    const cc = String(countryCode || "BG").toUpperCase();
    const cn = String(countryName || "България").trim();
    const cleanCity = localizeCityName(String(city || "").trim(), cc);
    if (!cleanCity) throw new Error("Моля, въведете име на град (напр. Варна).");

    if (isThisDevice) {
      setLocalOwnerCityOverride({
        ci: cleanCity,
        rg: cleanCity,
        cc,
        cn,
        manual: Boolean(manual),
      });
    }

    const cleanIp = String(ip || "").trim();
    const subKey = matchSubnet ? String(ipSubnet || normalizeIpSubnetKey(cleanIp) || "").trim() : "";
    const extraIps = Array.isArray(ips)
      ? ips.map((x) => String(x || "").trim()).filter(Boolean)
      : [];
    const extraSubs = Array.isArray(subs)
      ? subs.map((x) => String(x || "").trim()).filter(Boolean)
      : [];
    const extraVids = Array.isArray(altVids)
      ? altVids.map((x) => String(x || "").trim().toUpperCase()).filter(Boolean)
      : [];

    return adminPublishVisitorRule({
      op: "set_city",
      ip: cleanIp,
      ips: extraIps,
      sub: subKey,
      subs: extraSubs,
      vid: String(vid || "").trim().toUpperCase(),
      altVids: extraVids,
      ci: cleanCity,
      rg: cleanCity,
      cc,
      cn,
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
    const cityBySubnet = new Map();
    const cityByVid = new Map();
    const deletedVisitIds = new Set();

    for (const env of sortedEnvelopes) {
      const rEntry = decryptedVisitorRuleCache.get(env.id);
      if (!rEntry || !rEntry.rule) continue;
      const r = rEntry.rule;
      if (r.op === "block_device" && r.vid) {
        const entry = {
          vid: r.vid,
          ip: r.ip || "",
          label: r.label || "Моето устройство",
          ts: rEntry.ts,
        };
        blockedDevicesMap.set(r.vid, entry);
        if (Array.isArray(r.altVids)) {
          for (const av of r.altVids) {
            if (av) blockedDevicesMap.set(String(av).toUpperCase(), entry);
          }
        }
      } else if (r.op === "unblock_device" && r.vid) {
        const idsToUnblock = new Set([String(r.vid).toUpperCase()]);
        if (Array.isArray(r.altVids)) {
          for (const av of r.altVids) {
            if (av) idsToUnblock.add(String(av).toUpperCase());
          }
        }
        // Delete direct keys AND any alias keys pointing to an entry whose primary vid is being unblocked
        for (const [k, entry] of Array.from(blockedDevicesMap.entries())) {
          const keyUpper = String(k).toUpperCase();
          const entryVidUpper = entry && entry.vid ? String(entry.vid).toUpperCase() : "";
          if (idsToUnblock.has(keyUpper) || (entryVidUpper && idsToUnblock.has(entryVidUpper))) {
            blockedDevicesMap.delete(k);
          }
        }
      } else if (r.op === "set_city" && r.ci) {
        const override = {
          ci: r.ci,
          rg: r.rg || r.ci,
          cc: r.cc || "BG",
          cn: r.cn || "България",
          flag: countryCodeToFlag(r.cc || "BG"),
        };
        if (r.ip) cityByIp.set(r.ip, override);
        if (Array.isArray(r.ips)) {
          for (const extraIp of r.ips) {
            if (extraIp) cityByIp.set(String(extraIp).trim(), override);
          }
        }
        if (r.sub) cityBySubnet.set(r.sub, override);
        if (Array.isArray(r.subs)) {
          for (const extraSub of r.subs) {
            if (extraSub) cityBySubnet.set(String(extraSub).trim(), override);
          }
        }
        if (r.vid) cityByVid.set(r.vid, override);
        if (Array.isArray(r.altVids)) {
          for (const av of r.altVids) {
            if (av) cityByVid.set(String(av).toUpperCase(), override);
          }
        }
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

      const decSub = dec.ip ? normalizeIpSubnetKey(dec.ip) : "";
      const ov =
        (dec.ip && cityByIp.get(dec.ip)) ||
        cityByVid.get(dec.vid) ||
        (decSub && cityBySubnet.get(decSub)) ||
        null;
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

    const uniqueBlockedDevices = Array.from(
      new Map(
        Array.from(blockedDevicesMap.values()).map((entry) => [
          String(entry.vid || "").toUpperCase(),
          entry,
        ])
      ).values()
    );

    return {
      ok: true,
      visits: visitsNewestFirst,
      hiddenVisits: hiddenVisitsNewestFirst,
      blockedDevices: uniqueBlockedDevices,
      cityOverrides: Object.fromEntries(cityByIp.entries()),
      cityOverridesBySubnet: Object.fromEntries(cityBySubnet.entries()),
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
    normalizeIpSubnetKey,
    detectExactCityViaBrowserGps,
    getPublicCatalog,
    createCustomerOrder,
    checkOrderStatuses,
    trackStorefrontVisit,
    getOrCaptureTrafficAttribution,
    isTikTokOrder,
    computeCurrentDeviceProfile,
    isLocalOwnerDeviceBlocked,
    setLocalOwnerDeviceBlocked,
    getLocalOwnerCityOverride,
    setLocalOwnerCityOverride,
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
    replayDecodedOrderEvents,
    mutateEventsIndex,
  };
})(window);

