// Categorías del catálogo: las mismas que usa MakerWorld (Household, Toys & Games, Tools, Hobby & DIY,
// 3D Printer, Art, Miniatures, Props & Cosplays, Fashion, Education), para que cargar sea directo.
//   mwCat: nombre de la categoría en las direcciones de MakerWorld (/3d-models/NNN-<mwCat>).
//   mw / more: búsquedas sugeridas en MakerWorld (en inglés dan más resultados).
//   keywords: palabras (en castellano y en inglés) para buscar y para ubicar cada modelo.
export const CATEGORIES = [
  { id: 'hogar', mwCat: 'household', mw: ['planter', 'vase', 'coaster', 'desk organizer'], more: ['lamp', 'kitchen', 'bathroom', 'wall hook', 'cable organizer', 'storage box', 'phone stand', 'headphone stand'], name: 'Hogar', short: 'Hogar', kind: 'vase', color: '#1BA39C', keywords: ['hogar', 'casa', 'decoracion', 'deco', 'cocina', 'baño', 'maceta', 'florero', 'posavasos', 'organizador', 'oficina', 'escritorio', 'lampara', 'soporte', 'gancho', 'household', 'home', 'kitchen', 'bathroom', 'planter', 'pot', 'vase', 'coaster', 'organizer', 'lamp', 'shelf', 'hook', 'holder', 'stand', 'storage', 'box', 'desk'] },
  { id: 'juguetes', mwCat: 'toys-and-games', mw: ['articulated dragon', 'flexi', 'fidget toy', 'puzzle'], more: ['board game', 'toy car', 'marble run', 'dice', 'animal', 'figure'], name: 'Juguetes y juegos', short: 'Juguetes', kind: 'dragon', color: '#7B4FD6', keywords: ['juguete', 'juego', 'figura', 'articulado', 'dragon', 'muñeco', 'chicos', 'rompecabezas', 'dados', 'toy', 'toys', 'game', 'games', 'fidget', 'flexi', 'puzzle', 'dice', 'articulated', 'figure', 'marble'] },
  { id: 'herramientas', mwCat: 'tools', mw: ['tool holder', 'clamp', 'measuring', 'drill'], more: ['screwdriver holder', 'workshop', 'battery holder', 'gridfinity', 'wall mount tools', 'caliper'], name: 'Herramientas', short: 'Herramientas', kind: 'wrench', color: '#F28C28', keywords: ['herramienta', 'herramientas', 'taller', 'llave', 'calibre', 'medicion', 'taladro', 'destornillador', 'morsa', 'tool', 'tools', 'wrench', 'clamp', 'drill', 'screwdriver', 'caliper', 'gridfinity', 'workshop', 'measuring'] },
  { id: 'hobby', mwCat: 'hobby-and-diy', mw: ['rc car', 'drone', 'electronics case', 'raspberry pi case'], more: ['bike', 'car accessories', 'camera mount', 'replacement part', 'knob', 'bracket', 'motorcycle', 'fishing'], name: 'Hobby y DIY', short: 'Hobby y DIY', kind: 'gear', color: '#5E6670', keywords: ['hobby', 'diy', 'electronica', 'auto', 'moto', 'bici', 'bicicleta', 'repuesto', 'pieza', 'perilla', 'engranaje', 'bisagra', 'pesca', 'rc', 'drone', 'arduino', 'raspberry', 'gopro', 'camera', 'car', 'bike', 'motorcycle', 'replacement', 'spare', 'part', 'knob', 'gear', 'hinge', 'bracket', 'mount', 'electronics', 'fishing'] },
  { id: 'impresora3d', mwCat: '3d-printer', mw: ['bambu lab', 'spool holder', 'ams', 'filament dryer'], more: ['nozzle', 'printer enclosure', 'calibration', 'purge', 'toolhead', 'build plate'], name: 'Impresora 3D', short: 'Impresora 3D', kind: 'organizer', color: '#2B2E35', keywords: ['impresora', 'filamento', 'bobina', 'boquilla', 'printer', 'bambu', 'spool', 'filament', 'ams', 'nozzle', 'extruder', 'enclosure', 'calibration', 'purge', 'toolhead', 'p1s', 'x1c', 'a1'] },
  { id: 'arte', mwCat: 'art', mw: ['sculpture', 'wall art', 'lithophane', 'statue'], more: ['bust', 'relief', 'kinetic', 'spiral vase', 'ornament', 'trophy'], name: 'Arte', short: 'Arte', kind: 'lamp', color: '#650D16', keywords: ['arte', 'escultura', 'cuadro', 'estatua', 'busto', 'adorno', 'trofeo', 'litofania', 'art', 'sculpture', 'statue', 'bust', 'lithophane', 'relief', 'ornament', 'trophy', 'kinetic'] },
  { id: 'miniaturas', mwCat: 'miniatures', mw: ['miniature', 'tabletop', 'terrain', 'diorama'], more: ['dnd', 'warhammer', 'scale model', 'tiny house', 'architecture model', 'building'], name: 'Miniaturas', short: 'Miniaturas', kind: 'house', color: '#C89B6D', keywords: ['miniatura', 'miniaturas', 'maqueta', 'arquitectura', 'edificio', 'escala', 'miniature', 'miniatures', 'terrain', 'diorama', 'tabletop', 'dnd', 'warhammer', 'architecture', 'building'] },
  { id: 'cosplay', mwCat: 'props-and-cosplays', mw: ['cosplay', 'helmet', 'mask', 'sword'], more: ['prop', 'armor', 'wand', 'shield'], name: 'Props y cosplay', short: 'Cosplay', kind: 'trophy', color: '#F5C518', keywords: ['cosplay', 'casco', 'mascara', 'espada', 'disfraz', 'escudo', 'varita', 'prop', 'props', 'helmet', 'mask', 'sword', 'armor', 'wand', 'shield'] },
  { id: 'moda', mwCat: 'fashion', mw: ['keychain', 'earrings', 'bracelet', 'ring'], more: ['necklace', 'bag', 'sunglasses', 'hair clip', 'name tag', 'bookmark'], name: 'Moda y accesorios', short: 'Moda', kind: 'keychain', color: '#E31E24', keywords: ['moda', 'llavero', 'aros', 'pulsera', 'anillo', 'collar', 'cartera', 'accesorio', 'fashion', 'keychain', 'earring', 'earrings', 'bracelet', 'ring', 'necklace', 'jewelry', 'bag', 'wallet', 'sunglasses'] },
  { id: 'educacion', mwCat: 'education', mw: ['education', 'anatomy model', 'math', 'science'], more: ['globe', 'solar system', 'geometry', 'teaching aid'], name: 'Educación', short: 'Educación', kind: 'knob', color: '#3BAA5C', keywords: ['educacion', 'escuela', 'ciencia', 'matematica', 'didactico', 'education', 'educational', 'anatomy', 'math', 'science', 'geometry', 'globe', 'teaching'] },
];

/** Categorías viejas del catálogo → la nueva más parecida (si el título no alcanza para ubicarlo). */
export const LEGACY_CATEGORIES = { organizacion: 'hogar', repuestos: 'hobby', automotor: 'hobby', arquitectura: 'miniaturas', personalizados: 'moda', regalos: 'arte', especiales: 'arte' };

const plain = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
// Orden de prioridad: primero las más específicas, "Hogar" al final (es la más general).
const PRIORITY = ['impresora3d', 'cosplay', 'miniaturas', 'educacion', 'moda', 'juguetes', 'herramientas', 'arte', 'hobby', 'hogar'];
const RULES = PRIORITY.map((id) => {
  const c = CATEGORIES.find((x) => x.id === id);
  const words = [...new Set([...c.keywords, ...c.mw, ...(c.more || [])].map(plain))].sort((x, y) => y.length - x.length);
  return { id, re: new RegExp(`(^|[^a-z0-9])(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})($|[^a-z0-9])`) };
});

/** Categoría que corresponde a un texto (título, búsqueda o categoría de MakerWorld), o '' si no hay pistas. */
export function categoryForText(text) {
  const t = plain(text).replace(/[-_]+/g, ' ');
  if (!t.trim()) return '';
  const byMwCat = CATEGORIES.find((c) => new RegExp(`(^|[^a-z])${c.mwCat.replace(/-/g, ' ')}($|[^a-z])`).test(t));
  if (byMwCat) return byMwCat.id;
  const exact = CATEGORIES.find((c) => [...c.mw, ...(c.more || [])].some((w) => plain(w) === t.trim()));
  if (exact) return exact.id;
  return (RULES.find((r) => r.re.test(t)) || {}).id || '';
}

/** Ubica un modelo en una categoría actual: si ya tiene una válida la respeta; si no, por título y categoría vieja. */
export function normalizeCategory(model) {
  const cur = model && model.category;
  if (CATEGORIES.some((c) => c.id === cur)) return cur;
  return categoryForText([model?.title, ...(model?.tags || [])].join(' ')) || LEGACY_CATEGORIES[cur] || 'hogar';
}

export const categoryById = (id) => CATEGORIES.find((c) => c.id === id) || null;

// Búsquedas sugeridas (chips rápidos en el inicio).
export const QUICK_SEARCHES = ['Posavasos', 'Macetas', 'Soportes', 'Repuestos', 'Llaveros', 'Organizadores', 'Figuras', 'Cosplay'];
