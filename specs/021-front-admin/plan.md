# Plan técnico: 021 — Panel de administración

## Enfoque

Migrar `admin.js` al cliente GraphQL de 019, dejando la subida de imágenes como única llamada REST.
Las operaciones se definen como constantes y los valores viajan en variables.

## Archivos

| Archivo | Cambio |
|---|---|
| `src/public/admin.html` | `<script type="module">` y referencia a `graphql.js` |
| `src/public/js/admin.js` | Operaciones GraphQL; subida REST con CSRF |
| `src/public/js/graphql.js` | Reutilizado con `import` |
| `tests/e2e/admin.spec.ts` | CA-10, con `resetear` + `sembrar` en `beforeEach` |

## Cambios de esquema o datos

Ninguno.

## Estrategia de tests

| Nivel | Archivo | Qué cubre |
|---|---|---|
| Unitario | `tests/admin-front.test.ts` | CA-1, CA-9 |
| Integración | `tests/graphql/admin.test.ts` | CA-2, CA-3, CA-4, CA-5, CA-6 |
| Integración | `tests/graphql/imagenes.test.ts` | CA-7 |
| Integración | `tests/front-errores.test.ts` | CA-8 |
| E2E | `tests/e2e/admin.spec.ts` | CA-10 |

## Riesgos

- Un formulario que envía `precio` falla por validación de GraphQL; el input debe eliminarse.
- La subida necesita el header CSRF del TP4; sin él, el servidor la rechaza.
- `innerHTML` con nombres de usuario reabre XSS.
- El panel debe seguir funcionando si el reporte viene vacío.
- `admin.html` debe cargar `admin.js` con `type="module"`; si sigue como script clásico, `import`
  falla en el navegador.
- Los reportes ahora son queries GraphQL; el panel debe adaptar `cantidadVendida` de objeto a
  lista.
- El E2E debe reiniciar y sembrar la base antes de cada test para no depender del orden.

## Orden de commits

1. `spec: 021 front admin`
2. `test: 021 front admin (rojo)`
3. `feat: 021 front admin (verde)`
4. `refactor: 021 front admin` (opcional)
