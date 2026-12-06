# Especificación: 007 — Reseñas

**Rama**: `feature/007-resenas`
**Creada**: 2026-12-04
**Estado**: Borrador para revisión
**Funcionalidad del PDF**: 7 — Reseñas (falla 6 del TP4)
**Depende de**: 001 (contexto y errores), 008 (sesión para el autor)

## 1. Contexto

`resenas` es pública y `crearResena` exige sesión. El autor **es el usuario de la sesión**, no un
argumento: así nadie puede firmar como otro. El texto se guarda tal cual (falla 6 del TP4) y se
escapa al mostrarlo; la API no ejecuta HTML.

El modelo actual usa `comentarios (autor, texto, calificacion)`. Esta spec mapea `calificacion` a
`puntaje` y agrega `usuario_id` para vincular la reseña con la cuenta.

## 2. Criterios de aceptación

### CA-1 — Lista pública

- **Dado** reseñas sembradas.
- **Cuando** un anónimo consulta `resenas { id autor texto puntaje creadaEn }`.
- **Entonces** las recibe de la más nueva a la más vieja.

### CA-2 — Crear exige sesión

- **Dado** una petición sin cookie.
- **Cuando** ejecuta `crearResena`.
- **Entonces** devuelve `UNAUTHENTICATED` y no guarda nada.

### CA-3 — Longitud del texto

- **Dado** una sesión válida.
- **Cuando** envía un texto de 1 carácter, 500 caracteres, vacío o 501 caracteres.
- **Entonces** los dos primeros se aceptan y los dos últimos devuelven `BAD_USER_INPUT` con
  `El texto debe tener entre 1 y 500 caracteres.`
- **Y** el texto se recorta (`trim`) antes de medir.

### CA-4 — Puntaje

- **Dado** una sesión válida.
- **Cuando** envía `puntaje` 1, 5, 0, 6, `2.5` o `"3"`.
- **Entonces** 1 y 5 se aceptan; 0, 6, decimal y texto devuelven `BAD_USER_INPUT`.

### CA-5 — Autor de la sesión

- **Dado** una sesión de `valentina`.
- **Cuando** crea una reseña sin poder enviar `autor`.
- **Entonces** `autor` es el nombre de la cuenta de la sesión.
- **Y** el campo `autor` no existe en los argumentos; enviarlo es un error de validación.

### CA-6 — Persistencia y fecha

- **Dado** una reseña creada.
- **Cuando** se consulta.
- **Entonces** `texto` y `puntaje` coinciden con lo enviado y `creadaEn` es ISO 8601.

### CA-7 — XSS almacenado

- **Dado** un texto `<script>alert(1)</script>`.
- **Cuando** se crea y se vuelve a leer.
- **Entonces** se devuelve el texto literal, sin ejecutarse ni transformarse.
- **Y** el front lo pinta con `textContent` (se prueba en 019).

### CA-8 — Inyección SQL

- **Dado** un texto con `'; DROP TABLE comentarios; --`.
- **Cuando** se crea y se lista.
- **Entonces** la tabla sigue existiendo y el texto se guarda como dato.

## 3. Contrato SDL

```graphql
type Resena {
  id: ID!
  autor: String!
  texto: String!
  puntaje: Int!
  creadaEn: String!
}

type Query {
  resenas: [Resena!]!
}

type Mutation {
  crearResena(texto: String!, puntaje: Int!): Resena!
}
```

## 4. Errores

| Caso | `extensions.code` | Mensaje esperado |
|---|---|---|
| Sin sesión | `UNAUTHENTICATED` | `Necesitás iniciar sesión para dejar una reseña.` |
| Texto vacío o de más de 500 | `BAD_USER_INPUT` | `El texto debe tener entre 1 y 500 caracteres.` |
| Puntaje fuera de 1..5 o no entero | `BAD_USER_INPUT` | `El puntaje debe ser un entero entre 1 y 5.` |
| Argumento `autor` | `BAD_USER_INPUT` | Error de validación de GraphQL |

## 5. Diseño

### Resolvers

- `Query.resenas`: delega en `comentarios.listar` y mapea `calificacion → puntaje`,
  `creado_en → creadaEn`.
- `Mutation.crearResena`: exige sesión con `exigirSesion(contexto)`, valida con Zod, llama a
  `comentarios.crear` pasando `autor` desde `contexto.usuario.usuario` y `usuarioId`.

### Servicios

- `comentarios.crear({ usuarioId, autor, texto, puntaje })`:
  - `texto` recortado, 1..500;
  - `puntaje` entero 1..5;
  - `INSERT` parametrizado con `usuario_id`, `autor`, `texto`, `calificacion`.
- `comentarios.listar()` ordena por `id DESC`.

### Validación con Zod

```ts
const resenaSchema = z.object({
  texto: z.string().trim().min(1).max(500),
  puntaje: z.number().int().min(1).max(5),
});
```

### Migración

- `ALTER TABLE comentarios ADD COLUMN IF NOT EXISTS usuario_id INTEGER REFERENCES usuarios(id)`.
- Las reseñas viejas quedan con `usuario_id = NULL` y conservan su `autor` de texto.

### Riesgos de seguridad

- Falla 6: XSS almacenado. Se guarda literal y se escapa al mostrar; la API nunca devuelve HTML
  ejecutable ni refleja la entrada en mensajes.
- El autor no puede venir del cliente: se toma de la sesión.
- El texto no se concatena en SQL.
- No se aceptan reseñas sin sesión, para poder atribuirlas y moderarlas.

## 6. Autorización

| Operación o campo | Anónimo | CLIENTE | MOZO | BARISTA | ADMIN |
|---|---|---|---|---|---|
| `resenas` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `crearResena` | ❌ | ✅ | ✅ | ✅ | ✅ |

## 7. Tareas

Ver [`tasks.md`](./tasks.md). Resumen:

1. Migrar `comentarios` con `usuario_id`.
2. Agregar `Resena`, `resenas` y `crearResena` al SDL.
3. Implementar el resolver con autor de sesión y Zod.
4. Tests de CA-1 a CA-8.

## 8. Fuera de alcance

- Moderación o borrado de reseñas desde el panel (no está en el PDF).
- Respuestas a reseñas.
- Paginación de reseñas (014).
- El render del front (019).

## 9. Decisiones y preguntas resueltas

- El autor sale de la sesión; no se acepta como argumento.
- Se mantiene la tabla `comentarios` y se mapea a `Resena` para no romper datos del TP4.
- El texto se guarda literal; el escape es responsabilidad del front con `textContent`.
