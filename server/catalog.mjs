import { dateOrNull, normalizeCatalog, SHOP_URL } from '../app/catalog-contract.mjs';

export { normalizeCatalog };
const CACHE_MS = 120_000;

export function createCatalogService({ fetchShop = fetch, now = Date.now } = {}) {
  let cached;
  let expiresAt = 0;
  let pending;

  async function refresh() {
    const response = await fetchShop(SHOP_URL, {
      headers: { Accept: 'application/json', 'User-Agent': 'Tienda4U' },
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) {
      throw new Error(`El proveedor respondió con HTTP ${response.status}`);
    }

    const payload = await response.json();
    cached = normalizeCatalog(payload);
    const rotationEnd = dateOrNull(payload.data.expiresAt);
    const cacheEnd = now() + CACHE_MS;
    expiresAt = rotationEnd ? Math.min(cacheEnd, Date.parse(rotationEnd)) : cacheEnd;
    return cached;
  }

  return async function getCatalog() {
    if (cached && now() < expiresAt) return cached;
    pending ??= refresh().finally(() => { pending = undefined; });
    return pending;
  };
}
