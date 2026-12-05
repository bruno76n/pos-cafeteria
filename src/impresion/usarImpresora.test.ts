import { expect, test } from 'vitest';
import type { TrabajoImpresion } from './comanda';
import { CONFIG_IMPRESORA_POR_DEFECTO } from './configImpresora';
import { ErrorImpresion, MENSAJES_IMPRESORA as M, type DriverImpresora } from './drivers';
import type { TicketDocumento } from './ticket';
import { enColaDeImpresion, falloDeTrabajos, mandarTrabajos, type EntornoImpresion } from './usarImpresora';

const doc = { columnas: 32 as const, lineas: [] };
const ambos: TrabajoImpresion[] = [
  { tipo: 'comanda', doc },
  { tipo: 'ticket', doc },
];
const perdida = new ErrorImpresion(M.conexionPerdida);

test('si falla solo la comanda, el error dice cuál', () => {
  expect(falloDeTrabajos(ambos, [{ tipo: 'comanda', error: perdida }])).toEqual({
    mensaje: M.comanda,
    ayuda: M.conexionPerdida,
    fallidos: ['comanda'],
  });
});

test('si falla solo el ticket, el error dice cuál', () => {
  expect(falloDeTrabajos(ambos, [{ tipo: 'ticket', error: perdida }])?.mensaje).toBe(M.ticketCliente);
});

test('si no sale nada, el error de la impresora', () => {
  const fallo = falloDeTrabajos(ambos, [
    { tipo: 'comanda', error: perdida },
    { tipo: 'ticket', error: perdida },
  ]);
  expect(fallo).toEqual({ mensaje: M.conexionPerdida, fallidos: ['comanda', 'ticket'] });
});

test('reimprimir solo la comanda que falla lo dice; sin errores no hay fallo', () => {
  expect(
    falloDeTrabajos([{ tipo: 'comanda', doc }], [{ tipo: 'comanda', error: new Error('x') }]),
  ).toMatchObject({
    mensaje: M.comanda,
    ayuda: M.noResponde,
  });
  expect(falloDeTrabajos(ambos, [])).toBeNull();
});

/** Impresora que, como Bluetooth, no acepta un trabajo mientras imprime otro. */
function impresoraDeUnoEnUno() {
  const impresos: string[] = [];
  let ocupada = false;
  const driver = {
    imprimir: async (doc: TicketDocumento) => {
      if (ocupada) throw new ErrorImpresion(M.conexionPerdida);
      ocupada = true;
      await new Promise((r) => setTimeout(r, 5));
      ocupada = false;
      const [linea] = doc.lineas;
      impresos.push(linea?.tipo === 'texto' ? linea.texto : '?');
    },
  } as unknown as DriverImpresora;
  const entorno: EntornoImpresion = {
    leerConfig: async () => CONFIG_IMPRESORA_POR_DEFECTO,
    driverDe: () => driver,
    esperar: async () => {},
  };
  return { impresos, entorno };
}

const docCon = (texto: string): TicketDocumento => ({ columnas: 32, lineas: [{ tipo: 'texto', texto }] });

test('cola: un envío mientras otro imprime espera su turno (comanda al enviar y ticket al cobrar)', async () => {
  const { impresos, entorno } = impresoraDeUnoEnUno();
  const [comanda, ticket] = await Promise.all([
    enColaDeImpresion(() => mandarTrabajos([{ tipo: 'comanda', doc: docCon('Comanda 2') }], entorno)),
    enColaDeImpresion(() => mandarTrabajos([{ tipo: 'ticket', doc: docCon('Folio: A-000001') }], entorno)),
  ]);
  expect(comanda).toEqual([]);
  expect(ticket).toEqual([]);
  expect(impresos).toEqual(['Comanda 2', 'Folio: A-000001']);
});

test('cola: un envío que falla no atora los siguientes', async () => {
  const roto = enColaDeImpresion(async () => {
    throw new Error('x');
  });
  await expect(roto).rejects.toThrow('x');
  expect(await enColaDeImpresion(async () => 'sigue')).toBe('sigue');
});

test('sin cola, dos envíos a la vez se pisan (lo que pasaba al cobrar una cuenta)', async () => {
  const { impresos, entorno } = impresoraDeUnoEnUno();
  const [, ticket] = await Promise.all([
    mandarTrabajos([{ tipo: 'comanda', doc: docCon('Comanda 2') }], entorno),
    mandarTrabajos([{ tipo: 'ticket', doc: docCon('Folio: A-000001') }], entorno),
  ]);
  expect(ticket).toHaveLength(1);
  expect(impresos).toEqual(['Comanda 2']);
});
