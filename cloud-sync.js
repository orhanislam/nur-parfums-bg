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
    relayBaseUrl: "https://api.restful-api.dev/objects",
    eventsIndexId: "ff808181a2289a8e01a270735e852804",
    catalogIndexId: "ff808181a2289a8e01a270735fda2805",
    sseTopic: "nur_butik_live_8e04cba273a824f9f06461f7db66",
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
  };

  const ADMIN_SESSION_STORAGE = "nur_butik_e2ee_admin_session_v3";
  const CATALOG_CACHE_KEY = "nur_butik_pub_cat_cache_v3";

  const subtle = global.crypto && global.crypto.subtle;

  let cachedPublicKey = null;
  let unlockedPrivateKey = null;
  let unlockedPkcs8B64 = null;
  let unlockedKeyVersionMs = 0;
  let isUsingDefaultPassword = true;
  const memoryEnvelopes = new Map();
  const blobObjectCache = new Map();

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

  async function getPublicCatalog(forceFresh = false) {
    if (!forceFresh) {
      try {
        const raw = sessionStorage.getItem(CATALOG_CACHE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Date.now() - Number(parsed.ts || 0) < 45000) {
            return parsed.catalog;
          }
        }
      } catch {
        // ignore
      }
    }

    let bestCatalog = { customProducts: [], productOverrides: {}, updatedAt: 0 };

    const vault = await fetchVaultArchive();
    if (vault && vault.publicCatalog) {
      bestCatalog = {
        customProducts: Array.isArray(vault.publicCatalog.customProducts)
          ? vault.publicCatalog.customProducts
          : [],
        productOverrides: vault.publicCatalog.productOverrides || {},
        updatedAt: Number(vault.publicCatalog.updatedAt || 0),
      };
    }

    try {
      const catPtr = await getRelayObj(CLOUD_CONFIG.catalogIndexId, true);
      if (catPtr && catPtr.h && Number(catPtr.t || 0) >= bestCatalog.updatedAt) {
        const decoded = await readChunkedJsonMany([catPtr.h]);
        if (decoded[0]) {
          bestCatalog = {
            customProducts: Array.isArray(decoded[0].customProducts)
              ? decoded[0].customProducts
              : [],
            productOverrides: decoded[0].productOverrides || {},
            updatedAt: Number(catPtr.t || 0),
          };
        }
      }
    } catch {
      // use GitHub CDN vault fallback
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
      source,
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
    localStorage.removeItem(ADMIN_SESSION_STORAGE);
    sessionStorage.removeItem(ADMIN_SESSION_STORAGE);
  }

  function isAdminUnlocked() {
    return Boolean(unlockedPrivateKey);
  }

  /* ==========================================================================
     Admin State Replay & Mutations
     ========================================================================== */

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
    };

    for (const o of orders) {
      const st = o.status || "new";
      const amt = Number(o.subtotalEur || 0);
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
      }
    }

    stats.activeRevenueEur = Number(stats.activeRevenueEur.toFixed(2));
    stats.activeRevenueBgn = Number((stats.activeRevenueEur * BGN_PER_EUR).toFixed(2));
    return stats;
  }

  async function adminLoadBootstrap() {
    if (!unlockedPrivateKey) {
      const restored = await tryRestoreSavedAdminSession();
      if (!restored) throw new Error("Необходим е вход в Админ панела.");
    }

    const [vault, catalog] = await Promise.all([
      fetchVaultArchive(),
      getPublicCatalog(true),
    ]);

    let relayWrappedKey = null;
    let relayEnvelopes = [];
    let relayError = null;
    try {
      const collected = await collectAllRelayIds();
      relayWrappedKey = collected.relayWrappedKey;
      relayEnvelopes = await readChunkedJsonMany(collected.eventHeadIds);
    } catch (err) {
      relayError = err.message;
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
    return { ok: true };
  }

  async function adminDeleteOrder(orderId) {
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
    return { ok: true };
  }

  async function savePublicCatalogUpdate(updaterFn) {
    const current = await getPublicCatalog(true);
    const next = updaterFn({
      customProducts: [...(current.customProducts || [])],
      productOverrides: { ...(current.productOverrides || {}) },
    });
    next.updatedAt = Date.now();

    const headId = await storeChunkedJson(next, "nb_cat");
    await putRelayObj(CLOUD_CONFIG.catalogIndexId, "nur_cat_idx_v2", {
      h: headId,
      t: next.updatedAt,
    });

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
      inStock: payload.inStock !== false,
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
      return cat;
    });
    return { ok: true, product: newItem, customProducts: updated.customProducts };
  }

  async function adminOverrideProduct(productId, patch) {
    if (!unlockedPrivateKey) throw new Error("Сесията е изтекла.");
    const updated = await savePublicCatalogUpdate((cat) => {
      const cur = cat.productOverrides[productId] || {};
      Object.keys(patch).forEach((k) => {
        if (patch[k] !== undefined) cur[k] = patch[k];
      });
      cat.productOverrides[productId] = cur;
      cat.customProducts = cat.customProducts.map((cp) =>
        cp.id === productId ? { ...cp, ...patch } : cp
      );
      return cat;
    });
    return {
      ok: true,
      customProducts: updated.customProducts,
      productOverrides: updated.productOverrides,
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

  global.NurCloud = {
    config: CLOUD_CONFIG,
    getPublicCatalog,
    createCustomerOrder,
    checkOrderStatuses,
    tryRestoreSavedAdminSession,
    adminLogin,
    adminLogout,
    isAdminUnlocked,
    adminLoadBootstrap,
    adminUpdateOrder,
    adminDeleteOrder,
    adminSaveProduct,
    adminOverrideProduct,
    adminDeleteProduct,
    adminChangePassword,
    adminSubscribeLive,
  };
})(window);
