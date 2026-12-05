import { useState } from 'react';
import { clasesEntrada } from '@/componentes/Campo';
import { Tabla } from '@/componentes/Tabla';
import { TecladoNumerico, aplicarTecla } from '@/componentes/TecladoNumerico';
import { DENOMINACIONES } from '@/dominio/caja';
import { formatearDinero } from '@/dominio/dinero';

type Denominacion = (typeof DENOMINACIONES)[number];

/**
 * Conteo de efectivo por denominaciones: Tabla con piezas por fila (a mano o con el teclado de al
 * lado) y subtotal. Tocar el nombre elige la fila sin abrir el teclado del sistema. Va dentro de un
 * Panel sin relleno y de un `@container`: el teclado se pone a la derecha si caben los dos.
 */
export function ConteoPorDenominaciones({
  conteo,
  alCambiar,
}: {
  conteo: Record<string, number>;
  alCambiar: (conteo: Record<string, number>) => void;
}) {
  const [fila, setFila] = useState(DENOMINACIONES[0]!.clave);
  const elegida = DENOMINACIONES.find((d) => d.clave === fila)!;
  const piezasElegida = conteo[fila] ?? 0;

  return (
    <div className="grid items-start gap-x-5 gap-y-4 @min-[620px]:grid-cols-[minmax(0,1fr)_216px]">
      <Tabla<Denominacion>
        etiqueta="Conteo por denominaciones"
        filas={DENOMINACIONES}
        clave={(d) => d.clave}
        elegida={fila}
        columnas={[
          {
            titulo: 'Denominación',
            celda: (d) => (
              <button
                type="button"
                className="-my-2 flex min-h-[52px] w-full items-center text-left font-semibold"
                onClick={() => setFila(d.clave)}
              >
                {d.nombre}
              </button>
            ),
          },
          {
            titulo: 'Piezas',
            alinear: 'derecha',
            ancho: 'w-28',
            celda: (d) => (
              <input
                aria-label={`Piezas de ${d.nombre}`}
                inputMode="numeric"
                autoComplete="off"
                className={`${clasesEntrada} cifras -my-1 min-h-11! w-20 text-right font-bold ${fila === d.clave ? 'border-tinta' : ''}`}
                value={conteo[d.clave] || ''}
                placeholder="0"
                onFocus={() => setFila(d.clave)}
                onChange={(e) =>
                  alCambiar({
                    ...conteo,
                    [d.clave]: Number(e.target.value.replace(/\D/g, '').slice(0, 5)) || 0,
                  })
                }
              />
            ),
          },
          {
            titulo: 'Subtotal',
            alinear: 'derecha',
            ancho: 'w-32',
            celda: (d) => {
              const subtotal = d.valor * (conteo[d.clave] ?? 0);
              return (
                <span className={subtotal > 0 ? 'font-bold' : 'text-secundario'}>
                  {formatearDinero(subtotal)}
                </span>
              );
            },
          },
        ]}
      />
      <div className="flex flex-col gap-3 px-5 @min-[620px]:sticky @min-[620px]:top-4 @min-[620px]:pt-4 @min-[620px]:pl-0">
        <div className="rounded-boton bg-fondo px-4 py-3">
          <p className="text-etiqueta font-bold text-secundario">{elegida.nombre}</p>
          <p className="cifras text-seccion leading-tight font-extrabold">
            {piezasElegida} {piezasElegida === 1 ? 'pieza' : 'piezas'}
          </p>
          <p className="cifras text-etiqueta text-secundario">
            {formatearDinero(elegida.valor * piezasElegida)}
          </p>
        </div>
        <TecladoNumerico
          alTecla={(t) => {
            const texto = aplicarTecla(String(conteo[fila] || ''), t === '00' ? '0' : t);
            alCambiar({ ...conteo, [fila]: Number(texto) || 0 });
          }}
        />
      </div>
    </div>
  );
}
