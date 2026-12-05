# Especificación: 016 — Autorización por campo (falla 30)

**Rama**: `feature/016-autorizacion-campo`
**Creada**: 2026-12-04
**Estado**: Borrador para revisión
**Falla del PDF**: 30 — Autorización por campo ausente
**Depende de**: 006 (Mesa.pedidos), 007 (crearResena), 008 (sesión), 009 (admin)

## 1. Contexto

Una query pública puede llegar a datos privados a través de una relación. El ejemplo del PDF:
`pedido { mesa { pedidos } }` parte de un pedido público y llega a todos los pedidos de la mesa.
La autorización debe aplicarse **en cada campo sensible**, no solo en la raíz.

## 2. Criterios de aceptación

### CA-1 — Pedido público acotado

- **Dado** un anónimo o un CLIENTE.
- **Cuando** consulta `pedido(id) { id estado total items { producto { nombre } cantidad subtotal } mesa { numero } }`.
- **Entonces** recibe el pedido, sus ítems, su total y su mesa.

### CA-2 — Relación privada bloqueada

- **Dado** un anónimo o un CLIENTE.
- **Cuando** consulta `pedido { mesa { pedidos { id } } }`.
- **Entonces** el campo `pedidos` devuelve `FORBIDDEN`.
- **Y** la respuesta no incluye ningún pedido de la mesa.

### CA-3 — Personal habilitado

- **Dado** un BARISTA, MOZO o ADMIN.
- **Cuando** consulta `mesa { pedidos }`.
- **Entonces** recibe los pedidos de la mesa según su rol.

### CA-4 — Matriz completa

- **Dado** los cuatro contextos (anónimo, cliente, barista, admin) y los cuatro roles del personal.
- **Cuando** se ejecutan las operaciones sensibles.
- **Entonces** la matriz de la sección 6 se cumple con `UNAUTHENTICATED` o `FORBIDDEN` según haya o
  no sesión.

### CA-5 — Rechazo no revela existencia

- **Dado** un usuario sin permiso.
- **Cuando** intenta leer un recurso privado inexistente y uno existente.
- **Entonces** recibe el mismo tipo de error, sin distinguir si el recurso existe.

### CA-6 — Sesión exigida en reseñas

- **Dado** un anónimo.
- **Cuando** ejecuta `crearResena`.
- **Entonces** devuelve `UNAUTHENTICATED`.

### CA-7 — Crear pedido público

- **Dado** un anónimo.
- **Cuando** ejecuta `crearPedido`.
- **Entonces** funciona.

### CA-8 — Control estático

- **Dado** `npm run check:security`.
- **Cuando** se evalúa GQL-06.
- **Entonces** falla si `Mesa.pedidos` no tiene control de rol o si algún resolver admin no llama a
  `exigirRol`.

## 3. Contrato SDL

No agrega tipos. Se documenta la autorización por campo.

## 4. Errores

| Caso | `extensions.code` | Mensaje esperado |
|---|---|---|
| Sin sesión en campo privado | `UNAUTHENTICATED` | `Necesitás iniciar sesión.` |
| Rol insuficiente | `FORBIDDEN` | `No tenés permiso para esta operación.` |

## 5. Diseño

### Helper

`src/graphql/seguridad.ts`:

```ts
export function exigirRol(contexto: ContextoGraphQL, ...roles: Rol[]): UsuarioSesion {
  if (!contexto.usuario) throw new ErrorAutenticacion('Necesitás iniciar sesión.');
  if (!roles.includes(contexto.usuario.rol)) throw new ErrorPermiso('No tenés permiso para esta operación.');
  return contexto.usuario;
}

export function exigirSesion(contexto: ContextoGraphQL): UsuarioSesion { ... }
```

- Se usa en la primera línea de cada resolver sensible.
- `Mesa.pedidos` lo usa en el resolver del campo.
- Los resolvers que ya validaban roles en 006 y 009 se migran al helper.

### Matriz

| Campo | Anónimo | CLIENTE | MOZO | BARISTA | ADMIN |
|---|---|---|---|---|---|
| `productos`, `producto`, `mesas`, `resenas` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `pedido(id)` y campos de `Pedido` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `Pedido.mesa` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `Mesa.pedidos` | ❌ | ❌ | ✅ | ✅ | ✅ |
| `pedidos`, `cambiarEstadoPedido` | ❌ | ❌ | ✅ | ✅ | ✅ |
| `crearPedido` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `crearResena` | ❌ | ✅ | ✅ | ✅ | ✅ |
| `usuarios`, `cambiarRol`, `reportePorOrigen`, `probarConexion` | ❌ | ❌ | ❌ | ❌ | ✅ |
| CRUD de productos, `cambiarContrasena` | ❌ | ❌ | ❌ | ❌ | ✅ |
| `yo` | `null` | ✅ | ✅ | ✅ | ✅ |

### Riesgos de seguridad

- La autorización en la raíz no protege relaciones: es exactamente la falla 30.
- `Pedido.mesa` es público, pero no debe llevar a `Mesa.pedidos`.
- Un error distinto para recurso inexistente revela información: se usa el mismo error de permiso.
- El helper debe recibir el contexto real, no un rol leído del cliente.

## 6. Autorización

Ver la matriz de la sección 5.

## 7. Tareas

Ver [`tasks.md`](./tasks.md). Resumen:

1. Implementar `exigirRol` y `exigirSesion`.
2. Migrar 006 y 009 al helper.
3. Aplicarlo en `Mesa.pedidos` y en cada resolver sensible.
4. Tests de la matriz completa.

## 8. Fuera de alcance

- Directivas `@auth` (el helper es suficiente y más testeable).
- Roles por recurso (un cliente no es dueño de un pedido: con el id alcanza).
- Permisos granulares por campo más allá de la matriz.

## 9. Decisiones y preguntas resueltas

- `Mesa.pedidos` exige MOZO/BARISTA/ADMIN; `Pedido.mesa` es público.
- `crearPedido` es público.
- El rechazo no distingue recurso existente de inexistente.
