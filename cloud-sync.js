/* ==========================================================================
   НУР БУТИК — End-to-End Encrypted (E2EE) Serverless Order & Admin Cloud Sync
   --------------------------------------------------------------------------
   • Customer orders are encrypted in the browser with RSA-2048-OAEP + AES-256-GCM
     using the Boutique's Public Key before transmission (zero plaintext PII).
   • Only the Admin Password can unwrap (PBKDF2-SHA256 210k + AES-256-GCM)
     the RSA-2048 Private Key to decrypt customer orders in admin.html.
   • Dual-Layer Persistence:
       1. Instant Cloud Relay + Live SSE push (< 150ms across all devices)
       2. Permanent GitHub CDN Vault (orders-vault/encrypted_vault.json)
   ========================================================================== */

(function (global) {
  "use strict";

  const BGN_PER_EUR = 1.95583;

  const CLOUD_CONFIG = {
    vaultCdnUrl:
      "https://raw.githubusercontent.com/orhanislam/nur-parfums-bg/orders-vault/encrypted_vault.json",
    relayBaseUrl: "https://api.restful-api.dev/objects",
    eventsRelayId: "ff808181a2289a8e01a2706c95ae2782",
    catalogRelayId: "ff808181a2289a8e01a2706c97022783",
    sseTopic: "nur_butik_live_8e04cba273a824f9f06461f7db66",
    pushAlertTopic: "nur_butik_orders_ring_73a824f9f064",
    publicKeySpkiB64:
      "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAqGXMkH168aTT5sU2o9u/EtU5JOTdEbBqyNTvdI9LI1fYOu7x4chUsg0XOGx9Z67b8KO+ak0k3fAUufOhGP8O1oTNSrgXnya9I/C4GMOnG8xP3V1FmQR+Qt1xEwEmPeVvQhwr4WI+Oh7jzlPfgXfAp2P4D3U6d90vWt7mh2GRvTjmHuK2UOwfz05982dBHX1EahmDLxRVkTD+6eEA1lajrQqc7EGii/N+x+bdUFJ+oAfnULCVeVj/Qt9Q0v6Mom6/NBpJwOE3b3x46Tikgk3/O2e303j/kwTOEWPsNUIFrjEJKf0ZLrgvVqN+K6P/usYT0aw2XfIqPcuTbe8BIcZNgwIDAQAB",
    fallbackWrappedPrivateKey: {
      saltB64: "2pcWru7QnO45pGgiszEyyA==",
      ivB64: "/0bapVKut7IOH8J8",
      iterations: 210000,
      ctB64:
        "UhcBJR4hLiUsnAbFm0IJP0PAZ7e4CdoDtcpJW9ZWvf7quAisn4/qctx69ioJcGgpbcQniX2Fdb3Xl/KZ/iIC+1jUZvRU13Nkf/NCAVaI/Be9xAYRCC7tMaL9HaPKaKjkzUoy5G9hBHc/DozXI+eXucHUlyyJeBYxxEbgcW+Ctd0TTra6Q9JmSSVpd+NrASJ8YmxVpgx9uY9ePVmR3RlUSOnbHIuWNM0FVXJ6/QHEbMAcGMOwdq/796iUhYBpu7KwwSAL502OpDb7u8uFulskyM4PiUjW22pTgw5F4tVo/9qAbBgfBZmkHk3xB8H9gANIZBSu3Z3fQeS/FjlCw7hyTyi4znIGjrwoJX3RQBaM4WrHmlqC3ERXERl8yeVNHU0Wjpma2CcCteCiV0HzO+W6WEvjCsuIEN/l/2BfI/yvEE4S2CgonfYIyRV3z6RP51c+A1YhQp0Oa0ZTaqzL9O1e3KG94srrwX5+162XJfA99Bda5lV8ve5SloS3Ls6opiK1DKb2XyjJ+4UtEH//SsQQUOJ/uLvJpz2CGJWUCPlQxHThPU+MoKbu/zR5aCEhn9Q1yoq8UW2956rW6hcqrT4pE0q1Q6CGQPXd9muceyo2e29mZpcO6l+bZWkZjue7dPErZhD50EjOuOy3kWO8CVxzgCxOXu+NG5wS1RcUnLbIKpsNowzjFZRWh/Kh2tsVR+dIIqDnekARO6houAsB+k1BZQkqI3hcfoedyYgOav30eLvGMHub5yF151UENygxk3AivKvbV8WtT+21yYfmijmzM/+NqsvTu1X28ZKYAogbk/8Y84O2aNxmuDE2cfgn33syF1jYpNTLgwsbb8tuzLN9fYyinO1xbT9laQMnDcAf7QcMWtLB4YL05shAkVuNI00Hk7MuOII0nGIjDUJfo91PF8qo/lHZFhTYoQQCVTPYWBIqGBahY4fyO7NJ/EbI2JbYZvq3iGQRgm+rEJPdeljoqxlqqhu+4dbkvw3FaAoLPuQsSDoYRoVe+O5V1X41yKdkbsVnC3z4cgVlPlTh9alRtQmMXvTV+7VDrmpCfg2Y49B6HH/o08lUYBiqjeaRgUjXsYSg7HeMPKgMpGXBNp0jNB1jMkqwXU33trBMK/mDs/fJIZTepyTS43qwPGQcKf31ZMNrRHmG/tX3/55gg39CO4OjbgB3+IrzoDJ9Xo9Govfg1JyOdorKLURNsnf76hPSf+uR6ephkIsrFcpH1CA+ntGTx73R6T20x/ez+ArRAYQD1ODm1rL6LLFgSbOAfz1U8RakSWxghkMY5m6zT5gXtoMXHhkJgONP7NIlAdEAPgpn6DKknLlUDLmEB3TVilnTO7sJRxoY26a/0xzeWHG/9CZeW4XuN/pu4X67QdAtjEtHsQTPdZen9+nSmmemw4q8b04UHHHz0IKhnIPdrj38a3U0jhZNfxhs5pJtJ6YZaf0FUaxL2cOS1KrXq1mn3xCheCAru5eLXRGArGc9WMmmJ+fxwqP1QjrmnwzY/znNMV4VWZHFcTZ/RCv08SnUL9jSlsUxMSntT/HQM/CVf/3wyp8dko2MI+Rwhx9oiXnmateZv7LeGUpNk5YG2phydamwhtiM5gtLHJlDX5dFH0BnpU9+j3lZYKgsZl5Vt+9QL5fV4A==",
      isDefaultPassword: true,
      updatedAtMs: 1797182494614,
    },
  };

  const ADMIN_SESSION_STORAGE = "nur_butik_e2ee_admin_session_v2";
  const CATALOG_CACHE_KEY = "nur_butik_pub_cat_cache_v2";

  const subtle = global.crypto && global.crypto.subtle;

  let cachedPublicKey = null;
  let unlockedPrivateKey = null;
  let unlockedPkcs8B64 = null;
  let unlockedKeyVersionMs = 0;
  let isUsingDefaultPassword = true;
  const memoryEnvelopes = new Map();

  /* ==========================================================================
     Binary & Web Crypto Utilities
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
    return sha256Hex(`nur_status_v2:${normNum}:${last4}`);
  }

  async function getPublicKey() {
    if (cachedPublicKey) return cachedPublicKey;
    const spki = b64ToBytes(CLOUD_CONFIG.publicKeySpkiB64);
    cachedPublicKey = await subtle.importKey(
      "spki",
      spki,
      { name: "RSA-OAEP", hash: "SHA-256" },
      false,
      ["encrypt"]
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

  async function encryptEventEnvelope(eventPayload) {
    const pubKey = await getPublicKey();
    const aesKey = await subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
    const rawAes = await subtle.exportKey("raw", aesKey);
    const iv = global.crypto.getRandomValues(new Uint8Array(12));
    const plainBytes = new TextEncoder().encode(JSON.stringify(eventPayload));

    const ctBuf = await subtle.encrypt({ name: "AES-GCM", iv }, aesKey, plainBytes);
    const ekBuf = await subtle.encrypt({ name: "RSA-OAEP" }, pubKey, rawAes);

    return {
      id: `ev_${Date.now()}_${randomHex(4)}`,
      ts: Date.now(),
      kind: "e2ee",
      ek: bytesToB64(ekBuf),
      iv: bytesToB64(iv),
      ct: bytesToB64(ctBuf),
    };
  }

  async function decryptEventEnvelope(privKey, env) {
    if (!env || env.kind !== "e2ee" || !env.ek || !env.iv || !env.ct) return null;
    const rawAes = await subtle.decrypt({ name: "RSA-OAEP" }, privKey, b64ToBytes(env.ek));
    const aesKey = await subtle.importKey("raw", rawAes, { name: "AES-GCM" }, false, ["decrypt"]);
    const plainBuf = await subtle.decrypt(
      { name: "AES-GCM", iv: b64ToBytes(env.iv) },
      aesKey,
      b64ToBytes(env.ct)
    );
    return JSON.parse(new TextDecoder().decode(plainBuf));
  }

  /* ==========================================================================
     Cloud Storage Layers (GitHub CDN Vault + Instant Relay + Live SSE)
     ========================================================================== */

  async function fetchVaultArchive() {
    try {
      const resp = await fetch(`${CLOUD_CONFIG.vaultCdnUrl}?t=${Math.floor(Date.now() / 30000)}`, {
        cache: "no-store",
      });
      if (!resp.ok) return null;
      return await resp.json();
    } catch {
      return null;
    }
  }

  async function fetchRelayObject(objectId) {
    const resp = await fetch(`${CLOUD_CONFIG.relayBaseUrl}/${objectId}`, {
      method: "GET",
      cache: "no-store",
    });
    if (!resp.ok) {
      throw new Error(`Relay HTTP ${resp.status}`);
    }
    return await resp.json();
  }

  async function putRelayObject(objectId, name, dataObj) {
    const resp = await fetch(`${CLOUD_CONFIG.relayBaseUrl}/${objectId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, data: dataObj }),
    });
    if (!resp.ok) {
      throw new Error(`Relay PUT HTTP ${resp.status}`);
    }
    return await resp.json();
  }

  async function mutateEventsRelay(mutatorFn) {
    let lastErr = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        let currentData = {
          wrappedPrivateKey: null,
          events: [],
          statusHashes: {},
        };
        try {
          const obj = await fetchRelayObject(CLOUD_CONFIG.eventsRelayId);
          if (obj && obj.data && typeof obj.data === "object") {
            currentData = {
              wrappedPrivateKey: obj.data.wrappedPrivateKey || null,
              events: Array.isArray(obj.data.events) ? obj.data.events : [],
              statusHashes:
                obj.data.statusHashes && typeof obj.data.statusHashes === "object"
                  ? obj.data.statusHashes
                  : {},
            };
          }
        } catch {
          // Initialize clean data if first read fails
        }

        const nextData = await mutatorFn(currentData);
        await putRelayObject(
          CLOUD_CONFIG.eventsRelayId,
          "nur_butik_e2ee_events_v1",
          nextData
        );
        return nextData;
      } catch (err) {
        lastErr = err;
        await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
      }
    }
    throw lastErr || new Error("Временна грешка при запис в облака.");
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
      // Non-critical live push
    }
  }

  function sendMobileRingPush(orderNumber, subtotalEur, itemCount) {
    try {
      fetch("https://ntfy.sh/", {
        method: "POST",
        body: JSON.stringify({
          topic: CLOUD_CONFIG.pushAlertTopic,
          title: `Нова поръчка ${orderNumber} — НУР БУТИК`,
          priority: 4,
          tags: ["shopping_bags"],
          message: `Постъпи нова поръчка (${itemCount} бр.) за ${Number(subtotalEur).toFixed(
            2
          )} € (+ доставка). Отворете Админ панела за адрес и телефон.`,
        }),
      }).catch(() => {});
    } catch {
      // Optional push notification
    }
  }

  async function resolveActiveWrappedKey(vaultOpt, relayOpt) {
    const candidates = [CLOUD_CONFIG.fallbackWrappedPrivateKey];
    const vault = vaultOpt !== undefined ? vaultOpt : await fetchVaultArchive();
    if (vault && vault.wrappedPrivateKey && vault.wrappedPrivateKey.ctB64) {
      candidates.push(vault.wrappedPrivateKey);
    }
    try {
      const relay =
        relayOpt !== undefined
          ? relayOpt
          : (await fetchRelayObject(CLOUD_CONFIG.eventsRelayId)).data;
      if (relay && relay.wrappedPrivateKey && relay.wrappedPrivateKey.ctB64) {
        candidates.push(relay.wrappedPrivateKey);
      }
    } catch {
      // Relay optional if vault reachable
    }
    candidates.sort((a, b) => Number(b.updatedAtMs || 0) - Number(a.updatedAtMs || 0));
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
        // ignore cache error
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
      const catRelay = await fetchRelayObject(CLOUD_CONFIG.catalogRelayId);
      if (
        catRelay &&
        catRelay.data &&
        Number(catRelay.data.updatedAt || 0) >= bestCatalog.updatedAt
      ) {
        bestCatalog = {
          customProducts: Array.isArray(catRelay.data.customProducts)
            ? catRelay.data.customProducts
            : [],
          productOverrides: catRelay.data.productOverrides || {},
          updatedAt: Number(catRelay.data.updatedAt || 0),
        };
      }
    } catch {
      // Fallback to GitHub CDN vault catalog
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
      if (img.startsWith("data:") && img.length > 25000) {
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

    const statusHash = await getOrderLookupHash(orderNumber, orderObj.customer.phone);

    await mutateEventsRelay((cur) => {
      const exists = cur.events.some((e) => e.id === envelope.id);
      if (!exists) cur.events.push(envelope);
      if (statusHash) {
        cur.statusHashes[statusHash] = {
          orderNumber,
          createdAt,
          status: "new",
          courier: orderObj.courier,
          trackingNumber: "",
          subtotalEur,
          items: items.map((i) => ({ name: i.name, qty: i.qty, priceEur: i.priceEur })),
        };
      }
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
      const relay = await fetchRelayObject(CLOUD_CONFIG.eventsRelayId);
      if (relay && relay.data && relay.data.statusHashes) {
        Object.assign(mergedHashes, relay.data.statusHashes);
      }
    } catch {
      // use vault fallback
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
        activeWrap.updatedAtMs &&
        Number(saved.keyVersionMs) < Number(activeWrap.updatedAtMs)
      ) {
        // Password was changed after this session was created -> invalidate!
        adminLogout();
        return false;
      }

      const pkcs8Bytes = b64ToBytes(saved.pkcs8B64);
      unlockedPrivateKey = await subtle.importKey(
        "pkcs8",
        pkcs8Bytes,
        { name: "RSA-OAEP", hash: "SHA-256" },
        false,
        ["decrypt"]
      );
      unlockedPkcs8B64 = saved.pkcs8B64;
      unlockedKeyVersionMs = Number(activeWrap.updatedAtMs || saved.keyVersionMs || 0);
      isUsingDefaultPassword = Boolean(activeWrap.isDefaultPassword);
      return true;
    } catch {
      adminLogout();
      return false;
    }
  }

  async function adminLogin(password, rememberMe = true) {
    const activeWrap = await resolveActiveWrappedKey();
    let unwrappedBuf;
    try {
      const wrapKey = await deriveWrappingKey(
        password,
        b64ToBytes(activeWrap.saltB64),
        activeWrap.iterations
      );
      unwrappedBuf = await subtle.decrypt(
        { name: "AES-GCM", iv: b64ToBytes(activeWrap.ivB64) },
        wrapKey,
        b64ToBytes(activeWrap.ctB64)
      );
    } catch {
      throw new Error("Грешна админ парола.");
    }

    unlockedPrivateKey = await subtle.importKey(
      "pkcs8",
      unwrappedBuf,
      { name: "RSA-OAEP", hash: "SHA-256" },
      false,
      ["decrypt"]
    );
    unlockedPkcs8B64 = bytesToB64(unwrappedBuf);
    unlockedKeyVersionMs = Number(activeWrap.updatedAtMs || Date.now());
    isUsingDefaultPassword = Boolean(activeWrap.isDefaultPassword);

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

    let relayData = null;
    let relayError = null;
    try {
      const relayObj = await fetchRelayObject(CLOUD_CONFIG.eventsRelayId);
      relayData = relayObj ? relayObj.data : null;
    } catch (err) {
      relayError = err.message;
    }

    const activeWrap = await resolveActiveWrappedKey(vault, relayData);
    if (
      unlockedKeyVersionMs &&
      activeWrap.updatedAtMs &&
      Number(unlockedKeyVersionMs) < Number(activeWrap.updatedAtMs)
    ) {
      adminLogout();
      throw new Error("Паролата беше променена. Моля, влезте с новата парола.");
    }
    isUsingDefaultPassword = Boolean(activeWrap.isDefaultPassword);

    // Deduplicate all encrypted envelopes across GitHub Archive + Cloud Relay + Live SSE Memory
    const envById = new Map();
    for (const e of (vault && vault.archivedEvents) || []) {
      if (e && e.id) envById.set(e.id, e);
    }
    for (const e of (relayData && relayData.events) || []) {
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
        // Ignore corrupted or foreign envelopes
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

    let statusHash = null;
    if (existingOrder && existingOrder.orderNumber) {
      const ph = patch.customerPhone || existingOrder.customer?.phone || "";
      statusHash = await getOrderLookupHash(existingOrder.orderNumber, ph);
    }

    await mutateEventsRelay((cur) => {
      cur.events.push(envelope);
      if (statusHash && existingOrder) {
        const prev = cur.statusHashes[statusHash] || {};
        cur.statusHashes[statusHash] = {
          orderNumber: existingOrder.orderNumber,
          createdAt: existingOrder.createdAt,
          status: patch.status ?? prev.status ?? existingOrder.status ?? "new",
          courier: patch.courier ?? prev.courier ?? existingOrder.courier ?? "econt",
          trackingNumber:
            patch.trackingNumber ?? prev.trackingNumber ?? existingOrder.trackingNumber ?? "",
          subtotalEur: existingOrder.subtotalEur,
          items: (existingOrder.items || []).map((i) => ({
            name: i.name,
            qty: i.qty,
            priceEur: i.priceEur,
          })),
        };
      }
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

    await mutateEventsRelay((cur) => {
      cur.events.push(envelope);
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

    await putRelayObject(
      CLOUD_CONFIG.catalogRelayId,
      "nur_butik_public_catalog_v1",
      next
    );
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

    // Verify currentPassword against active wrapped key
    const activeWrap = await resolveActiveWrappedKey();
    try {
      const curKey = await deriveWrappingKey(
        currentPassword,
        b64ToBytes(activeWrap.saltB64),
        activeWrap.iterations
      );
      await subtle.decrypt(
        { name: "AES-GCM", iv: b64ToBytes(activeWrap.ivB64) },
        curKey,
        b64ToBytes(activeWrap.ctB64)
      );
    } catch {
      throw new Error("Текущата парола е грешна.");
    }

    // Re-wrap RSA Private Key with fresh random salt + IV + newPassword
    const newSalt = global.crypto.getRandomValues(new Uint8Array(16));
    const newIv = global.crypto.getRandomValues(new Uint8Array(12));
    const iterations = 210000;
    const newWrapKey = await deriveWrappingKey(newPassword.trim(), newSalt, iterations);
    const newCtBuf = await subtle.encrypt(
      { name: "AES-GCM", iv: newIv },
      newWrapKey,
      b64ToBytes(unlockedPkcs8B64)
    );

    const updatedAtMs = Date.now();
    const newWrappedPrivateKey = {
      saltB64: bytesToB64(newSalt),
      ivB64: bytesToB64(newIv),
      iterations,
      ctB64: bytesToB64(newCtBuf),
      isDefaultPassword: false,
      updatedAtMs,
    };

    await mutateEventsRelay((cur) => {
      cur.wrappedPrivateKey = newWrappedPrivateKey;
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
          if (env && env.id && env.kind === "e2ee" && !memoryEnvelopes.has(env.id)) {
            memoryEnvelopes.set(env.id, env);
            if (typeof onOrderEnvelopeReceived === "function") {
              onOrderEnvelopeReceived(env);
            }
          }
        } catch {
          // ignore non-envelope pings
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
