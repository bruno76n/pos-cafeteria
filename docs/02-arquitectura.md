# 02 · Arquitectura

## 1. Decisiones clave (y por qué)

| Decisión | Por qué |
|---|---|
| **Vite + React (SPA)**, no Next.js | No hay SEO. La caja tiene que arrancar sin internet, y una SPA con un solo `index.html` precacheado por el service worker es lo más confiable. |
| **Neon (Postgres)** como base de datos en la nube | Bruno ya lo usa. SQL relacional encaja con ventas, turnos y reportes. |
| **IndexedDB (Dexie) en la tablet como fuente de verdad local** + sincronización propia | Postgres no se puede usar sin conexión desde el navegador. La tablet guarda todo localmente al instante y una cola de salida (outbox) lo sube cuando hay internet. |
| **API propia en Vercel Functions (Hono + Drizzle)** | El navegador nunca habla directo con la base de datos (no se exponen credenciales). La API valida y aplica las reglas de negocio del servidor: nada se borra y las ventas solo cambian ciertos campos. |
| **Cuenta por dispositivo con token + usuarios internos con PIN** | La tablet inicia sesión una vez y guarda un token; los cajeros cambian con PIN, que funciona sin internet. |
| **Vercel** sirve la app y la API | Un solo despliegue: archivos estáticos en `dist/` y funciones en `api/`. |
| **PGlite** (Postgres en WebAssembly) para desarrollo y pruebas | Claude Code puede desarrollar y probar toda la noche sin Docker, sin Java y sin credenciales reales. |
| **Impresión con drivers intercambiables** | La impresora es una térmica de 58 mm por Bluetooth ("58-LL") y la tablet Android con Chrome. Web Bluetooth solo ve impresoras BLE; si es Bluetooth clásico se usa RawBT. En iPad solo hay diálogo del sistema. |

## 2. Dependencias

**App (producción):** `react`, `react-dom`, `react-router`, `dexie`, `dexie-react-hooks`, `zustand`, `zod`, `lucide-react`, `@point-of-sale/receipt-printer-encoder` (Bluetooth y RawBT usan drivers propios, sin librería) y la fuente autoalojada (ver `03-interfaz.md`).

**Servidor (producción):** `hono`, `drizzle-orm`, `@neondatabase/serverless`, `jose` (JWT), `bcryptjs`, `zod`.

**Desarrollo:** `vite`, `@vitejs/plugin-react`, `typescript`, `tailwindcss`, `@tailwindcss/vite`, `vite-plugin-pwa`, `vitest`, `jsdom`, `fake-indexeddb`, `@testing-library/react` (si hace falta), `@playwright/test`, `eslint`, `typescript-eslint`, `eslint-plugin-react-hooks`, `prettier`, `drizzle-kit`, `@electric-sql/pglite`, `@hono/node-server`, `tsx`, `concurrently`.

Usa las versiones estables actuales. **No agregues:** librerías de componentes, React Query, un ORM distinto, date-fns/moment (usa `Intl`), lodash, otro gestor de estado, ni motores de sincronización de terceros.

Para `@point-of-sale/*` y el adaptador de Hono para Vercel consulta la documentación actual (README en `node_modules` o sitio oficial) antes de usarlos.

## 3. Estructura de carpetas

```
/
├── CLAUDE.md  README.md
├── docs/                           # especificación, arquitectura, interfaz, plan y bitácora
├── seed/menu-demo.json             # única fuente del menú de ejemplo (lo carga src/dominio/menuEjemplo.ts)
├── vercel.json                     # reescritura SPA (excepto /api) y caché del service worker
├── drizzle.config.ts
├── drizzle/                        # migraciones SQL generadas por drizzle-kit
├── api/index.ts                    # adaptador: expone servidor/app.ts como Vercel Function
├── servidor/                       # API (Node); puede importar de src/dominio/
│   ├── app.ts                      # app Hono con todas las rutas (y Cache-Control: no-store)
│   ├── auth.ts                     # JWT, middleware, bcrypt
│   ├── rutas/ acceso.ts  sync.ts  reportes.ts  salud.ts  tickets.ts
│   └── db/ esquema.ts  cliente.ts  migrar.ts  registros.ts  errores.ts  basePrueba.ts
├── scripts/
│   ├── dev-api.ts                  # API local con @hono/node-server + PGlite en ./.pglite
│   ├── seed.ts                     # datos demo en la base local (idempotente)
│   ├── crear-cuenta.ts             # crea una cuenta en la base indicada por DATABASE_URL (lo usa Bruno)
│   └── generar-iconos.ts           # íconos PWA desde public/icono.svg (se corre a mano)
├── e2e/                            # Playwright (servidor.ts levanta la API con base nueva; ayudas.ts;
│                                   #   capturas/*.captura.ts: imágenes del diseño con `npm run capturas -- <archivo>`,
│                                   #     una por corrida; final.captura.ts saca las 14 pantallas a docs/diseno/capturas/final/)
├── public/                         # íconos PWA, favicon
└── src/
    ├── main.tsx  App.tsx  rutas.tsx  secciones.ts
    ├── Marco.tsx                   # el Shell conectado a los datos (secciones, cuentas, usuario, avisos)
    ├── estilos/ global.css  tema.ts  paleta.ts  fuentes/
    │                               # tokens de la dirección B, claro/oscuro, colores por grupo, Plus Jakarta Sans
    ├── dominio/                    # lógica pura + pruebas (sin React, sin Dexie, sin red)
    │   ├── esquemas.ts             # índice: reexporta esquemas/
    │   ├── esquemas/ comunes  negocio  menu  caja  ventas  cuentas  sync
    │   ├── dinero.ts  fechas.ts  tipos.ts  texto.ts  orden.ts  menuEjemplo.ts
    │   ├── modificadores.ts  personalizacion.ts  carrito.ts  cobro.ts  caja.ts  historial.ts
    │   ├── devoluciones.ts  folios.ts  cuentas.ts  permisos.ts  pin.ts
    │   └── reportes.ts  csv.ts  reglasServidor.ts  textos.ts  tiempo.ts   # textos: fechas y cantidades para mostrar
    ├── datos/                      # único lugar que toca Dexie y la red
    │   ├── bd.ts                   # esquema Dexie y meta
    │   ├── api.ts                  # cliente HTTP con token
    │   ├── escrituras.ts           # puerta única de escritura (reexporta escrituras/)
    │   ├── escrituras/ base  ventas  cuentas  caja  negocio   # registro + outbox en una transacción
    │   ├── sync.ts                 # motor push/pull
    │   ├── estadoSync.ts  erroresSync.ts
    │   ├── consultas.ts            # hooks con useLiveQuery (también useDispositivoActual, useBaseBloqueada)
    │   ├── impresora.ts            # leer/guardar la impresora de la tablet (meta)
    │   └── sesion.ts  reportes.ts  ticketPublico.ts  almacenamiento.ts
    ├── estado/                     # estado en memoria (Zustand) y hooks sobre él
    │   └── sesion.ts  carrito.ts  autorizacion.ts  inactividad.ts  secciones.ts
    ├── impresion/
    │   ├── ticket.ts  comanda.ts  html.tsx  escpos.ts  configImpresora.ts  usarImpresora.ts
    │   └── drivers/ bluetooth.ts  rawbt.ts  sistema.ts  tipos.ts  index.ts
    ├── componentes/                # UI propia de la dirección B: solo props, sin src/datos/ (salvo AvisosSync,
    │                               #   IndicadorConexion y DialogoAutorizacion); muestrario/ en /componentes (solo dev)
    ├── pruebas/ setup.ts  datosPrueba.ts  dibujar.tsx   # solo para Vitest (dibujar: React en jsdom)
    └── pantallas/
        ├── acceso/  inicio/  venta/  cobro/  cuentas/  ventas/  ticket/
        ├── menu/  caja/  reportes/  usuarios/  configuracion/
        └── venta/usarAccionesVenta.ts  # enviar, anular, cancelar y cobrar (fuera del dibujo)
```

### Rutas de la app

| Ruta | Pantalla |
|---|---|
| `/acceso` | Inicio de sesión de la cuenta |
| `/dispositivo` | Configuración del dispositivo (primera vez) |
| `/bienvenida` | Asistente inicial (sin configuración de negocio) |
| `/bloqueo` | PIN |
| `/inicio` | Resumen |
| `/cuentas` | Cuentas abiertas |
| `/venta` | Orden (las opciones y el cobro son capas dentro de esta ruta) |
| `/ventas`, `/ventas/:id`, `/ventas/devoluciones` | Historial, detalle, devoluciones |
| `/menu/productos`, `/menu/productos/:id`, `/menu/categorias`, `/menu/ingredientes`, `/menu/modificadores` | Menú |
| `/caja` (caja actual y cierre), `/caja/movimientos`, `/caja/cortes`, `/caja/cortes/:id` | Caja (`/caja/cerrar` redirige a `/caja`) |
| `/reportes` | Reportes (pestañas internas) |
| `/usuarios`, `/usuarios/roles` | Usuarios y permisos |
| `/configuracion/negocio`, `/impuestos`, `/pagos`, `/ticket`, `/impresora`, `/dispositivo` | Configuración (Ajustes) |

Guardas, en este orden: sin token → `/acceso`; dispositivo sin configurar → `/dispositivo`; sin configuración de negocio (ni local ni en el servidor) → `/bienvenida`; sin usuario activo → `/bloqueo`; sin permiso → pantalla "No tienes acceso" con opción de cambiar de usuario.

### Rutas de la API (todas bajo `/api`)

| Método y ruta | Qué hace |
|---|---|
| `GET /api/salud` | Responde `{ ok: true }` (lo usa el indicador de conexión) |
| `POST /api/acceso` | `{ correo, contrasena }` → `{ token, cuenta }`. Sin token. |
| `POST /api/sync/push` | Recibe un lote de operaciones de la outbox y responde el resultado de cada una |
| `GET /api/sync/pull?desde=<rev>` | Devuelve lo que cambió en el servidor desde esa revisión |
| `GET /api/reportes?desde=&hasta=` | Datos de un rango para Reportes (cuando el rango rebasa lo que hay en la tablet) |

Todas menos `salud` y `acceso` exigen `Authorization: Bearer <token>`.

## 4. Entornos

| | Base de datos | API | App |
|---|---|---|---|
| Desarrollo y pruebas (lo que usa Claude Code) | PGlite en `./.pglite` (e2e: carpeta temporal nueva por corrida; unitarias: en memoria) | `scripts/dev-api.ts` en el puerto 8787 | Vite en 5173 con proxy de `/api` → 8787 |
| Producción | Neon (`DATABASE_URL`) | Vercel Functions (`api/`) | Vercel (`dist/`) |

- `servidor/db/cliente.ts` elige el driver: si hay `DATABASE_URL`, `drizzle-orm/neon-http` con `@neondatabase/serverless`; si no, `drizzle-orm/pglite`. El resto del código no sabe cuál es.
- Variables del servidor: `DATABASE_URL` (solo producción), `JWT_SECRET` (en desarrollo, un valor fijo de `.env.development`).
- Variables de la app: `VITE_API_URL` (por defecto `/api`).
- `.env.example` con todas las claves vacías; `.env.development` commiteado con valores de desarrollo; `.env*.local` nunca se commitea.
- **Claude Code nunca usa `DATABASE_URL` ni se conecta a Neon.**

## 5. Modelo de datos

Mismas entidades en Postgres (Drizzle, `servidor/db/esquema.ts`) y en la tablet (Dexie, `src/datos/bd.ts`). En Postgres: columnas en snake_case, `id uuid` generado en el dispositivo (`crypto.randomUUID()`), dinero en `integer` (centavos), fechas en `timestamptz`, `dia` como `date`, arreglos y objetos anidados en `jsonb`. Tipos compartidos en `src/dominio/tipos.ts` (camelCase); la API traduce.

Cada tabla sincronizable tiene además:

- `actualizado_en timestamptz`: hora del dispositivo que hizo el último cambio (para "gana el último" en catálogo y configuración).
- `rev bigint not null`: revisión asignada por el servidor en cada inserción o actualización (`nextval('rev_global')`, una secuencia compartida por todas las tablas). Es el cursor del pull.

| Tabla | Contenido |
|---|---|
| `cuentas` | Cuentas que pueden iniciar sesión: `correo`, `hash_contrasena` (bcrypt), `activa`. **No se sincroniza.** |
| `config` | Una fila (`id = 'general'`) con `datos jsonb`: negocio, impuestos, descuentos, pagos, ticket, categorías de gasto, roles |
| `categorias` | Categorías del menú |
| `grupos_modificadores` | Grupos con sus opciones (`opciones jsonb`) |
| `ingredientes` | Catálogo de ingredientes (nombre, grupo opcional, orden, disponible; sin precio) |
| `productos` | Productos (`grupos_ids jsonb`, `tamanos jsonb`, `armado jsonb` o null, `imagen text` con data URL) |
| `usuarios` | Usuarios con PIN (hash) |
| `dispositivos` | Dispositivos, espejo del contador de folios y `activo` (una tablet retirada se desactiva; no se borra) |
| `turnos` | Turnos de caja (abiertos y cerrados, con `resumen jsonb`) |
| `movimientos` | Entradas, retiros y gastos |
| `ventas` | Ventas (inmutables salvo estado); `lineas`, `pagos`, `descuento`, `iva`, `cancelacion` en `jsonb`; índice único en `folio`; `cuenta_id` y `cuenta_numero` (nulos en las ventas anteriores a las cuentas) con índice único en `cuenta_id` (una cuenta, una venta; los nulos no chocan) |
| `cuentas_venta` | Cuentas abiertas, cobradas y canceladas (§9). Se llama así porque `cuentas` ya es la tabla de inicio de sesión. Solo cambian `estado`, `nombre`, `venta_id` y `cancelacion` |
| `pedidos` | Cada envío a cocina de una cuenta (`lineas` en `jsonb`). Solo se insertan |
| `devoluciones` | Devoluciones |

Índices: `cuentas_venta(estado)`, `cuentas_venta(dia)`, `pedidos(cuenta_id)`, `ventas(fecha)`, `ventas(turno_id)`, `movimientos(turno_id)`, `devoluciones(fecha)`, `turnos(dispositivo_id, estado)` y `rev` en cada tabla.

```ts
type Centavos = number;                       // entero
type Permiso = 'vender' | 'aplicarDescuentos' | 'cancelarVentas' | 'modificarPrecios'
  | 'crearProductos' | 'abrirCaja' | 'cerrarCaja' | 'verReportes' | 'registrarGastos';
type Rol = 'admin' | 'encargado' | 'cajero';
type MetodoPago = 'efectivo' | 'tarjeta' | 'transferencia';
type Fecha = string;                          // ISO 8601 con zona, p. ej. '2026-09-19T14:42:10.123Z'
interface RefUsuario { id: string; nombre: string }

interface ConfigGeneral {
  negocio: { nombre: string; logo: string | null; direccion: string; telefono: string; rfc: string };
  ventas: { preciosIncluyenIVA: boolean; tasaIVA: number; mostrarDesgloseIVA: boolean;
            descuentosPermitidos: boolean; descuentoMaximoPorcentaje: number };
  pagos: { tarjeta: boolean; transferencia: boolean; referenciaTransferenciaObligatoria: boolean;
           cuentas: { id: string; banco: string; titular: string; clabe: string; cuenta: string; alias: string }[] };
  ticket: { mostrarLogo: boolean; mostrarDireccion: boolean; mostrarTelefono: boolean;
            mostrarRFC: boolean; mostrarCajero: boolean; mensajeFinal: string; mostrarQR?: boolean;
            comanda?: { imprimir: boolean; orden: 'cocina' | 'cliente'; copias: number } };  // sin él: sí, cocina primero, 1
            // El ancho del papel e "imprimir al cobrar" son de cada dispositivo (§10, ConfigImpresora).
  gastos: { categorias: string[] };
  roles: Record<'encargado' | 'cajero', Record<Permiso, boolean>>;
  zonaHoraria: string;                        // 'America/Mexico_City'
}

interface Categoria { id: string; nombre: string; color: string; orden: number; activa: boolean }

interface GrupoModificadores {
  id: string; nombre: string; tipo: 'unico' | 'multiple'; obligatorio: boolean;
  min: number; max: number; orden: number;
  opciones: { id: string; nombre: string; precioExtra: Centavos; porDefecto: boolean; disponible: boolean }[];
}

interface Ingrediente { id: string; nombre: string; grupo: string | null; orden: number; disponible: boolean }

interface Producto {
  id: string; nombre: string; descripcion: string; categoriaId: string;
  precio: Centavos;                           // precio base (se usa solo si no hay tamaños)
  imagen: string | null;                      // data URL WebP 256×256
  disponible: boolean; orden: number; gruposIds: string[];
  tamanos: { id: string; nombre: string; precio: Centavos; incluidos: number }[];  // el primero viene elegido
  armado: {                                   // null = no se arma con ingredientes
    incluidos: number;                        // sin tamaños (con tamaños, cada tamaño trae los suyos)
    precioExtra: Centavos; min: number; max: number | null;   // max null = sin límite
    permitidos: string[] | null;              // ids de ingredientes; null = todos
  } | null;
  vaACocina: boolean;                         // sale en la comanda de cocina (por defecto true)
}

interface Usuario { id: string; nombre: string; rol: Rol; pinHash: string; pinSal: string; activo: boolean }

interface Dispositivo {
  id: string; nombre: string; tipo: 'caja' | 'consulta'; prefijo: string | null;
  ultimoFolio: number; activo: boolean;
}

interface Turno {
  id: string; dispositivoId: string; dispositivoNombre: string; estado: 'abierto' | 'cerrado';
  abiertoPor: RefUsuario; abiertoEn: Fecha; dia: string; fondoInicial: Centavos;
  cerradoPor?: RefUsuario; cerradoEn?: Fecha; efectivoContado?: Centavos;
  conteo?: Record<string, number>;            // denominación → piezas
  resumen?: ResumenTurno; nota?: string;
}

interface Movimiento {
  id: string; turnoId: string; dispositivoId: string; tipo: 'entrada' | 'retiro' | 'gasto';
  categoria: string | null; concepto: string; monto: Centavos; usuario: RefUsuario;
  fecha: Fecha; dia: string; anulado: boolean; anuladoPor?: RefUsuario; anuladoEn?: Fecha;
}

interface LineaVenta {
  id: string; productoId: string; nombre: string; categoriaId: string; categoriaNombre: string;
  precioBase: Centavos;                       // precio del tamaño elegido o precio base
  tamano?: { nombre: string; precio: Centavos };  // ausente en ventas anteriores a los tamaños
  ingredientes?: { nombres: string[]; incluidos: number; extras: number; precioExtra: Centavos };
  modificadores: { grupo: string; opcion: string; precioExtra: Centavos }[];
  precioUnitario: Centavos; cantidad: number; nota: string | null; importe: Centavos;
  vaACocina?: boolean;                        // copia del producto; ausente en ventas anteriores = true
  comanda?: number;                           // número de comanda (pedido) de donde viene; solo en ventas con cuenta
}

interface Venta {
  id: string; folio: string; folioNumero: number; dispositivoId: string; dispositivoNombre: string;
  turnoId: string; fecha: Fecha; dia: string; cajero: RefUsuario; cliente: string | null;
  lineas: LineaVenta[]; subtotal: Centavos;
  descuento: { tipo: 'porcentaje' | 'monto'; valor: number; importe: Centavos;
               motivo: string | null; autorizadoPor: RefUsuario | null } | null;
  iva: { tasa: number; incluido: boolean; base: Centavos; monto: Centavos };
  total: Centavos;
  pagos: { metodo: MetodoPago; monto: Centavos; recibido?: Centavos; referencia?: string; cuentaId?: string }[];
  cambio: Centavos;
  estado: 'pagada' | 'cancelada' | 'devuelta_parcial' | 'devuelta'; devuelto: Centavos;
  cancelacion: { motivo: string; usuario: RefUsuario; autorizadoPor: RefUsuario | null; fecha: Fecha } | null;
  cuentaId?: string; cuentaNumero?: number;   // ausentes en las ventas anteriores a las cuentas (venta directa)
  cuentaComandas?: number;                    // pedidos que tuvo la cuenta (para "Comanda 2 de 3" en el ticket)
}

// La cuenta cambia solo en estado, nombre, ventaId y cancelacion. Su turnoId es el de apertura;
// el de la venta es el de quien cobra.
interface Cuenta {
  id: string; dispositivoId: string; dispositivoNombre: string; turnoId: string;
  dia: string; numero: number;                // numero reinicia cada día por dispositivo
  nombre: string | null; estado: 'abierta' | 'cobrada' | 'cancelada'; ventaId: string | null;
  cancelacion: { motivo: string; usuario: RefUsuario; autorizadoPor: RefUsuario | null; fecha: Fecha } | null;
  abiertaPor: RefUsuario; fecha: Fecha;
}

// Solo se inserta. Una anulación lleva las líneas quitadas con el MISMO id que la línea original.
interface Pedido {
  id: string; cuentaId: string; numero: number; tipo: 'normal' | 'anulacion';
  lineas: LineaVenta[]; enviadoPor: RefUsuario; autorizadoPor: RefUsuario | null;
  fecha: Fecha; dia: string;
}

interface Devolucion {
  id: string; ventaId: string; folioVenta: string; turnoId: string | null; dispositivoId: string;
  lineas: { lineaId: string; cantidad: number; importe: Centavos }[]; monto: Centavos;
  metodo: MetodoPago; motivo: string; usuario: RefUsuario; autorizadoPor: RefUsuario | null;
  fecha: Fecha; dia: string;
}
```

`ResumenTurno` lo defines en `src/dominio/caja.ts`: totales por método, ventas, cancelaciones, devoluciones, entradas, retiros, gastos (total y por categoría), efectivo esperado, contado, diferencia, y ventas por producto, categoría y cajero. Se calcula con funciones puras y se guarda al cerrar.

Todo se valida con esquemas Zod (`src/dominio/esquemas.ts`), que usan igual la app y la API. Los campos agregados después (`tamanos`, `armado`, `tamano.incluidos`, `vaACocina`) tienen valor por defecto en el esquema, así que un producto guardado por una versión anterior sigue siendo válido; Dexie v2 y v4 los rellenan en la tablet al actualizar la base (migración 0005 en Postgres: `va_a_cocina` con default true).

La personalización (tamaño, ingredientes y modificadores), su validación y el precio unitario viven en `src/dominio/personalizacion.ts`. La línea del carrito guarda además lo elegido (`tamanoId`, `ingredientesIds`, `seleccion`) para poder editarla; eso no pasa a la venta.

Migraciones: `0006_cuentas` crea `cuentas_venta` y `pedidos` y agrega `cuenta_id`, `cuenta_numero` y `cuenta_comandas` (nulos) a `ventas`, con el índice único sobre `cuenta_id`; Dexie v5 crea `cuentasVenta` y `pedidos` y mueve el carrito guardado a `borradores`. `0001_tamanos` agrega `productos.tamanos` y convierte un grupo global "Tamaño" (si existe) en tamaños de cada producto que lo usaba (precio base + precio extra; la opción por defecto primero), lo quita de `grupos_ids` y lo marca borrado, subiendo `rev` para que llegue a las tablets. `0002_ingredientes` crea la tabla y `0003_armado` agrega `productos.armado`.

## 6. Estrategia offline y sincronización

### Local primero

- **Dexie** guarda en IndexedDB todas las tablas sincronizables más `outbox` (cola de salida), `meta` (cursor de pull, token, datos del dispositivo) y `erroresSync`.
- **Toda escritura** pasa por `src/datos/escrituras.ts`: en **una sola transacción de Dexie** guarda el registro y agrega su operación a la outbox. La UI se actualiza al instante y nada depende de la red.
- **Toda lectura** de pantalla usa `useLiveQuery` (dexie-react-hooks) sobre Dexie. Nunca se espera a la red para mostrar algo, salvo Reportes de rangos que no están en la tablet (ver §6.5).
- Al arrancar, pide `navigator.storage.persist()` y guarda el resultado para mostrarlo en Configuración › Dispositivo.

### Operaciones de la outbox

`{ id, tabla, tipo: 'crear' | 'actualizar', registroId, datos, creadaEn, intentos, ultimoError }`. El `id` de la operación es un UUID: el servidor lo usa para que reenviar la misma operación no tenga efecto doble.

### Push (subir)

- Se dispara 1 segundo después de cada escritura, cada 15 segundos con conexión y con el evento `online`.
- Envía las operaciones en orden de creación, en lotes de hasta 100, a `POST /api/sync/push`. Solo un push a la vez.
- El servidor responde por operación: `aplicada`, `duplicada` (ya se había aplicado; cuenta como éxito) o `rechazada` con motivo. Las aplicadas y duplicadas salen de la outbox. Las rechazadas pasan a `erroresSync` y salen de la outbox (no se reintentan solas para no bloquear la cola).
- Error de red o 5xx: se deja todo en la outbox y se reintenta con espera creciente (5 s, 15 s, 30 s, 60 s máximo).
- 401: el token ya no sirve; se muestra "La sesión de este dispositivo expiró. Vuelve a iniciar sesión." **sin borrar la outbox**, y al volver a entrar se sigue subiendo.

### Reglas del servidor al aplicar operaciones

Viven en `src/dominio/reglasServidor.ts` (funciones puras, con pruebas) y las usa `servidor/rutas/sync.ts`:

- **ventas, movimientos, devoluciones, turnos, pedidos, cuentas_venta:** `crear` = `INSERT ... ON CONFLICT (id) DO NOTHING`. Nunca se borran.
- **pedidos:** solo `crear`; cualquier `actualizar` se rechaza. Dos tablets agregando a la misma cuenta insertan filas distintas y no se pisan.
- **cuentas_venta `actualizar`:** solo `estado`, `nombre`, `venta_id`, `cancelacion`, y solo mientras en el servidor la cuenta siga `abierta` (así una cuenta cobrada no vuelve a abrirse ni se cancela después).
- **Doble cobro:** el índice único de `ventas.cuenta_id` rechaza la segunda venta de la misma cuenta; la API responde `rechazada` con "Esta cuenta ya se cobró en otro dispositivo." (queda en `erroresSync` del dispositivo que perdió).
- **ventas `actualizar`:** solo `estado`, `cancelacion`, `devuelto`. Cualquier otro campo se rechaza.
- **movimientos `actualizar`:** solo `anulado`, `anulado_por`, `anulado_en`.
- **turnos `actualizar`:** solo si en el servidor sigue `abierto`.
- **config, categorías, grupos, ingredientes, productos, usuarios, dispositivos:** `crear`/`actualizar` como upsert; gana el `actualizado_en` más reciente (si el servidor tiene uno más nuevo, responde `duplicada` y el pull traerá la versión ganadora). Se permite borrar categorías, grupos, ingredientes y productos (`tipo: 'borrar'`, lápida con `borrado = true`), porque las ventas guardan copia.
- Validación con Zod. **Poco estricta a propósito en `crear` de ventas**: rechazar una venta al sincronizar es peor que aceptar un dato raro.
- Cada inserción o actualización asigna `rev = nextval('rev_global')`.
- Sin transacciones interactivas (el driver HTTP de Neon no las soporta): cada operación es una sentencia idempotente. Si hace falta agrupar, `db.batch()`.

### Pull (bajar)

- Cada 15 segundos con conexión, al volver `online`, al enfocar la ventana y justo después de un push.
- `GET /api/sync/pull?desde=<rev>` devuelve las filas con `rev` mayor, de todas las tablas, ordenadas por `rev`, máximo 500 por página, más el `rev` más alto enviado. Se pide la siguiente página hasta vaciar.
- Alcance: catálogo, configuración, usuarios y dispositivos completos; ventas, movimientos, devoluciones, turnos, cuentas y pedidos **solo de los últimos 35 días** (el primer pull de un dispositivo nuevo también se limita a ese rango). Excepciones: los turnos abiertos y las **cuentas abiertas** llegan siempre, y los pedidos de una cuenta que llega. Una tabla que la app no conoce (versión vieja) se ignora sin fallar.
- Se aplica en Dexie con `bulkPut`, **excepto** registros que tengan operaciones pendientes en la outbox (lo local gana hasta que se sube).
- Una vez al día, borra de Dexie ventas, movimientos, devoluciones, turnos cerrados, cuentas no abiertas (con sus pedidos) con más de 35 días que no estén en la outbox. Las cuentas abiertas nunca se borran.

### Reportes de rangos grandes

Si el rango pedido cabe en los 35 días locales, Reportes calcula con los datos de Dexie (sirve sin conexión). Si no, con conexión llama `GET /api/reportes`, que devuelve las filas del rango y la app calcula con **las mismas funciones puras** de `src/dominio/reportes.ts`. Sin conexión y fuera de rango: "Sin conexión: solo están disponibles los últimos 35 días."

### Indicador de sincronización

`estadoSync` guarda `sinRed` y un error por dirección (`errores.push` y `errores.pull`), y de ahí sale el estado:

| Estado | Cuándo | Lo quita |
|---|---|---|
| "Sin conexión" | Una petición no tuvo respuesta (sin red o timeout: `ErrorApi` tipo `red`) o el navegador avisó `offline` | Cualquier respuesta exitosa: push, pull o `GET /api/salud` |
| "Error de sincronización" | El servidor respondió 5xx, 408 o 429 (tipo `servidor`), una respuesta incompleta, un error al guardar el pull en Dexie o `errores` en el pull | El siguiente éxito de esa misma dirección (un push exitoso no esconde un pull que sigue fallando) |
| "En línea" | Ninguno de los dos | – |

Push y pull llevan **esperas crecientes separadas**: un pull que falla no retrasa la subida de las ventas. `sincronizar` baja aunque el push esté en espera o el servidor lo rechace; solo se salta el pull si el push no tuvo respuesta. Con "Sin conexión", antes de reintentar se pregunta a `GET /api/salud` (5 s, sin sesión): si responde, se sincroniza de inmediato. El evento `online` dispara una sincronización forzada, pero no pone "En línea" por sí solo. Tras un 5xx en un lote de varias operaciones se manda una por una (como tras un 400) para que lo anterior a la operación que falla sí suba.

El pull tolera una tabla que el servidor no puede leer: las demás bajan y la respuesta trae `errores: [{ tabla, mensaje }]`. Las filas de esa tabla no se brincan: la página se corta antes de su primera fila pendiente para que el cursor no la pase. Una tabla que no existe no tiene filas y no corta nada. Si el error de Postgres es de tabla o columna inexistente (42P01, 42703), el mensaje es "Falta aplicar las migraciones en el servidor (npm run db:migrar)." (también en el 500 de cualquier ruta). Todas las respuestas de `/api` llevan `Cache-Control: no-store` y el cliente pide con `cache: 'no-store'`.

En el indicador, N = ventas con operaciones en la outbox. Las ventas con operación pendiente llevan la insignia "Por subir" en el historial.

## 7. Cuenta, dispositivo y PIN

- **Cuenta:** `POST /api/acceso` verifica el correo y la contraseña (bcrypt) contra `cuentas` y regresa un JWT (`jose`, HS256, `JWT_SECRET`, vigencia de 1 año) con el `id` de la cuenta. La tablet guarda el token en Dexie (`meta`). El middleware revisa firma, vigencia y que la cuenta siga `activa` (desactivarla corta el acceso de sus dispositivos). Tras 5 intentos fallidos desde la misma IP, esperar 1 minuto.
- Las cuentas **no se crean desde la app**: en desarrollo las crea el seed; en producción, Bruno con `npm run crear-cuenta -- correo contraseña`.
- **Dispositivo:** `id` generado una vez, guardado en Dexie junto con nombre, tipo, prefijo y contador de folios. Se sincroniza como cualquier otra tabla. La impresora de la tablet es aparte y local (`meta.impresora`, §10): no se sincroniza.
- **PIN:** `hash = SHA-256(sal + ':' + pin)` en hexadecimal, con `sal` aleatoria de 16 bytes por usuario (Web Crypto). Se valida localmente contra cada usuario activo, sin red. Al guardar, verifica que el PIN no coincida con el de otro usuario.
- **Sesión** (Zustand, en memoria): usuario activo, última actividad, temporizador de bloqueo. Recargar pide PIN de nuevo.
- Los permisos por rol (Cajero/Encargado) se aplican en la app, no en la API: el token es del dispositivo, no de la persona. Es aceptable para este POS provisional y queda documentado en el README.

## 8. Permisos

`src/dominio/permisos.ts`: roles por defecto (tabla de `01-especificacion.md` §3), `puede(usuario, permiso, roles)` (admin siempre `true`). En la UI: `<RequierePermiso permiso="...">` y `pedirAutorizacion(permiso): Promise<RefUsuario | null>` (modal con teclado de PIN; devuelve quién autorizó).

## 9. Folios

- Contador local del dispositivo (en Dexie) = fuente de verdad. Siguiente folio: `ultimoFolio + 1`, en la **misma transacción de Dexie** que guarda la venta. Formato: `${prefijo}-${n.toString().padStart(6, '0')}`.
- El registro del dispositivo se actualiza con el nuevo `ultimoFolio` y se sincroniza.
- Al configurar un dispositivo (con conexión), el contador arranca en el mayor entre el valor del servidor y el `folio_numero` más alto de las ventas con ese prefijo.
- El índice único de `folio` en Postgres detecta prefijos duplicados: si llega un folio repetido de otro dispositivo, la operación se rechaza y aparece en `erroresSync`.

### Cuentas, pedidos y su numeración

- **Número de cuenta:** `siguienteNumeroCuenta(cuentasDelDispositivoDelDia)` = mayor número de ese dispositivo y ese día + 1, calculado dentro de la misma transacción de Dexie que crea la cuenta (índice `[dispositivoId+dia]`). Sin contador en `dispositivos`. Reinicia cada día. Dos dispositivos pueden tener el mismo número el mismo día: la comanda lleva además "cajero · dispositivo" en letra chica.
- **Número de comanda:** el mayor número de comanda de la cuenta + 1, en la transacción que inserta el pedido (las anulaciones también cuentan: también se imprimen).
- **Estados:** `abierta → cobrada | cancelada` (`src/dominio/cuentas.ts`); no hay vuelta atrás.
- **Consolidación:** `consolidarLineas(pedidos)` suma las líneas de los pedidos normales y resta las de las anulaciones por `id` de línea (cantidad e importe se recalculan con el precio unitario guardado); las que llegan a cero desaparecen. Cada línea conserva el número de su comanda.
- **Cobro:** `cobrarCuenta` (`src/datos/escrituras/cuentas.ts`, expuesta por `src/datos/escrituras.ts`) abre una sola transacción de Dexie que lee la cuenta y sus pedidos, asigna el folio del dispositivo, guarda la venta con las líneas consolidadas (`armarVenta`), actualiza la cuenta a `cobrada` con `ventaId` y encola sus operaciones (venta, dispositivo y cuenta; en la venta rápida, también la cuenta y el pedido nuevos). Sin cuenta previa (venta rápida) crea también la cuenta y su único pedido en esa transacción. La venta toma el `turnoId` del turno abierto del dispositivo que cobra.
- **Borrador:** el pedido en curso vive en `meta.borradores` (un `Carrito` por `cuentaId`, y la clave vacía para "sin cuenta") y la cuenta activa en `meta.cuentaActivaId`; `estado/carrito.ts` expone el borrador de la cuenta activa con la misma interfaz de antes.

## 10. Impresión

### Capas

1. **`TicketDocumento`** (datos puros): `{ columnas: 32 | 48, lineas: LineaTicket[] }`, donde cada línea es texto (alineación, negrita, tamaño doble), columnas izquierda/derecha, separador, logo, QR o espacio. El avance y el corte no son parte del ticket: los agrega la impresora del dispositivo.
2. **Constructores puros:** `construirTicketVenta(venta, config, { columnas, reimpresion, qr })`, `construirTicketCorte(turno, config, { columnas, reimpresion })` y `construirComanda(datos: DatosComanda, config, { columnas, reimpresion, cancelada, anulacion })` (`src/impresion/comanda.ts`; `null` si ninguna línea va a cocina). `DatosComanda` = `{ titulo: string[], fecha, cliente, cajero, dispositivoNombre, lineas }` (el título va en varias líneas dobles porque la letra doble solo cabe en 16 de 32 columnas); `datosDePedido(cuenta, pedido, { totalPedidos?, dispositivoNombre? })` arma ["Cuenta 12", "Comanda 2"] ("Comanda 2 de 3" solo en reimpresiones) y `datosDeVenta(venta)` el de una venta sin cuenta (el folio como título). Una anulación usa `anulacion: true` ("ANULACIÓN" y "NO PREPARAR"). La comanda es otro `TicketDocumento`: mismo renderizador, mismos drivers. Las líneas de texto pueden ser `doble` (encabezado, folio, cliente, productos) o `chica` (fuente B en ESC/POS, `ESC M 1`). El mismo documento sirve para venta, reimpresión y corte; `columnas` sale del ancho de papel de la impresora de la tablet (`useImpresora().columnas`). Pruebas con snapshot.
3. **Renderizadores:** `html.tsx` (vista previa en pantalla e impresión del sistema con `@page { size: 58mm auto }` o `80mm`) y `escpos.ts` (bytes ESC/POS con `ReceiptPrinterEncoder`, detalle abajo).
4. **Drivers** (`src/impresion/drivers/`) con la misma interfaz `DriverImpresora`: `soportado()`, `estado()` (`conectada | desconectada | buscando`) y `suscribir()`, `conectar()` (desde un toque), `reconectar(config)`, `imprimir(doc, config)` y `olvidar(config)`. Los errores son `ErrorImpresion` con el mensaje para la pantalla y, si aplica, una `ayuda` (p. ej. "Cambia el tipo de conexión a RawBT.").
   - `bluetooth` (Web Bluetooth, propio, sin librería): `requestDevice({ acceptAllDevices: true, optionalServices })` con los servicios seriales comunes de las térmicas baratas (`0000ff00`, `0000ffe0`, `000018f0`, `49535343-fe7d-4ae5-8fa9-9fafd205e455`, `e7810a71-…`); recorre los servicios y usa la característica de escritura sin respuesta (o con respuesta si no hay). Manda los bytes en trozos de 20 (el navegador no expone el MTU) con 20 ms de pausa, o el ticket sale cortado. Guarda `{ id, nombre }` del dispositivo; al abrir la app (`useReconexionImpresora` en el Shell) reconecta con `navigator.bluetooth.getDevices()` (permisos persistentes de Chrome) y al imprimir reintenta si se perdió la conexión. `NotFoundError` al buscar → "No se encontró la impresora…" + sugerencia de RawBT (probablemente es Bluetooth clásico). Solo Chrome (Android o computadora) en contexto seguro.
   - `rawbt` (Android): abre `intent:base64,<ESC/POS en base64>#Intent;scheme=rawbt;end;`; la app RawBT recibe los bytes y los manda a la impresora Bluetooth clásico emparejada. Sin `package` en el intent: si la app no está, Chrome no hace nada; si en 2.5 s la página no pierde el foco (`blur`/`visibilitychange`), se muestra "No se pudo abrir RawBT…". Se ofrece solo si el user agent es Android.
   - `sistema`: `window.print()` sobre un iframe oculto con el HTML del ticket. Funciona en todos lados (en iPad, AirPrint o PDF); ahí las copias se eligen en el diálogo.
5. Solo se ofrecen las conexiones que el dispositivo soporta. Si no hay ninguna directa, queda Sistema con la explicación en pantalla. Si la guardada deja de estar disponible, se imprime con Sistema.

### Trabajos de impresión

`trabajosDePedido(datos, config, columnas, opciones)` arma el trabajo de la comanda de un pedido (`{ tipo: 'ticket' | 'comanda' | 'corte', doc, copias? }`), `trabajosDeCobro(ticket)` el del ticket final y `trabajosDeVentaRapida(datos, config, ticket, columnas)` ambos en el orden de `config.ticket.comanda` (la venta rápida es el único caso en que salen juntos). `useImpresora().imprimirTrabajos(trabajos)` los manda uno por uno al driver de la tablet con `PAUSA_ENTRE_TRABAJOS_MS` (1 s) entre ellos; si uno falla sigue con el siguiente. Todos los envíos pasan por una **cola única** (`enColaDeImpresion`, a nivel de módulo): lo que se pide mientras otro trabajo imprime espera su turno, sin importar desde qué pantalla se pidió. Sin ella, la comanda que sale al tocar "Cobrar" con algo sin enviar y el ticket al confirmar el pago se pisaban (Bluetooth rechaza una escritura GATT mientras hay otra en curso y RawBT pierde el segundo intent). El driver Bluetooth da por perdida una escritura que tarda más de `LIMITE_ESCRITURA_MS` (5 s) para que la cola no se atore. El ticket al cobrar lo manda la pantalla "Cobro listo" al aparecer (una sola vez, solo justo después de cobrar). `falloDeTrabajos` decide el mensaje: si no salió nada, el error de la impresora; si falló uno solo, cuál ("No se pudo imprimir la comanda de cocina." / "…el ticket del cliente."), con el error de la impresora como ayuda. La comanda usa sus propias copias; el ticket, las de la impresora. "Imprimir automáticamente" (campo `imprimirAlCobrar` de la impresora de la tablet, nombre conservado por compatibilidad) controla las comandas al enviar a cocina y los tickets al cobrar. El pedido se guarda antes de imprimir: un fallo de la impresora nunca pierde ni duplica un pedido.

### ESC/POS

- Página de códigos: `codepage('auto')` con candidatas CP437 y CP850 (mapa Epson): "Café, Piña, Año, ¡Gracias! $1,234.50" sale completo en CP437 (`ESC t 0`); las mayúsculas acentuadas que CP437 no tiene (Á, Í, Ó, Ú) cambian a CP850 (`ESC t 2`).
- Densidad (`DC2 # n` de las térmicas genéricas): Normal no manda nada; Baja y Alta sí (si la impresora no la entiende, dejarla en Normal).
- Logo en blanco y negro (Atkinson) con ancho múltiplo de 8 (224 puntos en 58 mm, 320 en 80 mm); si no hay logo o no carga, el ticket sale solo con el nombre del negocio.
- Al final: `avance` renglones en blanco y, si `cortar`, corte parcial (`GS V 1`). `copias` repite los bytes completos.

### Configuración de la impresora (por dispositivo)

`meta.impresora` en Dexie (no se sincroniza), leída con `useConfigImpresora()` / `leerConfigImpresora()` y guardada con `cambiarConfigImpresora()` (`src/datos/impresora.ts`); `normalizarConfigImpresora` completa valores faltantes y convierte la versión anterior (`navegador`/`usb` → `sistema`).

```ts
interface ConfigImpresora {
  tipo: 'bluetooth' | 'rawbt' | 'sistema';          // por defecto 'sistema'
  dispositivo: { id: string; nombre: string } | null; // impresora Bluetooth elegida
  ancho: 58 | 80;                                    // 32 o 48 columnas; por defecto 58
  densidad: 'baja' | 'normal' | 'alta';
  avance: number;                                    // 0–8, por defecto 3
  cortar: boolean;                                   // por defecto apagado
  copias: number;                                    // 1–3
  imprimirAlCobrar: boolean;
}
```

| Dispositivo | Sistema | Bluetooth (BLE) | RawBT (Bluetooth clásico) |
|---|:-:|:-:|:-:|
| iPad / iPhone (Safari o Chrome) | ✓ | – | – |
| Android con Chrome | ✓ | ✓ | ✓ (con la app instalada) |
| Computadora con Chrome | ✓ | ✓ | – |

Web Bluetooth y el service worker exigen HTTPS (o localhost). Los drivers no se pueden probar sin la impresora: los bytes y los drivers (con Web Bluetooth y RawBT simulados) tienen pruebas unitarias y e2e, y la prueba física queda en la bitácora.

## 11. Seguridad de la API

- El navegador nunca recibe `DATABASE_URL`. Todo acceso a datos pasa por la API.
- Todas las rutas salvo `salud` y `acceso` exigen token válido de una cuenta activa.
- Nada se borra en ventas, movimientos, devoluciones, turnos, cuentas ni pedidos; las ventas solo cambian estado, cancelación y devuelto (§6, "Reglas del servidor").
- Consultas siempre con Drizzle (parámetros), nunca SQL armado con texto del cliente.
- Límite de tamaño del cuerpo en `push` (por ejemplo 2 MB) y de operaciones por lote (100).
- Pruebas de la API (Vitest + PGlite en memoria + `app.request()` de Hono): sin token → 401; token de cuenta desactivada → 401; `crear` venta dos veces → una sola fila; actualizar un campo prohibido de una venta → rechazada; borrar una venta → rechazada; turno cerrado no se modifica; pull devuelve solo lo posterior al cursor.

## 12. PWA y Vercel

- `vite-plugin-pwa` con `registerType: 'prompt'`, `navigateFallback: 'index.html'` con `navigateFallbackDenylist: [/^\/api\//]`, precache de js, css, html, íconos y fuentes. **Nunca** cachear `/api`.
- Manifest: nombre "POS Cafetería", `display: 'standalone'`, colores de `03-interfaz.md`, íconos 192/512 y maskable (genéralos desde un SVG propio: una taza simple, sin marcas).
- Actualización: aviso "Hay una versión nueva." con botón "Actualizar", solo cuando el carrito está vacío. **Nunca** recargar solo.
- iPad: se instala desde Safari › Compartir › "Agregar a inicio". La app instalada tiene su propio almacenamiento, separado de la pestaña de Safari (hay que iniciar sesión dentro de la app instalada).
- `vercel.json`: reescritura de todo lo que **no** empiece con `/api/` hacia `/index.html`; `Cache-Control: public, max-age=0, must-revalidate` para `/sw.js`, `/registerSW.js` y `/manifest.webmanifest`; `public, max-age=31536000, immutable` para `/assets/*`.
- `api/index.ts` exporta la app de Hono con el adaptador que indique la documentación actual de Hono para Vercel (runtime Node). No se puede probar de noche: anótalo en "Para probar a mano".


**Actualizar la base local.** Cuando una versión nueva cambia el esquema de Dexie, la pestaña vieja suelta la base con `versionchange` (se cierra y recarga) y la nueva avisa con `blocked` si alguien no la suelta: la pantalla de espera explica que hay que cerrar las otras pestañas, en vez de quedarse en "Cargando" para siempre. La misma pantalla muestra esa ayuda si la espera pasa de 8 segundos.

**Imports con extensión.** El proyecto es ESM (`"type": "module"`). La Vercel Function de `api/` no se empaqueta: cada archivo se transpila y Node resuelve los imports en tiempo de ejecución, así que **todo import relativo de `api/`, `servidor/` y `src/dominio/` lleva su extensión `.js`** (TypeScript la mapea al `.ts` real) y el JSON del menú se importa con `with { type: 'json' }`. Sin eso, la función truena con `ERR_MODULE_NOT_FOUND: Cannot find module '/var/task/servidor/app'`.

## 13. Pruebas

- **Unitarias (Vitest)** en `src/dominio/`: dinero, fechas (incluye cruce de medianoche UTC), modificadores, personalización (tamaños e ingredientes), carrito, cobro, caja, devoluciones, folios, permisos, PIN, reportes, CSV, reglas del servidor y constructores de ticket (snapshot). Los casos A–M de `01-especificacion.md` §6 son obligatorios.
- **Datos locales:** `src/datos/` con `fake-indexeddb`: escritura + outbox en una transacción, motor de sync contra un servidor simulado (red caída, 5xx, 401, rechazo, duplicado, orden de operaciones, pull que no pisa cambios pendientes).
- **API:** Vitest con PGlite en memoria y migraciones aplicadas (casos de §11).
- **E2E (Playwright, Chromium, viewport 1280×800):** `webServer` levanta la API local con una base PGlite nueva (seed incluido) y Vite. Flujos mínimos: acceso con PIN y cambio de usuario; cajero sin acceso a Reportes; abrir caja; venta con modificadores y descuento; presupuesto de toques (`01-especificacion.md` §7); efectivo con cambio; pago combinado; cancelar; devolución; corte con faltante; crear producto y venderlo; crear ingredientes y una crepa con dos tamaños y venderla con 4 ingredientes; bebida con tamaños y un extra; cuentas abiertas (enviar, agregar, anular una línea y cobrar; venta rápida con su presupuesto de toques; cobrar desde otra tablet; cerrar caja con cuentas abiertas); comanda de cocina (crepa + agua embotellada: dos trabajos en el orden configurado, la comanda solo con la crepa, reimpresión y aviso de cancelación); impresora Bluetooth simulada; autorización con PIN; **offline** (`context.setOffline(true)` → vender → volver en línea → verificar que la venta llegó a la base); **dos dispositivos** (dos contextos del navegador: lo que vende uno aparece en el otro tras el pull); **PWA** (build + preview → cargar → sin red → recargar → la app abre y deja vender).
- Datos demo (seed): cuenta `caja@demo.test` / `demo1234`; usuarios Dueño (PIN 1234, admin), Encargada (2222, encargado) y Cajero (1111, cajero); menú y configuración de `seed/menu-demo.json`.

## 14. Qué no se prueba en la noche

Impresión física (Bluetooth y RawBT), instalación en iPad/Android real, Neon real y el despliegue en Vercel (incluido el adaptador de `api/`). Todo eso queda en "Para probar a mano" de la bitácora.

## 15. Producción (lo hace Bruno, no Claude Code)

1. En Neon, crear un proyecto o una rama nueva para el POS y copiar su `DATABASE_URL`.
2. Aplicar migraciones: `DATABASE_URL=... npm run db:migrar`.
3. Crear las cuentas de cada tablet y la del dueño: `DATABASE_URL=... npm run crear-cuenta -- caja1@tucafe.mx contraseña-segura`.
4. En Vercel, importar el repositorio (detecta Vite; salida `dist`). En Settings › Environment Variables agregar `DATABASE_URL` y `JWT_SECRET` (una cadena larga y aleatoria, por ejemplo `openssl rand -base64 48`). También se puede conectar Neon con la integración de Vercel para que ponga `DATABASE_URL` sola.
5. Desplegar y abrir `https://tu-pos.vercel.app/api/salud`: debe responder `{ "ok": true }`.
6. En la tablet, abrir la URL (HTTPS). Android: Chrome › Instalar app. iPad: Safari › Compartir › Agregar a inicio. Iniciar sesión dentro de la app instalada, configurar el dispositivo y seguir el asistente inicial.
7. Configuración › Impresora: Bluetooth › "Buscar impresora" (o RawBT si no aparece) y "Imprimir prueba".

Cada `git push` a la rama principal redepliega app y API. Si cambia el esquema: `npm run db:generar` en desarrollo, commit de la migración y `npm run db:migrar` contra Neon antes o junto con el despliegue.
