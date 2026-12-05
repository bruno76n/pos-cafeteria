import { useState } from 'react';
import { Confirmar } from '@/componentes/Confirmar';
import { Panel } from '@/componentes/Panel';
import { Pantalla } from '@/componentes/Pantalla';
import { TablaCifras } from '@/componentes/TablaCifras';
import { useDatosDelTurno, useDispositivoActual, useTurnoAbierto } from '@/datos/consultas';
import { anularMovimiento } from '@/datos/escrituras';
import { sumarMovimientos } from '@/dominio/caja';
import { formatearDinero } from '@/dominio/dinero';
import type { Movimiento } from '@/dominio/tipos';
import { useAutorizar } from '@/estado/autorizacion';
import { BotonesMovimiento } from './componentes/BotonesMovimiento';
import { NOMBRE_TIPO, ordenarMovimientos, TablaMovimientos } from './componentes/TablaMovimientos';
import { Vacio } from '@/componentes/Vacio';
import { DialogoMovimiento } from './DialogoMovimiento';
import { conSigno, textoTurno } from './filasResumen';

/** Movimientos del turno abierto: registrar, ver y anular (queda tachado, no se borra). */
export function Movimientos() {
  const dispositivo = useDispositivoActual();
  const turno = useTurnoAbierto(dispositivo?.id);
  const datos = useDatosDelTurno(turno?.id);
  const autorizar = useAutorizar();
  const [registrando, setRegistrando] = useState<Movimiento['tipo'] | null>(null);
  const [anulando, setAnulando] = useState<Movimiento | null>(null);

  if (turno === undefined) return null;
  if (!turno) {
    return (
      <Pantalla titulo="Movimientos" detalle="Caja cerrada">
        <Panel className="mx-auto w-full max-w-xl">
          <Vacio titulo="La caja está cerrada.">Ábrela para registrar movimientos.</Vacio>
        </Panel>
      </Pantalla>
    );
  }
  const movimientos = ordenarMovimientos(datos?.movimientos ?? []);
  const sumas = sumarMovimientos(movimientos);
  const categorias = Object.entries(sumas.gastos.porCategoria).sort((a, b) => b[1] - a[1]);

  async function anular(m: Movimiento) {
    setAnulando(null);
    const permitido = await autorizar('registrarGastos');
    if (permitido) await anularMovimiento(m.id, permitido.autorizadoPor ?? permitido.usuario);
  }

  return (
    <Pantalla
      titulo="Movimientos"
      detalle={textoTurno(turno)}
      acciones={<BotonesMovimiento alElegir={setRegistrando} />}
    >
      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Panel
          titulo="Movimientos del turno"
          detalle={movimientos.length === 1 ? '1 movimiento' : `${movimientos.length} movimientos`}
          sinRelleno
        >
          <TablaMovimientos
            movimientos={movimientos}
            alAnular={setAnulando}
            vacio={
              <Vacio titulo="Todavía no hay movimientos en este turno.">
                Registra una entrada, un retiro o un gasto con los botones de arriba.
              </Vacio>
            }
          />
        </Panel>
        <Panel titulo="Totales" detalle="Sin los anulados">
          <TablaCifras
            className="-my-2.5"
            filas={[
              { etiqueta: 'Entradas', valor: conSigno(sumas.entradas, '+') },
              { etiqueta: 'Retiros', valor: conSigno(sumas.retiros, '−') },
              { etiqueta: 'Gastos', valor: conSigno(sumas.gastos.total, '−'), fuerte: true },
              ...categorias.map(([categoria, monto]) => ({
                etiqueta: <span className="pl-3">{categoria}</span>,
                valor: formatearDinero(monto),
              })),
            ]}
          />
        </Panel>
      </div>
      {registrando && (
        <DialogoMovimiento turno={turno} tipo={registrando} alCerrar={() => setRegistrando(null)} />
      )}
      {anulando && (
        <Confirmar
          titulo="¿Anular el movimiento?"
          textoAccion="Anular"
          textoCancelar="Volver"
          alConfirmar={() => anular(anulando)}
          alCancelar={() => setAnulando(null)}
        >
          <p>
            {NOMBRE_TIPO[anulando.tipo]} de {formatearDinero(anulando.monto)}. Quedará visible y tachado, pero
            ya no contará en la caja.
          </p>
        </Confirmar>
      )}
    </Pantalla>
  );
}
