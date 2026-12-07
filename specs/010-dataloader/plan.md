# Plan técnico: 010 — Sin N+1 con DataLoader

## Enfoque

Instanciar los DataLoader por request y usarlos en los resolvers de relación. La prueba es un
conteo exacto de consultas con `contarConsultas()` sobre una consulta GraphQL que trae N pedidos
completos, comparando N = 2 con N = 20.

## Archivos

| Archivo | Cambio | Commit |
|---|---|---|
| `tests/graphql/helpers/pedidos.ts` | `crearPedidosDePrueba(n)`: n pedidos con 2 ítems y mesa | test (rojo) |
| `src/graphql/loaders.ts` | Esqueleto: interfaz `Loaders` y `crearLoaders()` que lanza "no implementado" | test (rojo) |
| `tests/graphql/loaders.test.ts` | CA-2, CA-3, CA-5, CA-7 | test (rojo) |
| `tests/graphql/dataloader.test.ts` | CA-1, CA-4, CA-6, CA-8 | test (rojo) |
| `tests/graphql/http/n+1.test.ts` | CA-9 | test (rojo) |
| `src/graphql/loaders.ts` | Implementación de los cuatro loaders | feat (verde) |
| `src/graphql/contexto.ts` | `loaders: crearLoaders()` por request | feat (verde) |
| `src/graphql/resolvers/pedido.ts` | `items` y `mesa` por loader; `clearAll()` en las mutaciones | feat (verde) |
| `src/graphql/resolvers/item-pedido.ts` | `producto` por loader | feat (verde) |
| `src/graphql/resolvers/mesa.ts` | `pedidos` por loader, después de `exigirRol` | feat (verde) |

## Cambios de esquema o datos

Ninguno. Los pedidos de CA-1 y CA-9 los genera `crearPedidosDePrueba(n)` en el test; el seed de
`sembrar` (004) no alcanza.

## Estrategia de tests

| Nivel | Archivo | CA | Cómo |
|---|---|---|---|
| Unitario | `tests/graphql/loaders.test.ts` | CA-2, CA-3, CA-5, CA-7 | `crearLoaders()` directo + `contarConsultas()` |
| Resolvers | `tests/graphql/dataloader.test.ts` | CA-1, CA-4, CA-6, CA-8 | `server.executeOperation` con contexto armado |
| Integración HTTP | `tests/graphql/http/n+1.test.ts` | CA-9 | Supertest contra `POST /graphql`, mismo proceso |

- CA-1: `reiniciarContador()`, ejecutar la consulta, `expect(contarConsultas()).toBe(4)`; repetir
  con 2 pedidos y comparar los dos conteos.
- CA-9: igual, pero por HTTP y con presupuesto 5, porque cuenta la lectura de sesión.
- CA-6: una operación con dos `crearPedido` con alias sobre la mesa 4; `b.mesa.pedidos` incluye
  los dos ids.

## Riesgos

- Instanciar los loaders en el servidor (globales) mezcla datos entre requests.
- `DataLoader` con `cache: false` pierde la deduplicación; conviene caché por request.
- Una clave objeto sin `cacheKeyFn` no deduplica (`pedidosPorMesa`).
- Si PGlite no infiere el tipo del array en `ANY($1)`, castear con `$1::int[]`. Nunca interpolar
  valores.
- Si el contexto agrega o quita una consulta (008), el presupuesto de CA-9 cambia: se corrige
  primero la spec, en un commit propio, y después el test.

## Orden de commits

1. `spec: 010 dataloader`
2. `test: 010 dataloader (rojo)`
3. `feat: 010 dataloader (verde)`
4. `refactor: 010 dataloader` (solo si hace falta)
