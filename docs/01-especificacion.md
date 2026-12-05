# 01 · Especificación funcional

## 1. Objetivo y alcance

POS provisional para **una sola cafetería**. De una a tres tablets cobran en el mostrador y el dueño puede consultar reportes desde su celular. Prioridades, en este orden:

1. Que una venta nunca se pierda (aunque no haya internet o se cierre la app).
2. Que cobrar sea rapidísimo.
3. Que la caja cuadre.

No es un POS de supermercado: no hay inventario ni alertas de productos agotados. La configuración puede ser completa, pero la pantalla de venta debe ser extremadamente rápida.

### Fuera de alcance en esta versión

Inventario y recetas, alertas de agotados, facturación electrónica (CFDI), plano de mesas, varias sucursales, programa de lealtad, integración con terminal bancaria, pedidos en línea.

## 2. Glosario

| Término | Significado |
|---|---|
| Cuenta de acceso | Correo y contraseña con los que se inicia sesión **una vez por dispositivo**. Da acceso a los datos del servidor. |
| Usuario | Persona que usa el POS (Administrador, Encargado, Cajero). Se identifica con PIN. |
| Dispositivo | Tablet o celular con la app. Tipo **caja** (vende) o **consulta** (solo ve y administra). |
| Turno (caja) | Periodo entre abrir y cerrar caja en un dispositivo. Toda venta pertenece a un turno. |
| Corte | Cierre de un turno con conteo de efectivo y diferencia. |
| Movimiento | Entrada, retiro o gasto de efectivo dentro de un turno. |
| Tamaño | Variante de un producto con su propio precio ("Chica", "Grande", "12 oz"). Cada producto define los suyos. |
| Ingrediente | Elemento del catálogo (Nutella, Jamón…) con grupo opcional ("Dulces", "Salados"). No tiene precio: el precio del ingrediente extra lo pone cada producto. |
| Producto armado | Producto que se arma con ingredientes (crepas): cada tamaño incluye N ingredientes y los demás se cobran como extra. |
| Grupo de modificadores (extras) | Conjunto de opciones (Leche, Extra shot, Jarabes…) que se asigna a productos en "Opciones adicionales". |
| Folio | Identificador visible de la venta, por dispositivo: `A-000123`. |
| Cuenta | Cuenta abierta de un cliente, como en un restaurante: agrupa uno o más pedidos y se cobra al final. Tiene número (reinicia cada día en cada dispositivo) y nombre opcional. Estados: abierta, cobrada y cancelada. |
| Pedido | Cada envío a cocina dentro de una cuenta. Lleva su número de comanda (1, 2, 3…) y sus líneas. Nunca cambia. |
| Anulación | Pedido especial que quita una línea ya enviada a cocina y avisa a cocina. |
| Comanda | Impreso para cocina de un pedido: "Cuenta 12 · Comanda 2". |

## 3. Roles y permisos

| Permiso | Clave | Administrador | Encargado | Cajero |
|---|---|:-:|:-:|:-:|
| Vender | `vender` | ✓ | ✓ | ✓ |
| Aplicar descuentos | `aplicarDescuentos` | ✓ | ✓ | – |
| Cancelar ventas, hacer devoluciones, anular líneas ya enviadas a cocina y cancelar cuentas abiertas | `cancelarVentas` | ✓ | ✓ | – |
| Modificar precios | `modificarPrecios` | ✓ | – | – |
| Crear y editar productos, categorías, ingredientes y modificadores | `crearProductos` | ✓ | ✓ | – |
| Abrir caja | `abrirCaja` | ✓ | ✓ | ✓ |
| Cerrar caja | `cerrarCaja` | ✓ | ✓ | ✓ |
| Ver reportes | `verReportes` | ✓ | ✓ | – |
| Registrar gastos y movimientos de caja | `registrarGastos` | ✓ | ✓ | ✓ |
| Usuarios y Configuración | (solo Administrador) | ✓ | – | – |

- El Administrador tiene todo y su fila no se edita. Solo él entra a Usuarios y Configuración.
- Los permisos de Encargado y Cajero se editan en Usuarios › Roles y permisos (los de la tabla son los valores por defecto).
- Si el usuario activo no tiene un permiso, la acción muestra **"Pedir autorización"**: otro usuario con ese permiso escribe su PIN, la acción se ejecuta y queda registrada con `autorizadoPor`.

## 4. Acceso

**4.1 Cuenta.** La primera vez que se abre la app en un dispositivo se pide correo y contraseña de la cuenta. Requiere internet solo esa vez; después la sesión persiste aunque no haya conexión. Las cuentas no se crean desde la app. Si no hay internet en el primer inicio: "Necesitas internet para el primer inicio de sesión en este dispositivo."

**4.2 Configuración del dispositivo** (primera vez, después de la cuenta): nombre ("Caja 1"), tipo (caja o consulta) y, si es caja, prefijo de folio (una letra A–Z, único entre dispositivos). Se guarda localmente y en `dispositivos/{id}`.

**4.3 Asistente inicial.** Si no existe la configuración del negocio: nombre del negocio, crear el Administrador (nombre + PIN) y la opción "Cargar menú de ejemplo" (usa `seed/menu-demo.json`, sin sus usuarios demo).

**4.4 Bloqueo con PIN.** Pantalla con teclado numérico propio. Cada PIN es único (4 a 6 dígitos), así que el PIN identifica al usuario. Tras 5 intentos fallidos, espera de 30 segundos. Desde la barra superior: "Cambiar usuario" y "Bloquear". Bloqueo automático por inactividad configurable por dispositivo (por defecto, desactivado). Una recarga de la app vuelve a pedir PIN, pero conserva el carrito.

**4.5 Conexión y sincronización.** Indicador siempre visible en la barra superior con tres estados: "En línea"; "Sin conexión: 3 ventas por subir" (no hay red: ninguna petición tiene respuesta); y "Error de sincronización" (la red funciona pero el servidor respondió con un error al subir o al bajar; el Administrador ve el detalle y "Reintentar"). Cualquier respuesta exitosa (subir, bajar o `/api/salud`) quita "Sin conexión"; el error de sincronización se quita cuando lo que fallaba vuelve a funcionar. Las ventas pendientes de subir muestran la insignia "Por subir" en el historial. Si una escritura es rechazada al sincronizar, aparece un aviso persistente para el Administrador con el folio y la opción de reintentar.

## 5. Módulos

### 5.1 Inicio

Contenido según permisos:

- **Con `verReportes`:** ventas de hoy (total vendido, número de ventas, ticket promedio), ventas por método (efectivo, tarjeta, transferencia), caja actual (estado, quién abrió, desde cuándo, efectivo esperado), resumen del día (5 productos más vendidos, cancelaciones, devoluciones, gastos).
- **Sin `verReportes`:** estado de la caja del dispositivo, botón grande "Nueva venta" (o "Abrir caja") y número de ventas del turno. Sin montos de efectivo.
- **Cuentas abiertas:** un renglón "N cuentas abiertas" (con enlace a la lista) para quien vende, con o sin `verReportes`.
- Si la caja lleva abierta desde un día anterior: aviso "La caja está abierta desde ayer. Ciérrala para empezar el día con cuentas claras."

Criterio de aceptación: las cifras coinciden con la suma de las ventas no canceladas de hoy y se actualizan solas al registrar una venta (las de otro dispositivo llegan en unos segundos cuando hay conexión).

### 5.2 Nueva venta

- Requiere un turno abierto en el dispositivo. Si no hay: "Abre la caja para empezar a vender" con botón "Abrir caja" (o pedir autorización).
- **Categorías** como pestañas grandes (solo activas, en su orden). **Productos** en cuadrícula de botones grandes con nombre, precio y franja del color de su categoría. Los no disponibles se ven apagados con la etiqueta "No disponible" y no se pueden tocar.
- **Buscador**: filtra por nombre en todas las categorías, sin distinguir acentos ni mayúsculas.
- Los productos con tamaños muestran "Desde $XX" (el tamaño más barato) en la cuadrícula.
- **Tocar un producto sin tamaños, ingredientes ni extras** agrega una línea (cantidad 1). Si ya existe una línea idéntica (mismo producto, sin opciones, sin nota), suma 1 a esa línea.
- **Tocar un producto con tamaños, ingredientes o extras** abre la hoja de personalización, en este orden: **Tamaño** (viene elegido el primero) → **Ingredientes** → **Extras** (modificadores, con las opciones por defecto ya elegidas) → **Nota** → **Cantidad**, y el botón "Agregar $85.00" con el precio calculado. Si falta algo obligatorio, el botón dice qué falta ("Elige al menos 1 ingrediente") y queda deshabilitado.
- **Ingredientes en la hoja:** botones grandes agrupados por grupo, con el texto "Incluye 2. Cada extra +$5.00" (y "Máximo 5" si hay límite) y el contador "3 elegidos: 1 extra". Al llegar al máximo, los demás se deshabilitan; los no disponibles salen apagados.
- Líneas idénticas (mismo producto, tamaño, ingredientes —en cualquier orden— y extras, sin nota) se fusionan.
- **Borrador del pedido (carrito):** cada línea muestra cantidad, nombre con tamaño ("Crepa dulce Grande"), debajo los ingredientes y extras ("Nutella, Plátano, Fresa, Nuez (2 extra)"), nota e importe. Acciones por línea: + / −, eliminar, editar (reabre la hoja con lo elegido), nota.
- **"Para:"** campo opcional con el nombre del cliente (para llamarlo cuando esté su bebida). Sale en el ticket y en la comanda. En una cuenta que ya tiene nombre se muestra fijo.
- **Descuento** a toda la venta, en porcentaje o monto, con motivo opcional. Requiere `aplicarDescuentos` o autorización. Tope: `descuentoMaximoPorcentaje` de la configuración. Solo si `descuentosPermitidos`.
- **Totales:** subtotal, descuento, IVA según configuración (ver §6) y total.
- **Vaciar** con confirmación.
- El borrador se guarda localmente en cada cambio y se recupera tras recargar o cerrar la app. Cada cuenta abierta tiene su propio borrador en cada dispositivo.
- Después de cobrar aparece **"Cobro listo"** a pantalla completa: folio, cuenta y nombre; el cambio en grande con Total, Recibido y método de pago; el estado de la impresión ("Imprimiendo ticket…", "Ticket enviado a la impresora" o el error en rojo con su causa) y los botones "Imprimir ticket", "Compartir", "Reimprimir comandas" y "Nueva venta". Con "Imprimir automáticamente" el ticket sale solo al entrar (una vez); "Imprimir ticket" reimprime. "Nueva venta" regresa a la venta con el carrito vacío. Si la app se recarga antes, la pantalla vuelve a aparecer (sin imprimir otra vez).

### 5.2b Cuentas abiertas, pedidos y comandas

El flujo de restaurante: armar el pedido → **"Enviar a cocina"** (imprime la comanda) → la cuenta queda abierta → opcionalmente más pedidos (cada uno imprime su propia comanda con solo lo nuevo) → **"Cobrar"** desde la cuenta → un solo ticket con todo.

- **Cuenta.** Se abre al enviar el primer pedido o con "Nueva cuenta" en la lista de cuentas (con nombre opcional). Número: 1, 2, 3… que **reinicia cada día en cada dispositivo**, calculado en la misma transacción que la crea. Guarda el turno en que se abrió; la venta toma el turno de quien cobra.
- **Cuentas abiertas.** Pantalla con una tarjeta por cuenta (número, nombre, total y hora de apertura; el dispositivo si hay más de una caja). Tocar una tarjeta la hace la cuenta activa en Nueva venta. En Nueva venta, una barra arriba lista las mismas cuentas ("7 · Luis" y su total) para cambiar de una a otra con un toque, y "+ Nueva cuenta" regresa al borrador sin cuenta. Cualquier dispositivo de caja ve y cobra las cuentas abiertas de los demás (llegan con la sincronización).
- **Enviar a cocina.** Guarda el borrador como un **pedido** nuevo de la cuenta (número de comanda = la última + 1), vacía el borrador e imprime la comanda de ese pedido (solo sus productos). Si la cuenta aún no existe, la abre. El pedido se guarda primero; si la impresora falla, el aviso permite reintentar sin duplicar nada.
- **La cuenta activa muestra** los pedidos enviados (solo lectura, agrupados por "Comanda 1", "Comanda 2"…) y debajo el borrador "Por enviar". Los totales (subtotal, descuento, IVA, total) cubren todo.
- **Anular una línea ya enviada.** Cada línea enviada tiene "Anular" (1 pieza, o todas si hay varias). Requiere `cancelarVentas` o autorización con PIN. Los pedidos no se editan: la anulación se guarda como **un pedido nuevo de tipo anulación** con esa línea, y se imprime una comanda de aviso a cocina ("ANULACIÓN · NO PREPARAR"). Al consolidar la cuenta, las anulaciones restan.
- **Cobrar.** Desde la cuenta, "Cobrar" abre el mismo cobro de §5.3 sobre el total de la cuenta. **Si hay productos sin enviar, se envían a cocina automáticamente (con su comanda) y luego se cobra.** La venta resultante junta las líneas de todos los pedidos (menos las anuladas); la cuenta queda cobrada con el `ventaId`. El descuento se aplica a la cuenta al cobrar.
- **Venta rápida de mostrador.** Con el borrador sin cuenta, "Cobrar" funciona igual que antes: al confirmar el pago se abre la cuenta, se registra su único pedido, se crea la venta y la cuenta queda cobrada, todo en una transacción. Salen ticket y comanda juntos (en el orden de Configuración › Ticket). Cumple el presupuesto de toques de §7 sin pasos extra.
- **Cancelar una cuenta abierta.** Requiere `cancelarVentas` o autorización con PIN y un motivo (una cuenta sin pedidos se descarta sin pedir nada). Si ya se mandó a cocina, imprime "COMANDA CANCELADA · NO PREPARAR" con los productos enviados. La cuenta cancelada no genera venta ni suma en reportes.
- **Cobrar desde otro dispositivo.** Permitido. Si dos tablets cobran la misma cuenta, el servidor acepta una venta y rechaza la otra: "Esta cuenta ya se cobró en otro dispositivo." (aviso persistente en el dispositivo que perdió, para el Administrador).
- **Cerrar caja con cuentas abiertas.** Se permite, avisando cuáles son; se cobrarán en el turno que esté abierto.

### 5.3 Cobro

Se abre con el botón "Cobrar $193.50" (sobre el borrador o sobre la cuenta activa, §5.2b) y ocupa la pantalla. Muestra el total, lo pagado y lo pendiente. Métodos disponibles según configuración (efectivo siempre activo).

- **Efectivo** (pestaña por defecto): botón "Exacto" y hasta tres billetes comunes mayores al pendiente (de 20, 50, 100, 200, 500 y 1000), más teclado numérico para otra cantidad. Muestra el cambio en grande. El botón de acción dice **"Confirmar cobro"** si lo recibido cubre el pendiente, o **"Agregar pago"** si no (pago parcial: monto = recibido, y se elige otro método para el resto).
- **Tarjeta:** monto (por defecto, el pendiente; se puede bajar para pago combinado), referencia opcional (últimos 4 dígitos o número de autorización) y botón **"Pagado con tarjeta"**. El cobro se hace en la terminal externa.
- **Transferencia:** muestra los datos bancarios configurados (banco, titular, CLABE, cuenta o tarjeta); si hay varias cuentas, se elige una. Monto, referencia (obligatoria si así se configuró) y botón **"Marcar como pagada"**.
- **Pago combinado:** lista de pagos agregados con opción de quitar cada uno. Máximo un pago por método. Solo el efectivo puede exceder el pendiente y generar cambio. Ejemplo: $100 efectivo ("Agregar pago") + $50 tarjeta ("Pagado con tarjeta") = $150.
- **La venta se confirma en cuanto un pago deja el pendiente en cero**; no hay un segundo botón de confirmar. Al confirmar se crea la venta (folio del dispositivo, copia completa de las líneas de la cuenta, pagos), la cuenta pasa a cobrada, se registra en el diario local, se dispara la impresión automática si está activada y se vuelve a Nueva venta con el carrito vacío mostrando el resultado.
- **Total en cero** (descuento del 100 %): el cobro muestra "Nada que cobrar" y un botón "Confirmar" que registra la venta sin pagos.
- "Volver a la venta" regresa sin perder nada (los pagos agregados se descartan).

Criterios de aceptación: la suma de los montos de los pagos es igual al total; el cambio sale solo del efectivo; la venta aparece de inmediato en el historial, también sin conexión, con la insignia "Por subir" hasta que se sincroniza.

### 5.4 Ticket

Contenido: logo, nombre de la cafetería, dirección, teléfono y RFC (si aplica y está activado), folio, "Cuenta 12" (si viene de una cuenta), fecha y hora, dispositivo, cajero, "Para:" si hay, productos con cantidad, tamaño, ingredientes (con cuántos fueron extra), opciones y nota, precio unitario cuando la cantidad es mayor a 1, importes, subtotal, descuento, total, desglose de IVA (si está activado), pagos (recibido y cambio en efectivo; referencia en tarjeta/transferencia) y mensaje final.

Formatos: 58 mm (32 columnas) y 80 mm (48 columnas). Ejemplo ilustrativo de 58 mm:

```
        CAFETERÍA DEMO
  Av. Juárez 123, Guadalajara
       Tel. 33 1234 5678
--------------------------------
Folio: A-000123
19/09/2026 08:42         Caja 1
Cajero: Ana
Para: Luis
--------------------------------
2 Latte Mediano 16 oz    $170.00
  2 x $85.00
  Almendra
1 Crepa dulce Grande      $85.00
  Nutella, Plátano, Fresa, Nuez
  (2 extra)
1 Brownie                 $45.00
  Nota: calientito
--------------------------------
Subtotal                 $215.00
Descuento 10%            -$21.50
TOTAL                    $193.50
IVA incluido 16%          $26.69
--------------------------------
Efectivo recibido        $200.00
Cambio                     $6.50
--------------------------------
    ¡Gracias por tu visita!
```

Si la cuenta tuvo más de una comanda, el ticket agrupa los productos bajo "Comanda 1 de 3", "Comanda 2 de 3"… (las anuladas ya no aparecen). El ticket es uno solo y consolida todos los pedidos.

**Comanda de cocina.** Cada **pedido** imprime su comanda al enviarse a cocina, con solo sus productos. En la venta rápida salen dos impresos al cobrar: el ticket del cliente y la comanda, como dos trabajos separados a la misma impresora, en el orden configurado y con una pausa breve (1 s) entre ellos; en una cuenta abierta la comanda sale al enviar y el ticket al cobrar (el orden configurado solo aplica a la venta rápida). La comanda lleva "COCINA" y, en grande y en dos líneas (la letra doble solo cabe en la mitad de las columnas), "Cuenta 12" y "Comanda 2" (sin "de N": todavía no se sabe cuántas habrá), la hora, "Para: Luis" en grande si hay cliente, cajero y caja en letra chica y, separados por una raya, solo los productos que van a cocina: cantidad y nombre en grande ("2x Crepa dulce") y debajo tamaño, ingredientes, extras/modificadores y la nota destacada (">> NOTA: …"). Sin precios, subtotales, totales, IVA ni datos fiscales. Mismo ancho, avance y corte que el ticket. Si ninguna línea de un pedido va a cocina, no hay comanda. Variantes:

- **Anulación:** encabezado "ANULACIÓN" y "NO PREPARAR" en lugar de "COCINA", con la cuenta y la comanda y solo la línea anulada, con "(de la comanda 1)" debajo.
- **Cuenta cancelada:** "COMANDA CANCELADA" y "NO PREPARAR", con los productos enviados que siguen vigentes.
- **Reimpresión:** `*** REIMPRESIÓN ***` y la comanda dice "Comanda 2 de 3" (total de pedidos de la cuenta).

```
     COCINA          (doble)
  Cuenta 12          (doble)
  Comanda 2          (doble)
      08:42
Para: Luis           (doble)
Ana · Caja 1         (chica)
--------------------------------
2x Crepa dulce       (doble)
  Chica
  Nutella, Plátano
  Helado
>> NOTA: sin azúcar glass
--------------------------------
```

Si falla un impreso, el otro se intenta igual y el error dice cuál falló ("No se pudo imprimir la comanda de cocina."). Las ventas anteriores a "Va a cocina" cuentan todas sus líneas como de cocina. Las ventas anteriores a las cuentas no tienen pedidos: su comanda lleva el folio en lugar de la cuenta.

Opciones: imprimir (automático al cobrar, según la impresora de la tablet, o con botón), ticket digital (compartir el texto del ticket con la hoja de compartir del sistema; si no existe, copiar al portapapeles o abrir WhatsApp con el texto) y QR (fase opcional del plan). Una reimpresión lleva la marca `*** REIMPRESIÓN ***`; una venta cancelada, `*** VENTA CANCELADA ***`. También se imprime el **ticket de corte** (ver 5.7).

### 5.5 Menú: productos

Campos: nombre (obligatorio), imagen (opcional), categoría (obligatoria), precio base (≥ 0), tamaños, se arma con ingredientes, descripción, disponible / no disponible, **va a cocina** (activado por defecto; se apaga en lo que no se prepara, como agua embotellada, café en grano o galleta empaquetada), orden en el menú y "Opciones adicionales" (grupos de modificadores asignados, en orden).

- **Tamaños:** se agregan a mano, con nombre libre ("Chica", "Grande", "12 oz") y precio. Nada automático ni global. Sin tamaños, el producto se vende a su precio base; con tamaños, el precio sale del tamaño elegido y el precio base se oculta. Se reordenan (el primero viene elegido en la venta), se quitan y se pueden copiar de otro producto ("Copiar tamaños de…"). No puede haber dos tamaños con el mismo nombre.
- **Se arma con ingredientes** (interruptor): ingredientes incluidos por tamaño (o uno solo si no hay tamaños), precio por ingrediente extra, mínimo y máximo de ingredientes (máximo vacío = sin límite) e ingredientes permitidos: todos, o una selección (con filtro por grupo y "Marcar todos").
- **Opciones adicionales:** todos los grupos de extras/modificadores con una casilla para asignarlos; los asignados van primero y se ordenan con subir/bajar (ese es el orden en la venta).

Ejemplos: **Latte**, tamaños Chico 12 oz $65, Mediano 16 oz $75 y Grande 20 oz $85, con Leche, Extra shot, Jarabes y Toppings. **Crepa dulce**, tamaños Chica $55 y Grande $75 (cada uno incluye 2 ingredientes), ingrediente extra $5, mínimo 1, máximo 5, permitidos los Dulces.

- Lista con buscador y filtro por categoría; interruptor de disponible directo en la lista; reordenar con botones subir/bajar.
- Los precios (base, de cada tamaño y del ingrediente extra) solo se editan con `modificarPrecios` (o autorización por PIN); sin ese permiso son de solo lectura y no se pueden agregar, quitar ni copiar tamaños. El resto (nombres de tamaños, orden, incluidos, mínimo, máximo, permitidos) requiere `crearProductos`.
- Imagen: tomar foto o elegir archivo, recorte cuadrado, se guarda comprimida (256×256, WebP, ~60 KB máximo) dentro del producto.
- Eliminar con confirmación, desde la lista o desde el producto. Las ventas pasadas no se afectan porque guardan copia.
- Los cambios se ven al instante en Nueva venta, incluso sin conexión en el mismo dispositivo.

### 5.6 Menú: categorías, ingredientes y modificadores

**Categorías:** crear, editar (nombre y color de una paleta de 8), eliminar (solo si no tiene productos; si tiene: "Mueve o elimina sus productos primero"), cambiar orden y activar/desactivar (una categoría inactiva no aparece en Nueva venta).

**Ingredientes:** alta rápida (nombre y grupo opcional, Enter agrega el siguiente), editar, reordenar, disponible / no disponible y eliminar (se quita de los productos que lo permitían; las ventas pasadas no cambian). Sin precio propio.

**Grupos de modificadores:** nombre ("Leche"), tipo (una opción / varias opciones), obligatorio sí/no, mínimo y máximo (para varias opciones), orden y opciones. Cada opción: nombre, precio extra (≥ 0), por defecto sí/no y disponible sí/no. Un grupo se reutiliza en muchos productos.

Ejemplo:

| Grupo | Tipo | Obligatorio | Opciones |
|---|---|---|---|
| Leche | una | sí | Entera +$0 (por defecto), Deslactosada +$5, Almendra +$10 |
| Jarabes | varias (máx. 2) | no | Vainilla +$10, Caramelo +$10, Avellana +$10 |

### 5.7 Caja

**Abrir caja:** monto inicial (fondo). Un solo turno abierto por dispositivo. Requiere `abrirCaja`.

**Caja actual y cierre (una sola pantalla):** estado, quién abrió y cuándo, fondo inicial, ventas del turno (número y total por método), entradas, retiros, gastos, devoluciones en efectivo y **efectivo esperado**, junto al conteo para cerrar. El esperado lo ve quien puede cerrar caja (`cerrarCaja`, o con autorización) o ver reportes. Botones: "Registrar entrada", "Registrar retiro", "Registrar gasto" y "Cerrar caja".

**Dispositivos:** el Administrador ve en Configuración › Dispositivo la lista de las demás tablets (nombre, tipo, letra y último folio) y puede **desactivarlas**. Una tablet desactivada deja de vender y de abrir caja (se comporta como de consulta); sus ventas, turnos y folios se conservan. Los dispositivos nunca se borran.

**Movimientos:** requieren turno abierto y `registrarGastos`. Tipos: entrada (por ejemplo, cambio o fondo adicional), retiro (por ejemplo, el dueño se lleva efectivo) y gasto (categoría + concepto + monto, por ejemplo hielo, insumos o pago pequeño a proveedor). Categorías de gasto configurables. Un movimiento equivocado se **anula** (queda visible y tachado, no suma); nunca se borra.

**Cerrar caja** (requiere `cerrarCaja`):

1. Contar efectivo: por denominaciones (billetes de 1000, 500, 200, 100, 50, 20; monedas de 20, 10, 5, 2, 1 y 0.50) o capturando el total directo.
2. En la misma pantalla, mientras se cuenta: efectivo esperado, efectivo contado y diferencia en vivo (sobrante en verde, faltante en rojo), con los totales del turno. Nota opcional. (Ya no es corte ciego: a pedido de Bruno, quien cierra ve cuánto debe haber.)
3. Confirmar: el turno queda cerrado con su resumen guardado (ya no cambia). Opción de imprimir el corte. Si hay ventas por subir: "Hay 3 ventas por subir; se subirán solas." (no impide cerrar). Si hay cuentas abiertas: "Hay 2 cuentas abiertas (Cuenta 3 · Luis, Cuenta 4). Se cobrarán en el turno que esté abierto." con la lista (tampoco impide cerrar).

**Cortes de caja:** historial (fecha, dispositivo, quién abrió y cerró, total vendido, diferencia) y detalle con reimpresión.

### 5.8 Ventas: historial y devoluciones

**Historial:** por defecto, hoy. Filtros: rango de fechas, método de pago, cajero, estado y búsqueda por folio. Cada fila: folio, hora, resumen de productos, total, métodos, cajero, estado (Pagada, Cancelada, Devuelta, Devuelta parcial) e insignia "Por subir" si aplica.

**Detalle:** vista del ticket y acciones:

- **Ver ticket**, **Reimprimir ticket** y **Reimprimir comanda** (si la venta tiene productos de cocina; una por pedido si la venta viene de una cuenta con varios), ambos con `*** REIMPRESIÓN ***`. Las ventas con cuenta muestran "Cuenta 12".
- **Cancelar venta:** solo si el turno de esa venta sigue abierto y la venta está pagada. Motivo obligatorio. Requiere `cancelarVentas` o autorización. La venta queda "Cancelada" y deja de contar en totales (el dinero se devolvió en el momento). Si tenía productos de cocina y la comanda está activada, ofrece "Imprimir aviso a cocina": una comanda con "COMANDA CANCELADA", "NO PREPARAR", la cuenta (o el folio en ventas sin cuenta) y los productos, para avisar en barra (también queda el botón "Imprimir comanda cancelada" en el detalle).
- **Devolución:** para ventas pagadas o devueltas parcialmente, de cualquier turno. Se eligen líneas y cantidades (o todo), método de reembolso (en efectivo requiere un turno abierto en este dispositivo) y motivo. Requiere `cancelarVentas` o autorización. El monto se calcula proporcional al descuento (ver §6). Crea un registro en `devoluciones`, suma a `devuelto` de la venta y cambia su estado. El efectivo devuelto resta del efectivo esperado del turno donde se hizo la devolución.

**Devoluciones:** lista con filtros por fecha, con enlace a la venta original.

### 5.9 Gastos de caja

Se registran desde Caja › Movimientos como tipo gasto (ver 5.7): concepto, monto, categoría, fecha y usuario. Ejemplos: compra de hielo, insumos, pago pequeño a proveedor. "Cambio para caja" se registra como **entrada** (dinero que entra al cajón). Los reportes muestran gastos por categoría.

### 5.10 Reportes

Requiere `verReportes`. Rango: Hoy, Ayer, Esta semana, Este mes o Personalizado (máximo 92 días).

- **Resumen:** ventas brutas, cancelaciones (número e importe), devoluciones, ventas netas, número de ventas, ticket promedio, descuentos, totales por efectivo, tarjeta y transferencia, gastos. Barras por hora (si el rango es un día) o por día.
- **Productos:** producto, categoría, cantidad, importe y porcentaje; ordenable por importe o cantidad; los 10 más vendidos destacados.
- **Categorías:** cantidad e importe por categoría.
- **Cajeros:** ventas, total, ticket promedio y cancelaciones por cajero.
- **Cortes:** cortes del rango con su diferencia.
- **Exportar CSV** de cada pestaña (UTF-8 con BOM para que Excel respete acentos).
- La tablet guarda los últimos 35 días, así que esos rangos funcionan sin conexión (con el aviso "Sin conexión: puede faltar información reciente de otros dispositivos."). Rangos más antiguos se consultan al servidor y requieren internet: "Sin conexión: solo están disponibles los últimos 35 días."

### 5.11 Usuarios

Solo Administrador. Lista con nombre, rol y estado. Crear o editar: nombre, rol, PIN (4–6 dígitos, único, con confirmación) y activo sí/no. Los usuarios no se borran, se desactivan (las ventas guardan su nombre). No se puede desactivar ni cambiar de rol al último Administrador activo. **Roles y permisos:** matriz editable para Encargado y Cajero.

### 5.12 Configuración

Solo Administrador.

- **Negocio:** nombre, logo (comprimido), dirección, teléfono, RFC (opcional) y categorías de gasto.
- **Impuestos y descuentos:** precios incluyen IVA (sí por defecto), tasa (16 %), mostrar desglose de IVA en el ticket; permitir descuentos y porcentaje máximo.
- **Pagos:** tarjeta y transferencia activadas o no (efectivo siempre), cuentas bancarias para transferencia (banco, titular, CLABE, cuenta o tarjeta, alias) y referencia de transferencia obligatoria sí/no.
- **Ticket:** mostrar logo, dirección, teléfono, RFC y cajero, mensaje final y QR. **Comanda de cocina:** "Imprimir comanda de cocina" (activado por defecto), orden de impresión de la venta rápida, donde ticket y comanda salen juntos ("Cocina primero" por defecto o "Cliente primero") y copias de la comanda (1–3, por defecto 1; en la impresora del sistema las copias se eligen en el diálogo). Vista previa en vivo del ticket y de la comanda, lado a lado (al ancho de la impresora de la tablet).
- **Impresora** (por dispositivo, se guarda localmente y no se sincroniza). La impresora real es una térmica de 58 mm por Bluetooth ("58-LL thermal printer") y la tablet es Android con Chrome.
  - Tipo de conexión: **Bluetooth** (Web Bluetooth), **RawBT** (app de Android, para Bluetooth clásico) o **Sistema** (diálogo de impresión del navegador). Solo aparecen las que el dispositivo soporta; si no hay ninguna directa queda Sistema con la explicación.
  - Bluetooth: "Buscar impresora" (desde un toque), nombre de la impresora elegida, estado (Conectada / Desconectada / Buscando), "Reconectar" y "Olvidar impresora". Al abrir la app se reconecta sola a la impresora guardada. Si al buscar no aparece nada: "No se encontró la impresora…" y la sugerencia de cambiar a RawBT (probablemente es Bluetooth clásico).
  - RawBT: nota de qué es y cómo instalarla. Si la app no responde: "No se pudo abrir RawBT. Revisa que esté instalada en la tablet."
  - Ancho de papel: 58 mm (32 columnas, por defecto) u 80 mm (48 columnas). Aplica a venta, reimpresión, corte y vista previa.
  - Opciones (Bluetooth y RawBT): densidad (Baja, Normal, Alta), líneas de avance al final (0–8, por defecto 3), "Cortar papel al final" (apagado por defecto; muchas de 58 mm no tienen cortador) y copias (1–3). Para todas: "Imprimir automáticamente" (comandas al enviar a cocina y tickets al cobrar).
  - "Imprimir prueba": ticket de ejemplo con acentos, ñ, signo de pesos, una línea de totales ($1,234.50) y el logo si está activado. Si no hay logo o no carga, sale solo el nombre del negocio.
- **Dispositivo:** nombre, prefijo de folio, tipo, bloqueo automático (minutos, 0 = nunca) y estado del almacenamiento persistente.

## 6. Cálculos (fuente de verdad para las pruebas)

Todo en centavos enteros. Redondeo al centavo más cercano (mitades hacia arriba).

- `precioBase = precio del tamaño elegido` (o el precio del producto si no tiene tamaños)
- `extrasIngredientes = max(0, ingredientes elegidos − incluidos del tamaño)` (elegir menos no descuenta)
- `precioUnitario = precioBase + extrasIngredientes × precioIngredienteExtra + Σ precioExtra de las opciones elegidas`
- `importeLinea = precioUnitario × cantidad`
- `subtotal = Σ importeLinea`
- Descuento en porcentaje `p`: `redondear(subtotal × p / 100)`. En monto `m`: `min(m, subtotal)`.
- `neto = subtotal − descuento`
- **IVA incluido** (por defecto): `total = neto`; `base = redondear(total / (1 + tasa))`; `iva = total − base`.
- **IVA no incluido:** `iva = redondear(neto × tasa)`; `total = neto + iva`.
- Pago en efectivo: `monto = min(recibido, pendiente)`; `cambio = recibido − monto`.
- Reembolso de una devolución: `redondear(Σ importeLinea devuelta × total / subtotal)`, sin exceder `total − devuelto`.
- `efectivoEsperado = fondoInicial + Σ efectivo de ventas no canceladas del turno + entradas − retiros − gastos − devoluciones en efectivo del turno` (movimientos anulados no cuentan).
- `diferencia = contado − esperado` (positiva = sobrante, negativa = faltante).

| # | Caso | Resultado esperado |
|---|---|---|
| A | Latte Mediano $75 + Almendra $10, cantidad 2; Brownie $45 | precio unitario $85; subtotal $215.00 |
| B | A con descuento 10 %, IVA incluido 16 % | descuento $21.50; total $193.50; base $166.81; IVA $26.69 |
| C | Como B pero IVA no incluido | IVA $30.96; total $224.46 |
| D | Total $193.50, efectivo recibido $200 | cambio $6.50 |
| E | Total $150: efectivo recibido $100, luego tarjeta $50 | pendiente $0; cambio $0 |
| F | Total $150: tarjeta $100, luego efectivo recibido $100 | efectivo aplicado $50; cambio $50 |
| G | Descuento de $60 sobre subtotal $45 | descuento $45; total $0; se confirma sin pagos |
| H | Fondo $500; ventas en efectivo $1,250; entrada $200; retiro $300; gasto $80; devolución en efectivo $45; contado $1,510 | esperado $1,525; diferencia −$15 (faltante) |
| I | Devolver 1 Brownie ($45) de la venta B | reembolso $40.50 |
| J | Latte Grande $85 + Avena $10 + 1 shot $15 + Vainilla $10 + Caramelo $10 | $130; una tercera opción de Jarabes (máx. 2) no se permite |
| K | Crepa Grande $75 (incluye 2), ingrediente extra $5, con 4 ingredientes | $85 (2 extra) |
| L | Crepa Chica $55 (incluye 2) con 1 ingrediente | $55 (no descuenta) |
| M | Crepa con máximo 5 y mínimo 1 | no deja elegir un sexto; sin ingredientes no se puede agregar |

## 7. Flujos críticos y presupuesto de toques

Desde la pantalla de venta con el carrito vacío y la caja abierta:

| Flujo | Toques | Secuencia |
|---|---|---|
| Americano chico, efectivo exacto | ≤ 5 | Americano → Agregar → Cobrar → Exacto → Confirmar cobro |
| Brownie, tarjeta | ≤ 4 | Brownie → Cobrar → Tarjeta → Pagado con tarjeta |
| Latte mediano con almendra, efectivo $100 | ≤ 7 | Latte → Mediano → Almendra → Agregar → Cobrar → $100 → Confirmar cobro |

La venta rápida (borrador sin cuenta → Cobrar) conserva esos mismos toques: abrir la cuenta, el pedido y la venta ocurren al confirmar el pago, sin pasos extra. Con cuentas abiertas: enviar un pedido nuevo = producto(s) → Enviar a cocina; cobrar una cuenta = la cuenta en la barra (o su tarjeta en Cuentas) → Cobrar → método → confirmar.

Cada flujo termina en "Cobro listo"; el toque de "Nueva venta" cierra la venta anterior y no cuenta en la siguiente.

Estos flujos llevan prueba e2e que cuenta los toques.

## 8. Casos borde

- **Recarga o cierre a media venta:** el carrito se recupera.
- **Venta sin conexión y luego la app se cierra:** la venta y su operación pendiente quedan en la tablet (IndexedDB) y se suben al volver la conexión (ver `02-arquitectura.md` §6).
- **Sesión del dispositivo expirada o cuenta desactivada:** se pide iniciar sesión otra vez sin perder las ventas pendientes de subir.
- **Escritura rechazada al sincronizar:** aviso persistente con el folio para el Administrador y botón "Reintentar".
- **Dos dispositivos con el mismo prefijo:** se valida al configurar el dispositivo (con conexión) y se advierte.
- **Recarga o cierre con cuentas abiertas:** las cuentas y sus pedidos viven en la tablet y se suben solos; el borrador de cada cuenta también se recupera.
- **Dos tablets agregando a la misma cuenta:** cada pedido es un registro nuevo (solo se inserta), así que no se pisan; el número de comanda puede repetirse si ocurre a la vez y solo afecta a la etiqueta impresa.
- **Cuentas abiertas con más de 35 días:** nunca se borran de la tablet ni quedan fuera de la sincronización mientras sigan abiertas.
- **Tablets con la versión anterior:** hay que actualizar todas antes de crear la primera cuenta (una versión vieja no entiende las tablas nuevas).
- **Ventas anteriores a las cuentas:** quedan como venta directa (sin cuenta) y siguen funcionando en reportes, devoluciones, ticket público e historial.
- **Caja abierta varios días:** se permite, con aviso en Inicio.
- **Producto eliminado o con precio cambiado mientras está en el carrito:** la línea conserva lo que tenía al agregarse.
- **Ventas anteriores a los tamaños:** no traen `tamano` ni `ingredientes`; se muestran e imprimen como antes (el tamaño venía dentro de los modificadores).
- **Grupo global "Tamaño" de versiones anteriores:** la migración lo convierte en tamaños de cada producto que lo usaba (precio base + precio extra, la opción por defecto primero) y lo elimina.
- **Último Administrador:** no se puede desactivar ni degradar.
- **PIN repetido:** no se permite.
- **Reloj del dispositivo incorrecto:** fuera de alcance; se documenta en el README.
