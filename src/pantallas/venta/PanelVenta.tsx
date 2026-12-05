import { Ban, Eraser, Minus, Percent, Plus } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Boton } from '@/componentes/Boton';
import { clasesEntrada } from '@/componentes/Campo';
import { Confirmar } from '@/componentes/Confirmar';
import { CuentaPanel } from '@/componentes/CuentaPanel';
import { Hoja } from '@/componentes/Hoja';
import { cantidadDeProductos, type LineaCarrito, type Totales } from '@/dominio/carrito';
import { formatearHora } from '@/dominio/fechas';
import { nombreLinea } from '@/dominio/personalizacion';
import type { Cuenta, LineaVenta, Pedido } from '@/dominio/tipos';
import { useCarrito } from '@/estado/carrito';
import { MenuAcciones } from '@/componentes/MenuAcciones';
import { useAhora } from '@/componentes/useAhora';
import { minutosDesde, tonoTiempo } from '@/dominio/tiempo';
import { aLineaCuenta, comandasEnviadas } from './PedidosEnviados';

function DialogoNota({ linea, alCerrar }: { linea: LineaCarrito; alCerrar: () => void }) {
  const [nota, setNota] = useState(linea.nota ?? '');
  const guardar = () => {
    useCarrito.getState().ponerNota(linea.id, nota);
    alCerrar();
  };
  return (
    <Hoja
      titulo={`Nota para ${nombreLinea(linea)}`}
      centrada
      ancho="max-w-md"
      alCerrar={alCerrar}
      pie={
        <div className="flex justify-end gap-2">
          <Boton tamano="grande" onClick={alCerrar}>
            Volver
          </Boton>
          <Boton variante="primario" tamano="grande" onClick={guardar}>
            Guardar nota
          </Boton>
        </div>
      }
    >
      <input
        aria-label="Nota"
        className={clasesEntrada}
        value={nota}
        maxLength={120}
        placeholder="Sin espuma, extra caliente…"
        onChange={(e) => setNota(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && guardar()}
      />
    </Hoja>
  );
}

/** "Abierta 8:40 por Ana · 12 min" (los minutos en aviso desde 10 y en error desde 15). */
function Abierta({ cuenta, zona }: { cuenta: Cuenta; zona: string }) {
  const minutos = minutosDesde(cuenta.fecha, useAhora());
  const tono = { alto: 'text-error', aviso: 'text-aviso', normal: '' }[tonoTiempo(minutos)];
  return (
    <>
      Abierta {formatearHora(cuenta.fecha, zona)} por {cuenta.abiertaPor.nombre} ·{' '}
      <b className={`font-bold ${tono}`}>{minutos} min</b>
    </>
  );
}

/**
 * La cuenta activa (o la venta sin cuenta) en el CuentaPanel de la derecha: lo enviado por comanda
 * (Reimprimir, Anular), lo que falta por enviar (se toca una línea para cambiar cantidad, nota,
 * opciones o quitarla), totales, Descuento, Vaciar, "Enviar a cocina · N" y Cobrar. Con
 * `soloLectura` es la cuenta que acompaña al cobro: sin acciones.
 */
export function PanelVenta({
  cuenta,
  pedidos,
  enviadas,
  zona,
  totales,
  etiquetaDescuento,
  mostrarIVA,
  alDescontar,
  puedeEditar,
  alEditar,
  alEnviar,
  enviando = false,
  alAnular,
  alImprimirPedido,
  imprimiendo = false,
  imprimeSola,
  aviso,
  alCancelarCuenta,
  alCobrar,
  soloLectura = false,
  etiqueta = 'Venta actual',
  className = '',
}: {
  /** Cuenta activa (null = venta de mostrador sin cuenta). */
  cuenta: Cuenta | null;
  pedidos: Pedido[];
  /** Líneas vigentes de lo ya enviado a cocina. */
  enviadas: LineaVenta[];
  zona: string;
  totales: Totales;
  etiquetaDescuento: string;
  mostrarIVA: boolean;
  /** Sin esto no hay botón Descuento (no se permiten en la configuración). */
  alDescontar?: () => void;
  puedeEditar?: (linea: LineaCarrito) => boolean;
  alEditar?: (linea: LineaCarrito) => void;
  alEnviar?: () => void;
  enviando?: boolean;
  alAnular?: (linea: LineaVenta) => void;
  alImprimirPedido?: (pedido: Pedido) => void;
  imprimiendo?: boolean;
  /** La tablet imprime sola las comandas al enviarlas: el botón de cada comanda dice "Reimprimir". */
  imprimeSola: boolean;
  /** Aviso de la impresora o del envío (p. ej. "No se pudo imprimir la comanda"). */
  aviso?: ReactNode;
  alCancelarCuenta?: () => void;
  alCobrar?: () => void;
  soloLectura?: boolean;
  etiqueta?: string;
  className?: string;
}) {
  const carrito = useCarrito((s) => s.carrito);
  const { ponerCliente, vaciar, cambiarCantidad, eliminar } = useCarrito.getState();
  const [elegidaId, setElegidaId] = useState<string | null>(null);
  const [confirmandoVaciar, setConfirmandoVaciar] = useState(false);
  const [notaDe, setNotaDe] = useState<LineaCarrito | null>(null);
  const vacio = carrito.lineas.length === 0;
  const sinNada = vacio && enviadas.length === 0;
  const productos = cantidadDeProductos(carrito);
  const elegida = soloLectura ? undefined : carrito.lineas.find((l) => l.id === elegidaId);

  const filasTotales = [
    { etiqueta: 'Subtotal', valor: totales.subtotal },
    ...(totales.descuento > 0 ? [{ etiqueta: etiquetaDescuento, valor: -totales.descuento }] : []),
    ...(mostrarIVA
      ? [
          {
            etiqueta: totales.iva.incluido ? 'IVA incluido' : `IVA ${Math.round(totales.iva.tasa * 100)} %`,
            valor: totales.iva.monto,
          },
        ]
      : []),
  ];

  let edicion: ReactNode = null;
  if (!soloLectura && !vacio) {
    if (elegida) {
      const nombre = nombreLinea(elegida);
      edicion = (
        <div role="group" aria-label={`Cambiar ${nombre}`} className="mb-1 flex gap-1.5">
          <Boton
            tamano="chico"
            className="w-11 shrink-0 px-0"
            aria-label={`Quitar uno de ${nombre}`}
            onClick={() => cambiarCantidad(elegida.id, -1)}
          >
            <Minus aria-hidden size={18} strokeWidth={2.4} />
          </Boton>
          <Boton
            tamano="chico"
            className="w-11 shrink-0 px-0"
            aria-label={`Agregar uno de ${nombre}`}
            onClick={() => cambiarCantidad(elegida.id, 1)}
          >
            <Plus aria-hidden size={18} strokeWidth={2.4} />
          </Boton>
          {alEditar && puedeEditar?.(elegida) && (
            <Boton
              tamano="chico"
              className="flex-1 px-2"
              aria-label={`Editar ${nombre}`}
              onClick={() => {
                setElegidaId(null);
                alEditar(elegida);
              }}
            >
              Editar
            </Boton>
          )}
          <Boton
            tamano="chico"
            className="flex-1 px-2"
            aria-label={`Nota de ${nombre}`}
            onClick={() => setNotaDe(elegida)}
          >
            Nota
          </Boton>
          <Boton
            tamano="chico"
            variante="peligro"
            className="flex-1 px-2"
            aria-label={`Quitar ${nombre}`}
            onClick={() => {
              setElegidaId(null);
              eliminar(elegida.id);
            }}
          >
            Quitar
          </Boton>
        </div>
      );
    }
  }

  return (
    <>
      <CuentaPanel
        etiqueta={etiqueta}
        className={className}
        titulo={cuenta ? `Cuenta ${cuenta.numero}` : 'Venta actual'}
        nombre={cuenta?.nombre ?? (soloLectura ? carrito.cliente : null)}
        detalle={cuenta ? <Abierta cuenta={cuenta} zona={zona} /> : undefined}
        acciones={
          soloLectura ? undefined : cuenta ? (
            <MenuAcciones
              etiqueta="Acciones de la cuenta"
              acciones={[
                {
                  texto: 'Vaciar lo que falta por enviar',
                  icono: <Eraser aria-hidden size={18} />,
                  deshabilitada: vacio,
                  alTocar: () => setConfirmandoVaciar(true),
                },
                ...(alCancelarCuenta
                  ? [
                      {
                        texto: 'Cancelar cuenta',
                        icono: <Ban aria-hidden size={18} />,
                        peligro: true,
                        alTocar: alCancelarCuenta,
                      },
                    ]
                  : []),
              ]}
            />
          ) : (
            !vacio && (
              <Boton
                tamano="chico"
                variante="fantasma"
                className="-mr-2"
                onClick={() => setConfirmandoVaciar(true)}
              >
                Vaciar
              </Boton>
            )
          )
        }
        extraEncabezado={
          !soloLectura &&
          !cuenta?.nombre && (
            <input
              aria-label="Nombre del cliente"
              placeholder="Nombre del cliente"
              className={clasesEntrada}
              value={carrito.cliente ?? ''}
              maxLength={40}
              onChange={(e) => ponerCliente(e.target.value)}
            />
          )
        }
        comandas={comandasEnviadas({
          pedidos,
          lineas: enviadas,
          zona,
          reimprimir: imprimeSola,
          ...(soloLectura ? {} : { alAnular, alImprimir: alImprimirPedido, imprimiendo }),
        })}
        porEnviar={carrito.lineas.map((l) => aLineaCuenta(l))}
        alTocarLinea={soloLectura ? undefined : (id) => setElegidaId((actual) => (actual === id ? null : id))}
        lineaElegida={elegida?.id ?? null}
        edicion={edicion}
        aviso={aviso}
        totales={sinNada ? [] : filasTotales}
        total={totales.total}
        accionesPie={
          !soloLectura &&
          !sinNada &&
          alDescontar && (
            <Boton tamano="grande" aria-label="Descuento" className="px-4" onClick={alDescontar}>
              <Percent aria-hidden size={18} strokeWidth={2.4} />
              <span className="max-[1100px]:hidden portrait:inline">Descuento</span>
            </Boton>
          )
        }
        enviar={
          !soloLectura && !sinNada && alEnviar
            ? { cantidad: productos, alTocar: alEnviar, ocupado: enviando }
            : undefined
        }
        cobrar={
          !soloLectura && alCobrar ? { alTocar: alCobrar, deshabilitado: sinNada || enviando } : undefined
        }
        vacio={
          <>
            <p className="font-bold text-tinta">{cuenta ? 'Cuenta vacía' : 'Venta nueva'}</p>
            <p>Toca un producto para empezar.</p>
          </>
        }
      />
      {confirmandoVaciar && (
        <Confirmar
          titulo={enviadas.length > 0 ? '¿Vaciar lo que falta por enviar?' : '¿Vaciar la venta?'}
          textoAccion="Vaciar"
          textoCancelar="Conservar"
          alConfirmar={() => {
            vaciar();
            setElegidaId(null);
            setConfirmandoVaciar(false);
          }}
          alCancelar={() => setConfirmandoVaciar(false)}
        >
          <p>Se {productos === 1 ? 'quitará 1 producto' : `quitarán ${productos} productos`}.</p>
        </Confirmar>
      )}
      {notaDe && <DialogoNota linea={notaDe} alCerrar={() => setNotaDe(null)} />}
    </>
  );
}
