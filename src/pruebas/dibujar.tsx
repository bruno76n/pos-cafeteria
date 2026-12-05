import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach } from 'vitest';

// Dibuja componentes en jsdom sin librerías extra (React + act). Se desmonta todo después de cada prueba.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const montados: { raiz: Root; contenedor: HTMLElement }[] = [];

afterEach(() => {
  for (const { raiz, contenedor } of montados.splice(0)) {
    act(() => raiz.unmount());
    contenedor.remove();
  }
});

export function dibujar(ui: ReactNode) {
  const contenedor = document.createElement('div');
  document.body.append(contenedor);
  const raiz = createRoot(contenedor);
  montados.push({ raiz, contenedor });
  act(() => raiz.render(ui));
  return { contenedor, redibujar: (otro: ReactNode) => act(() => raiz.render(otro)) };
}

/** Nombre accesible aproximado: aria-label o el texto. */
export const nombreDe = (el: Element) => el.getAttribute('aria-label') ?? el.textContent?.trim() ?? '';

/** El botón (o enlace) con ese nombre; falla con la lista de los que hay. */
export function boton(contenedor: ParentNode, nombre: string | RegExp): HTMLElement {
  const todos = [...contenedor.querySelectorAll<HTMLElement>('button, a, [role="button"]')];
  const elegido = todos.find((b) =>
    typeof nombre === 'string' ? nombreDe(b) === nombre : nombre.test(nombreDe(b)),
  );
  if (!elegido) throw new Error(`No hay botón "${String(nombre)}". Hay: ${todos.map(nombreDe).join(' | ')}`);
  return elegido;
}

export const tocar = (el: HTMLElement) => act(() => el.click());
