# Reparto del rediseño B (Fase 21.1)

Base común: commit `fase 21.0: base visual B` y el reparto (rama `fase-21`). Cada agente trabaja en su worktree y su rama `rediseno/<área>` creada desde ahí. Lee antes: `docs/diseno/analisis-b.md`, la dirección B de `docs/diseno/direccion-b.html`, tus pantallas en `docs/diseno/pantallas-referencia.html` (solo contenido y navegación, no su aspecto) y `/componentes` (muestrario, solo en desarrollo).

## Prohibido para todos los agentes

`src/componentes/`, `src/estilos/`, `src/datos/`, `src/dominio/`, `src/impresion/`, `src/estado/`, `servidor/`, `src/rutas.tsx`, `src/Marco.tsx`, `src/secciones.ts`, `src/App.tsx`, `src/main.tsx`, `e2e/ayudas.ts`, `e2e/servidor.ts`, `e2e/puertos.ts`, `playwright*.config.ts`, `package.json`, `docs/` (salvo tus capturas) y los archivos de otros agentes. Sin dependencias nuevas, sin merge, push ni deploy, sin `DATABASE_URL`.

Si te falta un componente, créalo en `src/pantallas/<área>/componentes/` y anótalo como candidato a compartido. Si necesitas un dato que no hay (hook o campo), no lo inventes: dibuja con lo que existe y repórtalo.

## Nombres que usan las ayudas de e2e (consérvalos)

`complementary "Venta actual"` (panel de la cuenta en Orden: pasa `etiqueta="Venta actual"` a CuentaPanel), `dialog "Cobro listo"`, `dialog "Cobro"` (exacto), `tablist "Categorías"` con `tab` por categoría, botones "Abrir caja", "Nueva venta", "Entrar", "Guardar y continuar", "Buscar impresora", "Bluetooth" (exacto), `switch "Imprimir automáticamente"`, texto "Conectada", heading "Escribe tu PIN", campos "Fondo inicial", "Nombre", "Correo", "Contraseña", `role="status"` del indicador de conexión. Si un nombre de tus pruebas cambia, ajusta la prueba (sin debilitarla) y dilo en el reporte.

## Tabla

| # | Área y pantallas | Carpetas que puede modificar | Pruebas e2e suyas | Puerto (`E2E_DESFASE`) |
|---|---|---|---|---|
| 1 | Orden y Opciones de producto (catálogo, Favoritos, personalización, panel de la cuenta, pestañas de cuentas en la barra, diálogos de anular, cancelar cuenta y descuento) | `src/pantallas/venta/`, `e2e/capturas/orden.captura.ts`, `docs/diseno/capturas/orden/` | venta, crepas, descuento, disponibilidad, cuentas, comanda | 10 |
| 2 | Cobro y Cambio y ticket (`CapaCobro`, paneles de efectivo/tarjeta/transferencia, `CobroListo`) | `src/pantallas/cobro/`, `e2e/capturas/cobro.captura.ts`, `docs/diseno/capturas/cobro/` | cobro, cobro-listo | 20 |
| 3 | Cuentas abiertas | `src/pantallas/cuentas/`, `e2e/capturas/cuentas.captura.ts`, `docs/diseno/capturas/cuentas/` | (cuentas.spec es de 1: conserva sus nombres o repórtalos) | 30 |
| 4 | Ventas, detalle, devoluciones y ticket público | `src/pantallas/ventas/`, `src/pantallas/ticket/`, `e2e/capturas/ventas.captura.ts`, `docs/diseno/capturas/ventas/` | devoluciones, qr | 40 |
| 5 | Caja, movimientos, cierre y cortes | `src/pantallas/caja/`, `e2e/capturas/caja.captura.ts`, `docs/diseno/capturas/caja/` | caja | 50 |
| 6 | Menú: productos, grupos (categorías), ingredientes, modificadores, tamaños | `src/pantallas/menu/`, `e2e/capturas/menu.captura.ts`, `docs/diseno/capturas/menu/` | menu | 60 |
| 7 | Resumen (inicio) y Reportes | `src/pantallas/inicio/`, `src/pantallas/reportes/`, `e2e/capturas/resumen.captura.ts`, `docs/diseno/capturas/resumen/` | reportes | 70 |
| 8 | Usuarios y roles, Ajustes (negocio, impuestos, pagos, ticket, impresora, dispositivo), PIN y acceso (acceso, bienvenida, bloqueo, configurar dispositivo) | `src/pantallas/usuarios/`, `src/pantallas/configuracion/`, `src/pantallas/acceso/`, `e2e/capturas/ajustes.captura.ts`, `docs/diseno/capturas/ajustes/` | acceso, arranque, bienvenida, configuracion, impresion, pin, usuarios | 80 |

Del orquestador (nadie más): accesibilidad, conexion, offline, pwa y responsive; nombres de rutas y subsecciones (p. ej. "Categorías" → "Grupos" en Menú); subir candidatos a `src/componentes/`.

## Contratos entre agentes

- 1 ↔ 2: `CapaCobro` ya acepta `panelCuenta?: ReactNode`. El agente 1 la pasa desde `NuevaVenta` (CuentaPanel en solo lectura: sin `enviar` ni `cobrar`); el agente 2 la dibuja a la derecha del cobro. Las demás props de `CapaCobro` y `CobroListo` no cambian.
- 1 usa `FormularioAbrirCaja` (de 5) sin cambiar sus props. 3 navega a Orden con `useCarrito.getState().activarCuenta(id)` como hoy.
- Para aquí / Para llevar: CuentaPanel lo soporta, pero la cuenta no tiene ese campo (cambio de esquema fuera de alcance): no lo conectes.

## Criterios de aceptación (todos)

- Pantallas con Shell, tokens y componentes compartidos; título y acciones en la barra con `EncabezadoPantalla` (o `Pantalla`); contenido en Paneles blancos sobre `fondo`.
- Bloques de color solo para elegir; tablas, listas y formularios en blanco con divisores; verde pantano solo para cobrar y confirmar pagos; sin degradados, emojis ni bordes de color a la izquierda.
- Toda la funcionalidad actual intacta (acciones, permisos y autorización por PIN, validaciones, vacíos, errores, sin conexión).
- Toques ≥ 44 px, acciones principales ≥ 52 px, contraste ≥ 4.5:1, textos en español de México (`docs/03-interfaz.md`).
- `npm run typecheck`, `npm run lint`, `npm test` y tus e2e en verde: `E2E_DESFASE=<n> E2E_SIN_PWA=1 npx playwright test e2e/<tuya>.spec.ts`.
- Capturas a 1280×800 de cada pantalla y estado (vacío, con datos, error): `E2E_DESFASE=<n> npm run capturas -- e2e/capturas/<área>.captura.ts` (usa `capturar()` de `e2e/capturas/capturar.ts` y las ayudas de `e2e/ayudas.ts`).

## Por área

1. Orden: categorías en BloqueColor (5 por fila, 56 px) con Favoritos primero (`useFavoritos`, color `COLOR_FAVORITOS`; se oculta sin ventas) y productos de 120 px en 4 columnas con el color de su grupo (`colorDeGrupo(categoria.color)`) y contador; Opciones de producto con columnas (tamaño, ingredientes con "Incluye N" y +extra, opciones, nota), cantidad y "Agregar a la cuenta $X"; pestañas de cuentas en la barra (PestanaCuenta, la activa, "+ Nueva cuenta") en Orden, Opciones y Cobro; CuentaPanel con comandas, por enviar, edición de la línea elegida, Descuento, anular, cancelar cuenta, Enviar a cocina · N y Cobrar. Presupuesto: Crepa dulce → Grande → 2 ingredientes → Agregar → Cobrar → Exacto = 6 toques.
2. Cobro: "Por cobrar" grande, Switch Efectivo/Tarjeta/Transferencia (o bloques), pago rápido en bloques (Exacto en verde pantano), otro monto con TecladoNumerico y cambio/falta, pagos combinados, la cuenta a la derecha; Cambio y ticket ("Cobro listo"): cambio enorme, Tabla de total/recibido/pago/cuenta, estado de impresión, Imprimir ticket, Compartir, Reimprimir comandas, Nueva venta; ningún botón bajo 64 px.
3. Cuentas: Switch Abiertas/Pagadas/Canceladas si los datos lo permiten (si no, solo abiertas), Tabla (cuenta, nombre, abierta, tiempo, cocina con Insignia, total) con Abrir y Cobrar, Nueva cuenta, vacío.
4. Ventas: Switch Hoy/Ayer/Semana, búsqueda por folio, Tabla con Insignia de estado y panel derecho con VistaTicket y acciones (Ticket, Comanda, Devolución, Cancelar venta); Devoluciones; ticket público con VistaTicket.
5. Caja: acciones (Entrada, Retiro, Gasto, Cerrar caja), Tabla de movimientos, ventas por forma de pago y panel "Efectivo en caja" (esperado solo con permiso); cierre por pasos (cuentas abiertas, contar, diferencia, corte) con Tabla de denominaciones y panel contado/esperado/diferencia; cortes y su detalle.
6. Menú: SwitchRutas Productos/Grupos/Ingredientes/Modificadores ya viene de rutas; Tabla de productos con Interruptor de disponible y panel de edición; grupos con selector de color de la paleta (`PALETA_GRUPOS`) y vista previa del bloque; tamaños, ingredientes, modificadores y armado.
7. Resumen: lectura (fecha grande, párrafo con cifras, barras por hora, formas de pago, más vendidos, caja); Reportes: Switch de rango, párrafo, barras por día, Tablas por producto/grupo/cajero/cortes y CSV.
8. Usuarios: Tabla de personas y matriz de permisos; Ajustes con sus subsecciones en Filas e Interruptores dentro de Paneles, impresora con vista previa de la comanda (VistaTicket); PIN con marca, puntos y TecladoPin; acceso, bienvenida y configurar dispositivo en un Panel centrado.
