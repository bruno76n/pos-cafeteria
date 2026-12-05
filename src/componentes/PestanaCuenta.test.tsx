import { describe, expect, test, vi } from 'vitest';
import { boton, dibujar, tocar } from '@/pruebas/dibujar';
import { PestanaCuenta, PestanaNuevaCuenta } from './PestanaCuenta';

describe('PestanaCuenta', () => {
  test('muestra número, nombre, minutos y total; la activa en negro', () => {
    const alTocar = vi.fn();
    const { contenedor } = dibujar(
      <PestanaCuenta
        numero={7}
        nombre="Luis"
        minutos={12}
        total={24500}
        porEnviar
        activa
        alTocar={alTocar}
      />,
    );
    const b = boton(contenedor, 'Cuenta 7 · Luis, $245.00');
    expect(b.textContent).toBe('7 · Luis12 min$245.00');
    expect(b.getAttribute('aria-current')).toBe('true');
    expect(b.className).toContain('bg-tinta');
    expect(b.querySelector('.bg-ambar')).not.toBeNull();
    tocar(b);
    expect(alTocar).toHaveBeenCalledOnce();
  });

  test('sin productos por enviar no lleva punto ámbar; sin nombre solo el número', () => {
    const { contenedor } = dibujar(<PestanaCuenta numero={8} minutos={5} total={14500} alTocar={() => {}} />);
    const b = boton(contenedor, 'Cuenta 8, $145.00');
    expect(b.querySelector('.bg-ambar')).toBeNull();
    expect(b.getAttribute('aria-current')).toBeNull();
  });

  test('Nueva cuenta con borde punteado', () => {
    const alTocar = vi.fn();
    const { contenedor } = dibujar(<PestanaNuevaCuenta alTocar={alTocar} />);
    const b = boton(contenedor, 'Nueva cuenta');
    expect(b.className).toContain('border-dashed');
    tocar(b);
    expect(alTocar).toHaveBeenCalledOnce();
  });
});
