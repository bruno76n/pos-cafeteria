import { describe, expect, test, vi } from 'vitest';
import { Boton } from '@/componentes/Boton';
import { boton, dibujar, tocar } from '@/pruebas/dibujar';
import { TablaTocable } from './TablaTocable';

const filas = [
  { id: 'a', numero: 1, nombre: 'Luis', total: '$45.00' },
  { id: 'b', numero: 2, nombre: 'Mesa 4', total: '$0.00' },
];

describe('TablaTocable', () => {
  test('cada fila es un botón con sus celdas y la acción al final; las acciones de la fila van aparte', () => {
    const alTocar = vi.fn();
    const alCobrar = vi.fn();
    const { contenedor } = dibujar(
      <TablaTocable
        etiqueta="Cuentas abiertas"
        columnas={[
          { titulo: 'Cuenta', celda: (f) => `Cuenta ${f.numero}` },
          { titulo: 'Nombre', pista: 'minmax(8rem, 1fr)', celda: (f) => f.nombre },
          { titulo: 'Total', alinear: 'derecha', celda: (f) => f.total },
        ]}
        filas={filas}
        clave={(f) => f.id}
        accion="Abrir"
        alTocar={alTocar}
        acciones={(f) => <Boton onClick={() => alCobrar(f.id)}>Cobrar</Boton>}
      />,
    );

    const lista = contenedor.querySelector('[role="list"]')!;
    expect(lista.getAttribute('aria-label')).toBe('Cuentas abiertas');
    expect(lista.querySelectorAll('li')).toHaveLength(2);
    // Los encabezados se ven, pero el lector de pantalla lee cada fila completa.
    expect(contenedor.querySelector('[aria-hidden]')?.textContent).toBe('CuentaNombreTotal');

    const fila = boton(contenedor, /^Cuenta 2/);
    expect(fila.textContent).toBe('Cuenta 2Mesa 4$0.00Abrir');
    tocar(fila);
    expect(alTocar).toHaveBeenCalledWith(filas[1]);

    const cobrar = [...contenedor.querySelectorAll('button')].filter((b) => b.textContent === 'Cobrar');
    expect(cobrar).toHaveLength(2);
    expect(fila.contains(cobrar[1]!)).toBe(false);
    tocar(cobrar[0]!);
    expect(alCobrar).toHaveBeenCalledWith('a');
    expect(alTocar).toHaveBeenCalledTimes(1);
  });
});
