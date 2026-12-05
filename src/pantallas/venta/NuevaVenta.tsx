import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Boton, clasesBoton } from '@/componentes/Boton';
import { Hoja } from '@/componentes/Hoja';
import {
  useCategorias,
  useConfig,
  useDispositivoActual,
  useGruposModificadores,
  useIngredientes,
  useProductos,
  useTurnoAbierto,
} from '@/datos/consultas';
import { cargarMenuDeEjemplo, guardar } from '@/datos/escrituras';
import { cantidadDeProductos, crearLinea, type LineaCarrito } from '@/dominio/carrito';
import { formatearDinero } from '@/dominio/dinero';
import { sePersonaliza } from '@/dominio/personalizacion';
import type { LineaVenta, Producto } from '@/dominio/tipos';
import { useCarrito } from '@/estado/carrito';
import { useUsuarioActivo } from '@/estado/sesion';
import { FormularioAbrirCaja } from '@/pantallas/caja/FormularioAbrirCaja';
import { CapaCobro } from '@/pantallas/cobro/CapaCobro';
import { CobroListo } from '@/pantallas/cobro/CobroListo';
import { Catalogo } from './Catalogo';
import { DialogoDescuento } from './DialogoDescuento';
import { HojaPersonalizacion } from './HojaPersonalizacion';
import { DialogoAnular } from './DialogoAnular';
import { DialogoCancelarCuenta } from './DialogoCancelarCuenta';
import { BarraCuentas } from './BarraCuentas';
import { PanelVenta } from './PanelVenta';
import { opcionesComanda, vaACocina } from '@/impresion/comanda';
import { useImpresora } from '@/impresion/usarImpresora';
import { Confirmar } from '@/componentes/Confirmar';
import { useAutorizar } from '@/estado/autorizacion';
import { useAccionesVenta } from './usarAccionesVenta';

type Personalizacion = { producto: Producto; linea?: LineaCarrito };

export function NuevaVenta() {
  const dispositivo = useDispositivoActual();
  const turno = useTurnoAbierto(dispositivo?.id);
  const config = useConfig();
  const categorias = useCategorias();
  const productos = useProductos();
  const grupos = useGruposModificadores();
  const ingredientes = useIngredientes();
  const { usuario, puede } = useUsuarioActivo();
  const ultimaVenta = useCarrito((s) => s.ultimaVenta);
  const { agregar, reemplazar } = useCarrito.getState();
  const [abriendo, setAbriendo] = useState(false);
  const [personalizando, setPersonalizando] = useState<Personalizacion | null>(null);
  const [ventaAbierta, setVentaAbierta] = useState(false);
  const [descontando, setDescontando] = useState(false);
  const [anulando, setAnulando] = useState<LineaVenta | null>(null);
  const [cancelandoCuenta, setCancelandoCuenta] = useState(false);
  const [disponibilidad, setDisponibilidad] = useState<Producto | null>(null);
  const autorizar = useAutorizar();
  const impresora = useImpresora();
  const acciones = useAccionesVenta({ config, turno, dispositivo, usuario, impresora });
  const { carrito, cuenta, pedidos, enviadas, totales, cobrando, enviando, errorEnvio, comandaFallida } =
    acciones;

  if (
    turno === undefined ||
    !config ||
    !categorias ||
    !productos ||
    !grupos ||
    !ingredientes ||
    !dispositivo ||
    !usuario ||
    !totales
  ) {
    return null;
  }

  if (!turno) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
        <p className="text-seccion font-semibold">Abre la caja para empezar a vender.</p>
        <Boton variante="primario" tamano="grande" onClick={() => setAbriendo(true)}>
          Abrir caja
        </Boton>
        {abriendo && (
          <Hoja titulo="Abrir caja" centrada ancho="max-w-md" alCerrar={() => setAbriendo(false)}>
            <FormularioAbrirCaja alAbrir={() => setAbriendo(false)} />
          </Hoja>
        )}
      </div>
    );
  }

  if (productos.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
        <p className="text-seccion font-semibold">Aún no hay productos.</p>
        {puede('crearProductos') && (
          <div className="flex flex-wrap justify-center gap-2">
            <Link to="/menu/productos/nuevo" className={clasesBoton('primario', 'grande')}>
              Agregar producto
            </Link>
            <Boton tamano="grande" onClick={() => void cargarMenuDeEjemplo()}>
              Cargar menú de ejemplo
            </Boton>
          </div>
        )}
      </div>
    );
  }

  const etiquetaDescuento =
    carrito.descuento?.tipo === 'porcentaje' ? `Descuento ${carrito.descuento.valor}%` : 'Descuento';
  const productoDe = (linea: LineaCarrito) => productos.find((p) => p.id === linea.productoId);
  const sinNada = enviadas.length === 0 && carrito.lineas.length === 0;

  function tocarProducto(producto: Producto) {
    if (sePersonaliza(producto, grupos!)) return setPersonalizando({ producto });
    const categoria = categorias!.find((c) => c.id === producto.categoriaId);
    agregar(crearLinea({ producto, categoria, grupos: grupos! }));
  }

  const aviso: ReactNode = (errorEnvio || comandaFallida) && (
    <div role="alert" className="flex flex-col gap-1 text-etiqueta">
      {errorEnvio && <p className="text-error">{errorEnvio}</p>}
      {comandaFallida && (
        <>
          <p className="text-error">{impresora.error}</p>
          {impresora.fallo?.ayuda && <p className="text-secundario">{impresora.fallo.ayuda}</p>}
          <Boton
            disabled={impresora.imprimiendo}
            onClick={() => void impresora.imprimirTrabajos(comandaFallida)}
          >
            Reintentar comanda
          </Boton>
        </>
      )}
    </div>
  );

  const panel = (
    <PanelVenta
      cuenta={cuenta ?? null}
      pedidos={pedidos ?? []}
      enviadas={enviadas}
      zona={config.zonaHoraria}
      totales={totales}
      etiquetaDescuento={etiquetaDescuento}
      mostrarIVA={config.ventas.tasaIVA > 0}
      acciones={
        config.ventas.descuentosPermitidos && (
          <Boton className="flex-1" onClick={() => setDescontando(true)}>
            Descuento
          </Boton>
        )
      }
      puedeEditar={(l) => {
        const p = productoDe(l);
        return Boolean(p && sePersonaliza(p, grupos));
      }}
      alEditar={(linea) => {
        const producto = productoDe(linea);
        if (producto) setPersonalizando({ producto, linea });
      }}
      alEnviar={() => void acciones.enviarACocina()}
      enviando={enviando}
      alAnular={setAnulando}
      alImprimirPedido={(pedido) => cuenta && acciones.imprimirComanda(cuenta, pedido, { alEnviar: false })}
      imprimiendo={impresora.imprimiendo}
      imprimeSola={impresora.imprimirAlCobrar}
      aviso={aviso}
      alCancelarCuenta={() => setCancelandoCuenta(true)}
      alCobrar={() => void acciones.empezarCobro()}
    />
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <BarraCuentas />
      <div className="flex min-h-0 flex-1 portrait:flex-col">
        <Catalogo
          categorias={categorias}
          productos={productos}
          alTocarProducto={tocarProducto}
          alMantenerProducto={setDisponibilidad}
        />
        <div className="flex w-[380px] shrink-0 flex-col border-l border-borde max-[1100px]:w-[340px] portrait:hidden">
          {panel}
        </div>
      </div>
      <div className="flex gap-2 border-t border-borde bg-superficie p-2 landscape:hidden">
        <Boton tamano="grande" className="flex-1" onClick={() => setVentaAbierta(true)}>
          Ver venta ({cantidadDeProductos(carrito) + enviadas.reduce((n, l) => n + l.cantidad, 0)})
        </Boton>
        <Boton
          variante="primario"
          tamano="grande"
          disabled={carrito.lineas.length === 0 || enviando}
          onClick={() => void acciones.enviarACocina()}
        >
          Enviar
        </Boton>
        <Boton
          variante="dinero"
          tamano="grande"
          className="flex-1"
          disabled={sinNada || enviando}
          onClick={() => void acciones.empezarCobro()}
        >
          Cobrar <span className="cifras">{formatearDinero(totales.total)}</span>
        </Boton>
      </div>
      {ventaAbierta && (
        <Hoja titulo="Venta actual" alCerrar={() => setVentaAbierta(false)}>
          <div className="-m-4 flex h-[70vh] flex-col">{panel}</div>
        </Hoja>
      )}
      {disponibilidad && (
        <Confirmar
          titulo={`¿Marcar ${disponibilidad.nombre} como ${disponibilidad.disponible ? 'no disponible' : 'disponible'}?`}
          textoAccion={disponibilidad.disponible ? 'Marcar no disponible' : 'Marcar disponible'}
          textoCancelar="Volver"
          variante="primario"
          alCancelar={() => setDisponibilidad(null)}
          alConfirmar={async () => {
            const producto = disponibilidad;
            setDisponibilidad(null);
            if (!(await autorizar('crearProductos'))) return;
            const { actualizadoEn: _, ...sinFecha } = producto;
            await guardar('productos', { ...sinFecha, disponible: !producto.disponible });
          }}
        >
          <p>
            {disponibilidad.disponible
              ? 'Se verá apagado y no se podrá vender hasta volver a activarlo.'
              : 'Se podrá vender de nuevo.'}
          </p>
        </Confirmar>
      )}
      {cobrando !== null && (
        <CapaCobro
          total={cobrando}
          config={config}
          alConfirmar={async (pagos) => {
            await acciones.confirmarVenta(pagos);
            setVentaAbierta(false);
          }}
          alVolver={acciones.cerrarCobro}
        />
      )}
      {ultimaVenta && cobrando === null && (
        <CobroListo
          ultima={ultimaVenta}
          impresora={impresora}
          alEntrar={acciones.imprimirAlEntrar}
          alTerminar={acciones.terminarCobroListo}
        />
      )}
      {cancelandoCuenta && cuenta && (
        <DialogoCancelarCuenta
          cuenta={cuenta}
          tienePedidos={(pedidos?.length ?? 0) > 0}
          ofreceAviso={opcionesComanda(config.ticket).imprimir && enviadas.some(vaACocina)}
          alCancelar={(motivo, avisar) => {
            setCancelandoCuenta(false);
            void acciones.cancelarLaCuenta(motivo, avisar);
          }}
          alCerrar={() => setCancelandoCuenta(false)}
        />
      )}
      {anulando && (
        <DialogoAnular
          linea={anulando}
          alAnular={(cantidad) => {
            setAnulando(null);
            void acciones.anular(anulando, cantidad);
          }}
          alCerrar={() => setAnulando(null)}
        />
      )}
      {descontando && (
        <DialogoDescuento
          subtotal={totales.subtotal}
          config={config.ventas}
          alCerrar={() => setDescontando(false)}
        />
      )}
      {personalizando && (
        <HojaPersonalizacion
          producto={personalizando.producto}
          categoria={categorias.find((c) => c.id === personalizando.producto.categoriaId)}
          grupos={grupos}
          ingredientes={ingredientes}
          linea={personalizando.linea}
          alTerminar={(linea) => {
            if (personalizando.linea) reemplazar(personalizando.linea.id, linea);
            else agregar(linea);
            setPersonalizando(null);
          }}
          alCerrar={() => setPersonalizando(null)}
        />
      )}
    </div>
  );
}
