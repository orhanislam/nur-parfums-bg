/* ==========================================================================
   NUR BOUTIQUE — Муск Парфюми за Мазане (10 €) & Килим (15 €)
   Първо парфюмите със сребристо 6 ml рол-он шишенце, после реалният килим
   Доставката е изцяло за сметка на купувача
   ========================================================================== */

(function () {
  "use strict";

  const BGN_PER_EUR = 1.95583;

  const STORAGE_KEYS = {
    CART: "nur_boutique_cart_v3",
    FAVS: "nur_boutique_favs_v3",
    ORDERS: "nur_boutique_orders_v3",
    CUSTOM_PRODUCTS: "nur_boutique_custom_products_v3",
  };

  /** @type {Array<Object>} */
  const DEFAULT_PRODUCTS = [
    // ==================== 1. МУСК ПАРФЮМИ ЗА МАЗАНЕ (10.00 €) ====================
    {
      id: "al-rehab-choco-musk",
      type: "perfume",
      name: "Al-Rehab Choco Musk (Шоко Муск)",
      subtitle: "6 ml рол-он шишенце • 0% Алкохол",
      badge: "0% Алкохол • 6 ml Рол-он",
      priceEur: 10,
      image: "images/choco-musk.jpg?v=3",
      shortNotes: "Млечен шоколад, бурбонска ванилия, канела и мек бял мускус",
      description:
        "Оригинален концентриран муск парфюм за мазане Al-Rehab Choco Musk в стъклено рол-он шишенце 6 ml със сребриста капачка и оригинална кутийка. Топъл, сладък и много траен аромат на млечен шоколад, ванилия и чист мускус без капка спирт.",
      specs: {
        format: "6 ml стъклено рол-он шишенце със сребриста капачка + оригинална триъгълна кутийка",
        composition: "100% концентрирано парфюмно масло (Free from Alcohol)",
        scent: "Ванилия, млечен шоколад, бял мускус, топъл кехлибар",
      },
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
      description:
        "Класически безалкохолен муск за мазане Al-Rehab Musk Al Madinah в 6 ml стъклено рол-он шишенце със сребриста капачка. Автентичен чист мускус и меко сандалово дърво с дълготраен ефект.",
      specs: {
        format: "6 ml стъклено рол-он шишенце със сребриста капачка + оригинална триъгълна кутийка",
        composition: "Концентрирано безалкохолно парфюмно масло (0% алкохол)",
        scent: "Медински бял мускус, сандалово дърво, ориенталска чистота",
      },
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
      description:
        "Слънчев и екзотичен концентриран рол-он парфюм за мазане Al-Rehab Zahrat Hawaii (6 ml стъклено шишенце със сребриста капачка). Свежо съчетание от кокос, ананас, цитруси и мек сладък мускус без алкохол.",
      specs: {
        format: "6 ml стъклено рол-он шишенце със сребриста капачка + оригинална триъгълна кутийка",
        composition: "Концентрирано парфюмно масло (0% алкохол)",
        scent: "Кокос, ананас, екзотични цветя и сладък мускус",
      },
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
      description:
        "Ефирен и нежен безалкохолен муск парфюм за мазане Al-Rehab Diala в 6 ml стъклено рол-он шишенце със сребриста капачка. Фин букет от бели цветя, мека ванилия и пудрен мускус.",
      specs: {
        format: "6 ml стъклено рол-он шишенце със сребриста капачка + оригинална триъгълна кутийка",
        composition: "Концентрирано парфюмно масло (0% алкохол)",
        scent: "Бели цветя, пудрена ванилия, плодови нотки и розов мускус",
      },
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
      description:
        "Стилен и свеж безалкохолен рол-он парфюм за мазане Al-Rehab Strovolos (6 ml стъклено шишенце със сребриста капачка). Чист мъжки и унисекс характер със зелени цитрусови акорди, кедър и дълготраен мускус.",
      specs: {
        format: "6 ml стъклено рол-он шишенце със сребриста капачка + оригинална триъгълна кутийка",
        composition: "Концентрирано парфюмно масло (0% алкохол)",
        scent: "Цитрус, лавандула, кедрово дърво, ветивер и мускус",
      },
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
      description:
        "Богат ориенталски муск за мазане Al-Rehab Diwan в 6 ml стъклено рол-он шишенце със сребриста капачка. Топъл, плътен и благороден аромат с нотки на кехлибар, ориенталски подправки и мека мускусна основа.",
      specs: {
        format: "6 ml стъклено рол-он шишенце със сребриста капачка + оригинална триъгълна кутийка",
        composition: "Концентрирано парфюмно масло (0% алкохол)",
        scent: "Ориенталски мускус, кехлибар, подправки и благородни дървесини",
      },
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
      description:
        "Освежаващ концентриран парфюм за мазане Al-Rehab Blue в 6 ml стъклено рол-он шишенце със сребриста капачка. Съчетава прохладни цитрусово-морски нотки с чист мускус за ежедневно носене.",
      specs: {
        format: "6 ml стъклено рол-он шишенце със сребриста капачка + оригинална триъгълна кутийка",
        composition: "Концентрирано парфюмно масло (0% алкохол)",
        scent: "Бергамот, морски бриз, дървесен амбър и чист мускус",
      },
    },

    // ==================== 2. РЕАЛНИЯТ КИЛИМ НА МАГАЗИНА (15.00 €) ====================
    {
      id: "rug-cream-copper-gold",
      type: "rug",
      featuredShowcase: true,
      name: "Кадифен Килим (Сеждаде) с Противоплъзгаща Основа",
      subtitle: "Мек микроплюш / кадифе + противоплъзгащ гръб • ~ 70 × 110 см",
      badge: "Наличен • Противоплъзгащ гръб",
      priceEur: 15,
      image: "images/rug-real-main.jpg?v=3",
      detailImage: "images/rug-real-detail.jpg?v=3",
      backingImage: "images/rug-real-backing.jpg?v=3",
      shortNotes: "Мек кремав микроплюш / кадифе, противоплъзгаща основа с точки, обшит кант и златисти ресни",
      description:
        "Мек и комфортен килим (сеждаде) в светъл кремав цвят с медно-кафява двойна арка (михраб) и релефен бордюр. Лицевата част е от нежен късокосместо микроплюш / кадифе, а долната страна е със специална тъмна противоплъзгаща основа със силиконови точки, която не позволява хлъзгане върху плочки, паркет и ламинат. Завършен със здрав сив овърлог кант и пришити златисто-жълти ресни.",
      specs: {
        topMaterial: "100% мек микроплюш / полиестерно кадифе (нежно на допир, лесно за почистване)",
        backingMaterial: "Противоплъзгащ текстилен гръб със силиконови точки против пързаляне",
        edges: "Здрав сив овърлог шев по ръбовете + гъсти златисто-жълти ресни",
        format: "Стандартен размер ~ 70 × 110 см",
        composition: "Мек микроплюш отгоре + противоплъзгаща основа със силиконови точки отдолу",
        scent: "Светло кремаво с медно-кафява орнаментика, сив овърлог кант и златни ресни",
      },
    },
  ];

  /* ==========================================================================
     Helpers & State
     ========================================================================== */

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      // ignore quota errors
    }
  }

  const state = {
    customProducts: loadJson(STORAGE_KEYS.CUSTOM_PRODUCTS, []),
    activeCategory: "all", // 'all' | 'perfume' | 'rug'
    favoritesOnly: false,
    searchQuery: "",
    favorites: loadJson(STORAGE_KEYS.FAVS, []),
    cart: loadJson(STORAGE_KEYS.CART, []),
    deliveryMethod: "econt_office",
    orders: loadJson(STORAGE_KEYS.ORDERS, []),
  };

  function getAllProducts() {
    const all = [...state.customProducts, ...DEFAULT_PRODUCTS];
    const perfumes = all.filter((p) => p.type === "perfume");
    const rugs = all.filter((p) => p.type === "rug");
    return [...perfumes, ...rugs];
  }

  function toBgn(eur) {
    return (eur * BGN_PER_EUR).toFixed(2);
  }

  function formatEurMain(eur) {
    return `${Number(eur).toFixed(2)} €`;
  }

  function formatEurAndBgn(eur) {
    return `${Number(eur).toFixed(2)} € (${toBgn(eur)} лв.)`;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(message) {
    const container = document.getElementById("toast-container");
    if (!container) return;
    const el = document.createElement("div");
    el.className = "toast-msg";
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.25s ease";
      setTimeout(() => el.remove(), 260);
    }, 2800);
  }

  /* ==========================================================================
     Render Ordered Catalog (1. Musk Perfumes -> 2. Real Rug Showcase)
     ========================================================================== */

  function buildCardHtml(product) {
    const isFav = state.favorites.includes(product.id);
    const badgeClass = product.type === "perfume" ? "alcohol-free" : "rug-badge";

    return `
      <article class="product-card" data-product-card="${escapeHtml(product.id)}">
        <div class="product-media" data-action="quickview" data-id="${escapeHtml(product.id)}">
          <div class="product-badges">
            <span class="product-tag ${badgeClass}">${escapeHtml(product.badge)}</span>
          </div>
          <button type="button"
            class="fav-toggle-btn ${isFav ? "is-fav" : ""}"
            data-action="toggle-fav"
            data-id="${escapeHtml(product.id)}"
            aria-label="Добави в любими">
            ${isFav ? "♥" : "♡"}
          </button>
          <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" decoding="async" />
          <button type="button"
            class="quickview-overlay-btn"
            data-action="quickview"
            data-id="${escapeHtml(product.id)}">
            Виж описание &amp; детайли
          </button>
        </div>

        <div class="product-body">
          <div class="product-meta-top">
            <span>${escapeHtml(product.subtitle)}</span>
          </div>
          <h3 class="product-name" data-action="quickview" data-id="${escapeHtml(product.id)}">
            ${escapeHtml(product.name)}
          </h3>
          <p class="product-notes-line">${escapeHtml(product.shortNotes)}</p>

          <div class="product-footer">
            <div class="price-block">
              <span class="price-eur-main">${formatEurMain(product.priceEur)}</span>
              <span class="price-bgn-sub">${toBgn(product.priceEur)} лв.</span>
            </div>
            <div class="shipping-micro-note">+ доставка за сметка на купувача</div>

            <div class="card-actions">
              <button type="button"
                class="add-bag-btn"
                data-action="add-cart"
                data-id="${escapeHtml(product.id)}">
                Добави в количката
              </button>
              <button type="button"
                class="quick-econt-btn"
                data-action="instant-econt"
                data-id="${escapeHtml(product.id)}"
                title="Бърза поръчка с Еконт / Спиди">
                Поръчай
              </button>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  function buildFeaturedRugShowcaseHtml(rug) {
    return `
      <article class="featured-rug-showcase" data-product-card="${escapeHtml(rug.id)}">
        <div class="rug-gallery-trio">
          <div class="rug-gallery-frame main-frame" data-action="quickview" data-id="${escapeHtml(rug.id)}" data-img="${escapeHtml(rug.image)}">
            <img src="${escapeHtml(rug.image)}" alt="${escapeHtml(rug.name)} — цял вид" decoding="async" />
            <span class="rug-angle-caption">1. Цял вид в студио</span>
          </div>
          <div class="rug-gallery-stack">
            <div class="rug-gallery-frame" data-action="quickview" data-id="${escapeHtml(rug.id)}" data-img="${escapeHtml(rug.detailImage || rug.image)}">
              <img src="${escapeHtml(rug.detailImage || rug.image)}" alt="${escapeHtml(rug.name)} — детайл на кадифето и ресните" decoding="async" />
              <span class="rug-angle-caption">2. Мек микроплюш &amp; ресни</span>
            </div>
            <div class="rug-gallery-frame" data-action="quickview" data-id="${escapeHtml(rug.id)}" data-img="${escapeHtml(rug.backingImage || rug.image)}">
              <img src="${escapeHtml(rug.backingImage || rug.image)}" alt="${escapeHtml(rug.name)} — противоплъзгащ гръб със силиконови точки" decoding="async" />
              <span class="rug-angle-caption">3. Противоплъзгащ гръб</span>
            </div>
          </div>
        </div>

        <div class="rug-showcase-body">
          <span class="eyebrow-label" style="margin-bottom:4px;">${escapeHtml(rug.badge)}</span>
          <h3 class="rug-showcase-title">${escapeHtml(rug.name)}</h3>
          <p class="rug-showcase-desc">${escapeHtml(rug.description)}</p>

          <div class="specs-box" style="margin:0 0 16px;">
            <div class="spec-row">
              <span class="spec-label">Лицев плат</span>
              <span>${escapeHtml(rug.specs?.topMaterial || "Мек микроплюш / кадифе")}</span>
            </div>
            <div class="spec-row">
              <span class="spec-label">Долен гръб</span>
              <span>${escapeHtml(rug.specs?.backingMaterial || "Противоплъзгаща основа със силиконови точки")}</span>
            </div>
            <div class="spec-row">
              <span class="spec-label">Кант &amp; ресни</span>
              <span>${escapeHtml(rug.specs?.edges || "Обшит овърлог кант + златисти ресни")}</span>
            </div>
            <div class="spec-row">
              <span class="spec-label">Размер</span>
              <span>${escapeHtml(rug.specs?.format || "~ 70 × 110 см")}</span>
            </div>
          </div>

          <div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;">
            <div>
              <span style="font-size:26px;font-weight:800;color:var(--ink-primary);">${formatEurMain(rug.priceEur)}</span>
              <span style="font-size:14px;font-weight:600;color:var(--ink-muted);margin-left:6px;">(${toBgn(rug.priceEur)} лв.)</span>
            </div>
            <span style="font-size:12px;color:var(--ink-muted);font-weight:600;">+ доставка за сметка на купувача</span>
          </div>

          <div class="rug-showcase-actions">
            <button type="button" class="btn-primary" data-action="add-cart" data-id="${escapeHtml(rug.id)}">
              Добави в количката
            </button>
            <button type="button" class="btn-secondary" data-action="instant-econt" data-id="${escapeHtml(rug.id)}">
              Поръчай с Еконт / Спиди
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function renderCatalog() {
    const perfumesBlock = document.getElementById("perfumes-section");
    const rugsBlock = document.getElementById("rugs-section");
    const perfumesGrid = document.getElementById("perfumes-grid");
    const rugsShowcase = document.getElementById("rugs-showcase-container");
    const rugsGrid = document.getElementById("rugs-grid");
    const emptyBox = document.getElementById("empty-search-box");
    if (!perfumesBlock || !rugsBlock || !perfumesGrid || !rugsShowcase || !rugsGrid || !emptyBox) return;

    const q = state.searchQuery.trim().toLowerCase();
    const matchesFilter = (p) => {
      if (state.favoritesOnly && !state.favorites.includes(p.id)) return false;
      if (state.activeCategory !== "all" && p.type !== state.activeCategory) return false;
      if (q) {
        const hay = `${p.name} ${p.subtitle} ${p.shortNotes} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    };

    const all = getAllProducts();
    const perfumes = all.filter((p) => p.type === "perfume" && matchesFilter(p));
    const rugs = all.filter((p) => p.type === "rug" && matchesFilter(p));

    if (perfumes.length === 0 && rugs.length === 0) {
      perfumesBlock.style.display = "none";
      rugsBlock.style.display = "none";
      emptyBox.style.display = "block";
      return;
    }

    emptyBox.style.display = "none";

    if (perfumes.length > 0) {
      perfumesBlock.style.display = "block";
      perfumesGrid.innerHTML = perfumes.map(buildCardHtml).join("");
    } else {
      perfumesBlock.style.display = "none";
      perfumesGrid.innerHTML = "";
    }

    if (rugs.length > 0) {
      rugsBlock.style.display = "block";
      const featuredRug = rugs.find((r) => r.featuredShowcase && r.detailImage);
      const extraRugs = rugs.filter((r) => r !== featuredRug);
      rugsShowcase.innerHTML = featuredRug ? buildFeaturedRugShowcaseHtml(featuredRug) : "";
      rugsGrid.innerHTML = extraRugs.map(buildCardHtml).join("");
      rugsGrid.style.display = extraRugs.length > 0 ? "grid" : "none";
    } else {
      rugsBlock.style.display = "none";
      rugsShowcase.innerHTML = "";
      rugsGrid.innerHTML = "";
    }
  }

  function syncCategoryTabs() {
    document.querySelectorAll(".cat-tab").forEach((btn) => {
      const cat = btn.getAttribute("data-cat");
      btn.classList.toggle("is-active", !state.favoritesOnly && cat === state.activeCategory);
    });
    const favBtn = document.getElementById("favorites-filter-btn");
    if (favBtn) {
      favBtn.style.borderColor = state.favoritesOnly ? "var(--ink-primary)" : "";
    }
    const favBadge = document.getElementById("fav-count-badge");
    if (favBadge) favBadge.textContent = String(state.favorites.length);
  }

  /* ==========================================================================
     Shopping Cart & Buyer-Paid Delivery Checkout
     ========================================================================== */

  function addToCart(productId, qty) {
    const product = getAllProducts().find((p) => p.id === productId);
    if (!product) return;

    const existing = state.cart.find((item) => item.productId === product.id);
    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({
        productId: product.id,
        name: product.name,
        subtitle: product.subtitle,
        image: product.image,
        priceEur: product.priceEur,
        qty,
      });
    }

    saveJson(STORAGE_KEYS.CART, state.cart);
    renderCart();
    showToast(`Добавено в количката: ${product.name}`);
  }

  function updateCartQty(productId, delta) {
    const idx = state.cart.findIndex((i) => i.productId === productId);
    if (idx === -1) return;
    state.cart[idx].qty += delta;
    if (state.cart[idx].qty <= 0) {
      state.cart.splice(idx, 1);
    }
    saveJson(STORAGE_KEYS.CART, state.cart);
    renderCart();
  }

  function removeCartItem(productId) {
    state.cart = state.cart.filter((i) => i.productId !== productId);
    saveJson(STORAGE_KEYS.CART, state.cart);
    renderCart();
  }

  function computeCartTotals() {
    const subtotalEur = state.cart.reduce((sum, item) => sum + item.priceEur * item.qty, 0);
    const totalCount = state.cart.reduce((sum, item) => sum + item.qty, 0);
    return { subtotalEur, totalCount };
  }

  function renderCart() {
    const totals = computeCartTotals();

    const badge = document.getElementById("cart-count-badge");
    if (badge) badge.textContent = String(totals.totalCount);

    const container = document.getElementById("cart-items-container");
    const checkoutWrap = document.getElementById("cart-checkout-wrap");
    const footerBox = document.getElementById("cart-drawer-footer");
    if (!container || !checkoutWrap || !footerBox) return;

    if (state.cart.length === 0) {
      container.innerHTML = `
        <div class="cart-empty">
          <p style="font-family:var(--font-serif);font-size:24px;color:var(--ink-primary);margin:0 0 8px;">Количката Ви е празна</p>
          <p style="font-size:13.5px;margin:0 0 20px;">Изберете муск парфюм за мазане (10 €) или килим (15 €) от каталога.</p>
          <button type="button" class="btn-primary" id="empty-cart-browse-btn">Към продуктите</button>
        </div>
      `;
      checkoutWrap.style.display = "none";
      footerBox.style.display = "none";
      document.getElementById("empty-cart-browse-btn")?.addEventListener("click", () => {
        closeAllOverlays();
        document.getElementById("perfumes-section")?.scrollIntoView({ behavior: "smooth" });
      });
      return;
    }

    checkoutWrap.style.display = "block";
    footerBox.style.display = "block";

    container.innerHTML = `
      <div class="cart-items-list">
        ${state.cart
          .map(
            (item) => `
          <div class="cart-item">
            <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" />
            <div>
              <h3 class="cart-item-title">${escapeHtml(item.name)}</h3>
              <p class="cart-item-variant">${escapeHtml(item.subtitle)}</p>
              <div class="qty-controls">
                <button type="button" class="qty-btn" data-cart-dec="${escapeHtml(item.productId)}" aria-label="Намали">−</button>
                <span class="qty-val">${item.qty}</span>
                <button type="button" class="qty-btn" data-cart-inc="${escapeHtml(item.productId)}" aria-label="Увеличи">+</button>
              </div>
            </div>
            <div class="cart-item-right">
              <strong>${formatEurMain(item.priceEur * item.qty)}</strong>
              <span style="font-size:11.5px;color:var(--ink-muted);">${toBgn(item.priceEur * item.qty)} лв.</span>
              <button type="button" class="remove-item-btn" data-cart-rem="${escapeHtml(item.productId)}">Премахни</button>
            </div>
          </div>
        `
          )
          .join("")}
      </div>
    `;

    document.getElementById("subtotal-display").textContent = formatEurAndBgn(totals.subtotalEur);
    document.getElementById("grand-total-display").textContent = `${formatEurAndBgn(totals.subtotalEur)} + доставка`;
  }

  /* ==========================================================================
     Modals
     ========================================================================== */

  function openCartDrawer() {
    closeCenterModal();
    document.getElementById("global-backdrop")?.classList.add("is-open");
    document.getElementById("cart-drawer")?.classList.add("is-open");
    document.body.style.overflow = "hidden";
  }

  function openCenterModal(innerHtml) {
    document.getElementById("cart-drawer")?.classList.remove("is-open");
    const dialog = document.getElementById("center-modal-dialog");
    const wrap = document.getElementById("center-modal-wrap");
    const backdrop = document.getElementById("global-backdrop");
    if (!dialog || !wrap || !backdrop) return;
    dialog.innerHTML = innerHtml;
    backdrop.classList.add("is-open");
    wrap.classList.add("is-open");
    document.body.style.overflow = "hidden";
  }

  function closeCenterModal() {
    document.getElementById("center-modal-wrap")?.classList.remove("is-open");
  }

  function closeAllOverlays() {
    document.getElementById("cart-drawer")?.classList.remove("is-open");
    document.getElementById("center-modal-wrap")?.classList.remove("is-open");
    document.getElementById("global-backdrop")?.classList.remove("is-open");
    document.body.style.overflow = "";
  }

  function openQuickView(productId, initialImg) {
    const product = getAllProducts().find((p) => p.id === productId);
    if (!product) return;
    let activeImg = initialImg || product.image;

    function renderQv() {
      const switcherHtml = product.detailImage
        ? `
          <div style="display:flex;flex-wrap:wrap;gap:7px;margin-bottom:14px;">
            <button type="button" class="cat-tab ${activeImg === product.image ? "is-active" : ""}" id="qv-img-1" style="padding:6px 11px;font-size:12px;">
              1. Цял изглед
            </button>
            <button type="button" class="cat-tab ${activeImg === product.detailImage ? "is-active" : ""}" id="qv-img-2" style="padding:6px 11px;font-size:12px;">
              2. Микроплюш &amp; ресни
            </button>
            ${
              product.backingImage
                ? `<button type="button" class="cat-tab ${activeImg === product.backingImage ? "is-active" : ""}" id="qv-img-3" style="padding:6px 11px;font-size:12px;">
                    3. Противоплъзгащ гръб
                   </button>`
                : ""
            }
          </div>
        `
        : "";

      const specsRowsHtml = product.specs?.topMaterial
        ? `
          <div class="spec-row">
            <span class="spec-label">Лицев плат</span>
            <span>${escapeHtml(product.specs.topMaterial)}</span>
          </div>
          <div class="spec-row">
            <span class="spec-label">Долен гръб</span>
            <span>${escapeHtml(product.specs.backingMaterial)}</span>
          </div>
          <div class="spec-row">
            <span class="spec-label">Кант &amp; ресни</span>
            <span>${escapeHtml(product.specs.edges)}</span>
          </div>
          <div class="spec-row">
            <span class="spec-label">Размер</span>
            <span>${escapeHtml(product.specs.format)}</span>
          </div>
        `
        : `
          <div class="spec-row">
            <span class="spec-label">Опаковка</span>
            <span>${escapeHtml(product.specs?.format || product.subtitle)}</span>
          </div>
          <div class="spec-row">
            <span class="spec-label">Състав</span>
            <span>${escapeHtml(product.specs?.composition || "Високо качество")}</span>
          </div>
          <div class="spec-row">
            <span class="spec-label">Аромат</span>
            <span>${escapeHtml(product.specs?.scent || product.shortNotes)}</span>
          </div>
        `;

      openCenterModal(`
        <button type="button" class="close-btn modal-close-floating" data-close-modal="1" aria-label="Затвори">✕</button>
        <div class="quickview-grid">
          <div class="quickview-image">
            <img src="${escapeHtml(activeImg)}" alt="${escapeHtml(product.name)}" />
          </div>
          <div class="quickview-content">
            <span class="eyebrow-label" style="margin-bottom:6px;">${escapeHtml(product.subtitle)}</span>
            <h2 id="modal-aria-title" style="font-family:var(--font-serif);font-size:29px;font-weight:600;margin:0 0 10px;line-height:1.14;">
              ${escapeHtml(product.name)}
            </h2>
            <div style="display:flex;align-items:baseline;gap:10px;margin-bottom:6px;">
              <span style="font-size:25px;font-weight:800;">${formatEurMain(product.priceEur)}</span>
              <span style="font-size:14px;color:var(--ink-muted);font-weight:600;">(${toBgn(product.priceEur)} лв.)</span>
            </div>
            <p style="font-size:12px;color:var(--ink-muted);margin:0 0 14px;">
              + доставка с Еконт или Спиди за сметка на купувача (с включен Преглед)
            </p>

            ${switcherHtml}

            <p style="font-size:14px;color:var(--ink-secondary);margin:0 0 16px;line-height:1.65;">
              ${escapeHtml(product.description)}
            </p>

            <div class="specs-box">
              ${specsRowsHtml}
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <button type="button" class="btn-primary" id="qv-add-cart-btn">Добави в количката</button>
              <button type="button" class="btn-secondary" id="qv-order-econt-btn">Поръчай веднага</button>
            </div>
          </div>
        </div>
      `);

      document.getElementById("qv-img-1")?.addEventListener("click", () => {
        activeImg = product.image;
        renderQv();
      });
      document.getElementById("qv-img-2")?.addEventListener("click", () => {
        activeImg = product.detailImage;
        renderQv();
      });
      document.getElementById("qv-img-3")?.addEventListener("click", () => {
        activeImg = product.backingImage;
        renderQv();
      });

      document.getElementById("qv-add-cart-btn")?.addEventListener("click", () => {
        addToCart(product.id, 1);
        closeAllOverlays();
      });

      document.getElementById("qv-order-econt-btn")?.addEventListener("click", () => {
        addToCart(product.id, 1);
        openCartDrawer();
        setTimeout(() => {
          document.getElementById("econt-checkout-form")?.scrollIntoView({ behavior: "smooth" });
          document.getElementById("cust-name")?.focus();
        }, 200);
      });
    }

    renderQv();
  }

  function buildOrderSummaryText(order) {
    const itemsLines = order.items
      .map(
        (i) =>
          `• ${i.name} x${i.qty} — ${formatEurMain(i.priceEur * i.qty)} (${toBgn(i.priceEur * i.qty)} лв.)`
      )
      .join("\n");
    return [
      `НОВА ПОРЪЧКА ${order.orderNumber} — NUR BOUTIQUE`,
      `Дата: ${order.createdAt}`,
      `Клиент: ${order.customer.name} | Тел: ${order.customer.phone}`,
      `Доставка (${order.deliveryLabel}): гр./с. ${order.customer.city}, ${order.customer.office}`,
      order.customer.note ? `Бележка: ${order.customer.note}` : null,
      `---`,
      itemsLines,
      `Сума за продуктите: ${formatEurAndBgn(order.subtotalEur)}`,
      `Доставка: За сметка на купувача (с опция Преглед)`,
    ]
      .filter(Boolean)
      .join("\n");
  }

  function openOrderReceiptModal(order) {
    const summaryText = buildOrderSummaryText(order);
    const waUrl = `https://wa.me/?text=${encodeURIComponent(summaryText)}`;

    openCenterModal(`
      <button type="button" class="close-btn modal-close-floating" data-close-modal="1" aria-label="Затвори">✕</button>
      <div class="modal-padded">
        <span class="eyebrow-label" style="color:var(--olive-success);margin-bottom:6px;">Поръчката е приета</span>
        <h2 id="modal-aria-title" style="font-family:var(--font-serif);font-size:31px;margin:0 0 8px;">
          Благодарим Ви, ${escapeHtml(order.customer.name)}!
        </h2>
        <p style="color:var(--ink-secondary);margin:0;">
          Номер на поръчка: <strong>${escapeHtml(order.orderNumber)}</strong> • Изпраща се с опция <strong>Преглед</strong>.
        </p>

        <div class="receipt-box">
          <div style="display:grid;gap:6px;margin-bottom:12px;padding-bottom:12px;border-bottom:1px solid var(--line-subtle);">
            <div><strong>Получател:</strong> ${escapeHtml(order.customer.name)} (${escapeHtml(order.customer.phone)})</div>
            <div><strong>Доставка:</strong> ${escapeHtml(order.deliveryLabel)} — ${escapeHtml(order.customer.city)}, ${escapeHtml(order.customer.office)}</div>
          </div>
          <div style="display:grid;gap:6px;margin-bottom:12px;">
            ${order.items
              .map(
                (i) => `
              <div style="display:flex;justify-content:space-between;">
                <span>${escapeHtml(i.name)} × ${i.qty}</span>
                <strong>${formatEurMain(i.priceEur * i.qty)} (${toBgn(i.priceEur * i.qty)} лв.)</strong>
              </div>`
              )
              .join("")}
          </div>
          <div style="display:flex;justify-content:space-between;padding-top:10px;border-top:1px solid var(--line-subtle);font-size:15.5px;font-weight:800;">
            <span>Сума за продуктите (Наложен платеж):</span>
            <span>${formatEurAndBgn(order.subtotalEur)} + доставка</span>
          </div>
          <div style="font-size:12px;color:var(--ink-muted);margin-top:4px;">
            * Куриерската услуга се заплаща от купувача при получаване.
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          <button type="button" class="btn-primary" id="copy-order-receipt-btn">Копирай поръчката</button>
          <a href="${waUrl}" target="_blank" rel="noopener" class="btn-secondary">Изпрати по WhatsApp</a>
          <button type="button" class="btn-secondary" data-close-modal="1">Обратно към магазина</button>
        </div>
      </div>
    `);

    document.getElementById("copy-order-receipt-btn")?.addEventListener("click", () => {
      navigator.clipboard?.writeText(summaryText);
      showToast("Детайлите на поръчката са копирани!");
    });
  }

  function resizeUploadedImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxW = 720;
          const scale = img.width > maxW ? maxW / img.width : 1;
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.82));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function openOrdersAndAdminModal(defaultTab) {
    const activeTab = defaultTab || "orders";

    function renderView(tab) {
      const ordersHtml =
        state.orders.length === 0
          ? `<p style="color:var(--ink-secondary);padding:16px 0;">Все още няма направени поръчки от това устройство.</p>`
          : state.orders
              .map(
                (o) => `
              <div class="receipt-box" style="margin:12px 0;">
                <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:6px;">
                  <strong>${escapeHtml(o.orderNumber)} • ${escapeHtml(o.createdAt)}</strong>
                  <span style="font-size:11.5px;font-weight:700;color:var(--olive-success);">Наложен платеж + доставка от купувача</span>
                </div>
                <div style="font-size:13px;color:var(--ink-secondary);margin-bottom:6px;">
                  ${escapeHtml(o.customer.name)} (${escapeHtml(o.customer.phone)}) — ${escapeHtml(o.customer.city)}, ${escapeHtml(o.customer.office)}
                </div>
                <div style="font-size:13px;">
                  ${o.items.map((i) => `${escapeHtml(i.name)} ×${i.qty}`).join(", ")}
                </div>
                <div style="margin-top:8px;font-weight:800;">Продукти: ${formatEurAndBgn(o.subtotalEur)} + доставка</div>
              </div>
            `
              )
              .join("");

      const adminFormHtml = `
        <form id="admin-add-item-form" style="display:grid;gap:12px;margin-top:14px;">
          <div class="form-row-2">
            <div>
              <label class="field-label" for="adm-type">Вид артикул</label>
              <select id="adm-type" class="form-select">
                <option value="perfume">Муск парфюм за мазане (10 €)</option>
                <option value="rug">Килим (15 €)</option>
              </select>
            </div>
            <div>
              <label class="field-label" for="adm-price">Цена в евро (€) *</label>
              <input type="number" id="adm-price" class="form-input" value="10" min="1" step="0.5" required />
            </div>
          </div>

          <div>
            <label class="field-label" for="adm-name">Име на артикула *</label>
            <input type="text" id="adm-name" class="form-input" placeholder="напр. Al-Rehab White Musk 6 ml / Кадифен килим" required />
          </div>

          <div>
            <label class="field-label" for="adm-notes">Кратко описание / нотки / цвят *</label>
            <input type="text" id="adm-notes" class="form-input" placeholder="напр. Чист бял мускус за мазане, 0% алкохол" required />
          </div>

          <div class="form-row-2">
            <div>
              <label class="field-label" for="adm-file">Качи снимка от телефона / компютъра</label>
              <input type="file" id="adm-file" class="form-input" accept="image/*" />
            </div>
            <div>
              <label class="field-label" for="adm-preset-img">Или избери студийна снимка</label>
              <select id="adm-preset-img" class="form-select">
                <option value="images/choco-musk.jpg?v=3">Al-Rehab Choco Musk</option>
                <option value="images/musk-al-madinah.jpg?v=3">Al-Rehab Musk Al Madinah</option>
                <option value="images/zahrat-hawaii.jpg?v=3">Al-Rehab Zahrat Hawaii</option>
                <option value="images/diala.jpg?v=3">Al-Rehab Diala</option>
                <option value="images/strovolos.jpg?v=3">Al-Rehab Strovolos</option>
                <option value="images/diwan.jpg?v=3">Al-Rehab Diwan</option>
                <option value="images/al-rehab-blue.jpg?v=3">Al-Rehab Blue</option>
                <option value="images/rug-real-main.jpg?v=3">Кремав кадифен килим със златни ресни</option>
              </select>
            </div>
          </div>

          <button type="submit" class="btn-primary">Добави артикула в магазина</button>
        </form>
      `;

      openCenterModal(`
        <button type="button" class="close-btn modal-close-floating" data-close-modal="1" aria-label="Затвори">✕</button>
        <div class="modal-padded">
          <h2 id="modal-aria-title" style="font-family:var(--font-serif);font-size:29px;margin:0 0 14px;">
            Поръчки &amp; Управление на Магазина
          </h2>
          <div style="display:flex;gap:8px;margin-bottom:16px;border-bottom:1px solid var(--line-subtle);padding-bottom:12px;">
            <button type="button" class="cat-tab ${tab === "orders" ? "is-active" : ""}" id="modal-tab-orders">
              Моите Поръчки (${state.orders.length})
            </button>
            <button type="button" class="cat-tab ${tab === "admin" ? "is-active" : ""}" id="modal-tab-admin">
              + Добави Парфюм / Килим
            </button>
          </div>
          ${tab === "orders" ? ordersHtml : adminFormHtml}
        </div>
      `);

      document.getElementById("modal-tab-orders")?.addEventListener("click", () => renderView("orders"));
      document.getElementById("modal-tab-admin")?.addEventListener("click", () => renderView("admin"));

      const typeSel = document.getElementById("adm-type");
      const priceInp = document.getElementById("adm-price");
      typeSel?.addEventListener("change", () => {
        if (priceInp) priceInp.value = typeSel.value === "rug" ? "15" : "10";
      });

      document.getElementById("admin-add-item-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const type = document.getElementById("adm-type").value;
        const priceEur = Number(document.getElementById("adm-price").value) || (type === "rug" ? 15 : 10);
        const name = document.getElementById("adm-name").value.trim();
        const notes = document.getElementById("adm-notes").value.trim();
        const file = document.getElementById("adm-file")?.files?.[0];
        let image = document.getElementById("adm-preset-img").value;

        if (!name || !notes) return;
        if (file) {
          try {
            image = await resizeUploadedImage(file);
          } catch {
            // fallback
          }
        }

        const newItem = {
          id: "custom-" + Date.now(),
          type,
          name,
          subtitle:
            type === "perfume"
              ? "6 ml рол-он шишенце • 0% Алкохол"
              : "Кадифен килим / Сеждаде • ~ 70 × 110 см",
          badge: type === "perfume" ? "0% Алкохол • 6 ml Рол-он" : "Меко Кадифе",
          priceEur,
          image,
          shortNotes: notes,
          description: `${name} — ${notes}. Изпраща се с Еконт или Спиди с опция Преглед (доставката е за сметка на купувача).`,
          specs: {
            format:
              type === "perfume"
                ? "6 ml стъклено рол-он шишенце със сребриста капачка"
                : "Стандартен размер ~ 70 × 110 см",
            composition: type === "perfume" ? "Концентрирано масло (0% алкохол)" : "Меко плътно кадифе",
            scent: notes,
          },
        };

        state.customProducts.unshift(newItem);
        saveJson(STORAGE_KEYS.CUSTOM_PRODUCTS, state.customProducts);
        state.activeCategory = "all";
        syncCategoryTabs();
        renderCatalog();
        closeAllOverlays();
        showToast(`Добавено: ${name} (${formatEurMain(priceEur)})`);
      });
    }

    renderView(activeTab);
  }

  /* ==========================================================================
     Events
     ========================================================================== */

  function handleCardAction(e) {
    const target = e.target.closest("[data-action]");
    if (!target) return;
    const action = target.getAttribute("data-action");
    const id = target.getAttribute("data-id");

    if (action === "toggle-fav") {
      e.stopPropagation();
      if (state.favorites.includes(id)) {
        state.favorites = state.favorites.filter((x) => x !== id);
      } else {
        state.favorites.push(id);
        showToast("Добавено в Любими ♥");
      }
      saveJson(STORAGE_KEYS.FAVS, state.favorites);
      syncCategoryTabs();
      renderCatalog();
    } else if (action === "add-cart") {
      e.stopPropagation();
      addToCart(id, 1);
    } else if (action === "instant-econt") {
      e.stopPropagation();
      addToCart(id, 1);
      openCartDrawer();
      setTimeout(() => {
        document.getElementById("econt-checkout-form")?.scrollIntoView({ behavior: "smooth" });
        document.getElementById("cust-name")?.focus();
      }, 200);
    } else if (action === "quickview") {
      openQuickView(id, target.getAttribute("data-img") || undefined);
    }
  }

  function initEvents() {
    window.addEventListener(
      "scroll",
      () => {
        document.getElementById("site-header")?.classList.toggle("is-scrolled", window.scrollY > 12);
      },
      { passive: true }
    );

    document.getElementById("hero-featured-open-btn")?.addEventListener("click", () => {
      openQuickView("al-rehab-choco-musk");
    });

    document.getElementById("category-tabs")?.addEventListener("click", (e) => {
      const btn = e.target.closest(".cat-tab");
      if (!btn) return;
      state.activeCategory = btn.getAttribute("data-cat") || "all";
      state.favoritesOnly = false;
      syncCategoryTabs();
      renderCatalog();
    });

    document.getElementById("catalog-search-input")?.addEventListener("input", (e) => {
      state.searchQuery = e.target.value || "";
      renderCatalog();
    });

    document.getElementById("reset-filters-btn")?.addEventListener("click", () => {
      state.activeCategory = "all";
      state.favoritesOnly = false;
      state.searchQuery = "";
      const inp = document.getElementById("catalog-search-input");
      if (inp) inp.value = "";
      syncCategoryTabs();
      renderCatalog();
    });

    document.getElementById("favorites-filter-btn")?.addEventListener("click", () => {
      state.favoritesOnly = !state.favoritesOnly;
      syncCategoryTabs();
      renderCatalog();
      document.getElementById("catalog-section")?.scrollIntoView({ behavior: "smooth" });
    });

    document.getElementById("perfumes-grid")?.addEventListener("click", handleCardAction);
    document.getElementById("rugs-showcase-container")?.addEventListener("click", handleCardAction);
    document.getElementById("rugs-grid")?.addEventListener("click", handleCardAction);

    document.getElementById("open-cart-btn")?.addEventListener("click", openCartDrawer);
    document.getElementById("close-cart-btn")?.addEventListener("click", closeAllOverlays);
    document.getElementById("global-backdrop")?.addEventListener("click", closeAllOverlays);

    document.getElementById("center-modal-wrap")?.addEventListener("click", (e) => {
      if (e.target.id === "center-modal-wrap" || e.target.closest("[data-close-modal]")) {
        closeAllOverlays();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAllOverlays();
    });

    document.getElementById("cart-items-container")?.addEventListener("click", (e) => {
      const dec = e.target.closest("[data-cart-dec]");
      if (dec) return updateCartQty(dec.getAttribute("data-cart-dec"), -1);
      const inc = e.target.closest("[data-cart-inc]");
      if (inc) return updateCartQty(inc.getAttribute("data-cart-inc"), 1);
      const rem = e.target.closest("[data-cart-rem]");
      if (rem) return removeCartItem(rem.getAttribute("data-cart-rem"));
    });

    document.querySelectorAll("[data-delivery]").forEach((card) => {
      card.addEventListener("click", () => {
        state.deliveryMethod = card.getAttribute("data-delivery") || "econt_office";
        document.querySelectorAll("[data-delivery]").forEach((c) => {
          c.classList.toggle("is-selected", c === card);
        });
        const destLabel = document.getElementById("cust-destination-label");
        const destInput = document.getElementById("cust-office");
        if (state.deliveryMethod === "econt_office") {
          if (destLabel) destLabel.textContent = "Офис на Еконт или Спиди *";
          if (destInput) destInput.placeholder = "напр. Офис Еконт Център";
        } else {
          if (destLabel) destLabel.textContent = "Точен личен адрес за доставка *";
          if (destInput) destInput.placeholder = "ул., №, вход, етаж, ап.";
        }
      });
    });

    document.getElementById("econt-checkout-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const errEl = document.getElementById("checkout-error-msg");
      const showErr = (msg) => {
        if (!errEl) return;
        errEl.textContent = msg;
        errEl.style.display = "block";
      };

      if (state.cart.length === 0) return showErr("Количката Ви е празна.");

      const name = (document.getElementById("cust-name")?.value || "").trim();
      const phone = (document.getElementById("cust-phone")?.value || "").trim();
      const city = (document.getElementById("cust-city")?.value || "").trim();
      const office = (document.getElementById("cust-office")?.value || "").trim();
      const note = (document.getElementById("cust-note")?.value || "").trim();

      if (name.length < 3) return showErr("Моля, въведете име и фамилия.");
      if (phone.replace(/[^\d+]/g, "").length < 9) {
        return showErr("Моля, въведете валиден телефонен номер.");
      }
      if (city.length < 2) return showErr("Моля, въведете град или село.");
      if (office.length < 3) {
        return showErr(
          state.deliveryMethod === "econt_office"
            ? "Моля, посочете офис на Еконт или Спиди."
            : "Моля, въведете точен адрес за доставка."
        );
      }

      if (errEl) errEl.style.display = "none";

      const totals = computeCartTotals();
      const orderNumber = `#NUR-${Math.floor(100000 + Math.random() * 900000)}`;
      const nowStr = new Date().toLocaleString("bg-BG", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });

      const order = {
        orderNumber,
        createdAt: nowStr,
        deliveryMethod: state.deliveryMethod,
        deliveryLabel:
          state.deliveryMethod === "econt_office"
            ? "До офис на Еконт / Спиди"
            : "До личен адрес",
        customer: { name, phone, city, office, note },
        items: [...state.cart],
        subtotalEur: totals.subtotalEur,
      };

      state.orders.unshift(order);
      saveJson(STORAGE_KEYS.ORDERS, state.orders);

      state.cart = [];
      saveJson(STORAGE_KEYS.CART, state.cart);
      document.getElementById("econt-checkout-form")?.reset();
      renderCart();

      openOrderReceiptModal(order);
    });

    document.getElementById("my-orders-btn")?.addEventListener("click", () => openOrdersAndAdminModal("orders"));
    document.getElementById("footer-orders-btn")?.addEventListener("click", () => openOrdersAndAdminModal("orders"));
    document.getElementById("open-admin-product-btn")?.addEventListener("click", () => openOrdersAndAdminModal("admin"));
    document.getElementById("footer-admin-btn")?.addEventListener("click", () => openOrdersAndAdminModal("admin"));
  }

  syncCategoryTabs();
  renderCatalog();
  renderCart();
  initEvents();
})();
