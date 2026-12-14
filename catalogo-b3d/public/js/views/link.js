import { esc, ICONS } from '../lib/dom.js?v=__V__';
import { parseMakerworldUrl } from '../data/search.js?v=__V__';
import { openQuote } from './quote.js?v=__V__';

// Cotizar un modelo que el cliente encontró por su cuenta en MakerWorld:
// pega el enlace y se arma el pedido con ese enlace exacto.
export function renderLink(main) {
  main.innerHTML = `
  <div class="wrap">
    <a class="back" href="#/" data-back>${ICONS.back} Volver</a>
    <section class="linkpage">
      <span class="eyebrow">Cotizar con un enlace</span>
      <h1>¿Encontraste un modelo en MakerWorld?</h1>
      <p>Pegá el enlace de la publicación y contanos qué es. Lo enviamos tal cual a B3D para que lo cotice.</p>
      <form id="link-form" novalidate>
        <div class="field" data-field="url">
          <label for="lf-url">Enlace del modelo <span class="req">*</span></label>
          <input class="input" id="lf-url" name="url" type="url" inputmode="url" autocomplete="off" autocapitalize="off" placeholder="https://makerworld.com/es/models/…" aria-describedby="err-url">
          <p class="error" id="err-url" aria-live="polite"></p>
        </div>
        <div class="field" data-field="title">
          <label for="lf-title">¿Qué producto es? <span class="req">*</span></label>
          <input class="input" id="lf-title" name="title" type="text" maxlength="120" placeholder="Ej.: Soporte para notebook" aria-describedby="err-title">
          <p class="error" id="err-title" aria-live="polite"></p>
        </div>
        <div class="form-foot">
          <button class="btn btn--primary btn--block" type="submit">Continuar</button>
          <a class="btn btn--ghost btn--block" href="https://makerworld.com/es" target="_blank" rel="noopener">Ir a MakerWorld ${ICONS.ext}</a>
        </div>
      </form>
    </section>
  </div>`;

  const form = main.querySelector('#link-form');
  const urlInput = form.querySelector('#lf-url');
  const titleInput = form.querySelector('#lf-title');
  const setErr = (name, msg) => {
    form.querySelector(`[data-field="${name}"]`).classList.toggle('is-invalid', Boolean(msg));
    form.querySelector(`#err-${name}`).textContent = msg || '';
  };
  urlInput.addEventListener('change', () => {
    const parsed = parseMakerworldUrl(urlInput.value);
    if (parsed && !titleInput.value && parsed.suggestedTitle) titleInput.value = parsed.suggestedTitle;
  });
  form.addEventListener('input', (e) => setErr(e.target.name === 'url' ? 'url' : 'title', ''));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const parsed = parseMakerworldUrl(urlInput.value);
    const title = titleInput.value.trim();
    setErr('url', parsed ? '' : 'Pegá un enlace de un modelo de MakerWorld (debe contener “makerworld.com/…/models/…”).');
    setErr('title', title ? '' : 'Escribí un nombre corto para el producto.');
    if (!parsed || !title) return;
    openQuote({
      id: `link-${parsed.id}`,
      source: 'link',
      isDemo: false,
      title,
      author: null,
      makerworldUrl: parsed.url,
      images: [],
      illustration: { kind: 'organizer', colors: ['#650D16'] },
    });
  });
  urlInput.focus();
}
