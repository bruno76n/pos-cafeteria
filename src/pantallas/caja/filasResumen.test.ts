import { describe, expect, it } from 'vitest';
import { resumirTurno } from '@/dominio/caja';
import type { Movimiento } from '@/dominio/tipos';
import { ventaPrueba } from '@/pruebas/datosPrueba';
import { conSigno, filasEfectivo, filasVentas, textoTurno, ventasPorMetodo } from './filasResumen';

const turno = { id: 'turno-1', fondoInicial: 50000 };
const usuario = { id: 'ana', nombre: 'Ana' };
const movimiento = (tipo: Movimiento['tipo'], monto: number, anulado = false): Movimiento => ({
  id: `${tipo}-${monto}`,
  turnoId: 'turno-1',
  dispositivoId: 'caja-1',
  tipo,
  categoria: tipo === 'gasto' ? 'Hielo' : null,
  concepto: '',
  monto,
  usuario,
  fecha: '2026-09-19T15:00:00.000Z',
  dia: '2026-09-19',
  anulado,
  actualizadoEn: '2026-09-19T15:00:00.000Z',
});

const ventas = [
  ventaPrueba({ id: 'v1', total: 10000, pagos: [{ metodo: 'efectivo', monto: 10000, recibido: 10000 }] }),
  ventaPrueba({
    id: 'v2',
    total: 20000,
    pagos: [
      { metodo: 'efectivo', monto: 5000, recibido: 5000 },
      { metodo: 'tarjeta', monto: 15000 },
    ],
  }),
  ventaPrueba({ id: 'v3', total: 9000, estado: 'cancelada' }),
];

const resumen = resumirTurno({
  turno,
  ventas,
  movimientos: [movimiento('entrada', 20000), movimiento('gasto', 8000), movimiento('retiro', 30000, true)],
  devoluciones: [],
});

describe('filas de Caja', () => {
  it('conSigno: signo solo si no es cero', () => {
    expect(conSigno(4500, '+')).toBe('+$45.00');
    expect(conSigno(8000, '−')).toBe('−$80.00');
    expect(conSigno(0, '−')).toBe('$0.00');
  });

  it('efectivo: fondo, ventas en efectivo, entradas, retiros (sin anulados) y gastos', () => {
    expect(filasEfectivo(resumen).map((f) => [f.etiqueta, f.valor])).toEqual([
      ['Fondo inicial', '$500.00'],
      ['Ventas en efectivo', '+$150.00'],
      ['Entradas', '+$200.00'],
      ['Retiros', '$0.00'],
      ['Gastos', '−$80.00'],
    ]);
  });

  it('ventas por método: una venta combinada cuenta en los dos; las canceladas no', () => {
    expect(ventasPorMetodo(ventas, resumen)).toEqual([
      { metodo: 'efectivo', nombre: 'Efectivo', ventas: 2, importe: 15000 },
      { metodo: 'tarjeta', nombre: 'Tarjeta', ventas: 1, importe: 15000 },
      { metodo: 'transferencia', nombre: 'Transferencia', ventas: 0, importe: 0 },
    ]);
    expect(filasVentas(resumen)[0]).toMatchObject({ etiqueta: 'Ventas (2)', valor: '$300.00' });
    expect(filasVentas(resumen).at(-2)).toMatchObject({ etiqueta: 'Cancelaciones (1)', valor: '$90.00' });
  });

  it('texto del turno con la fecha si viene de otro día', () => {
    const t = { abiertoPor: usuario, abiertoEn: '2026-09-19T13:02:00.000Z' };
    expect(textoTurno(t)).toBe('Turno abierto por Ana a las 07:02');
    expect(textoTurno(t, true)).toBe('Turno abierto por Ana a las 07:02 del 19/09/2026');
  });
});
