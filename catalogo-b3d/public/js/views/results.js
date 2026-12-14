import { esc, ICONS } from '../lib/dom.js?v=__V__';
import { categoryById } from '../data/categories.js?v=__V__';
import { search, PAGE_SIZE } from '../lib/catalog-client.js?v=__V__';
import { makerworldSearchUrl } from '../data/search.js?v=__V__';
import { gridHtml, demoNotice, pillsHtml } from './components.js?v=__V__';

export async function renderResults(main, params, { setTopSearch }) {
  const q = (params.get('q') || '').trim();
  const cat = params.get('cat') || '';
  const page = Math.max(1, Math.floor(Number(params.get('page'))) || 1);
  const category = categoryById(cat);
  setTopSearch(q);

  const title = q ? `“${esc(q)}”` : category ? esc(category.name) : 'Todo el catálogo';
  main.innerHTML = `
  <div class="wrap">
    <div class="results-head"><h1 id="results-title">${title}</h1><p id="results-count">Buscando…</p></div>
    ${pillsHtml(cat, q)}
    <div id="results"></div>
  </div>`;

  // Centrar la categoría activa en la barra de filtros.
  const active = main.querySelector('.pill.is-active');
  if (active) active.parentElement.scrollLeft = active.offsetLeft - 16;

  const res = await search({ q, cat, page });
  const pages = Math.max(1, Math.ceil(res.total / (res.pageSize || PAGE_SIZE)));
  const box = main.querySelector('#results');
  const count = main.querySelector('#results-count');
  if (!box || !count) return; // se cambió de página mientras cargaba
  count.textContent = `${res.total} ${res.total === 1 ? 'resultado' : 'resultados'}${res.isDemo ? ' de demostración' : ''}${pages > 1 ? ` · página ${Math.min(page, pages)} de ${pages}` : ''}`;

  const mwUrl = makerworldSearchUrl(q || (category ? category.keywords[0] : ''));
  const more = `<div class="more">
      <p>${res.items.length ? '¿No encontrás exactamente lo que buscás?' : ''} Buscalo en MakerWorld y, cuando lo encuentres, pegá el enlace acá para cotizarlo.</p>
      <div class="row">
        <a class="btn btn--ghost" href="${esc(mwUrl)}" target="_blank" rel="noopener">Ver ${q ? `“${esc(q)}”` : 'más'} en MakerWorld ${ICONS.ext}</a>
        <a class="btn btn--primary" href="#/enlace">${ICONS.link} Cotizar con un enlace</a>
      </div>
    </div>`;

  if (!res.items.length && page > 1 && res.total) {
    box.innerHTML = `<div class="empty"><h2>Esa página no existe</h2><p>Hay ${pages} ${pages === 1 ? 'página' : 'páginas'}.</p><a class="btn btn--primary" href="${pageHref(q, cat, 1)}">Ir a la página 1</a></div>`;
    return;
  }
  if (!res.items.length) {
    box.innerHTML = `${res.notice ? `<div class="notice">${esc(res.notice)}</div>` : ''}
      <div class="empty"><h2>No encontramos “${esc(q)}” en el catálogo${res.isDemo ? ' de demostración' : ''}</h2>
      <p>Probá con otra palabra (por ejemplo “soporte” o “maceta”) o quitá el filtro de categoría.</p>
      ${cat ? `<a class="btn btn--ghost" href="#/buscar?q=${encodeURIComponent(q)}">Buscar en todas las categorías</a>` : ''}</div>${more}`;
    return;
  }
  box.innerHTML = (res.notice ? `<div class="notice">${esc(res.notice)}</div>` : '') + (res.hasDemo ?? res.isDemo ? demoNotice() : '') + gridHtml(res.items) + pagerHtml(q, cat, Math.min(page, pages), pages) + more;
}

function pageHref(q, cat, n) {
  const p = new URLSearchParams();
  if (q) p.set('q', q);
  if (cat) p.set('cat', cat);
  if (n > 1) p.set('page', String(n));
  return `#/buscar${p.toString() ? `?${p}` : ''}`;
}

/** Números de página: 1 … 4 5 [6] 7 8 … 20, con Anterior / Siguiente. */
export function pagerHtml(q, cat, page, pages) {
  if (pages <= 1) return '';
  const nums = new Set([1, pages]);
  for (let i = page - 2; i <= page + 2; i++) if (i >= 1 && i <= pages) nums.add(i);
  const sorted = [...nums].sort((a, b) => a - b);
  const parts = [];
  sorted.forEach((n, i) => {
    if (i && n - sorted[i - 1] > 1) parts.push('<span class="pager__gap" aria-hidden="true">…</span>');
    parts.push(n === page
      ? `<span class="pager__num is-current" aria-current="page">${n}</span>`
      : `<a class="pager__num" href="${pageHref(q, cat, n)}" aria-label="Página ${n}">${n}</a>`);
  });
  const prev = page > 1 ? `<a class="pager__step" href="${pageHref(q, cat, page - 1)}" rel="prev">‹ <span>Anterior</span></a>` : '<span class="pager__step is-off">‹ <span>Anterior</span></span>';
  const next = page < pages ? `<a class="pager__step" href="${pageHref(q, cat, page + 1)}" rel="next"><span>Siguiente</span> ›</a>` : '<span class="pager__step is-off"><span>Siguiente</span> ›</span>';
  return `<nav class="pager" aria-label="Páginas">${prev}<div class="pager__nums">${parts.join('')}</div>${next}</nav>`;
}
