# Plan técnico: 018 — Tamaño de petición

## Enfoque

Un parser JSON específico para `/graphql` con límite de 100 KB montado antes de Apollo, y un
manejador de `entity.too.large` que responde en formato GraphQL. La subida de imágenes queda
aislada.

## Archivos

| Archivo | Cambio |
|---|---|
| `src/app.ts` | Parser de 100 KB para `/graphql`; error de tamaño |
| `src/graphql/errores.ts` | Formato del error de tamaño |
| `src/routes/admin.routes.ts` | La subida conserva su parser de 8 MB |
| `scripts/check-security.ts` | GQL-08 |
| `tests/seguridad-graphql/tamano.test.ts` | CA-1 a CA-7 |
| `tests/graphql/http/tamano.test.ts` | CA-9 (Supertest) |

## Cambios de esquema o datos

Ninguno.

## Estrategia de tests

| Nivel | Archivo | Qué cubre |
|---|---|---|
| Integración | `tests/seguridad-graphql/tamano.test.ts` | CA-1, CA-2, CA-3, CA-4, CA-7 |
| Integración | `tests/graphql/imagenes.test.ts` | CA-5 |
| Unitario | `tests/seguridad-graphql/tamano.test.ts` | CA-6 |
| Estático | `scripts/check-security.ts` | CA-8 |
| Integración HTTP | `tests/graphql/http/tamano.test.ts` | CA-9 |

El body grande se genera en el test con `'a'.repeat(102_401)`; no se versiona un archivo grande.

## Riesgos

- El orden de los middleware es la parte crítica: hoy `app.ts` monta `express.json({ limit: '1mb' })`
  antes que todo; hay que reemplazarlo por el enrutamiento de parsers de la spec para que `/graphql`
  nunca pase por el de 1 MB.
- `express.json` mide el body crudo; un JSON con escapes puede superar 100 KB con pocos caracteres.
- El error de tamaño de body llega como error de Express, no de Apollo; hay que traducirlo.
- La ruta de imágenes usa su propio parser; verificar que no herede el de `/graphql`.

## Orden de commits

1. `spec: 018 tamano`
2. `test: 018 tamano (rojo)`
3. `feat: 018 tamano (verde)`
4. `refactor: 018 tamano` (opcional)
