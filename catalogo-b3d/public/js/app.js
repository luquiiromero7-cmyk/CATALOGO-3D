// Catálogo Casa B3D — enrutador y arranque.
import { $ } from './lib/dom.js?v=__V__';
import { genericWhatsappUrl } from './lib/whatsapp.js?v=__V__';
import { renderHome, renderCategories } from './views/home.js?v=__V__';
import { renderResults } from './views/results.js?v=__V__';
import { renderProduct } from './views/product.js?v=__V__';
import { renderLink } from './views/link.js?v=__V__';
import { openQuote, closeQuote, isQuoteOpen } from './views/quote.js?v=__V__';
import { tabbarHtml, topnavHtml } from './views/components.js?v=__V__';
import { renderCurate } from './views/curate.js?v=__V__';
import { renderCustom } from './views/custom.js?v=__V__';
import { FALLBACK_IMG } from './lib/dom.js?v=__V__';
import { setupScrollFx } from './lib/scrollfx.js?v=__V__';

const main = $('#main');
const topsearch = $('#topsearch');
const topInput = topsearch.querySelector('input');
let current = { view: null, key: null, model: null };
let lastListHash = '#/';

$('#topnav').innerHTML = topnavHtml();
$('#tabbar').innerHTML = tabbarHtml();
$('#wa-tab').href = genericWhatsappUrl();
$('#wa-direct').href = genericWhatsappUrl();
$('#wa-footer').href = genericWhatsappUrl();

// "Volver": usa el historial solo si ya navegamos dentro del catálogo
// (así nunca sacamos al cliente del sitio si entró directo a una ficha).
// Cada entrada del historial guarda su profundidad dentro del sitio.
let depth = 0;
const safeReplace = (state, url) => {
  try { history.replaceState(state, '', url); return true; } catch { return false; }
};
safeReplace({ b3d: 0 });
window.addEventListener('hashchange', () => {
  const st = history.state;
  if (!st || typeof st.b3d !== 'number') {
    depth += 1;
    safeReplace({ b3d: depth });
  } else {
    depth = st.b3d;
  }
});
function goBack(fallback) {
  if (depth > 0) history.back();
  else location.replace(fallback);
}
document.addEventListener('click', (e) => {
  if (!e.target.closest('[data-back]')) return;
  e.preventDefault();
  goBack(lastListHash);
});

function setTopSearch(value) {
  if (document.activeElement !== topInput) topInput.value = value || '';
}

function parseHash() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, query = ''] = raw.split('?');
  return { parts: path.split('/').filter(Boolean), params: new URLSearchParams(query) };
}

async function route() {
  const { parts, params } = parseHash();
  const [section, id, action] = parts;
  document.body.classList.remove('has-cta');
  document.body.classList.toggle('is-curate', section === 'curar');

  // Ficha de producto (con o sin el formulario abierto).
  if (section === 'modelo' && id) {
    const key = `modelo/${id}`;
    if (current.key !== key) {
      if (isQuoteOpen()) closeQuote({ silent: true });
      current = { view: 'product', key, model: null };
      main.innerHTML = '<p class="loading">Cargando modelo…</p>';
      showTopSearch(true);
      const model = await renderProduct(main, decodeURIComponent(id));
      current.model = model;
      if (!action) window.scrollTo(0, 0);
      setupScrollFx();
    } else {
      document.body.classList.add('has-cta');
    }
    if (action === 'cotizar' && current.model) {
      if (!isQuoteOpen()) openQuote(current.model, { onClose: () => goBack(`#/${key}`) });
    } else if (isQuoteOpen()) {
      closeQuote({ silent: true });
    }
    return;
  }

  if (isQuoteOpen()) closeQuote({ silent: true });
  const key = location.hash;
  current = { view: section || 'home', key, model: null };

  if (section === 'buscar') {
    lastListHash = location.hash;
    showTopSearch(true);
    await renderResults(main, params, { setTopSearch });
  } else if (section === 'curar') {
    showTopSearch(true);
    await renderCurate(main, params);
  } else if (section === 'enlace') {
    showTopSearch(true);
    renderLink(main);
  } else if (section === 'categorias') {
    showTopSearch(true);
    await renderCategories(main);
  } else if (section === 'personalizado') {
    showTopSearch(true);
    renderCustom(main, params);
  } else {
    lastListHash = '#/';
    showTopSearch(false);
    await renderHome(main);
  }
  window.scrollTo(0, 0);
  setupScrollFx();
}

function showTopSearch(show) {
  // En el inicio el buscador grande es el protagonista; la barra superior se oculta en celulares.
  document.body.classList.toggle('is-home', !show);
}

function markNav() {
  const { parts, params } = parseHash();
  let key = 'home';
  if (parts[0] === 'buscar') key = params.get('cat') ? `cat-${params.get('cat')}` : 'all';
  else if (parts[0] === 'enlace') key = 'enlace';
  else if (parts[0] === 'categorias') key = 'categorias';
  else if (parts[0] === 'personalizado') key = 'personalizado';
  else if (parts[0] === 'modelo') key = '';
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('is-active', a.dataset.nav === key));
}
window.addEventListener('hashchange', markNav);
markNav();

function goSearch(q) {
  const params = new URLSearchParams();
  if (q.trim()) params.set('q', q.trim());
  const { params: cur } = parseHash();
  if (parseHash().parts[0] === 'buscar' && cur.get('cat')) params.set('cat', cur.get('cat'));
  location.hash = `#/buscar${params.toString() ? `?${params}` : ''}`;
}

// Formularios de búsqueda (principal y superior).
document.addEventListener('submit', (e) => {
  const form = e.target;
  if (form.matches('#topsearch, .bigsearch')) {
    e.preventDefault();
    const input = form.querySelector('input[name=q]');
    input.blur();
    goSearch(input.value);
  }
});

// Búsqueda mientras se escribe en la página de resultados.
let typingTimer;
topInput.addEventListener('input', () => {
  clearTimeout(typingTimer);
  typingTimer = setTimeout(() => {
    if (parseHash().parts[0] !== 'buscar') return;
    const params = new URLSearchParams();
    if (topInput.value.trim()) params.set('q', topInput.value.trim());
    const cat = parseHash().params.get('cat');
    if (cat) params.set('cat', cat);
    const next = `#/buscar${params.toString() ? `?${params}` : ''}`;
    if (next !== location.hash) {
      if (safeReplace({ b3d: depth }, next)) route();
      else location.hash = next;
    }
  }, 350);
});

window.addEventListener('scroll', () => {
  $('#topbar').classList.toggle('is-scrolled', window.scrollY > 4);
  // En el inicio, el buscador del encabezado aparece cuando el banner queda atrás.
  const hero = document.querySelector('.hero--brand');
  document.body.classList.toggle('past-hero', !!hero && hero.getBoundingClientRect().bottom < 70);
}, { passive: true });

// Si una imagen de MakerWorld no carga, se muestra un reemplazo neutro.
document.addEventListener('error', (e) => {
  const img = e.target;
  if (!(img instanceof HTMLImageElement)) return;
  const orig = img.getAttribute('data-orig');
  if (orig && img.src !== orig) { img.removeAttribute('data-orig'); img.removeAttribute('srcset'); img.src = orig; return; }
  if (img.hasAttribute('data-fallback') && img.src !== FALLBACK_IMG) img.src = FALLBACK_IMG;
}, true);

window.addEventListener('hashchange', route);
route();
