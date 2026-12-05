import { describe, expect, it } from 'vitest';
import {
  contar,
  enumerar,
  etiquetaDia,
  etiquetaHora,
  fechaLarga,
  pesosCortos,
  textoRango,
} from './textos.js';

describe('textos de lectura', () => {
  it('fecha larga con el día de la semana y el año solo si es otro', () => {
    expect(fechaLarga('2026-12-04')).toBe('Viernes 4 de diciembre');
    expect(fechaLarga('2026-11-30', '2026-12-04')).toBe('Lunes 30 de noviembre');
    expect(fechaLarga('2025-12-31', '2026-01-02')).toBe('Miércoles 31 de diciembre de 2025');
  });

  it('rango en una línea corta', () => {
    const hoy = '2026-12-04';
    expect(textoRango({ desde: hoy, hasta: hoy }, hoy)).toBe('Viernes 4 de diciembre');
    expect(textoRango({ desde: '2026-12-01', hasta: hoy }, hoy)).toBe('1 – 4 dic');
    expect(textoRango({ desde: '2026-11-30', hasta: hoy }, hoy)).toBe('30 nov – 4 dic');
    expect(textoRango({ desde: '2025-12-29', hasta: '2026-01-02' }, '2026-01-05')).toBe(
      '29 dic 2025 – 2 ene',
    );
    expect(textoRango({ desde: '2025-10-01', hasta: '2025-11-15' }, hoy)).toBe('1 oct – 15 nov 2025');
  });

  it('etiquetas de barras por día y por hora', () => {
    expect(etiquetaDia('2026-11-30', 7)).toBe('Lun 30');
    expect(etiquetaDia('2026-12-06', 7)).toBe('Dom 6');
    expect(etiquetaDia('2026-12-04', 31)).toBe('4');
    expect(etiquetaDia('2026-12-04', 60)).toBe('4/12');
    expect(etiquetaHora('08:00')).toBe('8:00');
    expect(etiquetaHora('14:00')).toBe('14:00');
  });

  it('pesos redondeados, plurales y enumeraciones', () => {
    expect(pesosCortos(186050)).toBe('$1,861');
    expect(pesosCortos(0)).toBe('$0');
    expect(contar(1, 'venta', 'ventas')).toBe('1 venta');
    expect(contar(0, 'venta', 'ventas')).toBe('0 ventas');
    expect(enumerar(['a'])).toBe('a');
    expect(enumerar(['a', 'b'])).toBe('a y b');
    expect(enumerar(['a', 'b', 'c'])).toBe('a, b y c');
  });
});
