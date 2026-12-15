// Modo grabación: búsquedas sin recargar (como hace MakerWorld), una recarga completa en el medio y "Publicar todo".
// Requiere: B3D_DATA_DIR=<carpeta vacía> CURATOR_KEY=clave-de-prueba-123 npm start (no contacta MakerWorld).
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const BASE = 'http://localhost:8888';
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
await ctx.route(/makerworld\.bblmw\.com/, (r) => r.fulfill({ status: 200, contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64') }));
// Página de imitación: el buscador cambia los resultados sin recargar (history.pushState).
const shell = `<html><head><meta charset="utf-8"></head><body><form id="f"><input id="q" name="keyword"></form><main id="res"></main><script>
const SETS = { planter: [1000, 'Maceta', 40], vase: [1035, 'Florero', 40], flexi: [3000, 'Flexi', 40] };
function render() {
  const k = new URLSearchParams(location.search).get('keyword') || '';
  const [base, label, n] = SETS[k] || [9000, 'Otro', 3];
  document.getElementById('res').innerHTML = Array.from({ length: n }, (_, i) => '<div style="height:300px;width:280px;display:inline-block"><a href="/es/models/' + (base + i) + '-x"><img src="https://makerworld.bblmw.com/s/' + (base + i) + '.jpg" alt="' + label + ' ' + i + '" width="280" height="280"></a><a href="/es/@a' + i + '">A ' + i + '</a></div>').join('');
}
window.next = { router: { push(url) { history.pushState({}, '', url); render(); } } };
document.getElementById('f').onsubmit = (e) => { e.preventDefault(); history.pushState({}, '', '/es/search/models?keyword=' + encodeURIComponent(document.getElementById('q').value)); render(); };
render();
</script></body></html>`;
await ctx.route('https://makerworld.com/es/search/models**', (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: shell }));
const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto(BASE + '/#/curar');
const href = await page.getAttribute('.bookmarklet', 'href');
const run = () => page.evaluate((code) => { (0, eval)(decodeURIComponent(code.slice('javascript:'.length))); }, href);
const total = (n) => page.waitForFunction((n) => (document.querySelector('#b3d-rec [data-total]')?.textContent || '') === n + ' modelos', n, { timeout: 8000 });
const search = async (k) => { await page.fill('#q', k); await page.press('#q', 'Enter'); };

await page.goto('https://makerworld.com/es/search/models?keyword=planter');
await run(); await total(40);
console.log('✔ Un toque: empieza a grabar y anota los 40 de la búsqueda');
assert.equal(await page.locator('#b3d-rec [data-go]').count(), 80, 'muestra las 80 búsquedas sugeridas');
assert.match(await page.locator('#b3d-rec [data-goal]').innerText(), /faltan 260/);
await page.click('#b3d-rec [data-go="vase"]'); await total(75);
assert.match(page.url(), /keyword=vase/);
assert.equal(await page.locator('#b3d-rec [data-go="planter"]').evaluate((b) => b.style.textDecoration), 'line-through', 'la ya hecha queda tachada');
console.log('✔ Tocar una sugerida busca sola y suma (35 nuevos, 5 repetidos descartados); la anterior queda tachada');
await run(); assert.equal(await page.locator('#b3d-rec').count(), 1, 'tocar de nuevo no duplica el cartel');
// Recarga completa: se corta la grabación, pero lo grabado se conserva al volver a tocar.
await page.goto('https://makerworld.com/es/search/models?keyword=flexi');
assert.equal(await page.locator('#b3d-rec').count(), 0);
await run(); await total(115);
console.log('✔ Tras una recarga, volver a tocar el botón retoma con lo ya grabado (115)');
await page.click('#b3d-rec [data-pause]'); await search('otro'); await page.waitForTimeout(2000);
assert.equal(await page.locator('#b3d-rec [data-total]').innerText(), '115 modelos', 'en pausa no suma');
await page.click('#b3d-rec [data-pause]'); await total(118);
console.log('✔ Pausa y seguir funcionan');
const popupP = ctx.waitForEvent('page');
await page.click('#b3d-rec [data-send]');
const cur = await popupP; cur.on('pageerror', (e) => errors.push(e.message));
await cur.waitForSelector('#bulk-form');
assert.equal(await page.locator('#b3d-rec').count(), 0, 'el cartel se cierra al enviar');
assert.equal(await page.evaluate(() => localStorage.getItem('b3d-rec')), null, 'lo grabado se limpia al enviar');
assert.equal(await cur.locator('.bulk-item').count(), 118);
assert.equal(await cur.locator('.bulk-group').count(), 4);
assert.match(await cur.locator('.notice--ok').first().innerText(), /118.*4 búsquedas/s);
const cats = await cur.locator('.bf-cat').evaluateAll((els) => els.map((e) => e.value));
assert.deepEqual(cats.slice(0, 3), ['hogar', 'hogar', 'juguetes']);
console.log('✔ "Publicar todo" abre la lista: 118 modelos en 4 búsquedas, categorías sugeridas', cats);
await cur.selectOption('.bf-cat[data-group="3"]', 'especiales');
await cur.fill('#bf-key', 'clave-de-prueba-123'); await cur.check('input[name=ack]'); await cur.click('#bulk-submit');
await cur.waitForFunction(() => /Listo/.test(document.querySelector('#bulk-status').textContent), null, { timeout: 30000 });
assert.match(await cur.locator('#bulk-status').innerText(), /118 nuevos/);
const api = await (await fetch(BASE + '/api/curated')).json();
const byCat = api.reduce((o, m) => ((o[m.category] = (o[m.category] || 0) + 1), o), {});
assert.deepEqual(byCat, { hogar: 75, juguetes: 40, especiales: 3 });
console.log('✔ Publicado:', byCat);
await cur.screenshot({ path: (process.argv[2] || '.') + '/rec-lista.png' });
assert.deepEqual(errors, []); console.log('MODO GRABACIÓN OK'); await b.close();
