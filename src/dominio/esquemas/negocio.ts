import { z } from 'zod';
import { id, PERMISOS, rol, sincronizable } from './comunes.js';

// Configuración del negocio, usuarios y dispositivos.

const permisosDeRol = z.object(
  Object.fromEntries(PERMISOS.map((p) => [p, z.boolean()])) as {
    [K in (typeof PERMISOS)[number]]: z.ZodBoolean;
  },
);

export const esquemaCuentaBancaria = z.object({
  id,
  banco: z.string(),
  titular: z.string(),
  clabe: z.string(),
  cuenta: z.string(),
  alias: z.string(),
});

export const esquemaConfigGeneral = z.object({
  negocio: z.object({
    nombre: z.string().min(1),
    logo: z.string().nullable(),
    direccion: z.string(),
    telefono: z.string(),
    rfc: z.string(),
  }),
  ventas: z.object({
    preciosIncluyenIVA: z.boolean(),
    tasaIVA: z.number().min(0).max(1),
    mostrarDesgloseIVA: z.boolean(),
    descuentosPermitidos: z.boolean(),
    descuentoMaximoPorcentaje: z.number().min(0).max(100),
  }),
  pagos: z.object({
    tarjeta: z.boolean(),
    transferencia: z.boolean(),
    referenciaTransferenciaObligatoria: z.boolean(),
    cuentas: z.array(esquemaCuentaBancaria),
  }),
  // El ancho del papel y "imprimir al cobrar" son de cada dispositivo (Configuración › Impresora).
  ticket: z.object({
    mostrarLogo: z.boolean(),
    mostrarDireccion: z.boolean(),
    mostrarTelefono: z.boolean(),
    mostrarRFC: z.boolean(),
    mostrarCajero: z.boolean(),
    mensajeFinal: z.string(),
    /** QR con enlace al ticket digital (opcional; configuraciones anteriores no lo traen). */
    mostrarQR: z.boolean().optional(),
    /** Comanda de cocina (opcional; sin él se imprime, cocina primero, 1 copia). */
    comanda: z
      .object({
        imprimir: z.boolean(),
        orden: z.enum(['cocina', 'cliente']),
        copias: z.number().int().min(1).max(3),
      })
      .optional(),
  }),
  gastos: z.object({ categorias: z.array(z.string().min(1)) }),
  roles: z.object({ encargado: permisosDeRol, cajero: permisosDeRol }),
  zonaHoraria: z.string().min(1),
});

export const esquemaConfig = z.object({
  id: z.literal('general'),
  datos: esquemaConfigGeneral,
  ...sincronizable,
});

export const esquemaUsuario = z.object({
  id,
  nombre: z.string().trim().min(1),
  rol,
  pinHash: z.string().regex(/^[0-9a-f]{64}$/),
  pinSal: z.string().regex(/^[0-9a-f]{32}$/),
  activo: z.boolean(),
  ...sincronizable,
});

export const esquemaDispositivo = z.object({
  id,
  nombre: z.string().trim().min(1),
  tipo: z.enum(['caja', 'consulta']),
  prefijo: z
    .string()
    .regex(/^[A-Z]$/)
    .nullable(),
  ultimoFolio: z.number().int().nonnegative(),
  /** Una tablet retirada se desactiva: deja de vender, pero su historial se conserva. */
  activo: z.boolean().default(true),
  ...sincronizable,
});
