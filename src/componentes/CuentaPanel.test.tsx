import { describe, expect, test, vi } from 'vitest';
import { boton, dibujar, tocar } from '@/pruebas/dibujar';
import { CuentaPanel, type PropsCuentaPanel } from './CuentaPanel';

const base: PropsCuentaPanel = {
  titulo: 'Cuenta 7',
  nombre: 'Luis',
  detalle: 'Abierta 8:40 por Ana · 12 min',
  comandas: [
    {
      id: 'p1',
      titulo: 'Comanda 1 · enviada 8:42',
      lineas: [
        { id: 'l1', cantidad: 1, nombre: 'Crepa dulce', detalle: 'Grande: Nutella, Fresa', importe: 8500 },
      ],
      accion: { texto: 'Reimprimir', etiqueta: 'Reimprimir comanda 1', alTocar: () => {} },
    },
  ],
  porEnviar: [{ id: 'l2', cantidad: 2, nombre: 'Crepa salada', nota: 'Bien dorada', importe: 12000 }],
  totales: [{ etiqueta: 'Subtotal', valor: 20500 }],
  total: 20500,
};

describe('CuentaPanel', () => {
  test('encabezado, comandas enviadas, por enviar y total', () => {
    const { contenedor } = dibujar(<CuentaPanel {...base} />);
    const panel = contenedor.querySelector('aside')!;
    expect(panel.getAttribute('aria-label')).toBe('Cuenta 7');
    expect(panel.querySelector('h2')?.textContent).toBe('Cuenta 7');
    expect(panel.textContent).toContain('Luis');
    expect(contenedor.querySelector('[aria-label="Comanda 1 · enviada 8:42"]')?.textContent).toContain(
      'Crepa dulce$85.00Grande: Nutella, Fresa',
    );
    const porEnviar = contenedor.querySelector('[aria-label="Por enviar"]')!;
    expect(porEnviar.textContent).toContain('Por enviar · 2');
    expect(porEnviar.textContent).toContain('Nota: Bien dorada');
    expect(panel.textContent).toContain('Subtotal$205.00');
    expect(panel.textContent).toContain('Total$205.00');
  });

  test('los descuentos llevan el signo menos tipográfico', () => {
    const { contenedor } = dibujar(
      <CuentaPanel
        {...base}
        totales={[
          { etiqueta: 'Subtotal', valor: 20500 },
          { etiqueta: 'Descuento 10%', valor: -2050 },
        ]}
        total={18450}
      />,
    );
    expect(contenedor.querySelector('aside')!.textContent).toContain('Descuento 10%−$20.50');
  });

  test('Enviar a cocina con la cantidad, Cobrar en verde pantano con el total', () => {
    const enviar = vi.fn();
    const cobrar = vi.fn();
    const { contenedor } = dibujar(
      <CuentaPanel {...base} enviar={{ cantidad: 2, alTocar: enviar }} cobrar={{ alTocar: cobrar }} />,
    );
    tocar(boton(contenedor, 'Enviar a cocina · 2'));
    const cobro = boton(contenedor, 'Cobrar$205.00');
    expect(cobro.className).toContain('bg-pantano');
    tocar(cobro);
    expect(enviar).toHaveBeenCalledOnce();
    expect(cobrar).toHaveBeenCalledOnce();
  });

  test('sin nada por enviar el botón dice "Todo en cocina" y está deshabilitado', () => {
    const { contenedor } = dibujar(
      <CuentaPanel {...base} porEnviar={[]} enviar={{ cantidad: 0, alTocar: () => {} }} />,
    );
    expect((boton(contenedor, 'Todo en cocina') as HTMLButtonElement).disabled).toBe(true);
  });

  test('las líneas por enviar se eligen y la comanda se reimprime', () => {
    const alTocarLinea = vi.fn();
    const reimprimir = vi.fn();
    const comandas = [
      {
        ...base.comandas[0]!,
        accion: { texto: 'Reimprimir', etiqueta: 'Reimprimir comanda 1', alTocar: reimprimir },
      },
    ];
    const { contenedor } = dibujar(
      <CuentaPanel
        {...base}
        comandas={comandas}
        alTocarLinea={alTocarLinea}
        lineaElegida="l2"
        edicion={<p>Editando</p>}
      />,
    );
    const linea = boton(contenedor, /^2Crepa salada/);
    expect(linea.getAttribute('aria-pressed')).toBe('true');
    tocar(linea);
    expect(alTocarLinea).toHaveBeenCalledWith('l2');
    tocar(boton(contenedor, 'Reimprimir comanda 1'));
    expect(reimprimir).toHaveBeenCalledOnce();
    expect(contenedor.textContent).toContain('Editando');
  });

  test('Para aquí / Para llevar y vacío', () => {
    const alCambiar = vi.fn();
    const { contenedor } = dibujar(
      <CuentaPanel
        titulo="Venta actual"
        comandas={[]}
        porEnviar={[]}
        total={0}
        tipo={{ valor: 'aqui', alCambiar }}
        vacio="Toca un producto"
      />,
    );
    expect(boton(contenedor, 'Para aquí').getAttribute('aria-pressed')).toBe('true');
    tocar(boton(contenedor, 'Para llevar'));
    expect(alCambiar).toHaveBeenCalledWith('llevar');
    expect(contenedor.textContent).toContain('Toca un producto');
  });
});
