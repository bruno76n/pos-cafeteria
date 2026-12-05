import { describe, expect, test } from 'vitest';
import { formatearMinutos, minutosDesde, textoComandas, tonoTiempo } from './tiempo';

describe('tiempo de las cuentas abiertas', () => {
  const abierta = '2026-12-04T14:40:00.000Z';
  const despues = (min: number, seg = 0) => Date.parse(abierta) + min * 60_000 + seg * 1000;

  test('cuenta minutos completos y nunca da negativo', () => {
    expect(minutosDesde(abierta, despues(0, 59))).toBe(0);
    expect(minutosDesde(abierta, despues(12, 30))).toBe(12);
    // Otra tablet con el reloj adelantado: la cuenta "se abrió en el futuro".
    expect(minutosDesde(abierta, despues(-3))).toBe(0);
    expect(minutosDesde('no es fecha', despues(5))).toBe(0);
  });

  test('se dice en minutos, horas o días', () => {
    expect(formatearMinutos(0)).toBe('0 min');
    expect(formatearMinutos(59)).toBe('59 min');
    expect(formatearMinutos(60)).toBe('1 h');
    expect(formatearMinutos(65)).toBe('1 h 5 min');
    expect(formatearMinutos(24 * 60)).toBe('1 d');
    expect(formatearMinutos(27 * 60 + 20)).toBe('1 d 3 h');
  });

  test('avisa desde los 10 minutos y se pone en rojo desde los 15', () => {
    expect(tonoTiempo(9)).toBe('normal');
    expect(tonoTiempo(10)).toBe('aviso');
    expect(tonoTiempo(14)).toBe('aviso');
    expect(tonoTiempo(15)).toBe('alto');
    expect(tonoTiempo(300)).toBe('alto');
  });

  test('comandas en singular y plural', () => {
    expect(textoComandas(0)).toBe('0 comandas');
    expect(textoComandas(1)).toBe('1 comanda');
    expect(textoComandas(3)).toBe('3 comandas');
  });
});
