import { esc, ICONS } from '../lib/dom.js?v=__V__';
import { modelImages } from '../lib/illustrations.js?v=__V__';
import { COLOR_OPTIONS, DEMO_LINK_TEXT, validateQuote, buildQuoteMessage, buildWhatsappUrl, todayIso } from '../lib/whatsapp.js?v=__V__';
import { precioUnidad, pesos } from '../lib/precio.js?v=__V__';

const SWATCH = {
  'A elección': 'conic-gradient(#E31E24, #F5C518, #3BAA5C, #2F6FDE, #7B4FD6, #E31E24)',
  Negro: '#17191E', Blanco: '#FFFFFF', Rojo: '#E31E24',
  'Varios colores': 'linear-gradient(135deg, #E31E24 0 33%, #FFFFFF 33% 66%, #17191E 66%)',
  Otro: 'repeating-linear-gradient(45deg, #ddd 0 4px, #fff 4px 8px)',
};

const sheet = () => document.getElementById('sheet');
const panel = () => sheet().querySelector('.sheet__panel');
let lastFocus = null;
let onCloseCb = null;

/** Enlace que se envía en el mensaje: el de MakerWorld o la referencia de la demo. */
export function originalLinkFor(model) {
  return model.makerworldUrl || `${DEMO_LINK_TEXT} · ref. ${model.id}`;
}

export function openQuote(model, { onClose } = {}) {
  onCloseCb = onClose || null;
  lastFocus = document.activeElement;
  const img = modelImages(model)[0];
  const today = todayIso();
  panel().innerHTML = `
    <div class="sheet__grab" aria-hidden="true"></div>
    <div class="sheet__head"><h2 id="sheet-title">Solicitar cotización</h2><button class="sheet__close" type="button" data-close aria-label="Cerrar">×</button></div>
    <div class="mini"><img src="${esc(img.src)}" alt="" referrerpolicy="no-referrer" ${img.illustrative ? '' : 'data-fallback'}><div><b>${esc(model.title)}</b><span>${model.isDemo ? 'Modelo de demostración' : model.author ? `por ${esc(model.author)}` : 'Modelo de MakerWorld'}</span></div></div>
    <form id="quote-form" novalidate>
      <div class="field" data-field="quantity">
        <label for="qf-qty">¿Cuántas unidades necesitás? <span class="req">*</span></label>
        <div class="stepper">
          <button type="button" data-step="-1" aria-label="Restar una unidad">−</button>
          <input id="qf-qty" name="quantity" type="number" inputmode="numeric" pattern="[0-9]*" min="1" step="1" value="1" required aria-describedby="err-quantity">
          <button type="button" data-step="1" aria-label="Sumar una unidad">+</button>
        </div>
        <p class="error" id="err-quantity" aria-live="polite"></p>
        <p class="quote-est" id="qf-est" aria-live="polite" hidden></p>
      </div>
      <fieldset class="field" data-field="color">
        <legend>¿En qué color? <span class="req">*</span></legend>
        <div class="colors">
          ${COLOR_OPTIONS.map((c, i) => `<label><input type="radio" name="color" value="${esc(c)}" ${i === 0 ? 'checked' : ''}><span><i style="--sw:${SWATCH[c]}"></i>${esc(c)}</span></label>`).join('')}
        </div>
        <div class="field" data-field="colorOther" hidden>
          <label for="qf-color-other">¿Qué color? <span class="req">*</span></label>
          <input class="input" id="qf-color-other" name="colorOther" type="text" maxlength="60" placeholder="Ej.: azul metalizado, verde pastel…" aria-describedby="err-colorOther">
          <p class="error" id="err-colorOther" aria-live="polite"></p>
        </div>
        <p class="error" id="err-color" aria-live="polite"></p>
      </fieldset>
      <div class="field" data-field="date">
        <label for="qf-date">¿Para qué fecha lo necesitás? <span class="req">*</span></label>
        <input class="input" id="qf-date" name="date" type="date" min="${today}" required aria-describedby="err-date">
        <p class="error" id="err-date" aria-live="polite"></p>
      </div>
      <div class="field">
        <label for="qf-comment">Comentarios <span class="hint">(opcional)</span></label>
        <textarea class="input" id="qf-comment" name="comment" maxlength="1000" placeholder="Medidas, texto para personalizar, uso que le vas a dar…"></textarea>
      </div>
      <div class="form-foot">
        <button class="btn btn--primary btn--block" type="submit">${ICONS.wa} Continuar en WhatsApp</button>
        <p class="form-note">Se abrirá WhatsApp con tu pedido listo. Lo revisás y lo enviás vos. No necesitás registrarte.</p>
      </div>
    </form>`;

  const form = panel().querySelector('#quote-form');
  const qty = form.querySelector('#qf-qty');
  const unit = model.isDemo ? null : precioUnidad(model.produccion);
  const est = form.querySelector('#qf-est');
  const showEst = () => {
    if (unit == null) return;
    const n = parseInt(qty.value, 10) || 0;
    est.hidden = false;
    est.innerHTML = n > 0
      ? `Estimado: <b>${pesos(unit * n)}</b> (${pesos(unit)} c/u, IVA incluido). Es aproximado y sujeto a cambios.`
      : `Estimado: <b>${pesos(unit)}</b> por unidad, IVA incluido.`;
  };
  showEst();
  qty.addEventListener('input', showEst);
  form.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => {
    const n = Math.max(1, (parseInt(qty.value, 10) || 0) + Number(b.dataset.step));
    qty.value = n;
    clearError(form, 'quantity');
    showEst();
  }));
  form.addEventListener('change', (e) => {
    if (e.target.name === 'color') {
      const other = form.querySelector('[data-field="colorOther"]');
      other.hidden = e.target.value !== 'Otro';
      if (!other.hidden) form.querySelector('#qf-color-other').focus();
      clearError(form, 'color');
      clearError(form, 'colorOther');
    }
  });
  form.addEventListener('input', (e) => clearError(form, e.target.name));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const result = validateQuote({
      quantity: data.get('quantity'), color: data.get('color'), colorOther: data.get('colorOther'),
      date: data.get('date'), comment: data.get('comment'),
    });
    form.querySelectorAll('.field').forEach((f) => f.classList.remove('is-invalid'));
    form.querySelectorAll('.error').forEach((p) => { p.textContent = ''; });
    if (!result.ok) {
      let firstInvalid = null;
      for (const [name, msg] of Object.entries(result.errors)) {
        const field = form.querySelector(`[data-field="${name}"]`);
        field?.classList.add('is-invalid');
        const err = form.querySelector(`#err-${name}`);
        if (err) err.textContent = msg;
        firstInvalid ||= field;
      }
      firstInvalid?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      firstInvalid?.querySelector('input:not([type=radio]), input')?.focus({ preventScroll: true });
      return;
    }
    const message = buildQuoteMessage({ product: model.title, makerworldUrl: originalLinkFor(model), estimate: unit == null ? null : pesos(unit), ...result.values });
    const url = buildWhatsappUrl(message);
    // Abrimos WhatsApp dentro del gesto del usuario para que el navegador no lo bloquee.
    // (sin "noopener" en los parámetros: con él window.open siempre devuelve null).
    const win = window.open(url, '_blank');
    // Si el navegador lo bloquea, la pantalla siguiente tiene el botón "Abrir WhatsApp".
    if (win) win.opener = null;
    showDone(message, url);
  });

  sheet().hidden = false;
  document.documentElement.style.overflow = 'hidden';
  panel().focus();
}

function clearError(form, name) {
  if (!name) return;
  form.querySelector(`[data-field="${name}"]`)?.classList.remove('is-invalid');
  const err = form.querySelector(`#err-${name}`);
  if (err) err.textContent = '';
}

function showDone(message, url) {
  panel().innerHTML = `
    <div class="sheet__grab" aria-hidden="true"></div>
    <div class="sheet__head"><span></span><button class="sheet__close" type="button" data-close aria-label="Cerrar">×</button></div>
    <div class="done" id="quote-done">
      <div class="done__icon">${ICONS.wa}</div>
      <h2 id="sheet-title">Tu pedido está listo en WhatsApp</h2>
      <p>Todavía <b>no se envió</b>: revisá el mensaje en WhatsApp y tocá <b>enviar</b> para que B3D lo reciba.</p>
      <details class="msg"><summary>Ver el mensaje</summary><pre class="preview" id="wa-preview">${esc(message)}</pre></details>
      <div class="form-foot">
        <a class="btn btn--wa btn--block" id="wa-link" href="${esc(url)}" target="_blank" rel="noopener">${ICONS.wa} Abrir WhatsApp</a>
        <button class="btn btn--ghost btn--block" type="button" data-close>Seguir explorando</button>
      </div>
    </div>`;
  panel().focus();
}

export function closeQuote({ silent = false } = {}) {
  if (sheet().hidden) return;
  sheet().hidden = true;
  panel().innerHTML = '';
  document.documentElement.style.overflow = '';
  lastFocus?.focus?.({ preventScroll: true });
  const cb = onCloseCb;
  onCloseCb = null;
  if (!silent && cb) cb();
}

export function isQuoteOpen() {
  return !sheet().hidden;
}

document.addEventListener('click', (e) => {
  if (e.target.closest('#sheet [data-close]')) closeQuote();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && isQuoteOpen()) closeQuote();
});
