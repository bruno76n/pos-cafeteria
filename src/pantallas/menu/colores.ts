import { COLOR_FAVORITOS, colorParaGrupoNuevo, PALETA_GRUPOS, type ColorGrupo } from '@/estilos/paleta';

/**
 * Colores que se pueden elegir para un grupo del menú (la paleta de la dirección B). Índigo es de
 * Favoritos: solo se ofrece si el grupo ya lo tiene.
 */
export function coloresElegibles(actual: string): readonly ColorGrupo[] {
  return PALETA_GRUPOS.filter((c) => c.id !== COLOR_FAVORITOS.id || c.fondo === actual);
}

export { colorParaGrupoNuevo };
