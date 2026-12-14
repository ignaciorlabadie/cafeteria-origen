import * as db from '../db';
import { texto, entero } from '../validacion';
import type { Comentario } from '../tipos';

/** Datos de una reseña nueva, tal como llegan en el cuerpo de la petición. */
export interface NuevoComentario {
  autor: string;
  texto: string;
  calificacion: number;
}

/**
 * Servicio de comentarios / reseñas de la cafetería.
 *
 * Validación (Práctica 4): autor y texto se recortan y se acotan por longitud,
 * la calificación se restringe a 1..5. Se valida acá también, aunque la ruta
 * ya lo haga, por defensa en profundidad.
 *
 * XSS almacenado: el texto se guarda tal cual en la base, pero el cliente lo
 * pinta con textContent y la CSP bloquea scripts inline, así que el payload
 * se muestra como texto y no se ejecuta.
 */

/** Lista todos los comentarios, del más nuevo al más viejo. */
export async function listar(): Promise<Comentario[]> {
  const { rows } = await db.query<Comentario>(
    'SELECT * FROM comentarios ORDER BY id DESC'
  );
  return rows;
}

/**
 * Reseñas para GraphQL (spec 007, D3): solo las completas, de la más nueva a
 * la más vieja. Una fila vieja con texto o calificación en NULL no rompe la lista.
 * Paginación con `limite`/`desplazamiento` (spec 014).
 */
export async function listarResenas({
  limite,
  desplazamiento,
}: {
  limite: number;
  desplazamiento: number;
}): Promise<Comentario[]> {
  const { rows } = await db.query<Comentario>(
    `SELECT * FROM comentarios
     WHERE texto IS NOT NULL AND calificacion IS NOT NULL
     ORDER BY creado_en DESC, id DESC
     LIMIT $1 OFFSET $2`,
    [limite, desplazamiento]
  );
  return rows;
}

/**
 * Publica una reseña (spec 007, D2 y D4). El autor lo pone quien llama, a
 * partir de la sesión. Se vuelve a validar acá por defensa en profundidad; el
 * texto se guarda recortado pero sin escapar (lo escapa quien lo muestra).
 */
export async function publicar({ autor, texto: textoResena, calificacion }: NuevoComentario): Promise<Comentario> {
  const t = texto(textoResena, 1, 500, 'texto');
  const c = entero(calificacion, 1, 5, 'puntaje');
  const { rows } = await db.query<Comentario>(
    `INSERT INTO comentarios (autor, texto, calificacion)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [autor, t, c]
  );
  return rows[0];
}

/** Crea un comentario. */
export async function crear({
  autor,
  texto: textoComentario,
  calificacion,
}: NuevoComentario): Promise<Comentario> {
  const a = texto(autor, 2, 40, 'autor');
  const t = texto(textoComentario, 3, 280, 'texto').trim();
  const c = entero(calificacion, 1, 5, 'calificación');
  const { rows } = await db.query<Comentario>(
    `INSERT INTO comentarios (autor, texto, calificacion)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [a, t, c]
  );
  return rows[0];
}

/** Elimina un comentario. */
export async function eliminar(id: number | string): Promise<Comentario | null> {
  const { rows } = await db.query<Comentario>(
    'DELETE FROM comentarios WHERE id = $1 RETURNING *',
    [id]
  );
  return rows[0] || null;
}
