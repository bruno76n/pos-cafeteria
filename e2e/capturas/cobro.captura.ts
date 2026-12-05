import { expect, test, type Page } from '@playwright/test';
import {
  cobroListo,
  conectarBluetooth,
  entrarCon,
  irAVentaConCajaAbierta,
  panelVenta,
  PIN,
  prepararDispositivo,
} from '../ayudas';
import { capturar } from './capturar';

// Capturas del agente 2 (Cobro y Cambio y ticket): docs/diseno/capturas/cobro/.

/**
 * Impresora Bluetooth simulada (como `simularBluetooth` de las ayudas) que además se puede frenar
 * una vez (`window.demoraBT` en ms, para ver "Imprimiendo ticket…") o hacer fallar (`window.falloBT`).
 */
async function simularBluetoothControlable(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { demoraBT: number; falloBT: boolean };
    w.demoraBT = 0;
    w.falloBT = false;
    const caracteristica = {
      uuid: '0000ff02-0000-1000-8000-00805f9b34fb',
      properties: { write: true, writeWithoutResponse: true },
      writeValueWithoutResponse: async () => {
        if (w.falloBT) throw new DOMException('GATT Server is disconnected.', 'NetworkError');
        const demora = w.demoraBT;
        w.demoraBT = 0;
        await new Promise((r) => setTimeout(r, demora || 5));
      },
      writeValue: async () => {},
    };
    const servidor = {
      connected: false,
      connect: async () => ((servidor.connected = true), servidor),
      disconnect: () => (servidor.connected = false),
      getPrimaryServices: async () => [
        { uuid: '0000ff00-0000-1000-8000-00805f9b34fb', getCharacteristics: async () => [caracteristica] },
      ],
    };
    const dispositivo = Object.assign(new EventTarget(), {
      id: 'BT-58LL',
      name: '58-LL thermal printer',
      gatt: servidor,
      forget: async () => {},
    });
    Object.defineProperty(navigator, 'bluetooth', {
      configurable: true,
      value: { requestDevice: async () => dispositivo, getDevices: async () => [dispositivo] },
    });
  });
}

const cobro = (page: Page) => page.getByRole('dialog', { name: 'Cobro', exact: true });

/**
 * Vista previa del contrato con Orden (`panelCuenta`): mientras Orden no la pase, copia la CuentaPanel
 * del muestrario (/componentes, Cuenta 7 · Luis, $245.00) sin sus botones ni "Para aquí / Para
 * llevar", como la pasará Orden en solo lectura, y la pone a la derecha del cobro en 380 px.
 */
async function simularPanelCuenta(page: Page) {
  const muestrario = await page.context().newPage();
  await muestrario.goto('/componentes');
  const html = await muestrario.locator('aside[aria-label="Cuenta 7"]').evaluate((el) => el.outerHTML);
  await muestrario.close();
  await page.evaluate((html) => {
    const fila = document.querySelector('[role="dialog"][aria-label="Cobro"] > div:last-child');
    if (!fila) throw new Error('No se encontró la fila del cobro');
    const plantilla = document.createElement('template');
    plantilla.innerHTML = html;
    const copia = plantilla.content.firstElementChild as HTMLElement;
    copia.className = copia.className.replace(/sticky|top-0|h-\[720px\]|w-\[380px\]/g, '') + ' flex-1';
    // Las líneas por enviar quedan como texto; los demás botones y el tipo de orden se quitan.
    copia.querySelectorAll('li > button').forEach((b) => {
      const linea = document.createElement('div');
      linea.className = b.className;
      linea.append(...b.childNodes);
      b.replaceWith(linea);
    });
    copia.querySelectorAll('button, [role="group"]').forEach((b) => b.remove());
    copia.querySelectorAll('footer > div.flex.gap-2').forEach((d) => d.childElementCount || d.remove());
    const envoltura = document.createElement('div');
    envoltura.className = 'flex w-[380px] shrink-0 flex-col';
    envoltura.append(copia);
    fila.append(envoltura);
  }, html);
}

test('cobro y cambio y ticket', async ({ page }) => {
  await simularBluetoothControlable(page);
  await prepararDispositivo(page, 'C', 'Caja 1');
  await entrarCon(page, PIN.dueno);
  await conectarBluetooth(page);
  await irAVentaConCajaAbierta(page);

  // Cuenta 1 · Luis: Molletes y Pay de queso ($135), enviada a cocina.
  await page.getByRole('tab', { name: 'Alimentos' }).click();
  await page.getByRole('button', { name: /^Molletes/ }).click();
  await page.getByRole('tab', { name: 'Postres' }).click();
  await page.getByRole('button', { name: /^Pay de queso/ }).click();
  await panelVenta(page).getByPlaceholder('Nombre del cliente').fill('Luis');
  await panelVenta(page).getByRole('button', { name: 'Enviar a cocina' }).click();
  await expect(panelVenta(page).getByRole('list', { name: 'Enviado a cocina' })).toContainText('Comanda 1');

  // Efectivo
  await panelVenta(page)
    .getByRole('button', { name: /^Cobrar/ })
    .click();
  await expect(cobro(page)).toContainText('Total a cobrar$135.00');
  await capturar(page, 'cobro', '01-efectivo-vacio');
  await cobro(page).getByRole('button', { name: '$200', exact: true }).click();
  await expect(cobro(page)).toContainText('Cambio$65.00');
  await capturar(page, 'cobro', '02-efectivo-con-cambio');
  await cobro(page).getByRole('button', { name: '1', exact: true }).click();
  await cobro(page).getByRole('button', { name: '00', exact: true }).click();
  await expect(cobro(page)).toContainText('Falta$35.00');
  await capturar(page, 'cobro', '03-efectivo-falta');

  // Tarjeta y transferencia
  await cobro(page).getByRole('tab', { name: 'Tarjeta' }).click();
  await capturar(page, 'cobro', '04-tarjeta');
  await cobro(page).getByRole('tab', { name: 'Transferencia' }).click();
  await capturar(page, 'cobro', '05-transferencia');

  // Pago combinado: $100 en efectivo y el resto con tarjeta
  await cobro(page).getByRole('tab', { name: 'Efectivo' }).click();
  await cobro(page).getByRole('button', { name: '1', exact: true }).click();
  await cobro(page).getByRole('button', { name: '00', exact: true }).click();
  await cobro(page).getByRole('button', { name: 'Agregar pago' }).click();
  await expect(cobro(page).getByRole('complementary', { name: 'Pagos' })).toContainText('Pendiente$35.00');
  await capturar(page, 'cobro', '06-pago-combinado');

  // Cambio y ticket: con $200 recibidos
  await cobro(page)
    .getByRole('button', { name: /^Quitar/ })
    .click();
  await cobro(page).getByRole('tab', { name: 'Efectivo' }).click();
  await cobro(page).getByRole('button', { name: '$200', exact: true }).click();

  // Cambio y ticket: imprimiendo (la impresora tarda), impreso y con error
  await page.evaluate(() => ((window as unknown as { demoraBT: number }).demoraBT = 4_000));
  await cobro(page).getByRole('button', { name: 'Confirmar cobro' }).click();
  const listo = cobroListo(page);
  await expect(listo.getByRole('status')).toHaveText('Imprimiendo ticket…');
  await capturar(page, 'cobro', '07-listo-imprimiendo');
  await expect(listo.getByRole('status')).toHaveText('Ticket enviado a la impresora', { timeout: 15_000 });
  await capturar(page, 'cobro', '08-listo-impreso');
  await page.evaluate(() => ((window as unknown as { falloBT: boolean }).falloBT = true));
  await listo.getByRole('button', { name: 'Imprimir ticket' }).click();
  await expect(listo.getByRole('status')).not.toHaveText(/Imprimiendo|enviado/, { timeout: 15_000 });
  await capturar(page, 'cobro', '09-listo-error-impresion');
});

test('cobro con la cuenta a la derecha (vista previa)', async ({ page }) => {
  await prepararDispositivo(page, 'D', 'Caja 2');
  await entrarCon(page, PIN.dueno);
  await irAVentaConCajaAbierta(page);
  // $245.00, el total de la cuenta del muestrario.
  await page.getByRole('tab', { name: 'Alimentos' }).click();
  await page.getByRole('button', { name: /^Chapata de pollo/ }).click();
  await page.getByRole('button', { name: /^Croissant/ }).click();
  await page.getByRole('tab', { name: 'Postres' }).click();
  await page.getByRole('button', { name: /^Pan de plátano/ }).click();
  await panelVenta(page)
    .getByRole('button', { name: /^Cobrar/ })
    .click();
  await expect(cobro(page)).toContainText('Total a cobrar$245.00');
  await simularPanelCuenta(page);
  await capturar(page, 'cobro', '10-con-cuenta-efectivo');
  await cobro(page).getByRole('button', { name: 'Exacto' }).click();
  await capturar(page, 'cobro', '10b-con-cuenta-exacto');
  await cobro(page).getByRole('button', { name: '$500', exact: true }).click();
  await capturar(page, 'cobro', '11-con-cuenta-cambio');
  await cobro(page).getByRole('button', { name: '1', exact: true }).click();
  await cobro(page).getByRole('button', { name: '00', exact: true }).click();
  await cobro(page).getByRole('button', { name: 'Agregar pago' }).click();
  await capturar(page, 'cobro', '12-con-cuenta-pago-combinado');
  await cobro(page).getByRole('tab', { name: 'Transferencia' }).click();
  await capturar(page, 'cobro', '13-con-cuenta-transferencia');
});
