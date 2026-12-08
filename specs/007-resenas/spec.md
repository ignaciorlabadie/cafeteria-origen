# Especificación: 007 · Reseñas

**Rama**: `feature/007-resenas`

**Creada**: 2026-12-07

**Estado**: Borrador (pendiente de aprobación del grupo en PR)

**Dueño**: Ramiro Stallone

**Depende de**: 001 y 008 (ya mergeadas). Los tests usan el arnés con perfiles, sin login HTTP.

**Entrada**: cualquiera puede leer las reseñas; solo un usuario con sesión puede publicar una, con
texto de 1 a 500 caracteres y puntaje de 1 a 5. El autor es el usuario de la sesión. El texto se
guarda tal cual y se muestra escapado.

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia 1 · Leer reseñas (Prioridad: P1)

**Criterios de aceptación**:

- **CA-1**: **Dado** tres reseñas publicadas, **cuando** un anónimo consulta
  `resenas { id autor texto puntaje creadaEn }`, **entonces** las recibe de la más nueva a la más
  vieja, con `creadaEn` en ISO 8601.
- **CA-2**: **Dado** una reseña vieja del REST con `calificacion` o `texto` en `NULL`, **cuando** se
  consulta `resenas`, **entonces** no aparece (no se rompe la lista por un dato incompleto).

### Historia 2 · Publicar una reseña (Prioridad: P1)

Como cliente con sesión, quiero dejar mi opinión con un puntaje.

**Criterios de aceptación**:

- **CA-3**: **Dado** un cliente con sesión, **cuando** publica
  `crearResena(texto: "Muy rico el filtrado", puntaje: 5)`, **entonces** recibe la `Resena` con
  `autor` igual a su nombre de usuario, el texto, el puntaje y `creadaEn`, y aparece primera en
  `resenas`.
- **CA-4**: **Dado** cualquier rol con sesión (cliente, barista, mozo, admin), **cuando** publica,
  **entonces** se acepta.
- **CA-5**: **Dado** un anónimo, **cuando** publica, **entonces** recibe `UNAUTHENTICATED` y no se
  guarda nada.
- **CA-6**: **Dado** el contrato, **cuando** se intenta mandar un argumento `autor`, **entonces** es un
  error de validación de GraphQL: el autor no se puede elegir (no hay suplantación).

### Historia 3 · Validación (Prioridad: P1)

**Criterios de aceptación**:

- **CA-7**: **Dado** un texto vacío o solo con espacios, **cuando** se publica, **entonces** responde
  `BAD_USER_INPUT` con «La reseña debe tener entre 1 y 500 caracteres.».
- **CA-8**: **Dado** un texto de 501 caracteres (después de recortar espacios), **cuando** se publica,
  **entonces** responde el mismo error. Con 500 caracteres se acepta.
- **CA-9**: **Dado** un puntaje de 0, 6 o -1, **cuando** se publica, **entonces** responde
  `BAD_USER_INPUT` con «El puntaje debe estar entre 1 y 5.».
- **CA-10**: **Dado** un texto con espacios al principio y al final, **cuando** se publica,
  **entonces** se guarda recortado.

### Historia 4 · El texto se guarda tal cual y no ejecuta código (Prioridad: P1)

**Criterios de aceptación**:

- **CA-11**: **Dado** el texto `<img src=x onerror=alert(1)>`, **cuando** se publica y se consulta,
  **entonces** `texto` es exactamente ese string (no se escapa ni se modifica en el servidor): el
  escape es responsabilidad de quien lo muestra (`textContent`, spec 019; fallas 5–7).
- **CA-12**: **Dado** un texto con comillas y `'); DROP TABLE comentarios; --`, **cuando** se publica,
  **entonces** se guarda literal y la tabla sigue existiendo (SQL parametrizado).
- **CA-13**: **Dado** las operaciones `resenas` y `crearResena`, **cuando** se invocan, **entonces** ya
  no responden `NOT_IMPLEMENTED`.

### Casos borde

- Emojis y tildes cuentan como caracteres de JavaScript (`length`); el límite es el mismo en el front
  y en el servidor.

## Requisitos *(obligatorio)*

- **FR-001**: `resenas` MUST ser pública y ordenarse por fecha descendente.
- **FR-002**: `crearResena` MUST exigir sesión (cualquier rol) y tomar el autor de la sesión.
- **FR-003**: El texto MUST recortarse y tener de 1 a 500 caracteres; el puntaje, de 1 a 5.
- **FR-004**: El texto MUST guardarse sin escapar ni sanear; los mensajes de error no lo repiten.
- **FR-005**: `Resena` MUST mapear la tabla `comentarios`: `calificacion` → `puntaje`,
  `creado_en` → `creadaEn`.

## Contrato (fragmento del SDL, sin cambios)

```graphql
type Resena { id: ID!  autor: String!  texto: String!  puntaje: Int!  creadaEn: String! }

type Query { resenas: [Resena!]! }

type Mutation {
  crearResena(texto: String!, puntaje: Int!): Resena!   # usuario logueado
}
```

## Casos de error

| Situación | `extensions.code` | Mensaje | CA |
|---|---|---|---|
| Sin sesión | `UNAUTHENTICATED` | «Necesitás iniciar sesión.» | CA-5 |
| Texto vacío o de más de 500 | `BAD_USER_INPUT` | «La reseña debe tener entre 1 y 500 caracteres.» | CA-7, CA-8 |
| Puntaje fuera de 1–5 | `BAD_USER_INPUT` | «El puntaje debe estar entre 1 y 5.» | CA-9 |

## Riesgos de seguridad

- **Fallas 5–7 (XSS almacenado)**: el texto se guarda tal cual (CA-11); el front lo pinta con
  `textContent` y la CSP bloquea scripts inline. Sanear en el servidor se descarta porque cambia lo
  que escribió el usuario y da falsa seguridad.
- **Suplantación**: el autor sale de la sesión (CA-6).
- **Falla 8 (CSRF)**: es una mutación con sesión: exige el token (cubierto por la 001).
- **Spam**: no hay límite de reseñas por usuario; queda anotado como mejora (no lo pide el
  enunciado).

## Criterios de éxito

- **SC-001**: Los tests de XSS de la batería de seguridad del TP4 sobre reseñas tienen su equivalente
  GraphQL (CA-11), y la 019 verifica el escape en el front.

## Supuestos

- El autor es el `username` (no el nombre visible), porque es único y no lo puede editar el usuario.
- La REST de comentarios (límites 3–280) sigue igual hasta el cierre de la Fase 2.
- Borrar reseñas no está en el contrato; queda fuera de alcance.
