import { describe, expect, it } from 'vitest';
import { decidirCobroPedido } from './cobroPedido';

const listo = { pedido: true, cargando: false, cajaAbierta: true, cuentaAbierta: true, sinNada: false };

describe('Cobrar desde Cuentas (state.cobrar en Orden)', () => {
  it('abre el cobro de la cuenta activa cuando todo cargó', () => {
    expect(decidirCobroPedido(listo)).toBe('abrir');
  });

  it('sin el pedido no hace nada', () => {
    expect(decidirCobroPedido({ ...listo, pedido: false })).toBe('nada');
  });

  it('espera mientras cargan la caja, la cuenta o sus pedidos', () => {
    expect(decidirCobroPedido({ ...listo, cargando: true })).toBe('esperar');
    expect(decidirCobroPedido({ ...listo, cargando: true, cajaAbierta: false })).toBe('esperar');
  });

  it('no abre nada con la caja cerrada, la cuenta cerrada o sin nada que cobrar', () => {
    expect(decidirCobroPedido({ ...listo, cajaAbierta: false })).toBe('descartar');
    expect(decidirCobroPedido({ ...listo, cuentaAbierta: false })).toBe('descartar');
    expect(decidirCobroPedido({ ...listo, sinNada: true })).toBe('descartar');
  });
});
