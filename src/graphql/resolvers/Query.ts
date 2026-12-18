import { z } from 'zod';

import * as comentarios from '../../services/comentarios.service';
import * as reportes from '../../services/reportes.service';
import * as usuarios from '../../services/usuarios.service';
import * as pedidos from '../../services/pedidos.service';
import type { UsuarioSesion } from '../../tipos';
import { entradaInvalida, requiereRol } from '../errores';
import { validar, pagina, filtroProductosSchema } from '../validacion';
import * as catalogo from '../../services/catalogo.service';
import type { QueryResolvers } from '../generated/tipos';

/** `EXPRESO`/`FILTRADO`/`PASTELERIA` → `espresso`/`filtrado`/`pasteleria` (columna `tipo`). */
const TIPO_A_DB: Record<'EXPRESO' | 'FILTRADO' | 'PASTELERIA', 'espresso' | 'filtrado' | 'pasteleria'> = {
  EXPRESO: 'espresso',
  FILTRADO: 'filtrado',
  PASTELERIA: 'pasteleria',
};

const FORMATO_FECHA = 'Las fechas deben tener el formato AAAA-MM-DD.';

/** `AAAA-MM-DD` y una fecha que existe (`2026-13-01` no pasa). */
const fecha = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((valor) => {
    const dia = new Date(`${valor}T00:00:00Z`);
    return !Number.isNaN(dia.getTime()) && dia.toISOString().slice(0, 10) === valor;
  });

/** Rango del reporte (spec 009, D3): ambas fechas opcionales e inclusivas. */
const rangoReporte = z.object({
  desde: fecha.nullish(),
  hasta: fecha.nullish(),
});

/** Queries implementadas. */
export const Query: QueryResolvers = {
  /** Usuario de la sesión actual, o `null` si no hay sesión (spec 001, CA-6, CA-7, CA-22). */
  yo: (_padre, _argumentos, contexto) => contexto.usuario,

  /** Spec 007 (D3): pública; solo reseñas completas, de la más nueva a la más vieja. */
  resenas: (_padre, { limit, offset }) => {
    const paginacion = pagina({ limit, offset });
    return comentarios.listarResenas(paginacion);
  },

  /** Spec 009 (D1): todos los usuarios, sin el hash (el mapper no lo tiene). */
  usuarios: async (_padre, { limit, offset }, contexto) => {
    requiereRol(contexto, 'admin');
    const paginacion = pagina({ limit, offset });
    const filas = await usuarios.listar(paginacion);
    return filas.map(({ id, username, rol, nombre }): UsuarioSesion => ({ id, username, rol, nombre }));
  },

  /** Spec 009 (D3): fechas validadas con Zod antes de llegar a la base. */
  reportePorOrigen: async (_padre, argumentos, contexto) => {
    requiereRol(contexto, 'admin');
    const entrada = rangoReporte.safeParse(argumentos);
    if (!entrada.success) throw entradaInvalida(FORMATO_FECHA);

    const desde = entrada.data.desde ?? null;
    const hasta = entrada.data.hasta ?? null;
    if (desde && hasta && desde > hasta) {
      throw entradaInvalida('La fecha desde no puede ser posterior a hasta.');
    }
    return reportes.porOrigen({ desde, hasta });
  },

  /** Spec 002: catálogo público con filtros (tipo, origen, texto, precio máximo). */
  productos: async (_padre, { filtro, limit, offset }, _contexto) => {
    const valido = validar(filtroProductosSchema, filtro);
    const paginacion = pagina({ limit, offset });
    const { tipo, origen, texto, precioMax } = valido ?? {};
    const q = texto ? texto.trim() : undefined;
    return catalogo.listar({
      tipo: tipo ? TIPO_A_DB[tipo] : undefined,
      variedad: origen ?? undefined,
      q,
      precioMax: precioMax ?? undefined,
      limite: paginacion.limite,
      desplazamiento: paginacion.desplazamiento,
    });
  },

  /** Spec 002: detalle de un producto por id. Público: conocer el id alcanza (spec 002, CA-5). */
  producto: async (_padre, { id }) => catalogo.obtener(id),

  /** Spec 005: público; null si el id no existe o no es válido. */
  pedido: (_padre, { id }) => pedidos.obtenerFila(id),

  /** Spec 006 (D4): barista, mozo o admin; filtros opcionales por mesa y estado. */
  pedidos: (_padre, { mesaId, estado, limit, offset }, contexto) => {
    requiereRol(contexto, 'barista', 'mozo', 'admin');
    const paginacion = pagina({ limit, offset });
    return pedidos.listarFilas({
      mesaId: mesaId ?? null,
      estado: estado ?? null,
      limite: paginacion.limite,
      desplazamiento: paginacion.desplazamiento,
    });
  },
};
