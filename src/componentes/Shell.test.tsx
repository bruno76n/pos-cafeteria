import { Coffee, Wallet } from 'lucide-react';
import { MemoryRouter } from 'react-router';
import { describe, expect, test } from 'vitest';
import { dibujar } from '@/pruebas/dibujar';
import { EncabezadoPantalla, Shell } from './Shell';
import { SwitchRutas } from './Switch';

const enlaces = [
  { a: '/venta', nombre: 'Orden', icono: Coffee, principal: true },
  { a: '/caja', nombre: 'Caja', icono: Wallet, insignia: 3, textoInsignia: '3 cuentas abiertas' },
];

describe('Shell', () => {
  test('riel con la sección activa en verde suave, insignia y marca del negocio', () => {
    const { contenedor } = dibujar(
      <MemoryRouter initialEntries={['/caja']}>
        <Shell negocio="Crepas Shop" enlaces={enlaces} derecha={<span>En línea</span>}>
          <p>contenido</p>
        </Shell>
      </MemoryRouter>,
    );
    const riel = contenedor.querySelector('nav[aria-label="Secciones"]')!;
    const caja = [...riel.querySelectorAll('a')].find((a) => a.textContent?.endsWith('Caja'))!;
    expect(caja.getAttribute('aria-current')).toBe('page');
    expect(caja.className).toContain('bg-pantano-suave');
    expect(caja.querySelector('[aria-label="3 cuentas abiertas"]')?.textContent).toBe('3');
    expect(contenedor.querySelector('header')!.textContent).toContain('Crepas Shop');
    expect(contenedor.querySelector('header')!.textContent).toContain('En línea');
    expect(contenedor.querySelector('main')!.textContent).toBe('contenido');
  });

  test('EncabezadoPantalla pone título y acciones en la barra superior', () => {
    const { contenedor } = dibujar(
      <MemoryRouter>
        <Shell negocio="Crepas Shop" enlaces={enlaces}>
          <EncabezadoPantalla
            titulo="Caja"
            detalle="Turno de Ana"
            acciones={<button type="button">Cerrar caja</button>}
          />
        </Shell>
      </MemoryRouter>,
    );
    const barra = contenedor.querySelector('header')!;
    expect(barra.querySelector('h1')?.textContent).toBe('Caja');
    expect(barra.textContent).toContain('Turno de Ana');
    expect(barra.textContent).toContain('Cerrar caja');
    expect(contenedor.querySelector('main')!.querySelector('h1')).toBeNull();
  });

  test('fuera del Shell el encabezado se dibuja en su lugar', () => {
    const { contenedor } = dibujar(<EncabezadoPantalla titulo="Componentes" />);
    expect(contenedor.querySelector('h1')?.textContent).toBe('Componentes');
  });
});

describe('SwitchRutas', () => {
  const enlacesVentas = [
    {
      a: '/ventas',
      texto: 'Historial',
      activa: (ruta: string) => ruta.startsWith('/ventas') && !ruta.startsWith('/ventas/devoluciones'),
    },
    { a: '/ventas/devoluciones', texto: 'Devoluciones' },
  ];
  const elegida = (ruta: string) => {
    const { contenedor } = dibujar(
      <MemoryRouter initialEntries={[ruta]}>
        <SwitchRutas etiqueta="Subsecciones" enlaces={enlacesVentas} />
      </MemoryRouter>,
    );
    return [...contenedor.querySelectorAll('a[aria-current="page"]')].map((a) => a.textContent);
  };

  test('`activa` decide la opción elegida aunque la ruta no sea la del enlace', () => {
    expect(elegida('/ventas')).toEqual(['Historial']);
    expect(elegida('/ventas/v-123')).toEqual(['Historial']);
    expect(elegida('/ventas/devoluciones')).toEqual(['Devoluciones']);
  });
});
