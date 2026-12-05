import { CircleAlert, Clock, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Boton } from '@/componentes/Boton';
import { Insignia } from '@/componentes/Insignia';
import { Panel } from '@/componentes/Panel';
import { Pantalla } from '@/componentes/Pantalla';
import {
  useConfig,
  useCuentasAbiertasConLineas,
  useDispositivoActual,
  useTurnoAbierto,
} from '@/datos/consultas';
import { calcularTotales, cantidadDeProductos } from '@/dominio/carrito';
import { etiquetaCuenta, numeroDeCuenta } from '@/dominio/cuentas';
import { formatearDinero } from '@/dominio/dinero';
import { formatearHora } from '@/dominio/fechas';
import type { Cuenta } from '@/dominio/tipos';
import { useCarrito } from '@/estado/carrito';
import { TablaTocable, type ColumnaTocable } from './componentes/TablaTocable';
import { DialogoNuevaCuenta } from './DialogoNuevaCuenta';
import { formatearMinutos, minutosDesde, textoComandas, tonoTiempo } from './tiempo';

interface FilaCuenta {
  cuenta: Cuenta;
  hora: string;
  minutos: number;
  comandas: number;
  /** Piezas del borrador de esta tablet que aún no salen a cocina. */
  porEnviar: number;
  /** Lo ya enviado a cocina, en centavos. */
  total: number;
}

/** La hora del reloj, al minuto: el tiempo de cada cuenta avanza solo. */
function useAhora() {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const reloj = setInterval(() => setAhora(Date.now()), 30_000);
    return () => clearInterval(reloj);
  }, []);
  return ahora;
}

const TONO_TIEMPO = {
  normal: 'text-secundario',
  aviso: 'font-bold text-aviso',
  alto: 'font-bold text-error',
} as const;

function Tiempo({ minutos }: { minutos: number }) {
  const tono = tonoTiempo(minutos);
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap ${TONO_TIEMPO[tono]}`}>
      {tono !== 'normal' && <Clock aria-hidden size={16} strokeWidth={2.4} />}
      {formatearMinutos(minutos)}
    </span>
  );
}

/** "1 comanda · enviada", "0 comandas · 2 por enviar" (lo por enviar es el borrador de esta tablet). */
function Cocina({ comandas, porEnviar }: { comandas: number; porEnviar: number }) {
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className={`whitespace-nowrap ${comandas === 0 ? 'text-secundario' : ''}`}>
        {textoComandas(comandas)}
      </span>
      {porEnviar > 0 ? (
        <Insignia tono="aviso">{porEnviar} por enviar</Insignia>
      ) : (
        comandas > 0 && <Insignia tono="exito">{comandas === 1 ? 'enviada' : 'enviadas'}</Insignia>
      )}
    </span>
  );
}

/**
 * Cuentas abiertas de todas las cajas, de la más antigua a la más nueva, en una tabla: tocar una
 * fila ("Abrir") la abre en Orden; "Cobrar" la abre en Orden lista para cobrar. "Nueva cuenta"
 * (en la barra) abre una vacía con nombre opcional.
 */
export function Cuentas() {
  const navegar = useNavigate();
  const dispositivo = useDispositivoActual();
  const turno = useTurnoAbierto(dispositivo?.id);
  const config = useConfig();
  const cuentas = useCuentasAbiertasConLineas();
  const borradores = useCarrito((s) => s.borradores);
  const ahora = useAhora();
  const [abriendo, setAbriendo] = useState(false);
  if (!config || !cuentas || turno === undefined) return null;

  /** Orden con la cuenta activa. `cobrar` pide a Orden abrir el cobro al llegar (si lo atiende). */
  const abrir = (cuentaId: string, cobrar = false) => {
    useCarrito.getState().activarCuenta(cuentaId);
    void navegar('/venta', cobrar ? { state: { cobrar: true } } : undefined);
  };

  const filas: FilaCuenta[] = cuentas.map(({ cuenta, lineas, comandas }) => {
    const borrador = borradores[cuenta.id];
    return {
      cuenta,
      hora: formatearHora(cuenta.fecha, config.zonaHoraria),
      minutos: minutosDesde(cuenta.fecha, ahora),
      comandas,
      porEnviar: borrador ? cantidadDeProductos(borrador) : 0,
      total: calcularTotales(lineas, null, config.ventas).total,
    };
  });
  const porCobrar = filas.reduce((suma, f) => suma + f.total, 0);
  const variasCajas = new Set(cuentas.map((c) => c.cuenta.dispositivoId)).size > 1;

  const columnas: ColumnaTocable<FilaCuenta>[] = [
    {
      titulo: 'Cuenta',
      celda: ({ cuenta }) => (
        <>
          <span className="sr-only">{numeroDeCuenta(cuenta)}</span>
          <span aria-hidden className="cifras text-seccion leading-none font-extrabold">
            {cuenta.numero}
          </span>
        </>
      ),
    },
    {
      titulo: 'Nombre',
      pista: 'minmax(7rem, 1fr)',
      clase: 'min-w-0',
      celda: ({ cuenta }) =>
        cuenta.nombre ? (
          <span className="block truncate font-bold">{cuenta.nombre}</span>
        ) : (
          <span className="text-tenue">Sin nombre</span>
        ),
    },
    ...(variasCajas
      ? [
          {
            titulo: 'Caja',
            clase: 'min-w-18',
            celda: ({ cuenta }: FilaCuenta) => (
              <span className="block max-w-36 truncate text-secundario">{cuenta.dispositivoNombre}</span>
            ),
          },
        ]
      : []),
    {
      titulo: 'Abierta',
      // En vertical no cabe: se oculta (la hora y quién la abrió también están en Orden).
      clase: 'min-w-24 max-lg:hidden',
      celda: ({ cuenta, hora }) => (
        <>
          <span className="sr-only">
            abierta a las {hora} por {cuenta.abiertaPor.nombre}
          </span>
          <span aria-hidden className="flex max-w-48 gap-1 whitespace-nowrap">
            <span className="cifras">{hora}</span>
            <span className="text-secundario">·</span>
            <span className="truncate text-secundario">{cuenta.abiertaPor.nombre}</span>
          </span>
        </>
      ),
    },
    { titulo: 'Tiempo', celda: ({ minutos }) => <Tiempo minutos={minutos} /> },
    {
      titulo: 'Cocina',
      celda: ({ comandas, porEnviar }) => <Cocina comandas={comandas} porEnviar={porEnviar} />,
    },
    {
      titulo: 'Total',
      alinear: 'derecha',
      celda: ({ total }) => (
        <span className="cifras text-producto font-extrabold whitespace-nowrap">
          {formatearDinero(total)}
        </span>
      ),
    },
  ];

  return (
    <Pantalla
      titulo={cuentas.length > 0 ? `Cuentas abiertas (${cuentas.length})` : 'Cuentas abiertas'}
      detalle={cuentas.length > 0 ? `${formatearDinero(porCobrar)} por cobrar` : undefined}
      acciones={
        <Boton variante="primario" className="h-13" disabled={!turno} onClick={() => setAbriendo(true)}>
          <Plus aria-hidden size={20} strokeWidth={2.4} /> Nueva cuenta
        </Boton>
      }
    >
      {!turno && (
        <p
          role="note"
          className="flex items-center gap-3 rounded-panel bg-superficie px-5 py-3.5 font-semibold shadow-anillo"
        >
          <CircleAlert aria-hidden size={20} className="shrink-0 text-aviso" />
          Abre la caja para abrir cuentas y cobrarlas.
        </p>
      )}
      <Panel sinRelleno>
        {filas.length === 0 ? (
          <div className="flex flex-col items-center gap-1 px-6 py-16 text-center">
            <p className="font-bold">No hay cuentas abiertas.</p>
            <p className="text-secundario">Toca “Nueva cuenta” o envía un pedido a cocina desde Orden.</p>
          </div>
        ) : (
          <TablaTocable
            etiqueta="Cuentas abiertas"
            columnas={columnas}
            filas={filas}
            clave={(f) => f.cuenta.id}
            accion="Abrir"
            alTocar={(f) => abrir(f.cuenta.id)}
            acciones={({ cuenta, total, porEnviar }) => (
              <>
                <span id={`cuenta-${cuenta.id}`} hidden>
                  {etiquetaCuenta(cuenta)}
                </span>
                <Boton
                  variante="dinero"
                  className="h-13 px-5"
                  aria-describedby={`cuenta-${cuenta.id}`}
                  disabled={!turno || (total === 0 && porEnviar === 0)}
                  onClick={() => abrir(cuenta.id, true)}
                >
                  Cobrar
                </Boton>
              </>
            )}
          />
        )}
      </Panel>
      {abriendo && turno && dispositivo && (
        <DialogoNuevaCuenta
          turno={turno}
          dispositivo={dispositivo}
          alCerrar={() => setAbriendo(false)}
          alAbrir={(cuenta) => abrir(cuenta.id)}
        />
      )}
    </Pantalla>
  );
}
