/** Número entero de un campo de texto ("" → null). */
export const leerEntero = (texto: string) => {
  const limpio = texto.replace(/\D/g, '');
  return limpio === '' ? null : Number(limpio);
};

/** "1 producto", "3 productos". */
export const contar = (n: number, singular: string, plural: string) => `${n} ${n === 1 ? singular : plural}`;
