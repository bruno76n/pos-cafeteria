/**
 * Texto de una línea que se corta con "…" al ancho que le quede a su columna de la Tabla (dale a la
 * columna `ancho: 'w-full'`). El texto va posicionado, así que no ensancha la tabla.
 */
export function TextoCortado({ texto, minimo = 'min-w-24' }: { texto: string; minimo?: string }) {
  return (
    <span className={`relative block h-[1.5em] ${minimo}`}>
      <span className="absolute inset-x-0 top-0 truncate" title={texto}>
        {texto}
      </span>
    </span>
  );
}
