import { useState, type FormEvent } from 'react';
import { Boton } from '@/componentes/Boton';
import { Campo } from '@/componentes/Campo';
import { Panel } from '@/componentes/Panel';
import { useConfig, useMeta } from '@/datos/consultas';
import { iniciarSesion } from '@/datos/sesion';
import { MENSAJE_SESION_EXPIRADA } from '@/datos/sync';
import { Marca } from '@/componentes/Marca';
import { PantallaCentrada } from './componentes/PantallaCentrada';

/** Inicio de sesión de la cuenta (una vez por dispositivo). */
export function Acceso() {
  const sesion = useMeta('sesion');
  const config = useConfig();
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const correoMostrado = correo || sesion?.cuenta.correo || '';
  const negocio = config?.negocio.nombre;

  async function entrar(e: FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    const r = await iniciarSesion(correoMostrado, contrasena);
    setEnviando(false);
    if (!r.ok) setError(r.error);
  }

  return (
    <PantallaCentrada ancho="max-w-[440px]" className="gap-5">
      <div className="flex items-center justify-center gap-3">
        <Marca nombre={negocio} decorativa />
        <span className="text-producto font-extrabold">{negocio || 'POS Cafetería'}</span>
      </div>
      <Panel>
        <form onSubmit={entrar} className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h1 className="text-seccion font-extrabold">Inicia sesión</h1>
            <p className="text-secundario">Con la cuenta de la cafetería.</p>
          </div>
          {sesion?.expirada && (
            <p className="rounded-boton bg-aviso-fondo px-3.5 py-3 text-aviso" role="alert">
              {MENSAJE_SESION_EXPIRADA} Las ventas guardadas en esta tablet se subirán al entrar.
            </p>
          )}
          <Campo
            etiqueta="Correo"
            type="email"
            autoComplete="username"
            inputMode="email"
            required
            value={correoMostrado}
            onChange={(e) => setCorreo(e.target.value)}
          />
          <Campo
            etiqueta="Contraseña"
            type="password"
            autoComplete="current-password"
            required
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
          />
          {error && (
            <p className="rounded-boton bg-error/10 px-3.5 py-3 font-bold text-error" role="alert">
              {error}
            </p>
          )}
          <Boton type="submit" variante="primario" tamano="grande" disabled={enviando}>
            {enviando ? 'Entrando…' : 'Entrar'}
          </Boton>
        </form>
      </Panel>
    </PantallaCentrada>
  );
}
