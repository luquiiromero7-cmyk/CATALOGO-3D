import { esc, ICONS, imgSrc } from '../lib/dom.js?v=__V__';
import { getModel, relatedTo } from '../lib/catalog-client.js?v=__V__';
import { modelImages } from '../lib/illustrations.js?v=__V__';
import { categoryById } from '../data/categories.js?v=__V__';
import { gridHtml } from './components.js?v=__V__';
import { PERFIL, precioUnidad, resumenFicha, pesos, horasTxt } from '../lib/precio.js?v=__V__';

const gTxt = (g) => `${g.toLocaleString('es-AR', { maximumFractionDigits: g < 10 ? 1 : 0 })} g`;

/** Precio estimado por unidad, cómo se calculó, materiales, placas y archivos. */
function priceHtml(m) {
  if (m.isDemo) return '';
  const f = m.produccion;
  const precio = precioUnidad(f);
  if (precio == null) {
    return `<section class="pricebox pricebox--none" aria-labelledby="pb-title">
      <h2 id="pb-title" class="pricebox__label">Precio</h2>
      <p class="pricebox__big">A cotizar</p>
      <p class="pricebox__note">Pedí tu cotización y te pasamos el precio según cantidad, color y terminación.</p>
    </section>`;
  }
  const r = resumenFicha(f);
  const link = (label, url) => `<a class="filelink" href="${esc(url)}" target="_blank" rel="noopener">${esc(label)} ${ICONS.ext}</a>`;
  const files = [...(f.tmf ? [link('Proyecto 3MF', f.tmf)] : []), ...(f.stl || []).map((s) => link(`STL · ${s.nombre}`, s.url))];
  return `<section class="pricebox" aria-labelledby="pb-title">
    <h2 id="pb-title" class="pricebox__label">Precio estimado por unidad</h2>
    <p class="pricebox__big">${pesos(precio)}</p>
    <p class="pricebox__sub">IVA incluido · aproximado, sujeto a cambios</p>
    <div class="pricebox__how">
      <b>Cómo lo calculamos</b>
      <p>Impreso en ${PERFIL.material}, con ${PERFIL.perimetros} perímetros y ${PERFIL.relleno} % de relleno, según el peso de material y el tiempo de impresión de cada placa. El precio final depende de la cantidad, los colores y las terminaciones, y lo confirma el equipo de B3D al cotizar.</p>
    </div>
    <div class="pricebox__stats">
      <div><span>Material por unidad</span><b>${gTxt(r.gramos)}</b></div>
      <div><span>Impresión por unidad</span><b>${horasTxt(r.horas)}</b></div>
    </div>
    <h3 class="pricebox__h">Materiales y colores</h3>
    <ul class="pricebox__list">
      ${r.colores.map((c) => `<li><span><i class="sw" style="background:${esc(c.hex || '#ccc')}"></i>${esc(PERFIL.material)} ${esc(c.color)}</span><b>${gTxt(c.gramos)}</b></li>`).join('')}
    </ul>
    <h3 class="pricebox__h">Placas</h3>
    <ul class="pricebox__list">
      ${f.placas.map((p) => `<li><span>${esc(p.nombre)}${p.rinde > 1 ? ` · rinde ${p.rinde} u.` : ''}</span><b>${horasTxt(p.horas)}</b></li>`).join('')}
    </ul>
    ${files.length ? `<h3 class="pricebox__h">Archivos</h3><div class="pricebox__files">${files.join('')}</div>` : ''}
  </section>`;
}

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
          ${imgs[0].illustrative ? '<span class="gallery__caption">Imagen ilustrativa</span>' : `<span class="gallery__caption">${imgs.length > 1 ? `${imgs.length} fotos · ` : ''}Imagen: MakerWorld</span>`}
          <div class="gallery__track" id="gallery-track">
            ${imgs.map((im, i) => `<div class="gallery__slide"><img ${im.illustrative ? `src="${esc(im.src)}"` : imgSrc(im.src, 1400)} alt="${esc(m.title)} – imagen ${i + 1}" ${i ? 'loading="lazy"' : ''} referrerpolicy="no-referrer" width="800" height="800" ${im.illustrative ? '' : 'data-fallback'}></div>`).join('')}
          </div>
          ${imgs.length > 1 ? `<div class="gallery__dots">${imgs.map((_, i) => `<button type="button" aria-label="Imagen ${i + 1}" aria-current="${i === 0}" data-go="${i}"></button>`).join('')}</div>` : ''}
        </div>
        ${imgs.length > 1 ? `<div class="thumbs">${imgs.map((im, i) => `<button type="button" aria-label="Ver imagen ${i + 1}" aria-current="${i === 0}" data-go="${i}"><img ${im.illustrative ? `src="${esc(im.src)}"` : imgSrc(im.src, 240)} alt="" loading="lazy" referrerpolicy="no-referrer" ${im.illustrative ? '' : 'data-fallback'}></button>`).join('')}</div>` : ''}
      </div>
      <div class="product__info">
        ${cat ? `<a class="product__cat" href="#/buscar?cat=${cat.id}">${esc(cat.name)}</a>` : ''}
        <h1 id="product-title">${esc(m.title)}</h1>
        <p class="product__author">${m.isDemo ? 'Modelo de demostración · Catálogo B3D' : `por <b>${esc(m.author || 'autor no informado')}</b> · en MakerWorld`}</p>
        ${priceHtml(m)}
        ${descHtml(m.description)}
        ${specsHtml(m)}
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
  const more = main.querySelector('#desc-more');
  more?.addEventListener('click', () => {
    const open = main.querySelector('#product-desc').classList.toggle('is-open');
    more.textContent = open ? 'Mostrar menos' : 'Leer descripción completa';
    more.setAttribute('aria-expanded', String(open));
  });
  return m;
}

/** Descripción del autor, con párrafos; si es larga se muestra el comienzo y un botón para leer todo. */
function descHtml(text) {
  const t = String(text || '').trim();
  if (!t) return '<p class="product__desc">Sin descripción disponible.</p>';
  const paras = t.split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
  const long = t.length > 420 || t.split('\n').length > 6;
  return `<div class="product__desc ${long ? 'is-long' : ''}" id="product-desc">${paras}</div>
    ${long ? '<button type="button" class="linkbtn" id="desc-more" aria-expanded="false" aria-controls="product-desc">Leer descripción completa</button>' : ''}`;
}

/** Ficha técnica: solo se muestran los datos que realmente vinieron de la publicación. */
function specsHtml(m) {
  if (m.isDemo) return '';
  const sp = m.specs || {};
  const rows = [];
  if (sp.dims) rows.push(['Medidas generales', esc(sp.dims)]);
  if (sp.materials?.length) rows.push(['Materiales', sp.materials.map((x) => `<span class="chip">${esc(x)}</span>`).join('')]);
  if (sp.colors?.length) rows.push(['Colores del original', `<span class="swatches">${sp.colors.map((c) => `<i style="background:${esc(c)}" title="${esc(c)}"></i>`).join('')}</span><small>Lo fabricamos en el color que elijas.</small>`]);
  if (sp.printTime) rows.push(['Tiempo de impresión', `${esc(sp.printTime)} <small>aprox., según el perfil del autor</small>`]);
  if (sp.weight) rows.push(['Peso aproximado', `${esc(sp.weight)} <small>de filamento</small>`]);
  if (sp.plates) rows.push(['Placas de impresión', esc(String(sp.plates))]);
  const n = (m.images || []).length;
  if (n > 1) rows.push(['Fotos', `${n}`]);
  const body = rows.length
    ? `<dl class="specs__list">${rows.map(([k, v]) => `<div class="specs__row"><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`
    : '<p class="specs__empty">Esta publicación no trae medidas ni materiales cargados. Al cotizar, B3D te asesora sobre tamaño, material y color.</p>';
  return `<section class="specs" aria-labelledby="specs-title">
    <h2 class="specs__title" id="specs-title">Detalles del diseño</h2>
    ${body}
    <a class="specs__more" href="${esc(m.makerworldUrl)}" target="_blank" rel="noopener">Ver la ficha completa en MakerWorld ${ICONS.ext}</a>
  </section>`;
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
