# Guía de validación: 001 · Esquema base

Cómo comprobar de punta a punta que la spec está cumplida. No contiene código de implementación.

## Requisitos

- Node 22.12 o superior y `npm ci` hecho.
- Para la verificación manual: `docker compose up -d --build` (app en `http://localhost:8080`).

## 1. Tests automáticos (sin Docker)

```bash
npm run codegen          # no debe dejar cambios en git
npm run typecheck
npm test                 # incluye tests/graphql/*.test.ts: CA-1 a CA-24
npm run test:seguridad   # 29/29, sin cambios
npm run check:security   # 37/37, sin cambios
```

Esperado: todo en verde y cada test de `tests/graphql/` nombrado con su `CA-n`.

## 2. Verificación manual con curl (app en Docker)

| Paso | Petición | Resultado esperado | CA |
|---|---|---|---|
| Consulta anónima | `curl -s -X POST localhost:8080/graphql -H 'Content-Type: application/json' -d '{"query":"query Yo { yo { id usuario rol } }"}'` | `{"data":{"yo":null}}` | CA-1 |
| Mutación por GET | `curl -s -o /dev/null -w '%{http_code}' 'localhost:8080/graphql?query=mutation%20L%7Blogout%7D' -H 'apollo-require-preflight: true'` | `405` | CA-3 |
| Contenido simple | `curl -s -o /dev/null -w '%{http_code}' -X POST localhost:8080/graphql -H 'Content-Type: text/plain' -d '{"query":"{yo{id}}"}'` | `400` | CA-15 |
| Operación pendiente | `POST` con `query P { productos { id } }` | `errors[0].extensions.code = NOT_IMPLEMENTED`, sin `stacktrace` | CA-14 |
| `resetear` fuera de test | `POST` con `mutation R { resetear }` | error de validación (no existe) | CA-21 |
| Salud | `curl -s localhost:8080/api/salud` | `{"ok":true,...}` | CA-23 |

## 3. Con sesión (navegador)

1. Iniciar sesión en `http://localhost:8080/admin.html` como `barista`.
2. En la consola del navegador, leer la cookie `csrf` y hacer un `fetch('/graphql', …)` con
   `Content-Type: application/json` y `X-CSRF-Token` → `yo.rol` = `BARISTA` (CA-6).
3. Repetir sin `X-CSRF-Token` → HTTP 403 (CA-16).

## Referencias

- Contrato: [contracts/schema.graphql](./contracts/schema.graphql) y
  [contracts/schema.test.graphql](./contracts/schema.test.graphql).
- Estructuras: [data-model.md](./data-model.md). Decisiones: [research.md](./research.md).
