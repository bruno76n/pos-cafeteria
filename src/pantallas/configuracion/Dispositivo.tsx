import { useState } from 'react';
import { Fila } from '@/componentes/Fila';
import { Insignia } from '@/componentes/Insignia';
import { Interruptor } from '@/componentes/Interruptor';
import { Panel } from '@/componentes/Panel';
import { Pantalla } from '@/componentes/Pantalla';
import { Switch } from '@/componentes/Switch';
import { guardarMeta } from '@/datos/bd';
import { useDispositivoActual, useDispositivos, useMeta } from '@/datos/consultas';
import { guardar } from '@/datos/escrituras';
import { useUsuarioActivo } from '@/estado/sesion';
import { FormularioDispositivo } from '@/pantallas/acceso/FormularioDispositivo';
import { ColumnasAjustes } from './componentes/ColumnasAjustes';
import { PanelFilas } from './componentes/PanelFilas';

const MINUTOS = ['0', '1', '5', '15', '30'] as const;

/**
 * Las demás tablets de la cuenta: nombre, tipo, folios y su interruptor de activo. Una tablet
 * desactivada deja de vender (su historial se conserva; los dispositivos nunca se borran).
 */
function OtrosDispositivos({ miId }: { miId: string }) {
  const dispositivos = useDispositivos();
  if (!dispositivos) return null;
  const otros = dispositivos.filter((d) => d.id !== miId);

  return (
    <PanelFilas
      titulo="Otros dispositivos"
      etiqueta="Otros dispositivos"
      className="lg:w-[380px]"
      pie={
        <p className="text-etiqueta text-secundario">
          Una tablet desactivada deja de vender y de abrir caja. Sus ventas y cortes se conservan.
        </p>
      }
    >
      {otros.length === 0 ? (
        <div className="flex flex-col items-center gap-1 py-8 text-center">
          <p className="font-bold">Solo esta tablet</p>
          <p className="text-secundario">Las demás aparecen aquí cuando entran con la cuenta.</p>
        </div>
      ) : (
        otros.map((d) => (
          <Fila
            key={d.id}
            etiqueta={<span className={d.activo ? '' : 'text-secundario'}>{d.nombre}</span>}
            descripcion={
              d.tipo !== 'caja'
                ? 'Solo consulta'
                : `Folios ${d.prefijo}-…, ${d.ultimoFolio ? `último ${d.ultimoFolio}` : 'sin ventas todavía'}`
            }
          >
            {!d.activo && <Insignia tono="aviso">Desactivada</Insignia>}
            <Interruptor
              soloInterruptor
              etiqueta={`${d.nombre} activa`}
              activo={d.activo}
              alCambiar={(activo) => void guardar('dispositivos', { ...d, activo })}
            />
          </Fila>
        ))
      )}
    </PanelFilas>
  );
}

/** Configuración de esta tablet: nombre, tipo, prefijo, bloqueo automático, tema y almacenamiento. */
export function ConfigDispositivo() {
  const dispositivo = useDispositivoActual();
  const { esAdmin } = useUsuarioActivo();
  const bloqueo = useMeta('bloqueoMinutos');
  const persistente = useMeta('almacenamientoPersistente');
  const tema = useMeta('tema');
  const [guardado, setGuardado] = useState(false);
  if (!dispositivo || bloqueo === undefined || persistente === undefined) return null;

  return (
    <Pantalla titulo="Dispositivo" detalle="Esta tablet y las demás de la cuenta">
      <ColumnasAjustes lateral={esAdmin && <OtrosDispositivos miId={dispositivo.id} />}>
        <Panel titulo="Este dispositivo" etiqueta="Este dispositivo">
          <FormularioDispositivo
            key={dispositivo.actualizadoEn}
            actual={dispositivo}
            textoGuardar="Guardar dispositivo"
            botonAncho={false}
            aviso={
              guardado && (
                <p className="font-bold text-exito" role="status">
                  Dispositivo guardado.
                </p>
              )
            }
            alGuardar={() => setGuardado(true)}
          />
        </Panel>

        <PanelFilas titulo="Pantalla">
          <Fila etiqueta="Bloqueo automático" descripcion="Pide el PIN si nadie usa la tablet.">
            <Switch
              etiqueta="Bloqueo automático por inactividad"
              valor={String(bloqueo ?? 0) as (typeof MINUTOS)[number]}
              alCambiar={(m) => void guardarMeta('bloqueoMinutos', Number(m))}
              opciones={MINUTOS.map((m) => ({ valor: m, texto: m === '0' ? 'Nunca' : `${m} min` }))}
            />
          </Fila>
          <Fila etiqueta="Tema">
            <Switch
              etiqueta="Tema"
              valor={tema ?? 'claro'}
              alCambiar={(t) => void guardarMeta('tema', t)}
              opciones={[
                { valor: 'automatico', texto: 'Automático' },
                { valor: 'claro', texto: 'Claro' },
                { valor: 'oscuro', texto: 'Oscuro' },
              ]}
            />
          </Fila>
        </PanelFilas>

        <PanelFilas titulo="Almacenamiento" etiqueta="Almacenamiento">
          <Fila
            etiqueta="Datos de esta tablet"
            descripcion={
              persistente
                ? 'Persistente: el navegador no borrará las ventas guardadas en esta tablet.'
                : 'No persistente: si falta espacio, el navegador podría borrar los datos locales. Instala la app para protegerlos.'
            }
          >
            {persistente ? (
              <Insignia tono="exito">Protegidos</Insignia>
            ) : (
              <Insignia tono="aviso">Sin proteger</Insignia>
            )}
          </Fila>
        </PanelFilas>
      </ColumnasAjustes>
    </Pantalla>
  );
}
