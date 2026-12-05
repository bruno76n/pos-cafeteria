/**
 * Campo dentro de una Fila o de un renglón: la etiqueta visible es la de la Fila o el encabezado;
 * la del campo queda para lectores de pantalla (y para `getByLabel`). `relative` mantiene la
 * etiqueta oculta dentro del contenido que se desplaza.
 */
export const EN_FILA = 'relative [&>label]:sr-only';

/** Botones de la barra superior: 52 px (acción principal) dentro de la barra de 64 px. */
export const EN_BARRA = 'h-[52px]';
