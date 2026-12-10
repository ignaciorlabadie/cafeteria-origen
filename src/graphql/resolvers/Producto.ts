import { NOTAS_ORIGEN } from '../../catalogo';
import type { ProductoConPrecio } from '../../tipos';
import type { ProductoResolvers } from '../generated/tipos';

/** `espresso`/`filtrado`/`pasteleria` → `EXPRESO`/`FILTRADO`/`PASTELERIA` (enum público). */
const TIPO_A_GRAPHQL: Record<'espresso' | 'filtrado' | 'pasteleria', 'EXPRESO' | 'FILTRADO' | 'PASTELERIA'> = {
  espresso: 'EXPRESO',
  filtrado: 'FILTRADO',
  pasteleria: 'PASTELERIA',
};

export const Producto: ProductoResolvers = {
  /** `id` numérico de la base como `ID` de GraphQL (texto). */
  id: (producto) => String(producto.id),

  /** El enum público mapea la columna `tipo` (spec 002, FR-006). */
  tipo: (producto) => TIPO_A_GRAPHQL[producto.tipo],

  tamanio: (producto) => producto.tamano,
  gramosCafe: (producto) => producto.gramos,

  /** Precio de dominio: ya lo calculó el servicio con `calcularPrecio()` (spec 003, FR-001). */
  precio: (producto) => producto.precio,

  /** Origen del café con su descripción, o `null` para pastelería (spec 003, FR-003). */
  variedad: (producto) => {
    if (!producto.variedad) return null;
    return {
      nombre: producto.variedad,
      descripcion: NOTAS_ORIGEN[producto.variedad] ?? '',
    };
  },
};
