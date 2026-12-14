import test from 'node:test';
import assert from 'node:assert/strict';
import { DEMO_MODELS } from '../public/js/data/demo-models.js';
import { CATEGORIES } from '../public/js/data/categories.js';
import { searchModels, parseMakerworldUrl, makerworldSearchUrl } from '../public/js/data/search.js';

const s = (q, category = '') => searchModels(DEMO_MODELS, { q, category, categories: CATEGORIES });

test('hay al menos 20 modelos de demostración, todos marcados como demo y sin enlaces inventados', () => {
  assert.ok(DEMO_MODELS.length >= 20);
  for (const m of DEMO_MODELS) {
    assert.equal(m.isDemo, true);
    assert.equal(m.makerworldUrl, null);
    assert.ok(CATEGORIES.some((c) => c.id === m.category), m.category);
  }
});

test('el buscador filtra (singular/plural, acentos, mayúsculas)', () => {
  const pos = s('Posavasos');
  assert.ok(pos.length >= 2);
  assert.ok(pos.every((m) => /posavaso/i.test(m.title + m.tags)));
  assert.deepEqual(s('macetas').map((m) => m.id), s('MACETA').map((m) => m.id));
  assert.ok(s('dragón').some((m) => m.title === 'Dragón articulado'));
  assert.ok(s('soportes para celulares').length >= 2);
  assert.equal(s('xyzinexistente').length, 0);
});

test('las categorías filtran', () => {
  for (const c of CATEGORIES) {
    const r = s('', c.id);
    assert.ok(r.length >= 1, `categoría ${c.id} vacía`);
    assert.ok(r.every((m) => m.category === c.id));
  }
  const autoSoportes = s('soporte', 'automotor');
  assert.ok(autoSoportes.length >= 1 && autoSoportes.every((m) => m.category === 'automotor'));
});

test('enlaces de MakerWorld pegados: se valida y se conserva el enlace exacto', () => {
  const p = parseMakerworldUrl('https://makerworld.com/es/models/1234567-soporte-de-notebook?utm_source=ig#profileId-42');
  assert.equal(p.id, '1234567');
  assert.equal(p.url, 'https://makerworld.com/es/models/1234567-soporte-de-notebook#profileId-42');
  assert.equal(p.suggestedTitle, 'Soporte de notebook');
  assert.equal(parseMakerworldUrl('https://example.com/models/123'), null);
  assert.equal(parseMakerworldUrl('https://makerworld.com/es'), null);
  assert.equal(parseMakerworldUrl('no es un link'), null);
});

test('enlace de búsqueda en MakerWorld', () => {
  assert.equal(makerworldSearchUrl('porta celular'), 'https://makerworld.com/es/search/models?keyword=porta%20celular');
});

test('las fotos de MakerWorld se piden en alta resolución', async () => {
  const { hiRes, imgSrc } = await import('../public/js/lib/dom.js');
  const small = 'https://makerworld.bblmw.com/makerworld/model/US1/design/a.jpg?x-oss-process=image/resize,w_400,h_400/format,webp';
  assert.equal(hiRes(small, 1400), 'https://makerworld.bblmw.com/makerworld/model/US1/design/a.jpg?x-oss-process=image/resize,w_1400/format,webp');
  assert.equal(hiRes('https://makerworld.bblmw.com/a.jpg', 1400), 'https://makerworld.bblmw.com/a.jpg');
  assert.equal(hiRes('https://otro.com/a.jpg?x-oss-process=image/resize,w_400', 1400), 'https://otro.com/a.jpg?x-oss-process=image/resize,w_400');
  assert.match(imgSrc(small, 800), /src="[^"]*w_800[^"]*" data-orig="[^"]*w_400,h_400/);
});
