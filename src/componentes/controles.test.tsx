import { act, useState } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { boton, dibujar, tocar } from '@/pruebas/dibujar';
import { configPrueba, ventaPrueba } from '@/pruebas/datosPrueba';
import { construirTicketVenta } from '@/impresion/ticket';
import { Boton } from './Boton';
import { Campo } from './Campo';
import { Fila } from './Fila';
import { Insignia } from './Insignia';
import { Interruptor } from './Interruptor';
import { Panel } from './Panel';
import { Switch } from './Switch';
import { Tabla } from './Tabla';
import { aplicarTecla, TecladoNumerico } from './TecladoNumerico';
import { VistaTicket } from './VistaTicket';

describe('Boton', () => {
  test('cada variante usa su color; dinero es verde pantano', () => {
    const { contenedor } = dibujar(
      <>
        <Boton variante="primario">Guardar</Boton>
        <Boton variante="dinero">Cobrar</Boton>
        <Boton>Volver</Boton>
      </>,
    );
    expect(boton(contenedor, 'Guardar').className).toContain('bg-tinta');
    expect(boton(contenedor, 'Cobrar').className).toContain('bg-pantano');
    expect(boton(contenedor, 'Volver').className).toContain('border-borde');
    expect(boton(contenedor, 'Volver').getAttribute('type')).toBe('button');
  });
});

describe('Switch', () => {
  function Prueba() {
    const [valor, setValor] = useState<'hoy' | 'ayer'>('hoy');
    return (
      <Switch
        etiqueta="Rango"
        opciones={[
          { valor: 'hoy', texto: 'Hoy' },
          { valor: 'ayer', texto: 'Ayer' },
        ]}
        valor={valor}
        alCambiar={setValor}
      />
    );
  }

  test('marca la opción elegida y cambia al tocar otra', () => {
    const { contenedor } = dibujar(<Prueba />);
    expect(contenedor.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Rango');
    expect(boton(contenedor, 'Hoy').getAttribute('aria-pressed')).toBe('true');
    tocar(boton(contenedor, 'Ayer'));
    expect(boton(contenedor, 'Ayer').getAttribute('aria-pressed')).toBe('true');
    expect(boton(contenedor, 'Hoy').getAttribute('aria-pressed')).toBe('false');
  });

  test('con etiqueta visible usa fieldset y leyenda', () => {
    const { contenedor } = dibujar(
      <Switch
        etiqueta="Tema"
        etiquetaVisible
        opciones={[{ valor: 'a', texto: 'A' }]}
        valor="a"
        alCambiar={() => {}}
      />,
    );
    expect(contenedor.querySelector('legend')?.textContent).toBe('Tema');
  });
});

describe('Tabla', () => {
  const filas = [
    { id: 'a', folio: 'A-1', total: 100 },
    { id: 'b', folio: 'A-2', total: 250 },
  ];
  const columnas = [
    { titulo: 'Folio', celda: (f: (typeof filas)[number]) => f.folio },
    { titulo: 'Total', alinear: 'derecha' as const, celda: (f: (typeof filas)[number]) => f.total },
  ];

  test('dibuja encabezados y filas; la fila elegida se marca y se toca', () => {
    const alElegir = vi.fn();
    const { contenedor } = dibujar(
      <Tabla
        etiqueta="Ventas"
        columnas={columnas}
        filas={filas}
        clave={(f) => f.id}
        elegida="b"
        alElegir={alElegir}
      />,
    );
    expect([...contenedor.querySelectorAll('th')].map((t) => t.textContent)).toEqual(['Folio', 'Total']);
    const renglones = contenedor.querySelectorAll('tbody tr');
    expect(renglones).toHaveLength(2);
    expect(renglones[1]!.getAttribute('aria-selected')).toBe('true');
    expect(renglones[1]!.lastElementChild!.className).toContain('text-right');
    tocar(renglones[0] as HTMLElement);
    expect(alElegir).toHaveBeenCalledWith(filas[0]);
    act(() => renglones[1]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));
    expect(alElegir).toHaveBeenLastCalledWith(filas[1]);
  });

  test('sin filas muestra el texto de vacío', () => {
    const { contenedor } = dibujar(
      <Tabla etiqueta="Ventas" columnas={columnas} filas={[]} clave={(f) => f.id} vacio="Sin ventas hoy" />,
    );
    expect(contenedor.textContent).toContain('Sin ventas hoy');
  });
});

describe('controles de formulario', () => {
  test('Interruptor cambia al tocarse y respeta deshabilitado', () => {
    const alCambiar = vi.fn();
    const { contenedor, redibujar } = dibujar(
      <Interruptor etiqueta="Imprimir al cobrar" activo={false} alCambiar={alCambiar} />,
    );
    const sw = contenedor.querySelector<HTMLElement>('[role="switch"]')!;
    expect(sw.getAttribute('aria-checked')).toBe('false');
    tocar(sw);
    expect(alCambiar).toHaveBeenCalledWith(true);
    redibujar(<Interruptor etiqueta="Imprimir al cobrar" activo alCambiar={alCambiar} deshabilitado />);
    expect(sw.getAttribute('aria-checked')).toBe('true');
    expect((sw as HTMLButtonElement).disabled).toBe(true);
  });

  test('Campo enlaza su etiqueta y anuncia el error', () => {
    const { contenedor } = dibujar(<Campo etiqueta="Nombre" error="Escribe un nombre" />);
    const entrada = contenedor.querySelector('input')!;
    expect(contenedor.querySelector('label')!.htmlFor).toBe(entrada.id);
    expect(entrada.getAttribute('aria-invalid')).toBe('true');
    expect(document.getElementById(entrada.getAttribute('aria-describedby')!)?.textContent).toBe(
      'Escribe un nombre',
    );
  });

  test('TecladoNumerico manda cada tecla y aplicarTecla arma el monto', () => {
    const alTecla = vi.fn();
    const { contenedor } = dibujar(<TecladoNumerico alTecla={alTecla} />);
    tocar(boton(contenedor, '7'));
    tocar(boton(contenedor, 'Borrar'));
    expect(alTecla.mock.calls).toEqual([['7'], ['borrar']]);
    expect(aplicarTecla(aplicarTecla('0', '5'), '00')).toBe('500');
    expect(aplicarTecla('123456', '7')).toBe('123456');
  });

  test('Insignia, Fila y Panel dibujan su contenido', () => {
    const { contenedor } = dibujar(
      <Panel titulo="Efectivo" acciones={<Boton>Contar</Boton>}>
        <Fila etiqueta="Esperado" descripcion="Fondo + ventas">
          $3,260.00
        </Fila>
        <Insignia tono="exito">Abierta</Insignia>
      </Panel>,
    );
    expect(contenedor.querySelector('h2')?.textContent).toBe('Efectivo');
    expect(contenedor.textContent).toContain('EsperadoFondo + ventas$3,260.00');
    expect(contenedor.textContent).toContain('Abierta');
    expect(boton(contenedor, 'Contar')).toBeTruthy();
  });

  test('VistaTicket muestra el ticket como documento', () => {
    const doc = construirTicketVenta(ventaPrueba(), configPrueba);
    const { contenedor } = dibujar(<VistaTicket doc={doc} etiqueta="Ticket A-000123" />);
    const documento = contenedor.querySelector('[role="document"]')!;
    expect(documento.getAttribute('aria-label')).toBe('Ticket A-000123');
    expect(documento.textContent).toContain('A-000123');
  });
});
