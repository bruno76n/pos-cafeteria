import { Coffee, CreditCard, House, Landmark, LayoutGrid, Plus, ReceiptText, Wallet } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { construirComanda, datosDePedido } from '@/impresion/comanda';
import { construirTicketVenta } from '@/impresion/ticket';
import { COLOR_FAVORITOS, PALETA_GRUPOS, colorDeGrupo } from '@/estilos/paleta';
import { configPrueba, cuentaPrueba, pedidoPrueba, ventaPrueba } from '@/pruebas/datosPrueba';
import { Aviso } from '../Aviso';
import { Barras } from '../Barras';
import { BloqueColor } from '../BloqueColor';
import { CampoBusqueda } from '../CampoBusqueda';
import { Boton } from '../Boton';
import { Campo } from '../Campo';
import { CuentaPanel, type TipoOrden } from '../CuentaPanel';
import { Fila } from '../Fila';
import { Insignia } from '../Insignia';
import { Interruptor } from '../Interruptor';
import { Marca } from '../Marca';
import { MenuAcciones } from '../MenuAcciones';
import { Panel } from '../Panel';
import { CamposRango, rangoInicial, SwitchRango, type EleccionRango } from '../RangoFechas';
import { PestanaCuenta, PestanaNuevaCuenta } from '../PestanaCuenta';
import { EncabezadoPantalla, Shell } from '../Shell';
import { Switch } from '../Switch';
import { Tabla } from '../Tabla';
import { Vacio } from '../Vacio';
import { aplicarTecla, TecladoNumerico } from '../TecladoNumerico';
import { VistaTicket } from '../VistaTicket';

// Página interna (solo en desarrollo, /componentes): todos los componentes compartidos de la
// dirección B con datos de ejemplo, para que cada pantalla se arme con las mismas piezas.

const crepas = colorDeGrupo('#ffe1ad');
const frias = colorDeGrupo('#d3f0bf');
const cafes = colorDeGrupo('#f1d6c2');
const postres = colorDeGrupo('#ffd0dc');

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-etiqueta font-bold tracking-wide text-tenue uppercase">{titulo}</h2>
      {children}
    </section>
  );
}

const ventas = [
  { id: '1', folio: 'A-000123', hora: '8:31', pago: 'Efectivo', estado: 'Pagada', total: '$130.00' },
  { id: '2', folio: 'A-000122', hora: '8:24', pago: 'Tarjeta', estado: 'Cancelada', total: '$150.00' },
  {
    id: '3',
    folio: 'A-000121',
    hora: '8:15',
    pago: 'Transferencia',
    estado: 'Devuelta parcial',
    total: '$105.00',
  },
];

export function Muestrario() {
  const [categoria, setCategoria] = useState('crepas');
  const [metodo, setMetodo] = useState<'efectivo' | 'tarjeta' | 'transferencia'>('efectivo');
  const [tipo, setTipo] = useState<TipoOrden>('aqui');
  const [activo, setActivo] = useState(true);
  const [monto, setMonto] = useState('');
  const [elegida, setElegida] = useState<string | null>('1');
  const [linea, setLinea] = useState<string | null>(null);
  const [cuenta, setCuenta] = useState(7);
  const [rango, setRango] = useState<EleccionRango>(rangoInicial);
  const [busqueda, setBusqueda] = useState('');
  const ticket = construirTicketVenta(ventaPrueba(), configPrueba);
  const comanda = construirComanda(datosDePedido(cuentaPrueba(), pedidoPrueba()), configPrueba);

  return (
    <Shell
      negocio="Crepas Shop"
      enlaces={[
        { a: '/componentes', nombre: 'Componentes', icono: LayoutGrid },
        { a: '/inicio', nombre: 'Resumen', icono: House },
        { a: '/venta', nombre: 'Orden', icono: Coffee },
        { a: '/ventas', nombre: 'Ventas', icono: ReceiptText, insignia: 3, textoInsignia: '3 nuevas' },
      ]}
      derecha={<Insignia tono="exito">En línea</Insignia>}
    >
      <EncabezadoPantalla>
        {[7, 8, 9].map((n) => (
          <PestanaCuenta
            key={n}
            numero={n}
            nombre={{ 7: 'Luis', 8: 'Terraza', 9: 'Ana María' }[n]}
            minutos={{ 7: 12, 8: 5, 9: 18 }[n]!}
            total={{ 7: 24500, 8: 14500, 9: 5500 }[n]!}
            porEnviar={n !== 8}
            activa={cuenta === n}
            alTocar={() => setCuenta(n)}
          />
        ))}
        <PestanaNuevaCuenta alTocar={() => setCuenta(0)} activa={cuenta === 0} />
      </EncabezadoPantalla>
      <div className="flex min-h-0 flex-1 gap-3 overflow-y-auto p-4">
        <div className="flex min-w-0 flex-1 flex-col gap-8">
          <Seccion titulo="BloqueColor · categorías y productos">
            <div className="grid grid-cols-5 gap-2">
              {[
                ['favoritos', 'Favoritos', COLOR_FAVORITOS],
                ['crepas', 'Crepas', crepas],
                ['frias', 'Bebidas frías', frias],
                ['cafes', 'Cafés', cafes],
                ['postres', 'Postres', postres],
              ].map(([id, nombre, color]) => (
                <BloqueColor
                  key={id as string}
                  forma="categoria"
                  color={color as typeof crepas}
                  titulo={nombre as string}
                  elegido={categoria === id}
                  onClick={() => setCategoria(id as string)}
                />
              ))}
            </div>
            <div className="grid grid-cols-4 gap-2.5">
              <BloqueColor color={crepas} titulo="Crepa dulce" detalle="desde $55.00" contador={1} />
              <BloqueColor color={crepas} titulo="Crepa salada" detalle="desde $60.00" contador={2} />
              <BloqueColor color={frias} titulo="Frutsaa" detalle="$75.00" />
              <BloqueColor color={cafes} titulo="Americano" detalle="desde $40.00" />
              <BloqueColor color={cafes} titulo="Latte" detalle="desde $55.00" />
              <BloqueColor color={frias} titulo="Limonada natural" detalle="$45.00" />
              <BloqueColor color={frias} titulo="Matcha frío" detalle="desde $60.00" apagado />
              <BloqueColor color={postres} titulo="Brownie" detalle="$45.00" />
            </div>
          </Seccion>

          <Seccion titulo="BloqueColor · opciones, métodos y pago rápido">
            <div className="grid grid-cols-3 gap-2">
              <BloqueColor forma="opcion" color={crepas} titulo="Chica" detalle="$55.00" />
              <BloqueColor forma="opcion" color={crepas} titulo="Grande" detalle="$75.00" elegido />
              <BloqueColor forma="opcion" titulo="Nutella" detalle="+$5.00" elegido />
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['efectivo', 'Efectivo', <Wallet key="e" aria-hidden size={20} />],
                  ['tarjeta', 'Tarjeta', <CreditCard key="t" aria-hidden size={20} />],
                  ['transferencia', 'Transferencia', <Landmark key="r" aria-hidden size={20} />],
                ] as const
              ).map(([id, texto, icono]) => (
                <BloqueColor
                  key={id}
                  forma="opcion"
                  icono={icono}
                  titulo={texto}
                  elegido={metodo === id}
                  onClick={() => setMetodo(id)}
                />
              ))}
            </div>
            <div className="grid grid-cols-4 gap-2">
              <BloqueColor forma="opcion" color="dinero" titulo="Exacto" detalle="$245.00" />
              <BloqueColor forma="opcion" titulo="$250.00" detalle="cambio $5.00" />
              <BloqueColor forma="opcion" titulo="$300.00" detalle="cambio $55.00" />
              <BloqueColor forma="opcion" titulo="$500.00" detalle="cambio $255.00" />
            </div>
          </Seccion>

          <Seccion titulo="Boton">
            <div className="flex flex-wrap items-center gap-2">
              <Boton variante="primario">Primario</Boton>
              <Boton variante="dinero">Cobrar $245.00</Boton>
              <Boton>Secundario</Boton>
              <Boton variante="fantasma">Fantasma</Boton>
              <Boton variante="peligro">Cancelar venta</Boton>
              <Boton variante="primario" tamano="grande">
                <Plus aria-hidden size={18} /> Grande
              </Boton>
              <Boton disabled>Deshabilitado</Boton>
            </div>
          </Seccion>

          <Seccion titulo="Switch, Interruptor, Insignia, Campo">
            <div className="flex flex-wrap items-center gap-4">
              <Switch
                etiqueta="Método de pago"
                opciones={[
                  { valor: 'efectivo', texto: 'Efectivo' },
                  { valor: 'tarjeta', texto: 'Tarjeta' },
                  { valor: 'transferencia', texto: 'Transferencia' },
                ]}
                valor={metodo}
                alCambiar={setMetodo}
              />
              <Insignia>Inactivo</Insignia>
              <Insignia tono="exito">Pagada</Insignia>
              <Insignia tono="aviso">Devuelta parcial</Insignia>
              <Insignia tono="error">Cancelada</Insignia>
            </div>
            <Panel className="max-w-xl">
              <Interruptor
                etiqueta="Imprimir ticket al cobrar"
                descripcion="Sale solo al confirmar el pago"
                activo={activo}
                alCambiar={setActivo}
              />
              <Campo etiqueta="Nombre del cliente" placeholder="Opcional" />
              <Campo etiqueta="Referencia" error="Escribe los últimos 4 dígitos" />
            </Panel>
          </Seccion>

          <Seccion titulo="Panel, Tabla y Fila">
            <Panel
              titulo="Ventas"
              detalle="38 hoy · $4,860.00"
              acciones={<Boton tamano="chico">Exportar CSV</Boton>}
              sinRelleno
            >
              <Tabla
                etiqueta="Ventas"
                columnas={[
                  { titulo: 'Folio', celda: (v) => <b>{v.folio}</b> },
                  { titulo: 'Hora', celda: (v) => v.hora },
                  { titulo: 'Pago', celda: (v) => v.pago },
                  {
                    titulo: 'Estado',
                    celda: (v) => (
                      <Insignia
                        tono={v.estado === 'Pagada' ? 'exito' : v.estado === 'Cancelada' ? 'error' : 'aviso'}
                      >
                        {v.estado}
                      </Insignia>
                    ),
                  },
                  { titulo: 'Total', alinear: 'derecha', celda: (v) => <b>{v.total}</b> },
                ]}
                filas={ventas}
                clave={(v) => v.id}
                elegida={elegida}
                alElegir={(v) => setElegida(v.id)}
              />
            </Panel>
            <Panel titulo="Efectivo en caja" className="max-w-md">
              <Fila etiqueta="Fondo inicial">$500.00</Fila>
              <Fila etiqueta="Ventas en efectivo">+$2,640.00</Fila>
              <Fila etiqueta="Efectivo esperado" descripcion="Solo con permiso de ver reportes">
                <b className="text-producto">$3,260.00</b>
              </Fila>
            </Panel>
          </Seccion>

          <Seccion titulo="TecladoNumerico y VistaTicket">
            <div className="flex flex-wrap items-start gap-4">
              <Panel className="w-72">
                <p className="cifras mb-3 text-right text-total font-extrabold">${monto || '0'}</p>
                <TecladoNumerico alTecla={(t) => setMonto((m) => aplicarTecla(m, t))} />
              </Panel>
              <VistaTicket doc={ticket} className="w-72" />
              {comanda && (
                <VistaTicket doc={comanda} etiqueta="Vista previa de la comanda" className="w-72" />
              )}
            </div>
          </Seccion>

          <Seccion titulo="Aviso, Vacio, Marca y MenuAcciones">
            <div className="flex flex-col gap-3">
              <Aviso ayuda="Ciérrala o cóbrala antes de cerrar la caja.">Hay 1 cuenta abierta.</Aviso>
              <Aviso tono="error" rol="alert">
                No se pudo imprimir el corte.
              </Aviso>
              <Panel>
                <Vacio titulo="No hay ventas en estas fechas." acciones={<Boton>Nueva orden</Boton>}>
                  Prueba con otro rango o con otro folio.
                </Vacio>
              </Panel>
              <div className="flex items-center gap-3">
                <Marca nombre="Crepas Shop" tamano="barra" />
                <Marca nombre="Crepas Shop" />
                <Marca nombre="La Cafetería de la Esquina" tamano="grande" />
                <Marca tamano="grande" />
                <span className="ml-auto">
                  <MenuAcciones
                    etiqueta="Acciones de la cuenta"
                    acciones={[
                      { texto: 'Vaciar', alTocar: () => {} },
                      { texto: 'Cancelar cuenta', peligro: true, alTocar: () => {} },
                    ]}
                  />
                </span>
              </div>
            </div>
          </Seccion>

          <Seccion titulo="RangoFechas, CampoBusqueda y Barras">
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <SwitchRango valor={rango} alCambiar={setRango} />
                <CampoBusqueda
                  etiqueta="Buscar folio"
                  className="flex w-56"
                  valor={busqueda}
                  alCambiar={setBusqueda}
                />
              </div>
              {rango.tipo === 'personalizado' && <CamposRango valor={rango} alCambiar={setRango} />}
              <Panel titulo="Ventas por hora">
                <Barras
                  etiqueta="Ventas por hora"
                  barras={[8, 9, 10, 11, 12, 13, 14].map((h, i) => ({
                    clave: String(h),
                    etiqueta: `${h}:00`,
                    importe: [42000, 86000, 125000, 98000, 143000, 61000, 37000][i]!,
                    ventas: [4, 9, 12, 10, 14, 6, 3][i]!,
                    resaltada: h === 12,
                  }))}
                />
              </Panel>
            </div>
          </Seccion>

          <Seccion titulo="Paleta de grupos">
            <div className="grid grid-cols-5 gap-2">
              {PALETA_GRUPOS.map((c) => (
                <BloqueColor key={c.id} forma="opcion" color={c} titulo={c.nombre} detalle={c.fondo} />
              ))}
            </div>
          </Seccion>
        </div>

        <CuentaPanel
          className="sticky top-0 h-[720px] w-[380px] shrink-0"
          titulo="Cuenta 7"
          nombre="Luis"
          detalle="Abierta 8:40 por Ana · 12 min"
          tipo={{ valor: tipo, alCambiar: setTipo }}
          comandas={[
            {
              id: 'p1',
              titulo: 'Comanda 1 · enviada 8:42',
              accion: { texto: 'Reimprimir', etiqueta: 'Reimprimir comanda 1', alTocar: () => {} },
              lineas: [
                {
                  id: 'a',
                  cantidad: 1,
                  nombre: 'Crepa dulce',
                  detalle: 'Grande: Nutella, Plátano, Fresa, Nuez (2 extra)',
                  importe: 8500,
                },
                { id: 'b', cantidad: 2, nombre: 'Americano', detalle: 'Mediano', importe: 10000 },
              ],
            },
          ]}
          porEnviar={[
            {
              id: 'c',
              cantidad: 1,
              nombre: 'Crepa salada',
              detalle: 'Chica: Jamón, Manchego',
              nota: 'Bien dorada',
              importe: 6000,
            },
          ]}
          alTocarLinea={(id) => setLinea((l) => (l === id ? null : id))}
          lineaElegida={linea}
          edicion={
            linea && (
              <div className="grid grid-cols-4 gap-1.5">
                <Boton tamano="chico">−</Boton>
                <Boton tamano="chico">+</Boton>
                <Boton tamano="chico">Nota</Boton>
                <Boton tamano="chico" variante="peligro">
                  Quitar
                </Boton>
              </div>
            )
          }
          totales={[
            { etiqueta: 'Subtotal', valor: 24500 },
            { etiqueta: 'IVA incluido', valor: 3379 },
          ]}
          total={24500}
          alImprimir={() => {}}
          enviar={{ cantidad: 1, alTocar: () => {} }}
          cobrar={{ alTocar: () => {} }}
        />
      </div>
    </Shell>
  );
}
