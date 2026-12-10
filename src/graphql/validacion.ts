import { z } from 'zod';

import { entradaInvalida } from './errores';

/**
 * Valida los datos de entrada de un resolver con Zod.
 *
 * Un error de validación se convierte en `BAD_USER_INPUT` con el primer
 * mensaje definido en el esquema (mensaje fijo en castellano que nunca
 * repite la entrada del usuario: fallas 5–7). Nunca se deja pasar el
 * mensaje por defecto de Zod.
 */
export function validar<T>(esquema: z.ZodType<T>, datos: unknown): T {
  const resultado = esquema.safeParse(datos);
  if (!resultado.success) {
    const mensaje = resultado.error.issues[0]?.message ?? 'Entrada inválida.';
    throw entradaInvalida(mensaje);
  }
  return resultado.data;
}

/** Filtro público del catálogo: `productos(filtro: FiltroProductos)` (spec 002, D2). */
export const filtroProductosSchema = z
  .object({
    tipo: z.enum(['EXPRESO', 'FILTRADO', 'PASTELERIA']).nullish(),
    origen: z.string().nullish(),
    texto: z
      .string()
      .max(100, 'El texto de búsqueda admite hasta 100 caracteres.')
      .nullish(),
    precioMax: z
      .number()
      .int()
      .min(0, 'El precio máximo no puede ser negativo.')
      .nullish(),
  })
  .nullish();
