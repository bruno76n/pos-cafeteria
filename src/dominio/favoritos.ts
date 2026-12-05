import type { Venta } from './tipos.js';

/**
 * Favoritos de la pantalla de Orden: los productos más vendidos (por piezas) en las ventas dadas,
 * sin contar las canceladas. Devuelve hasta `limite` ids, del más vendido al menos (empate: el que
 * se vendió más recientemente primero). Solo lee ventas: no guarda nada.
 */
export function idsFavoritos(ventas: readonly Venta[], limite = 8): string[] {
  const piezas = new Map<string, { n: number; ultima: string }>();
  for (const venta of ventas) {
    if (venta.estado === 'cancelada') continue;
    for (const linea of venta.lineas) {
      const actual = piezas.get(linea.productoId) ?? { n: 0, ultima: '' };
      piezas.set(linea.productoId, {
        n: actual.n + linea.cantidad,
        ultima: venta.fecha > actual.ultima ? venta.fecha : actual.ultima,
      });
    }
  }
  return [...piezas.entries()]
    .sort(([, a], [, b]) => b.n - a.n || b.ultima.localeCompare(a.ultima))
    .slice(0, limite)
    .map(([id]) => id);
}
