// ─────────────────────────────────────────────────────────────────────────────
// DATOS DE DEMOSTRACIÓN
// Estos modelos NO son publicaciones reales de MakerWorld. Sirven para probar el
// catálogo mientras se conecta una fuente real. Por eso:
//   • isDemo: true            → la interfaz los marca como "DEMO".
//   • makerworldUrl: null     → no se inventan enlaces a MakerWorld.
//   • images: []              → se dibujan ilustraciones (ver illustrations.js).
// ─────────────────────────────────────────────────────────────────────────────

const C = {
  red: '#E31E24', white: '#F1F1EF', black: '#2B2E35', orange: '#F28C28', teal: '#1BA39C',
  yellow: '#F5C518', blue: '#2F6FDE', green: '#3BAA5C', purple: '#7B4FD6', wood: '#C89B6D', grey: '#9AA0A6', bordo: '#650D16',
};

const raw = [
  ['Posavasos hexagonal panal', 'hogar', 'coaster', [C.yellow, C.black, C.white], 'Posavasos con textura de panal de abejas. Base antideslizante y bordes redondeados. Se puede fabricar en set de 4 o 6 unidades.', ['posavasos', 'cocina', 'mesa', 'panal', 'set'], true],
  ['Set de posavasos con soporte', 'hogar', 'coaster', [C.wood, C.teal, C.red], 'Juego de posavasos apilables con base organizadora. Ideal para regalar o para bares y cafeterías con logo propio.', ['posavasos', 'set', 'bar', 'cafeteria', 'regalo'], false],
  ['Maceta geométrica low-poly', 'hogar', 'pot', [C.white, C.teal, C.black], 'Maceta facetada de estilo low-poly con agujero de drenaje. Disponible en varios tamaños para suculentas y plantas de interior.', ['maceta', 'planta', 'suculenta', 'jardin', 'decoracion'], true],
  ['Maceta con autorriego', 'hogar', 'pot', [C.green, C.white], 'Maceta de dos piezas con reservorio de agua inferior. Mantiene la humedad de la tierra durante varios días.', ['maceta', 'autorriego', 'planta', 'interior'], false],
  ['Florero espiral', 'hogar', 'vase', [C.red, C.purple, C.white], 'Florero de paredes finas con giro helicoidal, impreso en modo jarrón. Pieza decorativa liviana y llamativa.', ['florero', 'jarron', 'decoracion', 'espiral'], true],
  ['Soporte de celular ajustable', 'organizacion', 'phone', [C.black, C.red, C.white], 'Soporte de escritorio con ángulo regulable para celulares y tablets pequeñas. Ranura para el cable del cargador.', ['soporte', 'celular', 'telefono', 'escritorio', 'tablet'], true],
  ['Soporte de celular para rejilla de auto', 'automotor', 'phone', [C.black, C.grey], 'Soporte que se fija a la rejilla de ventilación del auto. Sujeción firme y fácil de colocar.', ['soporte', 'celular', 'auto', 'rejilla', 'gps'], false],
  ['Organizador modular de escritorio', 'organizacion', 'organizer', [C.white, C.blue, C.black], 'Módulos encastrables para lapiceras, clips y notas. Se combinan según el espacio disponible.', ['organizador', 'escritorio', 'oficina', 'lapicero', 'modular'], true],
  ['Organizador de cables', 'organizacion', 'clip', [C.black, C.red], 'Clips adhesivos para ordenar cables de cargadores y periféricos en escritorios y mesas de luz.', ['organizador', 'cables', 'clip', 'escritorio'], false],
  ['Dragón articulado', 'juguetes', 'dragon', [C.purple, C.red, C.teal], 'Dragón de piezas articuladas que se imprime en una sola pieza, sin ensamblaje. Uno de los juguetes más pedidos.', ['dragon', 'articulado', 'juguete', 'figura', 'fidget'], true],
  ['Robot articulado', 'juguetes', 'figure', [C.blue, C.orange, C.grey], 'Figura de robot con brazos y piernas móviles. Ideal para juguetes, souvenirs o escritorios.', ['figura', 'robot', 'articulado', 'juguete'], false],
  ['Llavero personalizado con nombre', 'personalizados', 'keychain', [C.red, C.blue, C.black], 'Llavero con nombre o texto en relieve. Se puede hacer en uno o dos colores.', ['llavero', 'nombre', 'personalizado', 'regalo'], true],
  ['Llavero con logo de empresa', 'regalos', 'keychain', [C.bordo, C.white, C.yellow], 'Llaveros con logo o marca para eventos, clientes y merchandising corporativo.', ['llavero', 'logo', 'empresa', 'merchandising', 'evento'], false],
  ['Soporte para auriculares', 'organizacion', 'headphones', [C.black, C.white, C.red], 'Soporte de escritorio para auriculares tipo vincha con base estable.', ['soporte', 'auriculares', 'escritorio', 'gamer'], true],
  ['Engranaje recto de repuesto', 'repuestos', 'gear', [C.white, C.black], 'Engranaje recto para reemplazo en mecanismos, persianas o electrodomésticos. Se fabrica a medida a partir de la pieza original.', ['repuesto', 'engranaje', 'pieza', 'mecanismo'], true],
  ['Perilla de repuesto para cocina', 'repuestos', 'knob', [C.black, C.grey, C.white], 'Perilla para hornos y anafes. Se adapta el eje según la marca del artefacto.', ['repuesto', 'perilla', 'cocina', 'horno', 'anafe'], false],
  ['Tapa de válvula para moto', 'automotor', 'knob', [C.red, C.black], 'Tapas de válvula personalizadas para motos y bicicletas.', ['moto', 'valvula', 'tapa', 'bicicleta', 'repuesto'], false],
  ['Gancho portabolsas para auto', 'automotor', 'clip', [C.grey, C.black], 'Gancho que se fija al apoyacabezas para colgar bolsas y carteras.', ['auto', 'gancho', 'bolsas', 'apoyacabezas'], false],
  ['Soporte de pared para herramientas', 'herramientas', 'wrench', [C.orange, C.black], 'Soporte para colgar llaves y destornilladores en tableros perforados o en la pared del taller.', ['herramientas', 'taller', 'soporte', 'pared', 'llave'], true],
  ['Calibre de roscas', 'herramientas', 'wrench', [C.yellow, C.blue], 'Plantilla de medición rápida para tornillos y roscas métricas.', ['herramientas', 'calibre', 'medicion', 'tornillo', 'rosca'], false],
  ['Maqueta de casa modular', 'arquitectura', 'house', [C.white, C.wood], 'Maqueta de vivienda a escala con techo desmontable. Útil para presentaciones de proyectos.', ['maqueta', 'arquitectura', 'casa', 'escala'], true],
  ['Maqueta de edificio a escala', 'arquitectura', 'house', [C.grey, C.white], 'Volumen de edificio para maquetas urbanas y estudios de arquitectura.', ['maqueta', 'edificio', 'arquitectura', 'urbano'], false],
  ['Soporte de bobina de filamento', 'impresora3d', 'organizer', [C.black, C.red], 'Soporte con rodamientos para que la bobina de filamento gire suave al imprimir.', ['impresora', 'filamento', 'bobina', 'soporte'], false],
  ['Casco de cosplay galáctico', 'cosplay', 'trophy', [C.white, C.black], 'Casco para disfraz impreso en partes, listo para lijar y pintar.', ['cosplay', 'casco', 'disfraz'], false],
  ['Sistema solar didáctico', 'educacion', 'knob', [C.blue, C.yellow, C.orange], 'Maqueta del sistema solar para el aula, con planetas encastrables.', ['educacion', 'escuela', 'ciencia', 'planetas'], false],
  ['Trofeo personalizado', 'regalos', 'trophy', [C.yellow, C.red, C.white], 'Trofeo con base para grabar nombre, fecha o logo. Ideal para torneos y eventos.', ['trofeo', 'regalo', 'evento', 'personalizado', 'premio'], true],
  ['Lámpara de mesa decorativa', 'especiales', 'lamp', [C.white, C.orange], 'Pantalla de lámpara con difusión suave de luz. Pieza especial de decoración.', ['lampara', 'luz', 'decoracion', 'especial'], false],
  ['Engranaje planetario de exhibición', 'especiales', 'gear', [C.teal, C.orange], 'Mecanismo planetario funcional para exhibición, enseñanza o escritorio.', ['engranaje', 'mecanismo', 'exhibicion', 'educativo', 'especial'], false],
  ['Soporte de matafuego para auto', 'automotor', 'organizer', [C.red, C.black], 'Soporte para fijar el matafuego bajo el asiento o en el baúl.', ['auto', 'matafuego', 'soporte', 'seguridad'], false],
];

import { normalizeCategory } from './categories.js';

export const DEMO_MODELS = raw.map(([title, category0, kind, colors, description, tags, featured], i) => { const category = normalizeCategory({ title, category: category0, tags }); return {
  id: `demo-${String(i + 1).padStart(3, '0')}`,
  source: 'demo',
  isDemo: true,
  title,
  description,
  category,
  tags,
  featured,
  author: null,
  license: null,
  makerworldUrl: null,
  images: [],
  illustration: { kind, colors },
}; });
