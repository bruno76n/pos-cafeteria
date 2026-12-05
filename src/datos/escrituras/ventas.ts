import { type VentaNueva } from '@/dominio/cobro';
import {
  aplicarDevolucion,
  calcularReembolso,
  puedeCancelar,
  puedeDevolver,
  type LineaADevolver,
} from '@/dominio/devoluciones';
import { ahoraISO, diaLocal } from '@/dominio/fechas';
import { siguienteFolio } from '@/dominio/folios';
import type { Devolucion, MetodoPago, RefUsuario, Venta } from '@/dominio/tipos';
import { bd, leerMeta } from '../bd';
import { actualizar, avisar, operacion } from './base';

// Ventas (inmutables: después solo cambian estado, cancelación y devuelto) y devoluciones.

/**
 * Asigna el folio del dispositivo, guarda la venta, sube el contador y encola ambas operaciones.
 * Llamar dentro de una transacción con `ventas`, `dispositivos` y `outbox`.
 */
export async function guardarVenta(venta: VentaNueva): Promise<Venta> {
  const dispositivo = await bd.dispositivos.get(venta.dispositivoId);
  if (!dispositivo) throw new Error('Este dispositivo no está configurado.');
  const { folio, numero } = siguienteFolio(dispositivo);
  const ahora = ahoraISO();
  const guardada: Venta = { ...venta, folio, folioNumero: numero, actualizadoEn: ahora };
  const conContador = { ...dispositivo, ultimoFolio: numero, actualizadoEn: ahora };
  await bd.ventas.add(guardada);
  await bd.dispositivos.put(conContador);
  await bd.outbox.add(operacion('ventas', 'crear', guardada.id, guardada));
  await bd.outbox.add(operacion('dispositivos', 'actualizar', conContador.id, conContador));
  return guardada;
}

/** Registra una venta directa (sin cuenta): folio, venta y contador en la misma transacción. */
export async function registrarVenta(venta: VentaNueva): Promise<Venta> {
  const guardada = await bd.transaction('rw', bd.ventas, bd.dispositivos, bd.outbox, () =>
    guardarVenta(venta),
  );
  avisar();
  return guardada;
}

/** Cancela una venta pagada cuyo turno sigue abierto (el dinero se devolvió en el momento). */
export async function cancelarVenta(datos: {
  ventaId: string;
  motivo: string;
  usuario: RefUsuario;
  autorizadoPor: RefUsuario | null;
}) {
  const venta = await bd.ventas.get(datos.ventaId);
  const turno = venta ? await bd.turnos.get(venta.turnoId) : undefined;
  if (!venta || !puedeCancelar(venta, turno)) {
    throw new Error('Solo se cancelan ventas pagadas de un turno que sigue abierto.');
  }
  if (!datos.motivo.trim()) throw new Error('Escribe el motivo.');
  await actualizar('ventas', venta.id, {
    estado: 'cancelada',
    cancelacion: {
      motivo: datos.motivo.trim(),
      usuario: datos.usuario,
      autorizadoPor: datos.autorizadoPor,
      fecha: ahoraISO(),
    },
  });
}

/**
 * Devolución total o parcial: calcula el reembolso proporcional, guarda la devolución y actualiza
 * `devuelto` y el estado de la venta, en una transacción. En efectivo requiere la caja abierta en
 * este dispositivo (resta del efectivo esperado de ese turno).
 */
export async function registrarDevolucion(datos: {
  ventaId: string;
  seleccion: LineaADevolver[];
  metodo: MetodoPago;
  motivo: string;
  usuario: RefUsuario;
  autorizadoPor: RefUsuario | null;
}): Promise<Devolucion> {
  if (!datos.motivo.trim()) throw new Error('Escribe el motivo.');
  const dispositivoId = await leerMeta('dispositivoId');
  if (!dispositivoId) throw new Error('Este dispositivo no está configurado.');
  let devolucion: Devolucion | undefined;
  await bd.transaction('rw', [bd.ventas, bd.devoluciones, bd.turnos, bd.outbox], async () => {
    const venta = await bd.ventas.get(datos.ventaId);
    if (!venta || !puedeDevolver(venta)) throw new Error('Esta venta ya no admite devoluciones.');
    const turno = await bd.turnos.where('[dispositivoId+estado]').equals([dispositivoId, 'abierto']).first();
    if (datos.metodo === 'efectivo' && !turno) {
      throw new Error('Para devolver en efectivo abre la caja de este dispositivo.');
    }
    const previas = await bd.devoluciones.where('ventaId').equals(venta.id).toArray();
    const reembolso = calcularReembolso(venta, datos.seleccion, previas);
    if (!reembolso.ok) throw new Error(reembolso.error);
    const fecha = ahoraISO();
    devolucion = {
      id: crypto.randomUUID(),
      ventaId: venta.id,
      folioVenta: venta.folio,
      turnoId: turno?.id ?? null,
      dispositivoId,
      lineas: reembolso.lineas,
      monto: reembolso.monto,
      metodo: datos.metodo,
      motivo: datos.motivo.trim(),
      usuario: datos.usuario,
      autorizadoPor: datos.autorizadoPor,
      fecha,
      dia: diaLocal(fecha),
      actualizadoEn: fecha,
    };
    const cambios = { ...aplicarDevolucion(venta, devolucion, previas), actualizadoEn: fecha };
    await bd.devoluciones.add(devolucion);
    await bd.ventas.update(venta.id, cambios);
    await bd.outbox.bulkAdd([
      operacion('devoluciones', 'crear', devolucion.id, devolucion),
      operacion('ventas', 'actualizar', venta.id, cambios),
    ]);
  });
  avisar();
  return devolucion!;
}
