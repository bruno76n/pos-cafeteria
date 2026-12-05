// Esquemas Zod de todas las entidades (docs/02-arquitectura.md §5). Los usan la app y la API.
// Viven en esquemas/ por entidad; este archivo es el índice (el servidor lo importa como esquemas.js).
export * from './esquemas/comunes.js';
export * from './esquemas/negocio.js';
export * from './esquemas/menu.js';
export * from './esquemas/caja.js';
export * from './esquemas/ventas.js';
export * from './esquemas/cuentas.js';
export * from './esquemas/sync.js';
