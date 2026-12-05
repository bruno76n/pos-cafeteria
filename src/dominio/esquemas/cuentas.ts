import { z } from 'zod';
import { dia, fecha, id, refUsuario, sincronizable } from './comunes.js';
import { esquemaCancelacion, esquemaLineaVenta } from './ventas.js';

// Cuentas abiertas y sus pedidos (comandas).

export const ESTADOS_CUENTA = ['abierta', 'cobrada', 'cancelada'] as const;

/** Cuenta abierta: cambia solo en estado, nombre, ventaId y cancelacion. El turno es el de apertura. */
export const esquemaCuenta = z.object({
  id,
  dispositivoId: id,
  dispositivoNombre: z.string(),
  turnoId: id,
  dia,
  /** Reinicia cada día en cada dispositivo. */
  numero: z.number().int().positive(),
  nombre: z.string().nullable(),
  estado: z.enum(ESTADOS_CUENTA),
  ventaId: id.nullable(),
  cancelacion: esquemaCancelacion.nullable(),
  abiertaPor: refUsuario,
  fecha,
  ...sincronizable,
});

export const TIPOS_PEDIDO = ['normal', 'anulacion'] as const;

/**
 * Cada envío a cocina de una cuenta. Solo se inserta. Una anulación lleva las líneas quitadas con
 * el mismo id que la línea original.
 */
export const esquemaPedido = z.object({
  id,
  cuentaId: id,
  /** Número de comanda dentro de la cuenta. */
  numero: z.number().int().positive(),
  tipo: z.enum(TIPOS_PEDIDO),
  lineas: z.array(esquemaLineaVenta).min(1),
  enviadoPor: refUsuario,
  autorizadoPor: refUsuario.nullable(),
  fecha,
  dia,
  ...sincronizable,
});
