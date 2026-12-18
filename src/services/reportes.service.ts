import * as db from '../db';
import { PRECIO_POR_GRAMO } from '../catalogo';
import type { Numerico } from '../tipos';

export interface Facturacion {
  facturado: Numerico;
  pedidos: Numerico;
}

export interface ProductoMasVendido {
  id: number;
  nombre: string;
  tipo: string;
  unidades: Numerico;
}

export interface VentaPorVariedad {
  variedad: string | null;
  nombre: string;
  unidades: Numerico;
  total: Numerico;
}

const VARIEDADES_VALIDAS: string[] = Object.keys(PRECIO_POR_GRAMO);

/** Facturación total: suma de los totales de todos los pedidos. */
export async function facturacion(): Promise<Facturacion> {
  const { rows } = await db.query<Facturacion>(
    'SELECT COALESCE(SUM(total), 0) AS facturado, COUNT(*) AS pedidos FROM pedidos'
  );
  return rows[0];
}

/** Cantidad vendida por producto, agrupada por tipo. */
export async function cantidadVendidaPorTipo(): Promise<Record<string, number>> {
  const { rows } = await db.query<{ tipo: string; unidades: Numerico }>(
    `SELECT pr.tipo, SUM(pi.cantidad) AS unidades
       FROM pedido_items pi
       JOIN productos pr ON pr.id = pi.producto_id
      GROUP BY pr.tipo
      ORDER BY unidades DESC`
  );
  const resultado: Record<string, number> = {};
  for (const fila of rows) {
    resultado[fila.tipo] = Number(fila.unidades);
  }
  return resultado;
}

/** Producto más vendido. */
export async function masVendido(): Promise<ProductoMasVendido | null> {
  const { rows } = await db.query<ProductoMasVendido>(
    `SELECT pr.id, pr.nombre, pr.tipo, SUM(pi.cantidad) AS unidades
       FROM pedido_items pi
       JOIN productos pr ON pr.id = pi.producto_id
      GROUP BY pr.id, pr.nombre, pr.tipo
      ORDER BY unidades DESC
      LIMIT 1`
  );
  return rows[0] || null;
}

/** Ventas por origen (variedad). */
export async function ventasPorVariedad(variedad: string): Promise<VentaPorVariedad[]> {
  if (!VARIEDADES_VALIDAS.includes(variedad)) return [];

  const sql = `
    SELECT pr.variedad, pr.nombre, SUM(pi.cantidad) AS unidades,
           SUM(pi.cantidad * pi.precio_unitario) AS total
      FROM pedido_items pi
      JOIN productos pr ON pr.id = pi.producto_id
     GROUP BY pr.variedad, pr.nombre
    HAVING pr.variedad = $1`;

  const { rows } = await db.query<VentaPorVariedad>(sql, [variedad]);
  return rows;
}

/** Ticket promedio por pedido. */
export async function ticketPromedio(): Promise<{ promedio: Numerico }> {
  const { rows } = await db.query<{ promedio: Numerico }>(
    'SELECT COALESCE(AVG(total), 0) AS promedio FROM pedidos'
  );
  return rows[0];
}

export interface FilaReporteOrigen {
  origen: string;
  unidades: number;
  facturado: number;
}

/** Rango de fechas del reporte, ya validado (`AAAA-MM-DD`, ambas inclusivas). */
export interface RangoFechas {
  desde: string | null;
  hasta: string | null;
}

/**
 * Unidades y facturación por origen de café (spec 009, D3).
 *
 * Excluye pastelería (sin variedad) y pedidos cancelados, y usa el precio
 * unitario guardado en cada ítem. `hasta` cubre todo el día. Las fechas llegan
 * validadas y viajan como parámetros, nunca dentro del texto SQL.
 */
export async function porOrigen({ desde, hasta }: RangoFechas): Promise<FilaReporteOrigen[]> {
  const { rows } = await db.query<{ origen: string; unidades: Numerico; facturado: Numerico }>(
    `SELECT pr.variedad AS origen,
            SUM(pi.cantidad) AS unidades,
            SUM(pi.cantidad * pi.precio_unitario) AS facturado
       FROM pedido_items pi
       JOIN pedidos p ON p.id = pi.pedido_id
       JOIN productos pr ON pr.id = pi.producto_id
      WHERE pr.variedad IS NOT NULL
        AND p.estado <> 'CANCELADO'
        AND ($1::date IS NULL OR p.creado_en >= $1::date)
        AND ($2::date IS NULL OR p.creado_en < $2::date + 1)
      GROUP BY pr.variedad
      ORDER BY facturado DESC`,
    [desde, hasta]
  );
  return rows.map((fila) => ({
    origen: fila.origen,
    unidades: Math.round(Number(fila.unidades)),
    facturado: Math.round(Number(fila.facturado)),
  }));
}
