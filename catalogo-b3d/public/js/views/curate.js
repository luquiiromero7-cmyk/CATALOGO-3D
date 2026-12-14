// Página interna de B3D para sumar modelos reales de MakerWorld al catálogo.
// No es pública en el menú: se entra por #/curar. Publicar requiere la clave
// CURATOR_KEY configurada en Netlify.
//
// Flujo legal y gratuito: una persona de B3D navega MakerWorld normalmente,
// elige un modelo cuya licencia lo permita y toca el botón "＋ Agregar a B3D"
// (favorito del navegador). Se guarda el enlace, el nombre y la DIRECCIÓN de la
// imagen original: el catálogo la muestra desde MakerWorld, con atribución y
// enlace, sin copiarla ni volver a publicarla.
import { esc } from '../lib/dom.js?v=__V__';
import { CATEGORIES } from '../data/categories.js?v=__V__';
import { parseMakerworldUrl, makerworldSearchUrl } from '../data/search.js?v=__V__';
import { cardHtml } from './components.js?v=__V__';

const KEY_STORAGE = 'b3d:curator-key';
// Última categoría elegida en "Carga rápida": la importación en lote la usa como sugerencia.
const CAT_STORAGE = 'b3d:last-cat';
const getLastCat = () => { try { return localStorage.getItem(CAT_STORAGE) || ''; } catch { return ''; } };
const setLastCat = (v) => { try { localStorage.setItem(CAT_STORAGE, v); } catch { /* sin almacenamiento */ } };

function quickLoadHtml() {
  return `<section class="cbox quick" id="quick">
      <h2>Carga rápida por categoría</h2>
      <p>Tocá una búsqueda: se abre MakerWorld con modelos de esa categoría. Tocá <b>＋ Agregar a B3D</b> una vez: los modelos <b>se suman a tu lista</b> con la categoría ya elegida. Repetí con otras búsquedas y, al final, publicá todo junto.</p>
      <div class="quick__list">
        ${CATEGORIES.map((c) => `<div class="quick__row" data-cat="${c.id}">
          <div class="quick__head"><b>${esc(c.name)}</b><span class="quick__count" data-count="${c.id}">…</span></div>
          <div class="quick__links">${(c.mw || []).map((t) => `<a class="quick__link" href="${esc(makerworldSearchUrl(t))}" target="_blank" rel="noopener" data-cat="${c.id}">${esc(t)}</a>`).join('')}</div>
        </div>`).join('')}
      </div>
    </section>`;
}

function setupQuickLoad(root) {
  root.querySelectorAll('.quick__link').forEach((a) => a.addEventListener('click', () => {
    setLastCat(a.dataset.cat);
    root.querySelectorAll('.quick__row').forEach((r) => r.classList.toggle('is-current', r.dataset.cat === a.dataset.cat));
  }));
  const last = getLastCat();
  if (last) root.querySelector(`.quick__row[data-cat="${last}"]`)?.classList.add('is-current');
  fetch('/api/curated', { headers: { Accept: 'application/json' } }).then((r) => r.json()).then((data) => {
    const counts = {};
    for (const m of (Array.isArray(data) ? data : data.items || [])) counts[m.category] = (counts[m.category] || 0) + 1;
    root.querySelectorAll('[data-count]').forEach((el) => {
      const n = counts[el.dataset.count] || 0;
      el.textContent = n ? `${n} modelo${n === 1 ? '' : 's'}` : 'Sin modelos';
      el.classList.toggle('is-empty', !n);
    });
  }).catch(() => root.querySelectorAll('[data-count]').forEach((el) => { el.textContent = ''; }));
}
const LICENSES = [
  ['comercial', 'Permite uso comercial', 'La licencia del modelo permite fabricarlo para vender (o el autor dio permiso).'],
  ['consultar', 'A confirmar con el autor', 'Se muestra, pero B3D confirma el permiso antes de fabricar para vender.'],
  ['personal', 'Solo uso personal / no comercial', 'Solo se puede fabricar para el uso personal del cliente. Revisar caso por caso.'],
];

const getKey = () => { try { return localStorage.getItem(KEY_STORAGE) || ''; } catch { return ''; } };
const setKey = (v) => { try { localStorage.setItem(KEY_STORAGE, v); } catch { /* sin almacenamiento */ } };

/*
 * Código del favorito "＋ Agregar a B3D". Corre en el navegador de la persona de
 * B3D, sobre la página de MakerWorld que está mirando (no hay ningún servidor
 * consultando MakerWorld). Sin comentarios de línea para que sobreviva al
 * guardarse como favorito.
 *   • En la página de UN modelo: toma enlace, nombre e imágenes.
 *   • En una página con VARIOS modelos (búsqueda, categoría, colección, perfil):
 *     toma todos los visibles con su imagen de portada, nombre, autor y enlace.
 */
export function collectFromMakerworld(origin) {
  if (!/(^|\.)makerworld\.com$/.test(location.hostname)) { alert('Usá este botón en una página de MakerWorld.'); return; }
  var meta = function (n) { var el = document.querySelector('meta[property="' + n + '"]') || document.querySelector('meta[name="' + n + '"]'); return el ? el.content || '' : ''; };
  var imgSrc = function (img) { return img.currentSrc || img.src || img.getAttribute('data-src') || ''; };
  var isMw = function (src) { return /^https:\/\/[^/]*(bblmw\.com|makerworld\.com)\//.test(src); };
  var modelId = function (href) { var m = /\/models\/(\d+)/.exec(href || ''); return m ? m[1] : null; };
  var here = modelId(location.pathname);
  var send = function (key, data) { window.open(origin + '/#/curar?' + key + '=' + encodeURIComponent(JSON.stringify(data)), '_blank'); };
  if (here) {
    var imgs = [meta('og:image')].concat([].slice.call(document.images).filter(function (i) { return isMw(imgSrc(i)) && i.naturalWidth >= 300; }).map(imgSrc)).filter(Boolean);
    var author = '';
    var al = document.querySelector('main a[href*="/@"]') || document.querySelector('a[href*="/@"]');
    if (al) author = (al.textContent || '').trim() || (al.getAttribute('href').split('/@')[1] || '').split(/[/?#]/)[0];
    send('d', { u: location.href.split(/[?#]/)[0], t: (meta('og:title') || document.title).replace(/\s*[|\-–]\s*MakerWorld.*$/i, ''), i: Array.from(new Set(imgs)).slice(0, 8), x: meta('og:description').slice(0, 400), a: author });
    return;
  }
  var idsIn = function (el) { var s = {}; [].forEach.call(el.querySelectorAll('a[href*="/models/"]'), function (a) { var id = modelId(a.getAttribute('href')); if (id) s[id] = 1; }); return Object.keys(s).length; };
  var found = {};
  var collect = function () {
    [].forEach.call(document.querySelectorAll('a[href*="/models/"]'), function (a) {
      var id = modelId(a.getAttribute('href'));
      if (!id) return;
      var card = a;
      while (card.parentElement && card.parentElement !== document.body && idsIn(card.parentElement) === 1) card = card.parentElement;
      var img = [].slice.call(card.querySelectorAll('img')).filter(function (i) { return isMw(imgSrc(i)); })[0];
      if (!img) return;
      var item = found[id] || { u: a.href.split(/[?#]/)[0], i: [imgSrc(img)], t: '', a: '' };
      var title = a.getAttribute('title') || img.getAttribute('alt') || ((a.textContent || '').trim().split('\n')[0]);
      title = (title || '').replace(/\s+/g, ' ').trim();
      if (title && title.length < 140 && title.length > item.t.length) item.t = title;
      var au = card.querySelector('a[href*="/@"]');
      if (au && !item.a) item.a = ((au.textContent || '').trim() || (au.getAttribute('href').split('/@')[1] || '').split(/[/?#]/)[0]).slice(0, 80);
      found[id] = item;
    });
    return Object.keys(found).map(function (k) { return found[k]; }).filter(function (x) { return x.t; });
  };
  var MAX = 120;
  var keyword = new URLSearchParams(location.search).get('keyword') || '';
  var SKEY = 'b3d-found:' + location.pathname + ':' + keyword;
  try {
    var saved = JSON.parse(sessionStorage.getItem(SKEY) || 'null');
    if (saved && Date.now() - saved.t < 20 * 60 * 1000) Object.keys(saved.f).forEach(function (k) { found[k] = saved.f[k]; });
  } catch (e) { }
  var save = function () { try { sessionStorage.setItem(SKEY, JSON.stringify({ t: Date.now(), f: found })); } catch (e) { } };
  var pages = 1, pageFails = 0, afterPage = false;
  var win = window.open('', '_blank');
  if (win) { try { win.document.title = 'B3D'; win.document.body.innerHTML = '<p style="font:16px sans-serif;padding:24px">Casa B3D: juntando modelos de MakerWorld…</p>'; } catch (e) { } }
  var box = document.createElement('div');
  box.style.cssText = 'position:fixed;z-index:2147483647;left:50%;bottom:24px;transform:translateX(-50%);background:#630F0F;color:#fff;font:600 15px/1.3 sans-serif;padding:12px 18px;border-radius:14px;box-shadow:0 6px 0 #E61A1D,0 12px 30px rgba(0,0,0,.35)';
  document.body.appendChild(box);
  var startY = window.scrollY, steps = 0, still = 0, last = 0;
  var scrollers = function () {
    return [].slice.call(document.querySelectorAll('main, div, section')).filter(function (el) {
      if (el.scrollHeight <= el.clientHeight + 50 || el.clientHeight < 200) return false;
      var o = getComputedStyle(el).overflowY;
      return (o === 'auto' || o === 'scroll') && el.querySelector('a[href*="/models/"]');
    });
  };
  var loadMore = function () {
    var re = /^(load more|show more|more|ver más|ver mas|cargar más|cargar mas|mostrar más|mostrar mas)$/i;
    var btn = [].slice.call(document.querySelectorAll('button, a[role="button"], div[role="button"]')).filter(function (b) {
      return re.test((b.textContent || '').trim()) && b.offsetParent !== null && !b.disabled;
    })[0];
    if (btn) { btn.click(); return true; }
    return false;
  };
  var lastModelLink = function () { var all = document.querySelectorAll('a[href*="/models/"]'); return all[all.length - 1]; };
  var nextPage = function () {
    var lastA = lastModelLink();
    var sel = '[aria-label*="next" i], [aria-label*="siguiente" i], [title*="next" i], [title*="siguiente" i], [rel="next"], [class*="pagination-next" i] > *, [class*="pagination-next" i]';
    var b = [].slice.call(document.querySelectorAll(sel)).filter(function (el) {
      if (el.offsetParent === null || el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
      if (/disabled/i.test(el.className + ' ' + (el.parentElement ? el.parentElement.className : ''))) return false;
      if (el.closest && el.closest('a[href*="/models/"]')) return false;
      return !lastA || (lastA.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
    })[0];
    if (!b) {
      var cur = document.querySelector('[aria-current="page"], [aria-current="true"], [class*="pagin" i] [class*="active" i], [class*="pagin" i] [class*="selected" i], [class*="pagin" i] [class*="current" i]');
      var num = cur ? parseInt((cur.textContent || '').trim(), 10) : NaN;
      if (!isNaN(num)) b = [].slice.call(document.querySelectorAll('[class*="pagin" i] a, [class*="pagin" i] button, [class*="pagin" i] li, nav a, nav button')).filter(function (el) { return (el.textContent || '').trim() === String(num + 1) && el.offsetParent !== null; })[0];
    }
    if (!b && lastA) {
      b = [].slice.call(document.querySelectorAll('button, a, [role="button"]')).filter(function (el) {
        var t = (el.textContent || '').trim();
        return el.offsetParent !== null && !el.disabled && (lastA.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) && /^(>|›|»|→|next|siguiente|next page|página siguiente)$/i.test(t);
      })[0];
    }
    if (b && !/^(A|BUTTON)$/.test(b.tagName) && b.getAttribute('role') !== 'button') b = b.querySelector('button, a, [role="button"]') || b;
    if (b && pageFails < 2) { save(); b.click(); return true; }
    return false;
  };
  var startH = document.documentElement.scrollHeight;
  var debug = function () {
    var lastA = lastModelLink();
    var after = lastA ? [].slice.call(document.querySelectorAll('button, a, [role="button"], li, nav')).filter(function (el) { return el.offsetParent !== null && (lastA.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) && !el.closest('footer'); }).slice(0, 14) : [];
    var desc = function (el) { return el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + (el.getAttribute('aria-label') ? '[' + el.getAttribute('aria-label') + ']' : '') + ' "' + (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 25) + '"'; };
    return { v: 3, steps: steps, pages: pages, still: still, pf: pageFails, h: startH + '>' + document.documentElement.scrollHeight, sc: scrollers().length, pag: [].slice.call(document.querySelectorAll('[class*="pagin" i], [class*="pager" i]')).slice(0, 4).map(desc), after: after.map(desc) };
  };
  var finish = function () {
    var list = collect();
    try { sessionStorage.removeItem(SKEY); } catch (e) { }
    box.remove();
    window.scrollTo(0, startY);
    scrollers().forEach(function (el) { el.scrollTop = 0; });
    if (!list.length) { if (win) win.close(); alert('No encontré modelos con imagen en esta página. Probá en una búsqueda de MakerWorld.'); return; }
    var dbg = '';
    try { dbg = '&dbg=' + encodeURIComponent(JSON.stringify(debug())); } catch (e) { }
    var url = origin + '/#/curar?b=' + encodeURIComponent(JSON.stringify(list.slice(0, MAX))) + (keyword ? '&k=' + encodeURIComponent(keyword) : '') + dbg;
    if (win && !win.closed) win.location.href = url; else location.href = url;
  };
  var step = function () {
    var n = collect().length;
    save();
    box.textContent = 'Casa B3D (v3): ' + n + ' modelos encontrados' + (pages > 1 ? ' · página ' + pages : '') + '…';
    if (n === last) still += 1; else still = 0;
    if (afterPage) { if (n === last) pageFails += 1; else pageFails = 0; afterPage = false; }
    last = n; steps += 1;
    if (n >= MAX || still >= 6 || steps >= 60) { finish(); return; }
    window.scrollBy(0, Math.round(window.innerHeight * 0.85));
    scrollers().forEach(function (el) { el.scrollTop += Math.round(el.clientHeight * 0.85); });
    if (still >= 2 && !loadMore() && nextPage()) { pages += 1; still = 0; afterPage = true; window.scrollTo(0, 0); setTimeout(step, 2200); return; }
    setTimeout(step, 1400);
  };
  step();
}

export function bookmarkletCode(origin) {
  return `javascript:${encodeURIComponent(`(${collectFromMakerworld.toString()})(${JSON.stringify(origin)})`)}`;
}

function readIncoming(params) {
  try {
    const d = JSON.parse(params.get('d') || 'null');
    if (!d) return null;
    return { makerworldUrl: d.u || '', title: d.t || '', images: Array.isArray(d.i) ? d.i : [], description: d.x || '', author: d.a || '' };
  } catch {
    return null;
  }
}

function readBulk(params) {
  try {
    const list = JSON.parse(params.get('b') || 'null');
    return Array.isArray(list) ? list.map((d) => ({ makerworldUrl: d.u || '', title: d.t || '', images: Array.isArray(d.i) ? d.i : [], author: d.a || '' })) : null;
  } catch {
    return null;
  }
}

export async function renderCurate(main, params) {
  const bulk = readBulk(params);
  if (bulk) return renderBulk(main, bulk, params.get('k') || '', params.get('dbg') || '');
  if (params.get('lista')) return renderBulk(main, [], '', '');
  const incoming = readIncoming(params) || {};
  const origin = location.origin;
  const hasApi = await fetch('/api/curated', { headers: { Accept: 'application/json' } })
    .then((r) => r.ok && (r.headers.get('content-type') || '').includes('json'))
    .catch(() => false);
  if (!location.hash.startsWith('#/curar')) return; // se cambió de página mientras cargaba

  main.innerHTML = `
  <div class="wrap curate">
    <div class="results-head"><h1>Agregar modelos reales</h1><p>Uso interno de Casa B3D. Los modelos que publiques acá reemplazan a los de demostración.</p></div>
    ${hasApi ? '' : '<div class="notice"><span class="notice__tag">AVISO</span><span>Esta función necesita el sitio publicado en Netlify (o <code>npm start</code> en local). En esta vista previa no se puede guardar.</span></div>'}

    ${pendingCount() ? `<div class="notice notice--ok"><span class="notice__tag">LISTA</span><span>Tenés <b>${pendingCount()}</b> modelos juntados sin publicar. <a href="#/curar?lista=1">Ver la lista y publicar</a></span></div>` : ''}
    ${quickLoadHtml()}

    <section class="cbox">
      <h2>1 · Botón para tu navegador <span class="hint">(una sola vez, en la computadora)</span></h2>
      <p>Arrastrá este botón a la barra de favoritos. <b>Si ya tenías uno, borralo y arrastrá este de nuevo</b> (versión nueva: carga la categoría entera con un clic). Después, en MakerWorld:</p>
      <ul class="howto"><li><b>En una búsqueda o categoría</b> (por ejemplo “coaster”): tocá el favorito <b>una sola vez</b>. Baja la página solo, a ritmo de lectura, y junta hasta <b>120 modelos</b> (pasa de página solo si hace falta) con su foto real. La categoría queda elegida.</li><li><b>En un modelo</b>: tocá el favorito y se carga solo ese.</li></ul>
      <p><a class="btn btn--primary bookmarklet" href="${esc(bookmarkletCode(origin))}" onclick="event.preventDefault();alert('Arrastrá este botón a la barra de favoritos.')">＋ Agregar a B3D</a></p>
      <p class="hint">Sin el botón también funciona: pegá el enlace del modelo y, en MakerWorld, hacé clic derecho sobre la foto → “Copiar dirección de imagen”.</p>
    </section>

    <section class="cbox">
      <h2>2 · Datos del modelo</h2>
      <form id="cur-form" novalidate>
        <div class="field" data-field="key" ${getKey() ? 'hidden' : ''}>
          <label for="cf-key">Clave de B3D <span class="req">*</span></label>
          <input class="input" id="cf-key" type="password" autocomplete="current-password" placeholder="La que configuraron en Netlify (CURATOR_KEY)">
        </div>
        <div class="field" data-field="makerworldUrl">
          <label for="cf-url">Enlace del modelo en MakerWorld <span class="req">*</span></label>
          <input class="input" id="cf-url" name="makerworldUrl" type="url" value="${esc(incoming.makerworldUrl || '')}" placeholder="https://makerworld.com/es/models/…">
          <p class="error" id="cerr-makerworldUrl"></p>
        </div>
        <div class="field" data-field="images">
          <label for="cf-img">Dirección de la imagen <span class="req">*</span> <span class="hint">(una por línea; la primera es la principal)</span></label>
          <textarea class="input" id="cf-img" name="images" rows="3" placeholder="https://makerworld.bblmw.com/…">${esc((incoming.images || []).join('\n'))}</textarea>
          <p class="error" id="cerr-images"></p>
        </div>
        <div class="field" data-field="title">
          <label for="cf-title">Nombre para mostrar <span class="req">*</span></label>
          <input class="input" id="cf-title" name="title" maxlength="120" value="${esc(incoming.title || '')}" placeholder="Ej.: Posavasos hexagonal">
          <p class="error" id="cerr-title"></p>
        </div>
        <div class="field">
          <label for="cf-author">Autor original</label>
          <input class="input" id="cf-author" name="author" maxlength="80" value="${esc(incoming.author || '')}" placeholder="Nombre del diseñador en MakerWorld">
        </div>
        <div class="field" data-field="category">
          <label for="cf-cat">Categoría <span class="req">*</span></label>
          <select class="input" id="cf-cat" name="category">
            <option value="">Elegí…</option>
            ${CATEGORIES.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}
          </select>
          <p class="error" id="cerr-category"></p>
        </div>
        <fieldset class="field" data-field="license">
          <legend>Licencia del modelo <span class="req">*</span></legend>
          <div class="lic">
            ${LICENSES.map(([v, l, d]) => `<label><input type="radio" name="license" value="${v}"><span><b>${esc(l)}</b><small>${esc(d)}</small></span></label>`).join('')}
          </div>
          <p class="error" id="cerr-license"></p>
        </fieldset>
        <div class="field" data-field="licenseChecked">
          <label class="check"><input type="checkbox" name="licenseChecked"> Revisé la licencia en la página del modelo</label>
          <p class="error" id="cerr-licenseChecked"></p>
        </div>
        <div class="field">
          <label for="cf-desc">Descripción <span class="hint">(opcional, con tus palabras)</span></label>
          <textarea class="input" id="cf-desc" name="description" maxlength="600" rows="2">${esc(incoming.description || '')}</textarea>
        </div>
        <div class="field">
          <label for="cf-tags">Palabras para el buscador <span class="hint">(separadas por coma)</span></label>
          <input class="input" id="cf-tags" name="tags" maxlength="200" placeholder="posavasos, cocina, regalo">
        </div>
        <div class="field">
          <label class="check"><input type="checkbox" name="featured"> Mostrar en Destacados</label>
        </div>
        <div class="cur-preview"><p class="hint">Vista previa</p><div id="cur-card"></div></div>
        <div class="form-foot">
          <button class="btn btn--primary btn--block" type="submit" ${hasApi ? '' : 'disabled'}>Publicar en el catálogo</button>
          <p class="form-note" id="cur-status" aria-live="polite"></p>
        </div>
      </form>
    </section>

    <section class="cbox">
      <h2>Modelos publicados</h2>
      <div id="cur-list"><p class="hint">${hasApi ? 'Cargando…' : 'Disponible en el sitio publicado.'}</p></div>
      ${getKey() ? '<p><button class="btn btn--ghost" type="button" id="cur-logout">Olvidar la clave en este dispositivo</button></p>' : ''}
    </section>
  </div>`;

  const form = main.querySelector('#cur-form');
  const val = () => {
    const fd = new FormData(form);
    return {
      makerworldUrl: String(fd.get('makerworldUrl') || '').trim(),
      images: String(fd.get('images') || '').split(/\s+/).map((s) => s.trim()).filter(Boolean),
      title: String(fd.get('title') || '').trim(),
      author: String(fd.get('author') || '').trim(),
      category: fd.get('category') || '',
      license: fd.get('license') || '',
      licenseChecked: fd.get('licenseChecked') === 'on',
      featured: fd.get('featured') === 'on',
      description: String(fd.get('description') || '').trim(),
      tags: String(fd.get('tags') || '').trim(),
    };
  };
  const preview = () => {
    const v = val();
    const parsed = parseMakerworldUrl(v.makerworldUrl);
    main.querySelector('#cur-card').innerHTML = `<div class="grid grid--one">${cardHtml({
      id: parsed ? `mw-${parsed.id}` : 'preview', isDemo: false, title: v.title || 'Nombre del modelo', description: v.description,
      category: v.category, author: v.author || null, images: v.images.slice(0, 1), makerworldUrl: v.makerworldUrl,
    })}</div>`;
  };
  form.addEventListener('input', preview);
  form.querySelector('#cf-url').addEventListener('change', (e) => {
    const p = parseMakerworldUrl(e.target.value);
    const t = form.querySelector('#cf-title');
    if (p && !t.value) t.value = p.suggestedTitle;
    preview();
  });
  preview();

  const status = main.querySelector('#cur-status');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const keyInput = form.querySelector('#cf-key');
    if (keyInput && keyInput.value.trim()) setKey(keyInput.value.trim());
    const key = getKey();
    form.querySelectorAll('.field').forEach((f) => f.classList.remove('is-invalid'));
    form.querySelectorAll('.error').forEach((p) => { p.textContent = ''; });
    if (!key) {
      form.querySelector('[data-field="key"]').hidden = false;
      status.textContent = 'Ingresá la clave de B3D.';
      return;
    }
    status.textContent = 'Publicando…';
    try {
      const res = await fetch('/api/curated', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-b3d-key': key }, body: JSON.stringify(val()) });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) { setKey(''); form.querySelector('[data-field="key"]').hidden = false; status.textContent = 'La clave no es correcta.'; return; }
      if (!res.ok) {
        for (const [name, msg] of Object.entries(data.errors || {})) {
          form.querySelector(`[data-field="${name}"]`)?.classList.add('is-invalid');
          const p = form.querySelector(`#cerr-${name}`);
          if (p) p.textContent = msg;
        }
        status.textContent = data.error || 'No se pudo publicar.';
        return;
      }
      status.innerHTML = `Publicado ✔ <a href="#/modelo/${esc(data.model.id)}">Ver la ficha</a> · Ya hay ${data.total} modelos reales.`;
      form.reset();
      history.replaceState(history.state, '', '#/curar');
      preview();
      loadList();
    } catch {
      status.textContent = 'Sin conexión con el servidor.';
    }
  });

  main.querySelector('#cur-logout')?.addEventListener('click', () => { setKey(''); location.reload(); });

  async function loadList() {
    if (!hasApi) return;
    const box = main.querySelector('#cur-list');
    const list = await fetch('/api/curated').then((r) => r.json()).catch(() => []);
    if (!list.length) { box.innerHTML = '<p class="hint">Todavía no hay modelos reales. Mientras tanto el catálogo muestra los de demostración.</p>'; return; }
    box.innerHTML = `<ul class="cur-list">${list.map((m) => `<li><img src="${esc(m.images[0])}" alt="" referrerpolicy="no-referrer" data-fallback><a href="#/modelo/${esc(m.id)}">${esc(m.title)}</a><button type="button" class="btn btn--ghost" data-del="${esc(m.id)}">Quitar</button></li>`).join('')}</ul>`;
  }
  main.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-del]');
    if (!b) return;
    const key = getKey();
    if (!key) { status.textContent = 'Ingresá la clave para quitar modelos.'; return; }
    b.disabled = true;
    await fetch(`/api/curated?id=${encodeURIComponent(b.dataset.del)}`, { method: 'DELETE', headers: { 'x-b3d-key': key } });
    loadList();
  });
  loadList();
  setupQuickLoad(main);
}

// ── Importación en lote ─────────────────────────────────────────────────────
/** Categoría sugerida para la búsqueda de MakerWorld de la que vienen los modelos. */
function guessCategory(keyword) {
  const k = String(keyword || '').trim().toLowerCase();
  if (k) {
    const byMw = CATEGORIES.find((c) => (c.mw || []).some((t) => t.toLowerCase() === k));
    if (byMw) return byMw.id;
    const byWord = CATEGORIES.find((c) => [...(c.mw || []), ...c.keywords].some((t) => k.includes(t.toLowerCase()) || t.toLowerCase().includes(k)));
    if (byWord) return byWord.id;
  }
  return getLastCat();
}

const prettyDbg = (d) => { try { return JSON.stringify(JSON.parse(d), null, 1); } catch { return String(d).slice(0, 2000); } };

// Lista acumulada: cada clic del favorito suma un grupo (una búsqueda) que se guarda en este navegador.
const PEND_KEY = 'b3d:pending';
const PEND_TTL = 48 * 60 * 60 * 1000;
function loadPending() {
  try {
    const p = JSON.parse(localStorage.getItem(PEND_KEY) || 'null');
    if (p && Array.isArray(p.groups) && Date.now() - p.t < PEND_TTL) return p;
  } catch { /* ignorar */ }
  return { t: Date.now(), groups: [] };
}
function savePending(p) {
  p.t = Date.now();
  p.groups = p.groups.filter((g) => g.items.length);
  try { localStorage.setItem(PEND_KEY, JSON.stringify(p)); return true; } catch { return false; }
}
export function pendingCount() {
  return loadPending().groups.reduce((n, g) => n + g.items.length, 0);
}
/** Suma un lote a la lista; no repite modelos que ya estén. Devuelve el índice de su grupo. */
function addBatch(p, items, keyword) {
  const seen = new Set(p.groups.flatMap((g) => g.items.map((m) => m.makerworldUrl)));
  const fresh = items.filter((m) => m.makerworldUrl && !seen.has(m.makerworldUrl) && seen.add(m.makerworldUrl));
  const k = String(keyword || '').trim();
  let gi = p.groups.findIndex((g) => g.k === k);
  if (gi < 0) { p.groups.push({ k, cat: guessCategory(k), items: [] }); gi = p.groups.length - 1; }
  p.groups[gi].items.push(...fresh);
  return { gi, added: fresh.length, repeated: items.length - fresh.length };
}

function renderBulk(main, items, keyword = '', dbg = '') {
  const pend = loadPending();
  let current = -1;
  let info = null;
  if (items && items.length) {
    info = addBatch(pend, items, keyword);
    current = info.gi;
    savePending(pend);
    // La dirección deja de llevar el lote, para que recargar la página no lo vuelva a sumar.
    try { history.replaceState(history.state, '', '#/curar?lista=1'); } catch { /* vista previa */ }
  }
  const groups = pend.groups;
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const catOptions = (sel) => `<option value="">Elegí…</option>${CATEGORIES.map((c) => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}`;

  main.innerHTML = `
  <div class="wrap curate curate--bulk">
    <div class="results-head"><h1>Lista para publicar: ${total} modelo${total === 1 ? '' : 's'}</h1>
      <p>${groups.length} búsqueda${groups.length === 1 ? '' : 's'} juntada${groups.length === 1 ? '' : 's'}. Podés seguir sumando: volvé a MakerWorld, abrí otra búsqueda y tocá el favorito. Cuando termines, publicá todo junto.</p></div>
    ${info ? `<div class="notice notice--ok"><span class="notice__tag">SUMADOS</span><span>Se agregaron <b>${info.added}</b> modelos${keyword ? ` de “${esc(keyword)}”` : ''}${info.repeated ? ` (${info.repeated} ya estaban en la lista)` : ''}.</span></div>` : ''}
    ${total ? '' : '<div class="empty"><h2>La lista está vacía</h2><p>Abrí una búsqueda de “Carga rápida” y tocá el favorito ＋ Agregar a B3D.</p><a class="btn btn--primary" href="#/curar">Ir a Carga rápida</a></div>'}
    <form id="bulk-form" novalidate ${total ? '' : 'hidden'}>
      <div class="cbox">
        <div class="field" data-field="key" ${getKey() ? 'hidden' : ''}>
          <label for="bf-key">Clave de B3D <span class="req">*</span></label>
          <input class="input" id="bf-key" type="password" autocomplete="current-password">
        </div>
        <div class="field" data-field="ack">
          <label class="check"><input type="checkbox" name="ack"> Entiendo que B3D confirma la licencia de cada modelo antes de fabricarlo para vender</label>
        </div>
        <div class="bulk-actions"><button type="button" class="btn btn--ghost" id="bulk-all">Marcar todos</button><button type="button" class="btn btn--ghost" id="bulk-none">Desmarcar todos</button><a class="btn btn--ghost" href="#/curar">＋ Sumar otra búsqueda</a><button type="button" class="btn btn--ghost" id="bulk-clear">Vaciar lista</button></div>
      </div>
      ${dbg ? `<details class="dbg" ${items.length <= 40 ? '' : ''}><summary>Datos técnicos del botón (para soporte)</summary><pre>${esc(prettyDbg(dbg))}</pre></details>` : ''}
      ${groups.map((g, gi) => `<section class="bulk-group ${gi === current ? 'is-new' : ''}" data-group="${gi}">
        <div class="bulk-group__head">
          <h2>${g.k ? `“${esc(g.k)}”` : 'Sin búsqueda'} <span class="hint">${g.items.length} modelos${gi === current ? ' · recién sumados' : ''}</span></h2>
          <div class="field" data-field="category">
            <label for="${gi === current ? 'bf-cat' : `bf-cat-${gi}`}">Categoría <span class="req">*</span></label>
            <select class="input bf-cat" id="${gi === current ? 'bf-cat' : `bf-cat-${gi}`}" data-group="${gi}">${catOptions(g.cat)}</select>
          </div>
          <button type="button" class="btn btn--ghost bulk-group__del" data-del-group="${gi}">Quitar esta búsqueda</button>
        </div>
        <div class="bulk-grid">
          ${g.items.map((m, i) => `<label class="bulk-item">
            <input type="checkbox" name="pick" value="${gi}:${i}" checked>
            <span class="bulk-item__img"><img src="${esc((m.images || [])[0] || '')}" alt="" loading="lazy" referrerpolicy="no-referrer" data-fallback></span>
            <span class="bulk-item__t">${esc(m.title)}</span>
            <span class="bulk-item__a">${esc(m.author || 'Autor sin detectar')}</span>
          </label>`).join('')}
        </div>
      </section>`).join('')}
      <div class="cta-bar"><div class="cta-bar__inner">
        <button class="btn btn--primary" type="submit" id="bulk-submit">Publicar seleccionados</button>
        <p class="form-note" id="bulk-status" aria-live="polite"></p>
      </div></div>
    </form>
  </div>`;
  document.body.classList.toggle('has-cta', total > 0);
  if (current >= 0) main.querySelector(`[data-group="${current}"]`)?.scrollIntoView({ block: 'start' });
  const form = main.querySelector('#bulk-form');
  const status = main.querySelector('#bulk-status');
  const btn = main.querySelector('#bulk-submit');
  const picked = () => [...form.querySelectorAll('input[name=pick]:checked')].map((c) => c.value.split(':').map(Number));
  const refresh = () => { btn.textContent = `Publicar ${picked().length} seleccionados`; };
  form.addEventListener('change', (e) => {
    if (e.target.matches('.bf-cat')) { const p = loadPending(); const g = p.groups[Number(e.target.dataset.group)]; if (g) { g.cat = e.target.value; savePending(p); } }
    refresh();
  });
  main.querySelector('#bulk-all').addEventListener('click', () => { form.querySelectorAll('input[name=pick]').forEach((c) => { c.checked = true; }); refresh(); });
  main.querySelector('#bulk-none').addEventListener('click', () => { form.querySelectorAll('input[name=pick]').forEach((c) => { c.checked = false; }); refresh(); });
  main.querySelector('#bulk-clear').addEventListener('click', () => {
    if (!confirm('¿Vaciar la lista? Los modelos ya publicados no se tocan.')) return;
    savePending({ groups: [] }); renderBulk(main, [], '', '');
  });
  form.addEventListener('click', (e) => {
    const del = e.target.closest('[data-del-group]');
    if (!del) return;
    const p = loadPending(); p.groups.splice(Number(del.dataset.delGroup), 1); savePending(p); renderBulk(main, [], '', '');
  });
  refresh();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const keyInput = form.querySelector('#bf-key');
    if (keyInput && keyInput.value.trim()) setKey(keyInput.value.trim());
    const key = getKey();
    const ack = form.querySelector('input[name=ack]').checked;
    form.querySelectorAll('.field, .bulk-group').forEach((f) => f.classList.remove('is-invalid'));
    if (!key) { form.querySelector('[data-field="key"]').hidden = false; form.querySelector('[data-field="key"]').classList.add('is-invalid'); status.textContent = 'Ingresá la clave de B3D.'; return; }
    const sel = picked();
    if (!sel.length) { status.textContent = 'No hay modelos seleccionados.'; return; }
    // Agrupar lo elegido por búsqueda, cada una con su categoría.
    const byGroup = new Map();
    for (const [gi, i] of sel) { if (!byGroup.has(gi)) byGroup.set(gi, []); byGroup.get(gi).push(groups[gi].items[i]); }
    for (const gi of byGroup.keys()) {
      const cat = form.querySelector(`.bf-cat[data-group="${gi}"]`).value;
      if (!cat) {
        const sec = form.querySelector(`.bulk-group[data-group="${gi}"]`);
        sec.classList.add('is-invalid'); sec.querySelector('[data-field="category"]').classList.add('is-invalid'); sec.scrollIntoView({ block: 'center' });
        status.textContent = `Elegí la categoría de ${groups[gi].k ? `“${groups[gi].k}”` : 'la búsqueda marcada'}.`;
        return;
      }
    }
    if (!ack) { form.querySelector('[data-field="ack"]').classList.add('is-invalid'); status.textContent = 'Confirmá el aviso de licencias.'; return; }
    btn.disabled = true;
    const sum = { added: 0, updated: 0, failed: 0 };
    const done = [];
    try {
      for (const [gi, list] of byGroup) {
        const category = form.querySelector(`.bf-cat[data-group="${gi}"]`).value;
        for (let i = 0; i < list.length; i += 100) {
          status.textContent = `Publicando ${groups[gi].k ? `“${groups[gi].k}”` : ''}…`;
          const res = await fetch('/api/curated', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-b3d-key': key }, body: JSON.stringify({ items: list.slice(i, i + 100), category, ack: true }) });
          const data = await res.json().catch(() => ({}));
          if (res.status === 401) { setKey(''); form.querySelector('[data-field="key"]').hidden = false; status.textContent = 'La clave no es correcta.'; return; }
          if (!res.ok) { status.textContent = data.error || 'No se pudo publicar.'; return; }
          sum.added += data.added || 0; sum.updated += (data.updated || 0); sum.failed += (data.failed || []).length;
        }
        done.push(groups[gi].k);
      }
      // Lo publicado sale de la lista (incluidos los que se destildaron en esas búsquedas).
      const p = loadPending(); p.groups = p.groups.filter((g) => !done.includes(g.k)); savePending(p);
      const left = p.groups.reduce((n, g) => n + g.items.length, 0);
      status.innerHTML = `Listo ✔ ${sum.added} nuevos${sum.updated ? `, ${sum.updated} actualizados` : ''}${sum.failed ? `, ${sum.failed} omitidos` : ''}. <a href="#/buscar">Ver en el catálogo</a>${left ? ` · Quedan ${left} en la lista.` : ''}`;
      form.querySelectorAll('input[name=pick]').forEach((c) => { c.disabled = true; });
    } catch {
      status.textContent = 'Sin conexión con el servidor.';
    } finally {
      btn.disabled = false;
    }
  });
}
