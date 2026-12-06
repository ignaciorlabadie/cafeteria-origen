# Plan técnico: 010 — Sin N+1 con DataLoader

## Enfoque

Instanciar DataLoader por request y usarlos en los resolvers de relación. La prueba es un conteo
de consultas con `contarConsultas()` sobre una consulta GraphQL que trae 20 pedidos completos.

## Archivos

| Archivo | Cambio |
|---|---|
| `src/graphql/loaders.ts` | `crearLoaders()` y los cuatro loaders |
| `src/graphql/contexto.ts` | `loaders: crearLoaders()` por request |
| `src/graphql/resolvers/pedido.ts` | `items`, `mesa` por loader |
| `src/graphql/resolvers/item-pedido.ts` | `producto` por loader |
| `src/graphql/resolvers/mesa.ts` | `pedidos` por loader |
| `tests/graphql/dataloader.test.ts` | CA-1 a CA-8 |
| `tests/graphql/http/n+1.test.ts` | CA-9 (Supertest, mismo proceso) |
| `tests/graphql/helpers/pedidos.ts` | `crearPedidosDePrueba(n)` para generar 20 pedidos con ítems y mesa |

## Cambios de esquema o datos

Ninguno. Los 20 pedidos de CA-1 y CA-9 los genera `crearPedidosDePrueba(20)` en el test; el seed
de `sembrar` (004) no alcanza.

## Estrategia de tests

| Nivel | Archivo | Qué cubre |
|---|---|---|
| Unitario | `tests/loaders.test.ts` | CA-2, CA-3, CA-7 |
| Integración | `tests/graphql/dataloader.test.ts` | CA-1, CA-5, CA-8 |
| Integración | `tests/graphql/dataloader-aislamiento.test.ts` | CA-4, CA-6 |
| Integración HTTP | `tests/graphql/http/n+1.test.ts` | CA-9 (conteo de consultas por `POST /graphql`) |

El test de CA-1 hace `reiniciarContador()`, ejecuta la consulta de 20 pedidos y compara
`contarConsultas() <= 6`.

## Riesgos

- Instanciar loaders en el servidor (global) mezcla datos entre requests.
- `DataLoader` con `cache: false` pierde la deduplicación; conviene caché por request.
- `MySQL`/PGlite no soporta `ANY` igual: verificar con PGlite. Si falla, usar `IN ($1, $2, ...)`
  generado con placeholders, nunca valores.
- El conteo puede incluir la consulta de sesión del contexto; ajustar el presupuesto o excluirla.
- CA-9 usa Supertest contra la app en el mismo proceso, así que lee `contarConsultas()` sin exponer
  ningún hook por HTTP.

## Orden de commits

1. `spec: 010 dataloader`
2. `test: 010 dataloader (rojo)`
3. `feat: 010 dataloader (verde)`
4. `refactor: 010 dataloader` (solo si hace falta)
