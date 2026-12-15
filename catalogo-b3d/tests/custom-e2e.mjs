// Prueba del pedido de diseño personalizado (requiere: B3D_DATA_DIR=<carpeta vacía> npm start).
// Uso: node tests/custom-e2e.mjs <foto.jpg> [carpeta-capturas]
import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';
const BASE = 'http://localhost:8888';
const JPG = process.argv[2];
const OUT = process.argv[3] || '.';
const b = await chromium.launch();
const m = await (await b.newContext({ ...devices['iPhone 13'] })).newPage();
const errors = []; m.on('pageerror', (e) => errors.push(e.message));
await m.addInitScript(() => { window.__opened = []; window.open = (u) => { window.__opened.push(u); return {}; }; });
await m.goto(BASE + '/');
await m.waitForSelector('#feed .card');
assert.equal(await m.locator('.stories').count(), 0, 'sin círculos de categorías');
assert.match(await m.locator('.biz').innerText(), /Diseñamos tu producto a medida[\s\S]*Trofeos/);
await m.screenshot({ path: OUT + '/inicio-biz.png', fullPage: false });
await m.locator('.biz').scrollIntoViewIfNeeded();
await m.screenshot({ path: OUT + '/inicio-biz2.png' });
console.log('✔ El inicio tiene el apartado para empresas y no tiene los círculos');

await m.click('.biz__cta');
await m.waitForSelector('#custom-form');
await m.click('#cu-submit');
assert.equal(await m.locator('.field.is-invalid').count(), 5);
console.log('✔ Pide nombre, tipo, cantidad, fecha e idea');

await m.fill('#cu-name', 'Club Atlético Ejemplo');
await m.locator('.chips-pick label', { hasText: 'Trofeos y premios' }).click();
await m.fill('#cu-qty', '30');
await m.fill('#cu-date', '2027-03-01');
await m.fill('#cu-idea', 'Trofeos para el torneo de fin de año, con el escudo del club y una base de 10 cm.');
await m.setInputFiles('#cu-files', [JPG, JPG]);
await m.waitForFunction(() => document.querySelectorAll('.ref--lista').length === 2, null, { timeout: 15000 });
await m.screenshot({ path: OUT + '/personalizado.png', fullPage: true });
// Un archivo que no es imagen se rechaza.
await m.setInputFiles('#cu-files', { name: 'virus.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('no soy una imagen') });
await m.waitForFunction(() => /no es una imagen/i.test(document.querySelector('#cerr-images').textContent));
await m.click('.ref--error .ref__del');
assert.equal(await m.locator('.ref').count(), 2);
console.log('✔ Sube 2 imágenes (achicadas en el navegador) y rechaza archivos que no son imágenes');

await m.click('#cu-submit');
await m.waitForSelector('#custom-ok');
const text = new URL((await m.evaluate(() => window.__opened))[0]).searchParams.get('text');
assert.match(text, /^¡Hola B3D! 👋 Quiero pedir un \*diseño personalizado\*\.\n\n🏢 \*Empresa:\* Club Atlético Ejemplo\n🎯 \*Producto:\* Trofeos y premios\n📦 \*Cantidad:\* 30\n📅 \*Para el:\* 01\/03\/2027\n\n💡 \*La idea:\*\nTrofeos/u);
const links = [...text.matchAll(/\d\. (http\S+)/g)].map((x) => x[1]);
assert.equal(links.length, 2);
for (const l of links) {
  const r = await fetch(l);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('content-type'), 'image/jpeg');
}
assert.match(await m.locator('#custom-ok').innerText(), /no se envió/i);
console.log('✔ WhatsApp se abre con el pedido y los enlaces a las 2 imágenes (que se pueden abrir)');

await m.goto(BASE + '/');
await m.waitForSelector('.hero__services');
await m.locator('.hero__services a', { hasText: 'Repuestos técnicos' }).click();
await m.waitForSelector('#custom-form');
assert.equal(await m.locator('input[name=type]:checked').inputValue(), 'Repuestos técnicos');
assert.match(await m.locator('.custom__intro').innerText(), /pieza/);
console.log('✔ "Repuestos técnicos" del banner abre el pedido con ese tipo elegido');

const d = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
await d.goto(BASE + '/');
await d.waitForSelector('#feed .card');
assert.equal(await d.locator('.topnav [data-nav="personalizado"]').count(), 1);
await d.locator('.biz').scrollIntoViewIfNeeded();
await d.screenshot({ path: OUT + '/inicio-biz-pc.png' });
console.log('✔ En la computadora también está en el menú');
assert.deepEqual(errors, []);
await b.close();
console.log('PERSONALIZADO OK');
