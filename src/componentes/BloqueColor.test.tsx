import { act } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { colorDeGrupo } from '@/estilos/paleta';
import { boton, dibujar, tocar } from '@/pruebas/dibujar';
import { BloqueColor } from './BloqueColor';

afterEach(() => vi.useRealTimers());

const crepas = colorDeGrupo('#ffe1ad');

describe('BloqueColor', () => {
  test('un producto toma el fondo y el texto de su grupo y muestra el contador', () => {
    const { contenedor } = dibujar(
      <BloqueColor
        color={crepas}
        titulo="Crepa dulce"
        detalle="desde $55.00"
        contador={2}
        onClick={() => {}}
      />,
    );
    const b = boton(contenedor, /^Crepa dulce/);
    expect(b.style.background).toBe('rgb(255, 225, 173)');
    expect(b.style.color).toBe('rgb(91, 53, 0)');
    expect(b.textContent).toBe('Crepa dulcedesde $55.002');
    expect(contenedor.querySelector('[aria-label="2 en la cuenta"]')).not.toBeNull();
  });

  test('una categoría elegida lleva anillo negro y aria-pressed', () => {
    const { contenedor } = dibujar(<BloqueColor forma="categoria" color={crepas} titulo="Crepas" elegido />);
    const b = boton(contenedor, 'Crepas');
    expect(b.getAttribute('aria-pressed')).toBe('true');
    expect(b.className).toContain('inset_0_0_0_3px');
  });

  test('un bloque neutro elegido cambia el anillo gris por el negro (no se tapan)', () => {
    const { contenedor } = dibujar(
      <>
        <BloqueColor forma="categoria" titulo="Todos" elegido />
        <BloqueColor forma="categoria" titulo="Otro" />
      </>,
    );
    const elegido = boton(contenedor, 'Todos').className;
    expect(elegido).toContain('inset_0_0_0_3px');
    expect(elegido).not.toContain('shadow-anillo');
    expect(boton(contenedor, 'Otro').className).toContain('shadow-anillo');
  });

  test('neutro y dinero no usan colores de grupo', () => {
    const { contenedor } = dibujar(
      <>
        <BloqueColor forma="opcion" titulo="Tarjeta" />
        <BloqueColor forma="opcion" color="dinero" titulo="Exacto" />
      </>,
    );
    expect(boton(contenedor, 'Tarjeta').className).toContain('bg-superficie');
    expect(boton(contenedor, 'Exacto').className).toContain('bg-pantano');
  });

  test('apagado no responde al toque pero sí a la pulsación larga', () => {
    vi.useFakeTimers();
    const alTocar = vi.fn();
    const alMantener = vi.fn();
    const { contenedor } = dibujar(
      <BloqueColor color={crepas} titulo="Brownie" apagado onClick={alTocar} alMantener={alMantener} />,
    );
    const b = boton(contenedor, 'Brownie');
    expect(b.getAttribute('aria-disabled')).toBe('true');
    tocar(b);
    expect(alTocar).not.toHaveBeenCalled();
    act(() => {
      b.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      vi.advanceTimersByTime(600);
    });
    expect(alMantener).toHaveBeenCalledOnce();
  });

  test('después de una pulsación larga el toque no agrega', () => {
    vi.useFakeTimers();
    const alTocar = vi.fn();
    const { contenedor } = dibujar(
      <BloqueColor color={crepas} titulo="Latte" onClick={alTocar} alMantener={() => {}} />,
    );
    const b = boton(contenedor, 'Latte');
    act(() => {
      b.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      vi.advanceTimersByTime(600);
    });
    tocar(b);
    expect(alTocar).not.toHaveBeenCalled();
    tocar(b);
    expect(alTocar).toHaveBeenCalledOnce();
  });
});
