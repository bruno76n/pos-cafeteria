import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { Boton } from '@/componentes/Boton';
import { Campo } from '@/componentes/Campo';
import { Hoja } from '@/componentes/Hoja';
import { Switch } from '@/componentes/Switch';
import { useConfig, useDispositivoActual, useTurnoAbierto } from '@/datos/consultas';
import { cancelarVenta, registrarDevolucion } from '@/datos/escrituras';
import { NOMBRE_METODO } from '@/dominio/cobro';
import {
  calcularReembolso,
  cantidadesDevueltas,
  devolverTodo,
  type LineaADevolver,
} from '@/dominio/devoluciones';
import { formatearDinero } from '@/dominio/dinero';
import { nombreLinea } from '@/dominio/personalizacion';
import type { Devolucion, MetodoPago, Venta } from '@/dominio/tipos';
import { useAutorizar } from '@/estado/autorizacion';

/** Cancelar una venta del turno abierto: motivo obligatorio y permiso `cancelarVentas` (o autorización). */
export function DialogoCancelar({
  venta,
  alCerrar,
  alCancelar,
}: {
  venta: Venta;
  alCerrar: () => void;
  alCancelar: () => void;
}) {
  const autorizar = useAutorizar();
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function cancelar() {
    if (!motivo.trim()) return setError('Escribe el motivo.');
    const permitido = await autorizar('cancelarVentas');
    if (!permitido) return;
    try {
      await cancelarVenta({ ventaId: venta.id, motivo, ...permitido });
      alCancelar();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Hoja
      titulo={`Cancelar la venta ${venta.folio} por ${formatearDinero(venta.total)}`}
      centrada
      ancho="max-w-lg"
      alCerrar={alCerrar}
      pie={
        <div className="flex justify-end gap-2">
          <Boton tamano="grande" onClick={alCerrar}>
            Volver
          </Boton>
          <Boton variante="peligro" tamano="grande" onClick={cancelar}>
            Cancelar venta
          </Boton>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-secundario">
          El dinero se devuelve en este momento y la venta deja de contar en la caja.
        </p>
        <Campo
          etiqueta="Motivo"
          value={motivo}
          maxLength={120}
          onChange={(e) => setMotivo(e.target.value)}
          error={error}
        />
      </div>
    </Hoja>
  );
}

/** Devolución de una venta pagada (o devuelta en parte): líneas y piezas, método de reembolso y motivo. */
export function DialogoDevolucion({
  venta,
  previas,
  alCerrar,
}: {
  venta: Venta;
  previas: Devolucion[];
  alCerrar: () => void;
}) {
  const config = useConfig();
  const dispositivo = useDispositivoActual();
  const turno = useTurnoAbierto(dispositivo?.id);
  const autorizar = useAutorizar();
  const devueltas = cantidadesDevueltas(previas);
  const [seleccion, setSeleccion] = useState<LineaADevolver[]>(() => devolverTodo(venta, previas));
  const metodos: MetodoPago[] = [
    'efectivo',
    ...(config?.pagos.tarjeta ? (['tarjeta'] as const) : []),
    ...(config?.pagos.transferencia ? (['transferencia'] as const) : []),
  ];
  const [metodo, setMetodo] = useState<MetodoPago>(venta.pagos[0]?.metodo ?? 'efectivo');
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const reembolso = calcularReembolso(venta, seleccion, previas);
  const cantidad = (lineaId: string) => seleccion.find((s) => s.lineaId === lineaId)?.cantidad ?? 0;
  const cambiarCantidad = (lineaId: string, n: number) =>
    setSeleccion((s) => [...s.filter((x) => x.lineaId !== lineaId), { lineaId, cantidad: n }]);
  const sinCaja = metodo === 'efectivo' && !turno;

  async function devolver() {
    if (!reembolso.ok) return setError(reembolso.error);
    if (!motivo.trim()) return setError('Escribe el motivo.');
    if (sinCaja) return setError('Para devolver en efectivo abre la caja de este dispositivo.');
    const permitido = await autorizar('cancelarVentas');
    if (!permitido) return;
    try {
      await registrarDevolucion({ ventaId: venta.id, seleccion, metodo, motivo, ...permitido });
      alCerrar();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Hoja
      titulo={`Devolución de la venta ${venta.folio}`}
      alCerrar={alCerrar}
      pie={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-baseline gap-2 text-secundario">
            Reembolso:{' '}
            <span className="cifras text-seccion font-extrabold text-tinta">
              {formatearDinero(reembolso.ok ? reembolso.monto : 0)}
            </span>
          </p>
          <Boton variante="primario" tamano="grande" onClick={devolver} disabled={!reembolso.ok}>
            Devolver
          </Boton>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <section aria-label="Qué se devuelve" className="flex flex-col">
          <div className="flex items-center justify-between gap-3 pb-1">
            <h3 className="text-etiqueta font-bold text-tenue">Qué se devuelve</h3>
            <div className="flex gap-2">
              <Boton tamano="chico" onClick={() => setSeleccion(devolverTodo(venta, previas))}>
                Todo
              </Boton>
              <Boton tamano="chico" onClick={() => setSeleccion([])}>
                Nada
              </Boton>
            </div>
          </div>
          <ul className="flex flex-col">
            {venta.lineas.map((l) => {
              const disponible = l.cantidad - (devueltas.get(l.id) ?? 0);
              const n = cantidad(l.id);
              return (
                <li
                  key={l.id}
                  className="flex min-h-16 items-center gap-3 border-b border-divisor py-2 last:border-b-0"
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="font-bold">{nombreLinea(l)}</span>
                    <span className="text-etiqueta text-secundario">
                      {disponible} de {l.cantidad} por devolver · {formatearDinero(l.precioUnitario)} c/u
                    </span>
                  </span>
                  <Boton
                    className="w-12 px-0"
                    aria-label={`Devolver uno menos de ${nombreLinea(l)}`}
                    disabled={n <= 0}
                    onClick={() => cambiarCantidad(l.id, n - 1)}
                  >
                    <Minus aria-hidden size={18} />
                  </Boton>
                  <span
                    className="cifras w-8 text-center text-producto font-extrabold"
                    aria-label={`${nombreLinea(l)}: ${n}`}
                  >
                    {n}
                  </span>
                  <Boton
                    className="w-12 px-0"
                    aria-label={`Devolver uno más de ${nombreLinea(l)}`}
                    disabled={n >= disponible}
                    onClick={() => cambiarCantidad(l.id, n + 1)}
                  >
                    <Plus aria-hidden size={18} />
                  </Boton>
                </li>
              );
            })}
          </ul>
        </section>
        <Switch
          etiquetaVisible
          ancho
          etiqueta="Reembolso en"
          valor={metodo}
          alCambiar={setMetodo}
          opciones={metodos.map((m) => ({ valor: m, texto: NOMBRE_METODO[m] }))}
        />
        {sinCaja && (
          <p className="rounded-boton bg-aviso-fondo px-4 py-3 font-semibold">
            Para devolver en efectivo abre la caja de este dispositivo.
          </p>
        )}
        <Campo etiqueta="Motivo" value={motivo} maxLength={120} onChange={(e) => setMotivo(e.target.value)} />
        {error && (
          <p className="font-semibold text-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </Hoja>
  );
}
