# Plan técnico: 020 — Pantalla de la barra

## Enfoque

Una pantalla estática que usa el cliente GraphQL de 019, una operación con dos alias y polling
cada 10 segundos con control de solapamiento.

## Archivos

| Archivo | Cambio |
|---|---|
| `src/public/barra.html` | Nueva pantalla con `<script type="module">` |
| `src/public/js/barra.js` | Consulta, polling y transiciones; importa `graphql.js` |
| `src/app.ts` | Sirve `barra.html` |
| `tests/e2e/barra.spec.ts` | CA-9, con `resetear` + `sembrar` en `beforeEach` |

## Cambios de esquema o datos

Ninguno.

## Estrategia de tests

| Nivel | Archivo | Qué cubre |
|---|---|---|
| Unitario | `tests/barra.test.ts` | CA-4, CA-5, CA-6 |
| Integración | `tests/graphql/cola-barra.test.ts` | CA-2, CA-3 |
| Seguridad | `tests/seguridad-graphql/autorizacion.test.ts` | CA-1 |
| E2E | `tests/e2e/barra.spec.ts` | CA-9 |

## Riesgos

- `setInterval` sin bandera genera consultas solapadas y respuestas fuera de orden.
- El polling debe detenerse al cerrar la pestaña.
- La operación con alias debe respetar el límite de 10 de 012.
- Sin `<script type="module">`, el navegador no ejecuta `import` y la pantalla queda vacía.
- El E2E debe reiniciar y sembrar la base antes de cada test para no depender del orden.
- Un error de red no debe borrar la lista.

## Orden de commits

1. `spec: 020 barra`
2. `test: 020 barra (rojo)`
3. `feat: 020 barra (verde)`
4. `refactor: 020 barra` (opcional)
