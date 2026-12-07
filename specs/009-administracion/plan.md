# Plan de implementación: 009 · Administración

**Rama**: `feature/009-administracion` | **Fecha**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

## Resumen

Implementar `usuarios`, `cambiarRol`, `reportePorOrigen` y `probarConexion` con
`requiereRol(ctx, 'admin')`. Se agregan `reportes.service.porOrigen()`, un servicio de conexión con
ejecutor inyectable (la lógica de `admin.routes.ts` del TP4) y una función para cerrar las sesiones de
un usuario.

## Control de constitución

| Principio | Cómo se cumple |
|---|---|
| III · Seguridad | rol en cada resolver, lista blanca + `spawn` sin shell, fechas validadas, sesiones cerradas al cambiar rol |
| IV · Dominio | reglas en `services/` (reporte, conexión, «no a sí mismo») |
| VI · Pirámide | resolvers con el arnés; el ping se prueba con un ejecutor falso |

## Estructura

```text
src/middleware/sesion.ts             # CAMBIA: cerrarSesionesDe(usuarioId)
src/services/usuarios.service.ts     # CAMBIA: cambiarRol(adminId, usuarioId, rol)
src/services/reportes.service.ts     # CAMBIA: porOrigen({ desde, hasta })
src/services/conexion.service.ts     # NUEVO: HOSTS_PERMITIDOS, probar(host, ejecutar = ping)
src/routes/admin.routes.ts           # CAMBIA: usa HOSTS_PERMITIDOS del servicio (una sola lista)
src/graphql/resolvers/
├── Query.ts                         # CAMBIA: usuarios, reportePorOrigen
├── Mutation.ts                      # CAMBIA: cambiarRol, probarConexion
└── pendientes.ts                    # CAMBIA: queda vacío → se elimina con sus usos en index.ts
tests/graphql/administracion.test.ts # NUEVO: CA-1 a CA-17
```

## Decisiones

**D1 · Mapper de `Usuario`.** Sigue siendo `UsuarioSesion` (001). `usuarios` mapea cada fila de
`usuarios.service.listar()` a `{ id, username, rol, nombre }`: el hash no sale del resolver.

**D2 · `cambiarRol`.** El resolver valida el id (entero positivo; si no, `NOT_FOUND`) y convierte el
enum a minúsculas con un `Record<RolGraphQL, Rol>`. El servicio:
- si `usuarioId === adminId` → `ErrorValidacion('No podés cambiar tu propio rol.')`;
- `UPDATE usuarios SET rol = $1 WHERE id = $2 RETURNING id, username, rol, nombre`;
- si no hay fila → `null` (el resolver lanza `noEncontrado('Usuario no encontrado.')`).

Después, el resolver llama a `cerrarSesionesDe(usuarioId)`, que recorre el `Map` de sesiones y borra
las de ese usuario (CA-7).

**D3 · Reporte.**

```sql
SELECT pr.variedad AS origen,
       SUM(pi.cantidad) AS unidades,
       SUM(pi.cantidad * pi.precio_unitario) AS facturado
  FROM pedido_items pi
  JOIN pedidos p ON p.id = pi.pedido_id
  JOIN productos pr ON pr.id = pi.producto_id
 WHERE pr.variedad IS NOT NULL
   AND p.estado <> 'CANCELADO'
   AND ($1::date IS NULL OR p.creado_en >= $1::date)
   AND ($2::date IS NULL OR p.creado_en < $2::date + 1)
 GROUP BY pr.variedad
 ORDER BY facturado DESC
```

Fechas con Zod: `z.string().regex(/^\d{4}-\d{2}-\d{2}$/)` más un `refine` que comprueba que la
fecha existe (`2026-13-01` no pasa), y otro que `desde <= hasta`. `unidades` y `facturado` se
convierten con `Number` y `Math.round` (llegan como texto desde PostgreSQL).

**D4 · Conexión.**

```ts
export const HOSTS_PERMITIDOS = ['127.0.0.1', 'proveedor.origen.com'] as const;
export type Ejecutor = (comando: string, args: string[], tiempoMaximoMs: number) => Promise<number | null>;
export async function probar(host: string, ejecutar: Ejecutor = ejecutarSinShell): Promise<boolean>;
```

`ejecutarSinShell` usa `spawn(comando, args, { shell: false })`, mata el proceso al vencer el tiempo
y devuelve el código de salida (o `null`). `probar` valida la lista blanca **antes** de ejecutar
(`ErrorValidacion('Host no permitido.')`) y devuelve `codigo === 0`. Los tests inyectan un ejecutor
falso que registra las llamadas (CA-14 a CA-16). El resolver no recibe el ejecutor: lo usa con el
valor por defecto.

**D5 · `pendientes.ts`.** Con la 009 se implementan las últimas operaciones del contrato. Si al
mergearla las demás specs de la Fase 2 ya están, `pendientes.ts` queda vacío y se elimina (y el
código `NOT_IMPLEMENTED` de la lista blanca de `formatError`, con su test CA-14 de la 001, se quita en
un commit `spec: 001 retirar NOT_IMPLEMENTED`). Si no, se elimina con la última spec que se mergee.

## Riesgos

- **CA-7 en el arnés**: el arnés no usa el `Map` de sesiones. CA-7 se prueba por HTTP con dos agentes
  (admin y el usuario afectado) usando el login REST o el de la 008.

## Verificación

`npm test`, `check:security` (CMD-01 a CMD-03 siguen en verde). A mano, en Docker:
`probarConexion(host: "127.0.0.1")` con sesión de admin.
