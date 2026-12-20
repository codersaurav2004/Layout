import { getCategories, getProducts } from "./api.js";

const STORAGE_KEYS = {
  cart: "app_cart_v1",
  prefs: "app_prefs_v1",
};

const state = {
  products: [],
  categories: ["all"],
  search: "",
  category: "all",
  sort: "default",
  cart: loadJson(STORAGE_KEYS.cart, []),
  prefs: loadJson(STORAGE_KEYS.prefs, { theme: "light" }),
  isLoading: false,
  error: null,
};

const els = {
  tabs: document.getElementById("category-tabs"),
  search: document.getElementById("search-input"),
  sort: document.getElementById("sort-select"),
  grid: document.getElementById("products-grid"),
  banner: document.getElementById("error-banner"),
  status: document.getElementById("status-region"),
  cartCount: document.getElementById("cart-count"),
  themeBtn: document.getElementById("theme-toggle"),
  retryBtn: document.getElementById("retry-btn"),
};

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function applyTheme() {
  document.documentElement.dataset.theme = state.prefs.theme;
  if (els.themeBtn) {
    els.themeBtn.setAttribute("aria-pressed", String(state.prefs.theme === "dark"));
    els.themeBtn.textContent = state.prefs.theme === "dark" ? "Light Mode" : "Dark Mode";
  }
}

function renderSkeletons(count = 6) {
  if (!els.grid) return;
  els.grid.setAttribute("aria-busy", "true");
  els.grid.innerHTML = Array.from({ length: count }, () => `
    <article class="product-card skeleton-card" aria-hidden="true">
      <div class="skeleton-box" style="height:160px;"></div>
      <div class="skeleton-box" style="height:18px; width:80%; margin-top:12px;"></div>
      <div class="skeleton-box" style="height:14px; width:45%; margin-top:8px;"></div>
    </article>
  `).join("");
}

function renderError(message) {
  if (!els.banner) return;
  if (!message) {
    els.banner.hidden = true;
    els.banner.textContent = "";
    return;
  }
  els.banner.hidden = false;
  els.banner.innerHTML = `
    <span>${escapeHtml(message)}</span>
    <button type="button" id="retry-btn">Retry</button>
  `;
  document.getElementById("retry-btn")?.addEventListener("click", () => loadData(true));
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function getFilteredProducts() {
  const q = state.search.trim().toLowerCase();
  const filtered = state.products.filter((item) => {
    const matchesCategory = state.category === "all" || item.category === state.category;
    const matchesQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  });

  const sorted = [...filtered];
  if (state.sort === "price-asc") sorted.sort((a, b) => a.price - b.price);
  if (state.sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
  if (state.sort === "rating-desc") sorted.sort((a, b) => (b.rating?.rate ?? 0) - (a.rating?.rate ?? 0));
  return sorted;
}

function renderTabs() {
  if (!els.tabs) return;
  els.tabs.innerHTML = state.categories
    .map((cat) => {
      const selected = cat === state.category;
      const label = cat === "all" ? "All" : cat;
      return `
        <button
          type="button"
          role="tab"
          class="tab-btn"
          data-category="${escapeHtml(cat)}"
          aria-selected="${selected}"
        >${escapeHtml(label)}</button>
      `;
    })
    .join("");
}

function renderCartCount() {
  if (!els.cartCount) return;
  const totalQty = state.cart.reduce((sum, entry) => sum + entry.qty, 0);
  els.cartCount.textContent = String(totalQty);
}

function renderProducts() {
  if (!els.grid) return;
  els.grid.setAttribute("aria-busy", "false");

  const items = getFilteredProducts();
  if (els.status) {
    els.status.textContent = `Showing ${items.length} of ${state.products.length} products.`;
  }

  if (items.length === 0) {
    els.grid.innerHTML = `<p class="empty-state">No products match your current filter.</p>`;
    return;
  }

  els.grid.innerHTML = items
    .map(
      (item) => `
      <article class="product-card" data-id="${item.id}">
        <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="lazy">
        <span class="badge">${escapeHtml(item.category)}</span>
        <h3>${escapeHtml(item.title)}</h3>
        <p class="price">$${Number(item.price).toFixed(2)} · ★ ${item.rating?.rate ?? "N/A"}</p>
        <button type="button" class="add-to-cart-btn" data-id="${item.id}">Add to Cart</button>
      </article>
    `
    )
    .join("");
}

function addToCart(productId) {
  const product = state.products.find((p) => p.id === productId);
  if (!product) return;

  const existing = state.cart.find((entry) => entry.id === productId);
  if (existing) {
    existing.qty += 1;
  } else {
    state.cart.push({ id: product.id, title: product.title, price: product.price, qty: 1 });
  }
  saveJson(STORAGE_KEYS.cart, state.cart);
  renderCartCount();
  if (els.status) {
    els.status.textContent = `Added "${product.title}" to cart.`;
  }
}

function bindEvents() {
  els.search?.addEventListener("input", (e) => {
    state.search = e.target.value;
    renderProducts();
  });

  els.sort?.addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderProducts();
  });

  els.tabs?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-category]");
    if (!btn) return;
    state.category = btn.dataset.category;
    renderTabs();
    renderProducts();
  });

  els.grid?.addEventListener("click", (e) => {
    const btn = e.target.closest(".add-to-cart-btn");
    if (!btn) return;
    addToCart(Number(btn.dataset.id));
  });

  els.themeBtn?.addEventListener("click", () => {
    state.prefs.theme = state.prefs.theme === "dark" ? "light" : "dark";
    saveJson(STORAGE_KEYS.prefs, state.prefs);
    applyTheme();
  });
}

async function loadData(forceRefresh = false) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);

  state.isLoading = true;
  renderError(null);
  renderSkeletons(6);

  try {
    const [products, categories] = await Promise.all([
      getProducts({ signal: controller.signal, forceRefresh }),
      getCategories({ signal: controller.signal, forceRefresh }),
    ]);

    state.products = Array.isArray(products) ? products : [];
    state.categories = ["all", ...(Array.isArray(categories) ? categories : [])];
    renderTabs();
    renderProducts();
  } catch (err) {
    const msg =
      err?.name === "AbortError"
        ? "Request timed out while loading catalog data."
        : err?.message || "Unable to load catalog data.";
    state.error = msg;
    if (els.grid) {
      els.grid.setAttribute("aria-busy", "false");
      els.grid.innerHTML = "";
    }
    renderError(msg);
  } finally {
    clearTimeout(timeoutId);
    state.isLoading = false;
  }
}

applyTheme();
renderCartCount();
bindEvents();
loadData();