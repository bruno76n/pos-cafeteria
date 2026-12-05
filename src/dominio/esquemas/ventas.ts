import { z } from 'zod';
import {
  centavos,
  centavosPositivos,
  dia,
  fecha,
  id,
  metodoPago,
  refUsuario,
  sincronizable,
} from './comunes.js';

// Ventas (inmutables), sus líneas y pagos, y devoluciones.

export const esquemaLineaVenta = z.object({
  id,
  productoId: id,
  nombre: z.string(),
  categoriaId: id,
  categoriaNombre: z.string(),
  /** Precio del tamaño elegido, o el precio base del producto. */
  precioBase: centavosPositivos,
  /** Copia del tamaño elegido (ventas anteriores a los tamaños no lo traen). */
  tamano: z.object({ nombre: z.string(), precio: centavosPositivos }).optional(),
  /** Copia de los ingredientes elegidos y de cómo se cobraron. */
  ingredientes: z
    .object({
      nombres: z.array(z.string()),
      incluidos: z.number().int().nonnegative(),
      /** Ingredientes cobrados como extra. */
      extras: z.number().int().nonnegative(),
      precioExtra: centavosPositivos,
    })
    .optional(),
  modificadores: z.array(z.object({ grupo: z.string(), opcion: z.string(), precioExtra: centavosPositivos })),
  precioUnitario: centavosPositivos,
  cantidad: z.number().int().positive(),
  nota: z.string().nullable(),
  importe: centavosPositivos,
  /** Copia de "Va a cocina" del producto (ventas anteriores no lo traen: cuentan como sí). */
  vaACocina: z.boolean().optional(),
  /** Número de comanda (pedido) de donde viene la línea; solo en ventas que vienen de una cuenta. */
  comanda: z.number().int().positive().optional(),
});

export const esquemaDescuento = z.object({
  tipo: z.enum(['porcentaje', 'monto']),
  valor: z.number().nonnegative(),
  importe: centavosPositivos,
  motivo: z.string().nullable(),
  autorizadoPor: refUsuario.nullable(),
});

export const esquemaPago = z.object({
  metodo: metodoPago,
  monto: centavosPositivos,
  recibido: centavosPositivos.optional(),
  referencia: z.string().optional(),
  cuentaId: z.string().optional(),
});

export const ESTADOS_VENTA = ['pagada', 'cancelada', 'devuelta_parcial', 'devuelta'] as const;

export const esquemaCancelacion = z.object({
  motivo: z.string().trim().min(1),
  usuario: refUsuario,
  autorizadoPor: refUsuario.nullable(),
  fecha,
});

export const esquemaVenta = z.object({
  id,
  folio: z.string().regex(/^[A-Z]-\d{6,}$/),
  folioNumero: z.number().int().positive(),
  dispositivoId: id,
  dispositivoNombre: z.string(),
  turnoId: id,
  fecha,
  dia,
  cajero: refUsuario,
  cliente: z.string().nullable(),
  lineas: z.array(esquemaLineaVenta).min(1),
  subtotal: centavosPositivos,
  descuento: esquemaDescuento.nullable(),
  iva: z.object({ tasa: z.number(), incluido: z.boolean(), base: centavos, monto: centavos }),
  total: centavosPositivos,
  pagos: z.array(esquemaPago),
  cambio: centavosPositivos,
  estado: z.enum(ESTADOS_VENTA),
  devuelto: centavosPositivos,
  cancelacion: esquemaCancelacion.nullable(),
  /** Ausentes en las ventas anteriores a las cuentas (venta directa). */
  cuentaId: id.optional(),
  cuentaNumero: z.number().int().positive().optional(),
  /** Pedidos que tuvo la cuenta (para "Comanda 2 de 3" en el ticket). */
  cuentaComandas: z.number().int().positive().optional(),
  ...sincronizable,
});

export const esquemaDevolucion = z.object({
  id,
  ventaId: id,
  folioVenta: z.string(),
  turnoId: id.nullable(),
  dispositivoId: id,
  lineas: z
    .array(z.object({ lineaId: id, cantidad: z.number().int().positive(), importe: centavosPositivos }))
    .min(1),
  monto: centavosPositivos,
  metodo: metodoPago,
  motivo: z.string().trim().min(1),
  usuario: refUsuario,
  autorizadoPor: refUsuario.nullable(),
  fecha,
  dia,
  ...sincronizable,
});
