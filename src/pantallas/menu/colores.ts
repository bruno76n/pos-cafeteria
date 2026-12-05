import { colorParaGrupoNuevo, PALETA_GRUPOS } from '@/estilos/paleta';

/** Colores que se pueden elegir para un grupo del menú (la paleta de la dirección B). */
export const COLORES_CATEGORIA = PALETA_GRUPOS.map((c) => ({ valor: c.fondo, nombre: c.nombre }));

export { colorParaGrupoNuevo };
