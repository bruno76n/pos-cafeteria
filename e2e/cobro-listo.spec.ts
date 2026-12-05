import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  cancelarCuentasAbiertas,
  cobroListo,
  conectarBluetooth,
  entrarCon,
  irAVentaConCajaAbierta,
  nuevaVenta,
  panelVenta,
  PIN,
  prepararDispositivo,
  simularBluetooth,
} from './ayudas';

test.afterEach(async ({ request }) => cancelarCuentasAbiertas(request));

/** Botones de la pantalla que miden menos de 64 px de alto (debe quedar vacío). */
const botonesChicos = (pantalla: Locator) =>
  pantalla
    .getByRole('button')
    .evaluateAll((botones) =>
      botones
        .map((b) => ({ boton: b.textContent?.trim(), alto: b.getBoundingClientRect().height }))
        .filter((b) => b.alto < 64),
    );

/** Cuántas veces salió el ticket de la venta en la impresora. */
const tickets = (texto: string) => texto.split('Folio: Y-').length - 1;

/** Abre una cuenta con un Brownie enviado a cocina y la cobra en efectivo exacto. */
async function cobrarCuentaEnviada(page: Page) {
  await irAVentaConCajaAbierta(page);
  await page.getByRole('tab', { name: 'Postres' }).click();
  await page.getByRole('button', { name: /^Brownie/ }).click();
  await panelVenta(page).getByPlaceholder('Nombre del cliente').fill('Itzel');
  await panelVenta(page).getByRole('button', { name: 'Enviar a cocina' }).click();
  await expect(panelVenta(page).getByRole('list', { name: 'Enviado a cocina' })).toContainText('Comanda 1');
  await panelVenta(page)
    .getByRole('button', { name: /^Cobrar/ })
    .click();
  const cobro = page.getByRole('dialog', { name: 'Cobro', exact: true });
  await cobro.getByRole('button', { name: 'Exacto' }).click();
  await cobro.getByRole('button', { name: 'Confirmar cobro' }).click();
}

test('cobrar una cuenta con algo sin enviar imprime la comanda y también el ticket (Bluetooth)', async ({
  page,
}) => {
  // Fase 20.3: al tocar "Cobrar" se envía lo pendiente (sale su comanda) y al confirmar el pago sale
  // el ticket mientras la comanda sigue escribiéndose. Sin cola, Bluetooth rechazaba la segunda
  // escritura y el ticket no salía.
  const impreso = await simularBluetooth(page);
  await prepararDispositivo(page, 'Y', 'Caja Y');
  await entrarCon(page, PIN.dueno);
  await conectarBluetooth(page);
  await irAVentaConCajaAbierta(page);
  await page.getByRole('tab', { name: 'Postres' }).click();
  await page.getByRole('button', { name: /^Brownie/ }).click();
  await panelVenta(page).getByPlaceholder('Nombre del cliente').fill('Itzel');
  await panelVenta(page).getByRole('button', { name: 'Enviar a cocina' }).click();
  await expect.poll(impreso).toContain('Comanda 1');

  await page.getByRole('button', { name: /^Brownie/ }).click();
  await panelVenta(page)
    .getByRole('button', { name: /^Cobrar/ })
    .click();
  const cobro = page.getByRole('dialog', { name: 'Cobro', exact: true });
  await cobro.getByRole('button', { name: 'Exacto' }).click();
  await cobro.getByRole('button', { name: 'Confirmar cobro' }).click();
  const listo = cobroListo(page);
  await expect(listo.getByRole('status')).toHaveText('Ticket enviado a la impresora', { timeout: 10_000 });
  expect(await impreso()).toContain('Folio: Y-');
  // La comanda 2 salió completa antes que el ticket.
  const texto = await impreso();
  expect(texto.indexOf('Comanda 2')).toBeGreaterThan(-1);
  expect(texto.indexOf('Comanda 2')).toBeLessThan(texto.indexOf('Folio: Y-'));
});

test('Cobro listo: con impresión automática el ticket sale una vez al entrar y "Imprimir ticket" lo reimprime', async ({
  page,
}) => {
  const impreso = await simularBluetooth(page);
  await prepararDispositivo(page, 'Y', 'Caja Y');
  await entrarCon(page, PIN.dueno);
  await conectarBluetooth(page);
  await cobrarCuentaEnviada(page);

  const listo = cobroListo(page);
  await expect(listo.getByRole('heading', { name: 'Cobro listo' })).toBeVisible();
  await expect(listo).toContainText(/Folio Y-\d{6}/);
  // La cuenta va en la tabla, como Total, Recibido y Pago: «Cuenta» y «1 · Itzel».
  await expect(listo).toContainText('Cuenta1 · Itzel');
  await expect(listo).toContainText('Cambio$0.00');
  await expect(listo).toContainText('Total$45.00');
  await expect(listo).toContainText('Recibido$45.00');
  await expect(listo).toContainText('PagoEfectivo');
  await expect(listo.getByRole('status')).toHaveText('Ticket enviado a la impresora', { timeout: 10_000 });
  expect(tickets(await impreso())).toBe(1);
  expect(await botonesChicos(listo)).toEqual([]);

  // Sale una sola vez: ni el doble efecto de desarrollo ni un segundo render lo repiten.
  await page.waitForTimeout(1_500);
  expect(tickets(await impreso())).toBe(1);

  // El botón reimprime.
  await listo.getByRole('button', { name: 'Imprimir ticket' }).click();
  await expect.poll(async () => tickets(await impreso()), { timeout: 10_000 }).toBe(2);
  await expect(listo.getByRole('status')).toHaveText('Ticket enviado a la impresora');

  // "Reimprimir comandas" vuelve a mandar la comanda de la cuenta, marcada como reimpresión.
  await listo.getByRole('button', { name: 'Reimprimir comanda' }).click();
  // Los bytes van en la página de códigos de la impresora: la Ó no llega como UTF-8.
  await expect.poll(impreso, { timeout: 10_000 }).toContain('*** REIMPRESI');
  await expect(listo.getByRole('status')).toHaveText('Comandas enviadas a la impresora');

  await nuevaVenta(page);
  await expect(panelVenta(page).getByRole('heading', { name: 'Venta actual' })).toBeVisible();
});

test('Cobro listo: sin impresión automática nada sale solo y "Imprimir ticket" manda el ticket', async ({
  page,
}) => {
  const impreso = await simularBluetooth(page);
  await prepararDispositivo(page, 'Y', 'Caja Y');
  await entrarCon(page, PIN.dueno);
  await conectarBluetooth(page, { automatica: false });
  await cobrarCuentaEnviada(page);

  const listo = cobroListo(page);
  await expect(listo.getByRole('heading', { name: 'Cobro listo' })).toBeVisible();
  await page.waitForTimeout(1_500);
  expect(await impreso()).toBe('');
  await expect(listo.getByRole('status')).toHaveText('');

  await listo.getByRole('button', { name: 'Imprimir ticket' }).click();
  await expect(listo.getByRole('status')).toHaveText('Ticket enviado a la impresora', { timeout: 10_000 });
  expect(tickets(await impreso())).toBe(1);

  // Como la comanda no salió al enviarse, aquí se imprime (sin marca de reimpresión).
  await listo.getByRole('button', { name: 'Imprimir comanda' }).click();
  await expect.poll(impreso, { timeout: 10_000 }).toContain('Comanda 1');
  expect(await impreso()).not.toContain('REIMPRESI');

  // Ningún botón baja de 64 px, tampoco en una tablet de 1024 × 768.
  expect(await botonesChicos(listo)).toEqual([]);
  await page.setViewportSize({ width: 1024, height: 768 });
  expect(await botonesChicos(listo)).toEqual([]);
});
