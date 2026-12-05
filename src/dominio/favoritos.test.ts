import { describe, expect, test } from 'vitest';
import { ventaPrueba } from '../pruebas/datosPrueba.js';
import { idsFavoritos } from './favoritos.js';
import type { Venta } from './tipos.js';

const base = ventaPrueba().lineas[0]!;
const venta = (fecha: string, piezas: [string, number][], estado: Venta['estado'] = 'pagada'): Venta =>
  ventaPrueba({
    fecha,
    estado,
    lineas: piezas.map(([productoId, cantidad], i) => ({
      ...base,
      id: `${fecha}-${i}`,
      productoId,
      cantidad,
    })),
  });

describe('favoritos', () => {
  test('ordena por piezas vendidas y respeta el límite', () => {
    const ventas = [
      venta('2026-09-19T10:00:00Z', [
        ['latte', 1],
        ['crepa', 3],
      ]),
      venta('2026-09-19T11:00:00Z', [
        ['latte', 1],
        ['agua', 1],
        ['brownie', 1],
      ]),
    ];
    expect(idsFavoritos(ventas, 2)).toEqual(['crepa', 'latte']);
  });

  test('no cuenta las ventas canceladas', () => {
    const ventas = [
      venta('2026-09-19T10:00:00Z', [['latte', 1]]),
      venta('2026-09-19T11:00:00Z', [['crepa', 5]], 'cancelada'),
    ];
    expect(idsFavoritos(ventas)).toEqual(['latte']);
  });

  test('en empate va primero lo vendido más recientemente', () => {
    const ventas = [
      venta('2026-09-19T10:00:00Z', [['latte', 1]]),
      venta('2026-09-19T12:00:00Z', [['agua', 1]]),
    ];
    expect(idsFavoritos(ventas)).toEqual(['agua', 'latte']);
  });

  test('sin ventas no hay favoritos', () => {
    expect(idsFavoritos([])).toEqual([]);
  });
});
