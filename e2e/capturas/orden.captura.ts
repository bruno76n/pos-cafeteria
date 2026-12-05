import { expect, test, type Page } from '@playwright/test';
import {
  conectarBluetooth,
  entrarCon,
  irAVentaConCajaAbierta,
  nuevaVenta,
  panelVenta,
  PIN,
  prepararDispositivo,
} from '../ayudas';
import { capturar } from './capturar';

// Capturas de Orden y Opciones de producto (rediseño B, agente 1), en docs/diseno/capturas/orden/.

const irAOrden = (page: Page) =>
  page
    .getByRole('navigation', { name: 'Secciones' })
    .getByRole('link', { name: 'Orden', exact: true })
    .click();

const porEnviar = (page: Page) => panelVenta(page).getByRole('region', { name: 'Por enviar' });

async function crepaDulce(page: Page, ingredientes: string[], { agregar = true } = {}) {
  await page.getByRole('tab', { name: 'Crepas' }).click();
  await page.getByRole('button', { name: /^Crepa dulce/ }).click();
  const opciones = page.getByRole('dialog', { name: 'Crepa dulce' });
  await opciones.getByRole('button', { name: /^Grande/ }).click();
  for (const i of ingredientes) await opciones.getByRole('button', { name: i }).click();
  if (agregar) await opciones.getByRole('button', { name: /^Agregar/ }).click();
}

async function latte(page: Page) {
  await page.getByRole('tab', { name: 'Cafés' }).click();
  await page
    .getByRole('button', { name: /^Latte/ })
    .first()
    .click();
  const opciones = page.getByRole('dialog', { name: 'Latte' });
  await opciones.getByRole('button', { name: /^Mediano/ }).click();
  await opciones.getByRole('button', { name: /Almendra/ }).click();
  await opciones.getByRole('button', { name: 'Más' }).click();
  await opciones.getByRole('button', { name: /^Agregar/ }).click();
}

const postre = async (page: Page, nombre: RegExp) => {
  await page.getByRole('tab', { name: 'Postres' }).click();
  await page.getByRole('button', { name: nombre }).click();
};

async function cobrarExacto(page: Page) {
  await panelVenta(page)
    .getByRole('button', { name: /^Cobrar/ })
    .click();
  const cobro = page.getByRole('dialog', { name: 'Cobro', exact: true });
  await cobro.getByRole('button', { name: 'Exacto' }).click();
  await cobro.getByRole('button', { name: 'Confirmar cobro' }).click();
  await nuevaVenta(page);
}

test('caja cerrada y catálogo vacío', async ({ page }) => {
  await prepararDispositivo(page, 'K', 'Caja 1');
  await entrarCon(page, PIN.dueno);
  await irAOrden(page);
  await expect(page.getByRole('button', { name: 'Abrir caja' })).toBeVisible();
  await capturar(page, 'orden', '01-sin-caja');

  await irAVentaConCajaAbierta(page);
  // Sin productos en esta tablet (solo para la imagen: se vacía la tabla local).
  await page.evaluate(
    () =>
      new Promise<void>((listo) => {
        const peticion = indexedDB.open('pos-cafeteria');
        peticion.onsuccess = () => {
          const tx = peticion.result.transaction('productos', 'readwrite');
          tx.objectStore('productos').clear();
          tx.oncomplete = () => listo();
        };
      }),
  );
  await page.reload();
  await entrarCon(page, PIN.dueno);
  await expect(page.getByText('Aún no hay productos.')).toBeVisible();
  await capturar(page, 'orden', '02-catalogo-vacio');
});

test('venta, opciones, cuentas y diálogos', async ({ page }) => {
  await prepararDispositivo(page, 'M', 'Caja 1');
  await entrarCon(page, PIN.dueno);
  await irAVentaConCajaAbierta(page);
  await capturar(page, 'orden', '03-venta-vacia');

  // Unas ventas para que aparezca Favoritos.
  await crepaDulce(page, ['Nutella', 'Plátano']);
  await postre(page, /^Brownie/);
  await cobrarExacto(page);
  await latte(page);
  await postre(page, /^Galleta de chispas/);
  await cobrarExacto(page);

  // Venta sin cuenta con varias líneas por enviar.
  await page.getByRole('tab', { name: 'Favoritos' }).click();
  await page.getByRole('button', { name: /^Brownie/ }).click();
  await page.getByRole('button', { name: /^Brownie/ }).click();
  await latte(page);
  await crepaDulce(page, ['Nutella', 'Fresa', 'Nuez']);
  await page.getByRole('tab', { name: 'Favoritos' }).click();
  await capturar(page, 'orden', '04-venta-sin-cuenta');

  // Opciones de crepa: Grande con 3 ingredientes (1 extra), antes de agregar.
  await crepaDulce(page, ['Nutella', 'Plátano', 'Fresa'], { agregar: false });
  await capturar(page, 'orden', '05-opciones-crepa');
  await page.getByRole('dialog', { name: 'Crepa dulce' }).getByRole('button', { name: 'Cancelar' }).click();

  // Opciones de una bebida con grupos de opciones y el mínimo sin cumplir en la crepa salada.
  await page.getByRole('tab', { name: 'Cafés' }).click();
  await page
    .getByRole('button', { name: /^Latte/ })
    .first()
    .click();
  await page
    .getByRole('dialog', { name: 'Latte' })
    .getByRole('button', { name: /^Avena/ })
    .click();
  await capturar(page, 'orden', '06-opciones-latte');
  await page.getByRole('dialog', { name: 'Latte' }).getByRole('button', { name: 'Cancelar' }).click();
  await page.getByRole('tab', { name: 'Crepas' }).click();
  await page.getByRole('button', { name: /^Crepa salada/ }).click();
  await capturar(page, 'orden', '07-opciones-falta-ingrediente');
  await page.getByRole('dialog', { name: 'Crepa salada' }).getByRole('button', { name: 'Cancelar' }).click();

  // Cuenta con comanda enviada y algo por enviar, con una línea elegida para cambiarla.
  await panelVenta(page).getByPlaceholder('Nombre del cliente').fill('Luis');
  await panelVenta(page)
    .getByRole('button', { name: /^Enviar a cocina/ })
    .click();
  await expect(panelVenta(page).getByText('Luis', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Favoritos' }).click();
  await page.getByRole('button', { name: /^Galleta de chispas/ }).click();
  await latte(page);
  await porEnviar(page).getByRole('button').filter({ hasText: 'Latte' }).click();
  await capturar(page, 'orden', '08-cuenta-con-comandas');

  // Más cuentas en la barra: una enviada y otra solo con borrador.
  await page
    .getByRole('navigation', { name: 'Cuentas abiertas' })
    .getByRole('button', { name: 'Nueva cuenta' })
    .click();
  await postre(page, /^Pay de queso/);
  await panelVenta(page).getByPlaceholder('Nombre del cliente').fill('Terraza');
  await panelVenta(page)
    .getByRole('button', { name: /^Enviar a cocina/ })
    .click();
  await expect(panelVenta(page).getByText('Terraza', { exact: true })).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Cuentas abiertas' })
    .getByRole('button', { name: 'Nueva cuenta' })
    .click();
  await panelVenta(page).getByPlaceholder('Nombre del cliente').fill('Ana María');
  await latte(page);
  await panelVenta(page)
    .getByRole('button', { name: /^Enviar a cocina/ })
    .click();
  await expect(panelVenta(page).getByText('Ana María', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Postres' }).click();
  await page.getByRole('button', { name: /^Brownie/ }).click();
  await page
    .getByRole('navigation', { name: 'Cuentas abiertas' })
    .getByRole('button', { name: /Luis/ })
    .click();
  await page.getByRole('tab', { name: 'Favoritos' }).click();
  await capturar(page, 'orden', '09-varias-cuentas');

  // Anular una línea enviada.
  await panelVenta(page).getByRole('button', { name: 'Anular Brownie' }).click();
  await expect(page.getByRole('dialog', { name: 'Anular Brownie' })).toBeVisible();
  await capturar(page, 'orden', '10-dialogo-anular');
  await page
    .getByRole('dialog', { name: 'Anular Brownie' })
    .getByRole('button', { name: 'Anular 1' })
    .click();
  await expect(panelVenta(page)).toContainText('anulación');
  await capturar(page, 'orden', '11-cuenta-con-anulacion');

  // Descuento con error de tope.
  await panelVenta(page).getByRole('button', { name: 'Descuento' }).click();
  const descuento = page.getByRole('dialog', { name: 'Descuento' });
  await descuento.getByLabel('Porcentaje').fill('60');
  await descuento.getByRole('button', { name: /^Aplicar/ }).click();
  await expect(descuento.getByRole('alert')).toBeVisible();
  await capturar(page, 'orden', '12-dialogo-descuento-error');
  await page.keyboard.press('Escape');

  // Cancelar la cuenta.
  await panelVenta(page).getByRole('button', { name: 'Acciones de la cuenta' }).click();
  await expect(page.getByRole('menu', { name: 'Acciones de la cuenta' })).toBeVisible();
  await capturar(page, 'orden', '13-menu-cuenta');
  await page.getByRole('menuitem', { name: 'Cancelar cuenta' }).click();
  await expect(page.getByRole('dialog', { name: /^Cancelar Cuenta \d+ · Luis/ })).toBeVisible();
  await capturar(page, 'orden', '14-dialogo-cancelar-cuenta');
  await page.keyboard.press('Escape');

  // Pulsación larga: marcar no disponible.
  await page.getByRole('tab', { name: 'Postres' }).click();
  await page.getByRole('button', { name: /^Pan de plátano/ }).hover();
  await page.mouse.down();
  await page.waitForTimeout(900);
  await page.mouse.up();
  await page
    .getByRole('dialog', { name: /^¿Marcar Pan de plátano/ })
    .getByRole('button', { name: 'Marcar no disponible' })
    .click();
  await expect(page.getByRole('button', { name: /^Pan de plátano/ })).toContainText('No disponible');
  await capturar(page, 'orden', '15-producto-no-disponible');
});

test('error al imprimir la comanda', async ({ page }) => {
  // Impresora Bluetooth simulada que se conecta pero no recibe nada.
  await page.addInitScript(() => {
    const caracteristica = {
      uuid: '0000ff02-0000-1000-8000-00805f9b34fb',
      properties: { write: true, writeWithoutResponse: true },
      writeValueWithoutResponse: async () => {
        throw new DOMException('GATT Server is disconnected.', 'NetworkError');
      },
      writeValue: async () => {
        throw new DOMException('GATT Server is disconnected.', 'NetworkError');
      },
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
  await prepararDispositivo(page, 'N', 'Caja 2');
  await entrarCon(page, PIN.dueno);
  await conectarBluetooth(page);
  await irAVentaConCajaAbierta(page);
  await crepaDulce(page, ['Cajeta', 'Nuez']);
  await panelVenta(page).getByPlaceholder('Nombre del cliente').fill('Marta');
  await panelVenta(page)
    .getByRole('button', { name: /^Enviar a cocina/ })
    .click();
  await expect(panelVenta(page).getByRole('button', { name: 'Reintentar comanda' })).toBeVisible({
    timeout: 15_000,
  });
  await capturar(page, 'orden', '16-error-comanda');
});
