# Plan de implementación: 016 · Autorización por campo (falla 30)

**Rama**: `feature/016-auth-campo` | **Fecha**: 2026-12-08 | **Spec**: [spec.md](./spec.md)

## Resumen

La 016 es una spec de **auditoría**: el control de rol de `Mesa.pedidos` vive en la 006. Esta spec
agrega la batería de seguridad por campo (`npm run test:seguridad`), un control estático `GQL-09` en
`check:security` y la reflexión de la falla 30. No agrega lógica de dominio ni cambia el SDL.

## Control de constitución

| Principio | Cómo se cumple |
|---|---|
| II · TDD trazable | rojo = test + control que fallan sin la 006; verde = guard de la 006 + `GQL-09` |
| III · Seguridad | autorización en el campo `Mesa.pedidos`, no solo en la raíz (falla 30) |
| IV · Dominio | sin reglas nuevas; solo se audita el guard existente |
| VI · Pirámide | integración de resolvers con el arnés de la 001 |

## Estructura

```text
tests/graphql/seguridad-auth-campo.test.ts   # NUEVO: CA-1 a CA-8
scripts/check-security.ts                    # CAMBIA: control GQL-09
package.json                                 # CAMBIA: test:seguridad incluye el test nuevo
SEGURIDAD-GRAPHQL.md                         # CAMBIA: falla 30
```

Sin cambios en `src/graphql/`: el resolver `Mesa.pedidos` con `requiereRol` lo entrega la 006.

## Decisiones

**D1 · Arnés.** Los tests usan `ejecutar()` de `tests/graphql/arnes.ts` con los perfiles ya
disponibles (anónimo, cliente, barista, mozo y admin; `mozo` ya existe en el arnés). El pedido de
prueba se crea con `crearPedido` (004) tras `resetear` y `sembrar` (001).

**D2 · Propagación del error (CA-1, CA-2).** `Mesa.pedidos` es `[Pedido!]!`; el error lo vuelve
`null` y se propaga a `Pedido.mesa` (nullable). El test verifica: `data.pedido.mesa === null`,
`errors[0].extensions.code` esperado, `errors[0].path` termina en `['pedido', 'mesa', 'pedidos']`, y
`data.pedido.estado` sigue presente.

**D3 · Control GQL-09.** Nuevo control en `scripts/check-security.ts`:

```ts
{
  id: 'GQL-09',
  categoria: 'GraphQL',
  titulo: 'Autorización por campo en Mesa.pedidos (falla 30)',
  detalle: 'El resolver de Mesa.pedidos debe exigir rol con requiereRol.',
  tipo: 'presente',
  archivos: ['src/graphql/resolvers/Mesa.ts'],
  patron: /requiereRol\s*\(/,
  critico: true,
}
```

**D4 · Dependencia y rojo.** En `dev` sin la 006, `src/graphql/resolvers/Mesa.ts` no existe: el control
`GQL-09` falla (`no se encontró … para revisar`) y los tests reciben `NOT_IMPLEMENTED`. Ese es el rojo
honesto de la falla. Con la 006 mergeada (guard en `Mesa.ts`), el control y los tests pasan. Por eso
este spec se implementa **después de la 006**.

**D5 · Sin cambios de contrato.** El SDL ya declara `Mesa.pedidos(estado)` y los roles en comentarios;
la 016 solo verifica que se cumplan.

## Verificación

`npm test`, `npm run test:seguridad`, `npm run check:security`. A mano: crear un pedido, consultarlo
como anónimo con `pedido(id) { mesa { pedidos { id } } }` y ver el error en `mesa.pedidos` con
`mesa: null`.

## Riesgos

- Si la 006 cambia la forma del error (por ejemplo deja `mesa` con `pedidos: []`), el test debe
  actualizarse junto con la spec, nunca para que pase.
- El control `GQL-09` depende del nombre de archivo `Mesa.ts` que fija la 006; si cambia, se actualiza
  el control.