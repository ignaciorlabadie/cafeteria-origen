import { z } from 'zod';

import * as comentarios from '../../services/comentarios.service';
import * as reportes from '../../services/reportes.service';
import * as usuarios from '../../services/usuarios.service';
import type { UsuarioSesion } from '../../tipos';
import { entradaInvalida, requiereRol } from '../errores';
import type { QueryResolvers } from '../generated/tipos';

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

/** Queries implementadas. Las que todavía no tienen spec están en `pendientes.ts`. */
export const Query: QueryResolvers = {
  /** Usuario de la sesión actual, o `null` si no hay sesión (spec 001, CA-6, CA-7, CA-22). */
  yo: (_padre, _argumentos, contexto) => contexto.usuario,

  /** Spec 007 (D3): pública; solo reseñas completas, de la más nueva a la más vieja. */
  resenas: () => comentarios.listarResenas(),

  /** Spec 009 (D1): todos los usuarios, sin el hash (el mapper no lo tiene). */
  usuarios: async (_padre, _argumentos, contexto) => {
    requiereRol(contexto, 'admin');
    const filas = await usuarios.listar();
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
};
