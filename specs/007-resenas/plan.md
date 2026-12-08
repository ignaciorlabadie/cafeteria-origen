# Plan de implementación: 007 · Reseñas

**Rama**: `feature/007-resenas` | **Fecha**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

## Resumen

Agregar a `comentarios.service` las funciones `listarResenas()` y `publicar()` con los límites del
enunciado, e implementar `resenas`, `crearResena` y el tipo `Resena`.

## Control de constitución

| Principio | Cómo se cumple |
|---|---|
| III · Seguridad | autor desde la sesión, texto sin sanear pero escapado al mostrar, SQL parametrizado |
| IV · Dominio | límites y recorte en el servicio; el resolver solo valida forma y rol |
| V · Tipado | mapper `Resena` → `Comentario` (fila de la base) |

## Estructura

```text
src/services/comentarios.service.ts   # CAMBIA: listarResenas(), publicar()
codegen.ts                            # CAMBIA: mapper Resena → '../../tipos#Comentario'
src/graphql/resolvers/
├── Resena.ts                         # NUEVO: id, autor, texto, puntaje, creadaEn
├── Query.ts                          # CAMBIA: resenas
├── Mutation.ts                       # CAMBIA: crearResena
└── pendientes.ts                     # CAMBIA
tests/graphql/resenas.test.ts         # NUEVO: CA-1 a CA-13
```

## Decisiones

**D1 · Rol.** `requiereRol(ctx, 'cliente', 'barista', 'mozo', 'admin')` = «cualquier usuario con
sesión». Se usa la lista explícita en lugar de un helper nuevo para que un rol futuro no quede
habilitado sin decidirlo.

**D2 · Validación.** Zod en el resolver:
`texto: z.string().trim().min(1, MSG).max(500, MSG)`, `puntaje: z.number().int().min(1, MSG2).max(5,
MSG2)`, con los mensajes de la tabla de errores; si falla, `entradaInvalida()` con el mensaje del
primer problema (igual que la 009: no depende de `validar()` de la 002). El servicio `publicar()`
vuelve a validar con `texto()`/`entero()` de `src/validacion.ts` (defensa en profundidad, como el
TP4).

**D3 · Listado.** `SELECT * FROM comentarios WHERE texto IS NOT NULL AND calificacion IS NOT NULL
ORDER BY creado_en DESC, id DESC` (CA-2). `autor` nulo → `''`.

**D4 · Inserción.** `INSERT INTO comentarios (autor, texto, calificacion) VALUES ($1, $2, $3)
RETURNING *`, con `autor = usuario.username` de `requiereRol`.

**D5 · Tests con sesión.** En el arnés, el perfil `cliente` (`cliente_prueba`) basta: CA-3 verifica
`autor: "cliente_prueba"`.

## Verificación

`npm test`, `test:seguridad`; a mano, publicar con sesión de `cliente` y token, y leer como anónimo.
