# Plan técnico: 003 — Precio del dominio

## Enfoque

Spec de verificación: no agrega funcionalidad nueva, blinda la regla de precio y evita que se
duplique en resolvers o en el front. Se apoya en `calcularPrecio()` y en el servicio de catálogo
de 002.

## Archivos

| Archivo | Cambio |
|---|---|
| `tests/catalogo-precios.test.ts` | CA-1, CA-2, CA-3, CA-6 |
| `tests/graphql/precio.test.ts` | CA-4, CA-5 |
| `src/graphql/resolvers/producto.ts` | Sin aritmética; solo `padre.precio` |

## Cambios de esquema o datos

Ninguno. Se usan los precios de `catalogo.ts` y los datos sembrados.

## Estrategia de tests

| Nivel | Archivo | Qué cubre |
|---|---|---|
| Unitario | `tests/catalogo-precios.test.ts` | CA-1, CA-2, CA-3, CA-6 |
| Resolvers | `tests/graphql/precio.test.ts` | CA-4, CA-5 |
| Integración | `tests/graphql/precio.test.ts` | CA-3, CA-6 |
| Seguridad | — | — |

## Riesgos

- Un test que compare contra una lista hardcodeada de 20 precios se vuelve frágil; se compara
  contra `calcularPrecio()` y solo se fija el caso de referencia `7360`.
- Si el resolver pasa a calcular el precio, el test de espía debe fallar.

## Orden de commits

1. `spec: 003 precio dominio`
2. `test: 003 precio dominio (rojo)`
3. `feat: 003 precio dominio (verde)`
4. `refactor: 003 precio dominio` (solo si hace falta)
