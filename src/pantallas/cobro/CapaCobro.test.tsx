import { act, type ReactNode } from 'react';
import { describe, expect, test, vi } from 'vitest';
import type { ConfigGeneral, Pago } from '@/dominio/tipos';
import { boton, dibujar, tocar } from '@/pruebas/dibujar';
import { configPrueba } from '@/pruebas/datosPrueba';
import { CapaCobro } from './CapaCobro';

const config: ConfigGeneral = {
  ...configPrueba,
  pagos: {
    tarjeta: true,
    transferencia: true,
    referenciaTransferenciaObligatoria: false,
    cuentas: [
      {
        id: 'c1',
        banco: 'Banco Demo',
        titular: 'Crepas Shop',
        clabe: '012345678901234567',
        cuenta: '',
        alias: '',
      },
    ],
  },
};

const dialogo = () => document.body.querySelector<HTMLElement>('[role="dialog"][aria-label="Cobro"]')!;
const pestana = (nombre: string) =>
  [...dialogo().querySelectorAll<HTMLElement>('[role="tab"]')].find((t) => t.textContent === nombre)!;

function abrir(total: number, extra: { panelCuenta?: ReactNode } = {}) {
  const alConfirmar = vi.fn<(pagos: Pago[]) => Promise<void>>(() => Promise.resolve());
  dibujar(
    <CapaCobro total={total} config={config} alConfirmar={alConfirmar} alVolver={() => {}} {...extra} />,
  );
  return alConfirmar;
}

describe('CapaCobro', () => {
  test('sin la cuenta, el cobro ocupa todo el ancho', () => {
    abrir(8500);
    expect(dialogo().querySelector('.w-\\[380px\\]')).toBeNull();
  });

  test('con la cuenta (contrato con Orden), la dibuja a la derecha del cobro en 380 px', () => {
    abrir(8500, { panelCuenta: <aside aria-label="Cuenta 7">Cuenta 7</aside> });
    const cuenta = dialogo().querySelector('[aria-label="Cuenta 7"]')!;
    expect(cuenta).not.toBeNull();
    expect(cuenta.parentElement!.className).toContain('w-[380px]');
    // Es lo último de la fila: a la derecha del panel de cobro.
    expect(cuenta.parentElement!.nextElementSibling).toBeNull();
    expect(cuenta.parentElement!.previousElementSibling!.textContent).toContain('Total a cobrar');
  });

  test('Exacto marca lo recibido y "Confirmar cobro" registra el pago en efectivo', async () => {
    const alConfirmar = abrir(8500);
    expect(dialogo().textContent).toContain('Total a cobrar$85.00');
    tocar(boton(dialogo(), /^Exacto/));
    expect(boton(dialogo(), /^Exacto/).getAttribute('aria-pressed')).toBe('true');
    expect(dialogo().textContent).toContain('Recibido$85.00');
    expect(dialogo().textContent).toContain('Cambio$0.00');
    await act(async () => boton(dialogo(), 'Confirmar cobro').click());
    expect(alConfirmar).toHaveBeenCalledWith([{ metodo: 'efectivo', monto: 8500, recibido: 8500 }]);
  });

  test('mientras se guarda la venta no se puede cobrar dos veces', async () => {
    const alConfirmar = vi.fn<(pagos: Pago[]) => Promise<void>>(() => new Promise(() => {}));
    dibujar(<CapaCobro total={4500} config={config} alConfirmar={alConfirmar} alVolver={() => {}} />);
    tocar(boton(dialogo(), /^Exacto/));
    await act(async () => boton(dialogo(), 'Confirmar cobro').click());
    await act(async () => boton(dialogo(), 'Confirmar cobro').click());
    expect(alConfirmar).toHaveBeenCalledTimes(1);
    expect(boton(dialogo(), 'Volver a la venta').hasAttribute('disabled')).toBe(true);
  });

  test('un billete muestra su cambio; un monto menor dice cuánto falta y agrega el pago', () => {
    abrir(15000);
    // El nombre del bloque es solo el monto; el cambio va como descripción.
    const doscientos = boton(dialogo(), /^\$200/);
    expect(doscientos.getAttribute('aria-describedby')).toBeTruthy();
    expect(dialogo().textContent).toContain('cambio $50.00');
    tocar(doscientos);
    expect(dialogo().textContent).toContain('Cambio$50.00');

    tocar(boton(dialogo(), '1'));
    tocar(boton(dialogo(), '00'));
    expect(dialogo().textContent).toContain('Recibido$100.00');
    expect(dialogo().textContent).toContain('Falta$50.00');
    tocar(boton(dialogo(), 'Agregar pago'));

    const pagos = dialogo().querySelector('aside[aria-label="Pagos"]')!;
    expect(pagos.textContent).toContain('Efectivo $100.00');
    expect(pagos.textContent).toContain('Pendiente$50.00');
    expect(pestana('Efectivo').hasAttribute('disabled')).toBe(true);
    expect(pestana('Tarjeta').getAttribute('aria-selected')).toBe('true');
    expect(dialogo().querySelector<HTMLInputElement>('input[inputmode="decimal"]')!.value).toBe('50');

    tocar(boton(dialogo(), 'Quitar pago con efectivo'));
    expect(dialogo().querySelector('aside[aria-label="Pagos"]')).toBeNull();
  });

  test('las pestañas de método se recorren con las flechas', () => {
    abrir(4500);
    const efectivo = pestana('Efectivo');
    expect(efectivo.tabIndex).toBe(0);
    expect(pestana('Tarjeta').tabIndex).toBe(-1);
    act(() => {
      efectivo.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(pestana('Tarjeta').getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(pestana('Tarjeta'));
    expect(dialogo().textContent).toContain('Pagado con tarjeta');
    act(() => {
      pestana('Tarjeta').dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    });
    expect(pestana('Transferencia').getAttribute('aria-selected')).toBe('true');
    expect(dialogo().textContent).toContain('0123 4567 8901 2345 67');
  });

  test('con total en cero se confirma sin pagos', async () => {
    const alConfirmar = abrir(0);
    expect(dialogo().textContent).toContain('Nada que cobrar');
    await act(async () => boton(dialogo(), 'Confirmar').click());
    expect(alConfirmar).toHaveBeenCalledWith([]);
  });
});
