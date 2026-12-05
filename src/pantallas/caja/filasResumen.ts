import type { FilaCifra } from '@/componentes/TablaCifras';
import { ventaCuenta } from '@/dominio/caja';
import { NOMBRE_METODO } from '@/dominio/cobro';
import { formatearDinero, type Centavos } from '@/dominio/dinero';
import { formatearFecha, formatearHora } from '@/dominio/fechas';
import type { MetodoPago, ResumenTurno, Turno, Venta } from '@/dominio/tipos';

const METODOS: MetodoPago[] = ['efectivo', 'tarjeta', 'transferencia'];

/** "+$45.00" / "−$80.00"; en cero, sin signo. */
export function conSigno(centavos: Centavos, signo: '+' | '−'): string {
  return centavos === 0 ? formatearDinero(0) : `${signo}${formatearDinero(centavos)}`;
}

/**
 * De dónde sale el efectivo esperado: fondo, ventas en efectivo, entradas, retiros, gastos y
 * devoluciones en efectivo (esta última solo si hubo).
 */
export function filasEfectivo(r: ResumenTurno): FilaCifra[] {
  return [
    { etiqueta: 'Fondo inicial', valor: formatearDinero(r.fondoInicial) },
    { etiqueta: 'Ventas en efectivo', valor: conSigno(r.porMetodo.efectivo, '+') },
    { etiqueta: 'Entradas', valor: conSigno(r.entradas, '+') },
    { etiqueta: 'Retiros', valor: conSigno(r.retiros, '−') },
    { etiqueta: 'Gastos', valor: conSigno(r.gastos.total, '−') },
    ...(r.devoluciones.efectivo > 0
      ? [{ etiqueta: 'Devoluciones en efectivo', valor: conSigno(r.devoluciones.efectivo, '−') }]
      : []),
  ];
}

/** Ventas del turno: total, por forma de pago, descuentos, cancelaciones y devoluciones. */
export function filasVentas(r: ResumenTurno): FilaCifra[] {
  return [
    { etiqueta: `Ventas (${r.ventas})`, valor: formatearDinero(r.totalVendido), fuerte: true },
    ...METODOS.map((m) => ({ etiqueta: NOMBRE_METODO[m], valor: formatearDinero(r.porMetodo[m]) })),
    ...(r.descuentos > 0 ? [{ etiqueta: 'Descuentos', valor: formatearDinero(r.descuentos) }] : []),
    {
      etiqueta: `Cancelaciones (${r.cancelaciones.cantidad})`,
      valor: formatearDinero(r.cancelaciones.importe),
    },
    {
      etiqueta: `Devoluciones (${r.devoluciones.cantidad})`,
      valor: formatearDinero(r.devoluciones.importe),
    },
  ];
}

export interface VentasDeMetodo {
  metodo: MetodoPago;
  nombre: string;
  /** Ventas vigentes con al menos un pago de este método (una venta combinada cuenta en los dos). */
  ventas: number;
  importe: Centavos;
}

/** Ventas vigentes del turno por forma de pago: cuántas y cuánto (el importe sale del resumen). */
export function ventasPorMetodo(ventas: Venta[], r: ResumenTurno): VentasDeMetodo[] {
  const vigentes = ventas.filter(ventaCuenta);
  return METODOS.map((metodo) => ({
    metodo,
    nombre: NOMBRE_METODO[metodo],
    ventas: vigentes.filter((v) => v.pagos.some((p) => p.metodo === metodo && p.monto > 0)).length,
    importe: r.porMetodo[metodo],
  }));
}

/** "Turno abierto por Ana a las 07:02" (y la fecha si viene de otro día). */
export function textoTurno(turno: Pick<Turno, 'abiertoPor' | 'abiertoEn'>, deOtroDia = false): string {
  return `Turno abierto por ${turno.abiertoPor.nombre} a las ${formatearHora(turno.abiertoEn)}${
    deOtroDia ? ` del ${formatearFecha(turno.abiertoEn)}` : ''
  }`;
}
