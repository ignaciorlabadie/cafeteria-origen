import { z } from 'zod';

import { entradaInvalida } from './errores';
import type { Pagina } from '../tipos';

/** Mensajes fijos para la paginación (spec 014, CA-12, CA-13). */
export const MSJ_LIMIT = 'El límite debe estar entre 1 y 100.';
export const MSJ_OFFSET = 'El desplazamiento no puede ser negativo.';

/** Límite máximo y por defecto (viven en seguridad.ts, se reusan acá). */
export const LIMIT_MAXIMO = 100;
export const LIMIT_POR_DEFECTO = 50;

/**
 * Valida `limit` y `offset` de una lista paginada.
 * `limit` fuera de 1-100 o `offset` negativo → `BAD_USER_INPUT` con mensaje fijo.
 */
export const paginacionSchema = z.object({
  limit: z.number().int().min(1, MSJ_LIMIT).max(LIMIT_MAXIMO, MSJ_LIMIT).nullish(),
  offset: z.number().int().min(0, MSJ_OFFSET).nullish(),
});

/**
 * Devuelve una `Pagina` completa: aplica `LIMIT_POR_DEFECTO` (50) si `limit`
 * no se indica y `0` si `offset` no se indica. Lanza `BAD_USER_INPUT` si la
 * validación falla, antes de llamar al servicio (sin SQL).
 */
export function pagina(argumentos: { limit?: unknown; offset?: unknown }): Pagina {
  const valido = validar(paginacionSchema, argumentos);
  return {
    limite: valido.limit ?? LIMIT_POR_DEFECTO,
    desplazamiento: valido.offset ?? 0,
  };
}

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
