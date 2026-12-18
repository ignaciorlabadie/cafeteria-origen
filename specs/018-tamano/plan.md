# Plan de implementación: 018 · Tamaño máximo del cuerpo (falla 32)

**Rama**: `feature/018-tamano` | **Fecha**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

## Resumen

En `src/app.ts`, registrar `app.use('/graphql', express.json({ limit: LIMITE_CUERPO_GRAPHQL }),
manejarCuerpoGrande)` **antes** de `app.use(express.json({ limit: '1mb' }))`. El parser global no
vuelve a leer un cuerpo ya leído (`body-parser` lo detecta), así que no hace falta excluir `/graphql`.

## Estructura

```text
src/graphql/seguridad.ts                 # CAMBIA: LIMITE_CUERPO_GRAPHQL = '100kb', manejarCuerpoGrande()
src/app.ts                               # CAMBIA: parser y manejador de /graphql antes del global
scripts/check-security.ts                # CAMBIA: control GQL-07
package.json                             # CAMBIA: test:seguridad
tests/graphql/seguridad-tamano.test.ts   # NUEVO: CA-1 a CA-7
```

## Decisiones

**D1 · Manejador del 413.** Middleware de error de Express (4 parámetros) montado en `/graphql`: si
`err.type === 'entity.too.large'` responde 413 con el JSON de CA-1; si no, `next(err)` (lo sigue
atendiendo `manejadorErrores` del TP4). No se toca `src/middleware/errores.ts`.

**D2 · Orden y CSRF (CA-4).** El parser va antes de `verificarCsrf`, igual que el global hoy. Con un
cuerpo grande, el parser corta primero (413); con uno chico y sin token, corta `verificarCsrf` (403).
En ningún caso se ejecuta la operación.

**D3 · CA-3.** Supertest con `.set('Transfer-Encoding', 'chunked')` y el cuerpo escrito con `req.write`
en partes, sin `Content-Length`.

**D4 · Control GQL-07** (tipo `presente`, archivos `src/app.ts` y `src/graphql/seguridad.ts`, patrón
`/LIMITE_CUERPO_GRAPHQL/` en `app.ts` y `/'100kb'/` en `seguridad.ts`).

## Riesgos

- Mover el parser cambia el orden de `src/app.ts`, que comparten todas las specs: hacer `git pull` de
  `dev` antes de abrir el PR.

## Verificación

`npm run test:seguridad`, `npm test` (las baterías REST del TP4, CA-6), `check:security`; a mano,
repetir las dos mediciones de la spec.
