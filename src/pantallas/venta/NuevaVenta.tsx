import { LockKeyhole, UtensilsCrossed } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Boton, clasesBoton } from '@/componentes/Boton';
import { Confirmar } from '@/componentes/Confirmar';
import { Hoja } from '@/componentes/Hoja';
import { Panel } from '@/componentes/Panel';
import { EncabezadoPantalla } from '@/componentes/Shell';
import {
  useCategorias,
  useConfig,
  useDispositivoActual,
  useFavoritos,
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
import { useAutorizar } from '@/estado/autorizacion';
import { useCarrito } from '@/estado/carrito';
import { useUsuarioActivo } from '@/estado/sesion';
import { opcionesComanda, vaACocina } from '@/impresion/comanda';
import { useImpresora } from '@/impresion/usarImpresora';
import { FormularioAbrirCaja } from '@/pantallas/caja/FormularioAbrirCaja';
import { CapaCobro } from '@/pantallas/cobro/CapaCobro';
import { CobroListo } from '@/pantallas/cobro/CobroListo';
import { BarraCuentas } from './BarraCuentas';
import { Catalogo } from './Catalogo';
import { decidirCobroPedido } from './cobroPedido';
import { DialogoAnular } from './DialogoAnular';
import { DialogoCancelarCuenta } from './DialogoCancelarCuenta';
import { DialogoDescuento } from './DialogoDescuento';
import { HojaPersonalizacion } from './HojaPersonalizacion';
import { PanelVenta } from './PanelVenta';
import { useAccionesVenta } from './usarAccionesVenta';

type Personalizacion = { producto: Producto; linea?: LineaCarrito };

/** Estado sin catálogo (caja cerrada, menú vacío): un Panel centrado con lo que hay que hacer. */
function Aviso({
  icono,
  titulo,
  texto,
  children,
}: {
  icono: ReactNode;
  titulo: string;
  texto: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-1 items-center justify-center overflow-y-auto p-4">
      <EncabezadoPantalla titulo="Orden" />
      <Panel className="w-full max-w-md">
        <div className="flex flex-col items-center gap-2 py-4 text-center">
          <span
            aria-hidden
            className="mb-2 grid size-14 place-items-center rounded-bloque bg-pista text-tinta"
          >
            {icono}
          </span>
          <h2 className="text-seccion font-extrabold">{titulo}</h2>
          <p className="text-secundario">{texto}</p>
          {children && <div className="mt-4 flex w-full flex-col gap-2">{children}</div>}
        </div>
      </Panel>
    </div>
  );
}

export function NuevaVenta() {
  const dispositivo = useDispositivoActual();
  const turno = useTurnoAbierto(dispositivo?.id);
  const config = useConfig();
  const categorias = useCategorias();
  const productos = useProductos();
  const favoritos = useFavoritos();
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

  // "Cobrar" en Cuentas activa la cuenta y llega aquí con state.cobrar: el cobro se abre una sola vez
  // cuando la cuenta cargó, y el state se limpia para que recargar o volver no lo repita.
  const ubicacion = useLocation();
  const navegar = useNavigate();
  const cuentaActivaId = useCarrito((s) => s.cuentaActivaId);
  const atendido = useRef<string | null>(null);
  const decisionCobro = decidirCobroPedido({
    pedido: (ubicacion.state as { cobrar?: unknown } | null)?.cobrar === true,
    cargando:
      turno === undefined ||
      !totales ||
      (cuentaActivaId !== null && (cuenta === undefined || pedidos === undefined)),
    cajaAbierta: Boolean(turno),
    cuentaAbierta: cuenta?.estado === 'abierta',
    sinNada: enviadas.length === 0 && carrito.lineas.length === 0,
  });
  useEffect(() => {
    if (decisionCobro !== 'abrir' && decisionCobro !== 'descartar') return;
    if (atendido.current === ubicacion.key) return;
    atendido.current = ubicacion.key;
    // Misma ruta sin el state ('.' desde una ruta index agregaría "?index").
    void navegar({ pathname: ubicacion.pathname, search: ubicacion.search }, { replace: true, state: null });
    if (decisionCobro === 'abrir') void acciones.empezarCobro();
  }, [decisionCobro, ubicacion.key, ubicacion.pathname, ubicacion.search, navegar, acciones]);

  /** Piezas de cada producto en la cuenta activa (enviadas y por enviar), para el contador del bloque. */
  const enCuenta = useMemo(() => {
    const piezas = new Map<string, number>();
    for (const l of [...enviadas, ...carrito.lineas]) {
      piezas.set(l.productoId, (piezas.get(l.productoId) ?? 0) + l.cantidad);
    }
    return piezas;
  }, [enviadas, carrito.lineas]);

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
      <Aviso
        icono={<LockKeyhole size={26} strokeWidth={2} />}
        titulo="La caja está cerrada"
        texto="Abre la caja para empezar a vender."
      >
        <Boton variante="primario" tamano="grande" onClick={() => setAbriendo(true)}>
          Abrir caja
        </Boton>
        {abriendo && (
          <Hoja titulo="Abrir caja" centrada ancho="max-w-md" alCerrar={() => setAbriendo(false)}>
            <FormularioAbrirCaja alAbrir={() => setAbriendo(false)} />
          </Hoja>
        )}
      </Aviso>
    );
  }

  if (productos.length === 0) {
    const puedeCrear = puede('crearProductos');
    return (
      <Aviso
        icono={<UtensilsCrossed size={26} strokeWidth={2} />}
        titulo="Aún no hay productos."
        texto={
          puedeCrear
            ? 'Agrega tus productos o empieza con el menú de ejemplo y cámbialo después.'
            : 'Quien tenga permiso de editar el menú puede agregarlos en Menú.'
        }
      >
        {puedeCrear && (
          <>
            <Link to="/menu/productos/nuevo" className={clasesBoton('primario', 'grande')}>
              Agregar producto
            </Link>
            <Boton tamano="grande" onClick={() => void cargarMenuDeEjemplo()}>
              Cargar menú de ejemplo
            </Boton>
          </>
        )}
      </Aviso>
    );
  }

  const etiquetaDescuento =
    carrito.descuento?.tipo === 'porcentaje' ? `Descuento ${carrito.descuento.valor}%` : 'Descuento';
  const productoDe = (linea: LineaCarrito) => productos.find((p) => p.id === linea.productoId);
  const sinNada = enviadas.length === 0 && carrito.lineas.length === 0;
  const cobrar = () => {
    setPersonalizando(null);
    void acciones.empezarCobro();
  };

  function tocarProducto(producto: Producto) {
    if (sePersonaliza(producto, grupos!)) return setPersonalizando({ producto });
    const categoria = categorias!.find((c) => c.id === producto.categoriaId);
    agregar(crearLinea({ producto, categoria, grupos: grupos! }));
  }

  const aviso: ReactNode = (errorEnvio || comandaFallida) && (
    <div role="alert" className="flex flex-col gap-1.5 rounded-boton bg-error/10 p-3 text-etiqueta">
      {errorEnvio && <p className="font-bold text-error">{errorEnvio}</p>}
      {comandaFallida && (
        <>
          <p className="font-bold text-error">{impresora.error}</p>
          {impresora.fallo?.ayuda && <p className="text-secundario">{impresora.fallo.ayuda}</p>}
          <Boton
            tamano="chico"
            className="self-start"
            disabled={impresora.imprimiendo}
            onClick={() => void impresora.imprimirTrabajos(comandaFallida)}
          >
            Reintentar comanda
          </Boton>
        </>
      )}
    </div>
  );

  const datosPanel = {
    cuenta: cuenta ?? null,
    pedidos: pedidos ?? [],
    enviadas,
    zona: config.zonaHoraria,
    totales,
    etiquetaDescuento,
    mostrarIVA: config.ventas.tasaIVA > 0,
    imprimeSola: impresora.imprimirAlCobrar,
  };

  const panel = (className: string) => (
    <PanelVenta
      {...datosPanel}
      className={className}
      alDescontar={config.ventas.descuentosPermitidos ? () => setDescontando(true) : undefined}
      puedeEditar={(l) => {
        const p = productoDe(l);
        return Boolean(p && sePersonaliza(p, grupos));
      }}
      alEditar={(linea) => {
        const producto = productoDe(linea);
        if (producto) setPersonalizando({ producto, linea });
        setVentaAbierta(false);
      }}
      alEnviar={() => void acciones.enviarACocina()}
      enviando={enviando}
      alAnular={setAnulando}
      alImprimirPedido={(pedido) => cuenta && acciones.imprimirComanda(cuenta, pedido, { alEnviar: false })}
      imprimiendo={impresora.imprimiendo}
      aviso={aviso}
      alCancelarCuenta={() => setCancelandoCuenta(true)}
      alCobrar={cobrar}
    />
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <EncabezadoPantalla>
        <h1 className="sr-only">Orden</h1>
        <BarraCuentas alCambiar={acciones.cerrarCobro} />
      </EncabezadoPantalla>
      <div className="flex min-h-0 flex-1">
        <div className={`min-h-0 min-w-0 flex-1 ${personalizando ? 'hidden' : 'flex'}`}>
          <Catalogo
            categorias={categorias}
            productos={productos}
            favoritos={favoritos ?? []}
            enCuenta={enCuenta}
            alTocarProducto={tocarProducto}
            alMantenerProducto={setDisponibilidad}
          />
        </div>
        {personalizando && (
          <div className="flex min-h-0 min-w-0 flex-1 p-3">
            <HojaPersonalizacion
              key={personalizando.linea?.id ?? personalizando.producto.id}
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
          </div>
        )}
        {panel('my-3 mr-3 w-[380px] shrink-0 max-[1100px]:w-[340px] portrait:hidden')}
      </div>
      <div className="flex gap-2 border-t border-borde bg-superficie p-2 landscape:hidden">
        <Boton tamano="grande" className="flex-1 px-3" onClick={() => setVentaAbierta(true)}>
          Ver venta ({cantidadDeProductos(carrito) + enviadas.reduce((n, l) => n + l.cantidad, 0)})
        </Boton>
        <Boton
          variante="primario"
          tamano="grande"
          className="px-4"
          disabled={carrito.lineas.length === 0 || enviando}
          onClick={() => void acciones.enviarACocina()}
        >
          Enviar
        </Boton>
        <Boton
          variante="dinero"
          tamano="grande"
          className="flex-1 px-3"
          disabled={sinNada || enviando}
          onClick={cobrar}
        >
          Cobrar <span className="cifras">{formatearDinero(totales.total)}</span>
        </Boton>
      </div>
      {ventaAbierta && (
        <Hoja titulo="Venta actual" alCerrar={() => setVentaAbierta(false)}>
          <div className="-m-4 flex h-[70vh] flex-col">
            {panel('min-h-0 flex-1 rounded-none! shadow-none!')}
          </div>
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
          panelCuenta={
            <PanelVenta {...datosPanel} soloLectura etiqueta="Cuenta por cobrar" className="min-h-0 flex-1" />
          }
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
    </div>
  );
}
