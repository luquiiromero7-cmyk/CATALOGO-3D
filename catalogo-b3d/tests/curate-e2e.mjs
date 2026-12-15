// Prueba de la curaduría (requiere: B3D_DATA_DIR=<carpeta vacía> CURATOR_KEY=clave-de-prueba-123 npm start).
import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';
const BASE='http://localhost:8888';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
await ctx.route(/makerworld\.bblmw\.com/, (r) => r.fulfill({ status: 403, body: 'no' })); // simula imagen no accesible → reemplazo
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));

// 1) Botón "Agregar a B3D" sobre una página de modelo simulada (no se contacta MakerWorld).
const IMG='https://makerworld.bblmw.com/makerworld/model/US555/design/cover.webp';
await page.route('https://makerworld.com/es/models/555-posavasos-test**', (r) => r.fulfill({ contentType: 'text/html', body:
  '<html><head><title>Posavasos Test - MakerWorld</title><meta property="og:title" content="Posavasos Test | MakerWorld"><meta property="og:image" content="'+IMG+'"><meta property="og:description" content="Un posavasos de prueba"></head><body>modelo</body></html>' }));
await page.goto(BASE + '/#/curar');
await page.waitForSelector('.bookmarklet');
const href = await page.getAttribute('.bookmarklet', 'href');
await page.goto('https://makerworld.com/es/models/555-posavasos-test?from=search');
const popupP = ctx.waitForEvent('page');
await page.evaluate((code) => { (0, eval)(decodeURIComponent(code.slice('javascript:'.length))); }, href);
const cur = await popupP;
await cur.waitForSelector('#cur-form');
assert.equal(await cur.inputValue('#cf-url'), 'https://makerworld.com/es/models/555-posavasos-test');
assert.equal(await cur.inputValue('#cf-title'), 'Posavasos Test');
assert.equal((await cur.inputValue('#cf-img')).trim(), IMG);
console.log('✔ El botón "Agregar a B3D" trae enlace, nombre e imagen');

// 2) Validación y publicación con clave
await cur.click('#cur-form button[type=submit]');
await cur.waitForFunction(() => /clave/i.test(document.querySelector('#cur-status').textContent));
await cur.fill('#cf-key', 'clave-de-prueba-123');
await cur.click('#cur-form button[type=submit]');
await cur.waitForSelector('[data-field="category"].is-invalid');
console.log('✔ Exige categoría, licencia y confirmación de licencia');
await cur.selectOption('#cf-cat', 'hogar');
await cur.locator('.lic label', { hasText: 'Permite uso comercial' }).click();
await cur.check('input[name=licenseChecked]');
await cur.fill('#cf-author', 'Ana Diseña');
await cur.check('input[name=featured]');
await cur.click('#cur-form button[type=submit]');
await cur.waitForFunction(() => /Publicado/.test(document.querySelector('#cur-status').textContent));
await cur.waitForSelector('.cur-list li');
await cur.screenshot({ path: (process.argv[2] || '.') + '/curar.png', fullPage: true });
console.log('✔ Publicado y listado');

// 3) Catálogo público: aparece el modelo real, la demo se oculta, la imagen sin acceso usa el reemplazo
const m = await (await b.newContext({ ...devices['iPhone 13'] })).newPage();
await m.route(/makerworld\.bblmw\.com/, (r) => r.fulfill({ status: 403, body: 'no' }));
await m.addInitScript(() => { window.__opened = []; window.open = (u) => { window.__opened.push(u); return {}; }; });
await m.goto(BASE + '/');
await m.waitForSelector('#feed .card');
const titles = await m.locator('#feed .card__title').allInnerTexts();
assert.deepEqual(titles, ['Posavasos Test']);
assert.equal(await m.locator('#feed .notice').count(), 0);
assert.match(await m.locator('.card__author').first().innerText(), /Ana Diseña · MakerWorld/);
await m.waitForFunction(() => document.querySelector('#feed .card img').src.startsWith('data:image/svg'));
console.log('✔ El inicio muestra solo modelos reales (sin demo) y la imagen tiene reemplazo si no carga');
await m.click('#feed .card__quote');
await m.waitForSelector('#quote-form');
await m.fill('#qf-qty', '8'); await m.fill('#qf-date', '2027-02-10');
await m.click('#quote-form button[type=submit]');
await m.waitForSelector('#quote-done');
const text = new URL((await m.evaluate(() => window.__opened))[0]).searchParams.get('text');
assert.ok(text.includes('*Modelo original:*\nhttps://makerworld.com/es/models/555-posavasos-test\n'), text);
assert.match(text, /\*Producto:\* Posavasos Test/);
console.log('✔ La cotización de un modelo real lleva su enlace exacto');
await m.goto(BASE + '/#/modelo/mw-555');
await m.waitForSelector('#product-title');
assert.match(await m.locator('.infobox').innerText(), /Ana Diseña[\s\S]*Permite uso comercial[\s\S]*desde MakerWorld/);
console.log('✔ La ficha muestra autor, licencia y atribución');
assert.deepEqual(errors, []);
await b.close();
console.log('CURADURÍA OK');
