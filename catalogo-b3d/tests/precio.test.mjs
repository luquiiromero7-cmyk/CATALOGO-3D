import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanProduccion, validateCurated, mergeModel } from '../netlify/functions/lib/curated-store.mjs';
import { precioUnidad, resumenFicha } from '../public/js/lib/precio.js';

const placas = [{ nombre: 'Placa 1', horas: '3,2', rinde: 6, materiales: [
  { color: 'Amarillo', hex: 'f5c518', gramos: 96 },
  { color: 'Negro', hex: '#2B2E35', gramos: 42 },
  { color: 'Vacío', hex: '#000000', gramos: 0 },
] }];

test('la producción se limpia: números, colores y enlaces https', () => {
  const p = cleanProduccion({ tmf: 'http://inseguro.com/a.3mf', stl: [{ nombre: 'Base', url: 'https://drive.google.com/x' }, { url: 'javascript:alert(1)' }], placas });
  assert.equal(p.tmf, undefined);
  assert.deepEqual(p.stl, [{ nombre: 'Base', url: 'https://drive.google.com/x' }]);
  assert.equal(p.placas[0].horas, 3.2);
  assert.equal(p.placas[0].materiales.length, 2);
  assert.equal(p.placas[0].materiales[0].hex, '#F5C518');
  assert.equal(cleanProduccion({ placas: [{ horas: 0, materiales: [] }] }), null);
});

test('precio por unidad: mismo cálculo que el cotizador, redondeado a $100', () => {
  const prod = cleanProduccion({ placas });
  const r = resumenFicha(prod);
  assert.equal(Math.round(r.gramos), 23);
  assert.equal(precioUnidad(prod), 1700);
  assert.equal(precioUnidad(null), null);
});

test('la producción se guarda con el modelo y la importación en lote no la borra', () => {
  const base = {
    makerworldUrl: 'https://makerworld.com/es/models/987654-posavasos', images: ['https://makerworld.bblmw.com/a.jpg'],
    title: 'Posavasos', category: 'hogar', license: 'comercial', licenseChecked: true,
  };
  const withProd = validateCurated({ ...base, produccion: { placas } }).model;
  assert.ok(withProd.produccion.placas.length);
  const bulk = validateCurated(base).model;
  assert.ok(mergeModel(withProd, bulk, { keepRicher: true }).produccion);
  assert.equal(mergeModel(withProd, bulk).produccion, undefined);
});
