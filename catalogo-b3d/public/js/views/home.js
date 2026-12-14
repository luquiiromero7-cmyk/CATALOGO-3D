import { search } from '../lib/catalog-client.js?v=__V__';
import { gridHtml, demoNotice, categoryTilesHtml, searchFormHtml, bannerHtml, setupBanner, storiesHtml, railsHtml } from './components.js?v=__V__';

const MARQUEE = ['Impresión 3D', 'Diseño industrial', 'Fabricación a medida', 'Repuestos', 'Regalos empresariales', 'Rosario'];

export async function renderHome(main) {
  main.innerHTML = `
  <section class="hero hero--brand">
    <div class="wrap hero__grid">
      <div class="hero__badge" aria-hidden="true"><img src="assets/brand/logo-b3d.png" alt="" width="315" height="329"></div>
      <div class="hero__copy">
        <p class="hero__kicker">Casa B3D · Rosario</p>
        <h1>Encontrá lo que estás buscando</h1>
        <p class="lead">Explorá miles de posibilidades para fabricar en 3D</p>
        ${searchFormHtml({ id: 'hero-search' })}
      </div>
    </div>
  </section>
  <div class="marquee" aria-hidden="true"><div class="marquee__track">${[0, 1].map(() => `<span>${MARQUEE.map((t) => `${t}<i>✦</i>`).join('')}</span>`).join('')}</div></div>
  <div class="wrap">
    <div id="home-stories">${storiesHtml([])}</div>
    <div class="section__head section__head--feed"><h2 class="section__title">Novedades</h2><a class="section__link" href="#/buscar">Ver todo ›</a></div>
    <div id="feed"><p class="loading">Cargando…</p></div>
    <div id="rails"></div>

    <section class="section" aria-labelledby="cats-title">
      <div class="section__head"><h2 class="section__title" id="cats-title">Explorá por categoría</h2><a class="section__link" href="#/categorias">Ver todas</a></div>
      <div id="home-cats">${categoryTilesHtml([])}</div>
    </section>

    <section class="section" aria-labelledby="how-title">
      <div class="section__head"><h2 class="section__title" id="how-title">Cómo funciona</h2></div>
      <div class="steps">
        <div class="step"><div><b>Buscá</b><span>Escribí lo que necesitás o elegí una categoría.</span></div></div>
        <div class="step"><div><b>Elegí</b><span>Abrí el modelo y mirá sus fotos y detalles.</span></div></div>
        <div class="step"><div><b>Cotizá</b><span>Completá cantidad, color y fecha, y envialo por WhatsApp.</span></div></div>
      </div>
    </section>
  </div>`;

  const res = await search({});
  const feat = res.items.filter((m) => m.featured);
  const rest = res.items.filter((m) => !m.featured);
  const items = feat.length ? [...feat, ...rest] : res.items;
  const feedItems = items.slice(0, 10);
  main.querySelector('#feed').innerHTML = (res.hasDemo ?? res.isDemo ? demoNotice() : '') + gridHtml(feedItems, { lead: bannerHtml(items) })
    + (items.length > feedItems.length ? `<p class="feed-more"><a class="btn btn--ghost" href="#/buscar">Ver los ${items.length} modelos</a></p>` : '');
  main.querySelector('#rails').innerHTML = railsHtml(items);
  main.querySelector('#home-stories').innerHTML = storiesHtml(res.items);
  main.querySelector('#home-cats').innerHTML = categoryTilesHtml(res.items);
  setupBanner(main);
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
  main.querySelector('#all-cats').innerHTML = categoryTilesHtml(res.items, { all: true });
}
