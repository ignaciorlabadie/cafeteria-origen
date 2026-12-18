import type { ResenaResolvers } from '../generated/tipos';

/**
 * `Resena` se resuelve desde la fila de `comentarios` (spec 007, FR-005):
 * `calificacion` → `puntaje` y `creado_en` → `creadaEn` en ISO 8601.
 * `listarResenas()` ya descarta las filas sin texto o sin calificación.
 */
export const Resena: ResenaResolvers = {
  id: (fila) => String(fila.id),
  autor: (fila) => fila.autor ?? '',
  texto: (fila) => fila.texto ?? '',
  puntaje: (fila) => fila.calificacion ?? 0,
  creadaEn: (fila) => new Date(fila.creado_en).toISOString(),
};
