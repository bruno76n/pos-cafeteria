import { describe, expect, test } from 'vitest';
import { COLOR_FAVORITOS, colorDeGrupo, colorParaGrupoNuevo, PALETA_GRUPOS } from './paleta';

const luminancia = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a: string, b: string) => {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m) as [number, number];
  return (x + 0.05) / (y + 0.05);
};

describe('paleta de grupos', () => {
  test('cada par se lee con contraste de al menos 4.5:1 y no se repiten', () => {
    for (const c of PALETA_GRUPOS) expect(contraste(c.fondo, c.texto)).toBeGreaterThanOrEqual(4.5);
    expect(new Set(PALETA_GRUPOS.map((c) => c.fondo)).size).toBe(PALETA_GRUPOS.length);
  });

  test('los cinco pares de la dirección B están tal cual', () => {
    const pares = PALETA_GRUPOS.map((c) => `${c.fondo}/${c.texto}`);
    for (const par of [
      '#e8eaf6/#2e3a7d',
      '#ffe1ad/#5b3500',
      '#d3f0bf/#1f4612',
      '#f1d6c2/#5c2b0c',
      '#ffd0dc/#6a1328',
    ])
      expect(pares).toContain(par);
    expect(COLOR_FAVORITOS.fondo).toBe('#e8eaf6');
  });

  test('un grupo guarda el fondo y se reconoce sin importar mayúsculas', () => {
    expect(colorDeGrupo('#FFE1AD').texto).toBe('#5b3500');
  });

  test('los colores de la paleta anterior se convierten a su par de B', () => {
    expect(colorDeGrupo('#6B4226').id).toBe('cafe');
    expect(colorDeGrupo('#C2553A').id).toBe('durazno');
    expect(colorDeGrupo('#2F7CA6').id).toBe('hielo');
  });

  test('un color desconocido o vacío cae en Pizarra', () => {
    expect(colorDeGrupo('#123456').id).toBe('pizarra');
    expect(colorDeGrupo(undefined).id).toBe('pizarra');
  });

  test('los grupos nuevos recorren la paleta sin usar el color de Favoritos', () => {
    const nueve = Array.from({ length: 9 }, (_, i) => colorParaGrupoNuevo(i).id);
    expect(nueve).not.toContain(COLOR_FAVORITOS.id);
    expect(new Set(nueve).size).toBe(9);
    expect(colorParaGrupoNuevo(9).id).toBe(nueve[0]);
  });
});
