import { z } from 'zod'

/** Endpoint único de la API (spec 023, FR-001). */
export const URL_GRAPHQL = '/graphql'

/**
 * Una operación del menú: nombre, texto constante y esquema Zod de su `data`.
 * Los valores del usuario nunca van en `documento`, solo en las variables.
 */
export interface Operacion<T> {
  readonly nombre: string
  readonly documento: string
  readonly esquema: z.ZodType<T>
}

export type Variables = Readonly<Record<string, unknown>>

/** Error que informa la API (o la red). `codigo` es el `extensions.code`. */
export class ErrorApi extends Error {
  readonly codigo: string

  constructor(mensaje: string, codigo: string) {
    super(mensaje)
    this.name = 'ErrorApi'
    this.codigo = codigo
  }
}

/** La respuesta llegó pero no tiene la forma que promete el contrato. */
export class ErrorContrato extends Error {
  constructor(mensaje = 'La respuesta de la API no cumple el contrato') {
    super(mensaje)
    this.name = 'ErrorContrato'
  }
}

const respuestaConErroresSchema = z.object({
  errors: z
    .array(
      z.object({
        message: z.string().min(1),
        extensions: z.object({ code: z.string().min(1).optional() }).optional(),
      }),
    )
    .min(1),
})

const respuestaConDatosSchema = z.object({ data: z.unknown() })

const SIN_CUERPO = Symbol('sin cuerpo JSON')

async function leerJson(respuesta: Response): Promise<unknown> {
  try {
    return await respuesta.json()
  } catch {
    return SIN_CUERPO
  }
}

/**
 * Único punto del menú que habla con la red (spec 023, FR-002, D3).
 *
 * Hace `POST /graphql` con `{ operationName, query, variables }`. En GraphQL
 * los errores llegan en `errors` aunque el HTTP sea 200, así que se revisan
 * siempre, antes que el status.
 */
export async function consultar<T>(
  operacion: Operacion<T>,
  variables: Variables = {},
): Promise<T> {
  let respuesta: Response

  try {
    respuesta = await fetch(new URL(URL_GRAPHQL, window.location.origin), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({
        operationName: operacion.nombre,
        query: operacion.documento,
        variables,
      }),
    })
  } catch {
    throw new ErrorApi('No se pudo conectar con la API', 'SIN_CONEXION')
  }

  const cuerpo = await leerJson(respuesta)

  const conErrores = respuestaConErroresSchema.safeParse(cuerpo)
  if (conErrores.success) {
    const [primero] = conErrores.data.errors
    throw new ErrorApi(
      primero.message,
      primero.extensions?.code ?? 'INTERNAL_SERVER_ERROR',
    )
  }

  if (!respuesta.ok) {
    throw new ErrorApi(
      'La API respondió con un error',
      `HTTP_${respuesta.status}`,
    )
  }

  const conDatos = respuestaConDatosSchema.safeParse(cuerpo)
  if (!conDatos.success) {
    throw new ErrorContrato()
  }

  const resultado = operacion.esquema.safeParse(conDatos.data.data)
  if (!resultado.success) {
    throw new ErrorContrato()
  }

  return resultado.data
}
