# Análisis de la dirección B ("Mosaicos de color")

Fuentes: `direccion-b.html` (solo la B: lenguaje visual) y `pantallas-referencia.html` (14 pantallas: qué lleva cada una y cómo se navega; su aspecto no se usa).

## Tokens (valores exactos de B; nombres en `src/estilos/global.css`)

| Token | Valor | Uso |
|---|---|---|
| `fondo` | `#f4f5f7` | fondo de la app, detrás de los paneles |
| `superficie` | `#ffffff` | paneles, barra superior, riel, tablas, formularios |
| `borde` | `#e6e8ec` | bordes de 1 px y divisores (filas `#eef0f2` = `divisor`) |
| `pista` | `#eef0f3` | pista gris del Switch y fondos neutros |
| `tinta` | `#14161a` | texto principal, botón primario negro, pestaña activa |
| `secundario` | `#5a606a` | texto secundario (6.3:1) |
| `tenue` | `#6b717b` | texto terciario; B usa `#8b919b` (3.2:1), se oscurece para cumplir 4.5:1 |
| `pantano` / `pantano-oscuro` / `pantano-suave` | `#3e5a33` / `#31482a` / `#eef3ea` | dinero; activo; sección activa del riel |
| `ambar` | `#f08c1a` | solo el punto de "por enviar" (no texto) |
| `aviso` / `aviso-fondo` | `#a65400` / `#fff4de` | texto de advertencia (notas, minutos, por enviar); B usa `#b25b00` (4.4:1 sobre su fondo) |
| `error` | `#bb3229` | errores, faltante, cancelar; B usa `#c8372d` (4.5:1 justo en la insignia) |
| `exito` | `#1b7d44` | estados correctos (enviada, abierta, conectada) |

Paleta por grupo (fondo / texto, todos ≥ 8:1): Favoritos `#e8eaf6`/`#2e3a7d`, Crepas `#ffe1ad`/`#5b3500`, Bebidas frías `#d3f0bf`/`#1f4612`, Cafés `#f1d6c2`/`#5c2b0c`, Postres `#ffd0dc`/`#6a1328`; para más grupos se agregan en la misma luminosidad: Hielo `#d4e8f7`/`#123d5c`, Lavanda `#e6dcf5`/`#3f2466`, Menta `#c9efe6`/`#0d4a3e`, Limón `#f5ecb0`/`#4d4100`, Pizarra `#e3e6ea`/`#2b333d`.

Tipografía: Plus Jakarta Sans 400–800, cifras tabulares en toda la app. Base 15 px. Escala: etiqueta 13, normal 15, producto 16 (800), sección 22 (800), pantalla 26 (800), total 28 (800), cambio 64+.
Radios: 12 px botones, pestañas y campos; 14–16 px bloques de color; 18 px paneles. Sombras: solo el anillo de 1 px del borde (`0 0 0 1px borde`) y la del elemento elegido en el Switch. Sin degradados, emojis ni bordes de color a la izquierda.

## Composición

- Marco: barra superior blanca de 64 px (logo negro de 40 px con radio 12 a la izquierda) y riel blanco de 84 px a la izquierda con iconos de 20 px + etiqueta de 11 px; botones del riel de 66×60, la sección activa en `pantano-suave` con texto `pantano`. Abajo del riel, el usuario (iniciales) y "Bloquear".
- Barra superior: en Orden, Opciones y Cobro muestra las cuentas abiertas como pestañas (46 px, radio 12, borde; la activa negra con texto blanco y secundario `#b9bec6`; punto ámbar si tiene algo por enviar; "7 · Luis", minutos y total) y al final "+ Nueva cuenta" con borde punteado. En las demás pantallas muestra el título (22 px, 800) y sus acciones a la derecha. El indicador de conexión va al extremo derecho siempre.
- Contenido sobre `fondo` con 16 px de margen. Los paneles son blancos, radio 18 y anillo de borde, flotando con 12 px de separación (la cuenta: 380 px a la derecha).
- Bloques de color completo SOLO para elegir: categorías (56 px, 5 por fila, la elegida con anillo interior negro de 3 px), productos (120 px de alto, 4 columnas, nombre 16/800, precio 15/700, contador negro arriba a la derecha), métodos de pago, pago rápido, tipo de orden y opciones de producto (tamaño, ingredientes). El producto toma el color de su grupo (también dentro de Favoritos).
- Tablas, listas y formularios: blancos dentro de un Panel, filas de 52 px con divisor `divisor`, encabezados 12/700 en `tenue`, cifras alineadas a la derecha.
- Verde pantano solo para cobrar y confirmar pagos (Cobrar, Exacto/montos, Pago aprobado, Marcar como pagada, Confirmar cobro). Todo lo demás: primario negro, secundario blanco con borde, fantasma.
- Estados: Insignia con punto (exito, aviso, error, neutro). Vacíos: texto centrado (título 15/700 y una línea `secundario`) dentro del panel.

## Inventario de componentes (14 pantallas)

Compartidos (`src/componentes/`): Shell (riel + barra con hueco para título/acciones o pestañas), PestanaCuenta, BloqueColor (categoría y producto, con contador), Panel, Boton (primario, dinero, secundario, fantasma, peligro), Switch (segmentado), Tabla, Fila (etiqueta/valor o etiqueta/control), Interruptor, Insignia, TecladoNumerico, Campo, VistaTicket (papel monoespaciado), CuentaPanel (encabezado con Para aquí / Para llevar, comandas enviadas, por enviar, totales, Enviar a cocina, Cobrar). Se conservan: Hoja (diálogos), Confirmar, TecladoPin, SelectorRango (hoy RangoFechas), CampoDinero, Casilla, AvisosSync, IndicadorConexion.

Por pantalla: PIN (marca, puntos, TecladoPin) · Resumen (lectura: fecha grande, párrafo de cifras, barras por hora, Tablas) · Orden (BloqueColor categorías y productos, CuentaPanel) · Opciones (columnas de bloques de opción, cantidad, Agregar con precio) · Cuentas (Switch Abiertas/Pagadas/Canceladas, Tabla, Abrir/Cobrar) · Cobro (Switch de método, pago rápido en bloques, TecladoNumerico, CuentaPanel en solo lectura) · Cambio y ticket (cambio enorme, Tabla, estado de impresión, acciones) · Ventas (Switch Hoy/Ayer/Semana, búsqueda por folio, Tabla con Insignia, panel con VistaTicket y acciones) · Caja (acciones, Tabla de movimientos, panel de efectivo esperado) · Cierre (pasos con Switch, Tabla de denominaciones, panel contado/esperado/diferencia) · Menú (Switch Productos/Grupos/Ingredientes/Modificadores, Tabla con Interruptor, panel de edición) · Reportes (Switch de rango, barras, Tablas, CSV) · Usuarios (Tabla de personas, matriz de permisos) · Impresora/Ajustes (Switch de secciones, Filas con Interruptor, VistaTicket de la comanda).

## Cómo se aplica B fuera de Orden

- La barra superior lleva las pestañas de cuentas en Orden, Opciones y Cobro; en el resto, título y acciones (la pantalla los manda con `<EncabezadoPantalla>`, que se dibuja en la barra).
- Subsecciones (Ventas/Devoluciones, Menú, Caja, Usuarios/Roles, Ajustes) como Switch en la barra o en la cabecera del contenido, nunca como pestañas subrayadas.
- Contenido en Paneles blancos de radio 18 sobre `fondo`; tabla a la izquierda y panel de detalle de 340–400 px a la derecha cuando hay selección (Ventas, Menú, Caja).
- Formularios en Filas dentro de Panel, con Campo de 48 px y botones de 48–52 px; acciones principales ≥ 52 px; toques ≥ 44 px.
- Diálogos (Hoja) blancos de radio 18 sobre velo; botón de confirmar negro, o verde pantano si confirma un pago.
