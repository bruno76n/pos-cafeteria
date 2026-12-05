import { Boton } from '@/componentes/Boton';
import { Hoja } from '@/componentes/Hoja';
import { etiquetaComanda } from '@/dominio/cuentas';
import { formatearDinero } from '@/dominio/dinero';
import { detalleLinea, nombreLinea } from '@/dominio/personalizacion';
import type { LineaVenta } from '@/dominio/tipos';

/** Anular una línea ya enviada: una pieza o todas. Cocina recibe un aviso. */
export function DialogoAnular({
  linea,
  alAnular,
  alCerrar,
}: {
  linea: LineaVenta;
  alAnular: (cantidad: number) => void;
  alCerrar: () => void;
}) {
  const nombre = nombreLinea(linea);
  const detalle = detalleLinea(linea);
  return (
    <Hoja
      titulo={`Anular ${nombre}`}
      centrada
      ancho="max-w-md"
      alCerrar={alCerrar}
      pie={
        <div className="flex flex-wrap justify-end gap-2">
          <Boton tamano="grande" onClick={alCerrar}>
            Volver
          </Boton>
          <Boton tamano="grande" variante="peligro" onClick={() => alAnular(1)}>
            Anular 1
          </Boton>
          {linea.cantidad > 1 && (
            <Boton tamano="grande" variante="peligro" onClick={() => alAnular(linea.cantidad)}>
              Anular todas ({linea.cantidad})
            </Boton>
          )}
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-[24px_1fr_auto] gap-x-2 gap-y-0.5 rounded-boton border border-borde px-3 py-3">
          <span className="cifras font-bold">{linea.cantidad}</span>
          <span className="font-bold">{nombre}</span>
          <span className="cifras text-right font-bold">{formatearDinero(linea.importe)}</span>
          {detalle && <span className="col-start-2 col-end-4 text-etiqueta text-tenue">{detalle}</span>}
          {linea.comanda !== undefined && (
            <span className="col-start-2 col-end-4 text-etiqueta text-tenue">
              De la {etiquetaComanda(linea.comanda).toLowerCase()}
            </span>
          )}
        </div>
        <p>
          {linea.cantidad > 1 ? `Hay ${linea.cantidad} en la cuenta.` : `Anular 1x ${nombre}.`} Cocina
          recibirá un aviso.
        </p>
      </div>
    </Hoja>
  );
}
