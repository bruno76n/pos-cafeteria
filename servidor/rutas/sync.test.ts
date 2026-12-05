import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { categoriaPrueba } from '../../src/dominio/datosPrueba.js';
import { crearApp } from '../app.js';
import { firmarToken, hashContrasena } from '../auth.js';
import { crearBasePrueba } from '../db/basePrueba.js';
import type { ConexionBaseDatos } from '../db/cliente.js';
import { MENSAJE_FALTA_MIGRACION } from '../db/errores.js';
import { categorias, cuentas, dispositivos } from '../db/esquema.js';
import { leerCambios } from './sync.js';

// Pull con una tabla que falla (Fase 20): p. ej. una migración sin aplicar en producción.

const SECRETO = 'secreto-de-prueba';
let conexion: ConexionBaseDatos;

async function insertarCategoria(id: string) {
  const { actualizadoEn, ...c } = categoriaPrueba('cafes');
  await conexion.db.insert(categorias).values({ ...c, id, actualizadoEn: new Date(actualizadoEn) });
}

beforeAll(async () => {
  conexion = await crearBasePrueba();
  await conexion.db
    .insert(cuentas)
    .values({ id: 'cuenta-1', correo: 'caja@demo.test', hashContrasena: await hashContrasena('demo1234') });
}, 30_000);
afterAll(() => conexion.cerrar());

describe('pull con una tabla que falla', () => {
  test('una tabla inexistente no tumba el pull de las demás y se avisa', async () => {
    await insertarCategoria('cat-1');
    await conexion.db.execute(sql`ALTER TABLE pedidos RENAME TO pedidos_fuera`);
    try {
      const pagina = await leerCambios(conexion.db, 0);
      expect(pagina.filas.map((f) => f.tabla)).toEqual(['categorias']);
      expect(pagina.errores).toEqual([{ tabla: 'pedidos', mensaje: MENSAJE_FALTA_MIGRACION }]);
      expect(pagina.rev).toBe(pagina.filas[0]!.rev);
    } finally {
      await conexion.db.execute(sql`ALTER TABLE pedidos_fuera RENAME TO pedidos`);
    }
  });

  test('una tabla con filas que no se puede leer corta la página antes de su primera fila', async () => {
    const desde = (await leerCambios(conexion.db, 0)).rev;
    await insertarCategoria('cat-2');
    await conexion.db.insert(dispositivos).values({
      id: 'caja-9',
      nombre: 'Caja 9',
      tipo: 'caja',
      prefijo: 'Z',
      ultimoFolio: 0,
      actualizadoEn: new Date(),
    });
    await insertarCategoria('cat-3');
    await conexion.db.execute(sql`ALTER TABLE dispositivos RENAME COLUMN activo TO activo_fuera`);
    try {
      const pagina = await leerCambios(conexion.db, desde);
      // cat-2 baja; cat-3 espera detrás del dispositivo para que el cursor no lo brinque.
      expect(pagina.filas.map((f) => f.registro.id)).toEqual(['cat-2']);
      expect(pagina.errores).toEqual([{ tabla: 'dispositivos', mensaje: MENSAJE_FALTA_MIGRACION }]);
      expect(pagina.hayMas).toBe(false);
    } finally {
      await conexion.db.execute(sql`ALTER TABLE dispositivos RENAME COLUMN activo_fuera TO activo`);
    }
    // Arreglada la base, el siguiente pull desde el mismo cursor trae lo que faltaba.
    const pagina = await leerCambios(conexion.db, desde);
    expect(pagina.filas.map((f) => f.registro.id)).toEqual(['cat-2', 'caja-9', 'cat-3']);
    expect(pagina.errores).toBeUndefined();
  });
});

describe('respuestas de la API', () => {
  test('nada se guarda en caché (tampoco /api/salud)', async () => {
    const app = crearApp({ db: conexion.db, jwtSecret: SECRETO });
    const res = await app.request('/api/salud');
    expect(res.headers.get('Cache-Control')).toBe('no-store');
  });

  test('un error por migración sin aplicar lo dice en vez de "Error del servidor."', async () => {
    const app = crearApp({ db: conexion.db, jwtSecret: SECRETO });
    const token = await firmarToken('cuenta-1', SECRETO);
    await conexion.db.execute(sql`ALTER TABLE operaciones_aplicadas RENAME TO operaciones_fuera`);
    try {
      const { actualizadoEn: _, ...c } = categoriaPrueba('cafes');
      const res = await app.request('/api/sync/push', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          operaciones: [
            {
              id: crypto.randomUUID(),
              creadaEn: new Date().toISOString(),
              tabla: 'categorias',
              tipo: 'crear',
              registroId: 'cat-9',
              datos: { ...c, id: 'cat-9', actualizadoEn: new Date().toISOString() },
            },
          ],
        }),
      });
      expect(res.status).toBe(500);
      expect(await res.json()).toEqual({ error: MENSAJE_FALTA_MIGRACION });
      expect(res.headers.get('Cache-Control')).toBe('no-store');
    } finally {
      await conexion.db.execute(sql`ALTER TABLE operaciones_fuera RENAME TO operaciones_aplicadas`);
    }
  });
});
