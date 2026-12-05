import { z } from 'zod';

// Valores y campos comunes: permisos, roles, métodos de pago, tablas, ids, fechas y dinero.

export const PERMISOS = [
  'vender',
  'aplicarDescuentos',
  'cancelarVentas',
  'modificarPrecios',
  'crearProductos',
  'abrirCaja',
  'cerrarCaja',
  'verReportes',
  'registrarGastos',
] as const;

export const ROLES = ['admin', 'encargado', 'cajero'] as const;
export const METODOS_PAGO = ['efectivo', 'tarjeta', 'transferencia'] as const;

export const TABLAS_SYNC = [
  'config',
  'categorias',
  'gruposModificadores',
  'ingredientes',
  'productos',
  'usuarios',
  'dispositivos',
  'turnos',
  'movimientos',
  'ventas',
  'devoluciones',
  'cuentasVenta',
  'pedidos',
] as const;

export const id = z.string().min(1).max(100);
export const fecha = z.iso.datetime({ offset: true });
export const dia = z.iso.date();
export const centavos = z.number().int();
export const centavosPositivos = centavos.nonnegative();
export const permiso = z.enum(PERMISOS);
export const rol = z.enum(ROLES);
export const metodoPago = z.enum(METODOS_PAGO);
export const refUsuario = z.object({ id, nombre: z.string().min(1) });

/** Campo común de todo registro sincronizable: hora del dispositivo que hizo el último cambio. */
export const sincronizable = { actualizadoEn: fecha };
