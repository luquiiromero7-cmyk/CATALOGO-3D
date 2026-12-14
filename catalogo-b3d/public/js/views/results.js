import { esc, ICONS } from '../lib/dom.js?v=__V__';
import { categoryById } from '../data/categories.js?v=__V__';
import { search } from '../lib/catalog-client.js?v=__V__';
import { makerworldSearchUrl } from '../data/search.js?v=__V__';
import { gridHtml, demoNotice, pillsHtml } from './components.js?v=__V__';

export async function renderResults(main, params, { setTopSearch }) {
  const q = (params.get('q') || '').trim();
  const cat = params.get('cat') || '';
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

  const res = await search({ q, cat });
  const box = main.querySelector('#results');
  const count = main.querySelector('#results-count');
  count.textContent = `${res.total} ${res.total === 1 ? 'resultado' : 'resultados'}${res.isDemo ? ' de demostración' : ''}`;

  const mwUrl = makerworldSearchUrl(q || (category ? category.keywords[0] : ''));
  const more = `<div class="more">
      <p>${res.items.length ? '¿No encontrás exactamente lo que buscás?' : ''} Buscalo en MakerWorld y, cuando lo encuentres, pegá el enlace acá para cotizarlo.</p>
      <div class="row">
        <a class="btn btn--ghost" href="${esc(mwUrl)}" target="_blank" rel="noopener">Ver ${q ? `“${esc(q)}”` : 'más'} en MakerWorld ${ICONS.ext}</a>
        <a class="btn btn--primary" href="#/enlace">${ICONS.link} Cotizar con un enlace</a>
      </div>
    </div>`;

  if (!res.items.length) {
    box.innerHTML = `${res.notice ? `<div class="notice">${esc(res.notice)}</div>` : ''}
      <div class="empty"><h2>No encontramos “${esc(q)}” en el catálogo${res.isDemo ? ' de demostración' : ''}</h2>
      <p>Probá con otra palabra (por ejemplo “soporte” o “maceta”) o quitá el filtro de categoría.</p>
      ${cat ? `<a class="btn btn--ghost" href="#/buscar?q=${encodeURIComponent(q)}">Buscar en todas las categorías</a>` : ''}</div>${more}`;
    return;
  }
  box.innerHTML = (res.notice ? `<div class="notice">${esc(res.notice)}</div>` : '') + (res.hasDemo ?? res.isDemo ? demoNotice() : '') + gridHtml(res.items) + more;
}
