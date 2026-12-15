import test from 'node:test';
import assert from 'node:assert/strict';
import { buildQuoteMessage, buildWhatsappUrl, validateQuote, formatDate, WHATSAPP_NUMBER } from '../public/js/lib/whatsapp.js';

const URL_MW = 'https://makerworld.com/es/models/123456-soporte-celular#profileId-98765';

test('el mensaje incluye producto, cantidad, color, fecha, enlace y comentario con el formato pedido', () => {
  const msg = buildQuoteMessage({ product: 'Soporte de celular', quantity: 25, color: 'Rojo', date: '2027-01-15', makerworldUrl: URL_MW, comment: 'Con logo' });
  assert.equal(msg, [
    '¡Hola B3D! 👋 Quiero pedir una *cotización*.', '',
    '🛍️ *Producto:* Soporte de celular',
    '📦 *Cantidad:* 25',
    '🎨 *Color:* Rojo',
    '📅 *Para el:* 15/01/2027', '',
    '🔗 *Modelo original:*',
    URL_MW, '',
    '💬 *Comentarios:* Con logo', '',
    '¡Gracias! Espero su asesoramiento 🙌',
  ].join('\n'));
});

test('sin comentario se indica "Sin comentarios"', () => {
  const msg = buildQuoteMessage({ product: 'X', quantity: 1, color: 'Negro', date: '2027-01-01', makerworldUrl: URL_MW, comment: '  ' });
  assert.match(msg, /\n💬 Sin comentarios\n/);
});

test('el enlace wa.me usa el número comercial y codifica el texto completo (incluido el enlace exacto)', () => {
  const msg = buildQuoteMessage({ product: 'Maceta & plato', quantity: 3, color: 'Otro: verde', date: '2027-02-02', makerworldUrl: URL_MW, comment: '¿Se puede 50% más grande?' });
  const url = buildWhatsappUrl(msg);
  assert.ok(url.startsWith(`https://wa.me/${WHATSAPP_NUMBER}?text=`));
  assert.equal(WHATSAPP_NUMBER, '5493415457809');
  const decoded = new URL(url).searchParams.get('text');
  assert.equal(decoded, msg);
  assert.ok(decoded.includes(`🔗 *Modelo original:*\n${URL_MW}\n`));
  assert.ok(!url.includes(' ') && !url.includes('\n') && !url.includes('&p'));
});

test('validación: campos obligatorios', () => {
  const r = validateQuote({ quantity: '', color: '', date: '' }, { today: '2026-12-14' });
  assert.equal(r.ok, false);
  assert.ok(r.errors.quantity && r.errors.color && r.errors.date);
});

test('validación: cantidad debe ser entero positivo', () => {
  for (const q of ['0', '-3', '2.5', 'abc']) {
    assert.ok(validateQuote({ quantity: q, color: 'Negro', date: '2027-01-01' }, { today: '2026-12-14' }).errors.quantity, q);
  }
  assert.equal(validateQuote({ quantity: '150', color: 'Negro', date: '2027-01-01' }, { today: '2026-12-14' }).ok, true);
});

test('validación: fecha pasada rechazada, hoy aceptada', () => {
  assert.ok(validateQuote({ quantity: 1, color: 'Negro', date: '2026-12-13' }, { today: '2026-12-14' }).errors.date);
  assert.equal(validateQuote({ quantity: 1, color: 'Negro', date: '2026-12-14' }, { today: '2026-12-14' }).ok, true);
});

test('validación: color "Otro" exige detalle y lo incluye', () => {
  assert.ok(validateQuote({ quantity: 1, color: 'Otro', colorOther: '', date: '2027-01-01' }, { today: '2026-12-14' }).errors.colorOther);
  const ok = validateQuote({ quantity: 1, color: 'Otro', colorOther: 'Azul', date: '2027-01-01' }, { today: '2026-12-14' });
  assert.equal(ok.values.color, 'Otro: Azul');
});

test('formatDate', () => assert.equal(formatDate('2027-03-09'), '09/03/2027'));

test('pedido de diseño personalizado: validación y mensaje', async () => {
  const { validateCustom, buildCustomMessage } = await import('../public/js/lib/whatsapp.js');
  const bad = validateCustom({ name: '', type: 'X', quantity: '0', date: '2020-01-01', idea: 'corto' }, { today: '2026-12-15' });
  assert.deepEqual(Object.keys(bad.errors).sort(), ['date', 'idea', 'name', 'quantity', 'type']);
  const ok = validateCustom({ name: 'Metalúrgica Sur', type: 'Trofeos y premios', quantity: '25', date: '2027-01-20', idea: 'Trofeo con el logo para el torneo anual', images: ['https://b3d.ar/api/ref?id=1', 'javascript:alert(1)'] }, { today: '2026-12-15' });
  assert.equal(ok.ok, true);
  assert.deepEqual(ok.values.images, ['https://b3d.ar/api/ref?id=1']);
  assert.equal(buildCustomMessage(ok.values), '¡Hola B3D! 👋 Quiero pedir un *diseño personalizado*.\n\n🏢 *Empresa:* Metalúrgica Sur\n🎯 *Producto:* Trofeos y premios\n📦 *Cantidad:* 25\n📅 *Para el:* 20/01/2027\n\n💡 *La idea:*\nTrofeo con el logo para el torneo anual\n\n📎 *Imágenes de referencia:*\n1. https://b3d.ar/api/ref?id=1\n\n¡Gracias! Espero su asesoramiento 🙌');
  assert.match(buildCustomMessage({ ...ok.values, images: [] }), /\n📎 Sin imágenes de referencia\n/);
});
