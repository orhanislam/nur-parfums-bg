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
      priceEur: 10,
      image: "images/choco-musk.jpg?v=3",
      shortNotes: "Млечен шоколад, бурбонска ванилия, канела и мек бял мускус",
    },
    {
      id: "al-rehab-musk-al-madinah",
      type: "perfume",
      name: "Al-Rehab Musk Al Madinah (Муск Ал Медина)",
      subtitle: "6 ml рол-он шишенце • 0% Алкохол",
      badge: "0% Алкохол • 6 ml Рол-он",
      priceEur: 10,
      image: "images/musk-al-madinah.jpg?v=3",
      shortNotes: "Чист медински мускус, благородно сандалово дърво и лека свежест",
    },
    {
      id: "al-rehab-zahrat-hawaii",
      type: "perfume",
      name: "Al-Rehab Zahrat Hawaii (Захрат Хавай)",
      subtitle: "6 ml рол-он шишенце • 0% Алкохол",
      badge: "0% Алкохол • 6 ml Рол-он",
      priceEur: 10,
      image: "images/zahrat-hawaii.jpg?v=3",
      shortNotes: "Тропически кокос, сочен ананас, екзотични цветя и карамел",
    },
    {
      id: "al-rehab-diala",
      type: "perfume",
      name: "Al-Rehab Diala (Диала)",
      subtitle: "6 ml рол-он шишенце • 0% Алкохол",
      badge: "0% Алкохол • 6 ml Рол-он",
      priceEur: 10,
      image: "images/diala.jpg?v=3",
      shortNotes: "Нежни цветни листенца, пудрена ванилия и копринен розов мускус",
    },
    {
      id: "al-rehab-strovolos",
      type: "perfume",
      name: "Al-Rehab Strovolos (Струволос)",
      subtitle: "6 ml рол-он шишенце • 0% Алкохол",
      badge: "0% Алкохол • 6 ml Рол-он",
      priceEur: 10,
      image: "images/strovolos.jpg?v=3",
      shortNotes: "Свежи цитруси, ароматна лавандула, кедрово дърво и чист мускус",
    },
    {
      id: "al-rehab-diwan",
      type: "perfume",
      name: "Al-Rehab Diwan (Диван)",
      subtitle: "6 ml рол-он шишенце • 0% Алкохол",
      badge: "0% Алкохол • 6 ml Рол-он",
      priceEur: 10,
      image: "images/diwan.jpg?v=3",
      shortNotes: "Топъл ориенталски мускус, фини подправки, кехлибар и дървесни нотки",
    },
    {
      id: "al-rehab-blue",
      type: "perfume",
      name: "Al-Rehab Blue (Блу Ал-Рехаб)",
      subtitle: "6 ml рол-он шишенце • 0% Алкохол",
      badge: "0% Алкохол • 6 ml Рол-он",
      priceEur: 10,
      image: "images/al-rehab-blue.jpg?v=3",
      shortNotes: "Хладна морска свежест, бергамот, амбър и чист мъжки мускус",
    },
    {
      id: "rug-cream-copper-gold",
      type: "rug",
      name: "Кадифен Килим (Сеждаде) с Противоплъзгаща Основа",
      subtitle: "Мек микроплюш / кадифе + противоплъзгащ гръб • ~ 70 × 110 см",
      badge: "Наличен • Противоплъзгащ гръб",
      priceEur: 15,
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
    cityOverridesByVid: {},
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
      merged.push({
        ...item,
        isCustom: !DEFAULT_PRODUCTS.some((d) => d.id === item.id),
        name: ov.name ?? item.name,
        priceEur: ov.priceEur ?? item.priceEur,
        shortNotes: ov.shortNotes ?? item.shortNotes,
        badge: ov.badge ?? item.badge,
        inStock: ov.inStock !== undefined ? ov.inStock : item.inStock !== false,
        hidden: Boolean(ov.hidden),
      });
    }
    return merged;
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

  function showDashboardScreen() {
    document.getElementById("admin-login-view").style.display = "none";
    document.getElementById("admin-app-view").style.display = "block";
    setAdminThemeColor("#1f1914");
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
    state.cityOverridesByVid = visRes.cityOverridesByVid || {};
    state.knownVisitIds = new Set(incoming.map((v) => v.id));
    state.visitorAnalytics = visRes.analytics || null;
  }

  async function ensureCurrentDeviceProfile() {
    if (state.currentDeviceProfile || !window.NurCloud?.computeCurrentDeviceProfile) return;
    try {
      state.currentDeviceProfile = await window.NurCloud.computeCurrentDeviceProfile();
    } catch {
      // ignore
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
      state.settings = data.settings || state.settings;
      state.sync = data.sync || state.sync;

      if (visRes && visRes.ok) {
        applyVisitorResponseToState(visRes, false);
      }

      showDashboardScreen();
      renderAll();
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
  }

  function renderStatusFilterPills() {
    const counts = {
      all: state.orders.length,
      new: 0,
      confirmed: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    };
    for (const o of state.orders) {
      const st = o.status || "new";
      if (counts[st] !== undefined) counts[st]++;
    }
    const labels = {
      all: "Всички",
      new: "Нови",
      confirmed: "Потвърдени",
      shipped: "Изпратени",
      delivered: "Доставени",
      cancelled: "Отказани",
    };

    document.querySelectorAll("[data-status-filter]").forEach((btn) => {
      const key = btn.getAttribute("data-status-filter");
      btn.classList.toggle("is-active", key === state.statusFilter);
      btn.textContent = `${labels[key]} (${counts[key] ?? 0})`;
    });
  }

  function getFilteredOrders() {
    const q = state.searchQuery.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, "");

    return state.orders.filter((o) => {
      const st = o.status || "new";
      if (state.statusFilter !== "all" && st !== state.statusFilter) return false;
      if (!q) return true;

      const cust = o.customer || {};
      const itemsText = (o.items || []).map((i) => i.name).join(" ");
      const hay = `${o.orderNumber} ${cust.name} ${cust.phone} ${cust.city} ${cust.office} ${cust.note} ${o.trackingNumber || ""} ${o.adminNote || ""} ${itemsText}`.toLowerCase();
      if (hay.includes(q)) return true;

      if (qDigits.length >= 3) {
        const phoneDigits = String(cust.phone || "").replace(/\D/g, "");
        if (phoneDigits.includes(qDigits)) return true;
      }
      return false;
    });
  }

  function buildCourierCopyBlock(order) {
    const cust = order.customer || {};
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

        return `
          <article class="order-ledger-card" data-order-id="${escapeHtml(order.id)}">
            <div class="order-ledger-head">
              <div class="order-num-group">
                <span class="order-num-title">${escapeHtml(order.orderNumber)}</span>
                <span class="status-pill ${meta.cls}">${escapeHtml(meta.label)}</span>
                <span class="order-timestamp">${escapeHtml(order.createdAt)}</span>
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
     Catalog Management Rendering & Modals
     ========================================================================== */

  function renderCatalogAdmin() {
    const listEl = document.getElementById("admin-catalog-list");
    if (!listEl) return;

    const catalog = getMergedCatalog().filter((p) => !p.hidden);

    listEl.innerHTML = catalog
      .map(
        (p) => `
        <div class="admin-product-row">
          <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" />
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:2px;">
              <strong style="font-size:15.5px;">${escapeHtml(p.name)}</strong>
              <span class="status-pill ${p.inStock ? "st-delivered" : "st-cancelled"}">
                ${p.inStock ? "В наличност" : "Изчерпан"}
              </span>
              ${
                p.isCustom
                  ? `<span style="font-size:11px;padding:2px 7px;border-radius:4px;background:var(--bg-travertine);font-weight:700;">Добавен от Админ</span>`
                  : ""
              }
            </div>
            <div style="font-size:12.5px;color:var(--ink-secondary);margin-bottom:3px;">
              ${escapeHtml(p.shortNotes)}
            </div>
            <div style="font-size:13.5px;font-weight:800;">
              ${formatEurBgn(p.priceEur)}
            </div>
          </div>

          <div class="admin-product-actions" style="display:flex;gap:8px;flex-wrap:wrap;">
            <button
              type="button"
              class="micro-action-btn"
              data-toggle-stock="${escapeHtml(p.id)}"
              data-next-stock="${p.inStock ? "0" : "1"}"
            >
              ${p.inStock ? "Отбележи Изчерпан" : "Пусни в наличност"}
            </button>
            <button type="button" class="micro-action-btn" data-edit-prod="${escapeHtml(p.id)}">
              Редактирай цена / текст
            </button>
            ${
              p.isCustom
                ? `<button type="button" class="micro-action-btn" data-del-prod="${escapeHtml(p.id)}" style="color:var(--crimson-error);">Премахни</button>`
                : ""
            }
          </div>
        </div>
      `
      )
      .join("");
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
        await window.NurCloud.adminUpdateOrder(order.id, patch, order);
        closeModal();
        await loadBootstrap(false);
        showToast(`Поръчка ${order.orderNumber} е обновена.`);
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
            <label class="field-label">Избери количества артикули *</label>
            <div style="max-height:210px;overflow-y:auto;border:1px solid var(--line-subtle);border-radius:6px;padding:8px 12px;background:var(--bg-alabaster);display:grid;gap:8px;">
              ${catalog
                .map(
                  (p, idx) => `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:13px;">
                  <span>${escapeHtml(p.name)} <strong>(${formatEur(p.priceEur)})</strong></span>
                  <input
                    type="number"
                    min="0"
                    max="99"
                    value="${idx === 0 ? "1" : "0"}"
                    data-mo-prod="${escapeHtml(p.id)}"
                    class="form-input"
                    style="width:70px;padding:5px 8px;text-align:center;"
                  />
                </div>
              `
                )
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
        showToast("Поръчката е записана успешно!");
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
              priceEur: 10,
              qty: 1,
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
                <option value="perfume">Муск парфюм за мазане (10 €)</option>
                <option value="rug">Кадифен килим (15 €)</option>
              </select>
            </div>
            <div>
              <label class="field-label" for="np-price">Цена в евро (€) *</label>
              <input type="number" id="np-price" class="form-input" value="10" min="1" step="0.5" required />
            </div>
          </div>

          <div>
            <label class="field-label" for="np-name">Име на продукта *</label>
            <input type="text" id="np-name" class="form-input" placeholder="напр. Al-Rehab White Musk 6 ml" required />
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
      if (priceInp) priceInp.value = typeSel.value === "rug" ? "15" : "10";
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
      try {
        const res = await window.NurCloud.adminSaveProduct({
          type: document.getElementById("np-type").value,
          priceEur: Number(document.getElementById("np-price").value) || 10,
          name: document.getElementById("np-name").value.trim(),
          shortNotes: document.getElementById("np-notes").value.trim(),
          image,
          inStock: true,
        });
        state.customProducts = res.customProducts || state.customProducts;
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

    openModal(`
      <button type="button" class="close-btn modal-close-floating" data-close-modal="1" aria-label="Затвори">✕</button>
      <div class="modal-padded">
        <span class="eyebrow-label" style="margin-bottom:4px;">Редакция на артикул</span>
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
              <label class="field-label" for="ep-stock">Наличност</label>
              <select id="ep-stock" class="form-select">
                <option value="1" ${prod.inStock ? "selected" : ""}>В наличност</option>
                <option value="0" ${!prod.inStock ? "selected" : ""}>Изчерпан</option>
              </select>
            </div>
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

    document.getElementById("edit-prod-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const res = await window.NurCloud.adminOverrideProduct(prod.id, {
          name: document.getElementById("ep-name").value.trim(),
          priceEur: Number(document.getElementById("ep-price").value),
          inStock: document.getElementById("ep-stock").value === "1",
          shortNotes: document.getElementById("ep-notes").value.trim(),
        });
        state.productOverrides = res.productOverrides || state.productOverrides;
        state.customProducts = res.customProducts || state.customProducts;
        closeModal();
        renderCatalogAdmin();
        showToast("Промените по артикула са запазени!");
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

    const csvEscape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

    const lines = [
      headers.map(csvEscape).join(","),
      ...rows.map((o) => {
        const cust = o.customer || {};
        const itemsStr = (o.items || []).map((i) => `${i.name} x${i.qty}`).join("; ");
        return [
          o.orderNumber,
          o.createdAt,
          (STATUS_META[o.status] || STATUS_META.new).label,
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

    const ov =
      (prof.ip && state.cityOverrides && state.cityOverrides[prof.ip]) ||
      (prof.vid && state.cityOverridesByVid && state.cityOverridesByVid[prof.vid]) ||
      null;
    const effectiveCity = (ov && ov.ci) || prof.ci || "Неуточнен град";
    const effectiveCountry = (ov && ov.cn) || prof.cn || "България";
    const effectiveFlag = (ov && ov.flag) || prof.flag || "🇧🇬";
    const localBlocked = Boolean(window.NurCloud?.isLocalOwnerDeviceBlocked?.());
    const cloudBlocked = isVidBlocked(prof.vid);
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

    box.innerHTML = `
      <div class="owner-device-info">
        <div class="owner-device-title">
          <span>${getDeviceIcon(prof.dev)} Моето устройство (#${escapeHtml(prof.vid)})</span>
          ${statusBadge}
        </div>
        <div class="owner-device-sub">
          Текущ Wi-Fi / Мрежа: <strong>${escapeHtml(effectiveFlag)} ${escapeHtml(
      effectiveCity
    )}, ${escapeHtml(effectiveCountry)}</strong>
          ${prof.isp ? ` • ${escapeHtml(prof.isp)}` : ""}
          ${prof.ip ? ` • IP: ${escapeHtml(prof.ip)}` : ""}
        </div>
      </div>

      <div class="owner-device-actions">
        ${quickVarnaBtn}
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

  function openCityOverrideModal({ ip, vid, currentCity, currentCountry = "България", currentCc = "BG" }) {
    const suggested = currentCity && currentCity !== "София" ? currentCity : "Варна";
    const presetCities = ["Варна", "София", "Пловдив", "Бургас", "Русе", "Шумен", "Стара Загора", "Кърджали"];

    openModal(`
      <button type="button" class="close-btn modal-close-floating" data-close-modal="1" aria-label="Затвори">✕</button>
      <div class="modal-padded">
        <span class="eyebrow-label" style="margin-bottom:4px;">Точна локация за Wi-Fi мрежа / устройство</span>
        <h2 style="font-family:var(--font-serif);font-size:27px;margin:0 0 8px;">
          Задай точен град за #${escapeHtml(vid || "")}
        </h2>
        <p style="font-size:13.5px;color:var(--ink-secondary);margin:0 0 14px;">
          Когато български Wi-Fi оператор (Vivacom / A1 / Yettel) регистрира IP адреса си в централата в София, тук можете да зададете реалния град (напр. <strong>Варна</strong>) за всички минали и бъдещи влизания от този Wi-Fi / телефон.
        </p>

        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">
          ${presetCities
            .map(
              (c) =>
                `<button type="button" class="micro-action-btn" data-city-preset="${escapeHtml(
                  c
                )}" style="font-weight:700;">${escapeHtml(c)}</button>`
            )
            .join("")}
        </div>

        <form id="city-override-form" style="display:grid;gap:12px;">
          <div>
            <label class="field-label" for="co-city-inp">Град *</label>
            <input type="text" id="co-city-inp" class="form-input" value="${escapeHtml(
              suggested
            )}" placeholder="напр. Варна" required />
          </div>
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

    document.getElementById("city-override-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const newCity = (document.getElementById("co-city-inp")?.value || "").trim();
      if (!newCity) return;
      try {
        await window.NurCloud.adminSetVisitorCityOverride({
          ip,
          vid,
          city: newCity,
          countryCode: currentCc || "BG",
          countryName: currentCountry || "България",
        });
        closeModal();
        await loadVisitorsData(false);
        showToast(`Локацията е обновена на: ${newCity}!`);
      } catch (err) {
        showToast(err.message || "Грешка при запис на града.");
      }
    });
  }

  function renderVisitorsDashboard() {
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
    const myVid = state.currentDeviceProfile ? state.currentDeviceProfile.vid : "";

    const rowsHtml = visibleRows
      .map((v) => {
        const isLive = state.freshLiveVisitIds.has(v.id);
        const isMe = Boolean(myVid && v.vid === myVid);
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

    const csvEscape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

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

  function switchAdminTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-admin-tab") === tabName);
    });
    ["orders", "visitors", "catalog", "settings"].forEach((t) => {
      const panel = document.getElementById(`tab-panel-${t}`);
      if (panel) panel.style.display = t === tabName ? "block" : "none";
    });
    if (tabName === "visitors") {
      loadVisitorsData(false);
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
      handleLogout();
      showToast("Излязохте от Админ панела.");
    });

    document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchAdminTab(btn.getAttribute("data-admin-tab")));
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

      if (e.target.closest("#pin-my-wifi-varna-btn")) {
        try {
          await window.NurCloud.adminSetVisitorCityOverride({
            ip: prof.ip,
            vid: prof.vid,
            city: "Варна",
            countryCode: "BG",
            countryName: "България",
          });
          await loadVisitorsData(false);
          showToast("Вашият Wi-Fi / телефон вече се отчита като: 🇧🇬 Варна, България!");
        } catch (err) {
          showToast(err.message || "Грешка при промяна на града.");
        }
        return;
      }

      if (e.target.closest("#edit-my-wifi-city-btn")) {
        const ov =
          (prof.ip && state.cityOverrides && state.cityOverrides[prof.ip]) ||
          (prof.vid && state.cityOverridesByVid && state.cityOverridesByVid[prof.vid]) ||
          null;
        openCityOverrideModal({
          ip: prof.ip,
          vid: prof.vid,
          currentCity: (ov && ov.ci) || prof.ci || "Варна",
          currentCountry: (ov && ov.cn) || prof.cn || "България",
          currentCc: (ov && ov.cc) || prof.cc || "BG",
        });
        return;
      }

      if (e.target.closest("#toggle-block-my-device-btn")) {
        const localBlocked = Boolean(window.NurCloud?.isLocalOwnerDeviceBlocked?.());
        const cloudBlocked = isVidBlocked(prof.vid);
        const nextBlocked = !(localBlocked || cloudBlocked);
        try {
          await window.NurCloud.adminSetDeviceBlocked({
            vid: prof.vid,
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
          openCityOverrideModal({
            ip: target.ip,
            vid: target.vid,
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
        const isMe = Boolean(state.currentDeviceProfile && state.currentDeviceProfile.vid === vid);
        try {
          await window.NurCloud.adminSetDeviceBlocked({
            vid,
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
        await window.NurCloud.adminUpdateOrder(orderId, { status: newStatus }, existing);
        await loadBootstrap(false);
        showToast(`Статусът е променен на: ${(STATUS_META[newStatus] || STATUS_META.new).label}`);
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
          await window.NurCloud.adminDeleteOrder(orderId);
          await loadBootstrap(false);
          showToast(`Поръчка ${order.orderNumber} е изтрита.`);
        } catch (err) {
          showToast(err.message);
        }
      }
    });

    document.getElementById("admin-add-product-btn")?.addEventListener("click", openAddCustomProductModal);

    document.getElementById("admin-catalog-list")?.addEventListener("click", async (e) => {
      const stockBtn = e.target.closest("[data-toggle-stock]");
      if (stockBtn) {
        const prodId = stockBtn.getAttribute("data-toggle-stock");
        const inStock = stockBtn.getAttribute("data-next-stock") === "1";
        try {
          const res = await window.NurCloud.adminOverrideProduct(prodId, { inStock });
          state.productOverrides = res.productOverrides || state.productOverrides;
          state.customProducts = res.customProducts || state.customProducts;
          renderCatalogAdmin();
          showToast(inStock ? "Артикулът отново е В наличност." : "Артикулът е отбелязан като Изчерпан.");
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
