import DataLoader from 'dataloader';

import { productosPorIds } from '../services/catalogo.service';
import { itemsDePedidos, pedidosDeMesas } from '../services/pedidos.service';
import type { EstadoPedido, ItemFila, PedidoFila, ProductoConPrecio } from '../tipos';

/** DataLoaders de una petición (spec 010, D5). Nunca se comparten entre usuarios. */
export interface Loaders {
  productoPorId: DataLoader<number, ProductoConPrecio | null>;
  itemsPorPedido: DataLoader<number, ItemFila[]>;
  /** Clave: `${mesaId}|${estado ?? ''}` */
  pedidosPorMesa: DataLoader<string, PedidoFila[]>;
}

export function crearLoaders(): Loaders {
  return {
    productoPorId: new DataLoader<number, ProductoConPrecio | null>(async (ids) => {
      const productos = await productosPorIds([...ids]);
      const porId = new Map(productos.map((producto) => [producto.id, producto]));
      return ids.map((id) => porId.get(id) ?? null);
    }),

    itemsPorPedido: new DataLoader<number, ItemFila[]>(async (ids) => {
      const items = await itemsDePedidos([...ids]);
      const porPedido = new Map<number, ItemFila[]>();
      for (const item of items) {
        const lista = porPedido.get(item.pedido_id) ?? [];
        lista.push(item);
        porPedido.set(item.pedido_id, lista);
      }
      return ids.map((id) => porPedido.get(id) ?? []);
    }),

    pedidosPorMesa: new DataLoader<string, PedidoFila[]>(async (claves) => {
      const decodificadas = claves.map((clave) => {
        const [mesa, estado] = clave.split('|');
        return { mesaId: Number(mesa), estado: (estado ?? '') as EstadoPedido | '' };
      });

      const porEstado = new Map<EstadoPedido | '', number[]>();
      for (const { mesaId, estado } of decodificadas) {
        const mesas = porEstado.get(estado) ?? [];
        if (!mesas.includes(mesaId)) mesas.push(mesaId);
        porEstado.set(estado, mesas);
      }

      const resultado = new Map<string, PedidoFila[]>();
      for (const [estado, mesas] of porEstado) {
        const filas = await pedidosDeMesas(mesas, estado === '' ? null : estado);
        for (const fila of filas) {
          const clave = `${fila.mesa_id}|${estado}`;
          const lista = resultado.get(clave) ?? [];
          lista.push(fila);
          resultado.set(clave, lista);
        }
      }

      return claves.map((clave) => resultado.get(clave) ?? []);
    }),
  };
}