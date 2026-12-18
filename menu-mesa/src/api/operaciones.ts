import type { z } from 'zod'
import {
  crearPedidoSchema,
  menuProductosSchema,
  seguirPedidoSchema,
} from '../schemas/operaciones'
import type { Operacion } from './graphql'

/**
 * Operaciones del menú de mesa (spec 023). Son constantes: los valores del
 * usuario viajan siempre en `variables`. Cada una pide solo lo que se muestra.
 */

/** Menú: sin `gramosCafe` (CA-8). */
export const MENU_PRODUCTOS: Operacion<z.infer<typeof menuProductosSchema>> = {
  nombre: 'MenuProductos',
  documento: `query MenuProductos {
  productos {
    id
    tipo
    nombre
    precio
    tamanio
    variedad {
      nombre
      descripcion
    }
  }
}`,
  esquema: menuProductosSchema,
}

/** Confirmar el pedido: el total lo calcula la API (CA-13). */
export const CREAR_PEDIDO: Operacion<z.infer<typeof crearPedidoSchema>> = {
  nombre: 'CrearPedido',
  documento: `mutation CrearPedido($input: NuevoPedidoInput!) {
  crearPedido(input: $input) {
    id
    estado
    total
    mesa {
      numero
    }
  }
}`,
  esquema: crearPedidoSchema,
}

/** Seguir el pedido por id (CA-17). */
export const SEGUIR_PEDIDO: Operacion<z.infer<typeof seguirPedidoSchema>> = {
  nombre: 'SeguirPedido',
  documento: `query SeguirPedido($id: ID!) {
  pedido(id: $id) {
    id
    estado
    total
    mesa {
      numero
    }
  }
}`,
  esquema: seguirPedidoSchema,
}
