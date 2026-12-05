/**
 * Qué hacer cuando Orden llega con `state.cobrar` (el botón "Cobrar" de Cuentas activa la cuenta y
 * navega a /venta): esperar a que cargue, abrir el cobro una sola vez o descartar el pedido (caja
 * cerrada, la cuenta ya no está abierta o no tiene nada que cobrar). En los dos últimos casos se
 * limpia el state para que recargar o volver no lo repita.
 */
export type DecisionCobro = 'nada' | 'esperar' | 'abrir' | 'descartar';

export function decidirCobroPedido({
  pedido,
  cargando,
  cajaAbierta,
  cuentaAbierta,
  sinNada,
}: {
  /** Llegó `state.cobrar === true` y aún no se atiende. */
  pedido: boolean;
  /** Caja, configuración, la cuenta activa o sus pedidos todavía cargan. */
  cargando: boolean;
  cajaAbierta: boolean;
  /** Hay una cuenta activa y sigue abierta. */
  cuentaAbierta: boolean;
  /** Ni enviado ni por enviar. */
  sinNada: boolean;
}): DecisionCobro {
  if (!pedido) return 'nada';
  if (cargando) return 'esperar';
  return cajaAbierta && cuentaAbierta && !sinNada ? 'abrir' : 'descartar';
}
