import { useState, type FormEvent, type ReactNode } from 'react';
import { Boton } from '@/componentes/Boton';
import { Campo } from '@/componentes/Campo';
import { Switch } from '@/componentes/Switch';
import { useDispositivos, useMeta } from '@/datos/consultas';
import { configurarDispositivo } from '@/datos/escrituras';
import { prefijoEnUso } from '@/dominio/folios';
import type { Dispositivo } from '@/dominio/tipos';

const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

/** Nombre, tipo y prefijo de folio del dispositivo. Lo usan /dispositivo y Ajustes › Dispositivo. */
export function FormularioDispositivo({
  actual,
  textoGuardar,
  alGuardar,
  botonAncho = true,
  aviso,
}: {
  actual: Dispositivo | null;
  textoGuardar: string;
  alGuardar?: () => void;
  /** Botón de guardar a todo el ancho (primera vez) o a la derecha (Ajustes). */
  botonAncho?: boolean;
  /** Aviso junto al botón (p. ej. "Dispositivo guardado."). */
  aviso?: ReactNode;
}) {
  const miId = useMeta('dispositivoId');
  const dispositivos = useDispositivos() ?? [];
  const [nombre, setNombre] = useState(actual?.nombre ?? '');
  const [tipo, setTipo] = useState<Dispositivo['tipo']>(actual?.tipo ?? 'caja');
  const [prefijo, setPrefijo] = useState<string | null>(actual?.prefijo ?? null);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const enUso = prefijo ? prefijoEnUso(prefijo, dispositivos, miId ?? '') : undefined;
  const usadoPor = (letra: string) => prefijoEnUso(letra, dispositivos, miId ?? '')?.nombre;

  async function guardar(e: FormEvent) {
    e.preventDefault();
    if (!nombre.trim()) return setError('Escribe el nombre del dispositivo.');
    if (tipo === 'caja' && !prefijo) return setError('Elige la letra de los folios.');
    setGuardando(true);
    await configurarDispositivo({ nombre, tipo, prefijo: tipo === 'caja' ? prefijo : null });
    setGuardando(false);
    setError(null);
    alGuardar?.();
  }

  return (
    <form onSubmit={guardar} className="flex flex-col gap-5">
      <Campo
        etiqueta="Nombre"
        placeholder="Caja 1"
        value={nombre}
        onChange={(e) => {
          setNombre(e.target.value);
          setError(null);
        }}
        maxLength={40}
      />
      <Switch
        etiquetaVisible
        ancho
        etiqueta="Tipo"
        valor={tipo}
        alCambiar={setTipo}
        opciones={[
          { valor: 'caja', texto: 'Caja (vende)' },
          { valor: 'consulta', texto: 'Consulta (solo ve y administra)' },
        ]}
      />
      {tipo === 'caja' && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-etiqueta font-bold text-secundario">
            Letra de los folios (A-000123). Cada caja usa una distinta.
          </legend>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(48px,1fr))] gap-2">
            {LETRAS.map((l) => {
              const otro = usadoPor(l);
              return (
                <button
                  key={l}
                  type="button"
                  aria-pressed={prefijo === l}
                  aria-label={otro ? `${l} (la usa ${otro})` : l}
                  title={otro ? `La usa ${otro}` : undefined}
                  onClick={() => {
                    setPrefijo(l);
                    setError(null);
                  }}
                  className={`min-h-12 rounded-boton text-producto font-extrabold transition-colors active:scale-[0.98] ${
                    prefijo === l
                      ? 'bg-tinta text-superficie'
                      : otro
                        ? 'border border-dashed border-secundario/50 bg-fondo text-secundario'
                        : 'bg-superficie shadow-anillo active:bg-fondo'
                  }`}
                >
                  {l}
                </button>
              );
            })}
          </div>
          {enUso && (
            <p className="rounded-boton bg-aviso-fondo px-3.5 py-3 text-aviso" role="alert">
              La letra {prefijo} ya la usa «{enUso.nombre}». Úsala solo si esta tablet reemplaza a esa caja;
              si no, los folios se repetirán.
            </p>
          )}
        </fieldset>
      )}
      {error && (
        <p className="rounded-boton bg-error/10 px-3.5 py-3 font-bold text-error" role="alert">
          {error}
        </p>
      )}
      <div className={botonAncho ? 'flex flex-col gap-2' : 'flex flex-wrap items-center justify-end gap-3'}>
        {aviso}
        <Boton type="submit" variante="primario" tamano="grande" disabled={guardando}>
          {textoGuardar}
        </Boton>
      </div>
    </form>
  );
}
