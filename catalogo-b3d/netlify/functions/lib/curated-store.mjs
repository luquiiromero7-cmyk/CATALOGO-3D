// Modelos reales elegidos por B3D ("curados"). Se guardan como lista JSON:
//   • En Netlify: Netlify Blobs (gratis, incluido en el plan gratuito).
//   • En local: archivo .data/curated.json.
// Las imágenes NO se copian: se guarda la dirección de la imagen original de
// MakerWorld y el navegador del visitante la muestra desde allí, con atribución
// y enlace al modelo original.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseMakerworldUrl } from '../../../public/js/data/search.js';
import { CATEGORIES, normalizeCategory } from '../../../public/js/data/categories.js';

const KEY = 'curated-models';
const localFile = () => path.join(process.env.B3D_DATA_DIR || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../.data'), 'curated.json');
let storePromise;

async function blobStore() {
  if (!storePromise) {
    storePromise = (async () => {
      try {
        const { getStore } = await import('@netlify/blobs');
        const store = getStore('catalogo-b3d');
        await store.get('__ping__');
        return store;
      } catch {
        return null;
      }
    })();
  }
  return storePromise;
}

async function readAll() {
  const store = await blobStore();
  if (store) return (await store.get(KEY, { type: 'json' })) || [];
  try {
    return JSON.parse(await readFile(localFile(), 'utf8'));
  } catch {
    return [];
  }
}

/** Modelos publicados. Los que tenían una categoría vieja se ubican en la actual que corresponde. */
export async function listCurated() {
  return (await readAll()).map((m) => {
    const category = normalizeCategory(m);
    return category === m.category ? m : { ...m, category };
  });
}

async function saveAll(list) {
  const store = await blobStore();
  if (store) return store.setJSON(KEY, list);
  await mkdir(path.dirname(localFile()), { recursive: true });
  await writeFile(localFile(), JSON.stringify(list, null, 2));
}

export const LICENSES = {
  comercial: 'Permite uso comercial',
  consultar: 'Uso comercial a confirmar con el autor',
  personal: 'Solo uso personal / no comercial',
};

// Las imágenes se aceptan solo desde los servidores de MakerWorld.
export function isMakerworldImage(src) {
  try {
    const u = new URL(String(src));
    return u.protocol === 'https:' && (/(^|\.)bblmw\.com$/i.test(u.hostname) || /(^|\.)makerworld\.com$/i.test(u.hostname));
  } catch {
    return false;
  }
}

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
// Igual que clean, pero conserva los saltos de línea (párrafos de la descripción).
const cleanText = (v, max) => String(v ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ')
  .split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);

export const MAX_IMAGES = 12;
const MATERIALS = ['PLA', 'PETG', 'TPU', 'ABS', 'ASA', 'PA', 'PC', 'PVA', 'HIPS', 'PET', 'PP', 'Nylon', 'Resina'];

/**
 * Detalles técnicos del diseño (medidas, materiales, colores, tiempo, peso,
 * placas). Todos opcionales: se guarda solo lo que vino y es válido.
 */
export function cleanSpecs(input) {
  if (!input || typeof input !== 'object') return null;
  const out = {};
  const dims = clean(input.dims, 60);
  if (dims) out.dims = dims;
  const mats = (Array.isArray(input.materials) ? input.materials : String(input.materials || '').split(/[,;/]/))
    .map((t) => clean(t, 30).toLowerCase())
    .map((t) => MATERIALS.find((m) => t === m.toLowerCase() || t.startsWith(m.toLowerCase() + ' ') || t.startsWith(m.toLowerCase() + '-') || (m === 'Resina' && /^resin/.test(t))))
    .filter(Boolean);
  const matsU = [...new Set(mats)].slice(0, 6);
  if (matsU.length) out.materials = matsU;
  const colors = (Array.isArray(input.colors) ? input.colors : String(input.colors || '').split(/[\s,;]+/))
    .map((c) => String(c || '').trim().replace(/^#?([0-9a-f]{6})([0-9a-f]{2})?$/i, '#$1').toUpperCase())
    .filter((c) => /^#[0-9A-F]{6}$/.test(c));
  const colorsU = [...new Set(colors)].slice(0, 10);
  if (colorsU.length) out.colors = colorsU;
  const printTime = clean(input.printTime, 24);
  if (printTime) out.printTime = printTime;
  const weight = clean(input.weight, 24);
  if (weight) out.weight = weight;
  const plates = parseInt(input.plates, 10);
  if (plates > 0 && plates < 200) out.plates = plates;
  return Object.keys(out).length ? out : null;
}

/** Valida y normaliza un modelo enviado desde la página de curaduría. */
export function validateCurated(input) {
  const errors = {};
  const parsed = parseMakerworldUrl(input.makerworldUrl);
  if (!parsed) errors.makerworldUrl = 'Enlace de modelo de MakerWorld inválido.';
  const images = (Array.isArray(input.images) ? input.images : [input.images]).map((s) => clean(s, 600)).filter(Boolean);
  const okImages = [...new Set(images.filter(isMakerworldImage))].slice(0, MAX_IMAGES);
  if (!okImages.length) errors.images = 'Falta la imagen (debe ser una dirección de imagen de MakerWorld).';
  const title = clean(input.title, 120);
  if (!title) errors.title = 'Falta el nombre.';
  const category = CATEGORIES.some((c) => c.id === input.category) ? input.category : '';
  if (!category) errors.category = 'Elegí una categoría.';
  const license = Object.keys(LICENSES).includes(input.license) ? input.license : '';
  if (!license) errors.license = 'Indicá la licencia.';
  if (input.licenseChecked !== true) errors.licenseChecked = 'Confirmá que revisaste la licencia.';
  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    model: {
      id: `mw-${parsed.id}`,
      source: 'makerworld',
      isDemo: false,
      curated: true,
      title,
      description: cleanText(input.description, 4000),
      category,
      tags: clean(input.tags, 200).split(/[,;]/).map((t) => t.trim()).filter(Boolean).slice(0, 12),
      featured: Boolean(input.featured),
      author: clean(input.author, 80) || null,
      license: LICENSES[license],
      licenseCode: license,
      makerworldUrl: parsed.url,
      images: okImages,
      ...(cleanSpecs(input.specs) ? { specs: cleanSpecs(input.specs) } : {}),
      ...(cleanProduccion(input.produccion) ? { produccion: cleanProduccion(input.produccion) } : {}),
      addedAt: new Date().toISOString(),
    },
  };
}

const httpsUrl = (v) => {
  try {
    const u = new URL(String(v || '').trim());
    return u.protocol === 'https:' ? u.href.slice(0, 600) : '';
  } catch {
    return '';
  }
};
const num = (v, max) => {
  const n = Number(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 && n <= max ? Math.round(n * 100) / 100 : 0;
};

/**
 * Producción de B3D para el precio por unidad (PLA, 2 perímetros, 10 % de relleno):
 *   { tmf: url, stl: [{ nombre, url }], placas: [{ nombre, horas, rinde, materiales: [{ color, hex, gramos }] }] }
 * Solo se guardan placas con horas y gramos válidos.
 */
export function cleanProduccion(input) {
  if (!input || typeof input !== 'object') return null;
  const placas = (Array.isArray(input.placas) ? input.placas : []).slice(0, 30).map((p, i) => {
    const materiales = (Array.isArray(p?.materiales) ? p.materiales : []).slice(0, 16).map((m) => {
      const hex = String(m?.hex || '').trim().replace(/^#?([0-9a-f]{6})([0-9a-f]{2})?$/i, '#$1').toUpperCase();
      return { color: clean(m?.color, 40) || 'Color', hex: /^#[0-9A-F]{6}$/.test(hex) ? hex : '', gramos: num(m?.gramos, 50000) };
    }).filter((m) => m.gramos > 0);
    return { nombre: clean(p?.nombre, 60) || `Placa ${i + 1}`, horas: num(p?.horas, 500), rinde: Math.max(1, Math.min(10000, parseInt(p?.rinde, 10) || 1)), materiales };
  }).filter((p) => p.horas > 0 && p.materiales.length);
  const stl = (Array.isArray(input.stl) ? input.stl : []).slice(0, 20)
    .map((s) => ({ nombre: clean(s?.nombre, 80) || 'STL', url: httpsUrl(s?.url) })).filter((s) => s.url);
  const tmf = httpsUrl(input.tmf);
  if (!placas.length && !stl.length && !tmf) return null;
  return { ...(tmf ? { tmf } : {}), stl, placas };
}

/**
 * Combina un modelo ya publicado con datos nuevos. En la importación en lote
 * (que solo trae la portada) no se pierden las fotos, la descripción ni los
 * detalles que se cargaron antes desde la página del modelo.
 */
export function mergeModel(old, model, { keepRicher = false } = {}) {
  const next = { ...old, ...model, addedAt: old.addedAt };
  if (!keepRicher && !model.specs) delete next.specs; // en el formulario se pueden borrar los detalles
  if (!keepRicher && !model.produccion) delete next.produccion;
  if (keepRicher && old.produccion && !model.produccion) next.produccion = old.produccion;
  if (keepRicher) {
    if ((old.images || []).length > (model.images || []).length) next.images = old.images;
    if ((old.description || '').length > (model.description || '').length) next.description = old.description;
    if (old.specs && !model.specs) next.specs = old.specs;
    if (old.author && !model.author) next.author = old.author;
    if (old.tags?.length && !model.tags?.length) next.tags = old.tags;
    if (old.featured && !model.featured) next.featured = true;
    // El lote no trae licencia (queda "a confirmar"): se respeta la que ya se había revisado.
    if (old.licenseCode && model.licenseCode === 'consultar') { next.license = old.license; next.licenseCode = old.licenseCode; }
  }
  return next;
}

export async function upsertCurated(model) {
  const list = await listCurated();
  const i = list.findIndex((m) => m.id === model.id);
  if (i >= 0) list[i] = mergeModel(list[i], model);
  else list.unshift(model);
  await saveAll(list);
  return list.length;
}

/** Alta en lote (importación de una página de resultados de MakerWorld). */
export async function upsertManyCurated(models) {
  const list = await listCurated();
  const byId = new Map(list.map((m, i) => [m.id, i]));
  const fresh = [];
  for (const model of models) {
    if (byId.has(model.id)) {
      const i = byId.get(model.id);
      list[i] = mergeModel(list[i], model, { keepRicher: true });
    } else {
      fresh.push(model);
      byId.set(model.id, -1);
    }
  }
  const next = [...fresh, ...list];
  await saveAll(next);
  return { added: fresh.length, total: next.length };
}

export async function removeCurated(id) {
  const list = await listCurated();
  const next = list.filter((m) => m.id !== id);
  await saveAll(next);
  return next.length !== list.length;
}
