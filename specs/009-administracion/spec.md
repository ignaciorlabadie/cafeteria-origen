# Especificación: 009 · Administración

**Rama**: `feature/009-administracion`

**Creada**: 2026-12-07

**Estado**: Borrador (pendiente de aprobación del grupo en PR)

**Dueño**: Ramiro Stallone

**Depende de**: 001 y 008 (login, para CA-7). Los tests del reporte insertan los pedidos por SQL,
así que no depende de la 004.

**Entrada**: el administrador lista usuarios, cambia roles (nunca el propio), consulta cuánto se
vendió por origen de café en un rango de fechas y prueba la conexión con un host de una lista
blanca. Todo exige rol ADMIN.

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia 1 · Solo el admin administra (Prioridad: P1)

**Criterios de aceptación**:

- **CA-1**: **Dado** las operaciones `usuarios`, `cambiarRol`, `reportePorOrigen` y `probarConexion`,
  **cuando** las invoca un anónimo, **entonces** cada una responde `UNAUTHENTICATED`.
- **CA-2**: **Dado** las mismas operaciones, **cuando** las invoca un cliente, un barista o un mozo,
  **entonces** cada una responde `FORBIDDEN` y no tiene efecto.

### Historia 2 · Usuarios y roles (Prioridad: P1)

**Criterios de aceptación**:

- **CA-3**: **Dado** el seed, **cuando** un admin consulta `usuarios { id usuario rol }`, **entonces**
  recibe todos los usuarios ordenados por id, con el rol en mayúsculas, y la respuesta no contiene
  contraseñas ni hashes.
- **CA-4**: **Dado** un usuario cliente, **cuando** un admin ejecuta
  `cambiarRol(usuarioId: …, rol: BARISTA)`, **entonces** recibe el usuario con `rol: BARISTA` y la
  base guarda `'barista'`.
- **CA-5**: **Dado** un admin, **cuando** intenta cambiar su propio rol, **entonces** recibe
  `BAD_USER_INPUT` con «No podés cambiar tu propio rol.» y su rol no cambia.
- **CA-6**: **Dado** un id que no existe o no es válido, **cuando** se cambia su rol, **entonces**
  responde `NOT_FOUND` con «Usuario no encontrado.».
- **CA-7**: **Dado** un usuario con sesión iniciada como admin, **cuando** otro admin le cambia el rol
  a CLIENTE, **entonces** su sesión se cierra: su próxima petición es anónima (`yo` es `null`) y ya no
  conserva los permisos viejos.

### Historia 3 · Reporte por origen (Prioridad: P1)

**Criterios de aceptación**:

- **CA-8**: **Dado** una base sin pedidos y luego pedidos con 2 «Espresso Pocillo Colombia» (5740
  c/u), 1 «Filtrado Mediano Colombia» (15 g × 180 + 3200 = 5900), 1 «Espresso Pocillo Etiopía»
  (18 g × 240 + 2500 = 6820) y 1 «Muffin de chocolate», **cuando** un admin
  consulta `reportePorOrigen` sin fechas, **entonces** recibe
  `[{ origen: "Colombia", unidades: 3, facturado: 17380 }, { origen: "Etiopía", unidades: 1,
  facturado: 6820 }]`: ordenado por facturado descendente, sin pastelería y sin orígenes sin ventas.
- **CA-9**: **Dado** un pedido `CANCELADO`, **cuando** se consulta el reporte, **entonces** no se
  cuenta.
- **CA-10**: **Dado** pedidos del 1/12 y del 5/12, **cuando** se consulta con
  `desde: "2026-12-01", hasta: "2026-12-01"`, **entonces** solo cuenta los del 1/12 (ambas fechas son
  inclusivas: `hasta` cubre todo el día). Con solo `desde: "2026-12-02"` cuenta los del 5/12.
- **CA-11**: **Dado** una fecha con otro formato (`"01/12/2026"`, `"2026-13-01"`, `"hoy"`), **cuando**
  se consulta, **entonces** responde `BAD_USER_INPUT` con «Las fechas deben tener el formato
  AAAA-MM-DD.».
- **CA-12**: **Dado** `desde` posterior a `hasta`, **cuando** se consulta, **entonces** responde
  `BAD_USER_INPUT` con «La fecha desde no puede ser posterior a hasta.».
- **CA-13**: **Dado** un `desde` con un intento de inyección (`"2026-12-01' OR '1'='1"`), **cuando**
  se consulta, **entonces** responde el error de formato de CA-11 (no llega a la base).

### Historia 4 · Probar conexión sin inyección de comandos (Prioridad: P1)

**Criterios de aceptación**:

- **CA-14**: **Dado** el host `127.0.0.1` (de la lista blanca), **cuando** un admin ejecuta
  `probarConexion`, **entonces** se ejecuta `ping` con argumentos separados y sin shell, y responde
  `true` si el ping termina con código 0 y `false` si no.
- **CA-15**: **Dado** un host fuera de la lista blanca (`"8.8.8.8"`, `"127.0.0.1; cat /etc/passwd"`,
  `"$(id)"`), **cuando** se prueba, **entonces** responde `BAD_USER_INPUT` con «Host no permitido.» y
  no se ejecuta ningún proceso (fallas CMD del TP4).
- **CA-16**: **Dado** un ping que no termina en 5 segundos, **cuando** se prueba, **entonces** el
  proceso se corta y responde `false`.
- **CA-17**: **Dado** las cuatro operaciones, **cuando** se invocan, **entonces** ya no responden
  `NOT_IMPLEMENTED`.

## Requisitos *(obligatorio)*

- **FR-001**: Las cuatro operaciones MUST exigir rol ADMIN en su resolver.
- **FR-002**: `cambiarRol` MUST rechazar el cambio del propio rol y MUST cerrar las sesiones activas
  del usuario afectado.
- **FR-003**: `reportePorOrigen` MUST agrupar por `productos.variedad`, excluir pastelería y pedidos
  cancelados, y calcular `facturado` con el `precio_unitario` guardado de cada ítem.
- **FR-004**: Las fechas MUST validarse con Zod (`AAAA-MM-DD` y fecha real) antes de ir como
  parámetros `$n`.
- **FR-005**: `probarConexion` MUST validar contra la lista blanca y ejecutar con `spawn` sin shell
  ni concatenación, con tiempo máximo de 5 s.
- **FR-006**: `Usuario` nunca MUST exponer contraseña ni hash (el tipo no los tiene).

## Contrato (fragmento del SDL, sin cambios)

```graphql
type Usuario { id: ID!  usuario: String!  rol: Rol! }
type ReporteOrigen { origen: String!  unidades: Int!  facturado: Int! }

type Query {
  reportePorOrigen(desde: String, hasta: String): [ReporteOrigen!]!    # ADMIN
  usuarios: [Usuario!]!                                                # ADMIN
}

type Mutation {
  cambiarRol(usuarioId: ID!, rol: Rol!): Usuario!                      # ADMIN
  probarConexion(host: String!): Boolean!                              # ADMIN
}
```

## Casos de error

| Situación | `extensions.code` | Mensaje | CA |
|---|---|---|---|
| Sin sesión | `UNAUTHENTICATED` | «Necesitás iniciar sesión.» | CA-1 |
| Rol distinto de ADMIN | `FORBIDDEN` | «No tenés permisos para esta operación.» | CA-2 |
| Cambiar el propio rol | `BAD_USER_INPUT` | «No podés cambiar tu propio rol.» | CA-5 |
| Usuario inexistente | `NOT_FOUND` | «Usuario no encontrado.» | CA-6 |
| Fecha mal formada | `BAD_USER_INPUT` | «Las fechas deben tener el formato AAAA-MM-DD.» | CA-11, CA-13 |
| Rango invertido | `BAD_USER_INPUT` | «La fecha desde no puede ser posterior a hasta.» | CA-12 |
| Host fuera de la lista blanca | `BAD_USER_INPUT` | «Host no permitido.» | CA-15 |

## Riesgos de seguridad

- **Fallas 18–19 (autorización)**: control de rol en cada resolver (CA-1, CA-2), nunca en el front.
- **Escalada de privilegios**: nadie se cambia su propio rol (CA-5) y un rol quitado no sobrevive en
  una sesión abierta (CA-7).
- **Fallas CMD (inyección de comandos)**: lista blanca + `spawn` sin shell (CA-15); el control CMD-01
  de `check:security` sigue vigente.
- **Falla 1 (SQL injection)** en fechas: validación de formato + parámetros (CA-13).
- **Falla 30**: `usuarios` expone el rol de todos; solo lo ve el admin.

## Criterios de éxito

- **SC-001**: Las cuatro operaciones tienen tests de autorización con los 5 perfiles.
- **SC-002**: Ningún test ejecuta `ping` real: el ejecutor se inyecta (plan.md).

## Supuestos

- Lista blanca de hosts: la del TP4 (`127.0.0.1`, `proveedor.origen.com`).
- Las fechas se interpretan en la zona horaria de la base de datos.
- Los reportes REST del TP4 (facturación, cantidad por tipo, más vendido, ventas por variedad) no
  están en el contrato GraphQL: sus tests se eliminan al cierre de la Fase 2, con la justificación en
  el PR. `reportePorOrigen` reemplaza a «ventas por variedad».
- Gestión de productos y cambio de contraseña no están en el contrato; siguen por REST hasta la 021.
