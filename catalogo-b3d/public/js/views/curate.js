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
import { CATEGORIES, categoryForText } from '../data/categories.js?v=__V__';
import { parseMakerworldUrl, makerworldSearchUrl } from '../data/search.js?v=__V__';
import { cardHtml } from './components.js?v=__V__';
import { PERFIL, precioUnidad, resumenFicha, pesos, horasTxt } from '../lib/precio.js?v=__V__';
import { leer3mf } from '../lib/tresmf.js?v=__V__';

/** Editor de placas de la sección "Producción y precio". */
function setupProduccion(main) {
  let prod = { placas: [] };
  const box = main.querySelector('#pf-plates');
  const msg = main.querySelector('#pf-msg');
  const n = (v) => Number(String(v).replace(',', '.')) || 0;
  const estimate = () => {
    const p = precioUnidad(prod);
    const r = resumenFicha(prod);
    main.querySelector('#pf-est').innerHTML = p == null
      ? 'Sin placas cargadas: el producto se muestra como «A cotizar».'
      : `Precio estimado: <b>${pesos(p)}</b> por unidad, IVA incluido · ${Math.round(r.gramos)} g y ${horasTxt(r.horas)} por unidad.`;
  };
  const draw = () => {
    box.innerHTML = prod.placas.map((p, pi) => `<div class="prod-plate" data-pi="${pi}">
      <div class="prod-plate__row">
        <label>Placa<input class="input" data-k="nombre" value="${esc(p.nombre)}"></label>
        <label>Horas<input class="input" data-k="horas" type="number" inputmode="decimal" step="0.01" min="0" value="${esc(p.horas)}"></label>
        <label>Rinde (u.)<input class="input" data-k="rinde" type="number" inputmode="numeric" min="1" value="${esc(p.rinde)}"></label>
        <button type="button" class="prod-x" data-rm-plate="${pi}" aria-label="Quitar placa">✕</button>
      </div>
      ${p.objetos > 1 ? `<p class="hint">Esta placa tiene ${p.objetos} objetos: si son unidades completas, poné ${p.objetos} en «Rinde».</p>` : ''}
      ${p.materiales.map((m, mi) => `<div class="prod-mat" data-mi="${mi}">
        <input type="color" data-m="hex" value="${esc(m.hex || '#cccccc')}" aria-label="Color">
        <label>Color<input class="input" data-m="color" value="${esc(m.color)}"></label>
        <label>Gramos<input class="input" data-m="gramos" type="number" inputmode="decimal" step="0.1" min="0" value="${esc(m.gramos)}"></label>
        <button type="button" class="prod-x" data-rm-mat="${mi}" aria-label="Quitar color">✕</button>
      </div>`).join('')}
      <p><button type="button" class="btn btn--ghost" data-add-mat="${pi}">+ Color</button></p>
    </div>`).join('');
    estimate();
  };
  box.addEventListener('input', (e) => {
    const plate = prod.placas[e.target.closest('[data-pi]')?.dataset.pi];
    if (!plate) return;
    const mat = plate.materiales[e.target.closest('[data-mi]')?.dataset.mi];
    if (e.target.dataset.k) plate[e.target.dataset.k] = e.target.dataset.k === 'nombre' ? e.target.value : n(e.target.value);
    if (mat && e.target.dataset.m) mat[e.target.dataset.m] = e.target.dataset.m === 'gramos' ? n(e.target.value) : e.target.value;
    estimate();
  });
  box.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    const pi = t.closest('[data-pi]')?.dataset.pi;
    if (t.dataset.rmPlate != null) prod.placas.splice(+t.dataset.rmPlate, 1);
    else if (t.dataset.rmMat != null) prod.placas[pi].materiales.splice(+t.dataset.rmMat, 1);
    else if (t.dataset.addMat != null) prod.placas[pi].materiales.push({ color: 'Color', hex: '#cccccc', gramos: 0 });
    else return;
    draw();
  });
  main.querySelector('#pf-add').addEventListener('click', () => {
    prod.placas.push({ nombre: `Placa ${prod.placas.length + 1}`, horas: 0, rinde: 1, materiales: [{ color: 'Color', hex: '#cccccc', gramos: 0 }] });
    draw();
  });
  main.querySelector('#pf-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    msg.textContent = 'Leyendo el 3MF…';
    try {
      const r = await leer3mf(file);
      prod.placas = r.placas;
      draw();
      msg.textContent = r.avisos.length ? `Atención: ${r.avisos.join(' ')}` : `Listo: ${r.placas.length} placa${r.placas.length > 1 ? 's' : ''} cargada${r.placas.length > 1 ? 's' : ''}. Revisá «Rinde» si una placa saca varias unidades.`;
    } catch (err) {
      msg.textContent = err.message || 'No se pudo leer el archivo.';
    }
    e.target.value = '';
  });
  draw();
  return {
    get: () => prod,
    set: (p) => { prod = p ? JSON.parse(JSON.stringify({ placas: [], ...p })) : { placas: [] }; msg.textContent = ''; draw(); },
  };
}

const KEY_STORAGE = 'b3d:curator-key';
// Última categoría elegida en "Carga rápida": la importación en lote la usa como sugerencia.
const CAT_STORAGE = 'b3d:last-cat';
const getLastCat = () => { try { return localStorage.getItem(CAT_STORAGE) || ''; } catch { return ''; } };
const setLastCat = (v) => { try { localStorage.setItem(CAT_STORAGE, v); } catch { /* sin almacenamiento */ } };

function quickLoadHtml() {
  return `<section class="cbox quick" id="quick">
      <h2>Carga rápida por categoría</h2>
      <p>Tocá una búsqueda para abrirla en MakerWorld y activá ahí el <b>modo grabación</b> con el favorito <b>＋ Agregar a B3D</b>. Después seguí buscando en el buscador de MakerWorld: todo se suma solo y, al final, publicás todo junto.</p>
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
export function collectFromMakerworld(origin, sugg) {
  if (!/(^|\.)makerworld\.com$/.test(location.hostname)) { alert('Usá este botón en una página de MakerWorld.'); return; }
  var meta = function (n) { var el = document.querySelector('meta[property="' + n + '"]') || document.querySelector('meta[name="' + n + '"]'); return el ? el.content || '' : ''; };
  var imgSrc = function (img) {
    var best = '', bw = 0;
    var re = /(\S+)\s+(\d+(?:\.\d+)?)[wx]/g, mm, ss = img.getAttribute('srcset') || '';
    while ((mm = re.exec(ss))) { var w = parseFloat(mm[2]) || 0; if (w > bw) { bw = w; best = mm[1].replace(/^,+/, ''); } }
    try { if (best) best = new URL(best, location.href).href; } catch (e) { best = ''; }
    return best || img.currentSrc || img.src || img.getAttribute('data-src') || '';
  };
  var big = function (src) { return String(src || '').replace(/resize,[^/&#]*/, 'resize,w_1600'); };
  var isMw = function (src) { return /^https:\/\/[^/]*(bblmw\.com|makerworld\.com)\//.test(src); };
  var modelId = function (href) { var m = /\/models\/(\d+)/.exec(href || ''); return m ? m[1] : null; };
  var here = modelId(location.pathname);
  var send = function (key, data) { window.open(origin + '/#/curar?' + key + '=' + encodeURIComponent(JSON.stringify(data)), '_blank'); };
  if (here) {
    var nd = null;
    try { nd = JSON.parse((document.getElementById('__NEXT_DATA__') || {}).textContent || 'null'); } catch (e) { nd = null; }
    var seen = [];
    var findDesign = function (o, depth) {
      if (!o || typeof o !== 'object' || depth > 12 || seen.indexOf(o) >= 0) return null;
      seen.push(o);
      if (!Array.isArray(o) && String(o.id) === here && (o.title || o.name)) return o;
      for (var k in o) { var r = findDesign(o[k], depth + 1); if (r) return r; }
      return null;
    };
    var design = nd ? findDesign(nd, 0) : null;
    var pics = [], fil = [], desc = '', time = 0, weight = 0, plates = 0;
    var MAT = /^(PLA|PETG|TPU|ABS|ASA|PA|PC|PVA|HIPS|PET|PP|NYLON|RESIN)(\b|[-_ ])/i;
    var walk = function (o, key, depth) {
      if (!o || typeof o !== 'object' || depth > 10) return;
      if (Array.isArray(o)) {
        if (/pictures?$|images?$|photos?$/i.test(key || '')) o.forEach(function (p) { var u = typeof p === 'string' ? p : p && (p.url || p.src || p.imageUrl || p.pictureUrl); if (u && isMw(u)) pics.push(u); });
        if (/^plates$/i.test(key || '') && !plates) plates = o.length;
        o.forEach(function (v) { walk(v, key, depth + 1); });
        return;
      }
      var mat = o.type || o.filamentType || o.material || o.materialType;
      var col = o.color || o.colorHex || o.filamentColor;
      if (typeof mat === 'string' && MAT.test(mat)) fil.push({ m: mat, c: typeof col === 'string' ? col : '' });
      for (var k in o) {
        var v = o[k];
        if (typeof v === 'string' && /^(summary|description|details|content)$/i.test(k) && v.length > desc.length) desc = v;
        else if (typeof v === 'number' && v > 0) {
          if (!time && /^(prediction|printTime|estimatedTime|printDuration)$/i.test(k)) time = v;
          else if (!weight && /^(weight|totalWeight|filamentWeight)$/i.test(k)) weight = v;
          else if (!plates && /^(plateCnt|plateCount|plateNum)$/i.test(k)) plates = v;
        } else if (v && typeof v === 'object') walk(v, k, depth + 1);
      }
    };
    if (design) walk(design, '', 0);
    var toText = function (html) {
      var box = document.createElement('div');
      box.innerHTML = String(html || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|h\d)>/gi, '\n').replace(/<li[^>]*>/gi, '• ');
      return (box.textContent || '').replace(/[ \t]+/g, ' ').replace(/\n\s*\n\s*\n+/g, '\n\n').trim();
    };
    var text = toText(desc) || meta('og:description');
    var dimRe = /(\d+(?:[.,]\d+)?)\s*(?:mm|cm)?\s*[x×*]\s*(\d+(?:[.,]\d+)?)\s*(?:mm|cm)?(?:\s*[x×*]\s*(\d+(?:[.,]\d+)?))?\s*(mm|cm)\b/i;
    var dm = dimRe.exec(text) || dimRe.exec((document.querySelector('main') || document.body).innerText || '');
    var mats = [], cols = [];
    fil.forEach(function (f) { var m = MAT.exec(f.m)[1].toUpperCase(); if (m === 'NYLON') m = 'PA'; if (mats.indexOf(m) < 0) mats.push(m); if (/^#?[0-9a-f]{6}([0-9a-f]{2})?$/i.test(f.c)) { var c = '#' + f.c.replace('#', '').slice(0, 6).toUpperCase(); if (cols.indexOf(c) < 0) cols.push(c); } });
    if (!mats.length) { var tm = text.match(/\b(PLA|PETG|TPU|ABS|ASA|resin)\b/gi) || []; tm.forEach(function (t) { t = t.toUpperCase(); if (mats.indexOf(t) < 0) mats.push(t); }); }
    if (time > 100000) time = Math.round(time / 1000);
    var specs = {};
    if (dm) specs.dims = dm[1] + ' × ' + dm[2] + (dm[3] ? ' × ' + dm[3] : '') + ' ' + dm[4].toLowerCase();
    if (mats.length) specs.materials = mats.slice(0, 6);
    if (cols.length) specs.colors = cols.slice(0, 10);
    if (time) specs.printTime = (time >= 3600 ? Math.floor(time / 3600) + ' h ' : '') + Math.round((time % 3600) / 60) + ' min';
    if (weight) specs.weight = Math.round(weight) + ' g';
    if (plates) specs.plates = plates;
    var dom = [].slice.call(document.images).filter(function (i) { return isMw(imgSrc(i)) && i.naturalWidth >= 300 && !/avatar|\/icon|logo/i.test(imgSrc(i)); }).map(imgSrc);
    var imgs = pics.concat([meta('og:image')]).concat(dom).filter(Boolean).map(big);
    var uniq = [], keys = {};
    imgs.forEach(function (u) { var k = u.split('?')[0]; if (!keys[k]) { keys[k] = 1; uniq.push(u); } });
    var author = '';
    var al = document.querySelector('main a[href*="/@"]') || document.querySelector('a[href*="/@"]');
    if (al) author = (al.textContent || '').trim() || (al.getAttribute('href').split('/@')[1] || '').split(/[/?#]/)[0];
    send('d', { u: location.href.split(/[?#]/)[0], t: (meta('og:title') || document.title).replace(/\s*[|\-–]\s*MakerWorld.*$/i, ''), i: uniq.slice(0, 12), x: text.slice(0, 4000), a: author, s: specs });
    return;
  }
  // ── Modo grabación: mientras la persona navega MakerWorld (busca, baja, cambia de página),
  // cada modelo que aparece en pantalla se anota solo. No baja la página ni hace clics por su cuenta.
  if (window.__b3dRec) { window.__b3dRec.show(); return; }
  var idsIn = function (el) { var s = {}; [].forEach.call(el.querySelectorAll('a[href*="/models/"]'), function (a) { var id = modelId(a.getAttribute('href')); if (id) s[id] = 1; }); return Object.keys(s).length; };
  var RKEY = 'b3d-rec';
  var found = {};
  try {
    var saved = JSON.parse(localStorage.getItem(RKEY) || 'null');
    if (saved && Date.now() - saved.t < 12 * 60 * 60 * 1000 && saved.f) found = saved.f;
  } catch (e) { }
  var save = function () { try { localStorage.setItem(RKEY, JSON.stringify({ t: Date.now(), f: found })); } catch (e) { } };
  var label = function () {
    var q = new URLSearchParams(location.search);
    var k = q.get('keyword') || q.get('q') || '';
    if (k) return k.trim().slice(0, 80);
    var parts = location.pathname.split('/').filter(Boolean).filter(function (x) { return !/^[a-z]{2}(-[a-z]{2})?$/i.test(x); });
    return parts.length ? decodeURIComponent(parts.join(' / ')).replace(/[-_]+/g, ' ').slice(0, 80) : 'MakerWorld';
  };
  var collect = function () {
    var k = label(), here = 0;
    [].forEach.call(document.querySelectorAll('a[href*="/models/"]'), function (a) {
      var id = modelId(a.getAttribute('href'));
      if (!id) return;
      var card = a;
      while (card.parentElement && card.parentElement !== document.body && idsIn(card.parentElement) === 1) card = card.parentElement;
      var img = [].slice.call(card.querySelectorAll('img')).filter(function (i) { return isMw(imgSrc(i)); })[0];
      if (!img) return;
      var item = found[id] || { u: a.href.split(/[?#]/)[0], i: [imgSrc(img)], t: '', a: '', k: k };
      var title = a.getAttribute('title') || img.getAttribute('alt') || ((a.textContent || '').trim().split('\n')[0]);
      title = (title || '').replace(/\s+/g, ' ').trim();
      if (title && title.length < 140 && title.length > item.t.length) item.t = title;
      var au = card.querySelector('a[href*="/@"]');
      if (au && !item.a) item.a = ((au.textContent || '').trim() || (au.getAttribute('href').split('/@')[1] || '').split(/[/?#]/)[0]).slice(0, 80);
      if (item.t) here += 1;
      found[id] = item;
    });
    return here;
  };
  var ready = function () { return Object.keys(found).map(function (id) { return found[id]; }).filter(function (x) { return x.t; }); };
  var paused = false, here = 0;
  var box = document.createElement('div');
  box.id = 'b3d-rec';
  box.style.cssText = 'position:fixed;z-index:2147483647;right:18px;bottom:18px;width:340px;max-height:calc(100vh - 36px);overflow:auto;background:#630F0F;color:#fff;font:500 14px/1.35 system-ui,sans-serif;padding:14px 16px 16px;border-radius:16px;box-shadow:0 6px 0 #E61A1D,0 14px 34px rgba(0,0,0,.4)';
  var bs = 'font:700 13px system-ui,sans-serif;border:0;border-radius:10px;padding:9px 12px;cursor:pointer;';
  box.innerHTML = '<div style="display:flex;align-items:center;gap:8px;font-weight:800;font-size:15px"><span data-dot style="width:10px;height:10px;border-radius:50%;background:#ff4d4f;box-shadow:0 0 0 4px rgba(255,77,79,.3)"></span><span data-state>Grabando para Casa B3D</span></div>'
    + '<div data-total style="font-size:26px;font-weight:800;margin:8px 0 2px">0 modelos</div>'
    + '<div style="height:8px;border-radius:99px;background:rgba(255,255,255,.18);margin:4px 0 6px;overflow:hidden"><div data-bar style="height:100%;width:0;background:#fff;border-radius:99px;transition:width .4s"></div></div>'
    + '<div data-goal style="font-size:12.5px;font-weight:700;margin-bottom:4px"></div>'
    + '<div data-here style="opacity:.85;font-size:13px"></div>'
    + '<div style="opacity:.75;font-size:12.5px;margin:8px 0 10px">Tocá una búsqueda sugerida (o escribí otra en MakerWorld) y bajá hasta el final de los resultados: todo lo que aparezca se suma solo, sin repetidos.</div>'
    + '<div data-sugg style="max-height:34vh;overflow:auto;margin:0 -4px 12px;padding:0 4px">' + (sugg || []).map(function (g) {
      return '<div style="margin:0 0 8px"><div style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;opacity:.7;margin-bottom:4px">' + g.n + '</div><div style="display:flex;flex-wrap:wrap;gap:5px">'
        + g.t.map(function (t) { return '<button data-go="' + t.replace(/"/g, '') + '" style="font:600 12.5px system-ui,sans-serif;border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.1);color:#fff;border-radius:99px;padding:5px 10px;cursor:pointer">' + t + '</button>'; }).join('') + '</div></div>';
    }).join('') + '</div>'
    + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button data-send style="' + bs + 'background:#fff;color:#630F0F">Publicar todo</button><button data-pause style="' + bs + 'background:rgba(255,255,255,.15);color:#fff">Pausar</button><button data-cancel style="' + bs + 'background:transparent;color:#fff;opacity:.8">Descartar</button></div>';
  document.body.appendChild(box);
  var q = function (s) { return box.querySelector(s); };
  var draw = function () {
    var list = ready(), keys = {};
    list.forEach(function (x) { keys[x.k] = 1; });
    var n = Object.keys(keys).length;
    q('[data-total]').textContent = list.length + ' modelo' + (list.length === 1 ? '' : 's');
    q('[data-here]').textContent = n + ' búsqueda' + (n === 1 ? '' : 's') + ' · en esta página: ' + here + ' (“' + label() + '”)';
    q('[data-state]').textContent = paused ? 'En pausa' : 'Grabando para Casa B3D';
    q('[data-dot]').style.background = paused ? '#bbb' : '#ff4d4f';
    q('[data-pause]').textContent = paused ? 'Seguir' : 'Pausar';
    var GOAL = 300, pct = Math.min(100, Math.round(list.length * 100 / GOAL));
    q('[data-bar]').style.width = pct + '%';
    q('[data-goal]').textContent = list.length >= GOAL ? '¡Llegaste a ' + GOAL + '! Tocá “Publicar todo”.' : 'Meta: ' + GOAL + ' · faltan ' + (GOAL - list.length);
    q('[data-send]').style.boxShadow = list.length >= GOAL ? '0 0 0 4px rgba(255,255,255,.45)' : 'none';
    var done = {};
    Object.keys(keys).forEach(function (k) { done[k.toLowerCase()] = 1; });
    [].forEach.call(box.querySelectorAll('[data-go]'), function (b) {
      var on = done[b.getAttribute('data-go').toLowerCase()], cur = b.getAttribute('data-go').toLowerCase() === label().toLowerCase();
      b.style.textDecoration = on && !cur ? 'line-through' : 'none';
      b.style.opacity = on && !cur ? '.5' : '1';
      b.style.background = cur ? '#fff' : 'rgba(255,255,255,.1)';
      b.style.color = cur ? '#630F0F' : '#fff';
    });
  };
  // Buscar una sugerida: como si la persona la escribiera en el buscador de MakerWorld.
  var go = function (term) {
    save();
    var lang = location.pathname.split('/')[1] || '';
    if (!/^[a-z]{2}(-[a-z]{2})?$/i.test(lang)) lang = 'en';
    var url = '/' + lang + '/search/models?keyword=' + encodeURIComponent(term);
    window.scrollTo(0, 0);
    try { if (window.next && window.next.router && typeof window.next.router.push === 'function') { window.next.router.push(url); return; } } catch (e) { }
    location.href = url;
  };
  box.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-go]'); if (b) go(b.getAttribute('data-go')); });
  var tick = function () {
    if (paused || /\/models\/\d+/.test(location.pathname)) { draw(); return; }
    here = collect(); save(); draw();
  };
  var timer = setInterval(tick, 1200);
  var stop = function () { clearInterval(timer); box.remove(); window.__b3dRec = null; };
  q('[data-pause]').onclick = function () { paused = !paused; draw(); };
  q('[data-cancel]').onclick = function () {
    if (!confirm('¿Descartar los ' + ready().length + ' modelos grabados? No se publica nada.')) return;
    try { localStorage.removeItem(RKEY); } catch (e) { }
    stop();
  };
  q('[data-send]').onclick = function () {
    tick();
    var list = ready();
    if (!list.length) { alert('Todavía no apareció ningún modelo. Hacé una búsqueda en MakerWorld.'); return; }
    var groups = {}, order = [];
    list.forEach(function (x) { if (!groups[x.k]) { groups[x.k] = []; order.push(x.k); } groups[x.k].push({ u: x.u, i: x.i, t: x.t, a: x.a }); });
    var url = origin + '/#/curar?g=' + encodeURIComponent(JSON.stringify(order.map(function (k) { return { k: k, b: groups[k] }; })));
    var w = window.open(url, 'b3d-catalogo');
    if (!w) { alert('El navegador bloqueó la ventana nueva. Permití las ventanas emergentes de makerworld.com y tocá “Publicar todo” otra vez.'); return; }
    try { localStorage.removeItem(RKEY); } catch (e) { }
    stop();
  };
  window.__b3dRec = { show: function () { box.style.display = ''; draw(); } };
  tick();
}

export function bookmarkletCode(origin) {
  const sugg = CATEGORIES.map((c) => ({ n: c.short, t: [...(c.mw || []), ...(c.more || [])] }));
  return `javascript:${encodeURIComponent(`(${collectFromMakerworld.toString()})(${JSON.stringify(origin)},${JSON.stringify(sugg)})`)}`;
}

function readIncoming(params) {
  try {
    const d = JSON.parse(params.get('d') || 'null');
    if (!d) return null;
    return { makerworldUrl: d.u || '', title: d.t || '', images: Array.isArray(d.i) ? d.i : [], description: d.x || '', author: d.a || '', specs: d.s && typeof d.s === 'object' ? d.s : {} };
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

/** Lo que manda el modo grabación: varias búsquedas, cada una con sus modelos. */
function readGroups(params) {
  try {
    const g = JSON.parse(params.get('g') || 'null');
    if (!Array.isArray(g)) return null;
    return g.map((x) => ({ k: String(x.k || ''), items: (Array.isArray(x.b) ? x.b : []).map((d) => ({ makerworldUrl: d.u || '', title: d.t || '', images: Array.isArray(d.i) ? d.i : [], author: d.a || '' })) }));
  } catch {
    return null;
  }
}

export async function renderCurate(main, params) {
  const recorded = readGroups(params);
  if (recorded) {
    const pend = loadPending();
    const sum = { added: 0, repeated: 0, searches: 0 };
    for (const g of recorded) { const r = addBatch(pend, g.items, g.k); sum.added += r.added; sum.repeated += r.repeated; if (g.items.length) sum.searches += 1; }
    savePending(pend);
    try { history.replaceState(history.state, '', '#/curar?lista=1'); } catch { /* vista previa */ }
    return renderBulk(main, [], '', '', sum);
  }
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
      <p>Arrastrá este botón a la barra de favoritos. <b>Si ya tenías uno, borralo y arrastrá este de nuevo</b> (versión nueva: modo grabación con búsquedas sugeridas). Después, en MakerWorld:</p>
      <ul class="howto"><li><b>Modo grabación (lo más rápido):</b> en cualquier búsqueda de MakerWorld tocá el favorito <b>una sola vez</b>. Aparece un cartel “Grabando”. Desde ahí tocá las búsquedas sugeridas del cartel (o escribí las tuyas en MakerWorld) y bajá hasta el final de cada resultado. Todo lo que aparece en pantalla se suma solo, separado por búsqueda y sin repetidos. Al terminar tocá <b>Publicar todo</b> en el cartel: se abre tu lista con la categoría de cada búsqueda ya sugerida, y publicás con un clic. Si la página de MakerWorld se recarga, tocá el favorito otra vez: lo grabado no se pierde.</li><li><b>En un modelo</b>: tocá el favorito y se carga ese modelo <b>completo</b>, con todas sus fotos en alta calidad, la descripción del autor y los detalles (medidas, materiales, colores, tiempo, peso, placas). Si ya estaba publicado, se actualiza sin perder la categoría ni la licencia.</li></ul><p class="hint">Las búsquedas y categorías de MakerWorld solo muestran la foto de portada. Para sumar las demás fotos y los detalles, abrí el modelo y tocá el favorito ahí. También podés completar los detalles a mano con “Editar” en la lista de publicados.</p>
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
          <label for="cf-desc">Descripción <span class="hint">(opcional; el favorito trae la del autor)</span></label>
          <textarea class="input" id="cf-desc" name="description" maxlength="4000" rows="4">${esc(incoming.description || '')}</textarea>
        </div>
        <fieldset class="field specs-form">
          <legend>Detalles del diseño <span class="hint">(opcional; completá o corregí lo que haga falta)</span></legend>
          <div class="specs-form__grid">
            <label>Medidas<input class="input" name="s_dims" maxlength="60" value="${esc((incoming.specs || {}).dims || '')}" placeholder="120 × 80 × 45 mm"></label>
            <label>Materiales<input class="input" name="s_materials" maxlength="80" value="${esc(((incoming.specs || {}).materials || []).join(', '))}" placeholder="PLA, PETG"></label>
            <label>Colores <span class="hint">(códigos #RRGGBB)</span><input class="input" name="s_colors" maxlength="120" value="${esc(((incoming.specs || {}).colors || []).join(', '))}" placeholder="#E61A1D, #FFFFFF"></label>
            <label>Tiempo de impresión<input class="input" name="s_printTime" maxlength="24" value="${esc((incoming.specs || {}).printTime || '')}" placeholder="3 h 20 min"></label>
            <label>Peso aproximado<input class="input" name="s_weight" maxlength="24" value="${esc((incoming.specs || {}).weight || '')}" placeholder="45 g"></label>
            <label>Placas<input class="input" name="s_plates" type="number" min="1" max="199" value="${esc((incoming.specs || {}).plates || '')}" placeholder="1"></label>
          </div>
          <div class="specs-form__sw" id="cf-swatches" aria-hidden="true"></div>
        </fieldset>
        <fieldset class="field prod-form" id="prod-form">
          <legend>Producción y precio por unidad <span class="hint">(${PERFIL.material}, ${PERFIL.perimetros} perímetros, ${PERFIL.relleno} % de relleno)</span></legend>
          <label class="prod-form__drop" for="pf-file">Elegí el 3MF laminado: se completan solas las placas, las horas y los gramos de cada color
            <input type="file" id="pf-file" accept=".3mf"></label>
          <p class="prod-warn" id="pf-msg" aria-live="polite"></p>
          <div id="pf-plates"></div>
          <p><button type="button" class="btn btn--ghost" id="pf-add">+ Agregar placa a mano</button></p>
          <label>Enlace al 3MF para descargar <span class="hint">(Drive u otro; opcional)</span><input class="input" name="p_tmf" type="url" placeholder="https://drive.google.com/…"></label>
          <label>STL para descargar <span class="hint">(uno por línea: nombre | enlace)</span><textarea class="input" name="p_stl" rows="2" placeholder="Base | https://drive.google.com/…"></textarea></label>
          <div class="prod-est" id="pf-est"></div>
        </fieldset>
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
  const prodEditor = setupProduccion(main);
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
      specs: {
        dims: String(fd.get('s_dims') || '').trim(),
        materials: String(fd.get('s_materials') || '').split(/[,;/]/).map((t) => t.trim()).filter(Boolean),
        colors: String(fd.get('s_colors') || '').split(/[\s,;]+/).map((t) => t.trim()).filter(Boolean),
        printTime: String(fd.get('s_printTime') || '').trim(),
        weight: String(fd.get('s_weight') || '').trim(),
        plates: String(fd.get('s_plates') || '').trim(),
      },
      produccion: {
        tmf: String(fd.get('p_tmf') || '').trim(),
        stl: String(fd.get('p_stl') || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l, i) => {
          const [a, b] = l.includes('|') ? l.split('|') : ['', l];
          return { nombre: a.trim() || `Pieza ${i + 1}`, url: (b || '').trim() };
        }),
        placas: prodEditor.get().placas,
      },
    };
  };
  const preview = () => {
    const v = val();
    main.querySelector('#cf-swatches').innerHTML = v.specs.colors.filter((c) => /^#?[0-9a-f]{6}$/i.test(c))
      .map((c) => `<i style="background:${c.startsWith('#') ? c : `#${c}`}"></i>`).join('');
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
      prodEditor.set(null);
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
    const first = !prefilled;
    prefilled = true;
    if (!list.length) { box.innerHTML = '<p class="hint">Todavía no hay modelos reales. Mientras tanto el catálogo muestra los de demostración.</p>'; return; }
    box.innerHTML = `<ul class="cur-list">${list.map((m) => `<li><img src="${esc(m.images[0])}" alt="" referrerpolicy="no-referrer" data-fallback><a href="#/modelo/${esc(m.id)}">${esc(m.title)}</a><span class="cur-list__meta">${(m.images || []).length} foto${(m.images || []).length === 1 ? '' : 's'}${m.specs ? ' · con detalles' : ''}${m.produccion?.placas?.length ? ' · con precio' : ''}</span><button type="button" class="btn btn--ghost" data-edit="${esc(m.id)}">Editar</button><button type="button" class="btn btn--ghost" data-del="${esc(m.id)}">Quitar</button></li>`).join('')}</ul>`;
    published = list;
    // Si el modelo que llega del favorito ya estaba publicado, se completan los datos que el favorito no trae.
    // Solo en la primera carga (no después de publicar).
    const cur = first && incomingId && list.find((m) => m.id === incomingId);
    if (cur) fillForm(cur, { keepIncoming: true });
  }
  let published = [];
  let prefilled = false;
  const incomingParsed = parseMakerworldUrl(incoming.makerworldUrl || '');
  const incomingId = incomingParsed ? `mw-${incomingParsed.id}` : '';
  function fillForm(m, { keepIncoming = false } = {}) {
    const set = (name, value, onlyIfEmpty = false) => {
      const el = form.elements[name];
      if (!el || (onlyIfEmpty && el.value)) return;
      el.value = value ?? '';
    };
    const k = keepIncoming; // con datos recién traídos de MakerWorld, solo se completa lo que falta
    set('makerworldUrl', m.makerworldUrl, k);
    set('images', (m.images || []).join('\n'), k);
    set('title', m.title, k);
    set('author', m.author || '', k);
    set('category', m.category);
    set('description', m.description || '', k);
    set('tags', (m.tags || []).join(', '), k);
    const sp = m.specs || {};
    set('s_dims', sp.dims || '', k);
    set('s_materials', (sp.materials || []).join(', '), k);
    set('s_colors', (sp.colors || []).join(', '), k);
    set('s_printTime', sp.printTime || '', k);
    set('s_weight', sp.weight || '', k);
    set('s_plates', sp.plates || '', k);
    const pr = m.produccion || {};
    set('p_tmf', pr.tmf || '', k);
    set('p_stl', (pr.stl || []).map((s) => `${s.nombre} | ${s.url}`).join('\n'), k);
    if (!k || !prodEditor.get().placas.length) prodEditor.set(pr);
    const lic = form.querySelector(`input[name="license"][value="${m.licenseCode}"]`);
    if (lic) lic.checked = true;
    form.elements.featured.checked = Boolean(m.featured);
    status.textContent = 'Este modelo ya está publicado: al guardar se actualiza. Marcá de nuevo “Revisé la licencia”.';
    preview();
  }
  main.addEventListener('click', async (e) => {
    const ed = e.target.closest('[data-edit]');
    if (ed) {
      const m = published.find((x) => x.id === ed.dataset.edit);
      if (m) { fillForm(m); form.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      return;
    }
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
  return categoryForText(keyword) || getLastCat();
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

function renderBulk(main, items, keyword = '', dbg = '', recInfo = null) {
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
    ${recInfo ? `<div class="notice notice--ok"><span class="notice__tag">GRABADO</span><span>Llegaron <b>${recInfo.added}</b> modelos nuevos de ${recInfo.searches} búsqueda${recInfo.searches === 1 ? '' : 's'}${recInfo.repeated ? ` (${recInfo.repeated} ya estaban en la lista)` : ''}. Revisá la categoría de cada búsqueda y publicá.</span></div>` : ''}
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
