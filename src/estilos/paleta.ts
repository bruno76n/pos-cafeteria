// Colores de los grupos del menú (dirección B): cada grupo guarda el `fondo` de uno de estos pares
// en `categoria.color` y sus productos lo heredan, también dentro de Favoritos. El texto es el par
// oscuro del mismo tono (todos los pares pasan de 8:1).

export interface ColorGrupo {
  id: string;
  nombre: string;
  fondo: string;
  texto: string;
}

export const PALETA_GRUPOS: readonly ColorGrupo[] = [
  { id: 'indigo', nombre: 'Índigo', fondo: '#e8eaf6', texto: '#2e3a7d' },
  { id: 'durazno', nombre: 'Durazno', fondo: '#ffe1ad', texto: '#5b3500' },
  { id: 'verde', nombre: 'Verde', fondo: '#d3f0bf', texto: '#1f4612' },
  { id: 'cafe', nombre: 'Café', fondo: '#f1d6c2', texto: '#5c2b0c' },
  { id: 'rosa', nombre: 'Rosa', fondo: '#ffd0dc', texto: '#6a1328' },
  { id: 'hielo', nombre: 'Hielo', fondo: '#d4e8f7', texto: '#123d5c' },
  { id: 'lavanda', nombre: 'Lavanda', fondo: '#e6dcf5', texto: '#3f2466' },
  { id: 'menta', nombre: 'Menta', fondo: '#c9efe6', texto: '#0d4a3e' },
  { id: 'limon', nombre: 'Limón', fondo: '#f5ecb0', texto: '#4d4100' },
  { id: 'pizarra', nombre: 'Pizarra', fondo: '#e3e6ea', texto: '#2b333d' },
];

const porId = (id: string) => PALETA_GRUPOS.find((c) => c.id === id)!;

/** La pestaña Favoritos (sus productos conservan el color de su grupo). */
export const COLOR_FAVORITOS = porId('indigo');

/** Colores de la paleta anterior (fuertes, para franjas) → su par equivalente en B. */
const ANTERIORES: Record<string, string> = {
  '#6b4226': 'cafe',
  '#2f7ca6': 'hielo',
  '#b8862b': 'limon',
  '#a83e5b': 'rosa',
  '#5e6b73': 'pizarra',
  '#4b7f52': 'verde',
  '#7a5aa6': 'lavanda',
  '#c2553a': 'durazno',
};

/**
 * El par de colores de un grupo a partir de lo que guarda (`categoria.color`). Acepta los colores
 * de la paleta anterior, que pueden seguir en la base, y cae en Pizarra si no lo reconoce.
 */
export function colorDeGrupo(color: string | null | undefined): ColorGrupo {
  const valor = (color ?? '').toLowerCase();
  return (
    PALETA_GRUPOS.find((c) => c.fondo === valor) ??
    (ANTERIORES[valor] ? porId(ANTERIORES[valor]) : undefined) ??
    porId('pizarra')
  );
}

/** Color sugerido para un grupo nuevo: el siguiente de la paleta (sin Índigo, que es de Favoritos). */
export function colorParaGrupoNuevo(gruposExistentes: number): ColorGrupo {
  const elegibles = PALETA_GRUPOS.filter((c) => c.id !== COLOR_FAVORITOS.id);
  return elegibles[gruposExistentes % elegibles.length]!;
}
