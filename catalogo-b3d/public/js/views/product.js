import { esc, ICONS } from '../lib/dom.js?v=__V__';
import { getModel, relatedTo } from '../lib/catalog-client.js?v=__V__';
import { modelImages } from '../lib/illustrations.js?v=__V__';
import { categoryById } from '../data/categories.js?v=__V__';
import { gridHtml } from './components.js?v=__V__';

export async function renderProduct(main, id) {
  const m = await getModel(id);
  if (!location.hash.startsWith(`#/modelo/${encodeURIComponent(id)}`) && !location.hash.startsWith(`#/modelo/${id}`)) return null; // se cambió de página mientras cargaba
  if (!m) {
    main.innerHTML = `<div class="wrap"><div class="empty"><h2>No encontramos este modelo</h2><p>Puede que el enlace haya cambiado.</p><a class="btn btn--primary" href="#/">Volver al catálogo</a></div></div>`;
    return null;
  }
  const imgs = modelImages(m);
  const cat = categoryById(m.category);
  const related = relatedTo(m);

  const sourceBox = m.isDemo
    ? `<div><b>Modelo de demostración.</b> Esta ficha es un ejemplo para probar el catálogo: no corresponde a una publicación de MakerWorld y sus imágenes son ilustrativas.</div>`
    : `<div><b>Autor original:</b> ${esc(m.author || 'No informado')}</div>
       <div><b>Licencia:</b> ${esc(m.license || 'Ver en la publicación original')}. Antes de fabricar, B3D verifica que la licencia del autor permita su producción.</div>
       <div>Las imágenes se muestran directamente desde MakerWorld y pertenecen a su autor.</div>
       <div><a href="${esc(m.makerworldUrl)}" target="_blank" rel="noopener">Ver modelo original en MakerWorld ${ICONS.ext}</a></div>`;

  main.innerHTML = `
  <div class="wrap">
    <article class="product">
      <a class="back" href="#/buscar" data-back>${ICONS.back} Volver</a>
      <div>
        <div class="gallery">
          ${m.isDemo ? '<span class="badge">DEMO</span>' : ''}
          ${imgs[0].illustrative ? '<span class="gallery__caption">Imagen ilustrativa</span>' : '<span class="gallery__caption">Imagen: MakerWorld</span>'}
          <div class="gallery__track" id="gallery-track">
            ${imgs.map((im, i) => `<div class="gallery__slide"><img src="${esc(im.src)}" alt="${esc(m.title)} – imagen ${i + 1}" ${i ? 'loading="lazy"' : ''} referrerpolicy="no-referrer" width="800" height="800" ${im.illustrative ? '' : 'data-fallback'}></div>`).join('')}
          </div>
          ${imgs.length > 1 ? `<div class="gallery__dots">${imgs.map((_, i) => `<button type="button" aria-label="Imagen ${i + 1}" aria-current="${i === 0}" data-go="${i}"></button>`).join('')}</div>` : ''}
        </div>
        ${imgs.length > 1 ? `<div class="thumbs">${imgs.map((im, i) => `<button type="button" aria-label="Ver imagen ${i + 1}" aria-current="${i === 0}" data-go="${i}"><img src="${esc(im.src)}" alt="" referrerpolicy="no-referrer" ${im.illustrative ? '' : 'data-fallback'}></button>`).join('')}</div>` : ''}
      </div>
      <div class="product__info">
        ${cat ? `<a class="product__cat" href="#/buscar?cat=${cat.id}">${esc(cat.name)}</a>` : ''}
        <h1 id="product-title">${esc(m.title)}</h1>
        <p class="product__author">${m.isDemo ? 'Modelo de demostración · Catálogo B3D' : `por <b>${esc(m.author || 'autor no informado')}</b> · en MakerWorld`}</p>
        <p class="product__desc">${esc(m.description || 'Sin descripción disponible.')}</p>
        <div class="infobox">${sourceBox}</div>
        <div class="cta-bar"><div class="cta-bar__inner">
          <a class="btn btn--primary" id="quote-btn" href="#/modelo/${encodeURIComponent(m.id)}/cotizar">${ICONS.wa} SOLICITAR COTIZACIÓN</a>
        </div></div>
      </div>
      ${related.length ? `<section class="section related"><div class="section__head"><h2 class="section__title">También te puede interesar</h2></div>${gridHtml(related)}</section>` : ''}
    </article>
  </div>`;

  document.body.classList.add('has-cta');
  setupGallery(main);
  return m;
}

function setupGallery(root) {
  const track = root.querySelector('#gallery-track');
  if (!track) return;
  const buttons = [...root.querySelectorAll('[data-go]')];
  const mark = (i) => buttons.forEach((b) => b.setAttribute('aria-current', String(Number(b.dataset.go) === i)));
  buttons.forEach((b) => b.addEventListener('click', () => {
    const i = Number(b.dataset.go);
    track.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' });
    mark(i);
  }));
  let raf;
  track.addEventListener('scroll', () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => mark(Math.round(track.scrollLeft / track.clientWidth)));
  }, { passive: true });
}
