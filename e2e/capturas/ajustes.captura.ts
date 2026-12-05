import { expect, test, type Page } from '@playwright/test';
import { entrarCon, escribirPin, leerServidor, PIN, prepararDispositivo, simularBluetooth } from '../ayudas';
import { capturar } from './capturar';

// Capturas del área 8 (rediseño B): PIN y acceso, Usuarios y roles, y cada subsección de Ajustes.
const foto = (page: Page, nombre: string) => capturar(page, 'ajustes', nombre);

const irA = async (page: Page, seccion: string, subseccion?: string) => {
  await page
    .getByRole('navigation', { name: 'Secciones', exact: true })
    .getByRole('link', { name: seccion, exact: true })
    .click();
  if (subseccion)
    await page
      .getByRole('navigation', { name: 'Subsecciones' })
      .getByRole('link', { name: subseccion, exact: true })
      .click();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
};

test('acceso, PIN, usuarios y ajustes', async ({ page, browser, request }) => {
  // Otra tablet de la cuenta (para "Otros dispositivos").
  const otra = await (await browser.newContext()).newPage();
  await prepararDispositivo(otra, 'B', 'Barra');
  await entrarCon(otra, PIN.dueno);
  await expect
    .poll(async () => (await leerServidor(request))('dispositivos').map((d) => d.nombre), { timeout: 30_000 })
    .toContain('Barra');
  await otra.context().close();

  await simularBluetooth(page);

  // Acceso: vacío, con error y sin internet.
  await page.goto('/acceso');
  await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible();
  await foto(page, 'acceso');
  await page.getByLabel('Correo').fill('caja@demo.test');
  await page.getByLabel('Contraseña').fill('mala');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await foto(page, 'acceso-error');
  await page.route('**/api/**', (ruta) => ruta.abort());
  await page.getByLabel('Contraseña').fill('demo1234');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('alert')).toContainText('internet');
  await foto(page, 'acceso-sin-internet');
  await page.unroute('**/api/**');
  await page.getByRole('button', { name: 'Entrar' }).click();

  // Configurar dispositivo: vacío, con la letra elegida y con una letra que ya usa otra caja.
  await expect(page).toHaveURL(/\/dispositivo$/);
  await expect(page.getByRole('button', { name: 'Guardar y continuar' })).toBeVisible();
  await foto(page, 'configurar-dispositivo');
  await page.getByRole('button', { name: 'Guardar y continuar' }).click();
  await foto(page, 'configurar-dispositivo-error');
  await page.getByLabel('Nombre').fill('Caja 1');
  await page.getByRole('button', { name: /^B / }).click();
  await foto(page, 'configurar-dispositivo-letra-usada');
  await page.getByRole('button', { name: 'A', exact: true }).click();
  await foto(page, 'configurar-dispositivo-lleno');
  await page.getByRole('button', { name: 'Guardar y continuar' }).click();

  // PIN: vacío, a medias e incorrecto.
  await expect(page).toHaveURL(/\/bloqueo$/);
  await expect(page.getByRole('heading', { name: 'Escribe tu PIN' })).toBeVisible();
  await foto(page, 'pin');
  await escribirPin(page, '12');
  await foto(page, 'pin-escribiendo');
  await page.getByRole('button', { name: 'Borrar' }).click();
  await page.getByRole('button', { name: 'Borrar' }).click();
  await escribirPin(page, '999999');
  await expect(page.getByRole('alert')).toHaveText('PIN incorrecto.');
  await foto(page, 'pin-incorrecto');
  await entrarCon(page, PIN.dueno);

  // Usuarios: lista, alta, alta con error y roles.
  await irA(page, 'Usuarios');
  await foto(page, 'usuarios');
  await page.getByRole('button', { name: 'Nuevo usuario' }).click();
  const alta = page.getByRole('dialog', { name: 'Nuevo usuario' });
  await foto(page, 'usuario-alta');
  await alta.getByLabel('Nombre').fill('Beto');
  await alta.getByLabel('PIN (4 a 6 números)').fill('1111');
  await alta.getByLabel('Confirma el PIN').fill('1111');
  await alta.getByRole('button', { name: 'Guardar' }).click();
  await expect(alta.getByRole('alert')).toBeVisible();
  await foto(page, 'usuario-alta-error');
  await alta.getByLabel('PIN (4 a 6 números)').fill('3456');
  await alta.getByLabel('Confirma el PIN').fill('3456');
  await alta.getByRole('button', { name: 'Guardar' }).click();
  await expect(alta).toBeHidden();
  await page.getByRole('button', { name: 'Editar Beto' }).click();
  await page.getByRole('dialog', { name: 'Editar Beto' }).getByRole('switch', { name: 'Activo' }).click();
  await page.getByRole('dialog', { name: 'Editar Beto' }).getByRole('button', { name: 'Guardar' }).click();
  await foto(page, 'usuarios-con-inactivo');
  await page.getByRole('button', { name: 'Editar Dueño' }).click();
  await foto(page, 'usuario-editar');
  await page.getByRole('button', { name: 'Cerrar' }).click();
  await irA(page, 'Usuarios', 'Roles y permisos');
  await foto(page, 'roles');

  // Ajustes, cada subsección.
  await irA(page, 'Ajustes', 'Negocio');
  await foto(page, 'ajustes-negocio');
  await page.getByLabel('Nombre del negocio').fill('');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await foto(page, 'ajustes-negocio-error');
  await irA(page, 'Ajustes', 'Impuestos');
  await foto(page, 'ajustes-impuestos');
  await page.getByLabel('Tasa de IVA (%)').fill('120');
  await foto(page, 'ajustes-impuestos-error');
  await irA(page, 'Ajustes', 'Pagos');
  await foto(page, 'ajustes-pagos');
  await page.getByRole('button', { name: 'Agregar cuenta' }).click();
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await foto(page, 'ajustes-pagos-cuenta-nueva');
  await irA(page, 'Ajustes', 'Ticket');
  await foto(page, 'ajustes-ticket');
  await page.getByRole('main').evaluate((m) => m.querySelector('section')?.scrollBy(0, 2000));
  await foto(page, 'ajustes-ticket-abajo');

  // Impresora: del sistema, Bluetooth sin impresora y conectada.
  await irA(page, 'Ajustes', 'Impresora');
  await foto(page, 'ajustes-impresora-sistema');
  await page.getByRole('button', { name: 'Bluetooth', exact: true }).click();
  await foto(page, 'ajustes-impresora-desconectada');
  await page.getByRole('button', { name: 'Buscar impresora' }).click();
  await expect(page.getByText('Conectada', { exact: true })).toBeVisible();
  await foto(page, 'ajustes-impresora-conectada');
  await page.getByRole('button', { name: 'Ticket', exact: true }).click();
  await page.getByRole('button', { name: '80 mm (48 columnas)' }).click();
  await foto(page, 'ajustes-impresora-80mm');

  await irA(page, 'Ajustes', 'Dispositivo');
  await foto(page, 'ajustes-dispositivo');
  await page.getByRole('switch', { name: 'Barra activa' }).click();
  await expect(page.getByText('Desactivada', { exact: true })).toBeVisible();
  await foto(page, 'ajustes-dispositivo-otra-desactivada');
  await page.getByRole('switch', { name: 'Barra activa' }).click();
  await page.getByRole('main').evaluate((m) => m.querySelector('section')?.scrollBy(0, 2000));
  await foto(page, 'ajustes-dispositivo-abajo');
  await page.getByRole('button', { name: 'Oscuro', exact: true }).click();
  await foto(page, 'ajustes-dispositivo-oscuro');
  await irA(page, 'Usuarios');
  await foto(page, 'usuarios-oscuro');
  await irA(page, 'Ajustes', 'Impresora');
  await foto(page, 'ajustes-impresora-oscuro');
  await irA(page, 'Ajustes', 'Dispositivo');
  await page.getByRole('button', { name: 'Claro', exact: true }).click();
  await page.getByRole('button', { name: 'Dueño' }).click();
  await page.getByRole('menuitem', { name: 'Bloquear' }).click();
  await expect(page.getByRole('heading', { name: 'Escribe tu PIN' })).toBeVisible();
  await foto(page, 'pin-con-negocio');
});

// Base vacía simulada (como bienvenida.spec): el servidor no tiene configuración.
test('bienvenida', async ({ page }) => {
  await page.route('**/api/sync/pull**', (ruta) =>
    ruta.fulfill({ json: { filas: [], rev: 0, hayMas: false } }),
  );
  await page.route('**/api/sync/push', (ruta) => ruta.abort());
  await page.goto('/acceso');
  await page.getByLabel('Correo').fill('caja@demo.test');
  await page.getByLabel('Contraseña').fill('demo1234');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.getByLabel('Nombre').fill('Caja 1');
  await page.getByRole('button', { name: 'A', exact: true }).click();
  await page.getByRole('button', { name: 'Guardar y continuar' }).click();
  await expect(page).toHaveURL(/\/bienvenida$/);
  await foto(page, 'bienvenida');
  await page.getByLabel('Nombre del negocio').fill('Café Luna');
  await page.getByLabel('Nombre', { exact: true }).fill('Rosa');
  await page.getByLabel('PIN (4 a 6 números)').fill('4321');
  await page.getByLabel('Confirma el PIN').fill('4322');
  await page.getByRole('button', { name: 'Empezar' }).click();
  await expect(page.getByRole('alert')).toHaveText('Los PIN no coinciden.');
  await foto(page, 'bienvenida-error');
});
