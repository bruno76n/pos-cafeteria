/** Número entero de un campo de texto ("" → null). */
export const leerEntero = (texto: string) => {
  const limpio = texto.replace(/\D/g, '');
  return limpio === '' ? null : Number(limpio);
};
