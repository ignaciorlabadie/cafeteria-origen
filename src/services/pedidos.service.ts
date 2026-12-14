import * as db from '../db';
import { calcularPrecio } from '../catalogo';
import { internos, puedeTransicionar, TRANSICIONES } from './estados';
import { texto, entero, arrayNoVacio, idEntero, ErrorValidacion } from '../validacion';
import type {
  EstadoPedido,
  ItemFila,
  MesaFila,
  Numerico,
  Pedido,
  PedidoConItems,
  PedidoFila,
  PedidoItem,
  Producto,
} from '../tipos';

/** Un renglón del pedido, tal como llega en el cuerpo de la petición. */
export interface ItemPedido {
  productoId: number;
  cantidad: number;
}

/** Pedido nuevo, tal como llega en el cuerpo de la petición. */
export interface NuevoPedido {
  mesa: string;
  cliente: string;
  items: ItemPedido[];
}

/** Id tal como llega en la URL (texto) o ya convertido. */
type Id = number | string;

/**
 * Servicio de pedidos.
 *
 * Práctica 4: se valida de nuevo acá, aunque la ruta ya lo haga, porque el
 * servicio puede ser llamado desde otros lugares. Tipo (entero), rango
 * (1..100), longitud (mesa/cliente) y formato (array de 1..50 items).
 */

/**
 * Crea un pedido a partir de una lista de items { productoId, cantidad }.
 * Total = suma de calcularPrecio(producto) x cantidad
 */
export async function crear({ mesa, cliente, items }: NuevoPedido): Promise<PedidoConItems | null> {
  // Los tipos de `NuevoPedido` NO alcanzan: en ejecución puede llegar
  // cualquier cosa, así que se valida antes de calcular el total.
  const m = texto(mesa, 1, 20, 'mesa');
  const c = texto(cliente, 1, 80, 'cliente');
  const renglones = arrayNoVacio(items, 50, 'items').map((item) => {
    const renglon = item as Record<string, unknown>;
    return {
      productoId: idEntero(renglon.productoId, 'productoId'),
      cantidad: entero(renglon.cantidad, 1, 100, 'cantidad'),
    };
  });

  const filas: { productoId: number; cantidad: number; precioUnitario: number }[] = [];

  for (const item of renglones) {
    // Un producto inexistente es un 400 de validación, no un 500 con traza.
    const producto = await buscarProducto(item.productoId);
    if (!producto || !producto.activo) {
      throw new ErrorValidacion('El producto solicitado no existe.');
    }
    const precioUnitario = calcularPrecio(producto);
    filas.push({
      productoId: producto.id,
      cantidad: item.cantidad,
      precioUnitario,
    });
  }

  const total = filas.reduce(
    (acc, f) => acc + f.precioUnitario * f.cantidad,
    0
  );

  const { rows } = await db.query<Pedido>(
    `INSERT INTO pedidos (mesa, cliente, estado, total)
     VALUES ($1, $2, 'abierto', $3)
     RETURNING *`,
    [m, c, total]
  );
  const pedido = rows[0];

  for (const fila of filas) {
    await db.query(
      `INSERT INTO pedido_items (pedido_id, producto_id, cantidad, precio_unitario)
       VALUES ($1, $2, $3, $4)`,
      [pedido.id, fila.productoId, fila.cantidad, fila.precioUnitario]
    );
  }

  return obtenerConItems(pedido.id);
}

/** Busca un producto por id (helper interno). */
async function buscarProducto(productoId: number): Promise<Producto> {
  const { rows } = await db.query<Producto>('SELECT * FROM productos WHERE id = $1', [productoId]);
  return rows[0];
}

/** Lista pedidos (con filtro opcional por mesa). */
export async function listar(mesa?: string): Promise<Pedido[]> {
  let sql = 'SELECT * FROM pedidos';
  const valores: unknown[] = [];
  if (mesa) {
    valores.push(mesa);
    sql += ' WHERE mesa = $1';
  }
  sql += ' ORDER BY id DESC';

  const { rows } = await db.query<Pedido>(sql, valores);
  return rows;
}

/** Devuelve un pedido con sus items. */
export async function obtenerConItems(id: Id): Promise<PedidoConItems | null> {
  const { rows: pedidos } = await db.query<Pedido>(
    'SELECT * FROM pedidos WHERE id = $1',
    [id]
  );
  const pedido = pedidos[0];
  if (!pedido) return null;

  const { rows: items } = await db.query<PedidoItem>(
    `SELECT pi.*, pr.nombre AS producto_nombre
       FROM pedido_items pi
       JOIN productos pr ON pr.id = pi.producto_id
      WHERE pi.pedido_id = $1`,
    [id]
  );

  return { ...pedido, items };
}

/** Cambia el estado de un pedido. */
export async function cambiarEstado(id: Id, estado: string): Promise<Pedido | null> {
  const { rows } = await db.query<Pedido>(
    'UPDATE pedidos SET estado = $1 WHERE id = $2 RETURNING *',
    [estado, id]
  );
  return rows[0] || null;
}

const MENSAJE_MESA = 'La mesa indicada no existe.';
const MENSAJE_PRODUCTO = 'El producto solicitado no existe.';
const MENSAJE_REPETIDO = 'Cada producto puede aparecer una sola vez en el pedido.';
const MENSAJE_ITEMS = 'El pedido debe tener entre 1 y 20 productos.';

const ESTADO_PUBLICO: Record<string, EstadoPedido> = {
  abierto: 'PENDIENTE',
  preparando: 'EN_PREPARACION',
  PENDIENTE: 'PENDIENTE',
  EN_PREPARACION: 'EN_PREPARACION',
  LISTO: 'LISTO',
  ENTREGADO: 'ENTREGADO',
  CANCELADO: 'CANCELADO',
};

/** Traduce los estados viejos del REST y valida los del enum (D3). */
export function estadoPublico(valor: string): EstadoPedido {
  const estado = ESTADO_PUBLICO[valor];
  if (!estado) throw new Error('Estado de pedido desconocido.');
  return estado;
}

/**
 * Registra un pedido de GraphQL de forma atómica (D1, D2, FR-005).
 * Valida mesa y productos contra la base; el total sale de `calcularPrecio()`.
 */
export async function registrar(mesaId: number | null, items: ItemPedido[]): Promise<number> {
  if (items.length === 0) throw new ErrorValidacion(MENSAJE_ITEMS);

  const ids = items.map((item) => item.productoId);
  if (new Set(ids).size !== ids.length) throw new ErrorValidacion(MENSAJE_REPETIDO);

  const { rows: productos } = await db.query<Producto>(
    'SELECT * FROM productos WHERE id = ANY($1::int[])',
    [ids]
  );
  const porId = new Map(productos.map((producto) => [producto.id, producto]));

  const filas = items.map((item) => {
    const producto = porId.get(item.productoId);
    if (!producto || !producto.activo) throw new ErrorValidacion(MENSAJE_PRODUCTO);
    return {
      productoId: producto.id,
      cantidad: item.cantidad,
      precio: Math.round(calcularPrecio(producto)),
    };
  });

  let mesa: MesaFila | null = null;
  if (mesaId !== null) {
    const { rows } = await db.query<MesaFila>('SELECT id, numero FROM mesas WHERE id = $1', [mesaId]);
    mesa = rows[0] ?? null;
    if (!mesa) throw new ErrorValidacion(MENSAJE_MESA);
  }

  const total = filas.reduce((acc, fila) => acc + fila.precio * fila.cantidad, 0);

  const { rows } = await db.query<{ pedido_id: number }>(
    `WITH nuevo AS (
       INSERT INTO pedidos (mesa, mesa_id, estado, total)
       VALUES ($1, $2, 'PENDIENTE', $3)
       RETURNING id
     )
     INSERT INTO pedido_items (pedido_id, producto_id, cantidad, precio_unitario)
     SELECT nuevo.id, x.producto_id, x.cantidad, x.precio
       FROM nuevo, unnest($4::int[], $5::int[], $6::numeric[]) AS x(producto_id, cantidad, precio)
     RETURNING pedido_id`,
    [
      mesa ? String(mesa.numero) : null,
      mesa ? mesa.id : null,
      total,
      filas.map((fila) => fila.productoId),
      filas.map((fila) => fila.cantidad),
      filas.map((fila) => fila.precio),
    ]
  );

  return rows[0].pedido_id;
}

/** Pedido con su mesa (LEFT JOIN), o `null` si no existe (D4). */
export async function obtenerFila(id: Id): Promise<PedidoFila | null> {
  const idNumerico = Number(id);
  if (!Number.isSafeInteger(idNumerico) || idNumerico <= 0) return null;
  const { rows } = await db.query<PedidoFila>(
    `SELECT p.*, m.numero AS mesa_numero
       FROM pedidos p
       LEFT JOIN mesas m ON m.id = p.mesa_id
      WHERE p.id = $1`,
    [idNumerico]
  );
  return rows[0] ?? null;
}

/** Lista pedidos con su mesa, filtrados por mesa y/o estado, paginados (D3, spec 014). */
export async function listarFilas({
  mesaId,
  estado,
  limite,
  desplazamiento,
}: {
  mesaId: number | null;
  estado: EstadoPedido | null;
  limite: number;
  desplazamiento: number;
}): Promise<PedidoFila[]> {
  const { rows } = await db.query<PedidoFila>(
    `SELECT p.*, m.numero AS mesa_numero
       FROM pedidos p
       LEFT JOIN mesas m ON m.id = p.mesa_id
      WHERE ($1::int IS NULL OR p.mesa_id = $1)
        AND ($2::text[] IS NULL OR p.estado = ANY($2::text[]))
      ORDER BY p.creado_en, p.id
      LIMIT $3 OFFSET $4`,
    [mesaId, estado === null ? null : internos(estado), limite, desplazamiento]
  );
  return rows;
}

/**
 * Cambia el estado solo si la transición es válida y el origen coincide (D2).
 * Devuelve `null` si el id no existe o no es válido.
 */
export async function cambiarEstadoValidado(
  id: Id,
  hacia: EstadoPedido
): Promise<PedidoFila | null> {
  const idNumerico = Number(id);
  if (!Number.isSafeInteger(idNumerico) || idNumerico <= 0) return null;

  const origenes = (Object.keys(TRANSICIONES) as EstadoPedido[]).filter((desde) =>
    puedeTransicionar(desde, hacia)
  );
  const estadosOrigen = origenes.flatMap((estado) => internos(estado));

  const { rows } = await db.query<{ id: number }>(
    `UPDATE pedidos
        SET estado = $1
      WHERE id = $2 AND estado = ANY($3::text[])
    RETURNING id`,
    [hacia, idNumerico, estadosOrigen]
  );
  if (rows.length > 0) return obtenerFila(idNumerico);

  const actual = await obtenerFila(idNumerico);
  if (!actual) return null;
  throw new ErrorValidacion(
    `No se puede pasar un pedido de ${estadoPublico(actual.estado)} a ${hacia}.`
  );
}

type FilaItem = {
  pedido_id: number;
  producto_id: number;
  cantidad: number;
  precio_unitario: Numerico;
};

/** Ítems de varios pedidos en una sola consulta (spec 010, D2). */
export async function itemsDePedidos(ids: readonly number[]): Promise<ItemFila[]> {
  if (ids.length === 0) return [];
  const { rows } = await db.query<FilaItem>(
    `SELECT pedido_id, producto_id, cantidad, precio_unitario
       FROM pedido_items
      WHERE pedido_id = ANY($1::int[])
      ORDER BY pedido_id, id`,
    [[...ids]]
  );
  return rows.map((fila) => ({
    pedido_id: fila.pedido_id,
    producto_id: fila.producto_id,
    cantidad: fila.cantidad,
    precio_unitario: fila.precio_unitario,
  }));
}

/** Pedidos de varias mesas para un estado (spec 010, D3). */
export async function pedidosDeMesas(
  mesaIds: readonly number[],
  estado: EstadoPedido | null
): Promise<PedidoFila[]> {
  if (mesaIds.length === 0) return [];
  const { rows } = await db.query<PedidoFila>(
    `SELECT p.*, m.numero AS mesa_numero
       FROM pedidos p
       LEFT JOIN mesas m ON m.id = p.mesa_id
      WHERE p.mesa_id = ANY($1::int[])
        AND ($2::text[] IS NULL OR p.estado = ANY($2::text[]))
      ORDER BY p.creado_en, p.id`,
    [[...mesaIds], estado === null ? null : internos(estado)]
  );
  return rows;
}
