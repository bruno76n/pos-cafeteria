import { expect, test, type Page } from '@playwright/test';
import { entrarCon, PIN, prepararDispositivo } from '../ayudas';
import { capturar } from './capturar';

// Capturas del Menú (rediseño B): productos, edición, grupos, ingredientes y modificadores.
const foto = (page: Page, nombre: string) => capturar(page, 'menu', nombre);

const irA = async (page: Page, subseccion: string | RegExp) => {
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: 'Menú' }).click();
  await page.getByRole('link', { name: subseccion }).click();
};

/** Lleva el contenido (la sección que se desplaza) hasta que el elemento quede arriba. */
const desplazarA = async (page: Page, texto: string) => {
  await page.getByRole('heading', { name: texto, exact: true }).evaluate((el) => {
    const contenido = el.closest('section.overflow-y-auto')!;
    const panel = el.closest('section') ?? el;
    contenido.scrollTop += panel.getBoundingClientRect().top - contenido.getBoundingClientRect().top - 16;
  });
};

test('menú con datos', async ({ page }) => {
  await prepararDispositivo(page, 'M', 'Caja menú');
  await entrarCon(page, PIN.dueno);

  // Productos
  await irA(page, 'Productos');
  await expect(page.getByRole('list', { name: 'Productos' })).toBeVisible();
  await foto(page, '01-productos');
  await page.getByRole('group', { name: 'Filtrar por grupo' }).getByRole('button', { name: 'Cafés' }).click();
  await foto(page, '02-productos-cafes');

  // Producto nuevo y error de validación
  await page.getByRole('link', { name: 'Agregar producto' }).click();
  await expect(page.getByRole('heading', { name: 'Nuevo producto' })).toBeVisible();
  await foto(page, '03-producto-nuevo');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('alert')).toHaveText('Escribe el nombre.');
  await foto(page, '04-producto-error');

  // Crepa con tamaños e ingredientes
  await page.getByRole('link', { name: 'Cancelar' }).click();
  await page.getByRole('link', { name: 'Editar Crepa dulce' }).click();
  await expect(page.getByLabel('Incluidos en Chica')).toBeVisible();
  await foto(page, '05-crepa');
  await page.getByRole('button', { name: 'Elegir', exact: true }).click();
  await page.getByRole('button', { name: 'Dulces', exact: true }).click();
  await page.getByRole('button', { name: 'Marcar todos' }).click();
  await desplazarA(page, 'Se arma con ingredientes');
  await foto(page, '06-crepa-ingredientes');
  await desplazarA(page, 'Opciones adicionales');
  await foto(page, '07-crepa-opciones');

  // Grupos
  await page.getByRole('link', { name: 'Cancelar' }).click();
  await irA(page, /^(Grupos|Categorías)$/);
  await expect(page.getByRole('list', { name: 'Grupos' })).toBeVisible();
  await foto(page, '08-grupos');
  await page.getByRole('button', { name: 'Editar Crepas' }).click();
  await foto(page, '09-grupo-editar');
  await page
    .getByRole('complementary', { name: 'Editar Crepas' })
    .getByRole('button', { name: 'Cerrar' })
    .click();
  await page.getByRole('button', { name: 'Nuevo grupo' }).click();
  await page
    .getByRole('complementary', { name: 'Nuevo grupo' })
    .getByRole('button', { name: 'Guardar' })
    .click();
  await foto(page, '10-grupo-nuevo-error');

  // Ingredientes
  await irA(page, 'Ingredientes');
  await expect(page.getByRole('list', { name: 'Ingredientes' })).toBeVisible();
  await foto(page, '11-ingredientes');
  await page.getByRole('button', { name: 'Editar Nutella' }).click();
  await foto(page, '12-ingrediente-editar');

  // Modificadores
  await irA(page, 'Modificadores');
  await expect(page.getByRole('list', { name: 'Grupos de opciones' })).toBeVisible();
  await foto(page, '13-modificadores');
  await page.getByRole('button', { name: 'Editar Leche', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Editar Leche' })).toBeVisible();
  await foto(page, '14-modificador-editar');
});

test('precio bloqueado para la encargada', async ({ page }) => {
  await prepararDispositivo(page, 'N', 'Caja encargada');
  await entrarCon(page, PIN.encargada);
  await irA(page, 'Productos');
  await page.getByRole('link', { name: 'Editar Latte', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pedir autorización para cambiar el precio' })).toBeVisible();
  await foto(page, '15-producto-sin-permiso-de-precio');
});

test('menú vacío', async ({ page }) => {
  // Base vacía simulada: el servidor no tiene menú y lo que se sube no sale de la tablet.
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
  await page.getByLabel('Nombre del negocio').fill('Café Luna');
  await page.getByLabel('Nombre', { exact: true }).fill('Rosa');
  await page.getByLabel('PIN (4 a 6 números)').fill('4321');
  await page.getByLabel('Confirma el PIN').fill('4321');
  await page.getByRole('switch', { name: /^Cargar menú de ejemplo/ }).click();
  await page.getByRole('button', { name: 'Empezar' }).click();
  await expect(page).toHaveURL(/\/inicio$/);

  await irA(page, 'Productos');
  await expect(page.getByText('Aún no hay productos.')).toBeVisible();
  await foto(page, '16-productos-vacio');
  await irA(page, /^(Grupos|Categorías)$/);
  await foto(page, '17-grupos-vacio');
  await irA(page, 'Ingredientes');
  await foto(page, '18-ingredientes-vacio');
  await irA(page, 'Modificadores');
  await foto(page, '19-modificadores-vacio');
});
