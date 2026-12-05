import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { categoriaPrueba } from '../../src/dominio/datosPrueba.js';
import { crearBasePrueba } from '../db/basePrueba.js';
import type { ConexionBaseDatos } from '../db/cliente.js';
import { categorias } from '../db/esquema.js';
import { leerCambios } from './sync.js';

// Pull con una tabla que falla (Fase 20.1): p. ej. la migración 0006 sin aplicar en producción.

let conexion: ConexionBaseDatos;

beforeAll(async () => {
  conexion = await crearBasePrueba();
  const { actualizadoEn, ...cafes } = categoriaPrueba('cafes');
  await conexion.db.insert(categorias).values({ ...cafes, actualizadoEn: new Date(actualizadoEn) });
  await conexion.db.execute(sql`DROP TABLE pedidos`);
}, 30_000);
afterAll(() => conexion.cerrar());

describe('pull con una tabla que falla (reproducción)', () => {
  test.fails('una tabla inexistente no tumba el pull de las demás', async () => {
    const pagina = await leerCambios(conexion.db, 0);
    expect(pagina.filas.map((f) => f.tabla)).toEqual(['categorias']);
  });
});
