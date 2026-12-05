import { act } from 'react';
import { afterEach, expect, test } from 'vitest';
import type { Turno } from '@/dominio/tipos';
import { dibujar } from '@/pruebas/dibujar';
import { bd } from './bd';
import { useTurnoAbierto } from './consultas';

/** Anota lo que el hook devuelve en cada render: cargando, cerrada o el id del turno. */
function VerTurno({ dispositivoId, vistos }: { dispositivoId: string | undefined; vistos: string[] }) {
  const turno = useTurnoAbierto(dispositivoId);
  vistos.push(turno === undefined ? 'cargando' : turno === null ? 'cerrada' : turno.id);
  return null;
}

const esperarConsultas = () => act(() => new Promise<void>((listo) => setTimeout(listo, 50)));

afterEach(async () => {
  await bd.turnos.clear();
});

test('el turno abierto carga sin pasar por "caja cerrada" mientras llega el dispositivo', async () => {
  await bd.turnos.put({ id: 't-abierto', dispositivoId: 'D1', estado: 'abierto', dia: '2026-12-04' } as Turno);
  const vistos: string[] = [];
  const { redibujar } = dibujar(<VerTurno dispositivoId={undefined} vistos={vistos} />);
  await esperarConsultas();
  redibujar(<VerTurno dispositivoId="D1" vistos={vistos} />);
  await esperarConsultas();

  expect(vistos.at(-1)).toBe('t-abierto');
  expect(vistos).not.toContain('cerrada');
});

test('sin turno abierto del dispositivo la caja está cerrada (los de otros dispositivos no cuentan)', async () => {
  await bd.turnos.bulkPut([
    { id: 't-otro', dispositivoId: 'D2', estado: 'abierto', dia: '2026-12-04' } as Turno,
    { id: 't-viejo', dispositivoId: 'D1', estado: 'cerrado', dia: '2026-12-03' } as Turno,
  ]);
  const vistos: string[] = [];
  dibujar(<VerTurno dispositivoId="D1" vistos={vistos} />);
  await esperarConsultas();

  expect(vistos.at(-1)).toBe('cerrada');
});
