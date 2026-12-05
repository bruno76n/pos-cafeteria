import { useState, type FormEvent } from 'react';
import { Boton } from '@/componentes/Boton';
import { Campo } from '@/componentes/Campo';
import { Interruptor } from '@/componentes/Interruptor';
import { Panel } from '@/componentes/Panel';
import { inicializarNegocio } from '@/datos/escrituras';
import { esPinValido } from '@/dominio/pin';
import { useSesion } from '@/estado/sesion';
import { Marca } from '@/componentes/Marca';
import { PantallaCentrada } from './componentes/PantallaCentrada';

const soloNumeros = (v: string) => v.replace(/\D/g, '').slice(0, 6);

/** Asistente inicial: solo aparece si no hay configuración ni local ni en el servidor. */
export function Bienvenida() {
  const entrar = useSesion((s) => s.entrar);
  const [negocio, setNegocio] = useState('');
  const [nombre, setNombre] = useState('');
  const [pin, setPin] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [cargarMenu, setCargarMenu] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function empezar(e: FormEvent) {
    e.preventDefault();
    if (!negocio.trim()) return setError('Escribe el nombre del negocio.');
    if (!nombre.trim()) return setError('Escribe el nombre del Administrador.');
    if (!esPinValido(pin)) return setError('El PIN debe tener de 4 a 6 números.');
    if (pin !== confirmacion) return setError('Los PIN no coinciden.');
    setGuardando(true);
    const admin = await inicializarNegocio({ nombreNegocio: negocio, admin: { nombre, pin }, cargarMenu });
    entrar(admin.id);
  }

  return (
    <PantallaCentrada ancho="max-w-[560px]" className="gap-5">
      <div className="flex items-center justify-center gap-3">
        <Marca nombre={negocio} decorativa />
        <span className="text-producto font-extrabold">{negocio.trim() || 'Tu negocio'}</span>
      </div>
      <Panel>
        <form onSubmit={empezar} className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h1 className="text-pantalla font-extrabold">Bienvenida</h1>
            <p className="text-secundario">Tres datos y listo para vender.</p>
          </div>
          <Campo
            etiqueta="Nombre del negocio"
            maxLength={40}
            value={negocio}
            onChange={(e) => setNegocio(e.target.value)}
          />
          <fieldset className="flex flex-col gap-4 border-t border-divisor pt-5">
            <legend className="float-left mb-1 flex w-full flex-col">
              <span className="text-producto font-extrabold">Administrador</span>
              <span className="text-etiqueta text-secundario">
                Puede todo, incluso Usuarios y Ajustes. Entra con su PIN.
              </span>
            </legend>
            <Campo
              etiqueta="Nombre"
              maxLength={30}
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo
                etiqueta="PIN (4 a 6 números)"
                type="password"
                inputMode="numeric"
                autoComplete="new-password"
                value={pin}
                onChange={(e) => setPin(soloNumeros(e.target.value))}
              />
              <Campo
                etiqueta="Confirma el PIN"
                type="password"
                inputMode="numeric"
                autoComplete="new-password"
                value={confirmacion}
                onChange={(e) => setConfirmacion(soloNumeros(e.target.value))}
              />
            </div>
          </fieldset>
          <div className="border-t border-divisor pt-3">
            <Interruptor
              etiqueta="Cargar menú de ejemplo"
              descripcion="Crepas con ingredientes, cafés con tamaños, bebidas frías, alimentos y postres. Lo puedes editar después."
              activo={cargarMenu}
              alCambiar={setCargarMenu}
            />
          </div>
          {error && (
            <p className="rounded-boton bg-error/10 px-3.5 py-3 font-bold text-error" role="alert">
              {error}
            </p>
          )}
          <Boton type="submit" variante="primario" tamano="grande" disabled={guardando}>
            Empezar
          </Boton>
        </form>
      </Panel>
    </PantallaCentrada>
  );
}
