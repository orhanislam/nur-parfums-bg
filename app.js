/* ==========================================================================
   НУР ПАЗАР — Муск Парфюми за Мазане (9 € от 10 €) & Килим (14 € от 15 €)
   + Автоматична отстъпка −2 € за всеки следващ добавен продукт в количката
   Доставката е изцяло за сметка на купувача
   ========================================================================== */

(function () {
  "use strict";

  const BGN_PER_EUR = 1.95583;
  const PRODUCT_DISCOUNT_EUR = 1;
  const EXTRA_ITEM_CART_DISCOUNT_EUR = 2;
  const HF_BACKEND_ORIGIN = "https://orhanislam-nur-parfums-bg.hf.space";

  function resolveApiBase() {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1" || host.endsWith(".hf.space")) {
      return "";
    }
    return HF_BACKEND_ORIGIN;
  }

  const API_BASE = resolveApiBase();

  const STORAGE_KEYS = {
    CART: "nur_boutique_cart_v3",
    FAVS: "nur_boutique_favs_v3",
    ORDERS: "nur_boutique_orders_v3",
    CUSTOM_PRODUCTS: "nur_boutique_custom_products_v3",
    PRODUCT_OVERRIDES: "nur_boutique_product_overrides_v1",
    CATALOG_SETTINGS: "nur_boutique_catalog_settings_v1",
    UNSYNCED_ORDERS: "nur_boutique_unsynced_orders_v1",
  };

  /** @type {Array<Object>} */
  const DEFAULT_PRODUCTS = [
    // ==================== 1. МУСК ПАРФЮМИ ЗА МАЗАНЕ (9.00 € от 10.00 €) ====================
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
      oldPriceEur: 10,
      priceEur: 9,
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
      id: "al-rehab-white-musk",
      type: "perfume",
      name: "Al-Rehab White Musk (Бял Муск)",
      subtitle: "6 ml рол-он шишенце • 0% Алкохол",
      badge: "0% Алкохол • 6 ml Рол-он",
      oldPriceEur: 10,
      priceEur: 9,
      image: "images/white-musk.jpg?v=3",
      shortNotes: "Кристално чист бял мускус, памучна свежест, мека пудра и деликатни бели цветя",
      description:
        "Емблематичен чист бял муск за мазане Al-Rehab White Musk (مسك أبيض) в 6 ml стъклено рол-он шишенце със сребриста капачка и оригинална кутийка. Изключително свеж, мек и ефирен аромат на чистота, памук и фин бял мускус без капка алкохол.",
      specs: {
        format: "6 ml стъклено рол-он шишенце със сребриста капачка + оригинална триъгълна кутийка",
        composition: "100% концентрирано парфюмно масло (Free from Alcohol / 0% алкохол)",
        scent: "Чист бял мускус, свеж памук, мека пудра и нежни бели акорди",
      },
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
      oldPriceEur: 10,
      priceEur: 9,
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
      oldPriceEur: 10,
      priceEur: 9,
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
      oldPriceEur: 10,
      priceEur: 9,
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
      oldPriceEur: 10,
      priceEur: 9,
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

    // ==================== 2. РЕАЛНИЯТ КИЛИМ НА МАГАЗИНА (14.00 € от 15.00 €) ====================
    {
      id: "rug-cream-copper-gold",
      type: "rug",
      featuredShowcase: true,
      name: "Кадифен Килим (Сеждаде) с Противоплъзгаща Основа",
      subtitle: "Мек микроплюш / кадифе + противоплъзгащ гръб • ~ 70 × 110 см",
      badge: "Наличен • Противоплъзгащ гръб",
      oldPriceEur: 15,
      priceEur: 14,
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
    productOverrides: loadJson(STORAGE_KEYS.PRODUCT_OVERRIDES, {}),
    catalogSettings: loadJson(STORAGE_KEYS.CATALOG_SETTINGS, {
      stockDisplayMode: "exact",
      lowStockThreshold: 3,
    }),
    activeCategory: "all", // 'all' | 'perfume' | 'rug'
    favoritesOnly: false,
    searchQuery: "",
    favorites: loadJson(STORAGE_KEYS.FAVS, []),
    cart: loadJson(STORAGE_KEYS.CART, []),
    deliveryMethod: "econt_office",
    orders: loadJson(STORAGE_KEYS.ORDERS, []),
  };

  function normalizeStockQty(val) {
    if (window.NurCloud?.normalizeStockQty) {
      return window.NurCloud.normalizeStockQty(val);
    }
    if (val === null || val === undefined || val === "") return null;
    const n = Number(val);
    if (!Number.isFinite(n)) return null;
    return Math.max(0, Math.min(99999, Math.floor(n)));
  }

  function getStockDisplayMeta(product) {
    const mode = state.catalogSettings?.stockDisplayMode || "exact";
    const lowThresh = Math.max(1, Number(state.catalogSettings?.lowStockThreshold || 3));
    const qty = normalizeStockQty(product.stockQty);
    const inStock = product.inStock !== false && (qty === null || qty > 0);

    if (!inStock) {
      return {
        inStock: false,
        qty: 0,
        cls: "is-out",
        lineText: "Изчерпан в момента",
        lowTagText: "",
      };
    }

    if (qty !== null && qty <= lowThresh) {
      if (mode === "status_only") {
        return {
          inStock: true,
          qty,
          cls: "is-in",
          lineText: "В наличност",
          lowTagText: "",
        };
      }
      const txt = qty === 1 ? "Последна 1 бройка!" : `Остават само ${qty} бр.`;
      return {
        inStock: true,
        qty,
        cls: "is-low",
        lineText: txt,
        lowTagText: txt,
      };
    }

    if (qty !== null) {
      return {
        inStock: true,
        qty,
        cls: "is-in",
        lineText: mode === "exact" ? `В наличност: ${qty} бр.` : "В наличност",
        lowTagText: "",
      };
    }

    return {
      inStock: true,
      qty: null,
      cls: "is-untracked",
      lineText: "",
      lowTagText: "",
    };
  }

  function getAllProducts() {
    const raw = [...state.customProducts, ...DEFAULT_PRODUCTS];
    const seen = new Set();
    const merged = [];
    for (const item of raw) {
      if (!item || !item.id || seen.has(item.id)) continue;
      seen.add(item.id);
      const ov = state.productOverrides[item.id] || {};
      if (ov.hidden) continue;
      const rawQty =
        ov.stockQty !== undefined
          ? ov.stockQty
          : item.stockQty !== undefined
          ? item.stockQty
          : null;
      const stockQty = normalizeStockQty(rawQty);
      const rawInStock = ov.inStock !== undefined ? ov.inStock : item.inStock !== false;
      const inStock = stockQty !== null ? stockQty > 0 && rawInStock !== false : rawInStock;
      const effectivePrice = Number(ov.priceEur ?? item.priceEur);
      const baseOldPrice = Number(item.oldPriceEur ?? effectivePrice);
      const oldPriceEur = Number(
        ov.oldPriceEur !== undefined
          ? ov.oldPriceEur
          : baseOldPrice > effectivePrice
          ? baseOldPrice
          : effectivePrice
      );
      merged.push({
        ...item,
        name: ov.name ?? item.name,
        priceEur: effectivePrice,
        oldPriceEur,
        shortNotes: ov.shortNotes ?? item.shortNotes,
        badge: ov.badge ?? item.badge,
        stockQty,
        inStock,
      });
    }
    const perfumes = merged.filter((p) => p.type === "perfume");
    const rugs = merged.filter((p) => p.type === "rug");
    return [...perfumes, ...rugs];
  }

  function syncCartWithCatalog() {
    const byId = new Map(getAllProducts().map((p) => [p.id, p]));
    let changed = false;
    const synced = [];
    for (const item of state.cart) {
      const live = byId.get(item.productId);
      if (!live) {
        changed = true;
        continue;
      }
      if (
        item.name !== live.name ||
        item.priceEur !== live.priceEur ||
        item.oldPriceEur !== live.oldPriceEur
      ) {
        changed = true;
        synced.push({
          ...item,
          name: live.name,
          priceEur: live.priceEur,
          oldPriceEur: live.oldPriceEur,
        });
      } else {
        synced.push(item);
      }
    }
    state.cart = synced;
    if (changed) {
      saveJson(STORAGE_KEYS.CART, state.cart);
    }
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
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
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

  const PRODUCT_SEO_SLUGS = {
    "al-rehab-choco-musk": "al-rehab-choco-musk",
    "al-rehab-musk-al-madinah": "al-rehab-musk-al-madinah",
    "al-rehab-white-musk": "al-rehab-white-musk",
    "al-rehab-zahrat-hawaii": "al-rehab-zahrat-hawaii",
    "al-rehab-diala": "al-rehab-diala",
    "al-rehab-strovolos": "al-rehab-strovolos",
    "al-rehab-diwan": "al-rehab-diwan",
    "al-rehab-blue": "al-rehab-blue",
    "rug-cream-copper-gold": "kadifen-kilim-sejdade",
  };

  function getProductSeoUrl(product) {
    const slug = PRODUCT_SEO_SLUGS[product?.id];
    return slug ? `produkt/${slug}/` : "";
  }

  function buildCardHtml(product) {
    const isFav = state.favorites.includes(product.id);
    const stockMeta = getStockDisplayMeta(product);
    const inStock = stockMeta.inStock;
    const badgeClass = !inStock
      ? "sold-out-tag"
      : product.type === "perfume"
      ? "alcohol-free"
      : "rug-badge";
    const badgeText = !inStock ? "Изчерпан в момента" : product.badge;
    const hasDiscount = Number(product.oldPriceEur || 0) > Number(product.priceEur || 0);
    const diffEur = hasDiscount ? Number(product.oldPriceEur) - Number(product.priceEur) : 0;
    const seoUrl = getProductSeoUrl(product);

    return `
      <article class="product-card ${!inStock ? "is-out-of-stock" : ""}" data-product-card="${escapeHtml(product.id)}">
        <div class="product-media" data-action="quickview" data-id="${escapeHtml(product.id)}">
          <div class="product-badges">
            <span class="product-tag ${badgeClass}">${escapeHtml(badgeText)}</span>
            ${
              inStock && hasDiscount
                ? `<span class="product-tag promo-discount-tag">−${formatEurMain(diffEur)} Промо</span>`
                : ""
            }
            ${
              stockMeta.lowTagText
                ? `<span class="product-tag low-stock-tag">${escapeHtml(stockMeta.lowTagText)}</span>`
                : ""
            }
          </div>
          <button type="button"
            class="fav-toggle-btn ${isFav ? "is-fav" : ""}"
            data-action="toggle-fav"
            data-id="${escapeHtml(product.id)}"
            aria-label="Добави в любими">
            ${isFav ? "♥" : "♡"}
          </button>
          <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)} — оригинален безалкохолен муск парфюм 6 ml" width="864" height="1152" loading="lazy" decoding="async" />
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
          ${
            seoUrl
              ? `<h3 class="product-name"><a class="product-name-link" href="${escapeHtml(seoUrl)}">${escapeHtml(product.name)}</a></h3>`
              : `<h3 class="product-name" data-action="quickview" data-id="${escapeHtml(product.id)}">${escapeHtml(product.name)}</h3>`
          }
          <p class="product-notes-line">${escapeHtml(product.shortNotes)}</p>
          ${
            seoUrl
              ? `<a class="product-page-micro-link" href="${escapeHtml(seoUrl)}">Пълна страница на продукта →</a>`
              : ""
          }

          <div class="product-footer">
            ${
              stockMeta.lineText
                ? `<div class="product-stock-line ${stockMeta.cls}">
                     <span class="product-stock-dot"></span>
                     <span>${escapeHtml(stockMeta.lineText)}</span>
                   </div>`
                : ""
            }
            <div class="price-block">
              <div class="price-main-group">
                ${
                  hasDiscount
                    ? `<span class="price-old-strike">${formatEurMain(product.oldPriceEur)}</span>`
                    : ""
                }
                <span class="price-eur-main">${formatEurMain(product.priceEur)}</span>
              </div>
              <span class="price-bgn-sub">${toBgn(product.priceEur)} лв.</span>
            </div>
            <div class="bundle-hint-note">+ още −2.00 € за всеки следващ в количката</div>
            <div class="shipping-micro-note">+ доставка за сметка на купувача</div>

            <div class="card-actions">
              <button type="button"
                class="add-bag-btn"
                data-action="add-cart"
                data-id="${escapeHtml(product.id)}"
                ${!inStock ? "disabled" : ""}>
                ${inStock ? "Добави в количката" : "Изчерпан"}
              </button>
              <button type="button"
                class="quick-econt-btn"
                data-action="instant-econt"
                data-id="${escapeHtml(product.id)}"
                title="Бърза поръчка с Еконт / Спиди"
                ${!inStock ? "disabled" : ""}>
                Поръчай
              </button>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  function buildFeaturedRugShowcaseHtml(rug) {
    const stockMeta = getStockDisplayMeta(rug);
    const inStock = stockMeta.inStock;
    const hasDiscount = Number(rug.oldPriceEur || 0) > Number(rug.priceEur || 0);
    const seoUrl = getProductSeoUrl(rug);
    return `
      <article class="featured-rug-showcase" data-product-card="${escapeHtml(rug.id)}">
        <div class="rug-gallery-trio">
          <div class="rug-gallery-frame main-frame" data-action="quickview" data-id="${escapeHtml(rug.id)}" data-img="${escapeHtml(rug.image)}">
            <img src="${escapeHtml(rug.image)}" alt="${escapeHtml(rug.name)} — цял вид" width="864" height="1152" loading="lazy" decoding="async" />
            <span class="rug-angle-caption">1. Цял вид в студио</span>
          </div>
          <div class="rug-gallery-stack">
            <div class="rug-gallery-frame" data-action="quickview" data-id="${escapeHtml(rug.id)}" data-img="${escapeHtml(rug.detailImage || rug.image)}">
              <img src="${escapeHtml(rug.detailImage || rug.image)}" alt="${escapeHtml(rug.name)} — детайл на кадифето и ресните" width="864" height="1152" loading="lazy" decoding="async" />
              <span class="rug-angle-caption">2. Мек микроплюш &amp; ресни</span>
            </div>
            <div class="rug-gallery-frame" data-action="quickview" data-id="${escapeHtml(rug.id)}" data-img="${escapeHtml(rug.backingImage || rug.image)}">
              <img src="${escapeHtml(rug.backingImage || rug.image)}" alt="${escapeHtml(rug.name)} — противоплъзгащ гръб със силиконови точки" width="864" height="1152" loading="lazy" decoding="async" />
              <span class="rug-angle-caption">3. Противоплъзгащ гръб</span>
            </div>
          </div>
        </div>

        <div class="rug-showcase-body">
          <span class="eyebrow-label" style="margin-bottom:4px;">${escapeHtml(inStock ? rug.badge : "Изчерпан в момента")}</span>
          <h3 class="rug-showcase-title">${
            seoUrl
              ? `<a class="product-name-link" href="${escapeHtml(seoUrl)}">${escapeHtml(rug.name)}</a>`
              : escapeHtml(rug.name)
          }</h3>
          <p class="rug-showcase-desc">${escapeHtml(rug.description)}</p>
          ${
            seoUrl
              ? `<p style="margin:-8px 0 14px;"><a class="product-page-micro-link" href="${escapeHtml(seoUrl)}">Виж пълната страница на килима (сеждаде) →</a></p>`
              : ""
          }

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

          ${
            stockMeta.lineText
              ? `<div class="product-stock-line ${stockMeta.cls}" style="margin-bottom:10px;">
                   <span class="product-stock-dot"></span>
                   <span>${escapeHtml(stockMeta.lineText)}</span>
                 </div>`
              : ""
          }

          <div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;">
            <div>
              ${
                hasDiscount
                  ? `<span style="font-size:17px;font-weight:600;color:var(--ink-muted);text-decoration:line-through;margin-right:8px;">${formatEurMain(
                      rug.oldPriceEur
                    )}</span>`
                  : ""
              }
              <span style="font-size:26px;font-weight:800;color:var(--ink-primary);">${formatEurMain(rug.priceEur)}</span>
              <span style="font-size:14px;font-weight:600;color:var(--ink-muted);margin-left:6px;">(${toBgn(rug.priceEur)} лв.)</span>
            </div>
            <span style="font-size:12px;color:var(--ink-muted);font-weight:600;">+ доставка за сметка на купувача</span>
          </div>
          <div style="font-size:12.5px;font-weight:700;color:var(--olive-success);margin-top:4px;">
            🎁 −1.00 € промо намаление + още −2.00 € отстъпка при комбиниране с друг продукт в количката!
          </div>

          <div class="rug-showcase-actions">
            <button type="button" class="btn-primary" data-action="add-cart" data-id="${escapeHtml(rug.id)}" ${!inStock ? "disabled" : ""}>
              ${inStock ? "Добави в количката" : "Изчерпан"}
            </button>
            <button type="button" class="btn-secondary" data-action="instant-econt" data-id="${escapeHtml(rug.id)}" ${!inStock ? "disabled" : ""}>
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
    if (!product) return false;
    const stockQty = normalizeStockQty(product.stockQty);
    if (product.inStock === false || stockQty === 0) {
      showToast("Този артикул е временно изчерпан.");
      return false;
    }

    const existing = state.cart.find((item) => item.productId === product.id);
    const currentInCart = existing ? existing.qty : 0;
    if (stockQty !== null && currentInCart + qty > stockQty) {
      const remaining = Math.max(0, stockQty - currentInCart);
      if (remaining <= 0) {
        showToast(`В склада има общо ${stockQty} бр. от ${product.name} (вече са в количката).`);
        return false;
      }
      if (existing) {
        existing.qty = stockQty;
        existing.priceEur = product.priceEur;
        existing.oldPriceEur = product.oldPriceEur;
      } else {
        state.cart.push({
          productId: product.id,
          name: product.name,
          subtitle: product.subtitle,
          image: product.image,
          priceEur: product.priceEur,
          oldPriceEur: product.oldPriceEur,
          qty: stockQty,
        });
      }
      saveJson(STORAGE_KEYS.CART, state.cart);
      renderCart();
      showToast(`Максимална наличност: ${stockQty} бр. от ${product.name}.`);
      return true;
    }

    if (existing) {
      existing.qty += qty;
      existing.priceEur = product.priceEur;
      existing.oldPriceEur = product.oldPriceEur;
    } else {
      state.cart.push({
        productId: product.id,
        name: product.name,
        subtitle: product.subtitle,
        image: product.image,
        priceEur: product.priceEur,
        oldPriceEur: product.oldPriceEur,
        qty,
      });
    }

    saveJson(STORAGE_KEYS.CART, state.cart);
    renderCart();
    const totals = computeCartTotals();
    if (totals.discountEur > 0) {
      showToast(
        `Добавено: ${product.name} (Отстъпка в количката: −${formatEurMain(totals.discountEur)}!)`
      );
    } else {
      showToast(`Добавено в количката: ${product.name} (добавете още 1 за −2.00 € отстъпка!)`);
    }
    return true;
  }

  function updateCartQty(productId, delta) {
    const idx = state.cart.findIndex((i) => i.productId === productId);
    if (idx === -1) return;
    const nextQty = state.cart[idx].qty + delta;
    if (delta > 0) {
      const product = getAllProducts().find((p) => p.id === productId);
      const stockQty = product ? normalizeStockQty(product.stockQty) : null;
      if (stockQty !== null && nextQty > stockQty) {
        showToast(`В наличност има само ${stockQty} бр. от ${state.cart[idx].name}.`);
        return;
      }
    }
    state.cart[idx].qty = nextQty;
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
    const itemsSubtotalEur = Number(
      state.cart.reduce((sum, item) => sum + Number(item.priceEur) * Number(item.qty), 0).toFixed(2)
    );
    const totalCount = state.cart.reduce((sum, item) => sum + Number(item.qty), 0);
    const extraCount = Math.max(0, totalCount - 1);
    const discountEur = Number(
      Math.min(itemsSubtotalEur, extraCount * EXTRA_ITEM_CART_DISCOUNT_EUR).toFixed(2)
    );
    const subtotalEur = Number(Math.max(0, itemsSubtotalEur - discountEur).toFixed(2));
    const productSavingsEur = Number(
      state.cart
        .reduce((sum, item) => {
          const oldP = Number(item.oldPriceEur ?? Number(item.priceEur) + PRODUCT_DISCOUNT_EUR);
          return sum + Math.max(0, oldP - Number(item.priceEur)) * Number(item.qty);
        }, 0)
        .toFixed(2)
    );
    const totalSavingsEur = Number((productSavingsEur + discountEur).toFixed(2));
    return {
      itemsSubtotalEur,
      discountEur,
      subtotalEur,
      totalCount,
      extraCount,
      productSavingsEur,
      totalSavingsEur,
    };
  }

  function renderCart() {
    syncCartWithCatalog();
    const totals = computeCartTotals();

    const badge = document.getElementById("cart-count-badge");
    if (badge) badge.textContent = String(totals.totalCount);

    const promoBanner = document.getElementById("cart-promo-banner");
    if (promoBanner) {
      if (totals.totalCount === 0) {
        promoBanner.classList.remove("is-active-discount");
        promoBanner.innerHTML = `🎁 За всеки следващ (2-ри, 3-ти...) добавен продукт в количката получавате автоматично <strong>−2.00 € отстъпка</strong>!`;
      } else if (totals.totalCount === 1) {
        promoBanner.classList.remove("is-active-discount");
        promoBanner.innerHTML = `🎁 Добавете още <strong>1 продукт</strong> в количката и вземете веднага <strong>−2.00 € допълнителна отстъпка</strong> (по −2.00 € за всеки следващ)!`;
      } else {
        promoBanner.classList.add("is-active-discount");
        promoBanner.innerHTML = `✓ Активна отстъпка за допълнителни продукти: <strong>−${formatEurMain(
          totals.discountEur
        )}</strong> (${totals.extraCount} доп. × −2.00 €)! Добавете още за още −2.00 €.`;
      }
    }

    const container = document.getElementById("cart-items-container");
    const checkoutWrap = document.getElementById("cart-checkout-wrap");
    const footerBox = document.getElementById("cart-drawer-footer");
    if (!container || !checkoutWrap || !footerBox) return;

    if (state.cart.length === 0) {
      container.innerHTML = `
        <div class="cart-empty">
          <p style="font-family:var(--font-serif);font-size:24px;color:var(--ink-primary);margin:0 0 8px;">Количката Ви е празна</p>
          <p style="font-size:13.5px;margin:0 0 20px;">Изберете муск парфюм за мазане (9 €) или килим (14 €) и вземете още −2 € за всеки следващ артикул!</p>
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

    const productsById = new Map(getAllProducts().map((p) => [p.id, p]));

    container.innerHTML = `
      <div class="cart-items-list">
        ${state.cart
          .map((item) => {
            const prod = productsById.get(item.productId);
            const stockQty = prod ? normalizeStockQty(prod.stockQty) : null;
            const atLimit = stockQty !== null && item.qty >= stockQty;
            const overLimit = stockQty !== null && item.qty > stockQty;
            const oldP = Number(item.oldPriceEur ?? Number(item.priceEur) + PRODUCT_DISCOUNT_EUR);
            const stockHint = overLimit
              ? `<div style="font-size:11px;font-weight:700;color:var(--crimson-error);margin-top:4px;">Налични само ${stockQty} бр.</div>`
              : atLimit && stockQty !== null
              ? `<div style="font-size:11px;font-weight:600;color:var(--ink-muted);margin-top:4px;">Макс. наличност: ${stockQty} бр.</div>`
              : "";
            const safeQty = Math.max(0, Math.floor(Number(item.qty) || 0));
            return `
          <div class="cart-item">
            <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" />
            <div>
              <h3 class="cart-item-title">${escapeHtml(item.name)}</h3>
              <p class="cart-item-variant">${escapeHtml(item.subtitle)}</p>
              <div class="qty-controls">
                <button type="button" class="qty-btn" data-cart-dec="${escapeHtml(item.productId)}" aria-label="Намали">−</button>
                <span class="qty-val">${safeQty}</span>
                <button type="button" class="qty-btn" data-cart-inc="${escapeHtml(item.productId)}" aria-label="Увеличи" ${atLimit ? "disabled" : ""}>+</button>
              </div>
              ${stockHint}
            </div>
            <div class="cart-item-right">
              ${
                oldP > item.priceEur
                  ? `<span style="font-size:11.5px;color:var(--ink-muted);text-decoration:line-through;">${formatEurMain(
                      oldP * safeQty
                    )}</span>`
                  : ""
              }
              <strong>${formatEurMain(item.priceEur * safeQty)}</strong>
              <span style="font-size:11.5px;color:var(--ink-muted);">${toBgn(item.priceEur * safeQty)} лв.</span>
              <button type="button" class="remove-item-btn" data-cart-rem="${escapeHtml(item.productId)}">Премахни</button>
            </div>
          </div>
        `;
          })
          .join("")}
      </div>
    `;

    const subLabel = document.getElementById("subtotal-row-label");
    if (subLabel) {
      subLabel.textContent =
        totals.discountEur > 0
          ? `Междинна сума (${totals.totalCount} бр.)`
          : `Сума за продуктите (${totals.totalCount} бр.)`;
    }
    document.getElementById("subtotal-display").textContent = formatEurAndBgn(totals.itemsSubtotalEur);

    const discRow = document.getElementById("multi-discount-row");
    const discLabel = document.getElementById("multi-discount-label");
    const discVal = document.getElementById("multi-discount-display");
    if (discRow && discLabel && discVal) {
      if (totals.discountEur > 0) {
        discRow.style.display = "flex";
        discLabel.textContent = `Отстъпка за доп. продукти (${totals.extraCount} × −2.00 €)`;
        discVal.textContent = `−${formatEurAndBgn(totals.discountEur)}`;
      } else {
        discRow.style.display = "none";
      }
    }

    document.getElementById("grand-total-display").textContent = `${formatEurAndBgn(totals.subtotalEur)} + доставка`;

    const savingsPill = document.getElementById("total-savings-pill");
    if (savingsPill) {
      if (totals.totalSavingsEur > 0) {
        savingsPill.style.display = "block";
        savingsPill.textContent = `Спестявате общо ${formatEurAndBgn(totals.totalSavingsEur)} от тази поръчка!`;
      } else {
        savingsPill.style.display = "none";
      }
    }
  }

  /* ==========================================================================
     Modals
     ========================================================================== */

  let activeModalType = null;

  function openCartDrawer() {
    closeCenterModal();
    document.getElementById("global-backdrop")?.classList.add("is-open");
    document.getElementById("cart-drawer")?.classList.add("is-open");
    document.body.style.overflow = "hidden";
  }

  function openCenterModal(innerHtml, modalType = "generic") {
    document.getElementById("cart-drawer")?.classList.remove("is-open");
    const dialog = document.getElementById("center-modal-dialog");
    const wrap = document.getElementById("center-modal-wrap");
    const backdrop = document.getElementById("global-backdrop");
    if (!dialog || !wrap || !backdrop) return;
    activeModalType = modalType;
    dialog.innerHTML = innerHtml;
    backdrop.classList.add("is-open");
    wrap.classList.add("is-open");
    document.body.style.overflow = "hidden";
  }

  function closeCenterModal() {
    activeModalType = null;
    document.getElementById("center-modal-wrap")?.classList.remove("is-open");
  }

  function closeAllOverlays() {
    activeModalType = null;
    document.getElementById("cart-drawer")?.classList.remove("is-open");
    document.getElementById("center-modal-wrap")?.classList.remove("is-open");
    document.getElementById("global-backdrop")?.classList.remove("is-open");
    document.body.style.overflow = "";
  }

  function openQuickView(productId, initialImg) {
    const product = getAllProducts().find((p) => p.id === productId);
    if (!product) return;
    let activeImg = initialImg || product.image;
    const hasDiscount = Number(product.oldPriceEur || 0) > Number(product.priceEur || 0);

    function renderQv() {
      const stockMeta = getStockDisplayMeta(product);
      const inStock = stockMeta.inStock;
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
            ${
              stockMeta.lineText
                ? `<div class="product-stock-line ${stockMeta.cls}" style="margin-bottom:10px;">
                     <span class="product-stock-dot"></span>
                     <span>${escapeHtml(stockMeta.lineText)}</span>
                   </div>`
                : ""
            }
            <div style="display:flex;align-items:baseline;gap:10px;margin-bottom:4px;flex-wrap:wrap;">
              ${
                hasDiscount
                  ? `<span style="font-size:17px;color:var(--ink-muted);text-decoration:line-through;font-weight:600;">${formatEurMain(
                      product.oldPriceEur
                    )}</span>`
                  : ""
              }
              <span style="font-size:25px;font-weight:800;">${formatEurMain(product.priceEur)}</span>
              <span style="font-size:14px;color:var(--ink-muted);font-weight:600;">(${toBgn(product.priceEur)} лв.)</span>
            </div>
            <p style="font-size:12.5px;font-weight:700;color:var(--olive-success);margin:0 0 4px;">
              🎁 + още −2.00 € отстъпка за всеки следващ продукт в количката
            </p>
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
              <button type="button" class="btn-primary" id="qv-add-cart-btn" ${!inStock ? "disabled" : ""}>${
                inStock ? "Добави в количката" : "Изчерпан"
              }</button>
              <button type="button" class="btn-secondary" id="qv-order-econt-btn" ${!inStock ? "disabled" : ""}>Поръчай веднага</button>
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
        if (addToCart(product.id, 1)) {
          closeAllOverlays();
        }
      });

      document.getElementById("qv-order-econt-btn")?.addEventListener("click", () => {
        if (addToCart(product.id, 1)) {
          openCartDrawer();
          setTimeout(() => {
            document.getElementById("econt-checkout-form")?.scrollIntoView({ behavior: "smooth" });
            document.getElementById("cust-name")?.focus();
          }, 200);
        }
      });
    }

    renderQv();
  }

  function resolveOrderDiscountMeta(order) {
    const items = order.items || [];
    const itemsSubtotalEur = Number(
      (
        order.itemsSubtotalEur ??
        items.reduce((s, i) => s + Number(i.priceEur || 0) * Number(i.qty || 1), 0)
      ).toFixed(2)
    );
    const discountEur = Number(
      (
        order.discountEur ?? Math.max(0, itemsSubtotalEur - Number(order.subtotalEur || 0))
      ).toFixed(2)
    );
    return { itemsSubtotalEur, discountEur };
  }

  function buildOrderSummaryText(order) {
    const itemsLines = order.items
      .map(
        (i) =>
          `• ${i.name} x${i.qty} — ${formatEurMain(i.priceEur * i.qty)} (${toBgn(i.priceEur * i.qty)} лв.)`
      )
      .join("\n");
    const discMeta = resolveOrderDiscountMeta(order);
    return [
      `НОВА ПОРЪЧКА ${order.orderNumber} — НУР ПАЗАР`,
      `Дата: ${order.createdAt}`,
      `Клиент: ${order.customer.name} | Тел: ${order.customer.phone}`,
      `Доставка (${order.deliveryLabel}): гр./с. ${order.customer.city}, ${order.customer.office}`,
      order.customer.note ? `Бележка: ${order.customer.note}` : null,
      `---`,
      itemsLines,
      discMeta.discountEur > 0
        ? `Отстъпка за доп. продукти (−2 € / бр.): −${formatEurAndBgn(discMeta.discountEur)}`
        : null,
      `Крайна сума за продуктите: ${formatEurAndBgn(order.subtotalEur)}`,
      `Доставка: За сметка на купувача (с опция Преглед)`,
    ]
      .filter(Boolean)
      .join("\n");
  }

  function openOrderReceiptModal(order) {
    const summaryText = buildOrderSummaryText(order);
    const waUrl = `https://wa.me/?text=${encodeURIComponent(summaryText)}`;
    const discMeta = resolveOrderDiscountMeta(order);
    const isOfflineQueued = order.synced === false;

    openCenterModal(`
      <button type="button" class="close-btn modal-close-floating" data-close-modal="1" aria-label="Затвори">✕</button>
      <div class="modal-padded">
        <span class="eyebrow-label" style="color:${
          isOfflineQueued ? "#b45309" : "var(--olive-success)"
        };margin-bottom:6px;">${
          isOfflineQueued ? "Запазена за автоматично изпращане" : "Поръчката е приета"
        }</span>
        <h2 id="modal-aria-title" style="font-family:var(--font-serif);font-size:31px;margin:0 0 8px;">
          Благодарим Ви, ${escapeHtml(order.customer.name)}!
        </h2>
        <p style="color:var(--ink-secondary);margin:0;">
          Номер на поръчка: <strong>${escapeHtml(order.orderNumber)}</strong> • Изпраща се с опция <strong>Преглед</strong>.
        </p>
        ${
          isOfflineQueued
            ? `<div style="margin-top:10px;padding:10px 12px;border-radius:8px;background:#fef3c7;border:1px solid #f59e0b;color:#78350f;font-size:12.5px;line-height:1.45;">
                 ⚠️ Интернет връзката прекъсна в момента на изпращане. Поръчката е запазена на устройството Ви и ще се изпрати автоматично веднага щом връзката се възстанови.
               </div>`
            : ""
        }

        <div class="receipt-box">
          <div style="display:grid;gap:6px;margin-bottom:12px;padding-bottom:12px;border-bottom:1px solid var(--line-subtle);">
            <div><strong>Получател:</strong> ${escapeHtml(order.customer.name)} (${escapeHtml(order.customer.phone)})</div>
            <div><strong>Доставка:</strong> ${escapeHtml(order.deliveryLabel)} — ${escapeHtml(order.customer.city)}, ${escapeHtml(order.customer.office)}</div>
          </div>
          <div style="display:grid;gap:6px;margin-bottom:12px;">
            ${order.items
              .map((i) => {
                const q = Math.max(0, Math.floor(Number(i.qty) || 0));
                return `
              <div style="display:flex;justify-content:space-between;">
                <span>${escapeHtml(i.name)} × ${q}</span>
                <strong>${formatEurMain(Number(i.priceEur || 0) * q)} (${toBgn(Number(i.priceEur || 0) * q)} лв.)</strong>
              </div>`;
              })
              .join("")}
            ${
              discMeta.discountEur > 0
                ? `<div style="display:flex;justify-content:space-between;color:var(--olive-success);font-weight:700;">
                     <span>Отстъпка за доп. продукти (−2 € / бр.)</span>
                     <strong>−${formatEurAndBgn(discMeta.discountEur)}</strong>
                   </div>`
                : ""
            }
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
    `, "order_receipt");

    document.getElementById("copy-order-receipt-btn")?.addEventListener("click", () => {
      navigator.clipboard?.writeText(summaryText);
      showToast("Детайлите на поръчката са копирани!");
    });
  }

  /* ==========================================================================
     Cloud API Sync (Live Catalog, Order Submission, Offline Queue & Status)
     ========================================================================== */

  const STATUS_UI = {
    new: { label: "Приета (Нова)", cls: "st-new" },
    confirmed: { label: "Потвърдена", cls: "st-confirmed" },
    shipped: { label: "Изпратена", cls: "st-shipped" },
    delivered: { label: "Доставена", cls: "st-delivered" },
    cancelled: { label: "Отказана", cls: "st-cancelled" },
  };

  async function fetchLiveCatalog(forceFresh = false) {
    if (!window.NurCloud) return;
    try {
      const data = await window.NurCloud.getPublicCatalog(forceFresh);
      if (data && Array.isArray(data.customProducts)) {
        state.customProducts = data.customProducts;
        saveJson(STORAGE_KEYS.CUSTOM_PRODUCTS, state.customProducts);
      }
      if (data && data.productOverrides && typeof data.productOverrides === "object") {
        state.productOverrides = data.productOverrides;
        saveJson(STORAGE_KEYS.PRODUCT_OVERRIDES, state.productOverrides);
      }
      if (data && data.catalogSettings && typeof data.catalogSettings === "object") {
        state.catalogSettings = data.catalogSettings;
        saveJson(STORAGE_KEYS.CATALOG_SETTINGS, state.catalogSettings);
      }
      renderCatalog();
      renderCart();
    } catch {
      // Keep fast local catalog fallback
    }
  }

  async function postOrderWithRetry(orderPayload, maxAttempts = 2) {
    if (!window.NurCloud) throw new Error("Cloud sync module unavailable");
    let lastErr = null;
    const attempts = Math.max(1, Number(maxAttempts || 2));
    for (let i = 0; i < attempts; i++) {
      try {
        return await window.NurCloud.createCustomerOrder(orderPayload, "storefront");
      } catch (err) {
        lastErr = err;
        if (i + 1 < attempts) {
          await new Promise((r) => setTimeout(r, 600 * (i + 1)));
        }
      }
    }
    throw lastErr || new Error("Order sync failed");
  }

  let isFlushingOrders = false;

  async function flushUnsyncedOrders() {
    if (isFlushingOrders) return;
    const queue = loadJson(STORAGE_KEYS.UNSYNCED_ORDERS, []);
    if (!Array.isArray(queue) || queue.length === 0 || !window.NurCloud) return;

    isFlushingOrders = true;
    try {
      const remaining = [];
      let changedLocalOrders = false;
      for (const pending of queue) {
        try {
          const cloudOrder = await window.NurCloud.createCustomerOrder(pending, "storefront");
          if (cloudOrder) {
            const idx = state.orders.findIndex((o) => o.orderNumber === pending.orderNumber);
            if (idx !== -1) {
              state.orders[idx] = { ...state.orders[idx], ...cloudOrder, synced: true };
              changedLocalOrders = true;
            }
          }
        } catch {
          remaining.push(pending);
        }
      }
      saveJson(STORAGE_KEYS.UNSYNCED_ORDERS, remaining);
      if (changedLocalOrders) {
        saveJson(STORAGE_KEYS.ORDERS, state.orders);
      }
    } finally {
      isFlushingOrders = false;
    }
  }

  async function refreshMyOrdersStatuses() {
    if (!window.NurCloud) return;
    const lookups = state.orders
      .filter((o) => o.orderNumber && o.customer?.phone)
      .map((o) => ({
        orderNumber: o.orderNumber,
        phoneLast4: String(o.customer.phone).replace(/\D/g, "").slice(-4),
      }))
      .filter((x) => x.phoneLast4.length === 4);
    if (lookups.length === 0) return;

    try {
      const remoteOrders = await window.NurCloud.checkOrderStatuses(lookups);
      const map = new Map((remoteOrders || []).map((o) => [o.orderNumber, o]));
      let updated = false;
      state.orders = state.orders.map((o) => {
        const remote = map.get(o.orderNumber);
        if (!remote) return o;
        updated = true;
        return {
          ...o,
          status: remote.status,
          trackingNumber: remote.trackingNumber || "",
          courier: remote.courier || o.courier || "",
        };
      });
      if (updated) saveJson(STORAGE_KEYS.ORDERS, state.orders);
    } catch {
      // ignore offline
    }
  }

  function openCustomerOrdersModal() {
    let manualLookupResult = null;
    let manualLookupError = "";

    function renderModalContent() {
      const ordersHtml =
        state.orders.length === 0
          ? `<p style="color:var(--ink-secondary);padding:12px 0;margin:0;">Все още нямате направени поръчки от това устройство.</p>`
          : state.orders
              .map((o) => {
                const stMeta = STATUS_UI[o.status || "new"] || STATUS_UI.new;
                return `
                  <div class="receipt-box" style="margin:12px 0;">
                    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
                      <strong>${escapeHtml(o.orderNumber)} • ${escapeHtml(o.createdAt)}</strong>
                      <span class="status-pill ${stMeta.cls}">${escapeHtml(stMeta.label)}</span>
                    </div>
                    ${
                      o.trackingNumber
                        ? `<div style="margin-bottom:6px;font-size:13px;font-weight:700;color:var(--olive-success);">
                             Товарителница №: ${escapeHtml(o.trackingNumber)}
                           </div>`
                        : ""
                    }
                    <div style="font-size:13px;color:var(--ink-secondary);margin-bottom:6px;">
                      ${escapeHtml(o.customer?.name)} (${escapeHtml(o.customer?.phone)}) — ${escapeHtml(
                  o.customer?.city
                )}, ${escapeHtml(o.customer?.office)}
                    </div>
                    <div style="font-size:13px;">
                      ${(o.items || []).map((i) => `${escapeHtml(i.name)} ×${Math.max(0, Math.floor(Number(i.qty) || 0))}`).join(", ")}
                    </div>
                    <div style="margin-top:8px;font-weight:800;">
                      Наложен платеж: ${formatEurAndBgn(o.subtotalEur)} + доставка
                    </div>
                  </div>
                `;
              })
              .join("");

      const lookupCardHtml = manualLookupResult
        ? (() => {
            const stMeta = STATUS_UI[manualLookupResult.status || "new"] || STATUS_UI.new;
            return `
              <div class="receipt-box" style="margin-top:12px;border-color:var(--line-strong);">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:6px;">
                  <strong>${escapeHtml(manualLookupResult.orderNumber)} • ${escapeHtml(
              manualLookupResult.createdAt
            )}</strong>
                  <span class="status-pill ${stMeta.cls}">${escapeHtml(stMeta.label)}</span>
                </div>
                ${
                  manualLookupResult.trackingNumber
                    ? `<div style="font-size:13px;font-weight:700;color:var(--olive-success);margin-bottom:6px;">
                         Товарителница №: ${escapeHtml(manualLookupResult.trackingNumber)}
                       </div>`
                    : ""
                }
                <div style="font-size:13px;">
                  ${(manualLookupResult.items || [])
                    .map((i) => `${escapeHtml(i.name)} ×${Math.max(0, Math.floor(Number(i.qty) || 0))}`)
                    .join(", ")}
                </div>
                <div style="margin-top:6px;font-weight:800;">
                  Сума: ${formatEurAndBgn(manualLookupResult.subtotalEur)} + доставка
                </div>
              </div>
            `;
          })()
        : "";

      openCenterModal(`
        <button type="button" class="close-btn modal-close-floating" data-close-modal="1" aria-label="Затвори">✕</button>
        <div class="modal-padded">
          <span class="eyebrow-label" style="margin-bottom:4px;">Проследяване на поръчка</span>
          <h2 id="modal-aria-title" style="font-family:var(--font-serif);font-size:29px;margin:0 0 12px;">
            Моите Поръчки (${state.orders.length})
          </h2>

          ${ordersHtml}

          <div style="margin-top:18px;padding-top:16px;border-top:1px solid var(--line-subtle);">
            <div style="font-size:13px;font-weight:700;margin-bottom:8px;">
              Проверка на поръчка по номер (от друго устройство)
            </div>
            <form id="order-lookup-form" style="display:grid;grid-template-columns:1fr 1fr auto;gap:8px;align-items:end;">
              <div>
                <label class="field-label" for="lk-num">Номер (#NUR-...)</label>
                <input type="text" id="lk-num" class="form-input" placeholder="#NUR-123456" required />
              </div>
              <div>
                <label class="field-label" for="lk-phone4">Последни 4 цифри от тел.</label>
                <input type="text" id="lk-phone4" class="form-input" placeholder="3456" maxlength="6" required />
              </div>
              <button type="submit" class="btn-secondary" style="min-height:40px;padding:0 16px;">Провери</button>
            </form>
            ${
              manualLookupError
                ? `<p style="color:var(--crimson-error);font-size:12.5px;font-weight:700;margin:8px 0 0;">${escapeHtml(
                    manualLookupError
                  )}</p>`
                : ""
            }
            ${lookupCardHtml}
          </div>

          <div style="margin-top:20px;padding-top:14px;border-top:1px solid var(--line-subtle);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;font-size:12.5px;color:var(--ink-muted);">
            <span>Собственик на магазина?</span>
            <a href="admin.html" class="micro-action-btn" style="font-weight:700;color:var(--ink-primary);">
              Вход в Админ Панела (Всички поръчки) →
            </a>
          </div>
        </div>
      `, "customer_orders");

      document.getElementById("order-lookup-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        manualLookupError = "";
        manualLookupResult = null;
        let orderNumber = (document.getElementById("lk-num")?.value || "").trim().toUpperCase();
        if (orderNumber && !orderNumber.startsWith("#")) orderNumber = "#" + orderNumber;
        const phoneLast4 = (document.getElementById("lk-phone4")?.value || "").trim();
        try {
          const found = await window.NurCloud.checkOrderStatuses([{ orderNumber, phoneLast4 }]);
          if (found && found.length > 0) {
            manualLookupResult = found[0];
          } else {
            manualLookupError = "Не е открита поръчка с този номер и телефон.";
          }
        } catch {
          manualLookupError = "Временна грешка при проверка. Опитайте отново.";
        }
        renderModalContent();
      });
    }

    renderModalContent();
    refreshMyOrdersStatuses().then(() => {
      if (
        activeModalType === "customer_orders" &&
        document.getElementById("center-modal-wrap")?.classList.contains("is-open")
      ) {
        renderModalContent();
      }
    });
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
      if (addToCart(id, 1)) {
        openCartDrawer();
        setTimeout(() => {
          document.getElementById("econt-checkout-form")?.scrollIntoView({ behavior: "smooth" });
          document.getElementById("cust-name")?.focus();
        }, 200);
      }
    } else if (action === "quickview") {
      openQuickView(id, target.getAttribute("data-img") || undefined);
    }
  }

  function syncTopBarThemeColor() {
    const header = document.getElementById("site-header");
    const ann = document.getElementById("top-announcement-bar") || document.querySelector(".announcement-bar");
    const meta = document.querySelector('meta[name="theme-color"]');
    header?.classList.toggle("is-scrolled", window.scrollY > 12);
    if (meta) {
      const annVisible = ann ? ann.getBoundingClientRect().bottom > 4 : false;
      meta.setAttribute("content", annVisible ? "#1f1914" : "#f8f5ef");
    }
  }

  function initEvents() {
    syncTopBarThemeColor();
    window.addEventListener("scroll", syncTopBarThemeColor, { passive: true });
    window.addEventListener("resize", syncTopBarThemeColor, { passive: true });

    document.getElementById("hero-featured-open-btn")?.addEventListener("click", () => {
      if (state.activeCategory === "rug" || state.favoritesOnly || state.searchQuery.trim()) {
        state.activeCategory = "all";
        state.favoritesOnly = false;
        state.searchQuery = "";
        const searchInput = document.getElementById("catalog-search-input");
        if (searchInput) searchInput.value = "";
        syncCategoryTabs();
        renderCatalog();
      }
      const target = document.getElementById("perfumes-grid") || document.getElementById("perfumes-section");
      if (target) {
        const headerHeight = document.querySelector(".site-header")?.getBoundingClientRect().height || 0;
        const top = target.getBoundingClientRect().top + window.scrollY - headerHeight - 12;
        window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
      }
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

    let isSubmittingOrder = false;

    document.getElementById("econt-checkout-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (isSubmittingOrder) return;

      const errEl = document.getElementById("checkout-error-msg");
      const submitBtn = document.getElementById("submit-econt-order-btn");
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

      // Verify cart items against current warehouse stock before submitting
      const catalogProducts = new Map(getAllProducts().map((p) => [p.id, p]));
      for (const item of state.cart) {
        const prod = catalogProducts.get(item.productId);
        if (!prod) continue;
        const avail = normalizeStockQty(prod.stockQty);
        if (prod.inStock === false || avail === 0) {
          return showErr(`Артикулът „${item.name}“ в момента е изчерпан. Моля, премахнете го от количката.`);
        }
        if (avail !== null && item.qty > avail) {
          return showErr(
            `От „${item.name}“ има само ${avail} бр. в склада (в количката сте избрали ${item.qty} бр.).`
          );
        }
      }

      const totals = computeCartTotals();
      const orderNumber = `#NUR-${Math.floor(100000 + Math.random() * 900000)}`;
      const nowStr = new Date().toLocaleString("bg-BG", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });

      const orderPayload = {
        id: `ord_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`,
        orderNumber,
        deliveryMethod: state.deliveryMethod,
        deliveryLabel:
          state.deliveryMethod === "econt_office"
            ? "До офис на Еконт / Спиди"
            : "До личен адрес",
        customer: { name, phone, city, office, note },
        items: [...state.cart],
        traffic: window.NurCloud?.getOrCaptureTrafficAttribution?.() || undefined,
      };

      isSubmittingOrder = true;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Изпращане на поръчката...";
      }

      let finalOrder = {
        ...orderPayload,
        createdAt: nowStr,
        itemsSubtotalEur: totals.itemsSubtotalEur,
        discountEur: totals.discountEur,
        subtotalEur: totals.subtotalEur,
        status: "new",
        synced: false,
      };

      try {
        const cloudOrder = await postOrderWithRetry(orderPayload, 2);
        if (cloudOrder) {
          finalOrder = { ...cloudOrder, synced: true };
        }
      } catch {
        // Queue locally so it auto-syncs as soon as the connection recovers
        const unsynced = loadJson(STORAGE_KEYS.UNSYNCED_ORDERS, []);
        unsynced.push(orderPayload);
        saveJson(STORAGE_KEYS.UNSYNCED_ORDERS, unsynced);
      } finally {
        isSubmittingOrder = false;
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = "Завърши поръчката (Наложен платеж)";
        }
      }

      state.orders.unshift(finalOrder);
      saveJson(STORAGE_KEYS.ORDERS, state.orders);

      state.cart = [];
      saveJson(STORAGE_KEYS.CART, state.cart);
      document.getElementById("econt-checkout-form")?.reset();
      renderCart();
      fetchLiveCatalog(true);

      openOrderReceiptModal(finalOrder);
    });

    document.getElementById("my-orders-btn")?.addEventListener("click", openCustomerOrdersModal);
    document.getElementById("footer-orders-btn")?.addEventListener("click", openCustomerOrdersModal);
  }

  function resolveProductFromDeepLink(rawParam) {
    const slug = String(rawParam || "").trim().toLowerCase();
    if (!slug) return null;
    const all = getAllProducts();
    const exact = all.find((p) => p.id.toLowerCase() === slug);
    if (exact) return exact;

    const aliasMap = {
      choco: "al-rehab-choco-musk",
      "choco-musk": "al-rehab-choco-musk",
      madinah: "al-rehab-musk-al-madinah",
      "musk-al-madinah": "al-rehab-musk-al-madinah",
      white: "al-rehab-white-musk",
      "white-musk": "al-rehab-white-musk",
      "byal-musk": "al-rehab-white-musk",
      hawaii: "al-rehab-zahrat-hawaii",
      "zahrat-hawaii": "al-rehab-zahrat-hawaii",
      diala: "al-rehab-diala",
      strovolos: "al-rehab-strovolos",
      diwan: "al-rehab-diwan",
      blue: "al-rehab-blue",
      rug: "rug-cream-copper-gold",
      kilim: "rug-cream-copper-gold",
      sejdade: "rug-cream-copper-gold",
    };
    const mappedId = aliasMap[slug];
    if (mappedId) {
      return all.find((p) => p.id === mappedId) || null;
    }
    return all.find((p) => p.id.toLowerCase().includes(slug)) || null;
  }

  function handleStorefrontDeepLink() {
    try {
      window.NurCloud?.getOrCaptureTrafficAttribution?.();
      const params = new URLSearchParams(window.location.search || "");
      let shouldCleanActionParams = false;

      const searchParam = (params.get("q") || "").trim();
      if (searchParam) {
        state.searchQuery = searchParam;
        const inp = document.getElementById("catalog-search-input");
        if (inp) inp.value = searchParam;
        renderCatalog();
        setTimeout(() => {
          document.getElementById("catalog-section")?.scrollIntoView({ behavior: "smooth" });
        }, 120);
      }

      const addParam = (params.get("add") || "").trim();
      if (addParam) {
        shouldCleanActionParams = true;
        const matchedAdd = resolveProductFromDeepLink(addParam);
        if (matchedAdd) {
          addToCart(matchedAdd.id, 1);
        }
      }

      const openCheckout = params.get("checkout") === "1" || params.get("order") === "1";
      if (openCheckout) {
        shouldCleanActionParams = true;
      }

      if (shouldCleanActionParams && window.history && typeof window.history.replaceState === "function") {
        params.delete("add");
        params.delete("checkout");
        params.delete("order");
        const remainingQs = params.toString();
        const cleanUrl = `${window.location.pathname}${remainingQs ? `?${remainingQs}` : ""}${window.location.hash || ""}`;
        window.history.replaceState(null, "", cleanUrl);
      }

      if (openCheckout) {
        setTimeout(() => {
          openCartDrawer();
          const body = document.getElementById("cart-drawer-body");
          if (body) body.scrollTop = 0;
        }, 140);
        return;
      }

      const pRaw = (params.get("product") || params.get("p") || "").trim().toLowerCase();
      if (!pRaw) return;

      if (pRaw === "perfumes" || pRaw === "musk") {
        setTimeout(() => {
          document.getElementById("perfumes-section")?.scrollIntoView({ behavior: "smooth" });
        }, 120);
        return;
      }
      if (pRaw === "rugs") {
        setTimeout(() => {
          document.getElementById("rugs-section")?.scrollIntoView({ behavior: "smooth" });
        }, 120);
        return;
      }

      const matched = resolveProductFromDeepLink(pRaw);
      if (matched) {
        setTimeout(() => {
          const secId = matched.type === "rug" ? "rugs-section" : "perfumes-section";
          document.getElementById(secId)?.scrollIntoView({ behavior: "smooth" });
          openQuickView(matched.id);
        }, 160);
      }
    } catch {
      // non-blocking
    }
  }

  function triggerCookielessVisitLog() {
    const run = () => {
      try {
        window.NurCloud?.trackStorefrontVisit();
      } catch {
        // non-blocking
      }
    };
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(run, { timeout: 1200 });
    } else {
      setTimeout(run, 150);
    }
  }

  window.addEventListener("online", () => {
    flushUnsyncedOrders();
  });

  syncCategoryTabs();
  renderCatalog();
  renderCart();
  initEvents();
  fetchLiveCatalog().finally(() => {
    handleStorefrontDeepLink();
  });
  flushUnsyncedOrders();
  triggerCookielessVisitLog();
})();
