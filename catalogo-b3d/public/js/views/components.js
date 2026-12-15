import { esc, ICONS, imgSrc } from '../lib/dom.js?v=__V__';
import { modelImages } from '../lib/illustrations.js?v=__V__';
import { CATEGORIES, categoryById } from '../data/categories.js?v=__V__';

const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 5l7 7-7 7-1.4-1.4 4.6-4.6H4v-2h12.2l-4.6-4.6z"/></svg>';

function avatarHtml(m) {
  if (m.isDemo) return '<span class="avatar avatar--b3d" aria-hidden="true">B3D</span>';
  const name = String(m.author || 'M').trim();
  return `<span class="avatar" aria-hidden="true">${esc(name.charAt(0).toUpperCase())}</span>`;
}

export function cardHtml(m) {
  const img = modelImages(m)[0];
  const cat = categoryById(m.category);
  const who = m.isDemo ? 'Casa B3D · Demo' : (m.author ? `${m.author} · MakerWorld` : 'MakerWorld');
  const href = `#/modelo/${encodeURIComponent(m.id)}`;
  return `<article class="card" data-id="${esc(m.id)}">
    <a class="card__img" href="${href}" tabindex="-1" aria-hidden="true">
      ${m.isDemo ? '<span class="badge" title="Modelo de demostración">DEMO</span>' : ''}
      ${cat ? `<span class="badge badge--src">${esc(cat.short)}</span>` : ''}
      <img ${img.illustrative ? `src="${esc(img.src)}"` : imgSrc(img.src, 640)} alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" width="400" height="400" ${img.illustrative ? '' : 'data-fallback'}>
    </a>
    <div class="card__body">
      <h3 class="card__title"><a href="${href}">${esc(m.title)}</a></h3>
      <p class="card__desc">${esc(m.description)}</p>
      <div class="card__foot">
        <span class="card__author">${avatarHtml(m)}<span>${esc(who)}</span></span>
        <a class="card__quote" href="${href}/cotizar" aria-label="Cotizar ${esc(m.title)}" title="Cotizar">${ARROW}</a>
      </div>
    </div>
  </article>`;
}

export function gridHtml(items, { lead = '' } = {}) {
  return `<div class="grid">${lead}${items.map((m, i) => cardHtml(m).replace('<article class="card"', `<article class="card" style="--i:${Math.min(i, 11)}"`)).join('')}</div>`;
}

export function demoNotice() {
  return `<div class="notice" role="note"><span class="notice__tag">DEMO</span><span><strong>Modelos de demostración.</strong> Las imágenes son ilustrativas y no corresponden a publicaciones de MakerWorld. La conexión con MakerWorld está en preparación.</span></div>`;
}

/** Primera foto real (no ilustrativa) de cada categoría, tomada de los modelos publicados. */
export function realThumbs(items = []) {
  const out = {};
  for (const m of items) {
    if (m.isDemo || !m.category || out[m.category]) continue;
    const img = modelImages(m)[0];
    if (img && !img.illustrative) out[m.category] = img.src;
  }
  return out;
}

/** Mosaico de categorías: foto real si hay, si no una placa tipográfica con los colores de la marca. */
export function categoryTilesHtml(items = [], { all = false } = {}) {
  const thumbs = realThumbs(items);
  const counts = {};
  for (const m of items) counts[m.category] = (counts[m.category] || 0) + 1;
  return `<div class="cats ${all ? 'cats--all' : ''}">
    ${CATEGORIES.map((c, i) => {
      const src = thumbs[c.id];
      const n = counts[c.id] || 0;
      return `<a class="cat ${src ? 'cat--photo' : `cat--plain cat--t${i % 3}`}" href="#/buscar?cat=${c.id}">
        ${src ? `<img ${imgSrc(src, 480)} alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-fallback width="200" height="200">` : `<b class="cat__mono" aria-hidden="true">${esc(c.short.charAt(0))}</b>`}
        <span class="cat__name">${esc(c.name)}${n ? `<small>${n} modelo${n === 1 ? '' : 's'}</small>` : ''}</span>
      </a>`;
    }).join('')}
  </div>`;
}

/** Barra horizontal de categorías (estilo pestañas). active: 'home' | '' (todo) | id de categoría */
export function pillsHtml(active, q = '') {
  const withQ = (cat) => {
    const p = new URLSearchParams();
    if (q) p.set('q', q);
    if (cat) p.set('cat', cat);
    return `#/buscar${p.toString() ? `?${p}` : ''}`;
  };
  const pill = (label, href, on, extra = '') => `<a class="pill ${on ? 'is-active' : ''}" href="${href}" aria-current="${on ? 'page' : 'false'}" ${extra}>${label}</a>`;
  return `<nav class="pills" aria-label="Categorías">
    <div class="pills__track">
      ${pill('Para vos', '#/', active === 'home')}
      ${pill('Todo', withQ(''), active === '')}
      ${CATEGORIES.map((c) => pill(esc(c.short), withQ(c.id), active === c.id, `data-cat="${c.id}"`)).join('')}
    </div>
  </nav>`;
}

const SLIDES = [
  { href: '#/buscar', tone: 'bordo', kicker: 'Casa B3D · Rosario', title: 'Lo encontrás, lo fabricamos', text: 'Elegí un modelo y pedí tu cotización por WhatsApp.', cta: 'Explorar modelos' },
  { href: '#/enlace', tone: 'red', kicker: 'Desde MakerWorld', title: '¿Lo viste en MakerWorld?', text: 'Pegá el enlace y lo cotizamos con el modelo exacto.', cta: 'Cotizar con un enlace' },
  { href: '#/buscar?cat=regalos', tone: 'graphite', kicker: 'Empresas y eventos', title: 'Regalos con tu marca', text: 'Llaveros, trofeos y merchandising personalizado.', cta: 'Ver regalos' },
];

/** Carrusel de novedades. Usa fotos reales de los modelos publicados; sin fotos queda tipográfico. */
export function bannerHtml(items = []) {
  const photos = items.filter((m) => !m.isDemo).map((m) => modelImages(m)[0]).filter((im) => im && !im.illustrative).map((im) => im.src);
  return `<section class="banner" aria-roledescription="carrusel" aria-label="Novedades de Casa B3D">
    <div class="banner__track" id="banner-track">
      ${SLIDES.map((s, i) => {
        const pics = photos.slice(i * 2, i * 2 + 2);
        return `<a class="slide slide--${s.tone} ${pics.length ? 'slide--pics' : ''}" href="${s.href}" aria-label="${esc(s.title)}" data-i="${i}">
        ${pics.length ? `<div class="slide__art" aria-hidden="true">${pics.map((src, j) => `<img class="slide__pic slide__pic--${j}" ${imgSrc(src, 640)} alt="" referrerpolicy="no-referrer" data-fallback loading="lazy">`).join('')}</div>` : ''}
        <div class="slide__text">
          <span class="slide__kicker">${esc(s.kicker)}</span>
          <strong class="slide__title">${esc(s.title)}</strong>
          <span class="slide__copy">${esc(s.text)}</span>
          <span class="slide__cta">${esc(s.cta)} ${ARROW}</span>
        </div>
      </a>`;
      }).join('')}
    </div>
    <div class="banner__dots">${SLIDES.map((_, i) => `<button type="button" aria-label="Mostrar novedad ${i + 1}" aria-current="${i === 0}" data-slide="${i}"></button>`).join('')}</div>
  </section>`;
}

export function setupBanner(root) {
  const track = root.querySelector('#banner-track');
  if (!track) return;
  const dots = [...root.querySelectorAll('[data-slide]')];
  const n = dots.length;
  let idx = 0;
  const go = (i) => { idx = (i + n) % n; track.scrollTo({ left: idx * track.clientWidth, behavior: 'smooth' }); };
  dots.forEach((d) => d.addEventListener('click', () => go(Number(d.dataset.slide))));
  track.addEventListener('scroll', () => {
    idx = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    dots.forEach((d, i) => d.setAttribute('aria-current', String(i === idx)));
  }, { passive: true });
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let paused = false;
    track.addEventListener('pointerenter', () => { paused = true; });
    track.addEventListener('pointerleave', () => { paused = false; });
    track.addEventListener('touchstart', () => { paused = true; }, { passive: true });
    const timer = setInterval(() => {
      if (!document.body.contains(track)) return clearInterval(timer);
      if (!paused && !document.hidden) go(idx + 1);
    }, 6000);
  }
}

export function searchFormHtml({ value = '', id = 'bigsearch', autofocus = false } = {}) {
  return `<form class="bigsearch" id="${id}" role="search" action="#/buscar">
    ${ICONS.search}
    <label class="sr-only" for="${id}-q">Buscar modelos para fabricar</label>
    <input id="${id}-q" name="q" type="search" value="${esc(value)}" placeholder="Buscá posavasos, macetas, soportes, repuestos…" autocomplete="off" autocapitalize="off" enterkeyhint="search" ${autofocus ? 'autofocus' : ''}>
    <button type="submit" aria-label="Buscar"><span class="bigsearch__label">Buscar</span>${ARROW.replace('<svg ', '<svg class="bigsearch__arrow" ')}</button>
  </form>`;
}

const NAV_ICONS = {
  home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 3 10v11h6v-6h6v6h6V10z"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 3a7.5 7.5 0 0 1 5.9 12.1l4.8 4.8-1.4 1.4-4.8-4.8A7.5 7.5 0 1 1 10.5 3Zm0 2a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11Z"/></svg>',
  cats: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v3h3v3a5 5 0 0 1-4.6 5 5 5 0 0 1-2.4 1.8V18h3v3H8v-3h3v-2.2A5 5 0 0 1 8.6 14 5 5 0 0 1 4 9V6h3zm0 5H6v1a3 3 0 0 0 1.4 2.5A5 5 0 0 1 7 9zm10 0v1a5 5 0 0 1-.4 2.5A3 3 0 0 0 18 9V8z"/></svg>',
  link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.6 13.4a1 1 0 0 1 0-1.4l3.5-3.5a1 1 0 1 1 1.4 1.4L12 13.4a1 1 0 0 1-1.4 0ZM8.5 18.4a3 3 0 0 1-4.2-4.2l3.2-3.2 1.4 1.4-3.2 3.2a1 1 0 0 0 1.4 1.4l3.2-3.2 1.4 1.4-3.2 3.2Zm7.9-5.4-1.4-1.4 3.2-3.2a1 1 0 0 0-1.4-1.4l-3.2 3.2-1.4-1.4 3.2-3.2a3 3 0 0 1 4.2 4.2L16.4 13Z"/></svg>',
};

const NAV = [
  ['#/', 'Inicio', 'home', 'home'],
  ['#/buscar', 'Buscar', 'search', 'all'],
  ['#/categorias', 'Categorías', 'cats', 'categorias'],
  ['#/enlace', 'Enlace', 'link', 'enlace'],
];
// Solo en el encabezado de la computadora (en el celular está en el inicio).
const NAV_DESKTOP = [...NAV, ['#/personalizado', 'Diseño a medida', 'star', 'personalizado']];

/** Barra de navegación inferior para celulares. */
export function tabbarHtml() {
  return `${NAV.map(([href, label, icon, key]) => `<a class="tab" href="${href}" data-nav="${key}">${NAV_ICONS[icon]}<span>${label}</span></a>`).join('')}
    <a class="tab tab--wa" id="wa-tab" href="#" target="_blank" rel="noopener">${ICONS.wa}<span>WhatsApp</span></a>`;
}

/** La misma navegación, en el encabezado de la computadora. */
export function topnavHtml() {
  return NAV_DESKTOP.map(([href, label, icon, key]) => `<a class="topnav__link" href="${href}" data-nav="${key}">${NAV_ICONS[icon]}<span>${label === 'Enlace' ? 'Cotizar con enlace' : label}</span></a>`).join('');
}

/** Filas deslizables por categoría (solo categorías con modelos). */
export function railsHtml(items = [], { min = 2, max = 4 } = {}) {
  const by = {};
  for (const m of items) (by[m.category] ||= []).push(m);
  const rows = CATEGORIES.filter((c) => (by[c.id] || []).length >= min).slice(0, max);
  return rows.map((c) => `<section class="section rail-sec" aria-label="${esc(c.name)}" data-reveal>
      <div class="section__head"><h2 class="section__title">${esc(c.name)}</h2>${by[c.id].length > 4 ? `<span class="rail__btns"><button type="button" data-rail="-1" aria-label="Anteriores">‹</button><button type="button" data-rail="1" aria-label="Siguientes">›</button></span>` : ''}<a class="section__link" href="#/buscar?cat=${c.id}">Ver todo ›</a></div>
      <div class="rail">${by[c.id].slice(0, 12).map(cardHtml).join('')}</div>
    </section>`).join('');
}
