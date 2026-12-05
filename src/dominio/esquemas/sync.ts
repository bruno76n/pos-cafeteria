import { z } from 'zod';
import { esquemaMovimiento, esquemaTurno } from './caja.js';
import { fecha, id, TABLAS_SYNC } from './comunes.js';
import { esquemaCuenta, esquemaPedido } from './cuentas.js';
import { esquemaCategoria, esquemaGrupoModificadores, esquemaIngrediente, esquemaProducto } from './menu.js';
import { esquemaConfig, esquemaDispositivo, esquemaUsuario } from './negocio.js';
import { esquemaDevolucion, esquemaVenta } from './ventas.js';

// Sincronización (push y pull) y acceso del dispositivo.

/** Esquema de cada tabla sincronizable. */
export const ESQUEMAS_TABLA = {
  config: esquemaConfig,
  categorias: esquemaCategoria,
  gruposModificadores: esquemaGrupoModificadores,
  ingredientes: esquemaIngrediente,
  productos: esquemaProducto,
  usuarios: esquemaUsuario,
  dispositivos: esquemaDispositivo,
  turnos: esquemaTurno,
  movimientos: esquemaMovimiento,
  ventas: esquemaVenta,
  devoluciones: esquemaDevolucion,
  cuentasVenta: esquemaCuenta,
  pedidos: esquemaPedido,
} as const;

// Sincronización

export const esquemaOperacion = z.object({
  id: z.uuid(),
  tabla: z.enum(TABLAS_SYNC),
  tipo: z.enum(['crear', 'actualizar', 'borrar']),
  registroId: id,
  datos: z.record(z.string(), z.unknown()),
  creadaEn: fecha,
});

export const LIMITE_OPERACIONES_POR_LOTE = 100;

export const esquemaPeticionPush = z.object({
  operaciones: z.array(esquemaOperacion).min(1).max(LIMITE_OPERACIONES_POR_LOTE),
});

export const esquemaResultadoOperacion = z.object({
  id: z.string(),
  resultado: z.enum(['aplicada', 'duplicada', 'rechazada']),
  motivo: z.string().optional(),
});

export const esquemaRespuestaPush = z.object({ resultados: z.array(esquemaResultadoOperacion) });

export const esquemaFilaPull = z.object({
  tabla: z.enum(TABLAS_SYNC),
  rev: z.number().int(),
  borrado: z.boolean(),
  registro: z.record(z.string(), z.unknown()),
});

export const esquemaRespuestaPull = z.object({
  filas: z.array(esquemaFilaPull),
  rev: z.number().int(),
  hayMas: z.boolean(),
  /** Tablas que el servidor no pudo leer: las demás bajan igual (p. ej. una migración sin aplicar). */
  errores: z.array(z.object({ tabla: z.string(), mensaje: z.string() })).optional(),
});

export const esquemaPeticionAcceso = z.object({
  correo: z.email(),
  contrasena: z.string().min(1),
});

export const esquemaRespuestaAcceso = z.object({
  token: z.string(),
  cuenta: z.object({ id, correo: z.string() }),
});
