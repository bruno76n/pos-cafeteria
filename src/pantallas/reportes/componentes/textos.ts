import type { Centavos } from '@/dominio/dinero';
import type { RangoDias } from '@/dominio/fechas';

// Textos de lectura para Resumen y Reportes: fechas en palabras, etiquetas de barras y plurales.
// Trabajan con días de negocio (YYYY-MM-DD), que ya vienen en la zona del negocio.

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const DIAS_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function partes(dia: string) {
  const [anio, mes, d] = dia.split('-').map(Number) as [number, number, number];
  return { anio, mes, dia: d, semana: new Date(Date.UTC(anio, mes - 1, d)).getUTCDay() };
}

const mayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

/** "Viernes 4 de diciembre" (con " de 2025" si no es del año de `hoy`). */
export function fechaLarga(dia: string, hoy = dia): string {
  const p = partes(dia);
  const anio = p.anio !== partes(hoy).anio ? ` de ${p.anio}` : '';
  return `${mayuscula(DIAS[p.semana]!)} ${p.dia} de ${MESES[p.mes - 1]}${anio}`;
}

/** "4 dic", "30 nov 2025": el año solo si no es el de `hoy`. */
function fechaCorta(dia: string, hoy: string): string {
  const p = partes(dia);
  const anio = p.anio !== partes(hoy).anio ? ` ${p.anio}` : '';
  return `${p.dia} ${MESES_CORTOS[p.mes - 1]}${anio}`;
}

/** "Viernes 4 de diciembre" para un día; "30 nov – 4 dic" o "1 – 4 dic" para un rango. */
export function textoRango(rango: RangoDias, hoy: string): string {
  if (rango.desde === rango.hasta) return fechaLarga(rango.desde, hoy);
  const a = partes(rango.desde);
  const b = partes(rango.hasta);
  if (a.anio === b.anio && a.mes === b.mes) return `${a.dia} – ${fechaCorta(rango.hasta, hoy)}`;
  if (a.anio === b.anio && a.anio !== partes(hoy).anio)
    return `${a.dia} ${MESES_CORTOS[a.mes - 1]} – ${fechaCorta(rango.hasta, hoy)}`;
  return `${fechaCorta(rango.desde, hoy)} – ${fechaCorta(rango.hasta, hoy)}`;
}

/** Etiqueta bajo la barra de un día: "Lun 30" en una semana, "30" en un mes, "30/11" en más. */
export function etiquetaDia(dia: string, totalDias: number): string {
  const p = partes(dia);
  if (totalDias <= 7) return `${DIAS_CORTOS[p.semana]} ${p.dia}`;
  if (totalDias <= 31) return String(p.dia);
  return `${p.dia}/${p.mes}`;
}

/** "08:00" → "8:00". */
export const etiquetaHora = (hora: string) => hora.replace(/^0(\d)/, '$1');

const pesosEnteros = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  maximumFractionDigits: 0,
});

/** Monto redondeado a pesos para etiquetas de barras: 186050 → "$1,861". */
export const pesosCortos = (centavos: Centavos) => pesosEnteros.format(Math.round(centavos / 100));

/** "1 venta", "3 ventas". */
export const contar = (n: number, singular: string, plural: string) => `${n} ${n === 1 ? singular : plural}`;

/** "a", "a y b", "a, b y c". */
export function enumerar(partes: string[]): string {
  if (partes.length <= 1) return partes.join('');
  return `${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}`;
}
