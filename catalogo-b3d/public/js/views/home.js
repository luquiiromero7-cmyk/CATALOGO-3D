import { search } from '../lib/catalog-client.js?v=__V__';
import { CUSTOM_ART } from './custom.js?v=__V__';
import { esc, imgSrc } from '../lib/dom.js?v=__V__';
import { setupScrollFx } from '../lib/scrollfx.js?v=__V__';
import { gridHtml, demoNotice, categoryTilesHtml, searchFormHtml, bannerHtml, setupBanner, railsHtml } from './components.js?v=__V__';

const MARQUEE = ['Impresión 3D', 'Diseño industrial', 'Fabricación a medida', 'Repuestos', 'Regalos empresariales', 'Rosario'];

export async function renderHome(main) {
  main.innerHTML = `
  <section class="hero hero--brand" id="hero">
    <div class="hero__word" aria-hidden="true" data-parallax="0.35"><img src="assets/brand/b3d-letras-blanco.png" alt="" width="592" height="185"></div>
    <div class="wrap hero__grid">
      <div class="hero__badge" aria-hidden="true"><img src="assets/brand/logo-b3d-negativo.png" alt="" width="592" height="619"></div>
      <div class="hero__copy" data-parallax="0.22">
        <p class="hero__kicker">Casa B3D · Rosario</p>
        <h1>Encontrá lo que estás buscando</h1>
        <p class="lead">Explorá miles de posibilidades para fabricar en 3D</p>
        ${searchFormHtml({ id: 'hero-search' })}
        ${servicesHtml()}
      </div>
      <div class="hero__stage" id="hero-stage" data-parallax="0.1"></div>
    </div>
  </section>
  <div class="marquee" aria-hidden="true"><div class="marquee__shift" data-scroll-shift><div class="marquee__track">${[0, 1, 2].map(() => `<span>${MARQUEE.map((t) => `${t}<i>✦</i>`).join('')}</span>`).join('')}</div></div></div>
  <div class="wrap">
    ${howHtml()}
    ${bizHtml()}
    <div class="section__head section__head--feed" data-reveal><h2 class="section__title">Novedades</h2><a class="section__link" href="#/buscar">Ver todo ›</a></div>
    <div id="feed"><p class="loading">Cargando…</p></div>
    <div id="rails"></div>

    <section class="section" aria-labelledby="cats-title" data-reveal>
      <div class="section__head"><h2 class="section__title" id="cats-title">Explorá por categoría</h2><a class="section__link" href="#/categorias">Ver todas</a></div>
      <div id="home-cats">${categoryTilesHtml([])}</div>
    </section>

  </div>`;

  const res = await search({});
  if (!main.querySelector('#feed')) return; // se cambió de página mientras cargaba
  const feat = res.items.filter((m) => m.featured);
  const rest = res.items.filter((m) => !m.featured);
  const items = feat.length ? [...feat, ...rest] : res.items;
  // 13 novedades + el cartel (que ocupa 2 lugares): según las columnas de la pantalla
  // se muestran 10 o 13 para que las filas queden completas (ver .grid--feed en el CSS).
  const feedItems = items.slice(0, 13);
  main.querySelector('#feed').innerHTML = (res.hasDemo ?? res.isDemo ? demoNotice() : '') + gridHtml(feedItems, { lead: bannerHtml(items) }).replace('<div class="grid">', '<div class="grid grid--feed">')
    + (items.length > feedItems.length ? `<p class="feed-more"><a class="btn btn--ghost" href="#/buscar">Ver los ${res.total} modelos</a></p>` : '');
  main.querySelector('#rails').innerHTML = railsHtml(items);
  main.querySelector('#home-cats').innerHTML = categoryTilesHtml(res.items);
  fillStage(main, items);
  setupBanner(main);
  setupScrollFx();
  main.querySelectorAll('[data-rail]').forEach((b) => b.addEventListener('click', () => {
    const rail = b.closest('.rail-sec').querySelector('.rail');
    rail.scrollBy({ left: Number(b.dataset.rail) * rail.clientWidth * 0.9, behavior: 'smooth' });
  }));
}

export async function renderCategories(main) {
  main.innerHTML = `<div class="wrap catpage">
    <div class="results-head"><h1>Categorías</h1><p>Elegí una para ver sus modelos.</p></div>
    <div id="all-cats">${categoryTilesHtml([], { all: true })}</div>
  </div>`;
  const res = await search({});
  if (!main.querySelector('#all-cats')) return;
  main.querySelector('#all-cats').innerHTML = categoryTilesHtml(res.items, { all: true });
}

const HOW = [
  {
    title: 'Buscá', text: 'Escribí lo que necesitás o elegí una categoría.',
    art: '<rect x="10" y="14" width="44" height="36" rx="6" class="f"/><path d="M18 24h14M18 31h22M18 38h10"/><circle cx="44" cy="42" r="10" class="w"/><path d="m51 49 8 8"/>',
  },
  {
    title: 'Elegí', text: 'Abrí el modelo y mirá sus fotos y detalles.',
    art: '<path d="M32 8 52 19v22L32 52 12 41V19z" class="f"/><path d="M12 19l20 11 20-11M32 30v22"/><path d="M40 44v-9a3 3 0 0 1 6 0v6l2-1a3 3 0 0 1 4 2l1 8c0 4-3 8-8 8h-3c-3 0-5-1-7-4l-4-5a2.5 2.5 0 0 1 4-3l3 3" class="w"/>',
  },
  {
    title: 'Cotizá', text: 'Elegí cantidad, color y fecha, y envialo por WhatsApp.',
    art: '<path d="M32 9a21 21 0 0 0-18 32l-4 13 13-4A21 21 0 1 0 32 9z" class="f"/><path d="M22 27h20M22 34h14"/><circle cx="48" cy="46" r="9" class="w"/><path d="m44 46 3 3 5-6"/>',
  },
];

function howHtml() {
  return `<section class="how" aria-labelledby="how-title">
      <h2 class="sr-only" id="how-title">Cómo funciona</h2>
      <ol class="how__list">
        ${HOW.map((h, i) => `<li class="how__step" style="--i:${i};--d:${i * 120}ms" data-reveal>
          <span class="how__art" aria-hidden="true"><svg viewBox="0 0 64 64">${h.art}</svg><b>${i + 1}</b></span>
          <strong class="how__title">${h.title}</strong>
          <span class="how__text">${h.text}</span>
        </li>`).join('')}
      </ol>
    </section>`;
}

const BIZ = ['Trofeos y premios', 'Regalos empresariales', 'Eventos y merchandising', 'Souvenirs con tu logo'];

/** Apartado para empresas y pymes: pedido de diseño personalizado. */
function bizHtml() {
  return `<section class="biz" aria-labelledby="biz-title" data-reveal="zoom">
      <div class="biz__copy">
        <p class="biz__kicker">Para empresas y pymes</p>
        <h2 id="biz-title">Diseñamos tu producto a medida</h2>
        <p>Trofeos, regalos empresariales, souvenirs para eventos y piezas con tu logo. Contanos la idea, sumá imágenes de referencia y te asesoramos.</p>
        <ul class="biz__list">${BIZ.map((t) => `<li>${t}</li>`).join('')}</ul>
        <a class="btn btn--primary biz__cta" href="#/personalizado">Solicitar diseño personalizado</a>
      </div>
      <div class="biz__art">${CUSTOM_ART}</div>
    </section>`;
}

const SERVICES = [
  {
    href: '#/personalizado?tipo=repuestos', title: 'Repuestos técnicos', text: 'Piezas que ya no se consiguen',
    icon: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3.6 17.2a1.6 1.6 0 0 0 2.3 2.3l5.7-5.7a4 4 0 0 0 5.2-5.4l-2.5 2.5-2.1-.5-.5-2.1z"/>',
  },
  {
    href: '#/personalizado', title: 'Diseño industrial', text: 'Del boceto a la pieza',
    icon: '<path d="M4 20 15.5 8.5l-4-4L0 16v4zM13 7l4 4M17 3l4 4-2.5 2.5-4-4z" transform="translate(1.5 0)"/>',
  },
  {
    href: '#/personalizado', title: 'Producción para empresas', text: 'Series, regalos y eventos',
    icon: '<path d="M4 21V9l5 3V9l5 3V5h6v16zM8 17h2M13 17h2M17 9v3"/>',
  },
];

/** Servicios destacados del banner (los repuestos técnicos primero). */
function servicesHtml() {
  return `<ul class="hero__services">${SERVICES.map((x) => `<li><a href="${x.href}">
      <span class="hero__svc-ico" aria-hidden="true"><svg viewBox="0 0 24 24">${x.icon}</svg></span>
      <span><b>${x.title}</b><small>${x.text}</small></span>
    </a></li>`).join('')}</ul>`;
}

let stageTimer = null;

/**
 * Foto grande del banner: piezas reales publicadas que se suceden con un
 * fundido suave y un acercamiento lento. Si no hay fotos, queda el logo grande.
 */
function fillStage(main, items) {
  clearInterval(stageTimer);
  const pics = items.filter((m) => !m.isDemo && m.images?.[0]).slice(0, 6);
  const stage = main.querySelector('#hero-stage');
  if (!stage || !pics.length) return;
  stage.innerHTML = `<div class="stage__frame">
      ${pics.map((m, i) => `<a class="stage__slide ${i ? '' : 'is-on'}" href="#/modelo/${encodeURIComponent(m.id)}" ${i ? 'tabindex="-1" aria-hidden="true"' : ''}>
        <img ${imgSrc(m.images[0], 1200)} alt="${esc(m.title)}" ${i ? 'loading="lazy"' : ''} decoding="async" referrerpolicy="no-referrer" data-fallback>
        <span class="stage__cap"><small>Pieza del catálogo</small><b>${esc(m.title)}</b><i>Ver pieza →</i></span>
      </a>`).join('')}
    </div>
    ${pics.length > 1 ? `<div class="stage__dots">${pics.map((_, i) => `<button type="button" aria-label="Ver pieza ${i + 1}" aria-current="${i === 0}" data-stage="${i}"></button>`).join('')}</div>` : ''}`;
  main.querySelector('#hero').classList.add('hero--stage');
  if (pics.length < 2) return;
  const slides = [...stage.querySelectorAll('.stage__slide')];
  const dots = [...stage.querySelectorAll('[data-stage]')];
  let cur = 0;
  const go = (n) => {
    slides[cur].classList.remove('is-on'); slides[cur].setAttribute('tabindex', '-1'); slides[cur].setAttribute('aria-hidden', 'true');
    cur = (n + slides.length) % slides.length;
    slides[cur].classList.add('is-on'); slides[cur].removeAttribute('tabindex'); slides[cur].removeAttribute('aria-hidden');
    dots.forEach((d, i) => d.setAttribute('aria-current', String(i === cur)));
  };
  const start = () => {
    clearInterval(stageTimer);
    stageTimer = setInterval(() => {
      if (!document.body.contains(stage)) { clearInterval(stageTimer); return; } // se cambió de página
      if (!document.hidden) go(cur + 1);
    }, 5500);
  };
  dots.forEach((d) => d.addEventListener('click', () => { go(Number(d.dataset.stage)); start(); }));
  stage.addEventListener('mouseenter', () => clearInterval(stageTimer));
  stage.addEventListener('mouseleave', start);
  start();
}
