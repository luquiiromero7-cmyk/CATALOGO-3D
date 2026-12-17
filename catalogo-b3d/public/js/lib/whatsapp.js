// Construcción del mensaje y del enlace de WhatsApp para pedir cotización.
// Solo arma el enlace: el envío lo confirma el cliente dentro de WhatsApp.

export const WHATSAPP_NUMBER = '5493415457809'; // +54 9 341 545-7809
export const WHATSAPP_DISPLAY = '+54 9 341 545-7809';

export const COLOR_OPTIONS = ['A elección', 'Negro', 'Blanco', 'Rojo', 'Varios colores', 'Otro'];

export const DEMO_LINK_TEXT = 'Modelo de demostración del catálogo B3D (sin enlace a MakerWorld)';

/** "2026-12-24" -> "24/12/2026" (sin pasar por Date para evitar corrimientos de zona horaria). */
export function formatDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso || '');
}

export function todayIso(now = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

/**
 * Valida los datos del formulario. Devuelve { ok, errors, values }.
 * @param {{quantity:any,color:string,colorOther?:string,date:string,comment?:string}} input
 */
export function validateQuote(input, { today = todayIso() } = {}) {
  const errors = {};
  const qtyText = String(input.quantity ?? '').trim();
  const quantity = Number(qtyText);
  if (!qtyText) errors.quantity = 'Indicá cuántas unidades necesitás.';
  else if (!/^\d+$/.test(qtyText) || !Number.isInteger(quantity) || quantity < 1) errors.quantity = 'Ingresá un número entero mayor a 0.';
  else if (quantity > 1000000) errors.quantity = 'La cantidad es demasiado alta. Escribinos y lo vemos juntos.';

  let color = String(input.color || '').trim();
  if (!COLOR_OPTIONS.includes(color)) errors.color = 'Elegí un color.';
  else if (color === 'Otro') {
    const other = String(input.colorOther || '').trim();
    if (!other) errors.colorOther = 'Contanos qué color necesitás.';
    else color = `Otro: ${other}`;
  }

  const date = String(input.date || '').trim();
  if (!date) errors.date = 'Elegí la fecha en que lo necesitás.';
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) errors.date = 'La fecha no es válida.';
  else if (date < today) errors.date = 'La fecha no puede ser anterior a hoy.';

  const comment = String(input.comment || '').trim().slice(0, 1000);
  return { ok: Object.keys(errors).length === 0, errors, values: { quantity, color, date, comment } };
}

/** Texto del mensaje de cotización (con negritas de WhatsApp y emojis). */
export function buildQuoteMessage({ product, quantity, color, date, makerworldUrl, comment, estimate }) {
  const link = makerworldUrl || DEMO_LINK_TEXT;
  const note = comment && comment.trim() ? comment.trim() : '';
  return [
    '¡Hola B3D! 👋 Quiero pedir una *cotización*.',
    '',
    `🛍️ *Producto:* ${product}`,
    `📦 *Cantidad:* ${quantity}`,
    ...(estimate ? [`💲 *Precio estimado del catálogo:* ${estimate} c/u (aproximado)`] : []),
    `🎨 *Color:* ${color}`,
    `📅 *Para el:* ${formatDate(date)}`,
    '',
    '🔗 *Modelo original:*',
    link,
    '',
    note ? `💬 *Comentarios:* ${note}` : '💬 Sin comentarios',
    '',
    '¡Gracias! Espero su asesoramiento 🙌',
  ].join('\n');
}

export function buildWhatsappUrl(message, number = WHATSAPP_NUMBER) {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function genericWhatsappUrl() {
  return buildWhatsappUrl('Hola B3D, quisiera hacer una consulta sobre un producto del catálogo.');
}

// ── Diseño personalizado (empresas y pymes) ─────────────────────────────────
export const CUSTOM_TYPES = ['Repuestos técnicos', 'Trofeos y premios', 'Regalos empresariales', 'Eventos y merchandising', 'Souvenirs y llaveros con logo', 'Exhibidores y señalética', 'Otro'];
export const MAX_REF_IMAGES = 5;

/** Valida el pedido de diseño personalizado. Devuelve { ok, errors, values }. */
export function validateCustom(input, { today = todayIso() } = {}) {
  const errors = {};
  const name = String(input.name || '').trim().slice(0, 120);
  if (!name) errors.name = 'Contanos tu nombre o el de tu empresa.';
  const type = String(input.type || '').trim();
  if (!CUSTOM_TYPES.includes(type)) errors.type = 'Elegí qué tipo de producto necesitás.';
  const qtyText = String(input.quantity ?? '').trim();
  const quantity = Number(qtyText);
  if (!qtyText) errors.quantity = 'Indicá una cantidad aproximada.';
  else if (!/^\d+$/.test(qtyText) || quantity < 1) errors.quantity = 'Ingresá un número entero mayor a 0.';
  else if (quantity > 1000000) errors.quantity = 'La cantidad es demasiado alta. Escribinos y lo vemos juntos.';
  const date = String(input.date || '').trim();
  if (!date) errors.date = 'Elegí la fecha en que lo necesitás.';
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) errors.date = 'La fecha no es válida.';
  else if (date < today) errors.date = 'La fecha no puede ser anterior a hoy.';
  const idea = String(input.idea || '').trim().slice(0, 1500);
  if (idea.length < 10) errors.idea = 'Contanos un poco más de la idea (qué es, medidas, colores, logo…).';
  const images = (Array.isArray(input.images) ? input.images : []).filter((u) => /^https?:\/\/\S+$/.test(String(u))).slice(0, MAX_REF_IMAGES);
  return { ok: Object.keys(errors).length === 0, errors, values: { name, type, quantity, date, idea, images } };
}

/** Texto del mensaje del pedido de diseño personalizado (con negritas de WhatsApp y emojis). */
export function buildCustomMessage({ name, type, quantity, date, idea, images = [] }) {
  const lines = [
    '¡Hola B3D! 👋 Quiero pedir un *diseño personalizado*.',
    '',
    `🏢 *Empresa:* ${name}`,
    `🎯 *Producto:* ${type}`,
    `📦 *Cantidad:* ${quantity}`,
    `📅 *Para el:* ${formatDate(date)}`,
    '',
    '💡 *La idea:*',
    idea,
    '',
  ];
  if (images.length) lines.push('📎 *Imágenes de referencia:*', ...images.map((u, i) => `${i + 1}. ${u}`), '');
  else lines.push('📎 Sin imágenes de referencia', '');
  lines.push('¡Gracias! Espero su asesoramiento 🙌');
  return lines.join('\n');
}
