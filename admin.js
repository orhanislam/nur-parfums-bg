/* ==========================================================================
   НУР ПАЗАР — Admin Panel Logic (E2EE Cloud Orders, Econt/Speedy, Stock, Auth)
   ========================================================================== */

(function () {
  "use strict";

  const BGN_PER_EUR = 1.95583;

  const DEFAULT_PRODUCTS = [
    {
      id: "al-rehab-choco-musk",
      type: "perfume",
      name: "Al-Rehab Choco Musk (Шоко Муск)",
      subtitle: "6 ml рол-он шишенце • 0% Алкохол",
      badge: "0% Алкохол • 6 ml Рол-он",
      oldPriceEur: 10,
      priceEur: 9,
      image: "images/choco-musk.jpg?v=3",
      shortNotes: "Млечен шоколад, бурбонска ванилия, канела и мек бял мускус",
    },
    {
      id: "al-rehab-musk-al-madinah",
      type: "perfume",
      name: "Al-Rehab Musk Al Madinah (Муск Ал Медина)",
      subtitle: "6 ml рол-он шишенце • 0% Алкохол",
      badge: "0% Алкохол • 6 ml Рол-он",
      oldPriceEur: 10,
      priceEur: 9,
      image: "images/musk-al-madinah.jpg?v=3",
      shortNotes: "Чист медински мускус, благородно сандалово дърво и лека свежест",
    },
    {
      id: "al-rehab-white-musk",
      type: "perfume",
      name: "Al-Rehab White Musk (Бял Муск)",
      subtitle: "6 ml рол-он шишенце • 0% Алкохол",
      badge: "0% Алкохол • 6 ml Рол-он",
      oldPriceEur: 10,
      priceEur: 9,
      image: "images/white-musk.jpg?v=3",
      shortNotes: "Кристално чист бял мускус, памучна свежест, мека пудра и деликатни бели цветя",
    },
    {
      id: "al-rehab-zahrat-hawaii",
      type: "perfume",
      name: "Al-Rehab Zahrat Hawaii (Захрат Хавай)",
      subtitle: "6 ml рол-он шишенце • 0% Алкохол",
      badge: "0% Алкохол • 6 ml Рол-он",
      oldPriceEur: 10,
      priceEur: 9,
      image: "images/zahrat-hawaii.jpg?v=3",
      shortNotes: "Тропически кокос, сочен ананас, екзотични цветя и карамел",
    },
    {
      id: "al-rehab-diala",
      type: "perfume",
      name: "Al-Rehab Diala (Диала)",
      subtitle: "6 ml рол-он шишенце • 0% Алкохол",
      badge: "0% Алкохол • 6 ml Рол-он",
      oldPriceEur: 10,
      priceEur: 9,
      image: "images/diala.jpg?v=3",
      shortNotes: "Нежни цветни листенца, пудрена ванилия и копринен розов мускус",
    },
    {
      id: "al-rehab-strovolos",
      type: "perfume",
      name: "Al-Rehab Strovolos (Струволос)",
      subtitle: "6 ml рол-он шишенце • 0% Алкохол",
      badge: "0% Алкохол • 6 ml Рол-он",
      oldPriceEur: 10,
      priceEur: 9,
      image: "images/strovolos.jpg?v=3",
      shortNotes: "Свежи цитруси, ароматна лавандула, кедрово дърво и чист мускус",
    },
    {
      id: "al-rehab-diwan",
      type: "perfume",
      name: "Al-Rehab Diwan (Диван)",
      subtitle: "6 ml рол-он шишенце • 0% Алкохол",
      badge: "0% Алкохол • 6 ml Рол-он",
      oldPriceEur: 10,
      priceEur: 9,
      image: "images/diwan.jpg?v=3",
      shortNotes: "Топъл ориенталски мускус, фини подправки, кехлибар и дървесни нотки",
    },
    {
      id: "al-rehab-blue",
      type: "perfume",
      name: "Al-Rehab Blue (Блу Ал-Рехаб)",
      subtitle: "6 ml рол-он шишенце • 0% Алкохол",
      badge: "0% Алкохол • 6 ml Рол-он",
      oldPriceEur: 10,
      priceEur: 9,
      image: "images/al-rehab-blue.jpg?v=3",
      shortNotes: "Хладна морска свежест, бергамот, амбър и чист мъжки мускус",
    },
    {
      id: "rug-cream-copper-gold",
      type: "rug",
      name: "Кадифен Килим (Сеждаде) с Противоплъзгаща Основа",
      subtitle: "Мек микроплюш / кадифе + противоплъзгащ гръб • ~ 70 × 110 см",
      badge: "Наличен • Противоплъзгащ гръб",
      oldPriceEur: 15,
      priceEur: 14,
      image: "images/rug-real-main.jpg?v=3",
      shortNotes: "Мек кремав микроплюш / кадифе, противоплъзгаща основа с точки и златисти ресни",
    },
  ];

  const STATUS_META = {
    new: { label: "Нова поръчка", cls: "st-new" },
    confirmed: { label: "Потвърдена", cls: "st-confirmed" },
    shipped: { label: "Изпратена", cls: "st-shipped" },
    delivered: { label: "Доставена", cls: "st-delivered" },
    cancelled: { label: "Отказана", cls: "st-cancelled" },
  };

  const state = {
    activeTab: "orders",
    statusFilter: "all",
    searchQuery: "",
    orders: [],
    stats: {
      totalOrders: 0,
      newCount: 0,
      confirmedCount: 0,
      shippedCount: 0,
      deliveredCount: 0,
      cancelledCount: 0,
      todayCount: 0,
      activeRevenueEur: 0,
      activeRevenueBgn: 0,
    },
    customProducts: [],
    productOverrides: {},
    catalogSettings: {
      stockDisplayMode: "exact",
      lowStockThreshold: 3,
    },
    catalogFilter: "all",
    catalogSearchQuery: "",
    pendingStockEdits: {},
    settings: {
      isDefaultPassword: false,
      pushAlertTopic: "nur_butik_orders_ring_73a824f9f064",
    },
    sync: {
      persistent: true,
      lastSyncedAt: null,
      lastSyncError: null,
    },
    unsubscribeSse: null,
    unsubscribeVisitorsSse: null,
    knownOrderIds: new Set(),
    visits: [],
    hiddenVisits: [],
    blockedDevices: [],
    cityOverrides: {},
    cityOverridesBySubnet: {},
    cityOverridesByVid: {},
    ownerAutoSyncKeys: new Set(),
    currentDeviceProfile: null,
    visitorAnalytics: null,
    visitorPeriodFilter: "all",
    visitorChartRange: "today",
    visitorSearchQuery: "",
    visitorDisplayLimit: 60,
    knownVisitIds: new Set(),
    freshLiveVisitIds: new Set(),
  };

  /* ==========================================================================
     Formatting & Helpers
     ========================================================================== */

  function toBgn(eur) {
    return (Number(eur || 0) * BGN_PER_EUR).toFixed(2);
  }

  function formatEur(eur) {
    return `${Number(eur || 0).toFixed(2)} €`;
  }

  function formatEurBgn(eur) {
    return `${Number(eur || 0).toFixed(2)} € (${toBgn(eur)} лв.)`;
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function normalizeStockQty(val) {
    if (window.NurCloud?.normalizeStockQty) {
      return window.NurCloud.normalizeStockQty(val);
    }
    if (val === null || val === undefined || val === "") return null;
    const n = Number(val);
    if (!Number.isFinite(n)) return null;
    return Math.max(0, Math.min(99999, Math.floor(n)));
  }

  function getLowStockThreshold() {
    const t = Number(state.catalogSettings?.lowStockThreshold);
    return Number.isFinite(t) && t >= 1 ? Math.floor(t) : 3;
  }

  function formatStockAdjustSummary(res) {
    if (!res || !res.stockAdjusted || !res.stockDeltaDirection) return "";
    const entries = Object.entries(res.stockAdjusted);
    if (entries.length === 0) return "";
    const totalPcs = entries.reduce((sum, [, q]) => sum + Number(q || 0), 0);
    if (totalPcs <= 0) return "";
    return res.stockDeltaDirection > 0
      ? ` (върнати в склада: +${totalPcs} бр.)`
      : ` (извадени от склада: −${totalPcs} бр.)`;
  }

  function normalizeBgPhoneForWa(rawPhone) {
    let digits = String(rawPhone || "").replace(/[^\d+]/g, "");
    if (digits.startsWith("+")) digits = digits.slice(1);
    if (digits.startsWith("00")) digits = digits.slice(2);
    if (digits.startsWith("0") && digits.length >= 9) {
      digits = "359" + digits.slice(1);
    }
    return digits;
  }

  function showToast(msg) {
    const container = document.getElementById("toast-container");
    if (!container) return;
    const el = document.createElement("div");
    el.className = "toast-msg";
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.25s ease";
      setTimeout(() => el.remove(), 260);
    }, 3000);
  }

  function openModal(html) {
    const dialog = document.getElementById("center-modal-dialog");
    const wrap = document.getElementById("center-modal-wrap");
    const backdrop = document.getElementById("global-backdrop");
    if (!dialog || !wrap || !backdrop) return;
    dialog.innerHTML = html;
    backdrop.classList.add("is-open");
    wrap.classList.add("is-open");
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    document.getElementById("center-modal-wrap")?.classList.remove("is-open");
    document.getElementById("global-backdrop")?.classList.remove("is-open");
    document.body.style.overflow = "";
  }

  function getMergedCatalog() {
    const allBase = [...state.customProducts, ...DEFAULT_PRODUCTS];
    const seen = new Set();
    const merged = [];
    for (const item of allBase) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      const ov = state.productOverrides[item.id] || {};
      const rawStockQty =
        ov.stockQty !== undefined
          ? ov.stockQty
          : item.stockQty !== undefined
          ? item.stockQty
          : null;
      const stockQty = normalizeStockQty(rawStockQty);
      const rawInStock = ov.inStock !== undefined ? ov.inStock : item.inStock !== false;
      const inStock = stockQty !== null ? stockQty > 0 && rawInStock !== false : rawInStock;
      merged.push({
        ...item,
        isCustom: !DEFAULT_PRODUCTS.some((d) => d.id === item.id),
        name: ov.name ?? item.name,
        priceEur: ov.priceEur ?? item.priceEur,
        shortNotes: ov.shortNotes ?? item.shortNotes,
        badge: ov.badge ?? item.badge,
        stockQty,
        inStock,
        hidden: Boolean(ov.hidden),
      });
    }
    return merged;
  }

  function getDraftStockQty(prod) {
    if (Object.prototype.hasOwnProperty.call(state.pendingStockEdits, prod.id)) {
      return state.pendingStockEdits[prod.id];
    }
    return prod.stockQty;
  }

  function isProductStockDirty(prod) {
    if (!Object.prototype.hasOwnProperty.call(state.pendingStockEdits, prod.id)) {
      return false;
    }
    return state.pendingStockEdits[prod.id] !== prod.stockQty;
  }

  function getStockPillMeta(stockQty, inStock) {
    const lowThresh = getLowStockThreshold();
    if (!inStock || stockQty === 0) {
      return {
        cls: "st-cancelled",
        label: "Изчерпан (0 бр.)",
        status: "out",
      };
    }
    if (stockQty !== null && stockQty > 0 && stockQty <= lowThresh) {
      return {
        cls: "st-low",
        label: `На привършване: ${stockQty} бр.`,
        status: "low",
      };
    }
    if (stockQty !== null && stockQty > lowThresh) {
      return {
        cls: "st-delivered",
        label: `В склада: ${stockQty} бр.`,
        status: "in_stock",
      };
    }
    return {
      cls: "st-delivered",
      label: "В наличност • без въведен брой",
      status: "untracked",
    };
  }

  /* ==========================================================================
     Authentication & Live Cloud Stream
     ========================================================================== */

  function updateServerBadgeReady() {
    const statusEl = document.getElementById("login-server-status");
    if (statusEl) {
      statusEl.textContent = "● Криптирана облачна база активна";
      statusEl.style.color = "var(--olive-success)";
    }
  }

  function setAdminThemeColor(hex) {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", hex);
  }

  function showLoginScreen(errMsg) {
    document.getElementById("admin-app-view").style.display = "none";
    document.getElementById("admin-login-view").style.display = "grid";
    setAdminThemeColor("#f8f5ef");
    const errEl = document.getElementById("admin-login-error");
    if (errEl) {
      if (errMsg) {
        errEl.textContent = errMsg;
        errEl.style.display = "block";
      } else {
        errEl.style.display = "none";
      }
    }
  }

  function syncAdminTopbarHeight() {
    const topbar = document.querySelector(".admin-topbar");
    if (!topbar) return;
    const h = Math.ceil(topbar.getBoundingClientRect().height);
    if (h > 0) {
      document.documentElement.style.setProperty("--admin-topbar-h", `${h}px`);
    }
  }

  function showDashboardScreen() {
    document.getElementById("admin-login-view").style.display = "none";
    document.getElementById("admin-app-view").style.display = "block";
    setAdminThemeColor("#1f1914");
    requestAnimationFrame(syncAdminTopbarHeight);
  }

  function handleLogout(msg) {
    window.NurCloud?.adminLogout();
    if (state.unsubscribeSse) {
      state.unsubscribeSse();
      state.unsubscribeSse = null;
    }
    if (state.unsubscribeVisitorsSse) {
      state.unsubscribeVisitorsSse();
      state.unsubscribeVisitorsSse = null;
    }
    if (adPollTimer) {
      clearTimeout(adPollTimer);
      adPollTimer = null;
    }
    for (const bundle of adExtractedBundleCache.values()) {
      if (bundle?.mp4Url) URL.revokeObjectURL(bundle.mp4Url);
      if (bundle?.posterUrl) URL.revokeObjectURL(bundle.posterUrl);
    }
    adExtractedBundleCache.clear();
    adArtifactMetaCache.clear();
    const adPlayer = document.getElementById("np-ad-video-player");
    if (adPlayer) {
      adPlayer.pause();
      adPlayer.removeAttribute("src");
      adPlayer.load();
    }
    state.visits = [];
    state.hiddenVisits = [];
    state.blockedDevices = [];
    state.cityOverrides = {};
    state.cityOverridesByVid = {};
    state.visitorAnalytics = null;
    state.knownVisitIds.clear();
    state.freshLiveVisitIds.clear();
    document.title = "Админ Панел — НУР ПАЗАР";
    showLoginScreen(msg || "");
  }

  function applyVisitorResponseToState(visRes, isLiveArrival) {
    if (!visRes || !visRes.ok) return;
    const incoming = visRes.visits || [];

    if (isLiveArrival && state.knownVisitIds.size > 0) {
      for (const v of incoming) {
        if (!state.knownVisitIds.has(v.id)) {
          state.freshLiveVisitIds.add(v.id);
        }
      }
    }

    state.visits = incoming;
    state.hiddenVisits = visRes.hiddenVisits || [];
    state.blockedDevices = visRes.blockedDevices || [];
    state.cityOverrides = visRes.cityOverrides || {};
    state.cityOverridesBySubnet = visRes.cityOverridesBySubnet || {};
    state.cityOverridesByVid = visRes.cityOverridesByVid || {};
    state.knownVisitIds = new Set(incoming.map((v) => v.id));
    state.visitorAnalytics = visRes.analytics || null;
  }

  async function ensureCurrentDeviceProfile(forceRefresh = false) {
    if (!forceRefresh && state.currentDeviceProfile) return;
    if (!window.NurCloud?.computeCurrentDeviceProfile) return;
    try {
      state.currentDeviceProfile = await window.NurCloud.computeCurrentDeviceProfile();
    } catch {
      // ignore
    }
  }

  async function autoSyncOwnerCityToCloudIfNeeded() {
    const prof = state.currentDeviceProfile;
    if (!prof || !window.NurCloud?.isAdminUnlocked?.() || !window.NurCloud?.adminSetVisitorCityOverride) {
      return;
    }

    const ownerOv = window.NurCloud?.getLocalOwnerCityOverride?.();
    const desiredCity = (ownerOv && ownerOv.ci) || prof.ci || "Варна";
    const desiredCc = (ownerOv && ownerOv.cc) || prof.cc || "BG";
    const desiredCn = (ownerOv && ownerOv.cn) || prof.cn || "България";
    if (!desiredCity) return;

    const ipMatched = !prof.ip || (state.cityOverrides[prof.ip] && state.cityOverrides[prof.ip].ci === desiredCity);
    const subMatched =
      !prof.ipSubnet ||
      (state.cityOverridesBySubnet[prof.ipSubnet] &&
        state.cityOverridesBySubnet[prof.ipSubnet].ci === desiredCity);
    const vidMatched =
      !prof.vid || (state.cityOverridesByVid[prof.vid] && state.cityOverridesByVid[prof.vid].ci === desiredCity);
    const netVidMatched =
      !prof.networkVid ||
      (state.cityOverridesByVid[prof.networkVid] &&
        state.cityOverridesByVid[prof.networkVid].ci === desiredCity);

    const altVidsSet = new Set();
    const extraIpsSet = new Set();
    if (prof.networkVid && prof.networkVid !== prof.vid) {
      altVidsSet.add(prof.networkVid);
    }

    // Only rewrite visits strictly belonging to this exact admin device's own IP / VID / networkVid
    // (never match unrelated storefront visitors by generic OS + screen resolution).
    const allVisits = [...(state.visits || []), ...(state.hiddenVisits || [])];
    for (const v of allVisits) {
      const sameIpOrVid =
        (prof.ip && v.ip === prof.ip) ||
        (prof.vid && v.vid === prof.vid) ||
        (prof.networkVid && v.vid === prof.networkVid);

      if (sameIpOrVid && v.ci !== desiredCity) {
        if (v.vid) altVidsSet.add(v.vid);
        if (v.ip) extraIpsSet.add(v.ip);
      }
    }

    const hasMismatchedPastVisits = extraIpsSet.size > 0 || Array.from(altVidsSet).some(
      (id) => !state.cityOverridesByVid[id] || state.cityOverridesByVid[id].ci !== desiredCity
    );

    if (ipMatched && subMatched && vidMatched && netVidMatched && !hasMismatchedPastVisits) {
      return;
    }

    const syncKey = [
      desiredCity,
      prof.ip || "",
      prof.ipSubnet || "",
      prof.vid || "",
      Array.from(altVidsSet).sort().join(","),
      Array.from(extraIpsSet).sort().join(","),
    ].join("|");

    if (state.ownerAutoSyncKeys.has(syncKey)) return;
    state.ownerAutoSyncKeys.add(syncKey);

    try {
      await window.NurCloud.adminSetVisitorCityOverride({
        ip: prof.ip,
        ips: Array.from(extraIpsSet),
        ipSubnet: prof.ipSubnet,
        vid: prof.vid,
        altVids: Array.from(altVidsSet),
        matchSubnet: true,
        isThisDevice: true,
        manual: Boolean(ownerOv && ownerOv.manual),
        city: desiredCity,
        countryCode: desiredCc,
        countryName: desiredCn,
      });
      const refreshed = await window.NurCloud.adminLoadVisitors();
      if (refreshed && refreshed.ok) {
        applyVisitorResponseToState(refreshed, false);
      }
    } catch {
      // non-blocking
    }
  }

  async function loadVisitorsData(isLiveArrival = false) {
    if (!window.NurCloud?.adminLoadVisitors || !window.NurCloud?.isAdminUnlocked()) return;
    try {
      const [visRes] = await Promise.all([
        window.NurCloud.adminLoadVisitors(),
        ensureCurrentDeviceProfile(),
      ]);
      if (!visRes) return;
      applyVisitorResponseToState(visRes, isLiveArrival);
      await autoSyncOwnerCityToCloudIfNeeded();
      renderVisitorsNavBadge();
      renderVisitorsDashboard();
    } catch {
      // non-blocking
    }
  }

  async function loadBootstrap(isLiveEvent = false) {
    try {
      const [data, visRes] = await Promise.all([
        window.NurCloud.adminLoadBootstrap(),
        window.NurCloud.adminLoadVisitors
          ? window.NurCloud.adminLoadVisitors().catch(() => null)
          : Promise.resolve(null),
        ensureCurrentDeviceProfile(),
      ]);

      if (isLiveEvent && state.knownOrderIds.size > 0) {
        const freshArrivals = (data.orders || []).filter((o) => !state.knownOrderIds.has(o.id));
        if (freshArrivals.length > 0) {
          showToast(`Нова поръчка постъпи: ${freshArrivals[0].orderNumber}!`);
        }
      }

      state.orders = data.orders || [];
      state.knownOrderIds = new Set(state.orders.map((o) => o.id));
      state.stats = data.stats || state.stats;
      state.customProducts = data.customProducts || [];
      state.productOverrides = data.productOverrides || {};
      if (data.catalogSettings) {
        state.catalogSettings = {
          ...state.catalogSettings,
          ...data.catalogSettings,
        };
      }
      state.settings = data.settings || state.settings;
      state.sync = data.sync || state.sync;

      if (visRes && visRes.ok) {
        applyVisitorResponseToState(visRes, false);
        await autoSyncOwnerCityToCloudIfNeeded();
      }

      showDashboardScreen();
      renderAll();
      load2dAdRuns(true);
      if (
        !isLiveEvent &&
        (window.location.hash === "#ads" ||
          new URLSearchParams(window.location.search).get("tab") === "ads")
      ) {
        switchAdminTab("ads");
      }
    } catch (err) {
      if (!window.NurCloud?.isAdminUnlocked()) {
        showLoginScreen(err.message || "");
      } else if (!isLiveEvent) {
        showToast(err.message || "Грешка при зареждане на поръчките.");
      }
    }
  }

  function startLiveStream() {
    if (state.unsubscribeSse) state.unsubscribeSse();
    state.unsubscribeSse = window.NurCloud.adminSubscribeLive(() => {
      loadBootstrap(true);
    });

    if (state.unsubscribeVisitorsSse) state.unsubscribeVisitorsSse();
    if (window.NurCloud.adminSubscribeVisitorsLive) {
      state.unsubscribeVisitorsSse = window.NurCloud.adminSubscribeVisitorsLive(() => {
        loadVisitorsData(true);
      });
    }
  }

  /* ==========================================================================
     Rendering
     ========================================================================== */

  function renderVisitorsNavBadge() {
    const badge = document.getElementById("nav-today-views-badge");
    if (!badge) return;
    const todayViews = state.visitorAnalytics ? state.visitorAnalytics.todayViews || 0 : 0;
    badge.textContent = String(todayViews);
    badge.style.display = todayViews > 0 ? "inline-flex" : "none";
  }

  function renderWarehouseNavBadge() {
    const badge = document.getElementById("nav-warehouse-badge");
    if (!badge) return;
    const catalog = getMergedCatalog().filter((p) => !p.hidden);
    let totalUnits = 0;
    let trackedAny = false;
    for (const p of catalog) {
      const qty = getDraftStockQty(p);
      if (qty !== null) {
        trackedAny = true;
        totalUnits += qty;
      }
    }
    if (trackedAny) {
      badge.textContent = `${totalUnits} бр.`;
      badge.style.display = "inline-flex";
    } else {
      badge.style.display = "none";
    }
    requestAnimationFrame(syncAdminTopbarHeight);
  }

  function renderAll() {
    const newCount = state.stats.newCount || 0;
    document.title =
      newCount > 0
        ? `(${newCount} нови) Админ Панел — НУР ПАЗАР`
        : "Админ Панел — НУР ПАЗАР";

    const navBadge = document.getElementById("nav-new-orders-badge");
    if (navBadge) {
      navBadge.textContent = String(newCount);
      navBadge.style.display = newCount > 0 ? "inline-flex" : "none";
    }

    renderVisitorsNavBadge();
    renderWarehouseNavBadge();

    const pwBanner = document.getElementById("default-pw-banner");
    if (pwBanner) {
      pwBanner.style.display = state.settings.isDefaultPassword ? "block" : "none";
    }

    const syncDot = document.getElementById("sync-status-dot");
    const syncText = document.getElementById("sync-status-text");
    if (syncDot && syncText) {
      if (state.sync.lastSyncError) {
        syncDot.classList.add("is-warn");
        syncText.textContent = "Архив активен";
      } else {
        syncDot.classList.remove("is-warn");
        syncText.textContent = "Синхронизирано (E2EE)";
      }
    }

    const pushTopicEl = document.getElementById("push-topic-code");
    if (pushTopicEl && state.settings.pushAlertTopic) {
      pushTopicEl.textContent = state.settings.pushAlertTopic;
    }

    renderKpis();
    renderStatusFilterPills();
    renderOrdersList();
    renderVisitorsDashboard();
    renderCatalogAdmin();
  }

  function isOrderFromTikTok(order) {
    if (window.NurCloud?.isTikTokOrder) {
      return window.NurCloud.isTikTokOrder(order);
    }
    const src = String(order?.traffic?.src || order?.source || "").toLowerCase();
    const ref = String(order?.traffic?.ref || "").toLowerCase();
    return src.includes("tiktok") || src === "tt" || ref.includes("tiktok");
  }

  function renderKpis() {
    const s = state.stats;
    document.getElementById("kpi-new-count").textContent = String(s.newCount || 0);
    document.getElementById("kpi-today-sub").textContent = `Днес: ${s.todayCount || 0} поръчки`;
    document.getElementById("kpi-inprogress-count").textContent = String(
      (s.confirmedCount || 0) + (s.shippedCount || 0)
    );
    document.getElementById("kpi-delivered-sub").textContent = `Доставени: ${s.deliveredCount || 0}`;
    document.getElementById("kpi-total-count").textContent = String(s.totalOrders || 0);
    document.getElementById("kpi-cancelled-sub").textContent = `Отказани: ${s.cancelledCount || 0}`;
    document.getElementById("kpi-revenue-eur").textContent = formatEur(s.activeRevenueEur || 0);
    document.getElementById("kpi-revenue-bgn").textContent = `${toBgn(
      s.activeRevenueEur || 0
    )} лв. + доставка от купувача`;

    const ttVisitsCount = Array.isArray(state.visits)
      ? state.visits.filter((v) => String(v.src || "").toLowerCase().includes("tiktok")).length
      : 0;
    let ttOrders = typeof s.tiktokOrdersCount === "number" ? s.tiktokOrdersCount : 0;
    let ttRevEur = typeof s.tiktokRevenueEur === "number" ? s.tiktokRevenueEur : 0;
    if (typeof s.tiktokOrdersCount !== "number") {
      ttOrders = 0;
      ttRevEur = 0;
      for (const o of state.orders) {
        if (isOrderFromTikTok(o)) {
          ttOrders++;
          if ((o.status || "new") !== "cancelled") {
            ttRevEur += Number(o.subtotalEur || 0);
          }
        }
      }
    }
    const ttVisEl = document.getElementById("tt-kpi-visits");
    const ttOrdEl = document.getElementById("tt-kpi-orders");
    const ttRevEl = document.getElementById("tt-kpi-revenue");
    if (ttVisEl) ttVisEl.textContent = String(ttVisitsCount);
    if (ttOrdEl) ttOrdEl.textContent = String(ttOrders);
    if (ttRevEl) ttRevEl.textContent = `${formatEur(ttRevEur)} (${toBgn(ttRevEur)} лв.)`;
  }

  function renderStatusFilterPills() {
    const counts = {
      all: state.orders.length,
      new: 0,
      confirmed: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
      tiktok: 0,
    };
    for (const o of state.orders) {
      const st = o.status || "new";
      if (counts[st] !== undefined) counts[st]++;
      if (isOrderFromTikTok(o)) counts.tiktok++;
    }
    const labels = {
      all: "Всички",
      new: "Нови",
      confirmed: "Потвърдени",
      shipped: "Изпратени",
      delivered: "Доставени",
      cancelled: "Отказани",
      tiktok: "📱 От TikTok",
    };

    document.querySelectorAll("[data-status-filter]").forEach((btn) => {
      const key = btn.getAttribute("data-status-filter");
      btn.classList.toggle("is-active", key === state.statusFilter);
      btn.textContent = `${labels[key] || key} (${counts[key] ?? 0})`;
    });
  }

  function getFilteredOrders() {
    const q = state.searchQuery.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, "");

    return state.orders.filter((o) => {
      const st = o.status || "new";
      if (state.statusFilter === "tiktok") {
        if (!isOrderFromTikTok(o)) return false;
      } else if (state.statusFilter !== "all" && st !== state.statusFilter) {
        return false;
      }
      if (!q) return true;

      const cust = o.customer || {};
      const tr = o.traffic || {};
      const itemsText = (o.items || []).map((i) => i.name).join(" ");
      const hay = `${o.orderNumber} ${cust.name} ${cust.phone} ${cust.city} ${cust.office} ${cust.note} ${o.trackingNumber || ""} ${o.adminNote || ""} ${tr.src || ""} ${tr.ref || ""} ${tr.campaign || ""} ${itemsText}`.toLowerCase();
      if (hay.includes(q)) return true;

      if (qDigits.length >= 3) {
        const phoneDigits = String(cust.phone || "").replace(/\D/g, "");
        if (phoneDigits.includes(qDigits)) return true;
      }
      return false;
    });
  }

  function getOrderDiscountEur(order) {
    if (order.discountEur !== undefined) return Number(order.discountEur || 0);
    const itemsSum = (order.items || []).reduce(
      (s, i) => s + Number(i.priceEur || 0) * Number(i.qty || 1),
      0
    );
    const diff = Number((itemsSum - Number(order.subtotalEur || 0)).toFixed(2));
    return diff > 0 ? diff : 0;
  }

  function buildCourierCopyBlock(order) {
    const cust = order.customer || {};
    const discEur = getOrderDiscountEur(order);
    const itemsDesc = (order.items || [])
      .map((i) => `${i.name} x${i.qty}`)
      .join(", ");
    return [
      `ПОРЪЧКА ${order.orderNumber} — НУР ПАЗАР`,
      `Получател: ${cust.name || ""}`,
      `Телефон: ${cust.phone || ""}`,
      `Начин на доставка: ${order.deliveryLabel || "До офис на Еконт / Спиди"}`,
      `Град / Село: ${cust.city || ""}`,
      `Офис / Точен адрес: ${cust.office || ""}`,
      cust.note ? `Бележка от клиента: ${cust.note}` : null,
      discEur > 0 ? `Пакетна отстъпка (−2 € / доп. бр.): −${formatEurBgn(discEur)}` : null,
      `Наложен платеж: ${formatEurBgn(order.subtotalEur)} + доставка за сметка на купувача`,
      `Опция: Преглед преди плащане`,
      `Съдържание: ${itemsDesc}`,
    ]
      .filter(Boolean)
      .join("\n");
  }

  function renderOrdersList() {
    const container = document.getElementById("admin-orders-list");
    if (!container) return;

    const filtered = getFilteredOrders();

    if (state.orders.length === 0) {
      container.innerHTML = `
        <div class="admin-panel-card" style="text-align:center;padding:46px 22px;">
          <p style="font-family:var(--font-serif);font-size:27px;margin:0 0 8px;">Все още няма постъпили поръчки</p>
          <p style="color:var(--ink-secondary);max-width:490px;margin:0 auto 20px;font-size:14px;">
            Веднага щом клиент завърши поръчка в магазина, тя ще се появи автоматично тук с име, телефон, офис на Еконт / Спиди и избраните артикули.
          </p>
          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
            <button type="button" class="btn-primary" id="create-demo-order-btn">Създай пробна поръчка</button>
            <a href="index.html" target="_blank" rel="noopener" class="btn-secondary">Отвори магазина ↗</a>
          </div>
        </div>
      `;
      document.getElementById("create-demo-order-btn")?.addEventListener("click", createSampleTestOrder);
      return;
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="admin-panel-card" style="text-align:center;padding:38px 20px;">
          <p style="font-family:var(--font-serif);font-size:24px;margin:0 0 6px;">Няма поръчки за избрания филтър</p>
          <p style="color:var(--ink-secondary);margin:0 0 16px;font-size:13.5px;">Променете статуса или изчистете търсенето.</p>
          <button type="button" class="btn-secondary" id="clear-order-filters-btn">Покажи всички поръчки</button>
        </div>
      `;
      document.getElementById("clear-order-filters-btn")?.addEventListener("click", () => {
        state.statusFilter = "all";
        state.searchQuery = "";
        const inp = document.getElementById("admin-order-search");
        if (inp) inp.value = "";
        renderStatusFilterPills();
        renderOrdersList();
      });
      return;
    }

    container.innerHTML = filtered
      .map((order) => {
        const st = order.status || "new";
        const meta = STATUS_META[st] || STATUS_META.new;
        const cust = order.customer || {};
        const discEur = getOrderDiscountEur(order);
        const waDigits = normalizeBgPhoneForWa(cust.phone);
        const waMsg = encodeURIComponent(
          `Здравейте, ${cust.name}! Свързваме се от НУР ПАЗАР относно Вашата поръчка ${order.orderNumber} на стойност ${formatEurBgn(
            order.subtotalEur
          )} (+ доставка).`
        );
        const trackingBadge = order.trackingNumber
          ? `<span style="font-size:12px;font-weight:700;padding:3px 9px;border-radius:4px;background:var(--bg-travertine);border:1px solid var(--line-subtle);">Товарителница: ${escapeHtml(
              order.trackingNumber
            )}</span>`
          : "";

        const tr = order.traffic || {};
        const trSrc = String(tr.src || "").trim();
        const trCls = getSourceBadgeCls(trSrc);
        const isTt = isOrderFromTikTok(order);
        const trafficBadge = trSrc
          ? `<span class="vis-src-pill ${trCls}" title="${escapeHtml(tr.ref || trSrc)}">${
              isTt ? "📱 " : ""
            }${escapeHtml(trSrc)}${
              tr.campaign ? ` • ${escapeHtml(tr.campaign)}` : ""
            }</span>`
          : "";

        return `
          <article class="order-ledger-card" data-order-id="${escapeHtml(order.id)}">
            <div class="order-ledger-head">
              <div class="order-num-group">
                <span class="order-num-title">${escapeHtml(order.orderNumber)}</span>
                <span class="status-pill ${meta.cls}">${escapeHtml(meta.label)}</span>
                <span class="order-timestamp">${escapeHtml(order.createdAt)}</span>
                ${trafficBadge}
                ${trackingBadge}
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <label class="sr-only" for="st-sel-${escapeHtml(order.id)}">Промени статус</label>
                <select
                  id="st-sel-${escapeHtml(order.id)}"
                  class="status-select-inline"
                  data-quick-status="${escapeHtml(order.id)}"
                >
                  <option value="new" ${st === "new" ? "selected" : ""}>Статус: Нова</option>
                  <option value="confirmed" ${st === "confirmed" ? "selected" : ""}>Статус: Потвърдена</option>
                  <option value="shipped" ${st === "shipped" ? "selected" : ""}>Статус: Изпратена</option>
                  <option value="delivered" ${st === "delivered" ? "selected" : ""}>Статус: Доставена</option>
                  <option value="cancelled" ${st === "cancelled" ? "selected" : ""}>Статус: Отказана</option>
                </select>
              </div>
            </div>

            <div class="order-ledger-grid">
              <div>
                <div class="order-col-label">Клиент &amp; Доставка</div>
                <div class="customer-name-line">${escapeHtml(cust.name)}</div>
                <div class="customer-phone-row">
                  <a href="tel:${escapeHtml(cust.phone)}" class="phone-chip-link" title="Обади се по телефона">
                    📞 ${escapeHtml(cust.phone)}
                  </a>
                  <button type="button" class="micro-action-btn" data-copy-phone="${escapeHtml(cust.phone)}">
                    Копирай тел.
                  </button>
                  ${
                    waDigits
                      ? `<a href="https://wa.me/${escapeHtml(waDigits)}?text=${waMsg}" target="_blank" rel="noopener" class="micro-action-btn">WhatsApp</a>`
                      : ""
                  }
                </div>
                <div class="delivery-address-box">
                  <div style="font-weight:700;font-size:12.5px;color:var(--ink-secondary);">
                    ${escapeHtml(order.deliveryLabel || "До офис на Еконт / Спиди")}
                  </div>
                  <div><strong>${escapeHtml(cust.city)}</strong> — ${escapeHtml(cust.office)}</div>
                </div>
                ${
                  cust.note
                    ? `<div class="customer-note-callout"><strong>Бележка от клиента:</strong> ${escapeHtml(cust.note)}</div>`
                    : ""
                }
                ${
                  order.adminNote
                    ? `<div class="customer-note-callout" style="background:var(--bg-travertine);margin-top:6px;"><strong>Админ бележка:</strong> ${escapeHtml(
                        order.adminNote
                      )}</div>`
                    : ""
                }
              </div>

              <div>
                <div class="order-col-label">Поръчани Артикули (${(order.items || []).reduce(
                  (acc, i) => acc + Number(i.qty || 1),
                  0
                )} бр.)</div>
                <div class="order-items-mini">
                  ${(order.items || [])
                    .map(
                      (item) => `
                    <div class="order-item-row-mini">
                      <span><strong>${Number(item.qty)}×</strong> ${escapeHtml(item.name)}</span>
                      <strong style="white-space:nowrap;">${formatEur(item.priceEur * item.qty)}</strong>
                    </div>
                  `
                    )
                    .join("")}
                  ${
                    discEur > 0
                      ? `<div class="order-item-row-mini" style="color:var(--olive-success);font-weight:700;">
                           <span>Отстъпка (−2 € / доп. бр.)</span>
                           <strong style="white-space:nowrap;">−${formatEur(discEur)}</strong>
                         </div>`
                      : ""
                  }
                </div>
              </div>

              <div>
                <div class="order-col-label">Наложен Платеж (С Преглед)</div>
                <div class="order-cod-box">
                  <div class="order-cod-amount">${formatEur(order.subtotalEur)}</div>
                  <div style="font-size:13px;font-weight:700;color:var(--ink-secondary);margin-top:2px;">
                    ${toBgn(order.subtotalEur)} лв.
                  </div>
                  <div style="font-size:11.5px;color:var(--ink-muted);margin-top:6px;">
                    + куриерска доставка за сметка на купувача
                  </div>
                </div>
              </div>
            </div>

            <div class="order-ledger-foot">
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="micro-action-btn" data-copy-econt="${escapeHtml(order.id)}" style="font-weight:700;color:var(--ink-primary);">
                  📋 Копирай за Еконт / Спиди
                </button>
                <button type="button" class="micro-action-btn" data-edit-order="${escapeHtml(order.id)}">
                  Товарителница &amp; Редакция
                </button>
                <button type="button" class="micro-action-btn" data-print-order="${escapeHtml(order.id)}">
                  Принтирай лист
                </button>
              </div>
              <button type="button" class="micro-action-btn" data-delete-order="${escapeHtml(order.id)}" style="color:var(--crimson-error);">
                Изтрий
              </button>
            </div>
          </article>
        `;
      })
      .join("");
  }

  /* ==========================================================================
     Warehouse Inventory & Catalog Management Rendering & Modals
     ========================================================================== */

  function getFilteredCatalogItems(allCatalog) {
    const lowThresh = getLowStockThreshold();
    const q = state.catalogSearchQuery.trim().toLowerCase();
    return allCatalog.filter((p) => {
      const draftQty = getDraftStockQty(p);
      const effInStock = draftQty !== null ? draftQty > 0 : p.inStock;
      const isOut = !effInStock || draftQty === 0;
      const isLow = effInStock && draftQty !== null && draftQty > 0 && draftQty <= lowThresh;

      if (state.catalogFilter === "in_stock" && isOut) return false;
      if (state.catalogFilter === "low" && !isLow) return false;
      if (state.catalogFilter === "out" && !isOut) return false;
      if (state.catalogFilter === "perfume" && p.type !== "perfume") return false;
      if (state.catalogFilter === "rug" && p.type !== "rug") return false;

      if (q) {
        const hay = `${p.name} ${p.subtitle || ""} ${p.shortNotes || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function getDirtyStockEntries() {
    const catalog = getMergedCatalog().filter((p) => !p.hidden);
    const dirty = {};
    for (const p of catalog) {
      if (isProductStockDirty(p)) {
        dirty[p.id] = state.pendingStockEdits[p.id];
      }
    }
    return dirty;
  }

  function renderWarehouseSummaryAndChrome() {
    const catalog = getMergedCatalog().filter((p) => !p.hidden);
    const lowThresh = getLowStockThreshold();

    let totalUnits = 0;
    let perfumeUnits = 0;
    let rugUnits = 0;
    let totalValueEur = 0;
    let inStockCount = 0;
    let lowCount = 0;
    let outCount = 0;
    let untrackedCount = 0;
    let perfumeSkuCount = 0;
    let rugSkuCount = 0;

    for (const p of catalog) {
      const qty = getDraftStockQty(p);
      const effInStock = qty !== null ? qty > 0 : p.inStock;
      if (p.type === "perfume") perfumeSkuCount++;
      else if (p.type === "rug") rugSkuCount++;

      if (qty === null) {
        if (effInStock) {
          inStockCount++;
          untrackedCount++;
        } else {
          outCount++;
        }
      } else {
        totalUnits += qty;
        totalValueEur += qty * Number(p.priceEur || 0);
        if (p.type === "perfume") perfumeUnits += qty;
        else if (p.type === "rug") rugUnits += qty;

        if (qty <= 0) {
          outCount++;
        } else {
          inStockCount++;
          if (qty <= lowThresh) lowCount++;
        }
      }
    }

    const totalUnitsEl = document.getElementById("inv-kpi-total-units");
    if (totalUnitsEl) totalUnitsEl.textContent = `${totalUnits} бр.`;
    const breakEl = document.getElementById("inv-kpi-breakdown");
    if (breakEl) {
      breakEl.textContent = `Парфюми: ${perfumeUnits} бр. • Килими: ${rugUnits} бр.`;
    }
    const valEurEl = document.getElementById("inv-kpi-value-eur");
    if (valEurEl) valEurEl.textContent = formatEur(totalValueEur);
    const valBgnEl = document.getElementById("inv-kpi-value-bgn");
    if (valBgnEl) valBgnEl.textContent = `${toBgn(totalValueEur)} лв. (по продажни цени)`;
    const inStockEl = document.getElementById("inv-kpi-instock-count");
    if (inStockEl) inStockEl.textContent = `${inStockCount} / ${catalog.length}`;
    const lowSubEl = document.getElementById("inv-kpi-low-sub");
    if (lowSubEl) lowSubEl.textContent = `На привършване (1–${lowThresh} бр.): ${lowCount}`;
    const outEl = document.getElementById("inv-kpi-out-count");
    if (outEl) outEl.textContent = String(outCount);
    const untrackedEl = document.getElementById("inv-kpi-untracked-sub");
    if (untrackedEl) {
      untrackedEl.textContent =
        untrackedCount > 0
          ? `Без въведен брой: ${untrackedCount}`
          : "Всички артикули са преброени";
    }

    // Filter pill labels with live counts
    const filterCounts = {
      all: catalog.length,
      in_stock: inStockCount,
      low: lowCount,
      out: outCount,
      perfume: perfumeSkuCount,
      rug: rugSkuCount,
    };
    const filterLabels = {
      all: "Всички",
      in_stock: "В наличност",
      low: "На привършване",
      out: "Изчерпани (0)",
      perfume: "Парфюми",
      rug: "Килими",
    };
    document.querySelectorAll("[data-stock-filter]").forEach((btn) => {
      const key = btn.getAttribute("data-stock-filter");
      btn.classList.toggle("is-active", key === state.catalogFilter);
      btn.textContent = `${filterLabels[key] || key} (${filterCounts[key] ?? 0})`;
    });

    // Storefront display mode select
    const dispSel = document.getElementById("stock-display-mode-select");
    if (dispSel && state.catalogSettings?.stockDisplayMode) {
      dispSel.value = state.catalogSettings.stockDisplayMode;
    }

    // Dirty save banner
    const dirtyEntries = getDirtyStockEntries();
    const dirtyCount = Object.keys(dirtyEntries).length;
    const dirtyBar = document.getElementById("warehouse-dirty-bar");
    const dirtyMsg = document.getElementById("warehouse-dirty-msg");
    if (dirtyBar) {
      dirtyBar.style.display = dirtyCount > 0 ? "flex" : "none";
    }
    if (dirtyMsg) {
      dirtyMsg.textContent =
        dirtyCount === 1
          ? "Имате 1 незапазена промяна в склада"
          : `Имате ${dirtyCount} незапазени промени в склада`;
    }

    renderWarehouseNavBadge();
  }

  function updateCatalogRowStockDom(prodId) {
    const prod = getMergedCatalog().find((p) => p.id === prodId);
    if (!prod) return;
    const row = document.querySelector(`[data-catalog-row="${CSS.escape(prodId)}"]`);
    if (!row) return;

    const draftQty = getDraftStockQty(prod);
    const effInStock = draftQty !== null ? draftQty > 0 : prod.inStock;
    const dirty = isProductStockDirty(prod);
    const pill = getStockPillMeta(draftQty, effInStock);

    row.classList.toggle("is-stock-dirty", dirty);

    const pillEl = row.querySelector("[data-row-stock-pill]");
    if (pillEl) {
      pillEl.className = `status-pill ${pill.cls}`;
      pillEl.textContent = pill.label;
    }

    const valLine = row.querySelector("[data-row-stock-val]");
    if (valLine) {
      valLine.textContent =
        draftQty !== null
          ? `• Склад: ${formatEur(draftQty * Number(prod.priceEur || 0))}`
          : "";
    }

    const stepperWrap = row.querySelector(".warehouse-qty-control");
    if (stepperWrap) {
      stepperWrap.classList.toggle("is-dirty", dirty);
      stepperWrap.classList.toggle("is-zero", draftQty === 0 || !effInStock);
      stepperWrap.classList.toggle("is-low", pill.status === "low");
    }

    const inputEl = row.querySelector("[data-stock-input]");
    if (inputEl && document.activeElement !== inputEl) {
      inputEl.value = draftQty === null ? "" : String(draftQty);
    }

    const saveOneBtn = row.querySelector("[data-save-one-stock]");
    if (saveOneBtn) {
      saveOneBtn.style.display = dirty ? "inline-flex" : "none";
    }

    renderWarehouseSummaryAndChrome();
  }

  async function saveSingleProductStock(prodId) {
    const prod = getMergedCatalog().find((p) => p.id === prodId);
    if (!prod) return;
    const draftQty = getDraftStockQty(prod);
    const saveBtn = document.querySelector(
      `[data-save-one-stock="${CSS.escape(prodId)}"]`
    );
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.textContent = "...";
    }
    try {
      const patch = { stockQty: draftQty };
      if (draftQty === 0) patch.inStock = false;
      else if (draftQty !== null && draftQty > 0) patch.inStock = true;
      const res = await window.NurCloud.adminOverrideProduct(prodId, patch);
      state.productOverrides = res.productOverrides || state.productOverrides;
      state.customProducts = res.customProducts || state.customProducts;
      delete state.pendingStockEdits[prodId];
      renderCatalogAdmin();
      showToast(
        draftQty === null
          ? `${prod.name}: бройката е изчистена.`
          : draftQty === 0
          ? `${prod.name}: отбелязан Изчерпан (0 бр.).`
          : `${prod.name}: записани ${draftQty} бр. в склада.`
      );
    } catch (err) {
      showToast(err.message || "Грешка при запис на наличността.");
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = "✓ Запази";
      }
    }
  }

  async function saveAllPendingStockEdits() {
    const dirtyMap = getDirtyStockEntries();
    const keys = Object.keys(dirtyMap);
    if (keys.length === 0) return;

    const btn = document.getElementById("save-all-stock-btn");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Запазване...";
    }
    try {
      const res = await window.NurCloud.adminBatchUpdateStock(dirtyMap);
      state.productOverrides = res.productOverrides || state.productOverrides;
      state.customProducts = res.customProducts || state.customProducts;
      if (res.catalogSettings) state.catalogSettings = res.catalogSettings;
      for (const k of keys) delete state.pendingStockEdits[k];
      renderCatalogAdmin();
      showToast(
        keys.length === 1
          ? "Наличността в склада е запазена!"
          : `Запазени са наличностите за ${keys.length} артикула в склада!`
      );
    } catch (err) {
      showToast(err.message || "Грешка при запис на склада.");
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = "💾 Запази всички наличности";
      }
    }
  }

  function renderCatalogAdmin() {
    const listEl = document.getElementById("admin-catalog-list");
    if (!listEl) return;

    const allCatalog = getMergedCatalog().filter((p) => !p.hidden);
    renderWarehouseSummaryAndChrome();

    const filtered = getFilteredCatalogItems(allCatalog);

    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="admin-panel-card" style="text-align:center;padding:34px 20px;">
          <p style="font-family:var(--font-serif);font-size:23px;margin:0 0 6px;">Няма намерени артикули за този филтър</p>
          <p style="color:var(--ink-secondary);margin:0 0 14px;font-size:13.5px;">Променете филтъра или изчистете търсенето.</p>
          <button type="button" class="btn-secondary" data-clear-cat-filters="1">Покажи всички артикули</button>
        </div>
      `;
      return;
    }

    listEl.innerHTML = filtered
      .map((p) => {
        const draftQty = getDraftStockQty(p);
        const effInStock = draftQty !== null ? draftQty > 0 : p.inStock;
        const dirty = isProductStockDirty(p);
        const pill = getStockPillMeta(draftQty, effInStock);
        const stockValText =
          draftQty !== null
            ? `• Склад: ${formatEur(draftQty * Number(p.priceEur || 0))}`
            : "";

        return `
        <div class="admin-product-row ${dirty ? "is-stock-dirty" : ""}" data-catalog-row="${escapeHtml(p.id)}">
          <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" />
          <div class="admin-product-info">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:3px;">
              <strong style="font-size:15.5px;">${escapeHtml(p.name)}</strong>
              <span class="status-pill ${pill.cls}" data-row-stock-pill="1">
                ${escapeHtml(pill.label)}
              </span>
              ${
                p.isCustom
                  ? `<span style="font-size:11px;padding:2px 7px;border-radius:4px;background:var(--bg-travertine);font-weight:700;">Добавен от Админ</span>`
                  : ""
              }
            </div>
            <div style="font-size:12.5px;color:var(--ink-secondary);margin-bottom:4px;">
              ${escapeHtml(p.shortNotes)}
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:13.5px;font-weight:800;">
              <span>${formatEurBgn(p.priceEur)}</span>
              <span data-row-stock-val="1" style="font-size:12.5px;font-weight:700;color:var(--brass-dark);">${escapeHtml(
                stockValText
              )}</span>
            </div>
          </div>

          <div class="warehouse-qty-cell">
            <span class="warehouse-qty-label">В склада (бр.)</span>
            <div class="warehouse-qty-row">
              <div class="warehouse-qty-control ${dirty ? "is-dirty" : ""} ${
          draftQty === 0 || !effInStock ? "is-zero" : ""
        } ${pill.status === "low" ? "is-low" : ""}">
                <button
                  type="button"
                  class="warehouse-step-btn"
                  data-stock-dec="${escapeHtml(p.id)}"
                  aria-label="Намали бройката за ${escapeHtml(p.name)}"
                >−</button>
                <input
                  type="number"
                  min="0"
                  max="99999"
                  step="1"
                  inputmode="numeric"
                  class="warehouse-qty-input"
                  data-stock-input="${escapeHtml(p.id)}"
                  value="${draftQty === null ? "" : String(draftQty)}"
                  placeholder="—"
                  aria-label="Наличност в склада за ${escapeHtml(p.name)}"
                />
                <button
                  type="button"
                  class="warehouse-step-btn"
                  data-stock-inc="${escapeHtml(p.id)}"
                  aria-label="Увеличи бройката за ${escapeHtml(p.name)}"
                >+</button>
              </div>
              <button
                type="button"
                class="warehouse-row-save-btn"
                data-save-one-stock="${escapeHtml(p.id)}"
                style="display:${dirty ? "inline-flex" : "none"};"
              >
                ✓ Запази
              </button>
            </div>
          </div>

          <div class="admin-product-actions" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;">
            <button
              type="button"
              class="micro-action-btn"
              data-toggle-stock="${escapeHtml(p.id)}"
              data-next-stock="${effInStock ? "0" : "1"}"
            >
              ${effInStock ? "Отбележи Изчерпан" : "Пусни в наличност"}
            </button>
            <button type="button" class="micro-action-btn" data-edit-prod="${escapeHtml(p.id)}">
              Редактирай
            </button>
            ${
              p.isCustom
                ? `<button type="button" class="micro-action-btn" data-del-prod="${escapeHtml(p.id)}" style="color:var(--crimson-error);">Премахни</button>`
                : ""
            }
          </div>
        </div>
      `;
      })
      .join("");
  }

  function exportWarehouseCsv() {
    const catalog = getMergedCatalog().filter((p) => !p.hidden);
    if (catalog.length === 0) {
      showToast("Няма артикули за експортиране.");
      return;
    }

    const headers = [
      "Артикул",
      "Категория",
      "Статус",
      "В склада (бр.)",
      "Ед. цена EUR",
      "Ед. цена BGN",
      "Стойност в склада EUR",
      "Стойност в склада BGN",
    ];
    const csvEscape = (v) => {
      let s = String(v ?? "");
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
      return `"${s.replace(/"/g, '""')}"`;
    };

    const lines = [
      headers.map(csvEscape).join(","),
      ...catalog.map((p) => {
        const qty = getDraftStockQty(p);
        const effInStock = qty !== null ? qty > 0 : p.inStock;
        const pill = getStockPillMeta(qty, effInStock);
        const stockValEur = qty !== null ? qty * Number(p.priceEur || 0) : 0;
        return [
          p.name,
          p.type === "rug" ? "Килим" : "Муск парфюм",
          pill.label,
          qty === null ? "Не е въведен" : qty,
          Number(p.priceEur || 0).toFixed(2),
          toBgn(p.priceEur || 0),
          qty === null ? "" : stockValEur.toFixed(2),
          qty === null ? "" : toBgn(stockValEur),
        ]
          .map(csvEscape)
          .join(",");
      }),
    ];

    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nur-pazar-sklad-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("CSV файлът със складовите наличности е изтеглен!");
  }

  /* ==========================================================================
     Order Detail / Edit / Print / Manual Order Modals
     ========================================================================== */

  function openEditOrderModal(orderId) {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return;
    const cust = order.customer || {};

    openModal(`
      <button type="button" class="close-btn modal-close-floating" data-close-modal="1" aria-label="Затвори">✕</button>
      <div class="modal-padded">
        <span class="eyebrow-label" style="margin-bottom:4px;">Управление на пратка</span>
        <h2 style="font-family:var(--font-serif);font-size:28px;margin:0 0 14px;">
          Поръчка ${escapeHtml(order.orderNumber)}
        </h2>

        <form id="edit-order-form" style="display:grid;gap:12px;">
          <div class="form-row-2">
            <div>
              <label class="field-label" for="eo-status">Статус на поръчката</label>
              <select id="eo-status" class="form-select">
                <option value="new" ${order.status === "new" ? "selected" : ""}>Нова поръчка</option>
                <option value="confirmed" ${order.status === "confirmed" ? "selected" : ""}>Потвърдена</option>
                <option value="shipped" ${order.status === "shipped" ? "selected" : ""}>Изпратена</option>
                <option value="delivered" ${order.status === "delivered" ? "selected" : ""}>Доставена</option>
                <option value="cancelled" ${order.status === "cancelled" ? "selected" : ""}>Отказана</option>
              </select>
            </div>
            <div>
              <label class="field-label" for="eo-courier">Куриер</label>
              <select id="eo-courier" class="form-select">
                <option value="econt" ${order.courier === "econt" ? "selected" : ""}>Еконт</option>
                <option value="speedy" ${order.courier === "speedy" ? "selected" : ""}>Спиди</option>
                <option value="other" ${order.courier === "other" ? "selected" : ""}>Друг куриер</option>
              </select>
            </div>
          </div>

          <div>
            <label class="field-label" for="eo-tracking">Товарителница № (вижда се и от клиента в „Моите поръчки“)</label>
            <input type="text" id="eo-tracking" class="form-input" value="${escapeHtml(
              order.trackingNumber || ""
            )}" placeholder="напр. 10548291827" />
          </div>

          <div class="form-row-2">
            <div>
              <label class="field-label" for="eo-name">Име на получател</label>
              <input type="text" id="eo-name" class="form-input" value="${escapeHtml(cust.name)}" required />
            </div>
            <div>
              <label class="field-label" for="eo-phone">Телефон</label>
              <input type="text" id="eo-phone" class="form-input" value="${escapeHtml(cust.phone)}" required />
            </div>
          </div>

          <div class="form-row-2">
            <div>
              <label class="field-label" for="eo-city">Град / Село</label>
              <input type="text" id="eo-city" class="form-input" value="${escapeHtml(cust.city)}" required />
            </div>
            <div>
              <label class="field-label" for="eo-office">Офис на Еконт/Спиди или Адрес</label>
              <input type="text" id="eo-office" class="form-input" value="${escapeHtml(cust.office)}" required />
            </div>
          </div>

          <div>
            <label class="field-label" for="eo-admin-note">Вътрешна админ бележка (видима само за Вас)</label>
            <input type="text" id="eo-admin-note" class="form-input" value="${escapeHtml(
              order.adminNote || ""
            )}" placeholder="напр. Потвърдена по телефона, пращаме в понеделник..." />
          </div>

          <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;margin-top:6px;">
            <button type="button" class="btn-secondary" data-close-modal="1">Отказ</button>
            <button type="submit" class="btn-primary">Запази промените</button>
          </div>
        </form>
      </div>
    `);

    document.getElementById("edit-order-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const patch = {
          status: document.getElementById("eo-status").value,
          courier: document.getElementById("eo-courier").value,
          trackingNumber: document.getElementById("eo-tracking").value.trim(),
          customerName: document.getElementById("eo-name").value.trim(),
          customerPhone: document.getElementById("eo-phone").value.trim(),
          customerCity: document.getElementById("eo-city").value.trim(),
          customerOffice: document.getElementById("eo-office").value.trim(),
          adminNote: document.getElementById("eo-admin-note").value.trim(),
        };
        const res = await window.NurCloud.adminUpdateOrder(order.id, patch, order);
        closeModal();
        await loadBootstrap(false);
        showToast(
          `Поръчка ${order.orderNumber} е обновена.${formatStockAdjustSummary(res)}`
        );
      } catch (err) {
        showToast(err.message);
      }
    });
  }

  function printOrderPackingSlip(orderId) {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return;
    const cust = order.customer || {};
    const slip = document.getElementById("printable-slip-area");
    if (!slip) return;
    const discountEur = getOrderDiscountEur(order);

    slip.innerHTML = `
      <div style="border-bottom:2px solid #000;padding-bottom:12px;margin-bottom:18px;display:flex;justify-content:space-between;align-items:flex-end;">
        <div>
          <div style="font-size:24px;font-weight:700;letter-spacing:0.1em;">НУР ПАЗАР</div>
          <div style="font-size:12px;">Арабски Муск Парфюми за Мазане &amp; Кадифени Килими</div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:18px;font-weight:700;">Поръчка ${escapeHtml(order.orderNumber)}</div>
          <div style="font-size:12px;">Дата: ${escapeHtml(order.createdAt)}</div>
        </div>
      </div>

      <div style="margin-bottom:18px;font-family:sans-serif;font-size:14px;line-height:1.6;">
        <div><strong>Получател:</strong> ${escapeHtml(cust.name)}</div>
        <div><strong>Телефон:</strong> ${escapeHtml(cust.phone)}</div>
        <div><strong>Доставка (${escapeHtml(order.deliveryLabel)}):</strong> ${escapeHtml(cust.city)}, ${escapeHtml(cust.office)}</div>
        ${order.trackingNumber ? `<div><strong>Товарителница №:</strong> ${escapeHtml(order.trackingNumber)}</div>` : ""}
        ${cust.note ? `<div><strong>Бележка от клиента:</strong> ${escapeHtml(cust.note)}</div>` : ""}
      </div>

      <table style="width:100%;border-collapse:collapse;font-family:sans-serif;font-size:14px;margin-bottom:18px;">
        <thead>
          <tr style="border-bottom:1px solid #000;text-align:left;">
            <th style="padding:8px 4px;">Артикул</th>
            <th style="padding:8px 4px;text-align:center;">Брой</th>
            <th style="padding:8px 4px;text-align:right;">Ед. цена</th>
            <th style="padding:8px 4px;text-align:right;">Общо</th>
          </tr>
        </thead>
        <tbody>
          ${(order.items || [])
            .map(
              (i) => `
            <tr style="border-bottom:1px solid #ddd;">
              <td style="padding:8px 4px;">${escapeHtml(i.name)}</td>
              <td style="padding:8px 4px;text-align:center;">${Number(i.qty)}</td>
              <td style="padding:8px 4px;text-align:right;">${formatEur(i.priceEur)}</td>
              <td style="padding:8px 4px;text-align:right;">${formatEurBgn(i.priceEur * i.qty)}</td>
            </tr>
          `
            )
            .join("")}
          ${
            discountEur > 0
              ? `
            <tr style="border-bottom:1px solid #000;font-weight:700;">
              <td colspan="3" style="padding:8px 4px;text-align:right;">Отстъпка за повече продукти (−2 € за всеки следващ):</td>
              <td style="padding:8px 4px;text-align:right;">−${formatEurBgn(discountEur)}</td>
            </tr>
          `
              : ""
          }
        </tbody>
      </table>

      <div style="text-align:right;font-family:sans-serif;font-size:16px;font-weight:700;">
        Наложен платеж (с опция Преглед): ${formatEurBgn(order.subtotalEur)} + куриерска доставка
      </div>
    `;

    window.print();
  }

  function openManualOrderModal() {
    const catalog = getMergedCatalog().filter((p) => !p.hidden);

    openModal(`
      <button type="button" class="close-btn modal-close-floating" data-close-modal="1" aria-label="Затвори">✕</button>
      <div class="modal-padded">
        <span class="eyebrow-label" style="margin-bottom:4px;">Телефонна / Viber заявка</span>
        <h2 style="font-family:var(--font-serif);font-size:28px;margin:0 0 14px;">
          Запиши нова поръчка ръчно
        </h2>

        <form id="manual-order-form" style="display:grid;gap:12px;">
          <div class="form-row-2">
            <div>
              <label class="field-label" for="mo-name">Име и фамилия *</label>
              <input type="text" id="mo-name" class="form-input" placeholder="Иван Петров" required />
            </div>
            <div>
              <label class="field-label" for="mo-phone">Телефон *</label>
              <input type="tel" id="mo-phone" class="form-input" placeholder="0888 123 456" required />
            </div>
          </div>

          <div class="form-row-2">
            <div>
              <label class="field-label" for="mo-city">Град / Село *</label>
              <input type="text" id="mo-city" class="form-input" placeholder="гр. София" required />
            </div>
            <div>
              <label class="field-label" for="mo-office">Офис на Еконт / Спиди или Адрес *</label>
              <input type="text" id="mo-office" class="form-input" placeholder="Офис Еконт Център" required />
            </div>
          </div>

          <div>
            <label class="field-label">Избери количества артикули * (автоматично −2 € за всеки следващ бр.)</label>
            <div style="max-height:220px;overflow-y:auto;border:1px solid var(--line-subtle);border-radius:6px;padding:8px 12px;background:var(--bg-alabaster);display:grid;gap:8px;">
              ${catalog
                .map((p, idx) => {
                  const stockNote =
                    p.stockQty !== null
                      ? p.stockQty === 0
                        ? `<span style="color:var(--crimson-error);font-weight:700;font-size:11.5px;">• Изчерпан (0 бр.)</span>`
                        : `<span style="color:var(--olive-success);font-weight:700;font-size:11.5px;">• В склада: ${p.stockQty} бр.</span>`
                      : !p.inStock
                      ? `<span style="color:var(--crimson-error);font-weight:700;font-size:11.5px;">• Изчерпан</span>`
                      : "";
                  const isOut = p.stockQty === 0 || !p.inStock;
                  const maxQty = isOut ? 0 : p.stockQty !== null && p.stockQty > 0 ? p.stockQty : 99;
                  const defaultVal = idx === 0 && !isOut ? "1" : "0";
                  return `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:13px;">
                  <span>${escapeHtml(p.name)} <strong>(${formatEur(p.priceEur)})</strong> ${stockNote}</span>
                  <input
                    type="number"
                    min="0"
                    max="${maxQty}"
                    value="${defaultVal}"
                    ${isOut ? "disabled" : ""}
                    data-mo-prod="${escapeHtml(p.id)}"
                    class="form-input"
                    style="width:70px;padding:5px 8px;text-align:center;"
                  />
                </div>
              `;
                })
                .join("")}
            </div>
          </div>

          <div>
            <label class="field-label" for="mo-note">Бележка (по избор)</label>
            <input type="text" id="mo-note" class="form-input" placeholder="Приета по телефона / Viber..." />
          </div>

          <div style="display:flex;gap:10px;justify-content:flex-end;">
            <button type="button" class="btn-secondary" data-close-modal="1">Отказ</button>
            <button type="submit" class="btn-primary">Запиши поръчката</button>
          </div>
        </form>
      </div>
    `);

    document.getElementById("manual-order-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const items = [];
      document.querySelectorAll("[data-mo-prod]").forEach((inp) => {
        const qty = Number(inp.value || 0);
        if (qty > 0) {
          const prod = catalog.find((p) => p.id === inp.getAttribute("data-mo-prod"));
          if (prod) {
            items.push({
              productId: prod.id,
              name: prod.name,
              subtitle: prod.subtitle || "",
              image: prod.image,
              priceEur: prod.priceEur,
              qty,
            });
          }
        }
      });

      if (items.length === 0) {
        showToast("Моля, изберете поне 1 артикул.");
        return;
      }

      try {
        await window.NurCloud.createCustomerOrder(
          {
            deliveryMethod: "econt_office",
            deliveryLabel: "До офис на Еконт / Спиди",
            customer: {
              name: document.getElementById("mo-name").value.trim(),
              phone: document.getElementById("mo-phone").value.trim(),
              city: document.getElementById("mo-city").value.trim(),
              office: document.getElementById("mo-office").value.trim(),
              note: document.getElementById("mo-note").value.trim(),
            },
            items,
          },
          "admin_manual"
        );
        closeModal();
        await loadBootstrap(false);
        showToast("Поръчката е записана успешно и складът е обновен!");
      } catch (err) {
        showToast(err.message);
      }
    });
  }

  async function createSampleTestOrder() {
    try {
      await window.NurCloud.createCustomerOrder(
        {
          deliveryMethod: "econt_office",
          deliveryLabel: "До офис на Еконт / Спиди",
          customer: {
            name: "Тестова Поръчка (Демо)",
            phone: "0888 000 000",
            city: "гр. София",
            office: "Офис Еконт Център",
            note: "Пробна поръчка — можете да я изтриете с бутона Изтрий.",
          },
          items: [
            {
              productId: "al-rehab-choco-musk",
              name: "Al-Rehab Choco Musk (Шоко Муск)",
              subtitle: "6 ml рол-он шишенце • 0% Алкохол",
              image: "images/choco-musk.jpg?v=3",
              priceEur: 9,
              qty: 2,
            },
          ],
        },
        "admin_demo"
      );
      await loadBootstrap(false);
      showToast("Пробната поръчка е създадена!");
    } catch (err) {
      showToast(err.message);
    }
  }

  /* ==========================================================================
     Product Add / Edit Modals & Image Compression
     ========================================================================== */

  function resizeUploadedImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxW = 640;
          const scale = img.width > maxW ? maxW / img.width : 1;
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.78));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function openAddCustomProductModal() {
    openModal(`
      <button type="button" class="close-btn modal-close-floating" data-close-modal="1" aria-label="Затвори">✕</button>
      <div class="modal-padded">
        <span class="eyebrow-label" style="margin-bottom:4px;">Нов артикул за всички посетители</span>
        <h2 style="font-family:var(--font-serif);font-size:28px;margin:0 0 14px;">
          Добави Парфюм или Килим в Магазина
        </h2>

        <form id="admin-new-prod-form" style="display:grid;gap:12px;">
          <div class="form-row-2">
            <div>
              <label class="field-label" for="np-type">Категория</label>
              <select id="np-type" class="form-select">
                <option value="perfume">Муск парфюм за мазане (9 €)</option>
                <option value="rug">Кадифен килим (14 €)</option>
              </select>
            </div>
            <div>
              <label class="field-label" for="np-price">Цена в евро (€) *</label>
              <input type="number" id="np-price" class="form-input" value="9" min="1" step="0.5" required />
            </div>
          </div>

          <div class="form-row-2">
            <div>
              <label class="field-label" for="np-name">Име на продукта *</label>
              <input type="text" id="np-name" class="form-input" placeholder="напр. Al-Rehab White Musk 6 ml" required />
            </div>
            <div>
              <label class="field-label" for="np-stock-qty">Наличност в склада (бр.)</label>
              <input type="number" id="np-stock-qty" class="form-input" min="0" max="99999" step="1" placeholder="напр. 10 (по избор)" />
            </div>
          </div>

          <div>
            <label class="field-label" for="np-notes">Кратко описание / ароматни нотки *</label>
            <input type="text" id="np-notes" class="form-input" placeholder="Чист бял мускус за мазане, 0% алкохол" required />
          </div>

          <div class="form-row-2">
            <div>
              <label class="field-label" for="np-file">Снимка от телефона / компютъра</label>
              <input type="file" id="np-file" class="form-input" accept="image/*" />
            </div>
            <div>
              <label class="field-label" for="np-preset">Или студийна снимка</label>
              <select id="np-preset" class="form-select">
                <option value="images/choco-musk.jpg?v=3">Al-Rehab Choco Musk</option>
                <option value="images/musk-al-madinah.jpg?v=3">Al-Rehab Musk Al Madinah</option>
                <option value="images/white-musk.jpg?v=3">Al-Rehab White Musk</option>
                <option value="images/zahrat-hawaii.jpg?v=3">Al-Rehab Zahrat Hawaii</option>
                <option value="images/diala.jpg?v=3">Al-Rehab Diala</option>
                <option value="images/strovolos.jpg?v=3">Al-Rehab Strovolos</option>
                <option value="images/diwan.jpg?v=3">Al-Rehab Diwan</option>
                <option value="images/al-rehab-blue.jpg?v=3">Al-Rehab Blue</option>
                <option value="images/rug-real-main.jpg?v=3">Кремав кадифен килим</option>
              </select>
            </div>
          </div>

          <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:4px;">
            <button type="button" class="btn-secondary" data-close-modal="1">Отказ</button>
            <button type="submit" class="btn-primary">Публикувай в магазина</button>
          </div>
        </form>
      </div>
    `);

    const typeSel = document.getElementById("np-type");
    const priceInp = document.getElementById("np-price");
    typeSel?.addEventListener("change", () => {
      if (priceInp) priceInp.value = typeSel.value === "rug" ? "14" : "9";
    });

    document.getElementById("admin-new-prod-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      let image = document.getElementById("np-preset").value;
      const file = document.getElementById("np-file")?.files?.[0];
      if (file) {
        try {
          image = await resizeUploadedImage(file);
        } catch {
          // fallback
        }
      }
      const rawQty = document.getElementById("np-stock-qty")?.value;
      const stockQty = normalizeStockQty(rawQty);
      try {
        const res = await window.NurCloud.adminSaveProduct({
          type: document.getElementById("np-type").value,
          priceEur: Number(document.getElementById("np-price").value) || 9,
          name: document.getElementById("np-name").value.trim(),
          shortNotes: document.getElementById("np-notes").value.trim(),
          image,
          stockQty,
          inStock: stockQty !== null ? stockQty > 0 : true,
        });
        state.customProducts = res.customProducts || state.customProducts;
        state.productOverrides = res.productOverrides || state.productOverrides;
        closeModal();
        renderCatalogAdmin();
        showToast("Новият артикул е публикуван в магазина!");
      } catch (err) {
        showToast(err.message);
      }
    });
  }

  function openEditProductModal(productId) {
    const prod = getMergedCatalog().find((p) => p.id === productId);
    if (!prod) return;
    const draftQty = getDraftStockQty(prod);
    const effInStock = draftQty !== null ? draftQty > 0 : prod.inStock;

    openModal(`
      <button type="button" class="close-btn modal-close-floating" data-close-modal="1" aria-label="Затвори">✕</button>
      <div class="modal-padded">
        <span class="eyebrow-label" style="margin-bottom:4px;">Редакция на артикул &amp; склад</span>
        <h2 style="font-family:var(--font-serif);font-size:27px;margin:0 0 14px;">
          ${escapeHtml(prod.name)}
        </h2>

        <form id="edit-prod-form" style="display:grid;gap:12px;">
          <div>
            <label class="field-label" for="ep-name">Име на артикула *</label>
            <input type="text" id="ep-name" class="form-input" value="${escapeHtml(prod.name)}" required />
          </div>
          <div class="form-row-2">
            <div>
              <label class="field-label" for="ep-price">Цена в евро (€) *</label>
              <input type="number" id="ep-price" class="form-input" value="${Number(prod.priceEur)}" min="1" step="0.5" required />
            </div>
            <div>
              <label class="field-label" for="ep-stock-qty">Количество в склада (бр.)</label>
              <input
                type="number"
                id="ep-stock-qty"
                class="form-input"
                min="0"
                max="99999"
                step="1"
                value="${draftQty === null ? "" : String(draftQty)}"
                placeholder="оставете празно без бройка"
              />
            </div>
          </div>
          <div>
            <label class="field-label" for="ep-stock">Статус на наличност</label>
            <select id="ep-stock" class="form-select">
              <option value="1" ${effInStock ? "selected" : ""}>В наличност</option>
              <option value="0" ${!effInStock ? "selected" : ""}>Изчерпан (0 бр.)</option>
            </select>
          </div>
          <div>
            <label class="field-label" for="ep-notes">Кратко описание / нотки *</label>
            <input type="text" id="ep-notes" class="form-input" value="${escapeHtml(prod.shortNotes)}" required />
          </div>
          <div style="display:flex;gap:10px;justify-content:flex-end;">
            <button type="button" class="btn-secondary" data-close-modal="1">Отказ</button>
            <button type="submit" class="btn-primary">Запази</button>
          </div>
        </form>
      </div>
    `);

    const qtyInp = document.getElementById("ep-stock-qty");
    const statusSel = document.getElementById("ep-stock");
    qtyInp?.addEventListener("input", () => {
      const q = normalizeStockQty(qtyInp.value);
      if (statusSel) {
        if (q === 0) statusSel.value = "0";
        else if (q !== null && q > 0) statusSel.value = "1";
      }
    });
    statusSel?.addEventListener("change", () => {
      if (!qtyInp) return;
      if (statusSel.value === "0") {
        qtyInp.value = "0";
      } else if (normalizeStockQty(qtyInp.value) === 0) {
        qtyInp.value = "1";
      }
    });

    document.getElementById("edit-prod-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const rawQty = qtyInp ? qtyInp.value : "";
      const stockQty = normalizeStockQty(rawQty);
      const selectedInStock = statusSel ? statusSel.value === "1" : true;
      const finalInStock = stockQty !== null ? stockQty > 0 : selectedInStock;
      try {
        const res = await window.NurCloud.adminOverrideProduct(prod.id, {
          name: document.getElementById("ep-name").value.trim(),
          priceEur: Number(document.getElementById("ep-price").value),
          stockQty,
          inStock: finalInStock,
          shortNotes: document.getElementById("ep-notes").value.trim(),
        });
        state.productOverrides = res.productOverrides || state.productOverrides;
        state.customProducts = res.customProducts || state.customProducts;
        delete state.pendingStockEdits[prod.id];
        closeModal();
        renderCatalogAdmin();
        showToast("Промените по артикула и склада са запазени!");
      } catch (err) {
        showToast(err.message);
      }
    });
  }

  /* ==========================================================================
     CSV Export (Excel UTF-8 BOM Friendly)
     ========================================================================== */

  function exportOrdersCsv() {
    const rows = getFilteredOrders();
    if (rows.length === 0) {
      showToast("Няма поръчки за експортиране.");
      return;
    }

    const headers = [
      "Номер поръчка",
      "Дата",
      "Статус",
      "Източник",
      "Кампания",
      "Клиент",
      "Телефон",
      "Доставка",
      "Град/Село",
      "Офис/Адрес",
      "Артикули",
      "Сума EUR",
      "Сума BGN",
      "Товарителница",
      "Бележка клиент",
      "Админ бележка",
    ];

    const csvEscape = (v) => {
      let s = String(v ?? "");
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
      return `"${s.replace(/"/g, '""')}"`;
    };

    const lines = [
      headers.map(csvEscape).join(","),
      ...rows.map((o) => {
        const cust = o.customer || {};
        const tr = o.traffic || {};
        const itemsStr = (o.items || []).map((i) => `${i.name} x${i.qty}`).join("; ");
        return [
          o.orderNumber,
          o.createdAt,
          (STATUS_META[o.status] || STATUS_META.new).label,
          tr.src || (isOrderFromTikTok(o) ? "TikTok" : "Директно"),
          tr.campaign || "",
          cust.name,
          cust.phone,
          o.deliveryLabel,
          cust.city,
          cust.office,
          itemsStr,
          Number(o.subtotalEur || 0).toFixed(2),
          toBgn(o.subtotalEur || 0),
          o.trackingNumber || "",
          cust.note || "",
          o.adminNote || "",
        ]
          .map(csvEscape)
          .join(",");
      }),
    ];

    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nur-pazar-poruchki-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("CSV файлът с поръчките е изтеглен!");
  }

  /* ==========================================================================
     Cookieless Visitors & Views Dashboard Rendering & CSV Export
     ========================================================================== */

  function formatRelativeBg(tsMs) {
    const diffSec = Math.max(0, Math.floor((Date.now() - Number(tsMs || 0)) / 1000));
    if (diffSec < 45) return "току-що";
    const mins = Math.floor(diffSec / 60);
    if (mins < 60) return `преди ${mins} мин.`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `преди ${hrs} ч.`;
    const days = Math.floor(hrs / 24);
    if (days < 30) return `преди ${days} д.`;
    const months = Math.floor(days / 30);
    return `преди ${months} мес.`;
  }

  function getSourceBadgeCls(src) {
    const low = String(src || "").toLowerCase();
    if (low.includes("tiktok")) return "src-tiktok";
    if (low.includes("instagram")) return "src-instagram";
    if (low.includes("facebook")) return "src-facebook";
    if (low.includes("google")) return "src-google";
    return "";
  }

  function getDeviceIcon(dev) {
    if (dev === "desktop") return "💻";
    if (dev === "tablet") return "📟";
    return "📱";
  }

  function getVisitsByPeriod(periodKey) {
    if (periodKey === "hidden") return state.hiddenVisits || [];
    const a = state.visitorAnalytics;
    if (!a || periodKey === "all") return state.visits;
    const fs = a.filterSets || {};
    if (periodKey === "today") {
      return state.visits.filter((v) => v.ymd === fs.todayYmd);
    }
    if (periodKey === "week") {
      const s = new Set(fs.last7 || []);
      return state.visits.filter((v) => s.has(v.ymd));
    }
    if (periodKey === "month") {
      const s = new Set(fs.last30 || []);
      return state.visits.filter((v) => s.has(v.ymd));
    }
    if (periodKey === "year") {
      const s = new Set(fs.last365 || []);
      return state.visits.filter((v) => s.has(v.ymd));
    }
    return state.visits;
  }

  function getFilteredVisits() {
    const base = getVisitsByPeriod(state.visitorPeriodFilter);
    const q = state.visitorSearchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter((v) => {
      const hay = `${v.dt} ${v.tm} ${v.vid} ${v.ci} ${v.rg} ${v.cn} ${v.cc} ${v.isp} ${v.ip} ${v.src} ${v.ref} ${v.os} ${v.br} ${v.scr} ${v.pg}`.toLowerCase();
      return hay.includes(q);
    });
  }

  function isVidBlocked(vid) {
    if (!vid) return false;
    return (state.blockedDevices || []).some((b) => b.vid === vid);
  }

  function renderOwnerDeviceControlBar() {
    const box = document.getElementById("owner-device-control-box");
    if (!box) return;

    const prof = state.currentDeviceProfile;
    if (!prof) {
      box.innerHTML = `
        <div class="owner-device-info">
          <div class="owner-device-title">📱 Проверка на Вашето текущо устройство...</div>
          <div class="owner-device-sub">Зареждане на локация и идентификатор без бисквитки.</div>
        </div>
      `;
      return;
    }

    const localOwnerOv = window.NurCloud?.getLocalOwnerCityOverride?.();
    const ov =
      (prof.ip && state.cityOverrides && state.cityOverrides[prof.ip]) ||
      (prof.vid && state.cityOverridesByVid && state.cityOverridesByVid[prof.vid]) ||
      (prof.networkVid && state.cityOverridesByVid && state.cityOverridesByVid[prof.networkVid]) ||
      (prof.ipSubnet && state.cityOverridesBySubnet && state.cityOverridesBySubnet[prof.ipSubnet]) ||
      localOwnerOv ||
      null;
    const effectiveCity = (ov && ov.ci) || prof.ci || "Варна";
    const effectiveCountry = (ov && ov.cn) || prof.cn || "България";
    const effectiveFlag = (ov && ov.flag) || prof.flag || "🇧🇬";
    const localBlocked = Boolean(window.NurCloud?.isLocalOwnerDeviceBlocked?.());
    const cloudBlocked = isVidBlocked(prof.vid) || isVidBlocked(prof.networkVid);
    const isBlocked = localBlocked || cloudBlocked;

    box.classList.toggle("is-blocked", isBlocked);

    const statusBadge = isBlocked
      ? `<span class="status-pill st-cancelled" style="text-transform:none;">🚫 Скрито (не се вижда и не брои гледания)</span>`
      : `<span class="status-pill st-delivered" style="text-transform:none;">● Видимо (записва се при влизане)</span>`;

    const quickVarnaBtn =
      effectiveCity !== "Варна"
        ? `<button type="button" class="btn-secondary" id="pin-my-wifi-varna-btn" style="min-height:36px;padding:0 12px;font-size:12.5px;">
             📍 Задай град: Варна
           </button>`
        : "";

    const remainingYambolVisits =
      effectiveCity === "Варна"
        ? (state.visits || []).filter((v) => v.ci === "Ямбол")
        : [];
    const fixYambolBtn =
      remainingYambolVisits.length > 0
        ? `<button type="button" class="btn-secondary" id="fix-legacy-yambol-btn" style="min-height:36px;padding:0 12px;font-size:12.5px;" title="Обнови старите тестови влизания от друг мобилен/Wi-Fi IP, записани от оператора като Ямбол">
             📍 Поправи „Ямбол“ → „Варна“ (${remainingYambolVisits.length})
           </button>`
        : "";

    const ispCorrectionNote =
      prof.rawGeoCi && prof.rawGeoCi !== effectiveCity
        ? ` <span style="font-size:11.5px;color:var(--olive-success);">(ISP шлюз ${escapeHtml(
            prof.rawGeoCi
          )} → коригиран на ${escapeHtml(effectiveCity)})</span>`
        : "";

    box.innerHTML = `
      <div class="owner-device-info">
        <div class="owner-device-title">
          <span>${getDeviceIcon(prof.dev)} Моето устройство (#${escapeHtml(prof.vid)})</span>
          ${statusBadge}
        </div>
        <div class="owner-device-sub">
          Текущ Wi-Fi / Мрежа: <strong>${escapeHtml(effectiveFlag)} ${escapeHtml(
      effectiveCity
    )}, ${escapeHtml(effectiveCountry)}</strong>${ispCorrectionNote}
          ${prof.isp ? ` • ${escapeHtml(prof.isp)}` : ""}
          ${prof.ip ? ` • IP: ${escapeHtml(prof.ip)}` : ""}
        </div>
      </div>

      <div class="owner-device-actions">
        ${quickVarnaBtn}
        ${fixYambolBtn}
        <button type="button" class="micro-action-btn" id="detect-my-gps-city-btn" style="height:36px;padding:0 11px;font-size:12px;" title="Засечи реалния ми град чрез GPS координати в браузъра">
          📡 GPS град
        </button>
        <button type="button" class="micro-action-btn" id="edit-my-wifi-city-btn" style="height:36px;padding:0 11px;font-size:12px;">
          📍 Смени моя град
        </button>
        <button
          type="button"
          class="${isBlocked ? "btn-secondary" : "btn-primary"}"
          id="toggle-block-my-device-btn"
          style="min-height:36px;padding:0 14px;font-size:12.5px;"
        >
          ${isBlocked ? "✓ Отблокирай моя телефон" : "🚫 Блокирай моя телефон"}
        </button>
      </div>
    `;
  }

  function openCityOverrideModal({
    ip,
    ipSubnet = "",
    vid,
    altVids = [],
    isThisDevice = false,
    currentCity,
    currentCountry = "България",
    currentCc = "BG",
  }) {
    const suggested =
      currentCity && currentCity !== "София" && !(isThisDevice && currentCity === "Ямбол")
        ? currentCity
        : "Варна";
    const presetCities = ["Варна", "София", "Пловдив", "Бургас", "Русе", "Шумен", "Стара Загора", "Кърджали"];

    openModal(`
      <button type="button" class="close-btn modal-close-floating" data-close-modal="1" aria-label="Затвори">✕</button>
      <div class="modal-padded">
        <span class="eyebrow-label" style="margin-bottom:4px;">Точна локация за Wi-Fi мрежа / мобилен оператор / устройство</span>
        <h2 style="font-family:var(--font-serif);font-size:27px;margin:0 0 8px;">
          Задай точен град за #${escapeHtml(vid || "")}
        </h2>
        <p style="font-size:13.5px;color:var(--ink-secondary);margin:0 0 14px;">
          Българските оператори (Vivacom / A1 / Yettel) често маршрутизират мобилни и Wi-Fi IP адреси през шлюзове в други градове (напр. Ямбол или София). Задайте реалния град (напр. <strong>Варна</strong>) за всички минали и бъдещи влизания.
        </p>

        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;align-items:center;">
          ${presetCities
            .map(
              (c) =>
                `<button type="button" class="micro-action-btn" data-city-preset="${escapeHtml(
                  c
                )}" style="font-weight:700;">${escapeHtml(c)}</button>`
            )
            .join("")}
          ${
            isThisDevice
              ? `<button type="button" class="micro-action-btn" id="modal-gps-detect-btn" style="font-weight:700;border-color:var(--gold-accent);">📡 Засечи с GPS</button>`
              : ""
          }
        </div>

        <form id="city-override-form" style="display:grid;gap:12px;">
          <div>
            <label class="field-label" for="co-city-inp">Град *</label>
            <input type="text" id="co-city-inp" class="form-input" value="${escapeHtml(
              suggested
            )}" placeholder="напр. Варна" required />
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--ink-secondary);cursor:pointer;">
            <input type="checkbox" id="co-match-subnet" ${isThisDevice ? "checked" : ""} />
            <span>Приложи и за динамични IP адреси в същата подмрежа (/24 Wi-Fi / мобилен пул)</span>
          </label>
          <div style="font-size:12px;color:var(--ink-muted);">
            Обвързва се криптирано с ${ip ? `IP: <strong>${escapeHtml(ip)}</strong> и ` : ""}Устройство <strong>#${escapeHtml(
      vid
    )}</strong>.
          </div>
          <div style="display:flex;gap:10px;justify-content:flex-end;">
            <button type="button" class="btn-secondary" data-close-modal="1">Отказ</button>
            <button type="submit" class="btn-primary">Запази града</button>
          </div>
        </form>
      </div>
    `);

    document.querySelectorAll("[data-city-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const inp = document.getElementById("co-city-inp");
        if (inp) inp.value = btn.getAttribute("data-city-preset") || "Варна";
      });
    });

    document.getElementById("modal-gps-detect-btn")?.addEventListener("click", async () => {
      const btn = document.getElementById("modal-gps-detect-btn");
      if (btn) btn.textContent = "📡 Засичане...";
      try {
        const gps = await window.NurCloud.detectExactCityViaBrowserGps();
        const inp = document.getElementById("co-city-inp");
        if (inp && gps && gps.ci) {
          inp.value = gps.ci;
          showToast(`GPS засече: ${gps.ci}! Натиснете „Запази града“.`);
        }
      } catch (err) {
        showToast(err.message || "Неуспешно GPS засичане.");
      } finally {
        if (btn) btn.textContent = "📡 Засечи с GPS";
      }
    });

    document.getElementById("city-override-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const newCity = (document.getElementById("co-city-inp")?.value || "").trim();
      const matchSubnet = Boolean(document.getElementById("co-match-subnet")?.checked);
      if (!newCity) return;
      try {
        await window.NurCloud.adminSetVisitorCityOverride({
          ip,
          ipSubnet,
          vid,
          altVids,
          matchSubnet,
          isThisDevice,
          manual: true,
          city: newCity,
          countryCode: currentCc || "BG",
          countryName: currentCountry || "България",
        });
        if (isThisDevice) {
          await ensureCurrentDeviceProfile(true);
        }
        closeModal();
        await loadVisitorsData(false);
        showToast(`Локацията е обновена на: ${newCity}!`);
      } catch (err) {
        showToast(err.message || "Грешка при запис на града.");
      }
    });
  }

  function renderVisitorsDashboard() {
    renderKpis();
    const a = state.visitorAnalytics;
    const todayEl = document.getElementById("vis-kpi-today");
    if (!todayEl) return;

    renderOwnerDeviceControlBar();

    const todayViews = a ? a.todayViews || 0 : 0;
    const todayUnique = a ? a.todayUnique || 0 : 0;
    const weekViews = a ? a.weekViews || 0 : 0;
    const calWeekViews = a ? a.calWeekViews || 0 : 0;
    const weekUnique = a ? a.weekUnique || 0 : 0;
    const monthViews = a ? a.monthViews || 0 : 0;
    const calMonthViews = a ? a.calMonthViews || 0 : 0;
    const monthUnique = a ? a.monthUnique || 0 : 0;
    const yearViews = a ? a.yearViews || 0 : 0;
    const calYearViews = a ? a.calYearViews || 0 : 0;
    const yearUnique = a ? a.yearUnique || 0 : 0;
    const totalViews = a ? a.totalViews || 0 : 0;
    const totalUnique = a ? a.totalUnique || 0 : 0;
    const curYr = a && a.currentYear ? a.currentYear : new Date().getFullYear();

    todayEl.textContent = String(todayViews);
    document.getElementById("vis-kpi-today-sub").textContent = `Уникални днес: ${todayUnique}`;

    document.getElementById("vis-kpi-week").textContent = String(weekViews);
    document.getElementById("vis-kpi-week-sub").textContent = `Уникални: ${weekUnique} • Тази седм.: ${calWeekViews}`;

    document.getElementById("vis-kpi-month").textContent = String(monthViews);
    document.getElementById("vis-kpi-month-sub").textContent = `Уникални: ${monthUnique} • Този месец: ${calMonthViews}`;

    document.getElementById("vis-kpi-year").textContent = String(yearViews);
    document.getElementById("vis-kpi-year-sub").textContent = `Уникални: ${yearUnique} • За ${curYr} г.: ${calYearViews}`;

    document.getElementById("vis-kpi-total").textContent = String(totalViews);
    document.getElementById("vis-kpi-total-sub").textContent = `Общо уникални: ${totalUnique}`;

    renderVisitorsChart();
    renderVisitorsBreakdowns();
    renderVisitorsPeriodPills();
    renderVisitorsList();
  }

  function renderVisitorsChart() {
    const chartEl = document.getElementById("visitors-bar-chart");
    if (!chartEl) return;

    document.querySelectorAll("[data-vis-chart]").forEach((btn) => {
      btn.classList.toggle(
        "is-active",
        btn.getAttribute("data-vis-chart") === state.visitorChartRange
      );
    });

    const series =
      (state.visitorAnalytics &&
        state.visitorAnalytics.charts &&
        state.visitorAnalytics.charts[state.visitorChartRange]) ||
      [];

    if (series.length === 0) {
      chartEl.innerHTML = `<div style="margin:auto;font-size:13px;color:var(--ink-muted);">Зареждане на графиката...</div>`;
      return;
    }

    const maxCount = Math.max(1, ...series.map((pt) => Number(pt.count || 0)));
    const isDense = series.length >= 20;

    chartEl.innerHTML = series
      .map((pt, idx) => {
        const cnt = Number(pt.count || 0);
        const heightPct = cnt > 0 ? Math.max(7, Math.round((cnt / maxCount) * 100)) : 2;
        const hideMobileLbl =
          isDense && idx % (series.length >= 28 ? 5 : 3) !== 0 && idx !== series.length - 1;
        return `
          <div class="vis-bar-col" title="${escapeHtml(pt.label)} — ${cnt} гледания">
            <span class="vis-bar-count">${cnt > 0 ? cnt : ""}</span>
            <div class="vis-bar-track">
              <div
                class="vis-bar-fill ${cnt > 0 ? "has-views" : ""}"
                style="height:${heightPct}%;"
              ></div>
            </div>
            <span class="vis-bar-lbl ${hideMobileLbl ? "is-dense-hide" : ""}">${escapeHtml(
          pt.shortLabel
        )}</span>
          </div>
        `;
      })
      .join("");
  }

  function renderVisitorsBreakdowns() {
    const locEl = document.getElementById("visitors-top-locations");
    const srcEl = document.getElementById("visitors-top-sources");
    const devEl = document.getElementById("visitors-device-split");
    if (!locEl || !srcEl || !devEl) return;

    const a = state.visitorAnalytics;
    const locs = (a && a.topLocations) || [];
    const srcs = (a && a.topSources) || [];
    const devs = (a && a.deviceCounts) || { mobile: 0, desktop: 0, tablet: 0 };

    if (locs.length === 0) {
      locEl.innerHTML = `<p style="font-size:13px;color:var(--ink-muted);margin:0;">Все още няма записани локации.</p>`;
    } else {
      locEl.innerHTML = locs
        .map(
          (item) => `
          <div class="vis-rank-item">
            <div class="vis-rank-top">
              <span class="vis-rank-name" title="${escapeHtml(item.label)}">${escapeHtml(
            item.label
          )}</span>
              <span class="vis-rank-val">${item.count} (${item.pct}%)</span>
            </div>
            <div class="vis-rank-bar">
              <div class="vis-rank-bar-fill" style="width:${Math.max(4, item.pct)}%;"></div>
            </div>
          </div>
        `
        )
        .join("");
    }

    if (srcs.length === 0) {
      srcEl.innerHTML = `<p style="font-size:13px;color:var(--ink-muted);margin:0;">Все още няма данни за източници.</p>`;
    } else {
      srcEl.innerHTML = srcs
        .map(
          (item) => `
          <div class="vis-rank-item">
            <div class="vis-rank-top">
              <span class="vis-rank-name">${escapeHtml(item.label)}</span>
              <span class="vis-rank-val">${item.count} (${item.pct}%)</span>
            </div>
            <div class="vis-rank-bar">
              <div class="vis-rank-bar-fill" style="width:${Math.max(4, item.pct)}%;"></div>
            </div>
          </div>
        `
        )
        .join("");
    }

    devEl.innerHTML = `
      <span class="vis-device-chip">📱 Телефони: ${devs.mobile || 0}</span>
      <span class="vis-device-chip">💻 Компютри: ${devs.desktop || 0}</span>
      ${devs.tablet ? `<span class="vis-device-chip">📟 Таблети: ${devs.tablet}</span>` : ""}
    `;
  }

  function renderVisitorsPeriodPills() {
    const hiddenCount = (state.hiddenVisits || []).length;
    const counts = {
      all: state.visits.length,
      today: getVisitsByPeriod("today").length,
      week: getVisitsByPeriod("week").length,
      month: getVisitsByPeriod("month").length,
      year: getVisitsByPeriod("year").length,
      hidden: hiddenCount,
    };
    const labels = {
      all: "Всички",
      today: "Днес",
      week: "Седмица",
      month: "Месец",
      year: "Година",
      hidden: "👁 Скрити мои",
    };

    const hiddenPill = document.getElementById("vis-hidden-pill");
    if (hiddenPill) {
      hiddenPill.style.display =
        hiddenCount > 0 || (state.blockedDevices || []).length > 0 || state.visitorPeriodFilter === "hidden"
          ? "inline-flex"
          : "none";
    }

    document.querySelectorAll("[data-vis-period]").forEach((btn) => {
      const key = btn.getAttribute("data-vis-period");
      btn.classList.toggle("is-active", key === state.visitorPeriodFilter);
      btn.textContent = `${labels[key] || key} (${counts[key] ?? 0})`;
    });
  }

  function renderVisitorsList() {
    const listEl = document.getElementById("admin-visitors-list");
    if (!listEl) return;

    const filtered = getFilteredVisits();
    const isHiddenTab = state.visitorPeriodFilter === "hidden";

    if (!isHiddenTab && state.visits.length === 0) {
      const hasHidden = (state.hiddenVisits || []).length > 0;
      listEl.innerHTML = `
        <div class="admin-panel-card" style="text-align:center;padding:42px 22px;">
          <p style="font-family:var(--font-serif);font-size:26px;margin:0 0 8px;">${
            hasHidden
              ? "Вашият телефон е скрит успешно — очакване на клиентски посещения"
              : "Очакване на първите посетители"
          }</p>
          <p style="color:var(--ink-secondary);max-width:540px;margin:0 auto 18px;font-size:14px;">
            ${
              hasHidden
                ? `Имате ${state.hiddenVisits.length} скрити Ваши тестови влизания (не се броят в статистиката). Всеки реален клиент ще се показва автоматично тук.`
                : "Всеки човек, който отвори магазина, се записва автоматично тук с точен час, град, държава, източник (TikTok, Instagram, Google, Директно) и устройство — <strong>100% без изискване на бисквитки (cookies)</strong>."
            }
          </p>
          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
            ${
              hasHidden
                ? `<button type="button" class="btn-secondary" data-show-hidden-visits="1">👁 Виж моите скрити влизания (${state.hiddenVisits.length})</button>`
                : ""
            }
            <a href="index.html" target="_blank" rel="noopener" class="btn-primary">Отвори магазина ↗</a>
          </div>
        </div>
      `;
      return;
    }

    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="admin-panel-card" style="text-align:center;padding:36px 20px;">
          <p style="font-family:var(--font-serif);font-size:23px;margin:0 0 6px;">Няма намерени влизания за този филтър</p>
          <p style="color:var(--ink-secondary);margin:0 0 14px;font-size:13.5px;">Изберете друг период или изчистете търсенето.</p>
          <button type="button" class="btn-secondary" data-clear-vis-filters="1">Покажи всички посетители</button>
        </div>
      `;
      return;
    }

    const visibleRows = filtered.slice(0, state.visitorDisplayLimit);
    const remaining = filtered.length - visibleRows.length;
    const curProf = state.currentDeviceProfile;
    const myVid = curProf ? curProf.vid : "";
    const myNetVid = curProf ? curProf.networkVid || "" : "";
    const myIp = curProf ? curProf.ip || "" : "";

    const rowsHtml = visibleRows
      .map((v) => {
        const isLive = state.freshLiveVisitIds.has(v.id);
        const isMe = Boolean(
          (myVid && v.vid === myVid) ||
            (myNetVid && v.vid === myNetVid) ||
            (myIp && v.ip && v.ip === myIp)
        );
        const locTitle = v.ci ? `${v.ci}, ${v.cn}` : v.cn || "Неизвестна локация";
        const locSubParts = [];
        if (v.rg && v.rg !== v.ci) locSubParts.push(`Обл. ${v.rg}`);
        if (v.isp) locSubParts.push(v.isp);
        if (v.ip) locSubParts.push(`IP: ${v.ip}`);
        const locSub = locSubParts.join(" • ") || "Локация по часова зона (без cookies)";

        const visitBadge =
          Number(v.visitNumber || 1) > 1
            ? `<span class="vis-repeat-badge">Посещение №${Number(v.visitNumber)}</span>`
            : `<span class="vis-rel-tag" style="background:var(--olive-bg);color:var(--olive-success);">Нов</span>`;

        const meTag = isMe
          ? `<span class="vis-rel-tag" style="background:hsla(38,58%,52%,0.22);color:var(--ink-primary);">Моето устройство</span>`
          : "";

        const devLineParts = [
          `${getDeviceIcon(v.dev)} ${v.os || "Устройство"}`,
          v.br || "",
          v.scr || "",
        ].filter(Boolean);

        return `
          <article class="visitor-log-row ${isLive ? "is-fresh-live" : ""}">
            <div>
              <div class="vis-time-main">
                <span>${escapeHtml(v.tm)} ч.</span>
                <span class="vis-rel-tag">${escapeHtml(formatRelativeBg(v.ts))}</span>
              </div>
              <div class="vis-time-sub">${escapeHtml(v.dt)} г.</div>
            </div>

            <div>
              <div class="vis-loc-main">
                <span>${escapeHtml(v.flag || "🌍")}</span>
                <span>${escapeHtml(locTitle)}</span>
              </div>
              <div class="vis-loc-sub">${escapeHtml(locSub)}</div>
            </div>

            <div>
              <div class="vis-who-main">
                <span class="vis-id-badge">Посетител #${escapeHtml(v.vid)}</span>
                ${visitBadge}
                ${meTag}
              </div>
              <div class="vis-who-sub">${escapeHtml(devLineParts.join(" • "))}</div>
            </div>

            <div class="visitor-log-col-src">
              <div>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span class="vis-src-pill ${getSourceBadgeCls(v.src)}">${escapeHtml(v.src)}</span>
                  ${
                    v.ref && v.ref !== "Директно отваряне" && v.ref.toLowerCase() !== String(v.src).toLowerCase()
                      ? `<span style="font-size:11.5px;color:var(--ink-muted);">${escapeHtml(v.ref)}</span>`
                      : ""
                  }
                </div>
                <div style="font-size:12px;color:var(--ink-secondary);margin-top:3px;">
                  Страница: <strong>${escapeHtml(v.pg || "/")}</strong>
                </div>
              </div>

              <div class="vis-row-actions">
                <button
                  type="button"
                  class="micro-action-btn"
                  data-vis-set-city="${escapeHtml(v.id)}"
                  title="Задай точен град за този Wi-Fi / IP (напр. Варна)"
                >
                  📍 Град
                </button>
                <button
                  type="button"
                  class="micro-action-btn"
                  data-vis-toggle-block="${escapeHtml(v.vid)}"
                  data-vis-block-ip="${escapeHtml(v.ip || "")}"
                  data-vis-block-os="${escapeHtml(v.os || "")}"
                  data-vis-currently-blocked="${v.isBlockedOwner ? "1" : "0"}"
                  title="${v.isBlockedOwner ? "Показвай отново това устройство" : "Блокирай това устройство да не се отчита"}"
                >
                  ${v.isBlockedOwner ? "✓ Отблокирай" : "🚫 Скрий тел."}
                </button>
                <button
                  type="button"
                  class="micro-action-btn"
                  data-vis-delete="${escapeHtml(v.id)}"
                  style="color:var(--crimson-error);"
                  title="Изтрий този запис"
                >
                  🗑
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    const moreBtnHtml =
      remaining > 0
        ? `
        <div style="text-align:center;margin-top:10px;">
          <button type="button" class="btn-secondary" data-load-more-visitors="1">
            Покажи още посетители (+${Math.min(remaining, 100)} от оставащи ${remaining})
          </button>
        </div>
      `
        : "";

    listEl.innerHTML = rowsHtml + moreBtnHtml;
  }

  function exportVisitorsCsv() {
    const rows = getFilteredVisits();
    if (rows.length === 0) {
      showToast("Няма посетители за експортиране.");
      return;
    }

    const headers = [
      "Дата",
      "Час (България)",
      "Посетител ID (Без Cookies)",
      "Поредно посещение",
      "Държава",
      "Град",
      "Област/Регион",
      "Оператор/ISP",
      "IP Адрес",
      "Източник",
      "Референция/Кампания",
      "Устройство",
      "ОС",
      "Браузър",
      "Екран",
      "Език",
      "Страница",
    ];

    const csvEscape = (v) => {
      let s = String(v ?? "");
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
      return `"${s.replace(/"/g, '""')}"`;
    };

    const lines = [
      headers.map(csvEscape).join(","),
      ...rows.map((v) =>
        [
          v.dt,
          v.tm,
          `#${v.vid}`,
          v.visitNumber || 1,
          v.cn,
          v.ci,
          v.rg,
          v.isp,
          v.ip,
          v.src,
          v.ref,
          v.dev,
          v.os,
          v.br,
          v.scr,
          v.lng,
          v.pg,
        ]
          .map(csvEscape)
          .join(",")
      ),
    ];

    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nur-pazar-posetiteli-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("CSV файлът с посетителите е изтеглен!");
  }

  /* ==========================================================================
     Event Listeners
     ========================================================================== */

  const AD_STUDIO_OWNER = "orhanislam";
  const AD_STUDIO_REPO = "islamicreelsupdated";
  const AD_STUDIO_WORKFLOW = "nur-pazar-halal-ad.yml";
  const adArtifactMetaCache = new Map();
  const adExtractedBundleCache = new Map();
  let adPollTimer = null;

  const CAMPAIGN_LABELS_BG = {
    auto_rotate: "🔄 Автоматична Ротация (Най-подходяща кампания)",
    musk_collection: "💧 Колекция Безалкохолни Муск Парфюми Al-Rehab (9 €)",
    choco_madinah: "🍫 Choco Musk & Musk Al Madinah (9 €)",
    velvet_rug: "🕌 Кадифен Килим ~70×110 см (14 €)",
    gift_combo: "🎁 Подаръчен Комплект Килим + Муск (21 € с −2 € отстъпка)",
    choco_musk_solo: "🍫 Al-Rehab Choco Musk (9 €)",
    musk_al_madinah_solo: "🌿 Al-Rehab Musk Al Madinah (9 €)",
    white_musk_solo: "🤍 Al-Rehab White Musk (9 €)",
    zahrat_hawaii_solo: "🌴 Al-Rehab Zahrat Hawaii (9 €)",
    strovolos_blue_fresh: "🌊 Strovolos & Al-Rehab Blue (9 €)",
    diwan_diala_oriental: "✨ Diwan & Diala Ориенталска Класика (9 €)",
  };

  async function getUnlockedAdRenderToken() {
    if (!window.NurCloud?.adminGetAdRenderToken) return "";
    return (await window.NurCloud.adminGetAdRenderToken()) || "";
  }

  function buildAdGithubHeaders(token) {
    const h = { Accept: "application/vnd.github+json" };
    if (token) h.Authorization = `Bearer ${token}`;
    return h;
  }

  function setAdStudioFeedback(msg, isOk = true) {
    const el = document.getElementById("np-ad-feedback-banner");
    if (!el) return;
    if (!msg) {
      el.style.display = "none";
      el.textContent = "";
      return;
    }
    el.textContent = msg;
    el.className = `ad-feedback-banner ${isOk ? "is-ok" : "is-err"}`;
    el.style.display = "block";
  }

  async function copyTextWithFallback(text) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // fallback below
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
    } catch {
      // ignore
    }
    ta.remove();
    return true;
  }

  async function extractZipEntriesInBrowser(arrayBuffer) {
    const u8 = new Uint8Array(arrayBuffer);
    const view = new DataView(arrayBuffer);
    let eocd = -1;
    const minPos = Math.max(0, u8.length - 65557);
    for (let p = u8.length - 22; p >= minPos; p--) {
      if (view.getUint32(p, true) === 0x06054b50) {
        eocd = p;
        break;
      }
    }
    if (eocd < 0) throw new Error("Невалиден ZIP архив от сървъра.");

    const cdCount = view.getUint16(eocd + 10, true);
    let cdPos = view.getUint32(eocd + 16, true);
    const entries = new Map();

    for (let i = 0; i < cdCount; i++) {
      if (cdPos + 46 > u8.length || view.getUint32(cdPos, true) !== 0x02014b50) break;
      const method = view.getUint16(cdPos + 10, true);
      const compSize = view.getUint32(cdPos + 20, true);
      const nameLen = view.getUint16(cdPos + 28, true);
      const extraLen = view.getUint16(cdPos + 30, true);
      const commentLen = view.getUint16(cdPos + 32, true);
      const localOffset = view.getUint32(cdPos + 42, true);
      const entryName = new TextDecoder().decode(u8.subarray(cdPos + 46, cdPos + 46 + nameLen));
      cdPos += 46 + nameLen + extraLen + commentLen;

      if (entryName.endsWith("/")) continue;
      if (localOffset + 30 > u8.length || view.getUint32(localOffset, true) !== 0x04034b50) continue;

      const lfhNameLen = view.getUint16(localOffset + 26, true);
      const lfhExtraLen = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + lfhNameLen + lfhExtraLen;
      const compSlice = u8.subarray(dataStart, dataStart + compSize);

      if (method === 0) {
        entries.set(entryName, new Blob([compSlice]));
      } else if (method === 8 && typeof DecompressionStream !== "undefined") {
        const ds = new DecompressionStream("deflate-raw");
        const stream = new Blob([compSlice]).stream().pipeThrough(ds);
        const decompressedBlob = await new Response(stream).blob();
        entries.set(entryName, decompressedBlob);
      }
    }
    return entries;
  }

  async function extractAdArtifactBundle(artifactId) {
    const key = String(artifactId);
    if (adExtractedBundleCache.has(key)) {
      return adExtractedBundleCache.get(key);
    }
    const token = await getUnlockedAdRenderToken();
    if (!token) {
      throw new Error("Влезте с админ паролата, за да отключите директното сваляне на MP4.");
    }

    const resp = await fetch(
      `https://api.github.com/repos/${AD_STUDIO_OWNER}/${AD_STUDIO_REPO}/actions/artifacts/${encodeURIComponent(key)}/zip`,
      {
        headers: buildAdGithubHeaders(token),
        cache: "no-store",
      }
    );
    if (!resp.ok) {
      throw new Error(`Грешка при изтегляне на видеото (HTTP ${resp.status}).`);
    }

    const arrayBuf = await resp.arrayBuffer();
    const entries = await extractZipEntriesInBrowser(arrayBuf);

    let mp4Url = "";
    let mp4Name = `nurpazar_2d_ad_${key}.mp4`;
    let posterUrl = "";
    let captionText = "";
    let summary = null;

    for (const [name, blob] of entries.entries()) {
      const base = name.split("/").pop() || name;
      const lower = base.toLowerCase();
      if (lower.endsWith(".mp4")) {
        const mp4Blob = new Blob([await blob.arrayBuffer()], { type: "video/mp4" });
        mp4Url = URL.createObjectURL(mp4Blob);
        mp4Name = base;
      } else if (lower.endsWith(".jpg") || lower.endsWith(".jpeg") || lower.endsWith(".png")) {
        const mime = lower.endsWith(".png") ? "image/png" : "image/jpeg";
        const imgBlob = new Blob([await blob.arrayBuffer()], { type: mime });
        posterUrl = URL.createObjectURL(imgBlob);
      } else if (lower === "summary.json") {
        try {
          summary = JSON.parse(await blob.text());
        } catch {
          // ignore
        }
      } else if (lower.endsWith(".txt")) {
        captionText = (await blob.text()).trim();
      }
    }

    if (!mp4Url) {
      throw new Error("MP4 видео файлът не беше открит в архива.");
    }

    const bundle = { mp4Url, mp4Name, posterUrl, captionText, summary };
    adExtractedBundleCache.set(key, bundle);
    return bundle;
  }

  function scheduleAdPolling(shouldPoll) {
    if (adPollTimer) {
      clearTimeout(adPollTimer);
      adPollTimer = null;
    }
    if (shouldPoll && window.NurCloud?.isAdminUnlocked()) {
      adPollTimer = setTimeout(() => {
        load2dAdRuns(true);
      }, 10000);
    }
  }

  function formatAdRunCampaignTitle(rawTitle) {
    const str = String(rawTitle || "");
    for (const [cid, label] of Object.entries(CAMPAIGN_LABELS_BG)) {
      if (str.includes(cid)) return label;
    }
    return str || "🛍️ Нур Пазар 2D Стори Реклама";
  }

  async function load2dAdRuns(silent = false) {
    const listEl = document.getElementById("np-ad-runs-list");
    const badgeEl = document.getElementById("nav-ads-badge");
    const enginePill = document.getElementById("np-ad-engine-status-pill");
    if (!listEl) return;

    try {
      const token = await getUnlockedAdRenderToken();
      const resp = await fetch(
        `https://api.github.com/repos/${AD_STUDIO_OWNER}/${AD_STUDIO_REPO}/actions/workflows/${AD_STUDIO_WORKFLOW}/runs?per_page=8&_=${Date.now()}`,
        {
          headers: buildAdGithubHeaders(token),
          cache: "no-store",
        }
      );

      if (!resp.ok) {
        if (!silent) {
          listEl.innerHTML = `<div style="padding:18px;text-align:center;color:var(--ink-secondary);font-size:13.5px;">Изберете продукт по-горе и натиснете <strong>„🎬 Рендирай 1080p60 2D Стори Реклама“</strong>, за да създадете първото рекламно видео.</div>`;
        }
        return;
      }

      const data = await resp.json();
      const runs = Array.isArray(data.workflow_runs) ? data.workflow_runs : [];

      const runningCount = runs.filter((r) => r.status !== "completed").length;
      const okCount = runs.filter((r) => r.status === "completed" && r.conclusion === "success").length;

      if (badgeEl) {
        if (runningCount > 0) {
          badgeEl.textContent = "⏳ 1";
          badgeEl.style.display = "inline-flex";
        } else if (okCount > 0) {
          badgeEl.textContent = String(okCount);
          badgeEl.style.display = "inline-flex";
        } else {
          badgeEl.style.display = "none";
        }
      }

      if (enginePill) {
        enginePill.textContent =
          runningCount > 0
            ? "🟡 Рендира 1080p60 видео в момента..."
            : "⚡ 16 GB Сървър Готов";
      }

      scheduleAdPolling(runningCount > 0);

      if (runs.length === 0) {
        listEl.innerHTML = `
          <div style="padding:22px 16px;text-align:center;color:var(--ink-secondary);font-size:14px;background:var(--bg-alabaster);border-radius:8px;border:1px dashed var(--line-subtle);">
            Все още няма генерирани 2D рекламни видеа.<br/>
            Изберете кампания горе и натиснете <strong>„🎬 Рендирай 1080p60 2D Стори Реклама (~2 мин)“</strong>!
          </div>`;
        return;
      }

      const rowsHtml = await Promise.all(
        runs.map(async (run) => {
          const isRunning = run.status !== "completed";
          const isOk = run.conclusion === "success";
          const stClass = isRunning ? "st-running" : isOk ? "st-ok" : "st-err";
          const stLabel = isRunning
            ? "🟡 Рендира се (1080p60)..."
            : isOk
              ? "🟢 Готово за сваляне"
              : `🔴 Грешка (${escapeHtml(run.conclusion || "failed")})`;

          let startedBg = "";
          try {
            startedBg = new Intl.DateTimeFormat("bg-BG", {
              timeZone: "Europe/Sofia",
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            }).format(new Date(run.created_at));
          } catch {
            startedBg = run.created_at || "";
          }

          const friendlyTitle = formatAdRunCampaignTitle(run.display_title);

          let art = adArtifactMetaCache.get(run.id) || null;
          if (!art && run.status === "completed" && isOk) {
            try {
              const arRes = await fetch(`${run.artifacts_url}?_=${Date.now()}`, {
                headers: buildAdGithubHeaders(token),
                cache: "no-store",
              });
              if (arRes.ok) {
                const arData = await arRes.json();
                const found = (arData.artifacts || []).find((a) => !a.expired);
                if (found) {
                  art = {
                    id: found.id,
                    name: found.name,
                    sizeMb: (found.size_in_bytes / (1024 * 1024)).toFixed(1),
                  };
                  adArtifactMetaCache.set(run.id, art);
                }
              }
            } catch {
              // ignore artifact lookup failure
            }
          }

          let actionsHtml = "";
          if (isRunning) {
            actionsHtml = `
              <span style="font-size:12.5px;font-weight:700;color:#8b5a00;">
                ⏳ Автоматично обновяване (~2 мин)...
              </span>`;
          } else if (art && token) {
            actionsHtml = `
              <button type="button" class="btn-primary" style="min-height:36px;padding:0 13px;font-size:12.5px;" data-preview-ad-art="${art.id}" data-ad-run-num="${run.run_number}">
                ▶️ Преглед &amp; Описание
              </button>
              <button type="button" class="btn-secondary" style="min-height:36px;padding:0 12px;font-size:12.5px;font-weight:700;" data-direct-mp4-art="${art.id}">
                📥 Свали .MP4 (${escapeHtml(art.sizeMb)} MB)
              </button>
              <button type="button" class="micro-action-btn" style="min-height:36px;padding:0 10px;" data-zip-ad-art="${art.id}" data-zip-ad-name="${escapeHtml(art.name)}">
                📦 ZIP
              </button>`;
          } else if (run.html_url) {
            actionsHtml = `
              <a href="${escapeHtml(run.html_url)}" target="_blank" rel="noopener" class="micro-action-btn">
                Отвори лог ↗
              </a>`;
          }

          return `
            <div class="ad-run-row ${isRunning ? "is-running" : ""}">
              <div>
                <div class="ad-run-title">
                  <span>#${escapeHtml(String(run.run_number))} • ${escapeHtml(friendlyTitle)}</span>
                  <span class="ad-status-badge ${stClass}">${stLabel}</span>
                </div>
                <div class="ad-run-sub">
                  🕒 Старт: ${escapeHtml(startedBg)} ч. • 1080×1920 @ 60fps • 100% Салафи Халал (0% Коран/Хадис в реклама)
                </div>
              </div>
              <div class="ad-run-actions">
                ${actionsHtml}
              </div>
            </div>`;
        })
      );

      listEl.innerHTML = rowsHtml.join("");
    } catch (err) {
      if (!silent) {
        listEl.innerHTML = `<div style="padding:16px;color:var(--crimson-error);font-size:13.5px;">Грешка при връзка със сървъра за реклами: ${escapeHtml(err.message || String(err))}</div>`;
      }
    }
  }

  async function startNew2dAdRender() {
    const btn = document.getElementById("np-ad-start-btn");
    const campaign = document.getElementById("np-ad-campaign-select")?.value || "musk_collection";
    const voiceChoice = document.getElementById("np-ad-voice-select")?.value || "auto_premium";
    const postMode = document.getElementById("np-ad-postmode-select")?.value || "RENDER_ONLY";
    const customNote = (document.getElementById("np-ad-custom-note")?.value || "").trim();

    const token = await getUnlockedAdRenderToken();
    if (!token) {
      setAdStudioFeedback("Сесията не е отключена. Влезте отново с Вашата админ парола.", false);
      return;
    }

    if (btn) {
      btn.disabled = true;
      btn.textContent = "⏳ Генериране на ново стори + Gemini глас...";
    }
    setAdStudioFeedback("", true);

    try {
      const resp = await fetch(
        `https://api.github.com/repos/${AD_STUDIO_OWNER}/${AD_STUDIO_REPO}/actions/workflows/${AD_STUDIO_WORKFLOW}/dispatches`,
        {
          method: "POST",
          headers: {
            ...buildAdGithubHeaders(token),
            "Content-Type": "application/json",
          },
          cache: "no-store",
          body: JSON.stringify({
            ref: "main",
            inputs: {
              campaign,
              post_mode: postMode,
              custom_note: customNote,
              voice_choice: voiceChoice,
            },
          }),
        }
      );

      if (!resp.ok) {
        const errTxt = await resp.text().catch(() => "");
        throw new Error(`Сървърът върна HTTP ${resp.status}: ${errTxt.slice(0, 140)}`);
      }

      setAdStudioFeedback(
        "✅ Стартирано! 16 GB сървърът създава НОВО различно 2D стори с Премиум Gemini Studio глас и филмова походка (~2 мин).",
        true
      );
      showToast("🎬 Стартирано ново 1080p60 2D Стори с Премиум Глас!");
      setTimeout(() => load2dAdRuns(false), 3800);
    } catch (err) {
      setAdStudioFeedback(`❌ Грешка при стартиране: ${err.message || err}`, false);
      showToast("Грешка при стартиране на 2D рекламата.");
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = "🎬 Рендирай Ново 1080p60 2D Стори с Премиум Глас (~2 мин)";
      }
    }
  }

  async function handlePreviewAdClick(artifactId, runNumber, btnEl) {
    const orig = btnEl.textContent;
    btnEl.disabled = true;
    btnEl.textContent = "⏳ Зареждане...";
    try {
      const bundle = await extractAdArtifactBundle(artifactId);
      const card = document.getElementById("np-ad-preview-card");
      const player = document.getElementById("np-ad-video-player");
      const titleEl = document.getElementById("np-ad-preview-title");
      const captionEl = document.getElementById("np-ad-caption-textarea");
      const dlLink = document.getElementById("np-ad-direct-mp4-dl");
      const detailsEl = document.getElementById("np-ad-summary-details");

      if (titleEl) {
        titleEl.textContent =
          (bundle.summary && bundle.summary.campaignLabel) ||
          `Готова 2D Стори Реклама #${runNumber || ""}`;
      }
      if (player) {
        player.src = bundle.mp4Url;
        if (bundle.posterUrl) player.poster = bundle.posterUrl;
        player.load();
      }
      if (captionEl) {
        captionEl.value =
          bundle.captionText ||
          "Натурални безалкохолни муск парфюми Al-Rehab (9 €) и кадифени килими (14 €) в Нур Пазар — nurpazar.com";
      }
      if (dlLink) {
        dlLink.href = bundle.mp4Url;
        dlLink.download = bundle.mp4Name;
      }
      if (detailsEl && bundle.summary) {
        const s = bundle.summary;
        const voiceInfo = s.voiceUsed
          ? `${escapeHtml(String(s.ttsEngineUsed || "Gemini Studio"))} • Глас: ${escapeHtml(String(s.voiceUsed))}`
          : "Чист БГ Студиен Глас";
        const shotInfo = s.shotCount ? ` • ${escapeHtml(String(s.shotCount))} динамични кадъра` : "";
        const archInfo = s.storyArchetypeId
          ? `<br/><strong>Сюжетен епизод:</strong> <code>${escapeHtml(String(s.storyArchetypeId))}</code>`
          : "";
        detailsEl.innerHTML = `
          <strong>Формат:</strong> 1080×1920 @ ${escapeHtml(String(s.fps || 60))}fps (${escapeHtml(String(s.durationSec || ""))} сек. • ${escapeHtml(String(s.sizeMb || ""))} MB${shotInfo})<br/>
          <strong>Премиум Озвучаване:</strong> 🎙️ ${voiceInfo}${archInfo}<br/>
          <strong>Проследяващ линк:</strong> <code>${escapeHtml(String(s.deepLinkUrl || "https://nurpazar.com/?ref=tiktok"))}</code><br/>
          <strong>Салафи Халал Одит:</strong> ✅ 0% Коран/Хадис в реклама • 0% Музика • 0% Лица`;
      }
      if (card) {
        card.style.display = "block";
        card.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
      player?.play().catch(() => {});
    } catch (err) {
      showToast(err.message || "Грешка при отваряне на видео прегледа.");
    } finally {
      btnEl.disabled = false;
      btnEl.textContent = orig;
    }
  }

  async function handleDirectMp4DownloadClick(artifactId, btnEl) {
    const orig = btnEl.textContent;
    btnEl.disabled = true;
    btnEl.textContent = "⏳ Извличане на MP4...";
    try {
      const bundle = await extractAdArtifactBundle(artifactId);
      const a = document.createElement("a");
      a.href = bundle.mp4Url;
      a.download = bundle.mp4Name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast(`📥 Изтеглен MP4 файл: ${bundle.mp4Name}`);
    } catch (err) {
      showToast(err.message || "Грешка при сваляне на MP4.");
    } finally {
      btnEl.disabled = false;
      btnEl.textContent = orig;
    }
  }

  async function handleZipDownloadClick(artifactId, artifactName, btnEl) {
    const orig = btnEl.textContent;
    btnEl.disabled = true;
    btnEl.textContent = "⏳...";
    try {
      const token = await getUnlockedAdRenderToken();
      if (!token) throw new Error("Влезте с админ паролата.");
      const resp = await fetch(
        `https://api.github.com/repos/${AD_STUDIO_OWNER}/${AD_STUDIO_REPO}/actions/artifacts/${encodeURIComponent(artifactId)}/zip`,
        { headers: buildAdGithubHeaders(token), cache: "no-store" }
      );
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${artifactName || "nurpazar-2d-ad"}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      showToast("📦 Изтеглен пълен ZIP пакет!");
    } catch (err) {
      showToast(err.message || "Грешка при сваляне на ZIP.");
    } finally {
      btnEl.disabled = false;
      btnEl.textContent = orig;
    }
  }

  function switchAdminTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-admin-tab") === tabName);
    });
    ["orders", "visitors", "catalog", "ads", "settings"].forEach((t) => {
      const panel = document.getElementById(`tab-panel-${t}`);
      if (panel) panel.style.display = t === tabName ? "block" : "none";
    });
    if (tabName === "visitors") {
      loadVisitorsData(false);
    } else if (tabName === "ads") {
      load2dAdRuns(false);
    }
  }

  function initEvents() {
    document.getElementById("toggle-pw-vis-btn")?.addEventListener("click", () => {
      const inp = document.getElementById("admin-password-input");
      const btn = document.getElementById("toggle-pw-vis-btn");
      if (!inp || !btn) return;
      const isPw = inp.type === "password";
      inp.type = isPw ? "text" : "password";
      btn.textContent = isPw ? "Скрий" : "Покажи";
    });

    document.getElementById("admin-login-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const pw = document.getElementById("admin-password-input")?.value || "";
      const remember = Boolean(document.getElementById("admin-remember-chk")?.checked);
      const submitBtn = document.getElementById("admin-login-submit-btn");
      const errEl = document.getElementById("admin-login-error");
      if (errEl) errEl.style.display = "none";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Отключване...";
      }

      try {
        await window.NurCloud.adminLogin(pw, remember);
        document.getElementById("admin-password-input").value = "";
        await loadBootstrap(false);
        startLiveStream();
      } catch (err) {
        if (errEl) {
          errEl.textContent = err.message || "Грешна админ парола.";
          errEl.style.display = "block";
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = "Влез в Админ Панела";
        }
      }
    });

    document.getElementById("admin-logout-btn")?.addEventListener("click", () => {
      scheduleAdPolling(false);
      handleLogout();
      showToast("Излязохте от Админ панела.");
    });

    document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchAdminTab(btn.getAttribute("data-admin-tab")));
    });

    document.getElementById("jump-to-2d-ads-btn")?.addEventListener("click", () => {
      switchAdminTab("ads");
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    document.getElementById("refresh-2d-ads-btn")?.addEventListener("click", async () => {
      await load2dAdRuns(false);
      showToast("Списъкът с 2D реклами е обновен.");
    });

    document.getElementById("np-ad-start-btn")?.addEventListener("click", startNew2dAdRender);

    document.getElementById("np-ad-copy-link-btn")?.addEventListener("click", async () => {
      const sel = document.getElementById("np-ad-campaign-select");
      const opt = sel?.options?.[sel.selectedIndex];
      const url = opt?.getAttribute("data-link") || "https://nurpazar.com/?ref=tiktok";
      await copyTextWithFallback(url);
      showToast(`🔗 Копиран TikTok линк: ${url}`);
    });

    document.getElementById("np-ad-copy-bio-btn")?.addEventListener("click", async () => {
      const bio =
        "Напомняния от Коран и Сунна | Магазин Нур Пазар (безалкохолен муск 9 € & килими 14 € • −2 € за всеки следващ бр.): nurpazar.com/?ref=tiktok";
      await copyTextWithFallback(bio);
      showToast("📋 Копиран честен текст за TikTok Био!");
    });

    document.getElementById("np-ad-copy-caption-btn")?.addEventListener("click", async () => {
      const txt = document.getElementById("np-ad-caption-textarea")?.value || "";
      if (!txt) return;
      await copyTextWithFallback(txt);
      showToast("📋 Описанието и хаштаговете са копирани!");
    });

    document.getElementById("np-ad-close-preview-btn")?.addEventListener("click", () => {
      const player = document.getElementById("np-ad-video-player");
      if (player) player.pause();
      const card = document.getElementById("np-ad-preview-card");
      if (card) card.style.display = "none";
    });

    document.getElementById("np-ad-runs-list")?.addEventListener("click", (e) => {
      const prevBtn = e.target.closest("[data-preview-ad-art]");
      if (prevBtn) {
        handlePreviewAdClick(
          prevBtn.getAttribute("data-preview-ad-art"),
          prevBtn.getAttribute("data-ad-run-num"),
          prevBtn
        );
        return;
      }
      const mp4Btn = e.target.closest("[data-direct-mp4-art]");
      if (mp4Btn) {
        handleDirectMp4DownloadClick(mp4Btn.getAttribute("data-direct-mp4-art"), mp4Btn);
        return;
      }
      const zipBtn = e.target.closest("[data-zip-ad-art]");
      if (zipBtn) {
        handleZipDownloadClick(
          zipBtn.getAttribute("data-zip-ad-art"),
          zipBtn.getAttribute("data-zip-ad-name"),
          zipBtn
        );
      }
    });

    document.getElementById("jump-change-pw-btn")?.addEventListener("click", () => {
      switchAdminTab("settings");
      document.getElementById("cp-current")?.focus();
    });

    document.getElementById("refresh-orders-btn")?.addEventListener("click", async () => {
      await loadBootstrap(false);
      showToast("Поръчките са обновени от облачната база.");
    });

    document.getElementById("refresh-visitors-btn")?.addEventListener("click", async () => {
      await loadVisitorsData(false);
      showToast("Посетителите и гледанията са обновени.");
    });

    document.getElementById("export-visitors-csv-btn")?.addEventListener("click", exportVisitorsCsv);

    document.getElementById("visitors-chart-range")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-vis-chart]");
      if (!btn) return;
      state.visitorChartRange = btn.getAttribute("data-vis-chart") || "today";
      renderVisitorsChart();
    });

    document.getElementById("visitors-period-filters")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-vis-period]");
      if (!btn) return;
      state.visitorPeriodFilter = btn.getAttribute("data-vis-period") || "all";
      state.visitorDisplayLimit = 60;
      renderVisitorsPeriodPills();
      renderVisitorsList();
    });

    document.getElementById("admin-visitor-search")?.addEventListener("input", (e) => {
      state.visitorSearchQuery = e.target.value || "";
      state.visitorDisplayLimit = 60;
      renderVisitorsList();
    });

    document.getElementById("owner-device-control-box")?.addEventListener("click", async (e) => {
      const prof = state.currentDeviceProfile;
      if (!prof) return;

      const altVids = prof.networkVid && prof.networkVid !== prof.vid ? [prof.networkVid] : [];

      if (e.target.closest("#pin-my-wifi-varna-btn")) {
        try {
          await window.NurCloud.adminSetVisitorCityOverride({
            ip: prof.ip,
            ipSubnet: prof.ipSubnet,
            vid: prof.vid,
            altVids,
            matchSubnet: true,
            isThisDevice: true,
            manual: true,
            city: "Варна",
            countryCode: "BG",
            countryName: "България",
          });
          await ensureCurrentDeviceProfile(true);
          await loadVisitorsData(false);
          showToast("Вашият Wi-Fi / телефон вече се отчита като: 🇧🇬 Варна, България!");
        } catch (err) {
          showToast(err.message || "Грешка при промяна на града.");
        }
        return;
      }

      if (e.target.closest("#fix-legacy-yambol-btn")) {
        const ownVids = new Set([prof.vid, prof.networkVid, ...altVids].filter(Boolean));
        const yambolVisits = [...(state.visits || []), ...(state.hiddenVisits || [])].filter((v) => {
          if (v.ci !== "Ямбол") return false;
          const vSub = v.ip ? window.NurCloud?.normalizeIpSubnetKey?.(v.ip) || "" : "";
          return (
            (prof.ip && v.ip === prof.ip) ||
            (prof.ipSubnet && vSub && vSub === prof.ipSubnet) ||
            (v.vid && ownVids.has(v.vid))
          );
        });
        if (yambolVisits.length === 0) {
          showToast("Няма Ваши собствени записи с „Ямбол“ за корекция.");
          return;
        }
        const ipsToFix = Array.from(new Set(yambolVisits.map((v) => v.ip).filter(Boolean)));
        const vidsToFix = Array.from(
          new Set([...altVids, ...yambolVisits.map((v) => v.vid).filter(Boolean)])
        );
        const subsToFix = Array.from(
          new Set(
            ipsToFix
              .map((ipStr) => window.NurCloud?.normalizeIpSubnetKey?.(ipStr) || "")
              .filter(Boolean)
          )
        );
        try {
          await window.NurCloud.adminSetVisitorCityOverride({
            ip: prof.ip,
            ips: ipsToFix,
            ipSubnet: prof.ipSubnet,
            subs: subsToFix,
            vid: prof.vid,
            altVids: vidsToFix,
            matchSubnet: true,
            isThisDevice: true,
            manual: true,
            city: "Варна",
            countryCode: "BG",
            countryName: "България",
          });
          await ensureCurrentDeviceProfile(true);
          await loadVisitorsData(false);
          showToast(`Вашите ${yambolVisits.length} записа от „Ямбол“ са прехвърлени към: 🇧🇬 Варна!`);
        } catch (err) {
          showToast(err.message || "Грешка при обновяване на записите.");
        }
        return;
      }

      if (e.target.closest("#detect-my-gps-city-btn")) {
        const gpsBtn = document.getElementById("detect-my-gps-city-btn");
        if (gpsBtn) gpsBtn.textContent = "📡 GPS...";
        try {
          const gps = await window.NurCloud.detectExactCityViaBrowserGps();
          await window.NurCloud.adminSetVisitorCityOverride({
            ip: prof.ip,
            ipSubnet: prof.ipSubnet,
            vid: prof.vid,
            altVids,
            matchSubnet: true,
            isThisDevice: true,
            manual: true,
            city: gps.ci,
            countryCode: gps.cc || "BG",
            countryName: gps.cn || "България",
          });
          await ensureCurrentDeviceProfile(true);
          await loadVisitorsData(false);
          showToast(`📡 Точен GPS град зададен: 🇧🇬 ${gps.ci}, България!`);
        } catch (err) {
          showToast(err.message || "Неуспешно GPS засичане.");
        } finally {
          const btnAfter = document.getElementById("detect-my-gps-city-btn");
          if (btnAfter) btnAfter.textContent = "📡 GPS град";
        }
        return;
      }

      if (e.target.closest("#edit-my-wifi-city-btn")) {
        const localOwnerOv = window.NurCloud?.getLocalOwnerCityOverride?.();
        const ov =
          (prof.ip && state.cityOverrides && state.cityOverrides[prof.ip]) ||
          (prof.vid && state.cityOverridesByVid && state.cityOverridesByVid[prof.vid]) ||
          (prof.networkVid && state.cityOverridesByVid && state.cityOverridesByVid[prof.networkVid]) ||
          (prof.ipSubnet && state.cityOverridesBySubnet && state.cityOverridesBySubnet[prof.ipSubnet]) ||
          localOwnerOv ||
          null;
        openCityOverrideModal({
          ip: prof.ip,
          ipSubnet: prof.ipSubnet,
          vid: prof.vid,
          altVids,
          isThisDevice: true,
          currentCity: (ov && ov.ci) || prof.ci || "Варна",
          currentCountry: (ov && ov.cn) || prof.cn || "България",
          currentCc: (ov && ov.cc) || prof.cc || "BG",
        });
        return;
      }

      if (e.target.closest("#toggle-block-my-device-btn")) {
        const localBlocked = Boolean(window.NurCloud?.isLocalOwnerDeviceBlocked?.());
        const cloudBlocked = isVidBlocked(prof.vid) || isVidBlocked(prof.networkVid);
        const nextBlocked = !(localBlocked || cloudBlocked);
        try {
          await window.NurCloud.adminSetDeviceBlocked({
            vid: prof.vid,
            altVids,
            ip: prof.ip,
            label: prof.os || "Моят телефон",
            blocked: nextBlocked,
            isThisDevice: true,
          });
          await loadVisitorsData(false);
          showToast(
            nextBlocked
              ? "Вашият телефон е блокиран — повече няма да се вижда и да брои гледания!"
              : "Вашият телефон отново е видим (за тест)."
          );
        } catch (err) {
          showToast(err.message || "Грешка при промяна на статуса.");
        }
      }
    });

    document.getElementById("admin-visitors-list")?.addEventListener("click", async (e) => {
      if (e.target.closest("[data-load-more-visitors]")) {
        state.visitorDisplayLimit += 100;
        renderVisitorsList();
        return;
      }
      if (e.target.closest("[data-show-hidden-visits]")) {
        state.visitorPeriodFilter = "hidden";
        state.visitorDisplayLimit = 60;
        renderVisitorsPeriodPills();
        renderVisitorsList();
        return;
      }
      if (e.target.closest("[data-clear-vis-filters]")) {
        state.visitorPeriodFilter = "all";
        state.visitorSearchQuery = "";
        state.visitorDisplayLimit = 60;
        const inp = document.getElementById("admin-visitor-search");
        if (inp) inp.value = "";
        renderVisitorsPeriodPills();
        renderVisitorsList();
        return;
      }

      const cityBtn = e.target.closest("[data-vis-set-city]");
      if (cityBtn) {
        const visitId = cityBtn.getAttribute("data-vis-set-city");
        const allItems = [...state.visits, ...(state.hiddenVisits || [])];
        const target = allItems.find((x) => x.id === visitId);
        if (target) {
          const prof = state.currentDeviceProfile;
          const isMe = Boolean(
            prof &&
              (target.vid === prof.vid ||
                (prof.networkVid && target.vid === prof.networkVid) ||
                (prof.ip && target.ip === prof.ip))
          );
          openCityOverrideModal({
            ip: target.ip,
            ipSubnet: window.NurCloud?.normalizeIpSubnetKey?.(target.ip) || "",
            vid: isMe && prof ? prof.vid : target.vid,
            altVids: isMe && prof ? Array.from(new Set([target.vid, prof.networkVid].filter(Boolean))) : [],
            isThisDevice: isMe,
            currentCity: target.ci || "Варна",
            currentCountry: target.cn || "България",
            currentCc: target.cc || "BG",
          });
        }
        return;
      }

      const blockBtn = e.target.closest("[data-vis-toggle-block]");
      if (blockBtn) {
        const vid = blockBtn.getAttribute("data-vis-toggle-block") || "";
        const ip = blockBtn.getAttribute("data-vis-block-ip") || "";
        const osLabel = blockBtn.getAttribute("data-vis-block-os") || "Устройство";
        const currentlyBlocked = blockBtn.getAttribute("data-vis-currently-blocked") === "1";
        const nextBlocked = !currentlyBlocked;
        const prof = state.currentDeviceProfile;
        const isMe = Boolean(
          prof &&
            (prof.vid === vid ||
              (prof.networkVid && prof.networkVid === vid) ||
              (prof.ip && ip && prof.ip === ip))
        );
        try {
          await window.NurCloud.adminSetDeviceBlocked({
            vid: isMe && prof ? prof.vid : vid,
            altVids: isMe && prof ? Array.from(new Set([vid, prof.networkVid].filter(Boolean))) : [],
            ip,
            label: osLabel,
            blocked: nextBlocked,
            isThisDevice: isMe,
          });
          if (!nextBlocked && state.visitorPeriodFilter === "hidden" && (state.hiddenVisits || []).length <= 1) {
            state.visitorPeriodFilter = "all";
          }
          await loadVisitorsData(false);
          showToast(
            nextBlocked
              ? `Устройство #${vid} е скрито и не се брои в гледанията.`
              : `Устройство #${vid} отново е видимо.`
          );
        } catch (err) {
          showToast(err.message || "Грешка.");
        }
        return;
      }

      const delBtn = e.target.closest("[data-vis-delete]");
      if (delBtn) {
        const visitId = delBtn.getAttribute("data-vis-delete");
        if (!visitId) return;
        try {
          await window.NurCloud.adminDeleteSingleVisit(visitId);
          await loadVisitorsData(false);
          showToast("Записът за посещението е изтрит.");
        } catch (err) {
          showToast(err.message || "Грешка при изтриване.");
        }
      }
    });

    document.getElementById("export-csv-btn")?.addEventListener("click", exportOrdersCsv);
    document.getElementById("new-manual-order-btn")?.addEventListener("click", openManualOrderModal);

    document.getElementById("tiktok-sales-bridge-card")?.addEventListener("click", (e) => {
      const linkBtn = e.target.closest("[data-copy-tt-link]");
      if (linkBtn) {
        const url = linkBtn.getAttribute("data-copy-tt-link") || "";
        if (url) {
          navigator.clipboard?.writeText(url);
          showToast(`Копиран проследяващ TikTok линк: ${url}`);
        }
        return;
      }
      const bioBtn = e.target.closest("[data-copy-tt-bio]");
      if (bioBtn) {
        const bioTxt = bioBtn.getAttribute("data-copy-tt-bio") || "";
        if (bioTxt) {
          navigator.clipboard?.writeText(bioTxt);
          showToast("Копиран честен текст за TikTok Био (Салафи Халал Вариант 2)!");
        }
      }
    });

    document.getElementById("order-status-filters")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-status-filter]");
      if (!btn) return;
      state.statusFilter = btn.getAttribute("data-status-filter") || "all";
      renderStatusFilterPills();
      renderOrdersList();
    });

    document.getElementById("admin-order-search")?.addEventListener("input", (e) => {
      state.searchQuery = e.target.value || "";
      renderOrdersList();
    });

    document.getElementById("admin-orders-list")?.addEventListener("change", async (e) => {
      const sel = e.target.closest("[data-quick-status]");
      if (!sel) return;
      const orderId = sel.getAttribute("data-quick-status");
      const newStatus = sel.value;
      const existing = state.orders.find((o) => o.id === orderId);
      try {
        const res = await window.NurCloud.adminUpdateOrder(orderId, { status: newStatus }, existing);
        await loadBootstrap(false);
        showToast(
          `Статусът е променен на: ${(STATUS_META[newStatus] || STATUS_META.new).label}${formatStockAdjustSummary(
            res
          )}`
        );
      } catch (err) {
        showToast(err.message);
        renderOrdersList();
      }
    });

    document.getElementById("admin-orders-list")?.addEventListener("click", async (e) => {
      const copyPh = e.target.closest("[data-copy-phone]");
      if (copyPh) {
        const ph = copyPh.getAttribute("data-copy-phone");
        await navigator.clipboard?.writeText(ph);
        showToast(`Копиран телефон: ${ph}`);
        return;
      }

      const copyEc = e.target.closest("[data-copy-econt]");
      if (copyEc) {
        const order = state.orders.find((o) => o.id === copyEc.getAttribute("data-copy-econt"));
        if (order) {
          await navigator.clipboard?.writeText(buildCourierCopyBlock(order));
          showToast(`Данните за ${order.orderNumber} са копирани за Еконт / Спиди!`);
        }
        return;
      }

      const editBtn = e.target.closest("[data-edit-order]");
      if (editBtn) {
        openEditOrderModal(editBtn.getAttribute("data-edit-order"));
        return;
      }

      const printBtn = e.target.closest("[data-print-order]");
      if (printBtn) {
        printOrderPackingSlip(printBtn.getAttribute("data-print-order"));
        return;
      }

      const delBtn = e.target.closest("[data-delete-order]");
      if (delBtn) {
        const orderId = delBtn.getAttribute("data-delete-order");
        const order = state.orders.find((o) => o.id === orderId);
        if (!order) return;
        if (!window.confirm(`Сигурни ли сте, че искате да изтриете поръчка ${order.orderNumber}?`)) {
          return;
        }
        try {
          const res = await window.NurCloud.adminDeleteOrder(orderId, order);
          await loadBootstrap(false);
          showToast(
            `Поръчка ${order.orderNumber} е изтрита.${formatStockAdjustSummary(res)}`
          );
        } catch (err) {
          showToast(err.message);
        }
      }
    });

    document.getElementById("refresh-catalog-btn")?.addEventListener("click", async () => {
      await loadBootstrap(false);
      showToast("Наличностите в склада са обновени.");
    });

    document.getElementById("export-stock-csv-btn")?.addEventListener("click", exportWarehouseCsv);
    document.getElementById("admin-add-product-btn")?.addEventListener("click", openAddCustomProductModal);
    document.getElementById("save-all-stock-btn")?.addEventListener("click", saveAllPendingStockEdits);
    document.getElementById("discard-stock-edits-btn")?.addEventListener("click", () => {
      state.pendingStockEdits = {};
      renderCatalogAdmin();
      showToast("Незапазените промени в склада са отменени.");
    });

    document.getElementById("catalog-stock-filters")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-stock-filter]");
      if (!btn) return;
      state.catalogFilter = btn.getAttribute("data-stock-filter") || "all";
      renderCatalogAdmin();
    });

    document.getElementById("admin-catalog-search")?.addEventListener("input", (e) => {
      state.catalogSearchQuery = e.target.value || "";
      renderCatalogAdmin();
    });

    document.getElementById("stock-display-mode-select")?.addEventListener("change", async (e) => {
      const mode = e.target.value || "exact";
      try {
        const res = await window.NurCloud.adminUpdateCatalogSettings({ stockDisplayMode: mode });
        if (res && res.catalogSettings) {
          state.catalogSettings = res.catalogSettings;
        }
        showToast("Настройката за показване на наличностите в магазина е запазена!");
      } catch (err) {
        showToast(err.message || "Грешка при запис на настройката.");
        renderWarehouseSummaryAndChrome();
      }
    });

    const catalogListEl = document.getElementById("admin-catalog-list");

    catalogListEl?.addEventListener("input", (e) => {
      const inp = e.target.closest("[data-stock-input]");
      if (!inp) return;
      const prodId = inp.getAttribute("data-stock-input");
      const raw = inp.value.trim();
      const nextQty = raw === "" ? null : normalizeStockQty(raw);
      state.pendingStockEdits[prodId] = nextQty;
      updateCatalogRowStockDom(prodId);
    });

    catalogListEl?.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      const inp = e.target.closest("[data-stock-input]");
      if (!inp) return;
      e.preventDefault();
      const prodId = inp.getAttribute("data-stock-input");
      if (prodId) saveSingleProductStock(prodId);
    });

    catalogListEl?.addEventListener("click", async (e) => {
      if (e.target.closest("[data-clear-cat-filters]")) {
        state.catalogFilter = "all";
        state.catalogSearchQuery = "";
        const inp = document.getElementById("admin-catalog-search");
        if (inp) inp.value = "";
        renderCatalogAdmin();
        return;
      }

      const decBtn = e.target.closest("[data-stock-dec]");
      if (decBtn) {
        const prodId = decBtn.getAttribute("data-stock-dec");
        const prod = getMergedCatalog().find((p) => p.id === prodId);
        if (!prod) return;
        const cur = getDraftStockQty(prod);
        const next = cur === null ? 0 : Math.max(0, cur - 1);
        state.pendingStockEdits[prodId] = next;
        updateCatalogRowStockDom(prodId);
        return;
      }

      const incBtn = e.target.closest("[data-stock-inc]");
      if (incBtn) {
        const prodId = incBtn.getAttribute("data-stock-inc");
        const prod = getMergedCatalog().find((p) => p.id === prodId);
        if (!prod) return;
        const cur = getDraftStockQty(prod);
        const next = cur === null ? 1 : Math.min(99999, cur + 1);
        state.pendingStockEdits[prodId] = next;
        updateCatalogRowStockDom(prodId);
        return;
      }

      const saveOneBtn = e.target.closest("[data-save-one-stock]");
      if (saveOneBtn) {
        const prodId = saveOneBtn.getAttribute("data-save-one-stock");
        if (prodId) await saveSingleProductStock(prodId);
        return;
      }

      const stockBtn = e.target.closest("[data-toggle-stock]");
      if (stockBtn) {
        const prodId = stockBtn.getAttribute("data-toggle-stock");
        const inStock = stockBtn.getAttribute("data-next-stock") === "1";
        const prod = getMergedCatalog().find((p) => p.id === prodId);
        const patch = inStock
          ? prod && prod.stockQty === 0
            ? { inStock: true, stockQty: 1 }
            : { inStock: true }
          : { inStock: false, stockQty: 0 };
        try {
          const res = await window.NurCloud.adminOverrideProduct(prodId, patch);
          state.productOverrides = res.productOverrides || state.productOverrides;
          state.customProducts = res.customProducts || state.customProducts;
          delete state.pendingStockEdits[prodId];
          renderCatalogAdmin();
          showToast(
            inStock
              ? patch.stockQty === 1
                ? "Артикулът е пуснат в наличност (1 бр.). Можете да въведете точната бройка."
                : "Артикулът отново е В наличност."
              : "Артикулът е отбелязан като Изчерпан (0 бр.)."
          );
        } catch (err) {
          showToast(err.message);
        }
        return;
      }

      const editProdBtn = e.target.closest("[data-edit-prod]");
      if (editProdBtn) {
        openEditProductModal(editProdBtn.getAttribute("data-edit-prod"));
        return;
      }

      const delProdBtn = e.target.closest("[data-del-prod]");
      if (delProdBtn) {
        const prodId = delProdBtn.getAttribute("data-del-prod");
        if (!window.confirm("Да премахнем ли този артикул от магазина?")) return;
        try {
          const res = await window.NurCloud.adminDeleteProduct(prodId);
          state.customProducts = res.customProducts || [];
          state.productOverrides = res.productOverrides || {};
          delete state.pendingStockEdits[prodId];
          renderCatalogAdmin();
          showToast("Артикулът е премахнат.");
        } catch (err) {
          showToast(err.message);
        }
      }
    });

    document.getElementById("change-password-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const curPw = document.getElementById("cp-current").value;
      const newPw = document.getElementById("cp-new").value;
      const confPw = document.getElementById("cp-confirm").value;
      const fb = document.getElementById("cp-feedback");

      const setFb = (msg, isOk) => {
        if (!fb) return;
        fb.textContent = msg;
        fb.style.color = isOk ? "var(--olive-success)" : "var(--crimson-error)";
        fb.style.display = "block";
      };

      if (newPw !== confPw) {
        return setFb("Новата парола и повторението не съвпадат.", false);
      }

      try {
        await window.NurCloud.adminChangePassword(curPw, newPw);
        state.settings.isDefaultPassword = false;
        document.getElementById("change-password-form").reset();
        renderAll();
        setFb("Паролата е сменена и криптирана успешно!", true);
        showToast("Новата админ парола е запазена.");
      } catch (err) {
        setFb(err.message, false);
      }
    });

    document.getElementById("copy-push-topic-btn")?.addEventListener("click", async () => {
      const topic = state.settings.pushAlertTopic || "nur_butik_orders_ring_73a824f9f064";
      await navigator.clipboard?.writeText(topic);
      showToast(`Копиран канал: ${topic}`);
    });

    document.getElementById("test-push-alert-btn")?.addEventListener("click", async () => {
      const topic = state.settings.pushAlertTopic || "nur_butik_orders_ring_73a824f9f064";
      const fb = document.getElementById("push-feedback");
      try {
        await fetch("https://ntfy.sh/", {
          method: "POST",
          body: JSON.stringify({
            topic,
            title: "Тестово известие — НУР ПАЗАР",
            priority: 4,
            tags: ["white_check_mark"],
            message: "Връзката работи отлично! Ще получавате известие тук при всяка нова поръчка.",
          }),
        });
        if (fb) {
          fb.textContent = "Тестовото известие е изпратено успешно!";
          fb.style.display = "block";
        }
        showToast("Тестовото известие е изпратено!");
      } catch {
        showToast("Неуспешно изпращане на тестово известие.");
      }
    });

    document.getElementById("global-backdrop")?.addEventListener("click", closeModal);
    document.getElementById("center-modal-wrap")?.addEventListener("click", (e) => {
      if (e.target.id === "center-modal-wrap" || e.target.closest("[data-close-modal]")) {
        closeModal();
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeModal();
    });
    window.addEventListener("resize", syncAdminTopbarHeight, { passive: true });
  }

  /* ==========================================================================
     Boot
     ========================================================================== */

  initEvents();
  updateServerBadgeReady();

  window.NurCloud?.tryRestoreSavedAdminSession().then((restored) => {
    if (restored) {
      loadBootstrap(false).then(() => {
        if (window.NurCloud?.isAdminUnlocked()) startLiveStream();
      });
    } else {
      showLoginScreen("");
    }
  });
})();
