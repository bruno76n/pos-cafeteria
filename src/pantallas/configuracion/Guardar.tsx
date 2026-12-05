import { useState } from 'react';
import { Boton } from '@/componentes/Boton';

/**
 * "Guardar cambios" para la barra superior (siempre a la vista aunque el formulario sea largo),
 * con el aviso de guardado o el error de validación a su izquierda.
 */
export function BotonGuardar({ alGuardar }: { alGuardar: () => Promise<string | null> }) {
  const [estado, setEstado] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  const [guardando, setGuardando] = useState(false);
  return (
    <>
      {estado && (
        <p
          role={estado.tipo === 'error' ? 'alert' : 'status'}
          className={`max-w-[18rem] text-right text-etiqueta leading-tight font-bold ${
            estado.tipo === 'error' ? 'text-error' : 'text-exito'
          }`}
        >
          {estado.texto}
        </p>
      )}
      <Boton
        variante="primario"
        className="h-[52px]"
        disabled={guardando}
        onClick={async () => {
          setGuardando(true);
          const error = await alGuardar();
          setGuardando(false);
          setEstado(error ? { tipo: 'error', texto: error } : { tipo: 'ok', texto: 'Cambios guardados.' });
        }}
      >
        Guardar cambios
      </Boton>
    </>
  );
}
