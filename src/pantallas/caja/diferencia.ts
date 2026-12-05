/** Color del texto de una diferencia. El sobrante va en el verde de estado, no en el pantano (ese es del cobro). */
export function claseTono(tono: 'error' | 'exito' | undefined): string {
  return tono === 'error' ? 'text-error' : tono === 'exito' ? 'text-exito' : '';
}
