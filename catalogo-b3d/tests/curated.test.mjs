import test from 'node:test';
import assert from 'node:assert/strict';
import { rm, mkdtemp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { validateCurated, isMakerworldImage } from '../netlify/functions/lib/curated-store.mjs';
import curatedFn from '../netlify/functions/curated.mjs';
import searchFn from '../netlify/functions/search.mjs';
import modelFn from '../netlify/functions/model.mjs';

const IMG = 'https://makerworld.bblmw.com/makerworld/model/US123/design/cover.jpg';
const good = {
  makerworldUrl: 'https://makerworld.com/es/models/987654-posavasos-panal?utm_source=x',
  images: [IMG, 'https://otro-sitio.com/robada.jpg'],
  title: 'Posavasos panal real', author: 'Ana', category: 'hogar', license: 'comercial', licenseChecked: true, tags: 'posavasos, cocina', featured: true,
};

test('solo se aceptan imágenes de los servidores de MakerWorld', () => {
  assert.ok(isMakerworldImage(IMG));
  assert.ok(!isMakerworldImage('http://makerworld.bblmw.com/x.jpg'));
  assert.ok(!isMakerworldImage('https://evil.com/makerworld.bblmw.com.jpg'));
});

test('validación de un modelo curado', () => {
  const r = validateCurated(good);
  assert.equal(r.ok, true);
  assert.equal(r.model.id, 'mw-987654');
  assert.equal(r.model.makerworldUrl, 'https://makerworld.com/es/models/987654-posavasos-panal');
  assert.deepEqual(r.model.images, [IMG]);
  assert.equal(r.model.isDemo, false);
  const bad = validateCurated({ ...good, licenseChecked: false, images: ['https://evil.com/a.jpg'], category: 'x' });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.licenseChecked && bad.errors.images && bad.errors.category);
});

test('API de curaduría: clave obligatoria, alta, búsqueda real sin demo, ficha y baja', async (t) => {
  process.env.B3D_DATA_DIR = await mkdtemp(path.join(os.tmpdir(), 'b3d-'));
  process.env.CURATOR_KEY = 'clave-secreta-123';
  t.after(async () => { delete process.env.CURATOR_KEY; await rm(process.env.B3D_DATA_DIR, { recursive: true, force: true }); });

  const post = (key) => curatedFn(new Request('http://x/api/curated', { method: 'POST', headers: { 'x-b3d-key': key, 'Content-Type': 'application/json' }, body: JSON.stringify(good) }));
  assert.equal((await post('mala-clave-xxxxx')).status, 401);
  const ok = await post('clave-secreta-123');
  assert.equal(ok.status, 200);

  const list = await (await curatedFn(new Request('http://x/api/curated'))).json();
  assert.equal(list.length, 1);

  const res = await (await searchFn(new Request('http://x/api/search?q=posavasos'))).json();
  assert.equal(res.source, 'makerworld');
  assert.equal(res.hasDemo, false, 'con modelos reales cargados, la demo se oculta');
  assert.equal(res.items[0].id, 'mw-987654');
  assert.ok(res.items.every((m) => !m.isDemo));

  const model = await (await modelFn(new Request('http://x/api/model?id=mw-987654'))).json();
  assert.equal(model.images[0], IMG);

  const del = await curatedFn(new Request('http://x/api/curated?id=mw-987654', { method: 'DELETE', headers: { 'x-b3d-key': 'clave-secreta-123' } }));
  assert.equal((await del.json()).ok, true);
  const after = await (await searchFn(new Request('http://x/api/search?q=posavasos'))).json();
  assert.equal(after.source, 'demo');
});

test('detalles del diseño: se guardan solo los datos válidos', async () => {
  const { cleanSpecs } = await import('../netlify/functions/lib/curated-store.mjs');
  assert.deepEqual(cleanSpecs({ dims: '120 × 80 × 45 mm', materials: 'PLA Basic, petg-hf, madera', colors: ['#e61a1dff', 'rojo', 'FFFFFF'], printTime: '3 h 20 min', weight: '45 g', plates: '2' }),
    { dims: '120 × 80 × 45 mm', materials: ['PLA', 'PETG'], colors: ['#E61A1D', '#FFFFFF'], printTime: '3 h 20 min', weight: '45 g', plates: 2 });
  assert.equal(cleanSpecs({ dims: '', materials: [], plates: 'x' }), null);
  const r = validateCurated({ ...good, images: Array.from({ length: 15 }, (_, i) => `https://makerworld.bblmw.com/m/${i}.jpg`), description: 'Línea 1\nLínea 2\n\n\n\nOtra', specs: { materials: ['PLA'] } });
  assert.equal(r.model.images.length, 12);
  assert.equal(r.model.description, 'Línea 1\nLínea 2\n\nOtra');
  assert.deepEqual(r.model.specs, { materials: ['PLA'] });
});

test('la importación en lote no pisa fotos, descripción, detalles ni licencia ya cargados', async () => {
  const { mergeModel } = await import('../netlify/functions/lib/curated-store.mjs');
  const old = { id: 'mw-1', images: ['a', 'b', 'c'], description: 'larga', specs: { dims: '1 × 2 mm' }, license: 'Permite uso comercial', licenseCode: 'comercial', addedAt: 'antes' };
  const bulk = mergeModel(old, { id: 'mw-1', images: ['a'], description: '', license: 'Uso comercial a confirmar con el autor', licenseCode: 'consultar', category: 'hogar', addedAt: 'ahora' }, { keepRicher: true });
  assert.deepEqual(bulk.images, ['a', 'b', 'c']);
  assert.equal(bulk.description, 'larga');
  assert.deepEqual(bulk.specs, { dims: '1 × 2 mm' });
  assert.equal(bulk.licenseCode, 'comercial');
  assert.equal(bulk.category, 'hogar');
  assert.equal(bulk.addedAt, 'antes');
  const edit = mergeModel(old, { id: 'mw-1', images: ['z'], licenseCode: 'personal' });
  assert.deepEqual(edit.images, ['z']);
  assert.equal(edit.specs, undefined);
});
