import { Bluetooth, Printer, RefreshCw, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Boton } from '@/componentes/Boton';
import { Fila } from '@/componentes/Fila';
import { Insignia } from '@/componentes/Insignia';
import { Panel } from '@/componentes/Panel';
import { Pantalla } from '@/componentes/Pantalla';
import { Switch } from '@/componentes/Switch';
import { VistaTicket } from '@/componentes/VistaTicket';
import { useConfig } from '@/datos/consultas';
import { cambiarConfigImpresora, useConfigImpresora } from '@/datos/impresora';
import type { ConfigGeneral } from '@/dominio/tipos';
import { opcionesComanda } from '@/impresion/comanda';
import {
  AVANCE_MAXIMO,
  COPIAS_MAXIMAS,
  columnasDeImpresora,
  type ConfigImpresora as Config,
  type Densidad,
  type TipoImpresora,
} from '@/impresion/configImpresora';
import {
  DRIVERS,
  driversDisponibles,
  ErrorImpresion,
  MENSAJES_IMPRESORA,
  type EstadoConexion,
} from '@/impresion/drivers';
import { ticketDePrueba, useEstadoImpresora, useImpresora } from '@/impresion/usarImpresora';
import { ColumnasAjustes } from './componentes/ColumnasAjustes';
import { FilaInterruptor, PanelFilas } from './componentes/PanelFilas';
import { useMuestrasImpresion } from './VistaPreviaTicket';

const NOMBRE_TIPO: Record<TipoImpresora, string> = {
  bluetooth: 'Bluetooth',
  rawbt: 'RawBT',
  sistema: 'Sistema',
};

const INSIGNIA_ESTADO: Record<EstadoConexion, { tono: 'exito' | 'neutro' | 'aviso'; texto: string }> = {
  conectada: { tono: 'exito', texto: 'Conectada' },
  desconectada: { tono: 'neutro', texto: 'Desconectada' },
  buscando: { tono: 'aviso', texto: 'Buscando' },
};

const numeros = (desde: number, hasta: number) =>
  Array.from({ length: hasta - desde + 1 }, (_, i) => String(desde + i));

type Aviso = { tipo: 'ok' | 'error'; mensaje: string; ayuda?: string | undefined } | null;

function Mensaje({ aviso }: { aviso: Aviso }) {
  if (!aviso) return null;
  return aviso.tipo === 'ok' ? (
    <p className="font-bold text-exito" role="status">
      {aviso.mensaje}
    </p>
  ) : (
    <div role="alert" className="flex flex-col gap-0.5">
      <p className="font-bold text-error">{aviso.mensaje}</p>
      {aviso.ayuda && <p className="text-etiqueta text-secundario">{aviso.ayuda}</p>}
    </div>
  );
}

/** Impresora Bluetooth elegida (o "Sin impresora elegida"), su estado y Buscar, Reconectar y Olvidar. */
function FilaBluetooth({ config, alAvisar }: { config: Config; alAvisar: (a: Aviso) => void }) {
  const driver = DRIVERS.bluetooth;
  const estado = useEstadoImpresora(driver);
  const insignia = INSIGNIA_ESTADO[estado];

  async function buscar() {
    alAvisar(null);
    try {
      const dispositivo = await driver.conectar();
      await cambiarConfigImpresora({ dispositivo });
      alAvisar({ tipo: 'ok', mensaje: MENSAJES_IMPRESORA.conectada });
    } catch (e) {
      const error = e instanceof ErrorImpresion ? e : new ErrorImpresion(MENSAJES_IMPRESORA.conexionPerdida);
      alAvisar({ tipo: 'error', mensaje: error.message, ayuda: error.ayuda });
    }
  }

  async function olvidar() {
    await driver.olvidar(config);
    await cambiarConfigImpresora({ dispositivo: null });
    alAvisar(null);
  }

  return (
    <div className="flex flex-col gap-3 py-3.5">
      <div className="flex items-center gap-3">
        <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-boton bg-pista">
          <Bluetooth size={20} className="text-secundario" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold">{config.dispositivo?.nombre ?? 'Sin impresora elegida'}</span>
          <span className="block text-etiqueta text-secundario">
            {config.dispositivo
              ? 'Bluetooth · se reconecta sola al abrir la app.'
              : 'Solo impresoras Bluetooth Low Energy, en Chrome (Android o computadora) con HTTPS.'}
          </span>
        </span>
        {config.dispositivo && (
          <span aria-live="polite" className="shrink-0">
            <Insignia tono={insignia.tono}>{insignia.texto}</Insignia>
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Boton
          variante={config.dispositivo ? 'secundario' : 'primario'}
          disabled={estado === 'buscando'}
          onClick={buscar}
        >
          <Search aria-hidden size={20} /> Buscar impresora
        </Boton>
        {config.dispositivo && estado !== 'conectada' && (
          <Boton disabled={estado === 'buscando'} onClick={() => void driver.reconectar(config)}>
            <RefreshCw aria-hidden size={20} /> Reconectar
          </Boton>
        )}
        {config.dispositivo && (
          <Boton variante="peligro" className="ml-auto" onClick={olvidar}>
            <Trash2 aria-hidden size={20} /> Olvidar impresora
          </Boton>
        )}
      </div>
    </div>
  );
}

function NotaRawBT() {
  return (
    <div className="flex flex-col gap-2 py-3.5 text-secundario">
      <p>
        RawBT es una app de Android que imprime en impresoras Bluetooth clásico (las que el navegador no ve).
        El POS le manda el ticket y RawBT lo imprime.
      </p>
      <p>
        Cómo instalarla: en la tablet, busca «RawBT» en Google Play e instálala; empareja la impresora en
        Ajustes › Bluetooth; abre RawBT, elige la impresora y regresa aquí a «Imprimir prueba».
      </p>
    </div>
  );
}

type Muestra = 'comanda' | 'ticket';

/** Panel derecho: la comanda o el ticket de la venta más reciente al ancho de papel elegido. */
function VistaPreviaImpresion({ configNegocio }: { configNegocio: ConfigGeneral }) {
  const muestras = useMuestrasImpresion(configNegocio);
  const [muestra, setMuestra] = useState<Muestra>(() =>
    opcionesComanda(configNegocio.ticket).imprimir ? 'comanda' : 'ticket',
  );
  if (!muestras) return null;
  const doc = muestra === 'comanda' ? muestras.comanda : muestras.ticket;
  return (
    <aside aria-label="Vista previa de la impresión">
      <Panel titulo="Vista previa" detalle={`Papel de ${muestras.ancho} mm`}>
        <div className="flex flex-col gap-4">
          <Switch
            etiqueta="Qué mostrar"
            ancho
            valor={muestra}
            alCambiar={setMuestra}
            opciones={[
              { valor: 'comanda', texto: 'Comanda' },
              { valor: 'ticket', texto: 'Ticket' },
            ]}
          />
          {doc ? (
            <VistaTicket
              doc={doc}
              etiqueta={muestra === 'comanda' ? 'Vista previa de la comanda' : 'Vista previa del ticket'}
            />
          ) : (
            <p className="max-w-[32ch] py-6 text-center text-secundario">
              Esta venta no tiene productos que vayan a cocina.
            </p>
          )}
        </div>
      </Panel>
    </aside>
  );
}

/** Impresora de este dispositivo (se guarda localmente, no se sincroniza). Los cambios se guardan al tocarlos. */
export function ConfigImpresora() {
  const configNegocio = useConfig();
  const config = useConfigImpresora();
  const { imprimir, fallo, imprimiendo } = useImpresora();
  const [aviso, setAviso] = useState<Aviso>(null);
  const [pruebaEnviada, setPruebaEnviada] = useState(false);
  if (!config) return null;

  const disponibles = driversDisponibles();
  const tipo: TipoImpresora = disponibles.some((d) => d.tipo === config.tipo) ? config.tipo : 'sistema';
  const hayDirectas = disponibles.length > 1;
  const esEscPos = tipo !== 'sistema';
  const cambiar = (cambios: Partial<Config>) => void cambiarConfigImpresora(cambios);
  const hayMensajes = Boolean(aviso || fallo || pruebaEnviada);

  async function prueba() {
    if (!configNegocio) return;
    setPruebaEnviada(false);
    setAviso(null);
    setPruebaEnviada((await imprimir(ticketDePrueba(configNegocio, columnasDeImpresora(config!)))) === null);
  }

  return (
    <Pantalla titulo="Impresora" detalle="Se guarda solo en esta tablet.">
      <ColumnasAjustes lateral={configNegocio && <VistaPreviaImpresion configNegocio={configNegocio} />}>
        <PanelFilas
          titulo="Conexión de esta tablet"
          pie={
            hayMensajes && (
              <div className="flex flex-col gap-2">
                <Mensaje aviso={aviso} />
                {fallo && <Mensaje aviso={{ tipo: 'error', mensaje: fallo.mensaje, ayuda: fallo.ayuda }} />}
                {pruebaEnviada && !fallo && (
                  <p className="font-bold text-exito" role="status">
                    Prueba enviada a la impresora.
                  </p>
                )}
              </div>
            )
          }
        >
          <div className="flex flex-col gap-2 py-3.5">
            <Switch
              etiqueta="Tipo de conexión"
              ancho
              valor={tipo}
              alCambiar={(t) => {
                setAviso(null);
                cambiar({ tipo: t });
              }}
              opciones={disponibles.map((d) => ({ valor: d.tipo, texto: NOMBRE_TIPO[d.tipo] }))}
            />
            {!hayDirectas && (
              <p className="text-etiqueta text-secundario">
                Este navegador no puede conectarse directo a una impresora: Bluetooth necesita Chrome en
                Android o computadora con HTTPS, y RawBT solo existe en Android. Se imprime con el diálogo de
                impresión del sistema.
              </p>
            )}
          </div>
          {tipo === 'bluetooth' && <FilaBluetooth config={config} alAvisar={setAviso} />}
          {tipo === 'rawbt' && <NotaRawBT />}
          {tipo === 'sistema' && hayDirectas && (
            <p className="py-3.5 text-secundario">
              Abre el diálogo de impresión del navegador. Ahí se eligen la impresora y las copias.
            </p>
          )}
          <Fila
            etiqueta="Prueba de impresión"
            descripcion="Un ticket corto con acentos, ñ y el ancho elegido."
          >
            <Boton variante="primario" disabled={!configNegocio || imprimiendo} onClick={prueba}>
              <Printer aria-hidden size={20} /> {fallo ? 'Reintentar' : 'Imprimir prueba'}
            </Boton>
          </Fila>
        </PanelFilas>

        <PanelFilas titulo="Papel y opciones">
          <Fila etiqueta="Ancho de papel">
            <Switch
              etiqueta="Ancho de papel"
              valor={String(config.ancho) as '58' | '80'}
              alCambiar={(a) => cambiar({ ancho: a === '80' ? 80 : 58 })}
              opciones={[
                { valor: '58', texto: '58 mm (32 columnas)' },
                { valor: '80', texto: '80 mm (48 columnas)' },
              ]}
            />
          </Fila>
          {esEscPos && (
            <>
              <Fila
                etiqueta="Densidad"
                descripcion="Qué tan oscuro imprime. Si sale igual o con signos raros, déjala en Normal."
              >
                <Switch
                  etiqueta="Densidad (qué tan oscuro imprime)"
                  valor={config.densidad}
                  alCambiar={(densidad: Densidad) => cambiar({ densidad })}
                  opciones={[
                    { valor: 'baja', texto: 'Baja' },
                    { valor: 'normal', texto: 'Normal' },
                    { valor: 'alta', texto: 'Alta' },
                  ]}
                />
              </Fila>
              <Fila
                etiqueta="Líneas de avance al final"
                descripcion="Para que el papel salga de la impresora."
              >
                <Switch
                  etiqueta="Líneas de avance al final"
                  valor={String(config.avance)}
                  alCambiar={(n) => cambiar({ avance: Number(n) })}
                  opciones={numeros(0, AVANCE_MAXIMO).map((n) => ({ valor: n, texto: n }))}
                />
              </Fila>
              <FilaInterruptor
                etiqueta="Cortar papel al final"
                descripcion="Solo si la impresora tiene cortador (muchas de 58 mm no lo tienen)."
                activo={config.cortar}
                alCambiar={(cortar) => cambiar({ cortar })}
              />
              <Fila etiqueta="Copias">
                <Switch
                  etiqueta="Copias"
                  valor={String(config.copias)}
                  alCambiar={(n) => cambiar({ copias: Number(n) })}
                  opciones={numeros(1, COPIAS_MAXIMAS).map((n) => ({ valor: n, texto: n }))}
                />
              </Fila>
            </>
          )}
          <FilaInterruptor
            etiqueta="Imprimir automáticamente"
            descripcion="Imprime la comanda al enviar a cocina y el ticket al cobrar."
            activo={config.imprimirAlCobrar}
            alCambiar={(imprimirAlCobrar) => cambiar({ imprimirAlCobrar })}
          />
        </PanelFilas>
      </ColumnasAjustes>
    </Pantalla>
  );
}
