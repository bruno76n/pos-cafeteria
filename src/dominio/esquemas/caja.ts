import { z } from 'zod';
import { centavos, centavosPositivos, dia, fecha, id, refUsuario, sincronizable } from './comunes.js';

// Caja: turnos (con su resumen al cerrar) y movimientos de efectivo.

const conteoPorCategoria = z.record(z.string(), centavos);
const agregadoVentas = z.object({ cantidad: z.number(), importe: centavos });

export const esquemaResumenTurno = z.object({
  ventas: z.number().int().nonnegative(),
  totalVendido: centavos,
  porMetodo: z.object({ efectivo: centavos, tarjeta: centavos, transferencia: centavos }),
  descuentos: centavos,
  cancelaciones: z.object({ cantidad: z.number().int(), importe: centavos }),
  devoluciones: z.object({
    cantidad: z.number().int(),
    importe: centavos,
    efectivo: centavos,
  }),
  entradas: centavos,
  retiros: centavos,
  gastos: z.object({ total: centavos, porCategoria: conteoPorCategoria }),
  fondoInicial: centavos,
  efectivoEsperado: centavos,
  efectivoContado: centavos.nullable(),
  diferencia: centavos.nullable(),
  porProducto: z.array(
    agregadoVentas.extend({ productoId: id, nombre: z.string(), categoriaNombre: z.string() }),
  ),
  porCategoria: z.array(agregadoVentas.extend({ categoriaId: id, nombre: z.string() })),
  porCajero: z.array(agregadoVentas.extend({ usuarioId: id, nombre: z.string(), ventas: z.number().int() })),
});

export const esquemaTurno = z.object({
  id,
  dispositivoId: id,
  dispositivoNombre: z.string(),
  estado: z.enum(['abierto', 'cerrado']),
  abiertoPor: refUsuario,
  abiertoEn: fecha,
  dia,
  fondoInicial: centavosPositivos,
  cerradoPor: refUsuario.optional(),
  cerradoEn: fecha.optional(),
  efectivoContado: centavosPositivos.optional(),
  conteo: z.record(z.string(), z.number().int().nonnegative()).optional(),
  resumen: esquemaResumenTurno.optional(),
  nota: z.string().optional(),
  ...sincronizable,
});

export const esquemaMovimiento = z.object({
  id,
  turnoId: id,
  dispositivoId: id,
  tipo: z.enum(['entrada', 'retiro', 'gasto']),
  categoria: z.string().nullable(),
  concepto: z.string(),
  monto: centavosPositivos,
  usuario: refUsuario,
  fecha,
  dia,
  anulado: z.boolean(),
  anuladoPor: refUsuario.optional(),
  anuladoEn: fecha.optional(),
  ...sincronizable,
});
