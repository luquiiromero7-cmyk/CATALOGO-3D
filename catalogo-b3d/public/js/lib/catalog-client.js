// Capa de datos del navegador. Consulta /api/search (función serverless) y, si
// no está disponible (por ejemplo, abriendo la carpeta con un servidor estático),
// busca sobre los datos de demostración incluidos en el frontend.
import { DEMO_MODELS } from '../data/demo-models.js?v=__V__';
import { CATEGORIES } from '../data/categories.js?v=__V__';
import { searchModels, makerworldSearchUrl } from '../data/search.js?v=__V__';

const known = new Map(DEMO_MODELS.map((m) => [m.id, m]));
const SS_KEY = 'b3d:models';
const responseCache = new Map();

function remember(items) {
  let changed = false;
  for (const m of items) {
    if (!known.has(m.id)) changed = true;
    known.set(m.id, m);
  }
  if (changed) {
    try {
      const real = [...known.values()].filter((m) => !m.isDemo).slice(-300);
      sessionStorage.setItem(SS_KEY, JSON.stringify(real));
    } catch { /* almacenamiento lleno o bloqueado */ }
  }
}
try {
  for (const m of JSON.parse(sessionStorage.getItem(SS_KEY) || '[]')) known.set(m.id, m);
} catch { /* ignorar */ }

export const PAGE_SIZE = 48;

function localSearch({ q = '', cat = '', page = 1 }) {
  const all = searchModels(DEMO_MODELS, { q, category: cat, categories: CATEGORIES });
  const items = all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return { source: 'demo', isDemo: true, query: q, category: cat, total: all.length, page, pageSize: PAGE_SIZE, items, makerworldSearchUrl: q ? makerworldSearchUrl(q) : null, notice: null, offline: true };
}

async function fetchJson(url, ms = 9000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(String(res.status));
    const type = res.headers.get('content-type') || '';
    if (!type.includes('json')) throw new Error('no-json');
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

export async function search({ q = '', cat = '', page = 1 } = {}) {
  page = Math.max(1, Math.floor(Number(page)) || 1);
  const key = `${q.trim().toLowerCase()}|${cat}|${page}`;
  if (responseCache.has(key)) return responseCache.get(key);
  let result;
  try {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (cat) params.set('cat', cat);
    if (page > 1) params.set('page', String(page));
    result = await fetchJson(`/api/search?${params}`);
  } catch {
    result = localSearch({ q, cat, page });
  }
  remember(result.items || []);
  responseCache.set(key, result);
  return result;
}

export async function getModel(id) {
  if (known.has(id)) return known.get(id);
  try {
    const m = await fetchJson(`/api/model?id=${encodeURIComponent(id)}`);
    remember([m]);
    return m;
  } catch {
    return null;
  }
}

export function relatedTo(model, limit = 4) {
  if (!model.category) return [];
  return [...known.values()].filter((m) => m.id !== model.id && m.category === model.category).slice(0, limit);
}

export function featured() {
  return DEMO_MODELS.filter((m) => m.featured);
}
