// Categorías visuales del catálogo. mw: búsquedas sugeridas en MakerWorld (en inglés dan más resultados).
// Funcionan como filtros; la búsqueda libre
// no se limita a ellas.
export const CATEGORIES = [
  { id: 'hogar', mw: ['planter', 'vase', 'coaster', 'lamp'], more: ['wall art', 'kitchen', 'bathroom', 'plant pot'], name: 'Hogar y decoración', short: 'Hogar', kind: 'vase', color: '#1BA39C', keywords: ['hogar', 'casa', 'decoracion', 'deco', 'cocina', 'maceta', 'florero', 'posavasos'] },
  { id: 'juguetes', mw: ['articulated dragon', 'flexi', 'fidget toy', 'figure'], more: ['puzzle', 'board game', 'toy car', 'animal'], name: 'Juguetes y figuras', short: 'Juguetes', kind: 'dragon', color: '#7B4FD6', keywords: ['juguete', 'figura', 'articulado', 'dragon', 'muñeco', 'chicos'] },
  { id: 'organizacion', mw: ['desk organizer', 'cable organizer', 'pen holder', 'headphone stand'], more: ['drawer organizer', 'gridfinity', 'storage box', 'phone stand'], name: 'Organización y oficina', short: 'Oficina', kind: 'organizer', color: '#2F6FDE', keywords: ['organizador', 'oficina', 'escritorio', 'soporte', 'cables'] },
  { id: 'herramientas', mw: ['tool holder', 'wall mount tools', 'clamp', 'measuring'], more: ['drill holder', 'workshop', 'screwdriver holder', 'battery holder'], name: 'Herramientas', short: 'Herramientas', kind: 'wrench', color: '#F28C28', keywords: ['herramienta', 'taller', 'llave', 'calibre', 'medicion'] },
  { id: 'repuestos', mw: ['replacement part', 'knob', 'hinge', 'bracket'], more: ['clip', 'appliance part', 'spare part', 'cap'], name: 'Repuestos y soluciones técnicas', short: 'Repuestos', kind: 'gear', color: '#5E6670', keywords: ['repuesto', 'pieza', 'engranaje', 'perilla', 'tecnico', 'reemplazo'] },
  { id: 'automotor', mw: ['car phone holder', 'car accessories', 'motorcycle', 'car hook'], more: ['bike', 'car cup holder', 'car vent', 'helmet holder'], name: 'Automotor y motocicletas', short: 'Automotor', kind: 'phone', color: '#2B2E35', keywords: ['auto', 'moto', 'automotor', 'vehiculo', 'coche'] },
  { id: 'arquitectura', mw: ['architecture model', 'house model', 'building', 'miniature'], more: ['terrain', 'diorama', 'scale model', 'tiny house'], name: 'Arquitectura y maquetas', short: 'Maquetas', kind: 'house', color: '#C89B6D', keywords: ['arquitectura', 'maqueta', 'edificio', 'casa', 'escala'] },
  { id: 'personalizados', mw: ['keychain', 'name sign', 'custom tag', 'bookmark'], more: ['nameplate', 'phone case', 'custom keychain', 'door sign'], name: 'Accesorios personalizados', short: 'Personalizados', kind: 'keychain', color: '#E31E24', keywords: ['personalizado', 'nombre', 'llavero', 'custom'] },
  { id: 'regalos', mw: ['gift box', 'trophy', 'ornament', 'gift'], more: ['christmas', 'medal', 'gift card holder', 'valentine'], name: 'Regalos y merchandising', short: 'Regalos', kind: 'trophy', color: '#F5C518', keywords: ['regalo', 'merchandising', 'merch', 'empresa', 'logo', 'trofeo', 'evento'] },
  { id: 'especiales', mw: ['lithophane', 'mechanism', 'gear', 'kinetic'], more: ['print in place', 'articulated', 'spiral vase', 'moon lamp'], name: 'Modelos especiales', short: 'Especiales', kind: 'lamp', color: '#650D16', keywords: ['especial', 'lampara', 'exhibicion', 'mecanismo'] },
];

export const categoryById = (id) => CATEGORIES.find((c) => c.id === id) || null;

// Búsquedas sugeridas (chips rápidos en el inicio).
export const QUICK_SEARCHES = ['Posavasos', 'Macetas', 'Soportes', 'Repuestos', 'Llaveros', 'Organizadores', 'Figuras', 'Auto'];
