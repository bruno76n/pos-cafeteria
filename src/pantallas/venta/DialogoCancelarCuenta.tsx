import { useState } from 'react';
import { Boton } from '@/componentes/Boton';
import { Campo } from '@/componentes/Campo';
import { Hoja } from '@/componentes/Hoja';
import { etiquetaCuenta } from '@/dominio/cuentas';
import type { Cuenta } from '@/dominio/tipos';

/** Cancelar una cuenta abierta. Con pedidos pide motivo; si ya se mandó a cocina, ofrece avisar. */
export function DialogoCancelarCuenta({
  cuenta,
  tienePedidos,
  ofreceAviso,
  alCancelar,
  alCerrar,
}: {
  cuenta: Pick<Cuenta, 'numero' | 'nombre'>;
  tienePedidos: boolean;
  /** Hay productos de cocina y la comanda está activada. */
  ofreceAviso: boolean;
  alCancelar: (motivo: string, avisarACocina: boolean) => void;
  alCerrar: () => void;
}) {
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState<string | null>(null);

  function cancelar(avisar: boolean) {
    if (tienePedidos && !motivo.trim()) return setError('Escribe el motivo.');
    alCancelar(motivo, avisar);
  }

  return (
    <Hoja
      titulo={`Cancelar ${etiquetaCuenta(cuenta)}`}
      centrada
      ancho="max-w-md"
      alCerrar={alCerrar}
      pie={
        <div className="flex flex-wrap justify-end gap-2">
          <Boton tamano="grande" onClick={alCerrar}>
            Volver
          </Boton>
          <Boton tamano="grande" variante="peligro" onClick={() => cancelar(false)}>
            Cancelar cuenta
          </Boton>
          {ofreceAviso && (
            <Boton tamano="grande" variante="primario" onClick={() => cancelar(true)}>
              Cancelar y avisar a cocina
            </Boton>
          )}
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {ofreceAviso && (
          <p className="rounded-boton bg-aviso-fondo px-3.5 py-3 font-semibold text-aviso">
            Esta cuenta ya se mandó a cocina. Avisa en barra que no la preparen.
          </p>
        )}
        {tienePedidos ? (
          <>
            <p className="text-secundario">No se cobra y no genera venta. Queda registrada con su motivo.</p>
            <Campo
              etiqueta="Motivo"
              value={motivo}
              maxLength={120}
              error={error}
              placeholder="Se fue el cliente, pedido duplicado…"
              onChange={(e) => {
                setMotivo(e.target.value);
                setError(null);
              }}
            />
          </>
        ) : (
          <p>La cuenta no tiene pedidos; se descarta.</p>
        )}
      </div>
    </Hoja>
  );
}
