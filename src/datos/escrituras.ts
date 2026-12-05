// Toda escritura pasa por aquí: guarda el registro y agrega su operación a la outbox en UNA sola
// transacción de Dexie. Nada de fetch: la red la toca solo el motor de sync. El código vive en
// escrituras/ por tema; este archivo es la única puerta de entrada.
export {
  actualizar,
  alEscribir,
  borrar,
  crear,
  guardar,
  guardarConfig,
  guardarVarios,
} from './escrituras/base';
export { cancelarVenta, registrarDevolucion, registrarVenta } from './escrituras/ventas';
export {
  abrirCuenta,
  anularLinea,
  cancelarCuenta,
  cobrarCuenta,
  cobrarVentaRapida,
  enviarPedido,
} from './escrituras/cuentas';
export { abrirTurno, anularMovimiento, cerrarTurno, registrarMovimiento } from './escrituras/caja';
export { cargarMenuDeEjemplo, configurarDispositivo, inicializarNegocio } from './escrituras/negocio';
