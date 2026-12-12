/* ==========================================================================
   MAISON NUR PARFUMS — Interactive Storefront, Fragrance Consultant & Econt Checkout
   ========================================================================== */

(function () {
  "use strict";

  const EUR_RATE = 1.95583;
  const FREE_SHIPPING_BGN = 100;
  const SHIPPING_OFFICE_BGN = 5.9;
  const SHIPPING_ADDRESS_BGN = 7.9;

  const STORAGE_KEYS = {
    CART: "maison_nur_cart_v1",
    FAVS: "maison_nur_favs_v1",
    ORDERS: "maison_nur_orders_v1",
    CUSTOM_PRODUCTS: "maison_nur_custom_products_v1",
    PROMO: "maison_nur_promo_v1",
  };

  /** @type {Array<Object>} */
  const DEFAULT_PRODUCTS = [
    {
      id: "imperial-oud-extrait",
      name: "Imperial Oud & Saffron",
      concentration: "Extrait de Parfum • 38%",
      categories: ["edp", "men", "unisex"],
      genderLabel: "Унисекс / Мъжки",
      family: "oud",
      occasions: ["evening", "gift"],
      alcoholFree: false,
      bestseller: true,
      longevityHrs: 24,
      longevityPct: 98,
      sillagePct: 95,
      image: "images/imperial-oud.jpg",
      shortNotes: "Камбоджански Уд, Шафран, Тъмна Роза, Кожа & Амбър",
      description:
        "Величествен ориенталски екстракт с 38% парфюмна концентрация. Отваря се с топъл ирански шафран и кардамон, преминава през кадифена дамаска роза и завършва с дълбок, опушен агаров уд и златен амбър.",
      pyramid: {
        top: "Ирански шафран, Черен кардамон, Розов пипер",
        heart: "Дамаска роза, Пачули, Тамян от Оман",
        base: "Отлежал камбоджански уд, Сух амбър, Мароканска кожа",
      },
      variants: [
        { label: "5 ml Тестер", ml: 5, priceBgn: 16, oldPriceBgn: null },
        { label: "50 ml", ml: 50, priceBgn: 89, oldPriceBgn: 109 },
        { label: "100 ml", ml: 100, priceBgn: 139, oldPriceBgn: 169 },
      ],
      defaultVariantIdx: 2,
    },
    {
      id: "white-musk-tahara",
      name: "White Musk Tahara Royal",
      concentration: "Чист Атар • 0% Алкохол",
      categories: ["attar", "women", "unisex"],
      genderLabel: "Унисекс • 0% Алкохол",
      family: "musk",
      occasions: ["daily", "sunnah"],
      alcoholFree: true,
      bestseller: true,
      longevityHrs: 18,
      longevityPct: 92,
      sillagePct: 82,
      image: "images/white-musk-tahara.jpg",
      shortNotes: "Бял Мускус Тахара, Цвят от Памук, Бял Лотос & Сандал",
      description:
        "Автентичен гъст бял мускус Тахара без нито капка алкохол. Ухание на съвършена чистота след баня, бял памук и копринена свежест. Само една капка върху пулсовите точки остава активна от сутрин до вечер.",
      pyramid: {
        top: "Цвят от бял памук, Утринна роса, Алдехидна чистота",
        heart: "Бял лотос, Пудрен ирис, Жасминов лист",
        base: "Чист бял мускус Тахара, Млечен сандал, Бял кехлибар",
      },
      variants: [
        { label: "6 ml Кристал", ml: 6, priceBgn: 24, oldPriceBgn: null },
        { label: "12 ml Лукс флакон", ml: 12, priceBgn: 39, oldPriceBgn: 49 },
        { label: "24 ml Семеен", ml: 24, priceBgn: 68, oldPriceBgn: 84 },
      ],
      defaultVariantIdx: 1,
    },
    {
      id: "velvet-rose-amber",
      name: "Velvet Rose & Damask Amber",
      concentration: "Extrait de Parfum • 34%",
      categories: ["edp", "women", "unisex"],
      genderLabel: "Дамски / Унисекс",
      family: "rose",
      occasions: ["evening", "gift"],
      alcoholFree: false,
      bestseller: true,
      longevityHrs: 20,
      longevityPct: 94,
      sillagePct: 91,
      image: "images/velvet-rose-amber.jpg",
      shortNotes: "Дамаска Роза, Сладък Пралин, Карамфил & Златна Смола",
      description:
        "Богат, чувствен и магнетичен букет от тъмна кадифена роза, обгърната в разтопен кехлибар, карамелизиран пралин и благородни ориенталски смоли.",
      pyramid: {
        top: "Сицилиански мандарин, Розов пипер, Малинов нектар",
        heart: "Абсолю от дамаска роза, Иланг-иланг, Карамфил",
        base: "Златен кехлибар, Пралин, Бурбонска ванилия, Бензоин",
      },
      variants: [
        { label: "5 ml Тестер", ml: 5, priceBgn: 15, oldPriceBgn: null },
        { label: "50 ml", ml: 50, priceBgn: 84, oldPriceBgn: 99 },
        { label: "100 ml", ml: 100, priceBgn: 129, oldPriceBgn: 155 },
      ],
      defaultVariantIdx: 2,
    },
    {
      id: "golden-saffron-elixir",
      name: "Golden Saffron & Bourbon",
      concentration: "Extrait de Parfum • 35%",
      categories: ["edp", "unisex", "women", "men"],
      genderLabel: "Унисекс",
      family: "vanilla",
      occasions: ["evening", "daily"],
      alcoholFree: false,
      bestseller: false,
      longevityHrs: 22,
      longevityPct: 96,
      sillagePct: 93,
      image: "images/saffron-elixir.jpg",
      shortNotes: "Червен Шафран, Мадагаскарска Ванилия, Амброксан & Кедър",
      description:
        "Сияен и хипнотичен еликсир, съчетаващ скъпоценен червен шафран с топла мадагаскарска ванилия и кристален амброксан. Събира комплименти във всяка стая.",
      pyramid: {
        top: "Червен шафран, Горчив бадем, Златен бергамот",
        heart: "Египетски жасмин, Вирджински кедър, Топъл канелен лист",
        base: "Мадагаскарска ванилия, Сив амбър, Дървесен мускус",
      },
      variants: [
        { label: "5 ml Тестер", ml: 5, priceBgn: 16, oldPriceBgn: null },
        { label: "50 ml", ml: 50, priceBgn: 88, oldPriceBgn: null },
        { label: "100 ml", ml: 100, priceBgn: 135, oldPriceBgn: 159 },
      ],
      defaultVariantIdx: 2,
    },
    {
      id: "emerald-bergamot-cedar",
      name: "Emerald Bergamot & Cedar",
      concentration: "Eau de Parfum • 28%",
      categories: ["edp", "men", "unisex"],
      genderLabel: "Мъжки / Унисекс",
      family: "fresh",
      occasions: ["daily"],
      alcoholFree: false,
      bestseller: false,
      longevityHrs: 14,
      longevityPct: 86,
      sillagePct: 84,
      image: "images/emerald-bergamot.jpg",
      shortNotes: "Калабрийски Бергамот, Нероли, Атласки Кедър & Ветивер",
      description:
        "Кристално свеж, аристократичен аромат за динамичното ежедневие и офиса. Сочен калабрийски бергамот и зелен чай върху солидна мъжествена основа от атласки кедър и ветивер.",
      pyramid: {
        top: "Калабрийски бергамот, Зелен лимон, Средиземноморско нероли",
        heart: "Сребърен чай, Хвойна, Лавандула и джинджифил",
        base: "Атласки кедър, Хаитянски ветивер, Амброксан",
      },
      variants: [
        { label: "5 ml Тестер", ml: 5, priceBgn: 14, oldPriceBgn: null },
        { label: "50 ml", ml: 50, priceBgn: 79, oldPriceBgn: null },
        { label: "100 ml", ml: 100, priceBgn: 119, oldPriceBgn: 139 },
      ],
      defaultVariantIdx: 2,
    },
    {
      id: "royal-black-musk-attar",
      name: "Black Musk & Aswad Oud",
      concentration: "Чист Атар • 0% Алкохол",
      categories: ["attar", "men", "unisex"],
      genderLabel: "Мъжки • 0% Алкохол",
      family: "oud",
      occasions: ["sunnah", "evening"],
      alcoholFree: true,
      bestseller: true,
      longevityHrs: 24,
      longevityPct: 99,
      sillagePct: 90,
      image: "images/black-musk-attar.jpg",
      shortNotes: "Черен Кралски Мускус, Агаров Уд, Омански Тамян & Сандал",
      description:
        "100% безалкохолно концентрирано парфюмно масло по класическа арабска традиция. Дълбок черен мускус, благороден тамян и тъмен уд в обсидианов кристален флакон със златна стъклена пръчица.",
      pyramid: {
        top: "Черен пипер, Смола от елеми, Индийско орехче",
        heart: "Омански тамян Лубан, Пачули, Сухо кедрово дърво",
        base: "Черен кралски мускус, Индийски уд, Майсорски сандал",
      },
      variants: [
        { label: "6 ml Кристал", ml: 6, priceBgn: 28, oldPriceBgn: null },
        { label: "12 ml Обсидиан", ml: 12, priceBgn: 46, oldPriceBgn: 58 },
        { label: "24 ml Колекционерски", ml: 24, priceBgn: 79, oldPriceBgn: 96 },
      ],
      defaultVariantIdx: 1,
    },
    {
      id: "amber-vanilla-silk",
      name: "Amber Vanilla & Tonka Silk",
      concentration: "Extrait de Parfum • 32%",
      categories: ["edp", "women", "unisex"],
      genderLabel: "Дамски / Унисекс",
      family: "vanilla",
      occasions: ["daily", "evening"],
      alcoholFree: false,
      bestseller: false,
      longevityHrs: 18,
      longevityPct: 91,
      sillagePct: 88,
      image: "images/amber-vanilla-silk.jpg",
      shortNotes: "Бурбонска Ванилия, Печена Тонка, Бял Мед & Кашмир",
      description:
        "Като топъл копринен шал върху кожата — кремообразна бурбонска ванилия, печени зърна тонка и фин бял мед, балансирани от меко кашмирено дърво без натрапчива сладост.",
      pyramid: {
        top: "Цвят от бадем, Крушов нектар, Розов кардамон",
        heart: "Кремообразна ванилия, Бял мед, Heliotrope",
        base: "Печена тонка, Кашмирено дърво, Бял мускус",
      },
      variants: [
        { label: "5 ml Тестер", ml: 5, priceBgn: 15, oldPriceBgn: null },
        { label: "50 ml", ml: 50, priceBgn: 82, oldPriceBgn: null },
        { label: "100 ml", ml: 100, priceBgn: 124, oldPriceBgn: 145 },
      ],
      defaultVariantIdx: 2,
    },
    {
      id: "royal-discovery-coffret",
      name: "Royal Trilogy Подаръчен Комплект",
      concentration: "Луксозна Кутия • 3 Флакона",
      categories: ["gift", "unisex", "edp"],
      genderLabel: "Подаръчен Комплект",
      family: "oud",
      occasions: ["gift", "evening"],
      alcoholFree: false,
      bestseller: true,
      longevityHrs: 22,
      longevityPct: 96,
      sillagePct: 92,
      image: "images/royal-gift-coffret.jpg",
      shortNotes: "Imperial Oud + Golden Saffron + Amber Vanilla в кутия с велур",
      description:
        "Луксозна черна подаръчна кутия с кремав велур и сатенена панделка, включваща трите емблематични парфюмни екстракта на Maison Nur: Imperial Oud, Golden Saffron и Amber Vanilla Silk.",
      pyramid: {
        top: "Флакон 1: Imperial Oud & Saffron (Дървесен & Величествен)",
        heart: "Флакон 2: Golden Saffron & Bourbon (Празничен & Сияен)",
        base: "Флакон 3: Amber Vanilla & Tonka Silk (Топъл & Кадифен)",
      },
      variants: [
        { label: "3 × 15 ml Пътнически сет", ml: 45, priceBgn: 98, oldPriceBgn: 120 },
        { label: "3 × 30 ml Кралски сет", ml: 90, priceBgn: 169, oldPriceBgn: 215 },
      ],
      defaultVariantIdx: 1,
    },
  ];

  /* ==========================================================================
     State Management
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
      // ignore storage quota errors
    }
  }

  const state = {
    customProducts: loadJson(STORAGE_KEYS.CUSTOM_PRODUCTS, []),
    selectedVariants: {}, // productId -> variantIndex
    activeCategory: "all",
    favoritesOnly: false,
    searchQuery: "",
    sortBy: "featured",
    favorites: loadJson(STORAGE_KEYS.FAVS, []),
    cart: loadJson(STORAGE_KEYS.CART, []),
    promoApplied: loadJson(STORAGE_KEYS.PROMO, false),
    deliveryMethod: "econt_office", // 'econt_office' | 'courier_address'
    orders: loadJson(STORAGE_KEYS.ORDERS, []),
    quiz: {
      occasion: "evening",
      family: "oud",
      gender: "unisex",
    },
  };

  function getAllProducts() {
    return [...state.customProducts, ...DEFAULT_PRODUCTS];
  }

  function toEur(bgn) {
    return (bgn / EUR_RATE).toFixed(2);
  }

  function formatBgnEur(bgn) {
    return `${bgn.toFixed(2)} лв. (${toEur(bgn)} €)`;
  }

  function formatBgnShort(bgn) {
    return Number.isInteger(bgn) ? `${bgn} лв.` : `${bgn.toFixed(2)} лв.`;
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
    }, 2900);
  }

  function getSelectedVariantIndex(product) {
    if (typeof state.selectedVariants[product.id] === "number") {
      return state.selectedVariants[product.id];
    }
    return product.defaultVariantIdx || 0;
  }

  /* ==========================================================================
     Catalog Rendering & Filtering
     ========================================================================== */

  function getFilteredProducts() {
    const q = state.searchQuery.trim().toLowerCase();
    let list = getAllProducts().filter((p) => {
      if (state.favoritesOnly && !state.favorites.includes(p.id)) {
        return false;
      }
      if (state.activeCategory !== "all" && !p.categories.includes(state.activeCategory)) {
        return false;
      }
      if (q) {
        const hay = `${p.name} ${p.shortNotes} ${p.concentration} ${p.description} ${p.genderLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (state.sortBy === "price-asc") {
      list.sort((a, b) => {
        const va = a.variants[getSelectedVariantIndex(a)].priceBgn;
        const vb = b.variants[getSelectedVariantIndex(b)].priceBgn;
        return va - vb;
      });
    } else if (state.sortBy === "price-desc") {
      list.sort((a, b) => {
        const va = a.variants[getSelectedVariantIndex(a)].priceBgn;
        const vb = b.variants[getSelectedVariantIndex(b)].priceBgn;
        return vb - va;
      });
    } else if (state.sortBy === "longevity") {
      list.sort((a, b) => (b.longevityHrs || 0) - (a.longevityHrs || 0));
    }
    return list;
  }

  function renderCatalog() {
    const grid = document.getElementById("products-grid");
    if (!grid) return;

    const list = getFilteredProducts();
    if (list.length === 0) {
      grid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 48px 20px; background: var(--bg-paper); border: 1px solid var(--line-subtle); border-radius: var(--radius-md);">
          <p style="font-family: var(--font-serif); font-size: 24px; margin: 0 0 8px;">Няма намерени аромати по този филтър</p>
          <p style="color: var(--ink-secondary); margin: 0 0 18px;">Опитайте с друга дума или покажете цялата колекция.</p>
          <button type="button" class="btn-primary" id="reset-filters-btn">Покажи всички парфюми</button>
        </div>
      `;
      const resetBtn = document.getElementById("reset-filters-btn");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          state.activeCategory = "all";
          state.favoritesOnly = false;
          state.searchQuery = "";
          document.getElementById("catalog-search-input").value = "";
          syncCategoryTabs();
          renderCatalog();
        });
      }
      return;
    }

    grid.innerHTML = list
      .map((product) => {
        const vIdx = getSelectedVariantIndex(product);
        const variant = product.variants[vIdx] || product.variants[0];
        const isFav = state.favorites.includes(product.id);

        const badgesHtml = [
          product.alcoholFree ? `<span class="product-tag alcohol-free">0% Алкохол</span>` : "",
          product.bestseller ? `<span class="product-tag bestseller">Бестселър</span>` : "",
        ]
          .filter(Boolean)
          .join("");

        const sizePillsHtml = product.variants
          .map(
            (v, idx) => `
            <button type="button"
              class="size-pill ${idx === vIdx ? "is-selected" : ""}"
              data-action="select-variant"
              data-id="${escapeHtml(product.id)}"
              data-vidx="${idx}">
              ${escapeHtml(v.label)}
            </button>`
          )
          .join("");

        const oldPriceHtml = variant.oldPriceBgn
          ? `<span class="price-old">${formatBgnShort(variant.oldPriceBgn)}</span>`
          : "";

        return `
          <article class="product-card" data-product-card="${escapeHtml(product.id)}">
            <div class="product-media" data-action="quickview" data-id="${escapeHtml(product.id)}">
              <div class="product-badges">${badgesHtml}</div>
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
                Пирамида на нотките &amp; Детайли
              </button>
            </div>

            <div class="product-body">
              <div class="product-meta-top">
                <span>${escapeHtml(product.concentration)}</span>
                <span>${product.longevityHrs}ч+</span>
              </div>
              <h3 class="product-name" data-action="quickview" data-id="${escapeHtml(product.id)}">
                ${escapeHtml(product.name)}
              </h3>
              <p class="product-notes-line">${escapeHtml(product.shortNotes)}</p>

              <div class="size-pills" aria-label="Избор на разфасовка">
                ${sizePillsHtml}
              </div>

              <div class="product-footer">
                <div class="price-block">
                  <div>
                    <span class="price-bgn">${formatBgnShort(variant.priceBgn)}</span>
                    ${oldPriceHtml}
                  </div>
                  <span class="price-eur">${toEur(variant.priceBgn)} €</span>
                </div>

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
                    title="Директна поръчка с Еконт">
                    Еконт 1-клик
                  </button>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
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
     Fragrance Consultant (Interactive 3-Step Match)
     ========================================================================== */

  function renderQuizRecommendation() {
    const box = document.getElementById("quiz-result-box");
    if (!box) return;

    const products = getAllProducts();
    let bestProduct = products[0];
    let bestScore = -1;

    products.forEach((p) => {
      let score = 0;
      if (p.family === state.quiz.family) score += 5;
      if ((p.occasions || []).includes(state.quiz.occasion)) score += 4;
      if (state.quiz.occasion === "sunnah" && p.alcoholFree) score += 6;
      if (state.quiz.occasion === "gift" && p.categories.includes("gift")) score += 6;
      if (p.categories.includes(state.quiz.gender)) score += 3;
      if (score > bestScore) {
        bestScore = score;
        bestProduct = p;
      }
    });

    const vIdx = getSelectedVariantIndex(bestProduct);
    const variant = bestProduct.variants[vIdx] || bestProduct.variants[0];
    const matchPct = Math.min(99, 88 + Math.max(0, bestScore));

    box.innerHTML = `
      <img src="${escapeHtml(bestProduct.image)}" alt="${escapeHtml(bestProduct.name)}" class="quiz-result-img" />
      <div>
        <div class="quiz-match-label">${matchPct}% СЪВПАДЕНИЕ ЗА ВАС • ${escapeHtml(variant.label)}</div>
        <h3 class="quiz-result-name">${escapeHtml(bestProduct.name)}</h3>
        <p class="quiz-result-notes">${escapeHtml(bestProduct.shortNotes)} — <strong>${formatBgnShort(variant.priceBgn)} (${toEur(variant.priceBgn)} €)</strong></p>
      </div>
      <button type="button" class="btn-brass" id="quiz-add-recommended-btn" data-id="${escapeHtml(bestProduct.id)}">
        Поръчай / В количката
      </button>
    `;

    const addBtn = document.getElementById("quiz-add-recommended-btn");
    if (addBtn) {
      addBtn.addEventListener("click", () => {
        addToCart(bestProduct.id, getSelectedVariantIndex(bestProduct), 1);
        openCartDrawer();
      });
    }
  }

  /* ==========================================================================
     Shopping Cart & Econt Calculation
     ========================================================================== */

  function addToCart(productId, variantIdx, qty) {
    const product = getAllProducts().find((p) => p.id === productId);
    if (!product) return;
    const vIdx = typeof variantIdx === "number" ? variantIdx : getSelectedVariantIndex(product);
    const variant = product.variants[vIdx] || product.variants[0];
    const key = `${product.id}::${variant.label}`;

    const existing = state.cart.find((item) => item.key === key);
    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({
        key,
        productId: product.id,
        name: product.name,
        image: product.image,
        variantLabel: variant.label,
        priceBgn: variant.priceBgn,
        qty,
      });
    }

    saveJson(STORAGE_KEYS.CART, state.cart);
    renderCart();
    showToast(`Добавено: ${product.name} (${variant.label})`);
  }

  function updateCartQty(key, delta) {
    const idx = state.cart.findIndex((i) => i.key === key);
    if (idx === -1) return;
    state.cart[idx].qty += delta;
    if (state.cart[idx].qty <= 0) {
      state.cart.splice(idx, 1);
    }
    saveJson(STORAGE_KEYS.CART, state.cart);
    renderCart();
  }

  function removeCartItem(key) {
    state.cart = state.cart.filter((i) => i.key !== key);
    saveJson(STORAGE_KEYS.CART, state.cart);
    renderCart();
  }

  function computeCartTotals() {
    const subtotalBgn = state.cart.reduce((sum, item) => sum + item.priceBgn * item.qty, 0);
    const discountBgn = state.promoApplied ? +(subtotalBgn * 0.1).toFixed(2) : 0;
    const afterDiscountBgn = Math.max(0, subtotalBgn - discountBgn);
    const isFreeShipping = afterDiscountBgn >= FREE_SHIPPING_BGN || subtotalBgn === 0;
    const baseShipping =
      state.deliveryMethod === "econt_office" ? SHIPPING_OFFICE_BGN : SHIPPING_ADDRESS_BGN;
    const shippingBgn = isFreeShipping ? 0 : baseShipping;
    const grandTotalBgn = +(afterDiscountBgn + shippingBgn).toFixed(2);
    const totalCount = state.cart.reduce((sum, item) => sum + item.qty, 0);

    return {
      subtotalBgn,
      discountBgn,
      afterDiscountBgn,
      isFreeShipping,
      shippingBgn,
      grandTotalBgn,
      totalCount,
    };
  }

  function renderCart() {
    const totals = computeCartTotals();

    const badge = document.getElementById("cart-count-badge");
    if (badge) badge.textContent = String(totals.totalCount);

    // Free shipping bar
    const barText = document.getElementById("shipping-bar-text");
    const barFill = document.getElementById("shipping-progress-fill");
    if (barText && barFill) {
      if (totals.subtotalBgn === 0) {
        barText.textContent = `Безплатна доставка с Еконт при поръчка над ${FREE_SHIPPING_BGN} лв. (${toEur(FREE_SHIPPING_BGN)} €)`;
        barFill.style.width = "0%";
        barFill.classList.remove("is-free");
      } else if (totals.afterDiscountBgn >= FREE_SHIPPING_BGN) {
        barText.innerHTML = `<strong>Поздравления!</strong> Печелите БЕЗПЛАТНА доставка с Еконт + подарък мостра 2 ml.`;
        barFill.style.width = "100%";
        barFill.classList.add("is-free");
      } else {
        const rem = (FREE_SHIPPING_BGN - totals.afterDiscountBgn).toFixed(2);
        const pct = Math.min(96, Math.round((totals.afterDiscountBgn / FREE_SHIPPING_BGN) * 100));
        barText.innerHTML = `Остават още <strong>${rem} лв. (${toEur(Number(rem))} €)</strong> до безплатна доставка с Еконт.`;
        barFill.style.width = `${pct}%`;
        barFill.classList.remove("is-free");
      }
    }

    const container = document.getElementById("cart-items-container");
    const extrasBox = document.getElementById("cart-extras-and-checkout");
    const footerBox = document.getElementById("cart-drawer-footer");
    if (!container || !extrasBox || !footerBox) return;

    if (state.cart.length === 0) {
      container.innerHTML = `
        <div class="cart-empty">
          <p style="font-family:var(--font-serif);font-size:24px;color:var(--ink-primary);margin:0 0 8px;">Количката Ви е празна</p>
          <p style="font-size:13.5px;margin:0 0 20px;">Изберете аромат от колекцията — всяка пратка пътува с Еконт с Преглед и Тест.</p>
          <button type="button" class="btn-primary" id="empty-cart-browse-btn">Разгледай парфюмите</button>
        </div>
      `;
      extrasBox.style.display = "none";
      footerBox.style.display = "none";
      const browseBtn = document.getElementById("empty-cart-browse-btn");
      if (browseBtn) {
        browseBtn.addEventListener("click", () => {
          closeAllOverlays();
          document.getElementById("catalog-section")?.scrollIntoView({ behavior: "smooth" });
        });
      }
      return;
    }

    extrasBox.style.display = "block";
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
              <p class="cart-item-variant">Разфасовка: ${escapeHtml(item.variantLabel)}</p>
              <div class="qty-controls">
                <button type="button" class="qty-btn" data-cart-dec="${escapeHtml(item.key)}" aria-label="Намали количеството">−</button>
                <span class="qty-val">${item.qty}</span>
                <button type="button" class="qty-btn" data-cart-inc="${escapeHtml(item.key)}" aria-label="Увеличи количеството">+</button>
              </div>
            </div>
            <div class="cart-item-right">
              <strong>${(item.priceBgn * item.qty).toFixed(2)} лв.</strong>
              <span style="font-size:11.5px;color:var(--ink-muted);">${toEur(item.priceBgn * item.qty)} €</span>
              <button type="button" class="remove-item-btn" data-cart-rem="${escapeHtml(item.key)}">Премахни</button>
            </div>
          </div>
        `
          )
          .join("")}
      </div>
    `;

    // Delivery method labels
    const officePriceLbl = document.getElementById("deliv-office-price-lbl");
    const addrPriceLbl = document.getElementById("deliv-address-price-lbl");
    if (officePriceLbl) {
      officePriceLbl.textContent = totals.isFreeShipping
        ? "0.00 лв. (БЕЗПЛАТНА)"
        : "5.90 лв. (3.02 €) • 24 ч.";
    }
    if (addrPriceLbl) {
      addrPriceLbl.textContent = totals.isFreeShipping
        ? "0.00 лв. (БЕЗПЛАТНА)"
        : "7.90 лв. (4.04 €) • 24 ч.";
    }

    document.getElementById("subtotal-display").textContent = formatBgnEur(totals.subtotalBgn);

    const discRow = document.getElementById("discount-row");
    const discDisp = document.getElementById("discount-display");
    if (discRow && discDisp) {
      discRow.style.display = state.promoApplied ? "flex" : "none";
      discDisp.textContent = `-${formatBgnEur(totals.discountBgn)}`;
    }

    document.getElementById("shipping-display").textContent = totals.isFreeShipping
      ? "БЕЗПЛАТНА (0.00 лв.)"
      : formatBgnEur(totals.shippingBgn);

    document.getElementById("grand-total-display").textContent = formatBgnEur(totals.grandTotalBgn);
  }

  /* ==========================================================================
     Overlays, Quick View Modal, Order Receipt & Admin Modal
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

  function openQuickView(productId) {
    const product = getAllProducts().find((p) => p.id === productId);
    if (!product) return;
    let vIdx = getSelectedVariantIndex(product);

    function renderModalContent() {
      const variant = product.variants[vIdx] || product.variants[0];
      openCenterModal(`
        <button type="button" class="close-btn modal-close-floating" data-close-modal="1" aria-label="Затвори">✕</button>
        <div class="quickview-grid">
          <div class="quickview-image">
            <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" />
          </div>
          <div class="quickview-content">
            <span class="eyebrow-label" style="margin-bottom:6px;">${escapeHtml(product.concentration)} • ${escapeHtml(product.genderLabel)}</span>
            <h2 id="modal-aria-title" style="font-family:var(--font-serif);font-size:32px;font-weight:600;margin:0 0 10px;line-height:1.12;">
              ${escapeHtml(product.name)}
            </h2>
            <div style="display:flex;align-items:baseline;gap:12px;margin-bottom:14px;">
              <span style="font-size:24px;font-weight:800;">${formatBgnShort(variant.priceBgn)}</span>
              <span style="font-size:14px;color:var(--ink-muted);font-weight:600;">(${toEur(variant.priceBgn)} €)</span>
              ${variant.oldPriceBgn ? `<span class="price-old">${formatBgnShort(variant.oldPriceBgn)}</span>` : ""}
            </div>
            <p style="font-size:14px;color:var(--ink-secondary);margin:0 0 16px;line-height:1.65;">
              ${escapeHtml(product.description)}
            </p>

            <div class="pyramid-box">
              <div class="pyramid-tier">
                <span class="pyramid-tier-label">Връхни</span>
                <span>${escapeHtml(product.pyramid?.top || product.shortNotes)}</span>
              </div>
              <div class="pyramid-tier">
                <span class="pyramid-tier-label">Сърце</span>
                <span>${escapeHtml(product.pyramid?.heart || "Благородни ориенталски акорди")}</span>
              </div>
              <div class="pyramid-tier">
                <span class="pyramid-tier-label">База</span>
                <span>${escapeHtml(product.pyramid?.base || "Мускус, Уд и Кехлибар")}</span>
              </div>
            </div>

            <div class="meters-row">
              <div>
                <div class="meter-label"><span>Трайност</span><span>${product.longevityHrs} часа+</span></div>
                <div class="meter-bar"><div class="meter-fill" style="width:${product.longevityPct || 92}%"></div></div>
              </div>
              <div>
                <div class="meter-label"><span>Шлейф (Проекция)</span><span>Висок</span></div>
                <div class="meter-bar"><div class="meter-fill" style="width:${product.sillagePct || 88}%"></div></div>
              </div>
            </div>

            <div style="margin-bottom:18px;">
              <span class="field-label">Изберете разфасовка:</span>
              <div class="size-pills" id="qv-variant-pills" style="margin-bottom:0;">
                ${product.variants
                  .map(
                    (v, idx) => `
                  <button type="button" class="size-pill ${idx === vIdx ? "is-selected" : ""}" data-qv-idx="${idx}">
                    ${escapeHtml(v.label)} — ${formatBgnShort(v.priceBgn)}
                  </button>
                `
                  )
                  .join("")}
              </div>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <button type="button" class="btn-primary" id="qv-add-cart-btn">Добави в количката</button>
              <button type="button" class="btn-secondary" id="qv-order-econt-btn">Поръчай с Еконт</button>
            </div>
          </div>
        </div>
      `);

      document.querySelectorAll("[data-qv-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          vIdx = Number(btn.getAttribute("data-qv-idx"));
          state.selectedVariants[product.id] = vIdx;
          renderCatalog();
          renderModalContent();
        });
      });

      document.getElementById("qv-add-cart-btn")?.addEventListener("click", () => {
        addToCart(product.id, vIdx, 1);
        closeAllOverlays();
      });

      document.getElementById("qv-order-econt-btn")?.addEventListener("click", () => {
        addToCart(product.id, vIdx, 1);
        openCartDrawer();
        setTimeout(() => {
          document.getElementById("econt-checkout-form")?.scrollIntoView({ behavior: "smooth" });
          document.getElementById("cust-name")?.focus();
        }, 220);
      });
    }

    renderModalContent();
  }

  function buildOrderSummaryText(order) {
    const itemsLines = order.items
      .map((i) => `• ${i.name} (${i.variantLabel}) x${i.qty} — ${(i.priceBgn * i.qty).toFixed(2)} лв.`)
      .join("\n");
    return [
      `ПОРЪЧКА ${order.orderNumber} — MAISON NUR PARFUMS`,
      `Дата: ${order.createdAt}`,
      `Клиент: ${order.customer.name} | Тел: ${order.customer.phone}`,
      `Доставка: ${order.deliveryLabel} — ${order.customer.city}, ${order.customer.office}`,
      order.customer.note ? `Бележка: ${order.customer.note}` : null,
      `---`,
      itemsLines,
      `Подарък мостра (2 ml): ${order.freeSample}`,
      `Общо за плащане (Наложен платеж с Преглед и Тест): ${formatBgnEur(order.grandTotalBgn)}`,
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
        <span class="eyebrow-label" style="color:var(--olive-success);margin-bottom:6px;">Поръчката е приета успешно</span>
        <h2 id="modal-aria-title" style="font-family:var(--font-serif);font-size:32px;margin:0 0 8px;">
          Благодарим Ви, ${escapeHtml(order.customer.name)}!
        </h2>
        <p style="color:var(--ink-secondary);margin:0;">
          Номер на пратката: <strong>${escapeHtml(order.orderNumber)}</strong> • Изпращане с Еконт с включен <strong>Преглед и Тест</strong>.
        </p>

        <div class="receipt-box">
          <div style="display:grid;gap:6px;margin-bottom:12px;padding-bottom:12px;border-bottom:1px solid var(--line-subtle);">
            <div><strong>Получател:</strong> ${escapeHtml(order.customer.name)} (${escapeHtml(order.customer.phone)})</div>
            <div><strong>Доставка:</strong> ${escapeHtml(order.deliveryLabel)} — гр. ${escapeHtml(order.customer.city)}, ${escapeHtml(order.customer.office)}</div>
            <div><strong>Безплатна мостра (2 ml):</strong> ${escapeHtml(order.freeSample)}</div>
          </div>
          <div style="display:grid;gap:6px;margin-bottom:12px;">
            ${order.items
              .map(
                (i) => `
              <div style="display:flex;justify-content:space-between;">
                <span>${escapeHtml(i.name)} (${escapeHtml(i.variantLabel)}) × ${i.qty}</span>
                <strong>${(i.priceBgn * i.qty).toFixed(2)} лв.</strong>
              </div>`
              )
              .join("")}
          </div>
          <div style="display:flex;justify-content:space-between;padding-top:10px;border-top:1px solid var(--line-subtle);font-size:16px;font-weight:800;">
            <span>Общо при доставка (Наложен платеж):</span>
            <span>${formatBgnEur(order.grandTotalBgn)}</span>
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          <button type="button" class="btn-primary" id="copy-order-receipt-btn">Копирай детайлите на поръчката</button>
          <a href="${waUrl}" target="_blank" rel="noopener" class="btn-secondary">Изпрати потвърждение по WhatsApp</a>
          <button type="button" class="btn-secondary" data-close-modal="1">Продължи разглеждането</button>
        </div>
      </div>
    `);

    document.getElementById("copy-order-receipt-btn")?.addEventListener("click", () => {
      navigator.clipboard?.writeText(summaryText);
      showToast("Детайлите на поръчката са копирани!");
    });
  }

  function openOrdersAndAdminModal(defaultTab) {
    const activeTab = defaultTab || "orders";

    function renderView(tab) {
      const ordersHtml =
        state.orders.length === 0
          ? `<p style="color:var(--ink-secondary);padding:18px 0;">Все още нямате направени поръчки от това устройство.</p>`
          : state.orders
              .map(
                (o) => `
              <div class="receipt-box" style="margin:12px 0;">
                <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:6px;">
                  <strong>${escapeHtml(o.orderNumber)} • ${escapeHtml(o.createdAt)}</strong>
                  <span class="verified-tag">Готова за Еконт (Преглед &amp; Тест)</span>
                </div>
                <div style="font-size:13px;color:var(--ink-secondary);margin-bottom:8px;">
                  ${escapeHtml(o.customer.name)} (${escapeHtml(o.customer.phone)}) — ${escapeHtml(o.customer.city)}, ${escapeHtml(o.customer.office)}
                </div>
                <div style="font-size:13px;">
                  ${o.items.map((i) => `${escapeHtml(i.name)} (${escapeHtml(i.variantLabel)}) ×${i.qty}`).join(", ")}
                </div>
                <div style="margin-top:8px;font-weight:800;">Сума: ${formatBgnEur(o.grandTotalBgn)}</div>
              </div>
            `
              )
              .join("");

      const adminFormHtml = `
        <form id="admin-add-perfume-form" style="display:grid;gap:12px;margin-top:14px;">
          <div class="form-row-2">
            <div>
              <label class="field-label" for="adm-name">Име на парфюма *</label>
              <input type="text" id="adm-name" class="form-input" placeholder="напр. Royal Madinah Oud" required />
            </div>
            <div>
              <label class="field-label" for="adm-conc">Концентрация *</label>
              <input type="text" id="adm-conc" class="form-input" value="Extrait de Parfum • 35%" required />
            </div>
          </div>
          <div class="form-row-2">
            <div>
              <label class="field-label" for="adm-cat">Категория</label>
              <select id="adm-cat" class="form-select">
                <option value="edp,unisex">Нишов Парфюм (Унисекс)</option>
                <option value="edp,men">Мъжки Парфюм</option>
                <option value="edp,women">Дамски Парфюм</option>
                <option value="attar,unisex">0% Алкохол Мускус / Атар</option>
                <option value="gift,unisex">Подаръчна Кутия</option>
              </select>
            </div>
            <div>
              <label class="field-label" for="adm-price">Цена за 100 ml / основен флакон (лв.) *</label>
              <input type="number" id="adm-price" class="form-input" placeholder="119" min="5" step="1" required />
            </div>
          </div>
          <div>
            <label class="field-label" for="adm-notes">Ароматни нотки *</label>
            <input type="text" id="adm-notes" class="form-input" placeholder="Камбоджански уд, ванилия, роза, амбър" required />
          </div>
          <div>
            <label class="field-label" for="adm-img">Снимка (избери студиен флакон или постави линк)</label>
            <select id="adm-img" class="form-select">
              <option value="images/imperial-oud.jpg">Тъмен Кристал &amp; Злато (Oud)</option>
              <option value="images/white-musk-tahara.jpg">Матирано Бяло Стъкло (Бял Мускус)</option>
              <option value="images/velvet-rose-amber.jpg">Рубинен Кристал (Роза &amp; Амбър)</option>
              <option value="images/saffron-elixir.jpg">Златен Еликсир (Шафран &amp; Ванилия)</option>
              <option value="images/black-musk-attar.jpg">Черен Обсидиан (Черен Мускус Атар)</option>
              <option value="images/emerald-bergamot.jpg">Смарагдов Флакон (Бергамот &amp; Кедър)</option>
              <option value="images/amber-vanilla-silk.jpg">Копринен Шампанско Флакон (Ванилия)</option>
              <option value="images/royal-gift-coffret.jpg">Луксозна Подаръчна Кутия</option>
            </select>
          </div>
          <button type="submit" class="btn-primary">Запази парфюма в каталога</button>
        </form>
      `;

      openCenterModal(`
        <button type="button" class="close-btn modal-close-floating" data-close-modal="1" aria-label="Затвори">✕</button>
        <div class="modal-padded">
          <h2 id="modal-aria-title" style="font-family:var(--font-serif);font-size:30px;margin:0 0 14px;">
            Поръчки &amp; Управление на Магазина
          </h2>
          <div style="display:flex;gap:8px;margin-bottom:16px;border-bottom:1px solid var(--line-subtle);padding-bottom:12px;">
            <button type="button" class="cat-tab ${tab === "orders" ? "is-active" : ""}" id="modal-tab-orders">
              Моите Поръчки (${state.orders.length})
            </button>
            <button type="button" class="cat-tab ${tab === "admin" ? "is-active" : ""}" id="modal-tab-admin">
              + Добави Нов Парфюм
            </button>
          </div>
          ${tab === "orders" ? ordersHtml : adminFormHtml}
        </div>
      `);

      document.getElementById("modal-tab-orders")?.addEventListener("click", () => renderView("orders"));
      document.getElementById("modal-tab-admin")?.addEventListener("click", () => renderView("admin"));

      document.getElementById("admin-add-perfume-form")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = document.getElementById("adm-name").value.trim();
        const conc = document.getElementById("adm-conc").value.trim();
        const cats = document.getElementById("adm-cat").value.split(",");
        const price = Number(document.getElementById("adm-price").value) || 99;
        const notes = document.getElementById("adm-notes").value.trim();
        const img = document.getElementById("adm-img").value;
        if (!name || !notes) return;

        const isAttar = cats.includes("attar");
        const newProd = {
          id: "custom-" + Date.now(),
          name,
          concentration: conc,
          categories: cats,
          genderLabel: isAttar ? "0% Алкохол" : "Нишова Селекция",
          family: isAttar ? "musk" : "oud",
          occasions: ["evening", "daily"],
          alcoholFree: isAttar,
          bestseller: true,
          longevityHrs: 20,
          longevityPct: 94,
          sillagePct: 90,
          image: img,
          shortNotes: notes,
          description: `${name} — висококонцентриран бутиков аромат с нотки на ${notes}. Доставя се с Еконт с включен Преглед и Тест.`,
          pyramid: {
            top: notes,
            heart: "Концентрирано парфюмно сърце",
            base: "Дълготрайна ориенталска база",
          },
          variants: isAttar
            ? [
                { label: "12 ml Лукс флакон", ml: 12, priceBgn: price, oldPriceBgn: null },
                { label: "24 ml Двоен", ml: 24, priceBgn: Math.round(price * 1.75), oldPriceBgn: null },
              ]
            : [
                { label: "50 ml", ml: 50, priceBgn: Math.round(price * 0.68), oldPriceBgn: null },
                { label: "100 ml", ml: 100, priceBgn: price, oldPriceBgn: null },
              ],
          defaultVariantIdx: isAttar ? 0 : 1,
        };

        state.customProducts.unshift(newProd);
        saveJson(STORAGE_KEYS.CUSTOM_PRODUCTS, state.customProducts);
        state.activeCategory = "all";
        syncCategoryTabs();
        renderCatalog();
        closeAllOverlays();
        showToast(`Парфюмът „${name}“ е добавен в магазина!`);
      });
    }

    renderView(activeTab);
  }

  /* ==========================================================================
     Event Listeners Initialization
     ========================================================================== */

  function initEvents() {
    // Sticky header elevation
    window.addEventListener(
      "scroll",
      () => {
        document.getElementById("site-header")?.classList.toggle("is-scrolled", window.scrollY > 12);
      },
      { passive: true }
    );

    // Promo banner 1-click apply
    document.getElementById("apply-welcome-promo-btn")?.addEventListener("click", () => {
      state.promoApplied = true;
      saveJson(STORAGE_KEYS.PROMO, true);
      const promoInput = document.getElementById("promo-code-input");
      if (promoInput) promoInput.value = "NUR10";
      renderCart();
      showToast("Промо код NUR10 (-10% отстъпка) е активиран!");
    });

    // Featured hero perfume button
    document.getElementById("hero-featured-open-btn")?.addEventListener("click", () => {
      openQuickView("imperial-oud-extrait");
    });

    // Category tabs
    document.getElementById("category-tabs")?.addEventListener("click", (e) => {
      const btn = e.target.closest(".cat-tab");
      if (!btn) return;
      state.activeCategory = btn.getAttribute("data-cat") || "all";
      state.favoritesOnly = false;
      syncCategoryTabs();
      renderCatalog();
    });

    // Nav & Footer filter jump links
    document.querySelectorAll("[data-filter-jump]").forEach((link) => {
      link.addEventListener("click", () => {
        const targetCat = link.getAttribute("data-filter-jump") || "all";
        state.activeCategory = targetCat;
        state.favoritesOnly = false;
        syncCategoryTabs();
        renderCatalog();
      });
    });

    // Search & Sort
    document.getElementById("catalog-search-input")?.addEventListener("input", (e) => {
      state.searchQuery = e.target.value || "";
      renderCatalog();
    });

    document.getElementById("catalog-sort-select")?.addEventListener("change", (e) => {
      state.sortBy = e.target.value || "featured";
      renderCatalog();
    });

    // Favorites header toggle
    document.getElementById("favorites-filter-btn")?.addEventListener("click", () => {
      state.favoritesOnly = !state.favoritesOnly;
      syncCategoryTabs();
      renderCatalog();
      document.getElementById("catalog-section")?.scrollIntoView({ behavior: "smooth" });
      if (state.favoritesOnly) {
        showToast("Показани са само любимите Ви аромати.");
      }
    });

    // Delegated Product Grid Actions
    document.getElementById("products-grid")?.addEventListener("click", (e) => {
      const target = e.target.closest("[data-action]");
      if (!target) return;
      const action = target.getAttribute("data-action");
      const id = target.getAttribute("data-id");

      if (action === "select-variant") {
        e.stopPropagation();
        const vidx = Number(target.getAttribute("data-vidx") || 0);
        state.selectedVariants[id] = vidx;
        renderCatalog();
        renderQuizRecommendation();
      } else if (action === "toggle-fav") {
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
        addToCart(id, undefined, 1);
      } else if (action === "instant-econt") {
        e.stopPropagation();
        addToCart(id, undefined, 1);
        openCartDrawer();
        setTimeout(() => {
          document.getElementById("econt-checkout-form")?.scrollIntoView({ behavior: "smooth" });
          document.getElementById("cust-name")?.focus();
        }, 220);
      } else if (action === "quickview") {
        openQuickView(id);
      }
    });

    // Quiz buttons
    document.querySelectorAll(".quiz-opt-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const q = btn.getAttribute("data-q");
        const val = btn.getAttribute("data-val");
        if (!q || !val) return;
        state.quiz[q] = val;
        btn.parentElement?.querySelectorAll(".quiz-opt-btn").forEach((sib) => {
          sib.classList.toggle("is-selected", sib === btn);
        });
        renderQuizRecommendation();
      });
    });

    // Cart Drawer Triggers
    document.getElementById("open-cart-btn")?.addEventListener("click", openCartDrawer);
    document.getElementById("footer-cart-btn")?.addEventListener("click", openCartDrawer);
    document.getElementById("close-cart-btn")?.addEventListener("click", closeAllOverlays);
    document.getElementById("global-backdrop")?.addEventListener("click", closeAllOverlays);

    // Center Modal Close Delegation
    document.getElementById("center-modal-wrap")?.addEventListener("click", (e) => {
      if (e.target.id === "center-modal-wrap" || e.target.closest("[data-close-modal]")) {
        closeAllOverlays();
      }
    });

    // Escape key closes modals/drawers
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAllOverlays();
    });

    // Cart quantity & remove delegation
    document.getElementById("cart-items-container")?.addEventListener("click", (e) => {
      const dec = e.target.closest("[data-cart-dec]");
      if (dec) return updateCartQty(dec.getAttribute("data-cart-dec"), -1);
      const inc = e.target.closest("[data-cart-inc]");
      if (inc) return updateCartQty(inc.getAttribute("data-cart-inc"), 1);
      const rem = e.target.closest("[data-cart-rem]");
      if (rem) return removeCartItem(rem.getAttribute("data-cart-rem"));
    });

    // Promo code inside cart
    document.getElementById("apply-promo-btn")?.addEventListener("click", () => {
      const code = (document.getElementById("promo-code-input")?.value || "").trim().toUpperCase();
      if (code === "NUR10" || code === "PARFUM10") {
        state.promoApplied = true;
        saveJson(STORAGE_KEYS.PROMO, true);
        renderCart();
        showToast("Отстъпка -10% е приложена успешно!");
      } else {
        showToast("Невалиден код. Опитайте с NUR10 за -10%.");
      }
    });

    // Delivery radio cards (Econt office vs Address)
    document.querySelectorAll("[data-delivery]").forEach((card) => {
      card.addEventListener("click", () => {
        state.deliveryMethod = card.getAttribute("data-delivery") || "econt_office";
        document.querySelectorAll("[data-delivery]").forEach((c) => {
          c.classList.toggle("is-selected", c === card);
        });
        const destLabel = document.getElementById("cust-destination-label");
        const destInput = document.getElementById("cust-office");
        if (state.deliveryMethod === "econt_office") {
          if (destLabel) destLabel.textContent = "Офис на Еконт / Еконтомат *";
          if (destInput) destInput.placeholder = "напр. Офис Еконт Център / Еконтомат Кауфланд";
        } else {
          if (destLabel) destLabel.textContent = "Точен адрес за доставка с куриер *";
          if (destInput) destInput.placeholder = "ул., №, вход, етаж, апартамент";
        }
        renderCart();
      });
    });

    // Submit Econt Checkout Form
    document.getElementById("econt-checkout-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const errEl = document.getElementById("checkout-error-msg");
      const showErr = (msg) => {
        if (!errEl) return;
        errEl.textContent = msg;
        errEl.style.display = "block";
      };

      if (state.cart.length === 0) {
        return showErr("Количката Ви е празна.");
      }

      const name = (document.getElementById("cust-name")?.value || "").trim();
      const phone = (document.getElementById("cust-phone")?.value || "").trim();
      const city = (document.getElementById("cust-city")?.value || "").trim();
      const office = (document.getElementById("cust-office")?.value || "").trim();
      const note = (document.getElementById("cust-note")?.value || "").trim();
      const freeSample =
        document.getElementById("free-sample-select")?.value || "White Musk Tahara (0% алкохол)";

      if (name.length < 3) {
        return showErr("Моля, въведете Вашето име и фамилия.");
      }
      const digitsOnly = phone.replace(/[^\d+]/g, "");
      if (digitsOnly.length < 9) {
        return showErr("Моля, въведете валиден български телефонен номер за СМС от Еконт.");
      }
      if (city.length < 2) {
        return showErr("Моля, въведете град или населено място.");
      }
      if (office.length < 3) {
        return showErr(
          state.deliveryMethod === "econt_office"
            ? "Моля, посочете желания офис на Еконт или Еконтомат."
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
          state.deliveryMethod === "econt_office" ? "До офис на Еконт" : "До личен адрес с куриер",
        customer: { name, phone, city, office, note },
        items: [...state.cart],
        freeSample,
        subtotalBgn: totals.subtotalBgn,
        discountBgn: totals.discountBgn,
        shippingBgn: totals.shippingBgn,
        grandTotalBgn: totals.grandTotalBgn,
      };

      state.orders.unshift(order);
      saveJson(STORAGE_KEYS.ORDERS, state.orders);

      state.cart = [];
      saveJson(STORAGE_KEYS.CART, state.cart);
      document.getElementById("econt-checkout-form")?.reset();
      renderCart();

      openOrderReceiptModal(order);
    });

    // Orders & Admin buttons
    document.getElementById("my-orders-btn")?.addEventListener("click", () => openOrdersAndAdminModal("orders"));
    document.getElementById("footer-orders-btn")?.addEventListener("click", () => openOrdersAndAdminModal("orders"));
    document.getElementById("open-admin-product-btn")?.addEventListener("click", () => openOrdersAndAdminModal("admin"));
    document.getElementById("footer-admin-btn")?.addEventListener("click", () => openOrdersAndAdminModal("admin"));
  }

  /* ==========================================================================
     Boot
     ========================================================================== */

  syncCategoryTabs();
  renderCatalog();
  renderQuizRecommendation();
  renderCart();
  initEvents();
})();
