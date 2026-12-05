/**
 * Campo dentro de una Fila o de un renglón: la etiqueta visible es la de la Fila o el encabezado;
 * la del campo queda para lectores de pantalla (y para `getByLabel`). `relative` mantiene la
 * etiqueta oculta dentro del contenido que se desplaza.
 */
export const EN_FILA = 'relative [&>label]:sr-only';
