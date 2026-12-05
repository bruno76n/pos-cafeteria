import { expect, test, type Page } from '@playwright/test';
import {
  cancelarCuentasAbiertas,
  entrarCon,
  irAVentaConCajaAbierta,
  nuevaVenta,
  panelVenta,
  PIN,
  prepararDispositivo,
} from '../ayudas';
import { capturar } from './capturar';

// Capturas del rediseño de Caja (agente 5): caja cerrada, abierta, movimientos, cierre por pasos,
// corte cerrado, cortes y su detalle. Quedan en docs/diseno/capturas/caja/.

const foto = (page: Page, nombre: string) => capturar(page, 'caja', nombre);

const irA = async (page: Page, seccion: string, pestana?: string) => {
  await page
    .getByRole('navigation', { name: 'Secciones' })
    .getByRole('link', { name: seccion, exact: true })
    .click();
  if (pestana) await page.getByRole('link', { name: pestana, exact: true }).click();
};

/** Desplaza la pantalla (el `section` que hace scroll) hasta arriba o abajo. */
const desplazar = (page: Page, hacia: 'arriba' | 'abajo') =>
  page.evaluate((h) => {
    const s = [...document.querySelectorAll('main section')].find((e) => e.scrollHeight > e.clientHeight);
    s?.scrollTo({ top: h === 'arriba' ? 0 : s.scrollHeight });
  }, hacia);

async function vender(page: Page, categoria: string, producto: RegExp, metodo?: 'Tarjeta') {
  await page.getByRole('tab', { name: categoria }).click();
  await page.getByRole('button', { name: producto }).click();
  const opciones = page.getByRole('dialog').getByRole('button', { name: /^Agregar/ });
  if (await opciones.isVisible().catch(() => false)) await opciones.click();
  await panelVenta(page)
    .getByRole('button', { name: /^Cobrar/ })
    .click();
  const cobro = page.getByRole('dialog', { name: 'Cobro', exact: true });
  if (metodo) await cobro.getByRole('button', { name: metodo }).first().click();
  if (metodo === 'Tarjeta') {
    await cobro
      .getByRole('button', { name: /Pago aprobado|Confirmar cobro/ })
      .first()
      .click();
  } else {
    await cobro.getByRole('button', { name: 'Exacto' }).click();
    await cobro.getByRole('button', { name: 'Confirmar cobro' }).click();
  }
  await nuevaVenta(page);
}

async function registrar(page: Page, tipo: string, monto: string, concepto = '', categoria = '') {
  await page.getByRole('button', { name: `Registrar ${tipo}` }).click();
  const dialogo = page.getByRole('dialog', { name: `Registrar ${tipo}` });
  await dialogo.getByLabel('Monto').fill(monto);
  if (categoria) await dialogo.getByRole('button', { name: categoria, exact: true }).click();
  if (concepto) await dialogo.getByLabel(/Concepto/).fill(concepto);
  await dialogo.getByRole('button', { name: `Registrar ${tipo}` }).click();
  await expect(dialogo).toBeHidden();
}

test('caja: cerrada, abierta, movimientos, cierre y cortes', async ({ page, request }) => {
  await prepararDispositivo(page, 'K', 'Caja 1');
  await entrarCon(page, PIN.dueno);

  // Caja cerrada, sin cortes todavía.
  await irA(page, 'Caja');
  await expect(page.getByRole('button', { name: 'Abrir caja' })).toBeVisible();
  await foto(page, '01-caja-cerrada');
  await page.getByRole('button', { name: 'Abrir caja' }).click();
  await foto(page, '02-caja-cerrada-error');
  await irA(page, 'Caja', 'Movimientos');
  await foto(page, '03-movimientos-caja-cerrada');
  await irA(page, 'Caja', 'Cortes de caja');
  await foto(page, '04-cortes-vacio');

  // Abierta sin movimientos.
  await irA(page, 'Caja', 'Caja actual');
  await page.getByLabel('Fondo inicial').fill('500');
  await page.getByRole('button', { name: 'Abrir caja' }).click();
  await expect(page.getByRole('region', { name: 'Efectivo en caja' })).toBeVisible();
  await foto(page, '05-caja-abierta-sin-movimientos');
  await irA(page, 'Caja', 'Movimientos');
  await foto(page, '06-movimientos-vacio');

  // Ventas y movimientos.
  await irAVentaConCajaAbierta(page);
  await vender(page, 'Postres', /^Brownie/);
  await vender(page, 'Postres', /^Brownie/);
  await irA(page, 'Caja');
  await page.getByRole('button', { name: 'Registrar gasto' }).click();
  await page.getByRole('dialog', { name: 'Registrar gasto' }).getByRole('button', { name: 'Hielo' }).click();
  await foto(page, '07-dialogo-gasto');
  await page
    .getByRole('dialog', { name: 'Registrar gasto' })
    .getByRole('button', { name: 'Registrar gasto' })
    .click();
  await foto(page, '08-dialogo-gasto-error');
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await registrar(page, 'entrada', '200', 'Cambio para caja');
  await registrar(page, 'gasto', '80', 'Bolsa de hielo', 'Hielo');
  await registrar(page, 'retiro', '300', 'Se lleva el dueño');
  await page.getByRole('button', { name: 'Registrar entrada' }).click();
  await foto(page, '09-dialogo-entrada');
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await foto(page, '10-caja-con-movimientos');
  await desplazar(page, 'abajo');
  await foto(page, '11-caja-con-movimientos-abajo');
  await desplazar(page, 'arriba');

  // Movimientos: anular uno.
  await irA(page, 'Caja', 'Movimientos');
  const tabla = page.getByRole('table', { name: 'Movimientos del turno' });
  await tabla.getByRole('row').filter({ hasText: 'Retiro' }).getByRole('button', { name: 'Anular' }).click();
  await foto(page, '12-confirmar-anular');
  await page
    .getByRole('dialog', { name: '¿Anular el movimiento?' })
    .getByRole('button', { name: 'Anular' })
    .click();
  await expect(tabla.getByRole('row').filter({ hasText: 'Retiro' })).toContainText('Anulado');
  await foto(page, '13-movimientos');

  // Cierre: una cuenta abierta (paso 1), contar (paso 2), diferencia que falta y que sobra (paso 3).
  await irAVentaConCajaAbierta(page);
  await page.getByRole('tab', { name: 'Postres' }).click();
  await page.getByRole('button', { name: /^Brownie/ }).click();
  await panelVenta(page).getByPlaceholder('Nombre del cliente').fill('Luis');
  await panelVenta(page).getByRole('button', { name: 'Enviar a cocina' }).click();
  await irA(page, 'Caja', 'Caja actual');
  await expect(page.getByRole('status').filter({ hasText: 'cuenta abierta' })).toBeVisible();
  await foto(page, '14-cierre-cuentas-abiertas');
  await page.getByLabel('Piezas de Billete de $200', { exact: true }).fill('1');
  await page.getByRole('button', { name: 'Billete de $100', exact: true }).click();
  for (const t of ['1']) await page.getByRole('button', { name: t, exact: true }).click();
  await page.getByLabel('Piezas de Billete de $20', { exact: true }).fill('3');
  await expect(page.getByRole('status', { name: 'Diferencia' })).toContainText('Faltan');
  await foto(page, '15-cierre-falta');
  await page.getByLabel('Piezas de Billete de $500', { exact: true }).fill('1');
  await expect(page.getByRole('status', { name: 'Diferencia' })).toContainText('Sobran');
  await foto(page, '16-cierre-sobra');
  await page.getByRole('button', { name: 'Capturar total' }).click();
  await page.getByLabel('Efectivo contado').fill('400');
  await foto(page, '17-cierre-capturar-total');
  await page.getByRole('button', { name: 'Por denominaciones' }).click();
  await page.getByLabel('Piezas de Billete de $500', { exact: true }).fill('');
  await page.getByLabel('Nota (opcional)').fill('Faltó cambio');
  await desplazar(page, 'abajo');
  await foto(page, '18-cierre-abajo');
  await page.getByRole('button', { name: 'Cerrar caja' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Caja cerrada.' })).toBeVisible();
  await foto(page, '19-corte-cerrado');

  // Cortes y detalle.
  await page.getByRole('button', { name: 'Ir a Caja' }).click();
  await foto(page, '20-caja-cerrada-con-ultimo-corte');
  await irA(page, 'Caja', 'Cortes de caja');
  await foto(page, '21-cortes');
  await page.getByRole('row').filter({ hasText: 'Caja 1' }).first().click();
  await expect(page.getByRole('document', { name: 'Vista previa del ticket' })).toBeVisible();
  await foto(page, '22-detalle-corte');

  await cancelarCuentasAbiertas(request);
});

test('caja: cajero sin permiso para cerrar ni ver reportes', async ({ page }) => {
  const cambiarUsuario = async (actual: string, pin: string) => {
    await page.getByRole('button', { name: actual, exact: true }).click();
    await page.getByRole('menuitem', { name: 'Cambiar usuario' }).click();
    await entrarCon(page, pin);
  };
  const permiso = page.getByRole('switch', { name: 'Cerrar caja (Cajero)' });
  await prepararDispositivo(page, 'P', 'Caja 2');
  await entrarCon(page, PIN.dueno);
  await irA(page, 'Usuarios', 'Roles y permisos');
  await permiso.click();
  await expect(permiso).toHaveAttribute('aria-checked', 'false');
  await irAVentaConCajaAbierta(page, '300');

  await cambiarUsuario('Dueño', PIN.cajero);
  await irA(page, 'Caja');
  await expect(page.getByRole('button', { name: 'Pedir autorización para cerrar caja' })).toBeVisible();
  await foto(page, '23-sin-permiso-para-cerrar');

  await cambiarUsuario('Cajero', PIN.dueno);
  await irA(page, 'Usuarios', 'Roles y permisos');
  await permiso.click();
  await expect(permiso).toHaveAttribute('aria-checked', 'true');
});
