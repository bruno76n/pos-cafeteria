import { z } from 'zod';
import { centavosPositivos, id, sincronizable } from './comunes.js';

// Menú: categorías, grupos de modificadores, ingredientes, tamaños y productos.

export const esquemaCategoria = z.object({
  id,
  nombre: z.string().trim().min(1),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  orden: z.number().int(),
  activa: z.boolean(),
  ...sincronizable,
});

export const esquemaOpcionModificador = z.object({
  id,
  nombre: z.string().trim().min(1),
  precioExtra: centavosPositivos,
  porDefecto: z.boolean(),
  disponible: z.boolean(),
});

export const esquemaGrupoModificadores = z
  .object({
    id,
    nombre: z.string().trim().min(1),
    tipo: z.enum(['unico', 'multiple']),
    obligatorio: z.boolean(),
    min: z.number().int().nonnegative(),
    max: z.number().int().positive(),
    orden: z.number().int(),
    opciones: z.array(esquemaOpcionModificador),
    ...sincronizable,
  })
  .refine((g) => g.min <= g.max, { message: 'El mínimo no puede ser mayor que el máximo', path: ['min'] });

/** Ingrediente del catálogo (sin precio: el precio del extra lo define cada producto). */
export const esquemaIngrediente = z.object({
  id,
  nombre: z.string().trim().min(1),
  /** "Dulces", "Salados"… (opcional). */
  grupo: z.string().trim().min(1).nullable(),
  orden: z.number().int(),
  disponible: z.boolean(),
  ...sincronizable,
});

/** Tamaño propio de un producto. El primero es el que viene elegido en la venta. */
export const esquemaTamano = z.object({
  id,
  nombre: z.string().trim().min(1),
  precio: centavosPositivos,
  /** Ingredientes incluidos en este tamaño (solo cuenta si el producto se arma con ingredientes). */
  incluidos: z.number().int().nonnegative().default(0),
});

/** Producto que se arma con ingredientes del catálogo (crepas, baguettes…). */
export const esquemaArmado = z
  .object({
    /** Incluidos cuando el producto no tiene tamaños (con tamaños, cada tamaño trae los suyos). */
    incluidos: z.number().int().nonnegative(),
    /** Precio de cada ingrediente después de los incluidos. */
    precioExtra: centavosPositivos,
    min: z.number().int().nonnegative(),
    /** null = sin límite. */
    max: z.number().int().positive().nullable(),
    /** Ids de ingredientes permitidos; null = todos. */
    permitidos: z.array(id).nullable(),
  })
  .refine((a) => a.max === null || a.min <= a.max, {
    message: 'El mínimo de ingredientes no puede ser mayor que el máximo',
    path: ['min'],
  });

export const esquemaProducto = z
  .object({
    id,
    nombre: z.string().trim().min(1),
    descripcion: z.string(),
    categoriaId: id,
    /** Precio base; si hay tamaños, el precio sale del tamaño elegido. */
    precio: centavosPositivos,
    imagen: z.string().startsWith('data:image/').nullable(),
    disponible: z.boolean(),
    orden: z.number().int(),
    gruposIds: z.array(id),
    tamanos: z.array(esquemaTamano).default([]),
    /** null = no se arma con ingredientes. */
    armado: esquemaArmado.nullable().default(null),
    /** Sale en la comanda de cocina (apagado: agua embotellada, café en grano…). */
    vaACocina: z.boolean().default(true),
    ...sincronizable,
  })
  .refine((p) => new Set(p.tamanos.map((t) => t.nombre.toLowerCase())).size === p.tamanos.length, {
    message: 'Hay dos tamaños con el mismo nombre',
    path: ['tamanos'],
  });
