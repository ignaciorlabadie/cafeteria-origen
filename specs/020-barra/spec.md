# Especificación: 020 — Pantalla de la barra

**Rama**: `feature/020-barra`
**Creada**: 2026-12-04
**Estado**: Borrador para revisión
**Funcionalidad del PDF**: Pantalla nueva: cola de la barra
**Depende de**: 006 (cola y transiciones), 019 (cliente GraphQL)

## 1. Contexto

`barra.html` es una pantalla nueva para el personal. Muestra los pedidos `PENDIENTE` y
`EN_PREPARACION` con sus ítems y su mesa **en una sola consulta**, con botones para avanzar el
estado y actualización cada 10 segundos.

## 2. Criterios de aceptación

### CA-1 — Acceso restringido

- **Dado** un usuario anónimo o CLIENTE.
- **Cuando** abre `barra.html`.
- **Entonces** la pantalla no muestra pedidos y redirige al login o muestra `FORBIDDEN`.
- **Y** con BARISTA o ADMIN ve la cola y puede avanzar estados.
- **Y** con MOZO ve la cola en modo lectura, sin botones de transición, porque
  `cambiarEstadoPedido` es solo BARISTA y ADMIN (006). Si igual se intenta, el servidor devuelve
  `FORBIDDEN`.

### CA-2 — Una sola consulta

- **Dado** la pantalla cargada.
- **Cuando** se refresca.
- **Entonces** hace **una sola** operación con dos alias (`pendientes` y `enPreparacion`) que trae
  ambos estados con sus ítems y su mesa, con `limit: 30` por estado.
- **Y** no hace una consulta por pedido.
- **Y** el costo de la operación (3962) está por debajo del máximo de 014 (5000), y su profundidad
  (4) por debajo de 6.
- **Y** si un estado devuelve exactamente 30 pedidos, la pantalla avisa "Puede haber más pedidos de
  los que se muestran".

### CA-3 — Contenido

- **Dado** pedidos en ambos estados.
- **Cuando** se pintan.
- **Entonces** cada tarjeta muestra id, mesa o “para retirar”, estado, ítems, cantidades y hora.
- **Y** el total se muestra si la pantalla lo necesita.

### CA-4 — Transiciones válidas

- **Dado** un pedido `PENDIENTE`.
- **Cuando** se pinta.
- **Entonces** muestra “Iniciar preparación” y “Cancelar”.
- **Y** un pedido `EN_PREPARACION` muestra solo “Marcar listo”.
- **Y** no se ofrecen transiciones inválidas.

### CA-5 — Actualización cada 10 segundos

- **Dado** la pantalla abierta.
- **Cuando** pasan 10 segundos.
- **Entonces** se refresca sin solaparse con la consulta anterior.
- **Y** al desmontar se cancela el intervalo.

### CA-6 — Errores preservan la lista

- **Dado** un fallo de red o un `errors` de GraphQL.
- **Cuando** falla el refresco.
- **Entonces** la lista anterior se conserva y se muestra un aviso.
- **Y** un `FORBIDDEN` o `UNAUTHENTICATED` redirige al login.

### CA-7 — Mutación y refresco

- **Dado** un pedido en preparación.
- **Cuando** se marca listo.
- **Entonces** se ejecuta `cambiarEstadoPedido`, se muestra el resultado y se refresca la cola.
- **Y** un error de transición muestra el mensaje sin perder la lista.

### CA-8 — Sin fetch fuera del módulo

- **Dado** `barra.js`.
- **Cuando** se busca `fetch`.
- **Entonces** solo usa `graphql.js`.

### CA-9 — E2E

- **Dado** la app real y la base reiniciada y sembrada antes de cada test (`resetear` + `sembrar`).
- **Cuando** un cliente crea un pedido y un barista lo ve y lo pasa a LISTO.
- **Entonces** el pedido desaparece de `PENDIENTE` y aparece en el estado siguiente.
- **Y** este es el segundo recorrido E2E que pide el PDF, además del cliente de 019.

## 3. Contrato SDL

No cambia. Usa `pedidos`, `cambiarEstadoPedido` y los campos de `Pedido` de 005 y 006.

## 4. Errores

| Caso | `extensions.code` | Comportamiento |
|---|---|---|
| Sin sesión | `UNAUTHENTICATED` | Redirige al login |
| Cliente | `FORBIDDEN` | Muestra “No tenés permiso” |
| Transición inválida | `BAD_USER_INPUT` | Aviso y refresco |
| Límite | `TOO_MANY_REQUESTS` | Aviso y pausa el refresco |

## 5. Diseño

### Operación

```graphql
query ColaBarra {
  pendientes: pedidos(estado: PENDIENTE, limit: 30) { ...PedidoCola }
  enPreparacion: pedidos(estado: EN_PREPARACION, limit: 30) { ...PedidoCola }
}
fragment PedidoCola on Pedido {
  id
  estado
  creadoEn
  mesa { numero }
  items { cantidad producto { nombre } }
}
```

### Pantalla

- `barra.html` + `barra.js`.
- `barra.html` carga `barra.js` como `<script type="module">` y `barra.js` importa `consultar`
  desde `graphql.js`; sin `type="module"` el `import` no funciona.
- `graphql.js` centraliza el transporte.
- `setInterval` de 10 s con una bandera para no solapar y `clearInterval` al salir.
- El render usa `textContent`.

### Riesgos de seguridad

- La pantalla no decide permisos; el servidor los aplica.
- No pintar datos con `innerHTML`.
- Un `FORBIDDEN` no debe mostrar pedidos parciales.
- El polling no debe generar un bucle si falla; se espacia o se detiene tras varios errores.

## 6. Autorización

Igual que 006: ver la cola, BARISTA, MOZO y ADMIN; avanzar estados, solo BARISTA y ADMIN. El
front oculta los botones según `yo.rol`, pero quien decide es el servidor. El front maneja
`UNAUTHENTICATED` y `FORBIDDEN`.

## 7. Tareas

Ver [`tasks.md`](./tasks.md). Resumen:

1. Crear `barra.html` con `type="module"` y `barra.js`.
2. Implementar la consulta con dos alias.
3. Implementar el polling y las transiciones.
4. E2E del recorrido con `resetear` + `sembrar` en `beforeEach`.

## 8. Fuera de alcance

- WebSockets o suscripciones.
- Impresión de comandas.
- Asignación de pedidos a un barista.

## 9. Decisiones y preguntas resueltas

- Una sola consulta con dos alias, como pide el PDF, con `limit: 30` por estado para respetar el
  costo máximo de 014.
- MOZO ve la cola pero no la avanza.
- Polling cada 10 s, sin solapamiento.
- Solo se ofrecen transiciones válidas.
- `barra.html` usa `<script type="module">` para poder importar `graphql.js`.
- El E2E reinicia y siembra la base antes de cada test.
