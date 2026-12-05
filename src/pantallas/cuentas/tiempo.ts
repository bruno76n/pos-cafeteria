// Cálculos puros de la lista de cuentas abiertas: cuánto lleva abierta cada una y cómo se dice.
// Candidatos a src/dominio/ (fechas y cuentas) cuando el orquestador lo decida.

/** Minutos completos desde `fecha` (ISO) hasta `ahora` (ms). Nunca negativo: los relojes de dos tablets pueden ir desfasados. */
export function minutosDesde(fecha: string, ahora: number): number {
  const ms = ahora - Date.parse(fecha);
  return Number.isFinite(ms) ? Math.max(0, Math.floor(ms / 60_000)) : 0;
}

/** "8 min", "1 h 5 min", "2 h", "1 d 3 h". */
export function formatearMinutos(minutos: number): string {
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) {
    const resto = minutos % 60;
    return resto ? `${horas} h ${resto} min` : `${horas} h`;
  }
  const dias = Math.floor(horas / 24);
  const resto = horas % 24;
  return resto ? `${dias} d ${resto} h` : `${dias} d`;
}

export type TonoTiempo = 'normal' | 'aviso' | 'alto';

/** Una cuenta abierta desde hace 10 minutos o más avisa; desde hace 15 o más, en rojo. */
export const tonoTiempo = (minutos: number): TonoTiempo =>
  minutos >= 15 ? 'alto' : minutos >= 10 ? 'aviso' : 'normal';

/** "1 comanda", "0 comandas", "3 comandas". */
export const textoComandas = (n: number) => (n === 1 ? '1 comanda' : `${n} comandas`);
