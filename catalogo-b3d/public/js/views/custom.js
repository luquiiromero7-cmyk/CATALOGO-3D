// Pedido de diseño personalizado (empresas y pymes): trofeos, regalos, eventos…
// Las imágenes de referencia se achican en el navegador (también se les quitan
// los datos ocultos, como la ubicación de la foto) y se suben a /api/ref.
// El pedido se arma como mensaje de WhatsApp que el cliente revisa y envía.
import { esc, ICONS } from '../lib/dom.js?v=__V__';
import { CUSTOM_TYPES, MAX_REF_IMAGES, validateCustom, buildCustomMessage, buildWhatsappUrl, todayIso } from '../lib/whatsapp.js?v=__V__';

export const CUSTOM_ART = `<svg viewBox="0 0 160 120" aria-hidden="true">
  <path class="f" d="M58 22h44v18a22 22 0 0 1-44 0z"/><path d="M58 28H46a10 10 0 0 0 12 16M102 28h12a10 10 0 0 1-12 16"/>
  <path d="M80 62v14M68 90h24l-4-14h-16z" class="f"/><rect x="62" y="90" width="36" height="8" rx="2"/>
  <path d="m80 30 3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6-4.5-4 6-1z" class="w"/>
  <rect x="112" y="64" width="34" height="30" rx="3" class="f"/><path d="M112 74h34M129 64v30M129 64c-6-10-14-6-10-1 2 2 7 1 10 1 3 0 8 1 10-1 4-5-4-9-10 1"/>
  <circle cx="26" cy="80" r="13" class="f"/><circle cx="26" cy="80" r="4"/><path d="M26 67v-9M22 58h8"/>
</svg>`;

const sizeText = (n) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/** Achica la foto a 1600 px como máximo y la pasa a JPG (quita datos ocultos como la ubicación). */
export function shrinkImage(file, max = 1600) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k));
      c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo preparar la imagen.'))), 'image/jpeg', 0.85);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Ese archivo no es una imagen que podamos abrir.')); };
    img.src = url;
  });
}

// Atajos desde el banner: #/personalizado?tipo=repuestos deja elegido el tipo y adapta la ayuda.
const PRESETS = {
  repuestos: {
    type: 'Repuestos técnicos',
    title: 'Repuestos técnicos',
    lead: '¿Se rompió una pieza o ya no se consigue? Mandanos fotos de la pieza (o de lo que queda de ella) y sus medidas aproximadas. B3D la redibuja y la fabrica en el material adecuado: PETG, ASA, TPU o nylon según el uso.',
    idea: 'Qué pieza es, de qué equipo o máquina, medidas aproximadas, si soporta calor, peso o movimiento…',
  },
};

/** Columna de la derecha: un ejemplo de productos con marca (o consejos, si es un repuesto). */
function asideHtml(preset) {
  if (preset?.type === 'Repuestos técnicos') {
    return `<aside class="custom__aside" aria-labelledby="aside-title">
      <div class="cbox custom__tips">
        <h2 id="aside-title">Qué fotos nos ayudan</h2>
        <ol>
          <li><b>La pieza entera</b>, o todas las partes si está rota.</li>
          <li><b>Con una regla o un calibre</b> al lado, para tomar medidas.</li>
          <li><b>Dónde va montada</b>: el equipo, la máquina o el mueble.</li>
          <li><b>Una foto de la etiqueta</b> con la marca y el modelo del equipo, si la tiene.</li>
        </ol>
        <p>Con eso B3D la redibuja y elige el material según el uso: calor, peso, roce o intemperie.</p>
      </div>
    </aside>`;
  }
  return `<aside class="custom__aside" aria-labelledby="aside-title">
      <figure class="custom__figure">
        <img src="assets/ilustraciones/productos-con-marca.svg" alt="Ejemplo ilustrativo de productos personalizados con el logo de una empresa: trofeo, portalápices, soporte de celular, posavasos y llaveros" width="560" height="600">
        <figcaption>
          <h2 id="aside-title">Así pueden quedar tus productos</h2>
          <p>Trofeos, llaveros, posavasos, portalápices, soportes y exhibidores con el logo y los colores de tu marca. Imagen ilustrativa.</p>
        </figcaption>
      </figure>
    </aside>`;
}

export function renderCustom(main, params = new URLSearchParams()) {
  const today = todayIso();
  const preset = PRESETS[params.get('tipo')] || null;
  main.innerHTML = `
  <div class="wrap custom">
    <section class="custom__intro">
      <div>
        <p class="biz__kicker">${preset ? 'Para empresas y particulares' : 'Para empresas, pymes y eventos'}</p>
        <h1>${preset ? esc(preset.title) : 'Diseño personalizado'}</h1>
        <p class="lead">${preset ? esc(preset.lead) : 'Contanos qué necesitás y sumá imágenes de referencia: un boceto, una foto de algo parecido o tu logo. B3D diseña la pieza y te asesora sobre material, terminación y cantidades.'}</p>
      </div>
    </section>

    <div class="custom__layout">
    <div class="custom__main">
    <form id="custom-form" class="cbox custom__form" novalidate>
      <div class="field" data-field="name">
        <label for="cu-name">Nombre o empresa <span class="req">*</span></label>
        <input class="input" id="cu-name" name="name" maxlength="120" autocomplete="organization" placeholder="Ej.: Metalúrgica Sur / Juana Pérez">
        <p class="error" id="cerr-name" aria-live="polite"></p>
      </div>
      <fieldset class="field" data-field="type">
        <legend>¿Qué tipo de producto? <span class="req">*</span></legend>
        <div class="chips-pick">
          ${CUSTOM_TYPES.map((t) => `<label><input type="radio" name="type" value="${esc(t)}" ${preset?.type === t ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('')}
        </div>
        <p class="error" id="cerr-type" aria-live="polite"></p>
      </fieldset>
      <div class="custom__row">
        <div class="field" data-field="quantity">
          <label for="cu-qty">Cantidad <span class="req">*</span></label>
          <input class="input" id="cu-qty" name="quantity" type="number" inputmode="numeric" min="1" step="1" placeholder="Aprox., ej.: 50">
          <p class="error" id="cerr-quantity" aria-live="polite"></p>
        </div>
        <div class="field" data-field="date">
          <label for="cu-date">¿Para qué fecha? <span class="req">*</span></label>
          <input class="input" id="cu-date" name="date" type="date" min="${today}">
          <p class="error" id="cerr-date" aria-live="polite"></p>
        </div>
      </div>
      <div class="field" data-field="idea">
        <label for="cu-idea">Contanos la idea <span class="req">*</span></label>
        <textarea class="input" id="cu-idea" name="idea" rows="5" maxlength="1500" placeholder="${preset ? esc(preset.idea) : 'Qué es, para qué evento, medidas aproximadas, colores, si lleva logo o texto…'}"></textarea>
        <p class="error" id="cerr-idea" aria-live="polite"></p>
      </div>
      <div class="field" data-field="images">
        <span class="label">Imágenes de referencia <span class="hint">(opcional, hasta ${MAX_REF_IMAGES})</span></span>
        <label class="drop" for="cu-files">
          <span class="drop__icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M19 5H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2Zm0 12H5V7h14v10Zm-4.5-6.5-3 3.9-2-2.4L7 15h10z"/></svg></span>
          <span><b>Tocá para sumar fotos</b><small>Bocetos, fotos de algo parecido o tu logo. JPG, PNG o WEBP.</small></span>
        </label>
        <input id="cu-files" class="sr-only" type="file" accept="image/jpeg,image/png,image/webp,image/*" multiple>
        <ul class="refs" id="cu-refs"></ul>
        <p class="error" id="cerr-images" aria-live="polite"></p>
      </div>
      <div class="form-foot">
        <button class="btn btn--primary btn--block" type="submit" id="cu-submit">${ICONS.wa} Continuar en WhatsApp</button>
        <p class="form-note">Se abrirá WhatsApp con tu pedido listo y los enlaces a tus imágenes. Lo revisás y lo enviás vos. No necesitás registrarte.</p>
      </div>
    </form>
    <div id="custom-done" hidden></div>
    </div>
    ${asideHtml(preset)}
    </div>
  </div>`;

  const form = main.querySelector('#custom-form');
  const list = main.querySelector('#cu-refs');
  const files = main.querySelector('#cu-files');
  const imgErr = main.querySelector('#cerr-images');
  /** @type {{key:number, preview:string, status:'subiendo'|'lista'|'error', url?:string, size:number}[]} */
  let refs = [];
  let seq = 0;

  const draw = () => {
    list.innerHTML = refs.map((r) => `<li class="ref ref--${r.status}" data-key="${r.key}">
        <img src="${r.preview}" alt="">
        <span class="ref__state">${r.status === 'subiendo' ? 'Subiendo…' : r.status === 'lista' ? `Lista · ${sizeText(r.size)}` : 'No se pudo subir'}</span>
        <button type="button" class="ref__del" data-del="${r.key}" aria-label="Quitar imagen">×</button>
      </li>`).join('');
    main.querySelector('.drop').hidden = refs.length >= MAX_REF_IMAGES;
  };

  files.addEventListener('change', async () => {
    imgErr.textContent = '';
    const picked = [...files.files];
    files.value = '';
    const room = MAX_REF_IMAGES - refs.length;
    if (picked.length > room) imgErr.textContent = `Se pueden sumar hasta ${MAX_REF_IMAGES} imágenes.`;
    await Promise.all(picked.slice(0, Math.max(0, room)).map(async (file) => {
      const key = ++seq;
      const ref = { key, preview: '', status: 'subiendo', size: 0 };
      refs.push(ref);
      try {
        const blob = await shrinkImage(file);
        ref.preview = URL.createObjectURL(blob);
        ref.size = blob.size;
        draw();
        const res = await fetch('/api/ref', { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: blob });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.url) throw new Error(data.error || 'No se pudo subir la imagen.');
        ref.url = data.url;
        ref.status = 'lista';
      } catch (err) {
        ref.status = 'error';
        imgErr.textContent = err.message || 'No se pudo subir una imagen. Probá de nuevo o mandala después por WhatsApp.';
      }
      if (refs.includes(ref)) draw();
    }));
  });
  list.addEventListener('click', (e) => {
    const b = e.target.closest('[data-del]');
    if (!b) return;
    const r = refs.find((x) => String(x.key) === b.dataset.del);
    if (r?.preview) URL.revokeObjectURL(r.preview);
    refs = refs.filter((x) => x !== r);
    imgErr.textContent = '';
    draw();
  });

  form.addEventListener('input', (e) => {
    const f = e.target.closest('.field');
    f?.classList.remove('is-invalid');
    const err = f?.querySelector('.error');
    if (err && err !== imgErr) err.textContent = '';
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (refs.some((r) => r.status === 'subiendo')) { imgErr.textContent = 'Esperá a que terminen de subir las imágenes.'; return; }
    const fd = new FormData(form);
    const result = validateCustom({
      name: fd.get('name'), type: fd.get('type'), quantity: fd.get('quantity'), date: fd.get('date'), idea: fd.get('idea'),
      images: refs.filter((r) => r.status === 'lista').map((r) => r.url),
    });
    form.querySelectorAll('.field').forEach((f) => f.classList.remove('is-invalid'));
    form.querySelectorAll('.error').forEach((p) => { if (p !== imgErr) p.textContent = ''; });
    if (!result.ok) {
      let first = null;
      for (const [name, msg] of Object.entries(result.errors)) {
        const field = form.querySelector(`[data-field="${name}"]`);
        field?.classList.add('is-invalid');
        const p = form.querySelector(`#cerr-${name}`);
        if (p) p.textContent = msg;
        first ||= field;
      }
      first?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    const message = buildCustomMessage(result.values);
    const url = buildWhatsappUrl(message);
    // Se abre dentro del clic para que el navegador no lo bloquee.
    const win = window.open(url, '_blank');
    if (win) win.opener = null;
    const done = main.querySelector('#custom-done');
    done.innerHTML = `<div class="cbox done" id="custom-ok">
        <div class="done__icon">${ICONS.wa}</div>
        <h2>Tu pedido está listo en WhatsApp</h2>
        <p>Todavía <b>no se envió</b>: revisá el mensaje en WhatsApp y tocá <b>enviar</b> para que B3D lo reciba.${result.values.images.length ? ' Las imágenes van como enlaces dentro del mensaje.' : ''}</p>
        <details class="msg"><summary>Ver el mensaje</summary><pre class="preview">${esc(message)}</pre></details>
        <div class="form-foot">
          <a class="btn btn--wa btn--block" href="${esc(url)}" target="_blank" rel="noopener">${ICONS.wa} Abrir WhatsApp</a>
          <button class="btn btn--ghost btn--block" type="button" id="custom-edit">Corregir el pedido</button>
        </div>
      </div>`;
    done.hidden = false;
    form.hidden = true;
    done.querySelector('#custom-edit').addEventListener('click', () => { done.hidden = true; form.hidden = false; });
    done.scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
}
