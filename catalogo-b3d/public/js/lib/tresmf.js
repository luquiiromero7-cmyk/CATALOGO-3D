// Lee un 3MF LAMINADO de Bambu Studio en el navegador (sin subirlo a ningún lado)
// y devuelve, por placa, el tiempo de impresión y los gramos de cada filamento.
// Los datos salen de Metadata/slice_info.config, que Bambu Studio escribe al laminar.
// También informa los perímetros y el relleno del perfil (Metadata/project_settings.config).

const NAMED = [
  ['Blanco', '#FFFFFF'], ['Negro', '#000000'], ['Gris', '#8E9089'], ['Gris claro', '#C8C8C8'], ['Plata', '#A6A9AA'],
  ['Rojo', '#E31E24'], ['Bordó', '#7A1C24'], ['Naranja', '#FF6A13'], ['Amarillo', '#F4EE2A'], ['Dorado', '#E4BD68'],
  ['Verde', '#00AE42'], ['Verde oscuro', '#1F5F3A'], ['Verde agua', '#1BA39C'], ['Celeste', '#56B7E6'], ['Azul', '#0A2CA5'],
  ['Violeta', '#5E43B7'], ['Rosa', '#F55A74'], ['Fucsia', '#EC008C'], ['Marrón', '#7D4B2A'], ['Beige', '#D7C49E'],
];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** Nombre de color más cercano al código (para mostrar "PLA Rojo" en lugar de "#E31E24"). */
export function colorName(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return 'Color';
  const [r, g, b] = rgb(hex);
  let best = NAMED[0], dist = Infinity;
  for (const n of NAMED) {
    const [R, G, B] = rgb(n[1]);
    const d = (r - R) ** 2 * 0.3 + (g - G) ** 2 * 0.59 + (b - B) ** 2 * 0.11;
    if (d < dist) { dist = d; best = n; }
  }
  return best[0];
}

/** Entradas del zip: Map nombre → función que devuelve el contenido como texto. */
async function readZip(buf) {
  const dv = new DataView(buf);
  let eocd = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 70000); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('El archivo no es un 3MF válido.');
  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const dec = new TextDecoder();
  const files = new Map();
  for (let n = 0; n < count && dv.getUint32(p, true) === 0x02014b50; n++) {
    const method = dv.getUint16(p + 10, true);
    const size = dv.getUint32(p + 20, true);
    const nameLen = dv.getUint16(p + 28, true);
    const extraLen = dv.getUint16(p + 30, true);
    const commentLen = dv.getUint16(p + 32, true);
    const local = dv.getUint32(p + 42, true);
    const name = dec.decode(new Uint8Array(buf, p + 46, nameLen));
    files.set(name, async () => {
      const start = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
      const raw = new Uint8Array(buf, start, size);
      if (method === 0) return dec.decode(raw);
      if (method !== 8) throw new Error('Compresión no soportada en el 3MF.');
      const stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return new Response(stream).text();
    });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return files;
}

const attr = (tag, name) => (new RegExp(`\\b${name}="([^"]*)"`).exec(tag) || [])[1] || '';
const meta = (block, key) => attr((new RegExp(`<metadata[^>]*key="${key}"[^>]*>`).exec(block) || [''])[0], 'value');

/**
 * @returns {{ placas: {nombre, horas, rinde, materiales: {color, hex, gramos}[]}[], perfil: {perimetros, relleno, material}, avisos: string[] }}
 */
export async function leer3mf(file) {
  const files = await readZip(await file.arrayBuffer());
  const get = (n) => (files.has(n) ? files.get(n)() : Promise.resolve(''));
  const info = await get('Metadata/slice_info.config');
  const plates = info.match(/<plate>[\s\S]*?<\/plate>/g) || [];
  const avisos = [];
  const placas = plates.map((b, i) => {
    const idx = meta(b, 'index') || String(i + 1);
    const horas = (Number(meta(b, 'prediction')) || 0) / 3600;
    const materiales = (b.match(/<filament\b[^>]*>/g) || []).map((f) => {
      const hex = (attr(f, 'color').match(/^#?[0-9a-f]{6}/i) || [''])[0].replace(/^#?/, '#').toUpperCase();
      return { color: colorName(hex), hex, gramos: Math.round((Number(attr(f, 'used_g')) || 0) * 10) / 10, tipo: attr(f, 'type') };
    }).filter((m) => m.gramos > 0);
    const objetos = (b.match(/<object\b[^>]*>/g) || []).filter((o) => attr(o, 'skipped') !== 'true').length;
    return { nombre: `Placa ${idx}`, horas: Math.round(horas * 100) / 100, rinde: 1, objetos, materiales };
  }).filter((p) => p.horas > 0 && p.materiales.length);
  if (!placas.length) {
    throw new Error('Este 3MF no está laminado. En Bambu Studio laminá todas las placas y exportá con «Exportar todas las placas laminadas» (.gcode.3mf), o guardá el proyecto después de laminar.');
  }
  // Perfil usado
  let perfil = {};
  try {
    const s = JSON.parse(await get('Metadata/project_settings.config') || '{}');
    const first = (v) => (Array.isArray(v) ? v[0] : v);
    perfil = {
      perimetros: parseInt(first(s.wall_loops), 10) || null,
      relleno: parseFloat(first(s.sparse_infill_density)) || null,
      material: first(s.filament_type) || null,
    };
  } catch { /* sin perfil */ }
  if (perfil.perimetros && perfil.perimetros !== 2) avisos.push(`El 3MF está laminado con ${perfil.perimetros} perímetros (el catálogo cotiza con 2).`);
  if (perfil.relleno != null && perfil.relleno !== 10) avisos.push(`El 3MF está laminado con ${perfil.relleno} % de relleno (el catálogo cotiza con 10 %).`);
  const tipos = new Set(placas.flatMap((p) => p.materiales.map((m) => m.tipo)).filter(Boolean));
  if ([...tipos].some((t) => !/^PLA/i.test(t))) avisos.push(`Usa ${[...tipos].join(', ')}: el catálogo cotiza todo como PLA.`);
  placas.forEach((p) => p.materiales.forEach((m) => delete m.tipo));
  return { placas, perfil, avisos };
}
