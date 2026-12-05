import { tipoDiferencia } from '@/dominio/caja';
import { formatearDinero } from '@/dominio/dinero';

/** "Faltan $15.00" (rojo) / "Sobran $20.00" (verde de estado) / "Cuadra exacto". */
export function textoDiferencia(diferencia: number): { texto: string; tono?: 'error' | 'exito' } {
  const tipo = tipoDiferencia(diferencia);
  if (tipo === 'faltante') return { texto: `Faltan ${formatearDinero(-diferencia)}`, tono: 'error' };
  if (tipo === 'sobrante') return { texto: `Sobran ${formatearDinero(diferencia)}`, tono: 'exito' };
  return { texto: 'Cuadra exacto' };
}

/** Color del texto de una diferencia. El sobrante va en el verde de estado, no en el pantano (ese es del cobro). */
export function claseTono(tono: 'error' | 'exito' | undefined): string {
  return tono === 'error' ? 'text-error' : tono === 'exito' ? 'text-exito' : '';
}
