import { search } from '../lib/catalog-client.js';
import { gridHtml, demoNotice, categoryTilesHtml, searchFormHtml, pillsHtml, bannerHtml, setupBanner } from './components.js';

export async function renderHome(main) {
  main.innerHTML = `
  <section class="hero">
    <div class="wrap">
      <p class="hero__kicker">Impresión 3D a medida · Rosario</p>
      <h1>Encontrá lo que estás buscando</h1>
      <p class="lead">Explorá miles de posibilidades para fabricar en 3D</p>
      ${searchFormHtml({ id: 'hero-search' })}
    </div>
  </section>
  <div class="wrap">
    ${pillsHtml('home')}
    <div id="feed"><p class="loading">Cargando…</p></div>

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
  main.querySelector('#feed').innerHTML = (res.hasDemo ?? res.isDemo ? demoNotice() : '') + gridHtml(items, { lead: bannerHtml(items) });
  main.querySelector('#home-cats').innerHTML = categoryTilesHtml(res.items);
  setupBanner(main);
}

export async function renderCategories(main) {
  main.innerHTML = `<div class="wrap catpage">
    <div class="results-head"><h1>Categorías</h1><p>Elegí una para ver sus modelos.</p></div>
    <div id="all-cats">${categoryTilesHtml([], { all: true })}</div>
  </div>`;
  const res = await search({});
  main.querySelector('#all-cats').innerHTML = categoryTilesHtml(res.items, { all: true });
}
