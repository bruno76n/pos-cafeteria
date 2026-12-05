import { contadorInicial } from '@/dominio/folios';
import { configNueva, menuDeEjemplo, type MenuEjemplo } from '@/dominio/menuEjemplo';
import { ahoraISO } from '@/dominio/fechas';
import { crearPin } from '@/dominio/pin';
import type { Usuario } from '@/dominio/tipos';
import { bd, guardarMeta, leerMeta } from '../bd';
import { avisar, guardar, operacion } from './base';

// Dispositivo, asistente inicial y menú de ejemplo.

/**
 * Configura (o reconfigura) este dispositivo. El contador de folios arranca en el mayor entre
 * el de los dispositivos que usaban ese prefijo y el folio más alto de las ventas locales con él.
 */
export async function configurarDispositivo(datos: {
  nombre: string;
  tipo: 'caja' | 'consulta';
  prefijo: string | null;
}) {
  const id = (await leerMeta('dispositivoId')) ?? crypto.randomUUID();
  const actual = await bd.dispositivos.get(id);
  let ultimoFolio = actual?.ultimoFolio ?? 0;
  if (datos.prefijo && datos.prefijo !== actual?.prefijo) {
    const conPrefijo = await bd.dispositivos.filter((d) => d.prefijo === datos.prefijo).toArray();
    const folios = (await bd.ventas.where('folio').startsWith(`${datos.prefijo}-`).toArray()).map(
      (v) => v.folio,
    );
    ultimoFolio = contadorInicial(
      datos.prefijo,
      Math.max(0, ...conPrefijo.map((d) => d.ultimoFolio)),
      folios,
    );
  }
  const registro = await guardar('dispositivos', {
    id,
    ...datos,
    nombre: datos.nombre.trim(),
    ultimoFolio,
    activo: actual?.activo ?? true,
  });
  await guardarMeta('dispositivoId', id);
  return registro;
}

/** Guarda un menú completo con sus operaciones (llamar dentro de una transacción con esas tablas). */
async function escribirMenu(menu: MenuEjemplo) {
  await bd.categorias.bulkPut(menu.categorias);
  await bd.gruposModificadores.bulkPut(menu.gruposModificadores);
  await bd.ingredientes.bulkPut(menu.ingredientes);
  await bd.productos.bulkPut(menu.productos);
  await bd.outbox.bulkAdd([
    ...menu.categorias.map((c) => operacion('categorias', 'crear', c.id, c)),
    ...menu.gruposModificadores.map((g) => operacion('gruposModificadores', 'crear', g.id, g)),
    ...menu.ingredientes.map((i) => operacion('ingredientes', 'crear', i.id, i)),
    ...menu.productos.map((p) => operacion('productos', 'crear', p.id, p)),
  ]);
}

/**
 * Asistente inicial: configuración del negocio, Administrador y, si se pide, el menú de ejemplo
 * (sin sus usuarios demo). Todo en una transacción.
 */
export async function inicializarNegocio(datos: {
  nombreNegocio: string;
  admin: { nombre: string; pin: string };
  cargarMenu: boolean;
}): Promise<Usuario> {
  const ahora = ahoraISO();
  const config = { id: 'general' as const, datos: configNueva(datos.nombreNegocio), actualizadoEn: ahora };
  const admin: Usuario = {
    id: crypto.randomUUID(),
    nombre: datos.admin.nombre.trim(),
    rol: 'admin',
    ...(await crearPin(datos.admin.pin)),
    activo: true,
    actualizadoEn: ahora,
  };
  await bd.transaction(
    'rw',
    [bd.config, bd.usuarios, bd.categorias, bd.gruposModificadores, bd.ingredientes, bd.productos, bd.outbox],
    async () => {
      await bd.config.put(config);
      await bd.usuarios.put(admin);
      await bd.outbox.bulkAdd([
        operacion('config', 'crear', config.id, config),
        operacion('usuarios', 'crear', admin.id, admin),
      ]);
      if (datos.cargarMenu) await escribirMenu(menuDeEjemplo(ahora));
    },
  );
  avisar();
  return admin;
}

/** "Cargar menú de ejemplo": categorías, grupos, ingredientes y productos del ejemplo (sin usuarios). */
export async function cargarMenuDeEjemplo() {
  await bd.transaction(
    'rw',
    [bd.categorias, bd.gruposModificadores, bd.ingredientes, bd.productos, bd.outbox],
    () => escribirMenu(menuDeEjemplo(ahoraISO())),
  );
  avisar();
}
