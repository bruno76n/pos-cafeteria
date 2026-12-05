# 04 · Plan de trabajo

Recorre las tareas **en orden**. Marca `- [x]` al terminar (con el ciclo de `CLAUDE.md`) o `- [~]` si está bloqueada (motivo en la bitácora). El orden está pensado para que, si la noche no alcanza, lo que quede hecho sea lo más importante: vender, cobrar, imprimir y cuadrar la caja.

Cada tarea incluye su criterio de terminado después de "→".

## Fase 0: Preparación del proyecto

- [x] 0.1 Verifica el entorno: `node -v` (≥ 22) y `git --version`. Anota versiones en la bitácora. → Anotado.
- [x] 0.2 `git init` si no existe. `.gitignore` con `node_modules`, `dist`, `coverage`, `playwright-report`, `test-results`, `.pglite`, `.vercel`, `*.log`, `.env*.local`, `.claude/.hook-estado`, `.claude/DETENER`. Primer commit con los docs. → `git log` muestra el commit.
- [x] 0.3 Proyecto Vite + React + TypeScript armado a mano (sin asistentes): `package.json`, `index.html` (lang `es-MX`), `vite.config.ts`, `tsconfig*.json` (strict, que incluya `src/`, `servidor/`, `api/` y `scripts/`), `src/main.tsx`, `src/App.tsx`, alias `@/` → `src/`. → `npm run dev` sirve una página.
- [x] 0.4 Tailwind CSS v4 (`@tailwindcss/vite`), tokens de `docs/03-interfaz.md` en `src/estilos/global.css` y fuente autoalojada. → Página de prueba con los colores y la fuente.
- [x] 0.5 ESLint (typescript-eslint, react-hooks) + Prettier. Scripts `lint`, `typecheck`, `format`. → Los tres corren sin errores.
- [x] 0.6 Vitest (entornos `jsdom` para la app y `node` para el servidor) con una prueba trivial de cada uno. Script `test`. → `npm test` pasa.
- [x] 0.7 Servidor mínimo: `servidor/app.ts` (Hono con `GET /api/salud`), `servidor/db/cliente.ts` (PGlite si no hay `DATABASE_URL`, Neon HTTP si hay), `drizzle.config.ts`, `scripts/dev-api.ts` (@hono/node-server en 8787 + PGlite en `./.pglite`), proxy de `/api` en Vite, `.env.development` y `.env.example`. Script `dev` con `concurrently`. → Con `npm run dev`, `http://localhost:5173/api/salud` responde `{ ok: true }`.
- [x] 0.8 `api/[[...ruta]].ts` con el adaptador de Hono para Vercel y `vercel.json` (`docs/02-arquitectura.md` §12). → Compila (no se despliega).
- [x] 0.9 Playwright con Chromium (`npx playwright install chromium`), viewport 1280×800, `webServer` que levanta la API con una base PGlite nueva en carpeta temporal + Vite; una prueba que abre la app y consulta `/api/salud`. Script `test:e2e`. → `npm run test:e2e` pasa.
- [x] 0.10 Scripts `seed` (vacío por ahora), `db:generar`, `db:migrar`, `build`, `preview`. → `npm run build` y `npm test` pasan. Commit.

## Fase 1: Dominio, datos y sincronización

- [x] 1.1 `dominio/dinero.ts`: centavos, redondeo, formato MXN, lectura de captura ("12.5" → 1250). → Pruebas.
- [x] 1.2 `dominio/tipos.ts` y `dominio/esquemas.ts` (Zod) para todas las entidades de `docs/02-arquitectura.md` §5. → Pruebas con documentos válidos e inválidos.
- [x] 1.3 `dominio/fechas.ts`: `diaLocal()` en America/Mexico_City, inicio y fin de día, rangos Hoy/Ayer/Esta semana/Este mes, formato `dd/mm/aaaa HH:mm`. → Pruebas, incluido el cruce de medianoche UTC.
- [x] 1.4 `dominio/modificadores.ts`: opciones por defecto, validación (obligatorio, mín., máx.), precio unitario, resumen legible. → Pruebas (caso J).
- [x] 1.5 `dominio/carrito.ts`: agregar con fusión de líneas idénticas, cantidad, eliminar, nota, cliente, descuento (% y monto, tope), totales con IVA incluido y no incluido. → Pruebas (casos A, B, C, G).
- [x] 1.6 `dominio/cobro.ts`: pagos combinados, pendiente, cambio, validaciones (un pago por método, solo efectivo excede). → Pruebas (casos D, E, F).
- [x] 1.7 `dominio/caja.ts` y `dominio/devoluciones.ts`: resumen de turno, efectivo esperado, diferencia, reembolso proporcional. → Pruebas (casos H, I).
- [x] 1.8 `dominio/folios.ts`, `dominio/permisos.ts` (roles por defecto, `puede`) y `dominio/pin.ts` (hash con sal, Web Crypto). → Pruebas.
- [x] 1.9 `servidor/db/esquema.ts` (Drizzle: todas las tablas de §5 con `rev`, `actualizado_en`, índices y secuencia `rev_global`), primera migración con `db:generar` y `servidor/db/migrar.ts` para PGlite y Neon. → Migración aplicada en PGlite desde cero.
- [x] 1.10 `dominio/reglasServidor.ts` (qué operación se permite en qué tabla, §6) y rutas `POST /api/acceso`, `POST /api/sync/push`, `GET /api/sync/pull` y `GET /api/reportes`, con JWT (`jose`) y bcrypt. → Pruebas de API con PGlite en memoria (casos de §11).
- [x] 1.11 `scripts/seed.ts` (idempotente) y `scripts/crear-cuenta.ts`: cuenta `caja@demo.test`/`demo1234`, configuración (armada con `negocio` y `configInicial` del JSON más los roles por defecto de `dominio/permisos.ts`), usuarios demo con PIN, categorías, grupos y productos de `seed/menu-demo.json`. → `npm run seed` dos veces seguidas sin duplicar nada.
- [x] 1.12 `src/datos/bd.ts` (Dexie con las mismas tablas + `outbox`, `meta`, `erroresSync`), `escrituras.ts` (registro + outbox en una transacción) y hooks de consulta con `useLiveQuery`. → Pruebas con `fake-indexeddb`.
- [x] 1.13 `src/datos/sync.ts`: push por lotes con reintentos y espera creciente; manejo de `aplicada`, `duplicada` y `rechazada`; 401 sin perder la outbox; pull paginado por `rev` que no pisa registros pendientes; alcance de 35 días y limpieza diaria. `estadoSync.ts` y `erroresSync.ts`. → Pruebas contra un servidor simulado (red caída, 5xx, 401, rechazo, duplicado, orden).
- [x] 1.14 Prueba de integración: la app (Dexie con `fake-indexeddb`) sincroniza contra la API real con PGlite: crear venta local → push → otro "dispositivo" hace pull y la recibe. → Pasa.

## Fase 2: Acceso y estructura

- [x] 2.1 Shell: barra superior (negocio, dispositivo, conexión, usuario), riel lateral con las secciones permitidas, pestañas de subsección y rutas con guardas (`docs/02-arquitectura.md` §3). → Navegación completa con pantallas vacías.
- [x] 2.2 Pantalla de acceso (correo y contraseña contra `/api/acceso`, token guardado en Dexie) con errores claros, incluido el de primer inicio sin internet y el de sesión expirada. → Entra con la cuenta demo; tras recargar sin red sigue dentro.
- [x] 2.3 Configuración del dispositivo: nombre, tipo, prefijo único; guarda en Dexie y se sincroniza; inicializa el contador de folios con lo que haya en el servidor. → Persiste tras recargar.
- [x] 2.4 Asistente inicial cuando no existe configuración (ni local ni en el servidor tras el primer pull): nombre del negocio, Administrador con PIN y "Cargar menú de ejemplo" (JSON empaquetado, sin usuarios demo). → Probado con una base vacía.
- [x] 2.5 Bloqueo con PIN (teclado propio, espera tras 5 fallos), cambiar usuario, bloquear, bloqueo automático por inactividad. → Recargar pide PIN.
- [x] 2.6 `RequierePermiso` y `pedirAutorizacion(permiso)`. → Probado con un cajero.
- [x] 2.7 Indicador de conexión y ventas por subir; aviso persistente de errores de sincronización con "Reintentar". → Visible sin conexión.
- [x] 2.8 e2e: acceso + PIN + cambio de usuario; el cajero no ve Reportes ni Configuración. → Pasa.

## Fase 3: Abrir caja y nueva venta

- [x] 3.1 Abrir caja (fondo inicial, un turno abierto por dispositivo) y bloqueo de la venta sin caja abierta. → El turno llega a la base tras el push.
- [x] 3.2 Nueva venta: pestañas de categoría, cuadrícula de productos, no disponibles apagados, buscador sin acentos. → Según `docs/03-interfaz.md`.
- [x] 3.3 Hoja de personalización: opciones por defecto, validación, nota, cantidad, precio en el botón. → Caso J en la UI.
- [x] 3.4 Carrito: líneas, + / −, eliminar, editar línea, nota, "Para:", vaciar con confirmación, guardado local. → Sobrevive a recargar.
- [x] 3.5 Descuento a la venta con permiso o autorización y tope de configuración. → Probado con cajero y encargado.
- [x] 3.6 Totales con IVA según configuración. → Coinciden con el caso B.
- [x] 3.7 e2e: abrir caja, armar venta con modificadores y descuento, recargar y el carrito sigue. → Pasa.

## Fase 4: Cobro

- [x] 4.1 Capa de cobro: total, pagos, pendiente, métodos activos, "Volver a la venta". → Navegación sin perder el carrito.
- [x] 4.2 Efectivo: exacto, billetes rápidos, teclado numérico, cambio. → Caso D.
- [x] 4.3 Tarjeta y transferencia (datos bancarios, referencia, confirmación). → Según `docs/01-especificacion.md` §5.3.
- [x] 4.4 Pago combinado y total en cero. → Casos E, F y G.
- [x] 4.5 Confirmar: folio y venta en la misma transacción de Dexie (con su operación en la outbox), copia completa del carrito; vuelta a Nueva venta con el resultado (cambio grande). → La venta llega a la base con folio correcto.
- [x] 4.6 e2e: presupuesto de toques (`docs/01-especificacion.md` §7), efectivo con cambio y pago combinado. → Pasa.

## Fase 5: Ticket e impresión

- [x] 5.1 `impresion/ticket.ts`: `TicketDocumento`, `construirTicketVenta` y `construirTicketCorte` (32 y 48 columnas, reimpresión, cancelada). → Pruebas de snapshot.
- [x] 5.2 Vista previa HTML e impresión por navegador (58 y 80 mm). → Se ve como el ejemplo de `docs/01-especificacion.md` §5.4.
- [x] 5.3 `impresion/escpos.ts` con `@point-of-sale/receipt-printer-encoder`: acentos, logo, QR opcional, corte. → Pruebas de los bytes clave.
- [x] 5.4 Drivers USB y Bluetooth con detección, conectar, reconectar, imprimir y errores claros. → Compila y se ofrece solo donde hay soporte. Anota "Probar con impresora real".
- [x] 5.5 Configuración de impresora por dispositivo, "Imprimir prueba" e impresión automática al cobrar. → Con el driver de navegador funciona de punta a punta.
- [x] 5.6 Ticket digital: compartir el texto (Web Share; si no hay, copiar o abrir WhatsApp). → Botón en el resultado de la venta y en el detalle.

## Fase 6: Caja completa

- [x] 6.1 Caja actual: resumen en vivo; efectivo esperado solo con `verReportes`. → Coincide con `dominio/caja.ts`.
- [x] 6.2 Movimientos: entradas, retiros y gastos con categoría; anular. → Suman o restan correctamente.
- [x] 6.3 Cerrar caja: conteo por denominaciones o total, corte ciego, diferencia, nota, resumen guardado. → Turno cerrado con `resumen`.
- [x] 6.4 Imprimir corte. → Vista previa correcta.
- [x] 6.5 Cortes de caja: historial y detalle con reimpresión. → Lista los cortes.
- [x] 6.6 e2e: abrir, vender, registrar gasto, cerrar con faltante; el corte muestra la diferencia correcta. → Pasa.

## Fase 7: Menú

- [x] 7.1 Categorías: crear, editar (nombre y color), orden, activar/desactivar, eliminar solo sin productos. → Cambios visibles al instante en Nueva venta.
- [x] 7.2 Grupos de modificadores: CRUD con opciones, precio extra, por defecto, disponible, tipo, obligatorio, mín./máx. → Se reflejan en la hoja de personalización.
- [x] 7.3 Productos: lista con filtros, crear/editar (imagen comprimida, precio solo con `modificarPrecios`, grupos en orden), disponible, orden, eliminar. → Según `docs/01-especificacion.md` §5.5.
- [x] 7.4 e2e: crear categoría y producto con modificadores y venderlo. → Pasa.

## Fase 8: Historial, cancelaciones y devoluciones

- [x] 8.1 Historial con filtros (fechas, método, cajero, estado, folio) e insignias de estado y "Por subir". → Según `docs/03-interfaz.md`.
- [x] 8.2 Detalle con vista del ticket, reimprimir (marca de reimpresión) y compartir. → Funciona.
- [x] 8.3 Cancelar venta (turno abierto, motivo, permiso o autorización). → La venta deja de contar en la caja.
- [x] 8.4 Devolución total o parcial (reembolso proporcional, método, turno) y lista de Devoluciones. → Caso I; el efectivo esperado se ajusta.
- [x] 8.5 e2e: cancelar y devolver. → Pasa.

## Fase 9: Usuarios y permisos

- [x] 9.1 Usuarios: crear, editar, rol, PIN único con confirmación, activar/desactivar, protección del último Administrador. → Reglas de `docs/01-especificacion.md` §5.11.
- [x] 9.2 Roles y permisos: matriz editable para Encargado y Cajero. → Cambios efectivos de inmediato.
- [x] 9.3 e2e: quitar un permiso al cajero y comprobar que pide autorización. → Pasa.

## Fase 10: Configuración

- [x] 10.1 Negocio (logo comprimido, datos, categorías de gasto). → Se ven en el ticket.
- [x] 10.2 Impuestos y descuentos. → Totales y ticket cambian según la configuración.
- [x] 10.3 Pagos (métodos, cuentas bancarias, referencia obligatoria). → Se reflejan en el cobro.
- [x] 10.4 Ticket (ancho, campos visibles, mensaje, imprimir al cobrar) con vista previa en vivo. → Funciona.
- [x] 10.5 Dispositivo (nombre, prefijo, tipo, bloqueo automático, estado del almacenamiento persistente). → Funciona.

## Fase 11: Inicio y reportes

- [x] 11.1 Inicio según permisos (`docs/01-especificacion.md` §5.1). → Cifras correctas en vivo.
- [x] 11.2 Reportes: selector de rango y pestaña Resumen con barras por hora o día. → Cifras correctas.
- [x] 11.3 Pestañas Productos, Categorías, Cajeros y Cortes. → Cifras correctas.
- [x] 11.4 Exportar CSV (UTF-8 con BOM). → Abre bien con acentos.
- [x] 11.5 e2e: las cifras de Reportes coinciden con ventas conocidas creadas en la prueba. → Pasa.

## Fase 12: PWA y robustez offline

- [x] 12.1 `vite-plugin-pwa`: manifest, íconos generados desde un SVG propio, precache, aviso de actualización que nunca recarga con el carrito lleno. → `npm run build` genera el service worker.
- [x] 12.2 `navigator.storage.persist()` y su estado en Configuración › Dispositivo. → Visible.
- [x] 12.3 e2e offline: sin red, vender; con red, verificar que la venta llegó a la base. e2e dos dispositivos: lo que vende uno aparece en el otro tras el pull. → Pasan.
- [x] 12.4 e2e PWA: build + preview, cargar, quitar la red, recargar; la app abre y deja vender. → Pasa.
- [x] 12.5 Revisión final de las reglas del servidor, índices del esquema y tamaño de lotes contra el código real; `/api` excluido del service worker. → Pruebas de API pasan.

## Fase 13: Pulido y entrega

- [x] 13.1 Revisión responsive: 1280×800, 1180×820, 1024×768, vertical y celular (Inicio y Reportes). Toma capturas con Playwright y corrige. → Sin desbordes ni textos cortados.
- [x] 13.2 Estados vacíos, de error y de carga con los textos de `docs/03-interfaz.md` §5. → Revisados en todas las pantallas.
- [x] 13.3 Accesibilidad básica: foco visible, contraste, etiquetas, `prefers-reduced-motion`. → Revisado.
- [x] 13.4 `README.md` del repo: requisitos, cómo correr, cuentas y PINs demo, pruebas, despliegue en Neon y Vercel (`docs/02-arquitectura.md` §15) y limitaciones conocidas (permisos por rol solo en la app; depende del reloj del dispositivo; impresión directa solo en Android/Chrome). → Completo.
- [x] 13.5 Resumen final en la bitácora para Bruno. → Escrito.

## Fase 14: Opcionales (solo si todo lo anterior está completo)

- [x] 14.1 QR en el ticket con enlace a un ticket público `/t/:id` (ruta `GET /api/tickets/:id` sin token que solo devuelve esa venta por su UUID, con pruebas).
- [x] 14.2 Marcar un producto como no disponible desde Nueva venta con pulsación larga (requiere `crearProductos`).
- [x] 14.3 Tema oscuro con los mismos tokens.

## Fase 15: Tamaños por producto, ingredientes y crepas

- [x] 15.1 Tamaños por producto (nombre libre y precio, reordenar, quitar, "Copiar tamaños de…"); sin tamaños se usa el precio base. Migración del grupo global "Tamaño" a tamaños de cada producto. → La venta toma el precio del tamaño; "Desde $XX" en la cuadrícula.
- [x] 15.2 Catálogo de ingredientes (Menú › Ingredientes): alta rápida, editar, reordenar, disponible y eliminar; nombre y grupo opcional. → Sincroniza como el resto del catálogo.
- [x] 15.3 Productos que se arman con ingredientes: incluidos por tamaño, precio por ingrediente extra, mínimo/máximo y permitidos (todos o selección por grupo). → Se guarda y valida.
- [x] 15.4 "Opciones adicionales" en el producto: casillas con todos los grupos de extras/modificadores, en orden. → Un extra recién creado se asigna desde el producto.
- [x] 15.5 Venta: hoja Tamaño → Ingredientes → Extras → Nota → Cantidad, contador de extras, máximo y no disponibles; fusión de líneas idénticas; texto de la línea en carrito y ticket. → e2e.
- [x] 15.6 Cálculo en centavos (tamaño o base + extras de ingredientes + modificadores) con los casos obligatorios. → Pruebas unitarias.
- [x] 15.7 Datos: tabla de ingredientes y campos nuevos en servidor, Dexie y sync; migraciones; copia en las ventas sin romper las pasadas; precios solo con `modificarPrecios`. → Pruebas de API y de datos.
- [x] 15.8 Cierre: e2e de crepa y bebida con tamaños, docs, menú de ejemplo con Crepas e ingredientes, sin código muerto. → typecheck, lint, test y e2e.

## Fase 16: Ajustes pedidos por Bruno

- [x] 16.2 Desactivar dispositivos desde otra tablet (el Administrador los ve en Configuración › Dispositivo). → Una tablet desactivada no vende ni abre caja.
- [x] 16.3 Eliminar productos desde la lista (antes solo dentro del producto). → e2e: se quita y queda como lápida en el servidor.
- [x] 16.4 Actualización de la base local sin quedarse en "Cargando": la pestaña vieja suelta la base y la nueva avisa qué hacer. → Mensaje con botón Recargar.
- [x] 16.1 Caja actual y cerrar caja en la misma pantalla, con el efectivo esperado a la vista mientras se cuenta. → e2e de caja.

## Fase 17: Impresora térmica Bluetooth (58-LL) en la tablet Android

- [x] 17.1 Configuración › Impresora por dispositivo (local): Bluetooth propio (Web Bluetooth, trozos de 20 bytes, reconexión al abrir), RawBT y Sistema con la misma interfaz; ancho, densidad, avance, corte, copias e imprimir al cobrar; ESC/POS con avance y corte según la configuración; se quitan USB y las librerías de @point-of-sale para conectar. → Pruebas de bytes, drivers simulados, persistencia y e2e.
- [x] 17.2 Docs de especificación, arquitectura, interfaz y README. → Actualizados.

## Fase 18: Comanda de cocina

- [x] 18.1 "Va a cocina" en el producto (esquema, migración 0005, Dexie v4, sync, formulario, copia en la línea de venta y menú de ejemplo). → Pruebas de esquema y de API.
- [x] 18.2 Comanda como otro TicketDocumento, opciones en Configuración › Ticket con vista previa, dos trabajos al cobrar en el orden configurado, reimpresión y aviso de cancelación. → Snapshot, pruebas de trabajos y errores, e2e.
- [x] 18.3 Docs de especificación, arquitectura e interfaz. → Actualizados.

## Fase 19: Cuenta abierta (cuentas, pedidos y comandas por pedido)

Modelo y decisiones en `docs/01-especificacion.md` §5.2b, `docs/02-arquitectura.md` §5 y §9 y `docs/03-interfaz.md`. `Venta` se conserva como resultado inmutable del cobro; `Cuenta` y `Pedido` la preceden.

- [x] 19.1 Refactors previos: `construirComanda` recibe `DatosComanda` en lugar de `Venta`; `trabajosDeVenta` se divide en `trabajosDePedido` (comanda) y `trabajosDeCobro` (ticket); `armarVenta` recibe líneas, descuento y cliente en lugar del `Carrito`; `confirmarVenta` sale de `NuevaVenta` a `src/datos/`. → Sin cambio de comportamiento: todas las pruebas existentes pasan.
- [x] 19.2 Esquemas, tipos y migración: `esquemaCuenta` y `esquemaPedido`, `cuentaId`/`cuentaNumero`/`cuentaComandas` en la venta y `comanda` en la línea, Dexie v5, tablas de Drizzle (`cuentas_venta`, `pedidos`), columnas nullable en `ventas`, índice único en `cuenta_id` y migración 0006. → Pruebas de esquema y de migración desde cero.
- [x] 19.3 Sync y reglas del servidor: tablas nuevas en todo lo que recorre `TABLAS_SYNC`; qué se inserta y qué campos de la cuenta se actualizan; cuentas abiertas nunca se borran en la limpieza de 35 días ni quedan fuera del pull; el pull ignora tablas desconocidas; doble cobro rechazado con mensaje claro. → Pruebas de reglas, API y sync.
- [x] 19.4 Dominio y escrituras: `src/dominio/cuentas.ts` (numeración, estados, consolidar pedidos, siguiente comanda); `abrirCuenta`, `enviarPedido`, `anularLinea`, `cobrarCuenta` y `cancelarCuenta` en `escrituras.ts`; hooks `useCuentasAbiertas`, `useCuenta` y `usePedidosDeCuenta`. → Pruebas unitarias y de datos locales.
- [x] 19.5 Comanda por pedido: "Cuenta N · Comanda 2", solo las líneas del pedido, comanda de anulación, "Comanda 2 de 3" en reimpresiones y en el ticket final; el orden ticket/comanda queda solo para la venta rápida. → Snapshots.
- [x] 19.6 UI de cuentas: lista de cuentas abiertas, diálogo de nueva cuenta y borrador por cuenta con `cuentaActivaId` en `estado/carrito.ts`. → e2e de la lista.
- [x] 19.7 Enviar a cocina y cobrar: botón en la pantalla de venta, pedidos enviados en el panel, anular línea, cobrar desde la cuenta con `CapaCobro` y venta rápida (decisiones 1 y 2). → e2e y presupuesto de toques.
- [x] 19.8 Cierre de caja con cuentas abiertas (avisa y permite) y contador en Inicio. → e2e.
- [x] 19.9 Reimpresión por pedido, cancelar cuenta abierta (aviso a cocina) y `DetalleVenta` enlazado a su cuenta. → e2e.
- [x] 19.10 Pruebas, docs y bitácora: e2e existentes ajustados, flujo completo, cobrar desde otra tablet, "Para probar a mano". → typecheck, lint, test y e2e completos.

## Fase 20: Errores tras la Fase 19 y limpieza

Dos errores en producción después de las cuentas abiertas y una limpieza de la estructura sin cambiar comportamiento.

- [x] 20.1 "Sin conexión" falso: reproducirlo con una prueba antes de arreglar. Revisar la máquina de estados de `estadoSync` (qué la pone en "sin conexión" y qué la regresa), si un error del servidor (500 en el pull, validación Zod de cuentas/pedidos, tabla inexistente) o un rechazo de la outbox se clasifica como "sin red", si el pull falla por las tablas nuevas o la migración 0006 sin aplicar, y si `/api/salud` queda en la caché del service worker. → Prueba que falla con el comportamiento actual.
- [x] 20.2 Arreglo de raíz: estados separados "Sin conexión" (no hay red), "Error de sincronización" (el servidor respondió con error; detalle para el Administrador y Reintentar) y "En línea"; cualquier push, pull o `/api/salud` exitoso regresa a "En línea"; una tabla que falla en el pull no frena el push ni las demás tablas. Pruebas: 500 en el pull, tabla desconocida, recuperación tras un error, push exitoso con pull fallido. "Para probar a mano": `npm run db:migrar` contra Neon. → Pruebas nuevas pasan.
- [x] 20.3 El ticket no se imprime al cobrar una cuenta: encontrar por qué (trabajosDeCobro, si el handler recibe la venta recién creada o una cuenta sin venta, si se pierde el gesto del usuario que exige Web Bluetooth, si `imprimirAlCobrar` se lee de la configuración correcta). → Causa anotada y prueba que la reproduce.
- [x] 20.4 Pantalla "Cobro listo" a pantalla completa en lugar del resultado actual: encabezado negro (Cobro listo, folio, cuenta y nombre), izquierda "Cambio" en 132 px con Total, Recibido y método; derecha (440 px) estado de impresión, "Imprimir ticket" negro de 84 px, "Compartir" y "Reimprimir comandas" de 68 px y "Nueva venta" con borde negro de 76 px; ningún botón bajo 64 px; se elimina el menú pequeño actual; con `imprimirAlCobrar` imprime solo al entrar y el botón reimprime. → e2e y pruebas pasan.
- [x] 20.5 Panel de la cuenta según el diseño: barra superior de cuentas abiertas (botones de 56 px "7 · Luis" y total, la activa en negro, "+ Nueva cuenta" con borde punteado); encabezado "Cuenta 7 · Luis" con hora y quién la abrió; "Comanda N · en cocina HH:MM" con "Reimprimir"; "Por enviar" con borde negro; abajo "Total de la cuenta", "Enviar a cocina (N)" negro de 64 px y "Cobrar $X" verde de 76 px. `docs/03-interfaz.md` con las dos pantallas. → e2e pasan.
- [x] 20.6 e2e: cobrar una cuenta manda el ticket a la impresora (simulada) al tocar "Imprimir ticket" y también solo si está activado; ningún botón de "Cobro listo" baja de 64 px. → `npm run test:e2e`.
- [x] 20.7 Auditoría de estructura (archivos grandes, duplicados, código de pruebas en producción, `estado/`, código muerto, exports y dependencias sin uso, LEEME.md); la lista de problemas va a la bitácora antes de mover nada. → Lista en la bitácora.
- [x] 20.8 Reorganización en commits pequeños, uno por grupo, con typecheck, lint, test y e2e en verde después de cada uno; sin cambiar comportamiento ni debilitar pruebas; árbol de carpetas actualizado en `docs/02-arquitectura.md`. → Todo en verde.
- [x] 20.9 Cierre: resumen de 10 líneas en la bitácora (causas de los dos errores, qué se reorganizó, qué probar a mano en la tablet). → Escrito.

## Fase 21: Rediseño completo, dirección B (agentes en paralelo)

Interfaz nueva con la dirección B de `docs/diseno/direccion-b.html` (solo la B) y el contenido de las 14 pantallas de `docs/diseno/pantallas-referencia.html` (su aspecto no se usa). Cambia la interfaz, no la lógica: sin tocar negocio, sync, esquemas ni API (salvo el color del grupo del menú), sin dependencias nuevas, sin push ni deploy.

- [x] 21.0a Análisis en `docs/diseno/analisis-b.md` (< 80 líneas): tokens exactos de B, reglas de composición, inventario de componentes y cómo se aplica B fuera de Orden. → Archivo escrito.
- [x] 21.0b Tokens de B en `src/estilos/global.css` (fondo, superficies, bordes, textos, verde pantano, ámbar), paleta por grupo (fondo/texto) que el grupo del menú guarda y sus productos heredan (también en Favoritos), Plus Jakarta Sans autoalojada 400–800 con cifras tabulares, radios 12/16/18. → typecheck, lint, test y e2e.
- [x] 21.0c Componentes compartidos en `src/componentes/` con pruebas (Shell, PestanaCuenta, BloqueColor, Panel, Boton, Switch, Tabla, Fila, Interruptor, Insignia, TecladoNumerico, Campo, VistaTicket, CuentaPanel), solo props y sin `src/datos/`; página `/componentes` solo en desarrollo. → Pruebas pasan.
- [x] 21.0d Shell aplicado a toda la app (riel de 84 px y barra de 64 px), todas las rutas funcionando con su aspecto viejo. Commit "fase 21.0: base visual B". → typecheck, lint, test y e2e.
- [x] 21.0e Reparto en `docs/diseno/reparto.md`: una fila por agente con pantallas, carpetas permitidas, archivos prohibidos y criterios de aceptación; ningún archivo en dos agentes. → Archivo escrito.
- [x] 21.1 Ocho subagentes en paralelo, cada uno en su worktree y rama `rediseno/<área>` desde el commit de 21.0. → Ocho reportes recibidos.
- [x] 21.2.1 Integrar 1 (Orden y Opciones de producto). → Todo en verde.
- [x] 21.2.2 Integrar 2 (Cobro y Cambio y ticket). → Todo en verde.
- [x] 21.2.3 Integrar 3 (Cuentas abiertas). → Todo en verde.
- [ ] 21.2.4 Integrar 4 (Ventas, detalle y devoluciones). → Todo en verde.
- [ ] 21.2.5 Integrar 5 (Caja, movimientos, cierre y cortes). → Todo en verde.
- [ ] 21.2.6 Integrar 6 (Menú). → Todo en verde.
- [ ] 21.2.7 Integrar 7 (Resumen y Reportes). → Todo en verde.
- [ ] 21.2.8 Integrar 8 (Usuarios, Ajustes, PIN y acceso). → Todo en verde.
- [ ] 21.2.9 Candidatos a compartidos subidos a `src/componentes/` sin duplicados, código y estilos viejos sin uso borrados, e2e al diseño nuevo y presupuesto de 6 toques (Crepa dulce → Grande → 2 ingredientes → Agregar → Cobrar → Exacto). → Todo en verde.
- [ ] 21.3 Revisión final: capturas de las 14 pantallas en `docs/diseno/capturas/final/`, inconsistencias corregidas, verde pantano solo en dinero, color de grupo en cada producto, `docs/03-interfaz.md` con el sistema final y bitácora (una línea por integración y resumen de 10 líneas). → Todo en verde.
