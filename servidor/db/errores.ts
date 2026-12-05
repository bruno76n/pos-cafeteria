// Errores de Postgres que el servidor sabe explicar.

/** Código SQLSTATE del error (drizzle lo envuelve en `cause`). */
export function codigoPostgres(error: unknown): string | undefined {
  const e = error as { code?: string; cause?: { code?: string } } | null;
  return e?.cause?.code ?? e?.code;
}

export function esValorRepetido(error: unknown): boolean {
  return codigoPostgres(error) === '23505';
}

export const MENSAJE_FALTA_MIGRACION = 'Falta aplicar las migraciones en el servidor (npm run db:migrar).';

/** Tabla (42P01) o columna (42703) inexistente: el código es más nuevo que la base. */
export function faltaMigracion(error: unknown): boolean {
  const codigo = codigoPostgres(error);
  return codigo === '42P01' || codigo === '42703';
}
