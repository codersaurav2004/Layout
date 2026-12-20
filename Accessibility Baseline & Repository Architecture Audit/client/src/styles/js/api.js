const BASE_URL = "https://fakestoreapi.com";
const CACHE_TTL_MS = 1000 * 60 * 15; // 15 minutes

function readCache(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Date.now() - parsed.savedAt > CACHE_TTL_MS) {
      localStorage.removeItem(key);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

function writeCache(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), data }));
  } catch {
    // Ignore storage quota errors in restricted browsers
  }
}

async function fetchJson(path, { signal, cacheKey, forceRefresh = false } = {}) {
  if (!forceRefresh && cacheKey) {
    const cached = readCache(cacheKey);
    if (cached) return cached;
  }

  const response = await fetch(`${BASE_URL}${path}`, { signal });
  if (!response.ok) {
    throw new Error(`API request failed (${response.status} ${response.statusText})`);
  }

  const data = await response.json();
  if (cacheKey) writeCache(cacheKey, data);
  return data;
}

export async function getProducts(options = {}) {
  return fetchJson("/products", {
    ...options,
    cacheKey: "fakestore_products_v1",
  });
}

export async function getCategories(options = {}) {
  return fetchJson("/products/categories", {
    ...options,
    cacheKey: "fakestore_categories_v1",
  });
}