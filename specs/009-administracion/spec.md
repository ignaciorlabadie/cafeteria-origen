# Especificación: 009 — Administración

**Rama**: `feature/009-administracion`
**Creada**: 2026-12-04
**Estado**: Borrador para revisión
**Funcionalidad del PDF**: 9 — Administración (fallas 19, 20, 21 y 22 del TP4)
**Depende de**: 004 (pedidos), 008 (sesión y rol)

## 1. Contexto

`usuarios`, `cambiarRol`, `reportePorOrigen` y `probarConexion` exigen ADMIN. Un usuario no puede
cambiarse su propio rol (falla 19). `probarConexion` valida el host contra una lista blanca y no
invoca un shell (falla 20). No existe query de diagnóstico y los errores ocultan detalles internos
(fallas 21 y 22).

Para que el panel del TP4 siga funcionando igual, esta spec agrega además el CRUD de productos y
el cambio de contraseña, que el esquema de referencia del PDF no incluye.

## 2. Criterios de aceptación

### CA-1 — Solo ADMIN

- **Dado** una petición anónima.
- **Cuando** consulta `usuarios` o ejecuta cualquier mutación de administración.
- **Entonces** devuelve `UNAUTHENTICATED`.
- **Y** con CLIENTE, MOZO o BARISTA devuelve `FORBIDDEN`.
- **Y** con ADMIN funciona.

### CA-2 — Usuarios sin secretos

- **Dado** una sesión de ADMIN.
- **Cuando** consulta `usuarios { id usuario rol }`.
- **Entonces** recibe la lista ordenada por id y ningún `password` ni hash.

### CA-3 — Cambiar rol válido

- **Dado** un ADMIN y otro usuario existente.
- **Cuando** ejecuta `cambiarRol(usuarioId, BARISTA)`.
- **Entonces** devuelve el usuario con el rol nuevo y se persiste.

### CA-4 — Rol inválido

- **Dado** un rol fuera de `Rol`.
- **Cuando** se envía la mutación.
- **Entonces** GraphQL devuelve `BAD_USER_INPUT`.

### CA-5 — No cambiarse el propio rol

- **Dado** un ADMIN autenticado.
- **Cuando** ejecuta `cambiarRol` con su propio id.
- **Entonces** devuelve `BAD_USER_INPUT` con `No podés cambiar tu propio rol.`
- **Y** el rol del usuario no cambia.

### CA-6 — Usuario inexistente

- **Dado** un id que no existe.
- **Cuando** se ejecuta `cambiarRol`.
- **Entonces** devuelve `NOT_FOUND`.

### CA-7 — Reporte por origen

- **Dado** pedidos con cafés de distintas variedades en un rango de fechas.
- **Cuando** un ADMIN consulta `reportePorOrigen(desde, hasta)`.
- **Entonces** devuelve por cada origen `{ origen, unidades, facturado }`, donde `unidades` es la
  suma de cantidades y `facturado` la suma de `cantidad × precio_unitario`.
- **Y** el rango de fechas es inclusivo.
- **Y** la pastelería sin variedad no aparece.
- **Y** un rango sin ventas devuelve `[]`.
- **Y** si se pasa `mesaId`, solo cuenta los pedidos de esa mesa, para cumplir el cruce
  origen–mesa–fecha que pide el PDF narrativo.

### CA-8 — Fechas inválidas

- **Dado** `desde > hasta` o una fecha que no tiene el formato `AAAA-MM-DD`.
- **Cuando** se consulta el reporte.
- **Entonces** devuelve `BAD_USER_INPUT`.
- **Y** sin fechas se reportan todos los pedidos.
- **Y** `hasta: "2026-12-01"` incluye los pedidos de todo ese día (hasta las 23:59:59.999).

### CA-9 — Probar conexión

- **Dado** un host de la lista blanca.
- **Cuando** un ADMIN ejecuta `probarConexion(host)`.
- **Entonces** devuelve un booleano y nunca el comando, la salida ni el error del proceso.
- **Y** el comando se ejecuta con `spawn` y `shell: false` (cumple “no invoca un shell”), nunca con
  `exec` ni con un shell intermedio.
- **Y** el flag de cantidad de paquetes depende de la plataforma: `-n` en Windows y `-c` en
  Linux/macOS.
- **Y** el runner de ping es inyectable: en los tests se reemplaza por un doble y **no se ejecuta un
  ping real**.
- **Y** un host fuera de la lista devuelve `BAD_USER_INPUT` sin ejecutar ningún proceso.
- **Y** un payload como `127.0.0.1; rm -rf /` se rechaza sin shell.

### CA-10 — Sin diagnóstico

- **Dado** un ADMIN autenticado.
- **Cuando** intenta consultar un campo de diagnóstico o el entorno.
- **Entonces** el campo no existe en el esquema y devuelve `BAD_USER_INPUT`.

### CA-11 — CRUD de productos

- **Dado** un ADMIN.
- **Cuando** crea un producto con datos válidos.
- **Entonces** devuelve el producto con su `precio` calculado.
- **Y** actualizar cambia solo los campos enviados.
- **Y** eliminar es lógico (`activo = false`), no borra la fila, para no romper pedidos históricos.
- **Y** un nombre duplicado devuelve `BAD_USER_INPUT` con `Ya existe un producto con ese nombre.`
- **Y** un producto inexistente devuelve `NOT_FOUND`.
- **Y** el cliente nunca envía `precio` ni `total`.

### CA-12 — Cambiar contraseña

- **Dado** un ADMIN autenticado.
- **Cuando** ejecuta `cambiarContrasena(nueva)` con 8 a 200 caracteres.
- **Entonces** se guarda el hash y puede loguearse con la nueva.
- **Y** con menos de 8 caracteres devuelve `BAD_USER_INPUT`.

### CA-13 — Reportes del panel

- **Dado** una sesión de ADMIN y pedidos cargados.
- **Cuando** el panel consulta `facturacion`, `masVendido`, `cantidadVendida`, `ticketPromedio` y
  `ventasPorVariedad(variedad)`.
- **Entonces** cada query devuelve la misma información que los endpoints REST del TP4
  (`/reportes/facturacion`, `/reportes/mas-vendido`, `/reportes/cantidad-vendida`,
  `/reportes/ticket-promedio`, `/reportes/ventas-por-variedad`).
- **Y** `cantidadVendida` se devuelve como lista `[CantidadPorTipo!]!` porque GraphQL no tiene
  mapas; el panel la recorre igual que antes.
- **Y** `ticketPromedio` se devuelve como escalar `Float!` (el resolver desenvuelve `{ promedio }`),
  así que el panel pasa de `data.promedio` a `data.ticketPromedio`.
- **Y** `ventasPorVariedad` valida la variedad contra la lista blanca y usa SQL parametrizado, a
  diferencia del REST vulnerable del TP4.
- **Y** sin sesión devuelve `UNAUTHENTICATED` y con un rol distinto de ADMIN, `FORBIDDEN`.
- **Y** un rango vacío devuelve ceros o `[]`, nunca un error interno.

## 3. Contrato SDL

```graphql
type ReporteOrigen {
  origen: String!
  unidades: Int!
  facturado: Int!
}

type Facturacion {
  facturado: Int!
  pedidos: Int!
}

type ProductoMasVendido {
  id: ID!
  nombre: String!
  tipo: TipoProducto!
  unidades: Int!
}

type CantidadPorTipo {
  tipo: TipoProducto!
  unidades: Int!
}

type VentaPorVariedad {
  variedad: String
  nombre: String!
  unidades: Int!
  total: Int!
}

type Query {
  usuarios: [Usuario!]!
  reportePorOrigen(desde: String, hasta: String, mesaId: Int): [ReporteOrigen!]!
  facturacion: Facturacion!
  masVendido: ProductoMasVendido
  cantidadVendida: [CantidadPorTipo!]!
  ticketPromedio: Float!
  ventasPorVariedad(variedad: String!): [VentaPorVariedad!]!
}

input NuevoProductoInput {
  tipo: TipoProducto!
  nombre: String!
  tamanio: String
  gramosCafe: Int
  variedad: String
  precioBase: Int!
  precioPorGramo: Int!
}

input ActualizarProductoInput {
  nombre: String
  tamanio: String
  gramosCafe: Int
  variedad: String
  precioBase: Int
  precioPorGramo: Int
  activo: Boolean
}

type Mutation {
  cambiarRol(usuarioId: ID!, rol: Rol!): Usuario!
  probarConexion(host: String!): Boolean!
  crearProducto(input: NuevoProductoInput!): Producto!
  actualizarProducto(id: ID!, input: ActualizarProductoInput!): Producto!
  eliminarProducto(id: ID!): Producto!
  cambiarContrasena(nueva: String!): Boolean!
}
```

## 4. Errores

| Caso | `extensions.code` | Mensaje esperado |
|---|---|---|
| Sin sesión | `UNAUTHENTICATED` | `Necesitás iniciar sesión.` |
| Rol insuficiente | `FORBIDDEN` | `No tenés permiso para esta operación.` |
| Cambio del propio rol | `BAD_USER_INPUT` | `No podés cambiar tu propio rol.` |
| Usuario o producto inexistente | `NOT_FOUND` | `El recurso solicitado no existe.` |
| Rol, fecha, `mesaId` o variedad inválidos | `BAD_USER_INPUT` | Mensaje de validación |
| Host no permitido | `BAD_USER_INPUT` | `Host no permitido.` |
| Nombre de producto duplicado | `BAD_USER_INPUT` | `Ya existe un producto con ese nombre.` |
| Contraseña corta | `BAD_USER_INPUT` | `La contraseña debe tener al menos 8 caracteres.` |

## 5. Diseño

### Resolvers

- Todos usan `exigirRol(contexto, 'ADMIN')` (helper de 001) como primera línea.
- `Query.usuarios`: mapea y descarta `password`.
- `Query.reportePorOrigen`: valida fechas y `mesaId` con Zod y delega en `reportes.porOrigen`.
- `Query.facturacion`, `Query.masVendido`, `Query.cantidadVendida`, `Query.ticketPromedio` y
  `Query.ventasPorVariedad`: delegan en las funciones existentes de `reportes.service` y adaptan
  `Record<string, number>` a `[CantidadPorTipo!]!`.
- `COUNT`, `SUM` y `AVG` de PostgreSQL llegan como string: el resolver los convierte a `Int` o
  `Float`. `ticketPromedio` desenvuelve `{ promedio: Numerico }` y devuelve el número, porque el SDL
  lo declara escalar `Float!`.
- `Mutation.cambiarRol`: valida que el id no sea el del usuario de la sesión y que el rol esté en
  la lista blanca. El auto-cambio devuelve `BAD_USER_INPUT` (la entrada es inválida para ese
  usuario) y no `FORBIDDEN` (el rol ADMIN sí alcanza para la operación): queda como decisión
  registrada.
- `Mutation.probarConexion`: recibe el host, lo valida contra `HOSTS_PERMITIDOS` y llama a un
  runner inyectable:
  ```ts
  type RunnerPing = (host: string, args: string[]) => Promise<boolean>;
  function ejecutarPing(host: string, runner: RunnerPing = pingDelSistema): Promise<boolean> {
    const flag = process.platform === 'win32' ? '-n' : '-c';
    return runner(host, [flag, '3', host]);
  }
  ```
  `pingDelSistema` usa `spawn('ping', args, { shell: false })`. En tests se inyecta un doble y no se
  ejecuta un ping real. Devuelve solo el booleano.
- `Mutation.crearProducto/actualizarProducto/eliminarProducto`: delegan en `catalogo.service`.
- `Mutation.cambiarContrasena`: usa el id de la sesión, nunca un id del cliente.

### Servicios

- `reportes.porOrigen(desde?, hasta?, mesaId?)`:
  ```sql
  SELECT pr.variedad AS origen,
         SUM(pi.cantidad) AS unidades,
         SUM(pi.cantidad * pi.precio_unitario) AS facturado
    FROM pedido_items pi
    JOIN pedidos p ON p.id = pi.pedido_id
    JOIN productos pr ON pr.id = pi.producto_id
   WHERE pr.variedad IS NOT NULL
     AND ($1::date IS NULL OR p.creado_en >= $1::date)
     AND ($2::date IS NULL OR p.creado_en < $2::date + INTERVAL '1 day')
     AND ($3::int IS NULL OR p.mesa_id = $3)
   GROUP BY pr.variedad
   ORDER BY pr.variedad;
  ```
- Las cinco funciones de reportes del panel (`facturacion`, `masVendido`, `cantidadVendidaPorTipo`,
  `ticketPromedio`, `ventasPorVariedad`) se reutilizan tal cual; solo se agrega la validación de
  rol y el mapeo GraphQL. `ventasPorVariedad` ya usa SQL parametrizado.
- `catalogo.actualizar` y `catalogo.eliminar` se ajustan para borrado lógico.
- `probarConexion` conserva la lista blanca y `shell: false`; el runner es inyectable para testear
  sin ejecutar procesos.

### Validación con Zod

- `host`: `z.string().trim().min(1).max(253).refine(h => HOSTS_PERMITIDOS.includes(h))`.
- Fechas: `z.string().date()` opcional (formato `AAAA-MM-DD`, que es lo que envía un
  `<input type="date">`; `datetime()` rechazaría una fecha sola). Se comparan antes de consultar y
  `hasta` es inclusivo por día completo (`< hasta + 1 día`).
- `mesaId`: `z.number().int().positive().optional()`.
- `variedad`: `z.string().refine(v => VARIEDADES_VALIDAS.includes(v))` en `ventasPorVariedad`.
- Producto: nombre 2..80, `precioBase` y `precioPorGramo` enteros no negativos, `gramosCafe`
  0..1000, `variedad` dentro de las variedades válidas.

### Riesgos de seguridad

- Falla 19: controlar el auto-cambio de rol en el servicio, no solo en el front.
- Falla 20: nunca interpolar el host en un shell; validar contra lista blanca y usar `spawn` con
  `shell: false`. El flag `-c` no existe en Windows: se elige por `process.platform`.
- Falla 21/22: no exponer el comando ejecutado, la salida del ping ni variables de entorno.
- El borrado lógico evita romper pedidos históricos y el subtotal de 005.
- `cambiarContrasena` cambia la del usuario de la sesión, no la de un id arbitrario.
- `ventasPorVariedad` no debe repetir la concatenación SQL del REST del TP4.
- Los reportes del panel se agregan al SDL para que 021 no pierda funcionalidad al retirar REST.

## 6. Autorización

| Operación o campo | Anónimo | CLIENTE | MOZO | BARISTA | ADMIN |
|---|---|---|---|---|---|
| `usuarios` | ❌ | ❌ | ❌ | ❌ | ✅ |
| `reportePorOrigen`, `facturacion`, `masVendido`, `cantidadVendida`, `ticketPromedio`, `ventasPorVariedad` | ❌ | ❌ | ❌ | ❌ | ✅ |
| `cambiarRol` | ❌ | ❌ | ❌ | ❌ | ✅ |
| `probarConexion` | ❌ | ❌ | ❌ | ❌ | ✅ |
| `crearProducto`, `actualizarProducto`, `eliminarProducto` | ❌ | ❌ | ❌ | ❌ | ✅ |
| `cambiarContrasena` | ❌ | ❌ | ❌ | ❌ | ✅ |

## 7. Tareas

Ver [`tasks.md`](./tasks.md). Resumen:

1. Agregar las queries y mutaciones al SDL, incluidos los cinco reportes del panel.
2. Implementar `reportes.porOrigen` con fechas y `mesaId` parametrizados.
3. Exponer los reportes existentes con control de rol y mapeo de tipos.
4. Implementar el CRUD con borrado lógico, el cambio de contraseña y el runner de ping inyectable.
5. Tests de CA-1 a CA-13, incluida la matriz de roles, la inyección de comandos y los reportes.

## 8. Fuera de alcance

- Una pantalla de administración nueva (021 migra la existente).
- Gestión de mesas.
- Diagnóstico del servidor (se elimina, no se migra).
- Borrado físico de usuarios.

## 9. Decisiones y preguntas resueltas

- `reportePorOrigen` agrupa por variedad y excluye la pastelería sin origen.
- `reportePorOrigen` acepta `mesaId` opcional para cubrir el cruce origen–mesa–fecha del PDF.
- `eliminarProducto` es lógico para conservar la historia de pedidos.
- `probarConexion` devuelve solo `Boolean!`; el panel mostraba más detalle, pero ese detalle
  filtraba información del servidor. `shell: false` cumple la consigna de “no invoca un shell”.
- Las mutaciones de productos y `cambiarContrasena` se agregan acá por paridad con el panel.
- Los cinco reportes del panel se migran a GraphQL para que `admin.html` funcione igual que antes,
  como exige el PDF, cuando 019 retire las rutas REST.
