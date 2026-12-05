# Plan técnico: 019 — Front del cliente y retiro de REST

## Enfoque

Un módulo cliente único que centraliza el transporte GraphQL y el manejo de errores, y el retiro
de las rutas REST de negocio una vez que el front ya no las usa.

## Archivos

| Archivo | Cambio |
|---|---|
| `src/public/js/graphql.js` | Nuevo; `consultar` y `ErrorGraphQL` |
| `src/public/js/app.js` | Operaciones nombradas y variables; Zod de respuesta |
| `src/public/index.html` | `<script type="module">` y referencia a `graphql.js` |
| `src/app.ts` | Retiro de rutas REST de negocio |
| `src/routes/admin.routes.ts` | Solo imágenes |
| `scripts/check-security.ts` | Apunta a GraphQL y a la subida |
| `tests/e2e/cliente.spec.ts` | CA-10, con `resetear` + `sembrar` en `beforeEach` |

`playwright.config.ts` (001) y `Mutation.sembrar` (004) ya existen: esta spec los consume, no los
crea. `tests/e2e/helpers.ts` (001) concentra el `beforeEach`.

## Cambios de esquema o datos

```sql
ALTER TABLE pedidos DROP COLUMN IF EXISTS mesa;
```

La columna texto `pedidos.mesa` se elimina al retirar el REST transitorio. La fuente de verdad es
`pedidos.mesa_id`. No se agregan tablas.

## Estrategia de tests

| Nivel | Archivo | Qué cubre |
|---|---|---|
| Unitario | `tests/front-graphql.test.ts` | CA-1, CA-2, CA-5 |
| Integración | `tests/front-errores.test.ts` | CA-3, CA-4, CA-7 |
| Integración | `tests/graphql/rutas-retiradas.test.ts` | CA-6, CA-8, CA-9 |
| E2E | `tests/e2e/cliente.spec.ts` | CA-10 |

Los tests del front pueden usar `jsdom` o MSW si ya está configurado; si no, se prueban las
funciones puras (`consultar` con `fetch` mockeado) y el E2E cubre el recorrido real.
El `beforeEach` de los tres E2E (019, 020 y 021) ejecuta `resetear` y `sembrar` contra la API real
para arrancar con datos conocidos.

## Riesgos

- Retirar REST antes de migrar `app.js` rompe el sitio; el orden es migrar y después retirar.
- `credentials` mal configurado pierde la cookie de sesión.
- El token CSRF debe leerse de la cookie para la subida.
- `check-security.ts` no debe quedar buscando archivos eliminados.
- Sin `<script type="module">`, el navegador no ejecuta `import` y el front queda en blanco.
- Si `sembrar` no existe cuando corren los E2E, el `beforeEach` falla; por eso 004 la implementa y
  001 crea el `playwright.config.ts`. Esta spec no debe volver a crearlos.
- `DROP COLUMN pedidos.mesa` debe ir después de migrar el front y los tests, no antes.
- Un test del TP4 solo se elimina si su comportamiento ya no existe; el resto se migra a
  `tests/graphql/**` o `tests/seguridad-graphql/**`.

## Orden de commits

1. `spec: 019 front cliente`
2. `test: 019 front cliente (rojo)`
3. `feat: 019 front cliente (verde)`
4. `refactor: 019 front cliente` (solo si hace falta)
