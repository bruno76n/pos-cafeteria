import { expect, test } from '@playwright/test';
import {
  cancelarCuentasAbiertas,
  conectarBluetoothAutomatico,
  entrarCon,
  irAVentaConCajaAbierta,
  panelVenta,
  PIN,
  prepararDispositivo,
  simularBluetooth,
} from './ayudas';

test.afterEach(async ({ request }) => cancelarCuentasAbiertas(request));

test('cobrar una cuenta con algo sin enviar imprime la comanda y también el ticket (Bluetooth)', async ({
  page,
}) => {
  // Fase 20.3: reproducción. Al tocar "Cobrar" se envía lo pendiente (sale su comanda) y al
  // confirmar el pago sale el ticket mientras la comanda sigue escribiéndose: Bluetooth rechaza la
  // segunda escritura y el ticket no sale. Se arregla en 20.4 (cola de impresión).
  test.fail();
  const impreso = await simularBluetooth(page);
  await prepararDispositivo(page, 'X', 'Caja X');
  await entrarCon(page, PIN.dueno);
  await conectarBluetoothAutomatico(page);
  await irAVentaConCajaAbierta(page);
  await page.getByRole('tab', { name: 'Postres' }).click();
  await page.getByRole('button', { name: /^Brownie/ }).click();
  await panelVenta(page).getByPlaceholder('Nombre del cliente').fill('Luis');
  await panelVenta(page).getByRole('button', { name: 'Enviar a cocina' }).click();
  await expect.poll(impreso).toContain('Comanda 1');

  await page.getByRole('button', { name: /^Brownie/ }).click();
  await panelVenta(page)
    .getByRole('button', { name: /^Cobrar/ })
    .click();
  const cobro = page.getByRole('dialog', { name: 'Cobro' });
  await cobro.getByRole('button', { name: 'Exacto' }).click();
  await cobro.getByRole('button', { name: 'Confirmar cobro' }).click();
  await expect.poll(impreso, { timeout: 8_000 }).toContain('Folio: X-');
  expect(await impreso()).toContain('Comanda 2');
});
