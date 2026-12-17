// Precio estimado por unidad para el catálogo.
// Usa la misma lógica que el Cotizador B3D: material + hora de máquina
// (amortización, luz, repuestos y gastos fijos) + fallas + mano de obra,
// y después comisiones, impuestos y margen. El cliente solo ve el precio final.
//
// COSTOS: actualizados el 17/12/2026. El detalle de cómo se calcularon queda fuera del repositorio (es público).
// Perfil con el que se laminan todos los productos del catálogo.
export const PERFIL = { material: 'PLA', perimetros: 2, relleno: 10 };

export const COSTOS = {
  kgPLA: 24000,        // $ por kilo de PLA
  desperdicio: 5,      // % de purga, torre y pruebas
  amortizacion: 136,   // $ por hora de máquina
  luz: 118,            // $ por hora de máquina
  repuestos: 20,       // $ por hora de máquina
  fijos: 845,          // $ por hora de máquina (gastos fijos del mes repartidos)
  fallas: 5,           // % sobre material y máquina
  horaOperario: 4150,  // $
  minPorPlaca: 5,      // retirar y relanzar
  minPorUnidad: 1,     // post-proceso base por unidad
  comision: 0, iibb: 3.5, cobro: 0, debitos: 1.2, // % sobre la venta (venta directa, efectivo o transferencia)
  iva: 21,             // %
  margen: 40,          // % de ganancia neta buscada
  redondeo: 100,       // redondear el precio final hacia arriba a este múltiplo
};

/** Totales de la producción (modelo.produccion): gramos por color, gramos y horas por unidad. */
export function resumenFicha(ficha) {
  const colores = new Map();
  let gramos = 0, horas = 0;
  for (const p of ficha?.placas || []) {
    const rinde = Math.max(1, Number(p.rinde) || 1);
    horas += (Number(p.horas) || 0) / rinde;
    for (const m of p.materiales || []) {
      const g = (Number(m.gramos) || 0) / rinde;
      gramos += g;
      const prev = colores.get(m.color) || { color: m.color, hex: m.hex, gramos: 0 };
      prev.gramos += g;
      colores.set(m.color, prev);
    }
  }
  return { gramos, horas, colores: [...colores.values()] };
}

/** Precio final por unidad, IVA incluido. Devuelve null si la ficha no tiene datos. */
export function precioUnidad(ficha, c = COSTOS) {
  const placas = ficha?.placas || [];
  if (!placas.length) return null;
  const hMaq = c.amortizacion + c.luz + c.repuestos;
  let costo = 0;
  for (const p of placas) {
    const rinde = Math.max(1, Number(p.rinde) || 1);
    const horas = Number(p.horas) || 0;
    const gramos = (p.materiales || []).reduce((a, m) => a + (Number(m.gramos) || 0), 0) * (1 + c.desperdicio / 100);
    const material = gramos / 1000 * c.kgPLA;
    const maquina = horas * (hMaq + c.fijos);
    const fallas = (material + horas * hMaq) * c.fallas / 100;
    const mano = (c.minPorPlaca + rinde * c.minPorUnidad) / 60 * c.horaOperario;
    costo += (material + maquina + fallas + mano) / rinde;
  }
  if (!(costo > 0)) return null;
  const iva = c.iva / 100;
  const k = (c.comision + c.iibb) / 100 + (c.cobro + c.debitos) / 100 * (1 + iva);
  const d = 1 - k - c.margen / 100;
  if (d <= 0) return null;
  const final = costo / d * (1 + iva);
  const r = Math.max(1, c.redondeo);
  return Math.ceil(final / r) * r;
}

const ars = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });
export const pesos = (n) => ars.format(Math.round(n || 0)).replace(/ /g, ' ');
export const horasTxt = (h) => {
  const min = Math.round(h * 60);
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`;
};
