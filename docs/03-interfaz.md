# 03 · Interfaz

## 1. A quién sirve y para qué

Un cajero detrás de la barra, con prisa, a veces con las manos húmedas, con fila enfrente y la máquina de espresso sonando. La interfaz es una herramienta de trabajo: se lee de un vistazo, se toca sin apuntar y nunca hace dudar sobre cuánto cobrar o cuánto cambio dar.

## 2. Dirección visual: B, "Mosaicos de color"

Como los POS de restaurante: categorías y productos en **bloques de color completo** para encontrar todo de un vistazo, las **cuentas abiertas como pestañas** arriba y la cuenta en un **panel blanco flotante**. Blanco frío, sin beige; el **verde pantano** de la marca solo en el dinero. Referencias: `docs/diseno/direccion-b.html` (solo la B) y `docs/diseno/analisis-b.md`; el muestrario vivo está en `/componentes` (solo en desarrollo).

### Paleta

| Token | Hex | Uso |
|---|---|---|
| `fondo` | `#F4F5F7` | Fondo de la app, detrás de los paneles |
| `superficie` | `#FFFFFF` | Paneles, barra superior, riel, tablas, formularios |
| `borde` / `divisor` | `#E6E8EC` / `#EEF0F2` | Bordes de 1 px / divisores de filas |
| `pista` | `#EEF0F3` | Pista del Switch, fondos neutros |
| `tinta` | `#14161A` | Texto principal, botón primario, pestaña activa, interruptor encendido |
| `secundario` | `#5A606A` | Texto secundario (6.3:1) |
| `tenue` | `#6B717B` | Encabezados de tabla, metadatos (B usa `#8B919B`; se oscurece para 4.5:1) |
| `pantano` | `#3E5A33` (presionado `#31482A`) | **Solo cobrar y confirmar pagos**: Cobrar, Exacto, Confirmar cobro, Pago aprobado, Marcar como pagada |
| `pantano-suave` | `#EEF3EA` | Sección activa del riel (con el ícono y el texto en `pantano`): la única excepción, tomada de la dirección B |
| `ambar` | `#F08C1A` | Solo el punto de "por enviar" (no es color de texto) |
| `aviso` | `#A65400` sobre `#FFF4DE` | Notas, minutos altos, sin conexión, por subir |
| `error` | `#BB3229` | Errores, cancelar, faltante |
| `exito` | `#1B7D44` | Estados correctos (enviada, abierta, conectada) |

**Colores por grupo del menú** (`src/estilos/paleta.ts`, fondo / texto, todos ≥ 8:1): Índigo `#E8EAF6`/`#2E3A7D` (Favoritos), Durazno `#FFE1AD`/`#5B3500` (Crepas), Verde `#D3F0BF`/`#1F4612` (Bebidas frías), Café `#F1D6C2`/`#5C2B0C` (Cafés), Rosa `#FFD0DC`/`#6A1328` (Postres), y para más grupos Hielo, Lavanda, Menta, Limón y Pizarra. El grupo guarda su `fondo` en `categoria.color` y **cada producto toma el color de su grupo**, también dentro de Favoritos. Los colores de la paleta anterior que sigan guardados se convierten con `colorDeGrupo`.

### Tipografía

**Plus Jakarta Sans** variable (400–800), autoalojada en `src/estilos/fuentes/` (latín y latín extendido, licencia OFL). Cifras tabulares en toda la app.

| Uso | Tamaño | Peso |
|---|---|---|
| Etiquetas, metadatos, encabezados de tabla | 13 px | 600–700 |
| Texto normal | 15 px | 400–600 |
| Nombre en bloque de producto | 16 px | 800 |
| Títulos (barra, paneles, cuenta) | 22 px | 800 |
| Títulos de pantalla completa (Cobro listo, Bienvenida) | 26 px | 800 |
| Total de la cuenta / Total a cobrar | 28 px / 40 px | 800 |
| Fecha de Resumen, diferencia del cierre | 32 px | 800 |
| Cambio en el cobro / después de cobrar | 48 px / 64–132 px | 800 |

### Medidas y reglas

- Radios: 12 px botones, pestañas y campos; 16 px bloques de color; 18 px paneles. Sombra solo como anillo de 1 px (`shadow-anillo`) y la de la opción elegida del Switch.
- Toques ≥ 44 px; acciones principales de 52 px (`Boton tamano="principal"`; Cobrar 58 px). Contraste ≥ 4.5:1.
- **Bloques de color solo para elegir** (categorías, productos, opciones de producto, métodos y pago rápido). Tablas, listas y formularios van en blanco con divisores.
- Sin degradados, emojis ni bordes de color a la izquierda.
- Estados: presionado (escala 0.98), deshabilitado (40 %), elegido en bloques (anillo interior negro de 3 px), foco visible (anillo de 3 px en tinta). Movimiento solo como respuesta; respeta `prefers-reduced-motion`.

### Componentes compartidos (`src/componentes/`)

Shell + `EncabezadoPantalla` · Marca (barra 40 px, normal 48 px, grande 64 px) · MenuUsuario y MenuAcciones (sobre MenuDesplegable) · PestanaCuenta / PestanaNuevaCuenta · BloqueColor (categoría, producto, opción; color de grupo, `neutro` o `dinero`) · Panel · Boton (primario, dinero, secundario, fantasma, peligro; chico 44, normal 48, principal 52, grande 56 y enorme 64 px) · Switch / SwitchPestanas / SwitchRutas · RangoFechas (SwitchRango y CamposRango) · CampoBusqueda · Tabla · Fila · TablaCifras · Barras · Interruptor · Insignia (neutro, exito, aviso, error; punto o ícono) · Aviso (ámbar o rojo, de ancho completo) · Vacio · TecladoNumerico · TecladoPin · Campo / CampoDinero · VistaTicket · CuentaPanel · Hoja / Confirmar. Todos reciben datos por props y no importan `src/datos/`; el muestrario de `/componentes` los muestra todos.

## 3. Estructura general

Tablet horizontal (1280×800 y 1180×820 como referencia; mínimo 1024×768). `src/Marco.tsx` conecta el Shell con los datos.

- **Barra superior blanca (64 px):** logo (cuadro negro de 40 px), luego lo que pone la pantalla con `EncabezadoPantalla` y a la derecha el dispositivo, el indicador de conexión y el usuario (al tocarlo: "Cambiar usuario" y "Bloquear"). En Orden, Opciones y Cobro la pantalla pone las **cuentas abiertas como pestañas** (punto ámbar si tienen algo por enviar, "7 · Luis", minutos y total; la activa en negro; "+ Nueva cuenta" con borde punteado). En las demás, el título y sus acciones.
- **Riel blanco (84 px):** Resumen, Orden, Cuentas (insignia con las abiertas), Ventas, Menú, Caja, Reportes, Usuarios y Ajustes; la activa en verde suave. Solo las secciones permitidas al usuario.
- **Subsecciones** como Switch de rutas arriba del contenido:

```
RESUMEN
ORDEN
CUENTAS        → lista de cuentas abiertas
VENTAS         → Historial | Devoluciones
MENÚ           → Productos | Grupos | Ingredientes | Modificadores
CAJA           → Caja actual | Movimientos | Cortes de caja
REPORTES
USUARIOS       → Usuarios | Roles y permisos
AJUSTES        → Negocio | Impuestos | Pagos | Ticket | Impresora | Dispositivo
```

- **Contenido** sobre `fondo` con 16 px de margen, en paneles blancos; tabla a la izquierda y panel de detalle a la derecha cuando hay selección.
- **Vertical y celular:** el riel pasa a barra inferior con 5 accesos (Resumen, Orden, Cuentas, Ventas, Caja) y "Más".

## 4. Pantallas

Las 14 pantallas a 1280×800 están en `docs/diseno/capturas/final/` (se regeneran con `npm run capturas -- e2e/capturas/final.captura.ts`); los estados vacíos, de error y de otros tamaños de cada área, en `docs/diseno/capturas/<área>/`. Cada script de capturas se corre solo: comparten servidor.

### 1 · PIN

```
┌──────────────────────────────────────────┐
│                  [CD]                    │
│             Escribe tu PIN               │
│       Caja 1 · viernes 4 de diciembre    │
│               ●  ●  ○  ○                 │
│            [ 1 ] [ 2 ] [ 3 ]             │
│            [ 4 ] [ 5 ] [ 6 ]             │
│            [ 7 ] [ 8 ] [ 9 ]             │
│            [ ✓ ] [ 0 ] [ ⌫ ]             │
└──────────────────────────────────────────┘
```

Sin barra ni riel. Marca de 64 px (nombre del negocio en dos renglones o sus iniciales), "Escribe tu PIN", dispositivo · fecha, puntos y TecladoPin (teclas blancas de 96×64 px con anillo; ✓ "Entrar" y ⌫ "Borrar"). Se valida sola al completar un PIN que coincide (4–6 dígitos). Error: "PIN incorrecto." Tras 5 intentos: "Espera 30 segundos para intentar de nuevo." Acceso, Bienvenida y Configurar dispositivo usan el mismo Panel centrado con la Marca.

### 2 · Resumen

Barra: fecha en el panel y "Nueva orden" (52 px) a la derecha. Izquierda, panel de lectura: "Viernes 4 de diciembre" (32 px) y un párrafo con las cifras del día en negritas ("Llevas $6,301.00 en 43 ventas, con un ticket promedio de…", cancelaciones, devoluciones, gastos y cuentas abiertas), Barras por hora (la hora actual en negro) y la Tabla "Formas de pago" (forma, % del total, importe). Derecha: panel "Caja" en Filas (quién la abrió, Insignia Abierta, ventas del turno, efectivo esperado, enlace a las cuentas abiertas) y la Tabla "Más vendidos". Sin ventas: "Todavía no hay ventas hoy." El cajero sin `verReportes` ve la caja y las cuentas, sin cifras del día.

### 3 · Orden

```
┌────┬──────────────────────────────────────────────────────────────────────────────┐
│[CD]│ [1 · Luis 28 min $140] [2 · Terraza 12 min $170] [▇● 3 · Mesa 4  $235▇] ┆+ Nueva cuenta┆ │
├────┼─────────────────────────────────────────────┬────────────────────────────────┤
│Res │ [☆ Favoritos][ Crepas ][ Cafés ][Bebidas f.]│ Cuenta 3  Mesa 4          [⋯]  │
│Ord │ [ Alimentos ][ Postres ][ Extras ]     [🔍] │ Abierta 14:40 por Dueño · 0 min│
│Cta │ ┌────────┐┌────────┐┌────────┐┌────────┐    │ ✓ Comanda 1 · enviada 14:40    │
│Vta │ │Pay de  ││Brownie①││Galleta①││Pan de  │    │ 1 Crepa dulce Grande   $75.00  │
│Menú│ │queso   ││        ││chispas ││plátano │    │   Nutella, Fresa   ⊘ Anular    │
│Caja│ │$60.00  ││$45.00  ││$30.00  ││$50.00  │    │ Por enviar · 2                 │
│Rep │ └────────┘└────────┘└────────┘└────────┘    │ ┌ 1 Brownie            $45.00 ┐│
│Usu │     (bloques del color de su grupo)         │ └ 1 Galleta de chispas $30.00 ┘│
│Ajus│                                             │ Total              $235.00     │
│    │                                             │ [% Descuento] [Enviar a cocina·2]│
│    │                                             │ [▇▇ Cobrar          $235.00 ▇▇]│
└────┴─────────────────────────────────────────────┴────────────────────────────────┘
```

- **Pestañas de cuentas** en la barra (PestanaCuenta, 46 px, radio 12): "3 · Mesa 4", minutos (ámbar desde 10, rojo desde 15) y lo ya enviado; la activa en negro; punto ámbar si tiene algo por enviar. Al final "+ Nueva cuenta" con borde punteado: regresa al borrador sin cuenta (se vuelve cuenta al enviarlo o cobrarlo). Se desplaza de lado si no caben.
- **Categorías** como BloqueColor de 56 px en cuadrícula (Favoritos en índigo con estrella; la elegida con anillo negro) y la lupa al final, que cambia las categorías por el campo "Buscar producto…" (busca sin acentos en todo el menú; Escape la cierra).
- **Productos** como BloqueColor de 120 px del **color de su grupo** (también en Favoritos): nombre arriba (800, 16 px), precio abajo ("Desde $55.00" si tiene tamaños) y el contador negro de piezas en la cuenta. No disponible: apagado y "No disponible". Mantener presionado un producto (con permiso de menú) cambia su disponibilidad.
- **CuentaPanel** (panel blanco flotante de 380 px; 340 px en 1024): "Cuenta 3" + nombre (o el campo "Nombre del cliente" en el borrador), "Abierta 14:40 por Dueño · 0 min" y el ⋯ (MenuAcciones: Vaciar, Cancelar cuenta). Lo enviado va en solo lectura por comandas ("✓ Comanda 1 · enviada 14:40", "Reimprimir" o "Imprimir"), con "Anular" en cada línea; la anulación se ve como línea tachada. "Por enviar · N" en un recuadro con borde; al tocar una línea aparecen −, +, Editar, Nota y Quitar. Abajo Subtotal, Descuento e IVA, "Total" a 28 px, "Descuento" y "Enviar a cocina · N" lado a lado, y "Cobrar $X" verde pantano de 58 px. Enviar no es obligatorio: en una venta de mostrador basta con Cobrar.
- Sin caja abierta: "Abre la caja para empezar a vender." con "Abrir caja". Sin menú: "Aún no hay productos." con el botón para agregar el primero.
- El "Para aquí / Para llevar" de la referencia no está conectado: necesita un campo nuevo en el esquema (CuentaPanel ya lo dibuja si se le pasa).
- En vertical, el catálogo ocupa la pantalla y abajo quedan "Ver venta", "Enviar" y "Cobrar".

### 4 · Opciones de producto

Ocupa el lugar del catálogo (la cuenta sigue a la derecha). Encabezado con el nombre y "Tamaño, ingredientes y opciones", y "Cancelar". Secciones en orden fijo: **Tamaño → Ingredientes → Opciones adicionales → Nota**, cada una con su regla en una Insignia ("Elige 1", "Mínimo 1", "Hasta 3"; verde si se cumple, gris si no). Las opciones son BloqueColor del color del grupo del producto con un círculo que se marca; la elegida lleva anillo negro. Ingredientes por grupo ("Dulces"), con "Incluye 2. Cada extra +$5.00. Máximo 5" y "N elegidos"; al llegar al máximo los demás se apagan. Abajo: cantidad (− 1 +), el resumen ("Grande · Nutella, Fresa") y "Agregar a la cuenta $75.00" en negro; si falta algo obligatorio, el botón dice qué falta ("Elige al menos 1 ingrediente") y está deshabilitado.

### 5 · Cuentas

Barra: "Cuentas abiertas (3)", "$545.00 por cobrar" y "+ Nueva cuenta". Una tabla tocable (cada fila abre la cuenta en Orden): número grande, nombre, "14:12 · Encargada", tiempo con reloj (ámbar desde 10 min, rojo desde 15), "1 comanda" con Insignia "enviada", total, "Abrir" y "Cobrar" (verde pantano: abre el cobro de esa cuenta). Si hay cuentas de varias cajas, la caja va en letra chica. "Nueva cuenta" abre una Hoja con "Nombre (opcional)" y "Abrir cuenta". Vacía: "No hay cuentas abiertas." con "Nueva cuenta".

### 6 · Cobro

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│ [← Volver a la venta]  Cobrar                                                    │
├───────────────────────────────────────────────────────┬──────────────────────────┤
│ Total a cobrar                ┌Efectivo┬Tarjeta┬Transf┐│ Cuenta 3  Mesa 4         │
│ $235.00                       └────────┴───────┴──────┘│ ✓ Comanda 1 · 14:40      │
│ Pago rápido                                            │ 1 Crepa dulce   $75.00   │
│ [▇Exacto $235▇] [ $500 cambio $265 ] [ $1,000 … ]      │ 1 Latte         $85.00   │
│ Otro monto                                             │ ✓ Comanda 2 · 14:40      │
│ [7][8][9]           Recibido          $500.00          │ 1 Brownie       $45.00   │
│ [4][5][6]           ─────────────────────────          │                          │
│ [1][2][3]           Cambio           $265.00           │ Subtotal       $235.00   │
│ [0][00][⌫]                                             │ Total          $235.00   │
│ [▇▇▇▇▇▇▇▇▇▇▇▇▇ Confirmar cobro ▇▇▇▇▇▇▇▇▇▇▇▇▇]          │                          │
└───────────────────────────────────────────────────────┴──────────────────────────┘
```

Capa de pantalla completa (sin riel). Barra: "Volver a la venta" y "Cobrar". Izquierda: "Total a cobrar" a 40 px y los métodos como Switch con semántica de pestañas (SwitchPestanas). **Efectivo:** "Pago rápido" en BloqueColor (Exacto en verde pantano; $200/$500/$1,000 neutros con "cambio $X"), "Otro monto" con TecladoNumerico (teclas de 56 px) y a la derecha Recibido y Cambio (48 px; "Falta $X" en rojo). **Tarjeta:** monto y referencia opcional, "Pagado con tarjeta". **Transferencia:** banco, titular y CLABE en grupos de 4, referencia y "Marcar como pagada". Pagos combinados: "Agregar pago" y la lista "Pagos" con "Quitar" y "Pendiente". El botón de confirmar es verde pantano y de ancho completo. Derecha: la cuenta en solo lectura (CuentaPanel sin botones). En cuanto el pendiente llega a cero la venta se confirma.

### 7 · Cambio y ticket (Cobro listo)

Diálogo de pantalla completa. Barra: ✓ "Cobro listo" y "Folio A-000123". Izquierda: "Cambio" y el monto de 64 a 132 px según el ancho, y debajo Total, Recibido, Pago y Cuenta ("3 · Mesa 4"). Derecha: el estado de la impresión ("Imprimiendo ticket…", "Ticket enviado a la impresora" en verde; un error en rojo con la ayuda en gris), "Imprimir ticket" en negro, "Compartir" y "Reimprimir comandas" lado a lado ("Imprimir comanda(s)" si la tablet no imprime sola; no aparece si nada va a cocina) y "Nueva venta →" al fondo con borde negro. En vertical las columnas se apilan.

### 8 · Ventas

Barra: "Ventas", "44 ventas · $6,536.00 · 1 cancelada" y "Buscar folio" (parcial: "123" encuentra "A-000123"). Switch Historial | Devoluciones. Panel con el rango (Hoy, Ayer, Semana, Mes, Rango; 35 días como máximo, los que guarda la tablet) y filtros de pago, cajero y estado; Tabla con folio, hora, productos (una línea), Insignia de estado (Pagada, Cancelada, Devuelta, Devuelta parcial) y "Por subir" con nube, y total. Al elegir una venta, panel de 360–400 px a la derecha: "Venta A-000123", Insignia, fecha · caja · cajero, el ticket como VistaTicket y las acciones (Ticket, Compartir, Devolución, Cancelar venta en rojo, y "Reimprimir comanda" por pedido si viene de una cuenta). Al cancelar una venta con productos de cocina: "Esta venta ya se mandó a cocina. Avisa en barra que no la preparen." con "Imprimir aviso a cocina". Vacío con filtros: "No hay ventas con estos filtros." y "Quitar filtros".

### 9 · Caja

Barra: título de la subsección y "Turno abierto por Encargada a las 07:02", con "Entrada", "Retiro", "Gasto" (Hoja con montos y conceptos) y, en Caja actual, "Cerrar caja". Switch Caja actual | Movimientos | Cortes de caja. **Movimientos:** Tabla (hora, tipo, concepto, quién, monto con signo, "Anular" con confirmación; los anulados tachados) y a la derecha los totales sin los anulados. **Cortes de caja:** Tabla de cortes con su diferencia; cada uno abre su detalle con "Imprimir corte". Caja cerrada: "La caja está cerrada." con "Fondo inicial" y "Abrir caja" (con el último corte debajo).

### 10 · Cierre de caja

En Caja actual, panel "Cerrar caja" con Switch "Por denominaciones | Capturar total" y los pasos (Cuentas abiertas → Contar efectivo → Revisar diferencia → Imprimir corte). Con cuentas abiertas, Aviso ámbar: "Hay 2 cuentas abiertas (Cuenta 1 · Luis, Cuenta 2 · Terraza). Se cobrarán en el turno que esté abierto." (no impide cerrar). Tabla de denominaciones (piezas y subtotal) con TecladoNumerico al lado. A la derecha, "Efectivo en caja" en Filas (fondo, ventas en efectivo, entradas, retiros, gastos, devoluciones) y el recuadro gris con efectivo esperado, contado y la diferencia grande ("Cuenta el efectivo"; "Faltan $15.00" en rojo, "Sobran $20.00" en verde de estado, "Cuadra exacto"), y la nota. Sin `cerrarCaja`: "Pedir autorización para cerrar caja"; el esperado se ve solo con `cerrarCaja` o `verReportes`. Al cerrar: "Caja cerrada. Diferencia: …" con "Imprimir corte".

### 11 · Menú

Barra: "Menú", "30 productos" y "Agregar producto". Switch Productos | Grupos | Ingredientes | Modificadores. **Productos:** fila de BloqueColor para filtrar por grupo (Todos y cada grupo con su color) y un panel con "Buscar producto" y la lista: nombre, muestra del color y grupo, precio ("Desde $55.00"), opciones ("2 tamaños · ingredientes · 1 extra"), Interruptor "Disponible", subir/bajar, eliminar (con confirmación) y la flecha para editar. **Editar producto:** página con Paneles (datos, Tamaños, Se arma con ingredientes, Opciones adicionales, Va a cocina) y la vista previa del bloque como se verá en Orden. **Grupos:** lista con su color y, al elegir uno, el panel de edición a la derecha con la paleta (BloqueColor de cada color) y la vista previa. **Ingredientes** y **Modificadores:** listas con alta rápida y edición en Hoja. Sin `editarPrecios`, el precio se ve bloqueado.

### 12 · Reportes

Barra: "Reportes", el rango en texto ("30 nov – 4 dic"), el Switch de rango (Hoy, Ayer, Semana, Mes, Rango; con Rango, Desde y Hasta de hasta 92 días) y "Exportar CSV". Panel de lectura: párrafo con ventas netas, número de ventas, ticket promedio, cancelaciones, devoluciones y gastos, y Barras por hora (un día) o por día (varios; sin montos encima si son más de 16). Debajo, Switch Productos | Grupos | Cajeros | Cortes con su Tabla (Por importe | Por cantidad en productos y grupos). Derecha: "Resumen" en Filas (brutas, cancelaciones, devoluciones, netas, número, ticket promedio, descuentos, por método y gastos por categoría) con "CSV". Fuera de los 35 días locales pide internet ("Sin conexión…"); dentro, sin conexión avisa que puede faltar algo.

### 13 · Usuarios

Barra: "Usuarios", "El PIN identifica a cada persona" y "Nuevo usuario". Switch Usuarios | Roles y permisos. Tabla de personas (nombre · rol, Insignia Activo/Inactivo, "Editar") y a la derecha "Roles" con cuántos permisos y personas tiene cada uno. Alta y edición en Hoja (nombre, rol, PIN, activo; "Cancelar" y "Guardar"). **Roles y permisos:** matriz de Interruptores Encargado / Cajero por permiso (el Administrador tiene todo).

### 14 · Impresora (Ajustes)

Ajustes tiene Switch Negocio | Impuestos | Pagos | Ticket | Impresora | Dispositivo; cada subsección es un formulario de 640 px en Paneles con Filas, Interruptores y Campos, con "Guardar cambios" (52 px) y su mensaje en la barra, y la vista previa (VistaTicket del ticket o la comanda) a la derecha. **Impresora** se guarda al tocarla, sin botón Guardar ("Se guarda solo en esta tablet."): panel "Conexión de esta tablet" (Switch Bluetooth / RawBT / Sistema según el dispositivo; la impresora con su ícono, Insignia Conectada/Desconectada/Buscando, "Buscar impresora", "Reconectar", "Olvidar impresora"; "Prueba de impresión" con "Imprimir prueba"; el mensaje del último intento), panel "Papel y opciones" (ancho 58/80 mm, densidad, líneas de avance, cortar papel, copias e "Imprimir automáticamente") y la vista previa de la comanda o el ticket. **Ticket:** campos visibles, mensaje final, QR y la sección Comanda de cocina (imprimir, orden Cocina/Cliente primero, copias). **Dispositivo:** esta tablet (nombre, bloqueo automático y tema) y las demás tablets en una columna.

## 5. Textos

Sentence case, verbos concretos, sin relleno. Una acción conserva su nombre en todo el flujo: el botón "Cerrar caja" produce el aviso "Caja cerrada".

| Situación | Texto | Botones |
|---|---|---|
| Sin caja abierta | "Abre la caja para empezar a vender." | "Abrir caja" |
| Sin conexión | "Sin conexión. Las ventas se guardan en esta tablet y se suben solas." | – |
| Error de sincronización | "Error de sincronización. Las ventas se guardan en esta tablet y se vuelve a intentar sola." Al Administrador, debajo: "Al subir: …" / "Al bajar: …" | "Reintentar" (Administrador) |
| Ventas pendientes | "3 ventas por subir" | – |
| Error de subida | "La venta A-000123 no se pudo subir." | "Reintentar" |
| Sin permiso | "Tu usuario no puede cancelar ventas." | "Pedir autorización" |
| Impresora | "No se pudo imprimir: la impresora no responde. Revisa que esté encendida y vuelve a intentar." | "Reintentar" |
| Impresora conectada | "Impresora conectada" | – |
| Falló la comanda | "No se pudo imprimir la comanda de cocina." + el error de la impresora | "Reintentar comanda" |
| Falló el ticket (con comanda) | "No se pudo imprimir el ticket del cliente." + el error de la impresora | "Reintentar" |
| Cuenta cancelada ya en cocina | "Esta cuenta ya se mandó a cocina. Avisa en barra que no la preparen." | "Cancelar y avisar a cocina" |
| Anular una línea enviada | "Anular 1x Latte Mediano. Cocina recibirá un aviso." (con varias piezas: "Hay 3 en la cuenta. Cocina recibirá un aviso.") | "Anular 1", "Anular todas", "Volver" |
| Cobro duplicado | "Esta cuenta ya se cobró en otro dispositivo." | – |
| Sin cuentas | "No hay cuentas abiertas." | "Nueva cuenta" |
| Cerrar caja con cuentas | "Hay 2 cuentas abiertas. Se cobrarán en el turno que esté abierto." | – |
| Venta cancelada ya en cocina | "Esta venta ya se mandó a cocina. Avisa en barra que no la preparen." | "Imprimir aviso a cocina" |
| Bluetooth sin resultados | "No se encontró la impresora. Revisa que esté encendida y cerca." + "Esta impresora puede ser Bluetooth clásico, que el navegador no puede usar. Cambia el tipo de conexión a RawBT." | "Buscar impresora" |
| Bluetooth desconectada | "Se perdió la conexión. Vuelve a intentar." | "Reintentar" |
| RawBT no instalada | "No se pudo abrir RawBT. Revisa que esté instalada en la tablet." | "Reintentar" |
| Historial vacío | "Todavía no hay ventas hoy." | "Nueva venta" |
| Ventas sin resultados | "No hay ventas con estos filtros." (o "con el folio …") | "Quitar filtros" |
| Menú vacío | "Aún no hay productos." | "Agregar producto", "Cargar menú de ejemplo" |
| Confirmar vaciar | "¿Vaciar la venta? Se quitarán 3 productos." | "Vaciar", "Conservar" |
| Cancelar venta | "Cancelar la venta A-000123 por $193.50" + campo "Motivo" | "Cancelar venta", "Volver" |
| Caja cerrada | "Caja cerrada. Diferencia: faltan $15.00." | "Imprimir corte" |
| Actualización | "Hay una versión nueva." | "Actualizar" |
| Base local bloqueada | "Hay que terminar de actualizar la app. Cierra las otras pestañas o ventanas de la app (incluida la app instalada) y vuelve a abrir esta." | "Recargar" |

Los errores explican qué pasó y qué hacer, sin disculpas. Los estados vacíos invitan a la acción.

## 6. Accesibilidad y calidad

Contraste mínimo 4.5:1 en texto (la paleta ya lo cumple sobre `fondo` y `superficie`, y en los dos temas). Foco visible con teclado. Etiquetas en todos los campos. Íconos siempre acompañados de texto o `aria-label`. Nada depende de hover. `prefers-reduced-motion` respetado. Revisa cada pantalla en 1280×800, 1024×768, vertical 800×1280 y celular 390×844 (tomando capturas con Playwright si ayuda).
