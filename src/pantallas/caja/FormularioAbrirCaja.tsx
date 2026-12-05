import { useState, type FormEvent } from 'react';
import { Boton } from '@/componentes/Boton';
import { CampoDinero } from '@/componentes/CampoDinero';
import { abrirTurno } from '@/datos/escrituras';
import { useAutorizar } from '@/estado/autorizacion';

/**
 * Fondo inicial y "Abrir caja" (requiere abrirCaja o autorización). Se usa en Caja y, dentro de un
 * diálogo, en Orden: ocupa el ancho de quien lo contiene.
 */
export function FormularioAbrirCaja({ alAbrir }: { alAbrir?: () => void }) {
  const autorizar = useAutorizar();
  const [fondo, setFondo] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [abriendo, setAbriendo] = useState(false);

  async function abrir(e: FormEvent) {
    e.preventDefault();
    if (fondo === null) return setError('Escribe el fondo inicial (0 si no hay).');
    setError(null);
    const permitido = await autorizar('abrirCaja');
    if (!permitido) return;
    setAbriendo(true);
    try {
      await abrirTurno({ fondoInicial: fondo, usuario: permitido.usuario });
      alAbrir?.();
    } catch (err) {
      setError((err as Error).message);
      setAbriendo(false);
    }
  }

  return (
    <form onSubmit={abrir} className="flex w-full flex-col gap-4">
      <CampoDinero
        etiqueta="Fondo inicial"
        valor={fondo}
        alCambiar={setFondo}
        error={error}
        ayuda="El efectivo con el que empieza la caja. Escribe 0 si no hay."
      />
      <Boton type="submit" variante="primario" tamano="grande" className="w-full" disabled={abriendo}>
        Abrir caja
      </Boton>
    </form>
  );
}
