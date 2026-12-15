// Prueba de punta a punta en un navegador real (iPhone emulado).
// Uso: npm start (en otra terminal) y luego: node tests/e2e.mjs [url] [carpeta-capturas]
// Requiere Playwright instalado (npx playwright install chromium).
import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';

const BASE = process.argv[2] || 'http://localhost:8888';
const SHOTS = process.argv[3] || null;
const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices['iPhone 13'] });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
// El logo oficial puede no estar cargado todavía (404 esperado); cualquier otro 4xx/5xx es error.
page.on('response', (r) => r.status() >= 400 && !/logo-b3d\.png|fonts\.g/.test(r.url()) && errors.push(`${r.status()} ${r.url()}`));
// Captura las aperturas de WhatsApp sin salir a internet.
await page.addInitScript(() => {
  window.__opened = [];
  window.open = (url) => { window.__opened.push(url); return { opener: null }; };
});
const shot = async (name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false });
const step = (t) => console.log('✔', t);

await page.goto(BASE + '/');
await page.waitForSelector('#feed .card');
assert.equal(await page.locator('h1').innerText(), 'Encontrá lo que estás buscando');
assert.equal(await page.locator('#hero-search-q').getAttribute('placeholder'), 'Buscá posavasos, macetas, soportes, repuestos…');
await shot('01-inicio');

// 1. Buscador
await page.fill('#hero-search-q', 'macetas');
await page.press('#hero-search-q', 'Enter');
await page.waitForSelector('#results .card');
const titles = await page.locator('#results .card__title').allInnerTexts();
assert.ok(titles.length >= 2 && titles.every((t) => /maceta/i.test(t)), titles.join(' | '));
await shot('02-busqueda');
step(`El buscador filtra resultados ("macetas" → ${titles.length})`);

// Búsqueda en vivo desde la barra superior
await page.fill('#topsearch input', 'dragon');
await page.waitForFunction(() => location.hash.includes('q=dragon'));
await page.waitForFunction(() => [...document.querySelectorAll('#results .card__title')].some((e) => /Dragón/.test(e.textContent)));
step('Búsqueda en vivo desde la barra superior');

// 2. Categorías
await page.goto(BASE + '/#/');
await page.waitForSelector('.cat');
await page.locator('.cat', { hasText: 'Repuestos y soluciones técnicas' }).click();
await page.waitForSelector('#results .card');
assert.equal(await page.locator('#results-title').innerText(), 'Repuestos y soluciones técnicas');
const repTitles = await page.locator('#results .card__title').allInnerTexts();
assert.ok(repTitles.length >= 2);
await page.locator('.pills .pill', { hasText: 'Automotor' }).click();
await page.waitForFunction(() => location.hash.includes('cat=automotor') && document.querySelector('#results-title')?.textContent === 'Automotor y motocicletas' && document.querySelector('#results .card'));
const autoTitles = await page.locator('#results .card__title').allInnerTexts();
assert.ok(autoTitles.length >= 2 && autoTitles.join() !== repTitles.join());
await shot('03-categoria');
step(`Las categorías funcionan (repuestos: ${repTitles.length}, automotor: ${autoTitles.length})`);

// 3. Ficha
await page.locator('#results .card', { hasText: 'Soporte de celular para rejilla de auto' }).click();
await page.waitForSelector('#product-title');
assert.equal(await page.locator('#product-title').innerText(), 'Soporte de celular para rejilla de auto');
assert.ok(await page.locator('#quote-btn').isVisible());
assert.match(await page.locator('#quote-btn').innerText(), /SOLICITAR COTIZACIÓN/);
assert.ok((await page.locator('.gallery__slide').count()) >= 2);
await shot('04-ficha');
step('La ficha abre correctamente');

// 4. Validación del formulario
await page.click('#quote-btn');
await page.waitForSelector('#quote-form');
await shot('05-formulario');
await page.fill('#qf-qty', '0');
await page.click('#quote-form button[type=submit]');
assert.match(await page.locator('#err-quantity').innerText(), /mayor a 0/);
assert.match(await page.locator('#err-date').innerText(), /fecha/);
assert.equal((await page.evaluate(() => window.__opened)).length, 0, 'no debe abrir WhatsApp con errores');
await page.locator('.colors label', { hasText: 'Otro' }).click();
await page.click('#quote-form button[type=submit]');
assert.match(await page.locator('#err-colorOther').innerText(), /color/);
await shot('06-errores');
step('El formulario valida los campos (cantidad, fecha, color "Otro")');

// Completar y enviar
await page.fill('#qf-qty', '');
await page.click('[data-step="1"]');
await page.click('[data-step="1"]');
await page.fill('#qf-qty', '12');
await page.locator('.colors label', { hasText: 'Rojo' }).click();
await page.fill('#qf-date', '2027-03-15');
await page.fill('#qf-comment', 'Para regalar a clientes');
await page.click('#quote-form button[type=submit]');
await page.waitForSelector('#quote-done');
await shot('07-listo');
let opened = await page.evaluate(() => window.__opened);
assert.equal(opened.length, 1);
let url = new URL(opened[0]);
assert.equal(url.origin + url.pathname, 'https://wa.me/5493415457809');
let text = url.searchParams.get('text');
assert.match(text, /^¡Hola B3D! 👋 Quiero pedir una \*cotización\*\./u);
assert.match(text, /\*Producto:\* Soporte de celular para rejilla de auto/);
step('WhatsApp recibe el nombre del producto');
assert.match(text, /\*Cantidad:\* 12\n/);
assert.match(text, /\*Color:\* Rojo\n/);
assert.match(text, /\*Para el:\* 15\/03\/2027\n/);
assert.match(text, /\*Comentarios:\* Para regalar a clientes/);
step('WhatsApp recibe cantidad, color y fecha');
assert.match(text, /\*Modelo original:\*\nModelo de demostración .* ref\. demo-007/);
assert.match(await page.locator('#quote-done').innerText(), /no se envió/);
assert.equal(await page.locator('#wa-link').getAttribute('href'), opened[0]);
console.log('\n--- Mensaje (modelo demo) ---\n' + text + '\n');

// Cerrar vuelve a la ficha
await page.locator('#quote-done [data-close]').last().click();
await page.waitForFunction(() => !location.hash.endsWith('/cotizar'));
assert.ok(await page.locator('#sheet').isHidden());

// 7. Enlace exacto de un modelo de MakerWorld (flujo "cotizar con un enlace")
const MW = 'https://makerworld.com/es/models/1234567-soporte-de-notebook-ventilado#profileId-1111';
await page.goto(BASE + '/#/enlace');
await page.waitForSelector('#link-form');
await page.fill('#lf-url', 'https://example.com/nada');
await page.click('#link-form button[type=submit]');
assert.match(await page.locator('#err-url').innerText(), /MakerWorld/);
await page.fill('#lf-url', MW);
await page.dispatchEvent('#lf-url', 'change');
assert.equal(await page.inputValue('#lf-title'), 'Soporte de notebook ventilado');
await shot('08-enlace');
await page.click('#link-form button[type=submit]');
await page.waitForSelector('#quote-form');
await page.fill('#qf-qty', '3');
await page.locator('.colors label', { hasText: 'Negro' }).click();
await page.fill('#qf-date', '2027-01-20');
await page.click('#quote-form button[type=submit]');
await page.waitForSelector('#quote-done');
opened = await page.evaluate(() => window.__opened);
text = new URL(opened.at(-1)).searchParams.get('text');
assert.ok(text.includes(`*Modelo original:*\n${MW}\n`), text);
assert.match(text, /\*Producto:\* Soporte de notebook ventilado/);
assert.match(text, /\n💬 Sin comentarios\n/u);
step('WhatsApp recibe el enlace exacto del modelo seleccionado');
console.log('\n--- Mensaje (enlace de MakerWorld) ---\n' + text + '\n');

// Sin resultados
await page.goto(BASE + '/#/buscar?q=zzzzzz');
await page.waitForSelector('.empty');
assert.ok(await page.locator('.more a[href*="makerworld.com/es/search/models?keyword=zzzzzz"]').count());
step('Búsqueda sin resultados ofrece buscar en MakerWorld y cotizar con enlace');

assert.deepEqual(errors, [], 'errores en consola: ' + errors.join('\n'));
step('Sin errores de JavaScript');
await browser.close();
console.log('\nTODAS LAS PRUEBAS E2E PASARON');
