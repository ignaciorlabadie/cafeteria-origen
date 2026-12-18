import * as db from '../db';
import { calcularPrecio, PRECIO_POR_GRAMO } from '../catalogo';
import type { DatosProducto, Producto, ProductoConPrecio } from '../tipos';

/** Filtros del menú, tal como llegan en la query string o en el input de GraphQL. */
export interface FiltrosCatalogo {
  tipo?: string;
  variedad?: string;
  q?: string;
  /** Precio máximo ya calculado (`calcularPrecio()`), el límite es inclusivo. */
  precioMax?: number;
  /** Paginación (spec 014): límite y desplazamiento, validados en el resolver. */
  limite?: number;
  desplazamiento?: number;
}

/** Datos que manda el panel de administración al crear o editar. */
export type DatosProductoEntrada = Partial<DatosProducto> & { activo?: boolean };

/** Id tal como llega en la URL (texto) o ya convertido. */
type Id = number | string;

const TIPOS_VALIDOS: string[] = ['espresso', 'filtrado', 'pasteleria'];
const VARIEDADES_VALIDAS: string[] = Object.keys(PRECIO_POR_GRAMO);

/** Lista productos aplicando los filtros del menú. */
export async function listar(filtros: FiltrosCatalogo): Promise<ProductoConPrecio[]> {
  const { tipo, variedad, q, precioMax, limite, desplazamiento } = filtros;

  if (tipo && !TIPOS_VALIDOS.includes(tipo)) return [];
  if (variedad && !VARIEDADES_VALIDAS.includes(variedad)) return [];

  const condiciones = ['activo = true'];
  const valores: unknown[] = [];

  if (tipo) {
    valores.push(tipo);
    condiciones.push('tipo = $' + valores.length);
  }
  if (variedad) {
    valores.push(variedad);
    condiciones.push('variedad = $' + valores.length);
  }
  if (q) {
    const patron = '%' + q.replace(/[\\%_]/g, '\\$&') + '%';
    valores.push(patron);
    const marcador = '$' + valores.length;
    const escape = " ESCAPE '\\'";
    condiciones.push(
      '(nombre ILIKE ' + marcador + escape + ' OR descripcion ILIKE ' + marcador + escape + ')'
    );
  }

  let sql =
    'SELECT * FROM productos WHERE ' + condiciones.join(' AND ') +
    ' ORDER BY tipo, variedad NULLS FIRST, id';

  // `precioMax` se filtra en memoria (el precio se deriva con `calcularPrecio()`),
  // así que no se puede acotar con `LIMIT` en SQL sin perder filas que coincidan.
  // Cuando no hay `precioMax` y se pide paginación, el `LIMIT`/`OFFSET` va en SQL.
  if ((precioMax === undefined || !Number.isFinite(precioMax)) && limite !== undefined) {
    valores.push(limite);
    sql += ' LIMIT $' + valores.length;
    valores.push(desplazamiento ?? 0);
    sql += ' OFFSET $' + valores.length;
  }

  const { rows } = await db.query<Producto>(sql, valores);

  let productos = rows.map((p) => ({ ...p, precio: calcularPrecio(p) }));

  // `precioMax` se filtra en memoria: el precio no está guardado, se deriva
  // con `calcularPrecio()` (spec 002, D4; spec 003, FR-001).
  if (precioMax !== undefined && Number.isFinite(precioMax)) {
    productos = productos.filter((p) => p.precio <= precioMax);
    // Reaplica la paginación en memoria tras el filtro de precio.
    const desde = desplazamiento ?? 0;
    const cantidad = limite ?? productos.length;
    productos = productos.slice(desde, desde + cantidad);
  }

  return productos;
}

/** Obtiene un producto por id. */
export async function obtener(id: Id): Promise<ProductoConPrecio | null> {
  const idNumerico = Number(id);
  if (!Number.isInteger(idNumerico) || idNumerico <= 0) return null;

  const { rows } = await db.query<Producto>(
    'SELECT * FROM productos WHERE id = $1 AND activo = true',
    [idNumerico]
  );
  if (!rows[0]) return null;
  return { ...rows[0], precio: calcularPrecio(rows[0]) };
}

/**
 * Productos por lote para el DataLoader (spec 010, D1).
 * Sin filtro `activo`: un ítem viejo puede apuntar a un producto desactivado.
 */
export async function productosPorIds(ids: readonly number[]): Promise<ProductoConPrecio[]> {
  if (ids.length === 0) return [];
  const { rows } = await db.query<Producto>(
    'SELECT * FROM productos WHERE id = ANY($1::int[])',
    [[...ids]]
  );
  return rows.map((p) => ({ ...p, precio: Math.round(calcularPrecio(p)) }));
}

/** Crea un producto nuevo. */
export async function crear(datos: DatosProductoEntrada): Promise<Producto> {
  const { rows } = await db.query<Producto>(
    `INSERT INTO productos (nombre, tipo, variedad, tamano, gramos, precio_base, precio_por_gramo, descripcion)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [
      datos.nombre,
      datos.tipo,
      datos.variedad || null,
      datos.tamano || null,
      datos.gramos ?? null,
      datos.precio_base ?? 0,
      datos.precio_por_gramo ?? 0,
      datos.descripcion || '',
    ]
  );
  return rows[0];
}

/** Actualiza un producto. */
export async function actualizar(id: Id, datos: DatosProductoEntrada): Promise<Producto | null> {
  const { rows } = await db.query<Producto>(
    `UPDATE productos
        SET nombre = $1, tipo = $2, variedad = $3, tamano = $4, gramos = $5,
            precio_base = $6, precio_por_gramo = $7, descripcion = $8, activo = $9
      WHERE id = $10
      RETURNING *`,
    [
      datos.nombre,
      datos.tipo,
      datos.variedad || null,
      datos.tamano || null,
      datos.gramos ?? null,
      datos.precio_base ?? 0,
      datos.precio_por_gramo ?? 0,
      datos.descripcion || '',
      datos.activo !== false,
      id,
    ]
  );
  return rows[0] || null;
}

/** Elimina (desactiva) un producto. */
export async function eliminar(id: Id): Promise<Producto | null> {
  const { rows } = await db.query<Producto>(
    'UPDATE productos SET activo = false WHERE id = $1 RETURNING *',
    [id]
  );
  return rows[0] || null;
}

/** Lista las variedades disponibles en el catálogo. */
export async function variedades(): Promise<string[]> {
  const { rows } = await db.query<{ variedad: string }>(
    "SELECT DISTINCT variedad FROM productos WHERE variedad IS NOT NULL ORDER BY variedad"
  );
  return rows.map((r) => r.variedad);
}
