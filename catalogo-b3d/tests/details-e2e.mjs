// Prueba de fotos en alta resolución, galería completa y "Detalles del diseño".
// Requiere: B3D_DATA_DIR=<carpeta vacía> CURATOR_KEY=clave-de-prueba-123 npm start
// Uso: node tests/details-e2e.mjs <carpeta-con-una-foto.jpg>
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium, devices } from 'playwright';
const BASE = 'http://localhost:8888';
const JPG = readFileSync(process.argv[2]);
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
// Simula el servidor de imágenes: la versión grande w_1400 de la foto 2 "falla" para probar la vuelta a la original.
const served = [];
await ctx.route(/makerworld\.bblmw\.com/, (r) => {
  const u = r.request().url(); served.push(u);
  if (u.includes('/p2.jpg') && u.includes('w_1400')) return r.fulfill({ status: 404, body: 'no' });
  return r.fulfill({ contentType: 'image/jpeg', body: JPG });
});
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));

const P = (n, w = 400) => `https://makerworld.bblmw.com/makerworld/model/US777/design/p${n}.jpg?x-oss-process=image/resize,w_${w}/format,webp`;
const NEXT = {
  props: { pageProps: {
    design: {
      id: 777, title: 'Maceta geométrica',
      summary: '<p>Maceta facetada para suculentas.</p><p>Medidas: 120 x 95 x 80 mm. Sin soportes.</p><ul><li>Base con drenaje</li></ul>',
      designExtension: { design_pictures: [{ url: P(1) }, { url: P(2) }, { url: P(3) }] },
      instances: [{ prediction: 12300, weight: 86.4, plates: [{}, {}], instanceFilaments: [{ type: 'PLA', color: '#E61A1DFF' }, { type: 'PETG', color: '#FFFFFF' }] }],
    },
    recommends: [{ id: 999, title: 'Otro', instances: [{ instanceFilaments: [{ type: 'TPU', color: '#00FF00' }] }] }],
  } },
};
await page.route('https://makerworld.com/es/models/777-maceta**', (r) => r.fulfill({ contentType: 'text/html', body:
  `<html><head><title>Maceta geométrica - MakerWorld</title><meta property="og:title" content="Maceta geométrica | MakerWorld"><meta property="og:image" content="${P(1, 600)}">
  <script id="__NEXT_DATA__" type="application/json">${JSON.stringify(NEXT)}</script></head>
  <body><main><a href="/es/@ana">Ana</a><img src="${P(4, 200)}" srcset="${P(4, 200)} 200w, ${P(4, 900)} 900w" width="400" height="400"></main></body></html>` }));
await page.goto(BASE + '/#/curar');
await page.waitForSelector('.bookmarklet');
const href = await page.getAttribute('.bookmarklet', 'href');
await page.goto('https://makerworld.com/es/models/777-maceta');
await page.waitForFunction(() => [...document.images].every((i) => i.complete));
const popupP = ctx.waitForEvent('page');
await page.evaluate((code) => { (0, eval)(decodeURIComponent(code.slice('javascript:'.length))); }, href);
const cur = await popupP;
cur.on('pageerror', (e) => errors.push(e.message));
await cur.waitForSelector('#cur-form');
const imgs = (await cur.inputValue('#cf-img')).trim().split('\n');
assert.equal(imgs.length, 4, imgs.join('\n'));
assert.ok(imgs.every((u) => u.includes('w_1600')), 'fotos pedidas en grande');
assert.ok(imgs[3].includes('/p4.jpg'), 'toma la foto del srcset');
assert.match(await cur.inputValue('#cf-desc'), /Maceta facetada[\s\S]*\n[\s\S]*Base con drenaje/);
assert.equal(await cur.inputValue('[name=s_dims]'), '120 × 95 × 80 mm');
assert.equal(await cur.inputValue('[name=s_materials]'), 'PLA, PETG');
assert.equal(await cur.inputValue('[name=s_colors]'), '#E61A1D, #FFFFFF');
assert.equal(await cur.inputValue('[name=s_printTime]'), '3 h 25 min');
assert.equal(await cur.inputValue('[name=s_weight]'), '86 g');
assert.equal(await cur.inputValue('[name=s_plates]'), '2');
assert.equal(await cur.locator('#cf-swatches i').count(), 2);
console.log('✔ El favorito trae 4 fotos grandes, la descripción completa y los detalles (sin mezclar modelos recomendados)');

await cur.fill('#cf-key', 'clave-de-prueba-123');
await cur.selectOption('#cf-cat', 'hogar');
await cur.locator('.lic label', { hasText: 'Permite uso comercial' }).click();
await cur.check('input[name=licenseChecked]');
await cur.click('#cur-form button[type=submit]');
await cur.waitForFunction(() => /Publicado/.test(document.querySelector('#cur-status').textContent));
await cur.waitForSelector('.cur-list li');
assert.match(await cur.locator('.cur-list li').first().innerText(), /4 fotos · con detalles/);
console.log('✔ Publicado con fotos y detalles');

// Reimportación en lote (solo trae la portada): no se pierde nada.
const res = await fetch(BASE + '/api/curated', { method: 'POST', headers: { 'content-type': 'application/json', 'x-b3d-key': 'clave-de-prueba-123' },
  body: JSON.stringify({ items: [{ makerworldUrl: 'https://makerworld.com/es/models/777-maceta', title: 'Maceta geométrica', images: [P(1)] }], category: 'hogar', ack: true }) });
assert.equal(res.status, 200);
const saved = (await (await fetch(BASE + '/api/curated')).json()).find((m) => m.id === 'mw-777');
assert.equal(saved.images.length, 4);
assert.equal(saved.licenseCode, 'comercial');
assert.equal(saved.specs.weight, '86 g');
console.log('✔ La importación en lote no pisa fotos, detalles ni licencia');

// Ficha pública en el celular.
const m = await (await b.newContext({ ...devices['iPhone 13'] })).newPage();
m.on('pageerror', (e) => errors.push(e.message));
await m.route(/makerworld\.bblmw\.com/, (r) => {
  const u = r.request().url();
  if (u.includes('/p2.jpg') && u.includes('w_1400')) return r.fulfill({ status: 404, body: 'no' });
  return r.fulfill({ contentType: 'image/jpeg', body: JPG });
});
await m.goto(BASE + '/#/modelo/mw-777');
await m.waitForSelector('.specs');
assert.equal(await m.locator('.gallery__slide img').count(), 4);
assert.equal(await m.locator('.thumbs button').count(), 4);
assert.match(await m.locator('.gallery__slide img').first().getAttribute('src'), /w_1400/);
const rows = await m.locator('.specs__row dt').allInnerTexts();
assert.deepEqual(rows, ['Medidas generales', 'Materiales', 'Colores del original', 'Tiempo de impresión', 'Peso aproximado', 'Placas de impresión', 'Fotos']);
assert.equal(await m.locator('.specs .swatches i').count(), 2);
await m.locator('.thumbs button').nth(1).click();
await m.waitForFunction(() => { const i = document.querySelectorAll('.gallery__slide img')[1]; return i.complete && i.naturalWidth > 0 && !i.src.includes('w_1400'); });
console.log('✔ La ficha muestra las 4 fotos grandes (si una grande falla, usa la original) y la tabla de detalles');
await m.screenshot({ path: (process.argv[3] || '.') + '/ficha-detalles.png', fullPage: true });

// Editar desde la lista vuelve a cargar todo en el formulario.
await cur.goto(BASE + '/#/curar');
await cur.waitForSelector('[data-edit="mw-777"]');
await cur.click('[data-edit="mw-777"]');
assert.equal(await cur.inputValue('[name=s_weight]'), '86 g');
assert.equal(await cur.inputValue('#cf-cat'), 'hogar');
assert.equal((await cur.inputValue('#cf-img')).trim().split('\n').length, 4);
console.log('✔ "Editar" carga el modelo publicado para completar o corregir detalles');
assert.deepEqual(errors, []);
await b.close();
console.log('DETALLES OK');
