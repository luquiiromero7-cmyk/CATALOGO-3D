// Importación en lote desde una página de resultados de MakerWorld SIMULADA (no contacta MakerWorld).
// Requiere: B3D_DATA_DIR=<carpeta vacía> CURATOR_KEY=clave-de-prueba-123 npm start
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const BASE='http://localhost:8888';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
// Fotos de prueba: un PNG de color en lugar de las imágenes reales.
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
await ctx.route(/makerworld\.bblmw\.com/, (r) => r.fulfill({ status: 200, contentType: 'image/png', body: png }));
const cards = [1,2,3,4,5].map((n) => '<div class="card"><a href="/es/models/10'+n+'-posavasos-'+n+'?from=search"><img src="https://makerworld.bblmw.com/makerworld/model/X'+n+'/cover.jpg?x-oss-process=image/resize,w_400" alt="" width="400" height="400"></a><div class="info"><a class="t" href="/es/models/10'+n+'-posavasos-'+n+'">Posavasos modelo '+n+'</a><div class="u"><a href="/es/@diseno'+n+'"><img src="https://makerworld.bblmw.com/avatar'+n+'.png" width="20">Diseñador '+n+'</a><span>1.2k</span></div></div></div>').join('');
await ctx.route('https://makerworld.com/es/search/models**', (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body:
  '<html><head><meta charset="utf-8"><title>coaster - MakerWorld</title></head><body><header><a href="/es/models">Modelos</a><a href="/es/@yo">Mi perfil</a></header><main><div class="grid">'+cards+'</div></main></body></html>' }));
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto(BASE + '/#/curar');
const href = await page.getAttribute('.bookmarklet', 'href');
await page.goto('https://makerworld.com/es/search/models?keyword=coaster');
await page.evaluate((code) => { (0, eval)(decodeURIComponent(code.slice('javascript:'.length))); }, href);
// Modo grabación: aparece el cartel y cuenta lo que hay en pantalla.
await page.waitForFunction(() => /5 modelos/.test(document.querySelector('#b3d-rec [data-total]')?.textContent || ''));
const popupP = ctx.waitForEvent('page');
await page.click('#b3d-rec [data-send]');
const cur = await popupP;
cur.on('pageerror', (e) => errors.push(e.message));
await cur.waitForSelector('#bulk-form');
assert.equal(await cur.locator('.bulk-item').count(), 5);
const t = await cur.locator('.bulk-item__t').allInnerTexts();
const a = await cur.locator('.bulk-item__a').allInnerTexts();
assert.deepEqual(t, [1,2,3,4,5].map((n) => 'Posavasos modelo '+n));
assert.deepEqual(a, [1,2,3,4,5].map((n) => 'Diseñador '+n));
console.log('✔ Un clic en la búsqueda trae los 5 modelos con nombre, autor e imagen');
await cur.fill('#bf-key', 'clave-de-prueba-123');
await cur.click('#bulk-submit');
await cur.waitForFunction(() => /licencias/.test(document.querySelector('#bulk-status').textContent));
assert.equal(await cur.inputValue('.bf-cat'), 'hogar'); // "coaster" ya trae la categoría sugerida
await cur.locator('.bulk-item').nth(4).click();
await cur.check('input[name=ack]');
await cur.click('#bulk-submit');
await cur.waitForFunction(() => /Listo/.test(document.querySelector('#bulk-status').textContent));
assert.match(await cur.locator('#bulk-status').innerText(), /4 nuevos/);
await cur.screenshot({ path: (process.argv[2] || '.') + '/bulk.png' });
console.log('✔ Publica los seleccionados (4 de 5)');
const m = await ctx.newPage();
await m.goto(BASE + '/#/buscar?q=posavasos');
await m.waitForSelector('#results .card');
const rt = await m.locator('#results .card__title').allInnerTexts();
assert.deepEqual(rt, ['Posavasos modelo 1','Posavasos modelo 2','Posavasos modelo 3','Posavasos modelo 4']);
assert.equal(await m.locator('#results .notice').count(), 0);
const src = await m.locator('#results .card img').first().getAttribute('src');
assert.equal(src, 'https://makerworld.bblmw.com/makerworld/model/X1/cover.jpg?x-oss-process=image/resize,w_640'); // se pide en mayor resolución
assert.equal(await m.locator('#results .card img').first().getAttribute('data-orig'), 'https://makerworld.bblmw.com/makerworld/model/X1/cover.jpg?x-oss-process=image/resize,w_400');
await m.click('#results .card__title a >> nth=0');
await m.waitForSelector('#product-title');
assert.match(await m.locator('.infobox').innerText(), /Diseñador 1[\s\S]*a confirmar[\s\S]*desde MakerWorld/);
assert.equal(await m.locator('.infobox a').getAttribute('href'), 'https://makerworld.com/es/models/101-posavasos-1');
console.log('✔ Catálogo muestra los modelos reales (sin demo) con foto, autor, licencia y enlace exacto');
assert.deepEqual(errors, []);
await b.close(); console.log('IMPORTACIÓN EN LOTE OK');
