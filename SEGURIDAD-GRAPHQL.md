# 🛡️ Seguridad GraphQL — Plantilla

> **Estado: plantilla.** Se completa a medida que cada spec de seguridad pasa a verde. No escribir
> resultados inventados: cada sección se llena con la observación y el test reales.
>
> Regla del TP4: todo se observa **a mano contra `localhost`**. No se escriben scripts que automaticen
> ataques.

## Cómo usar esta plantilla

1. Buscar la falla cuya spec ya está en verde (columna **Estado** de la tabla de progreso).
2. Reemplazar cada bloque `<!-- COMPLETAR -->` por el contenido real.
3. Verificar que el nombre del test citado empiece con `CA-n:` y exista en el repositorio.
4. Actualizar la tabla de progreso.
5. Borrar los comentarios de la falla una vez completada.

### Formato obligatorio por falla

Cada falla lleva estas cuatro secciones, en este orden:

- **Qué es**: la debilidad y el ataque que habilita.
- **Cómo se observó**: la petición manual contra `localhost`, la respuesta y la fecha.
- **Cómo se corrigió**: el mecanismo concreto y los archivos tocados.
- **Qué test la cubre**: archivo y nombre del test (`CA-n: ...`).

## Progreso

| Falla | Spec | Control estático | Estado |
|---|---|---|---|
| 25 — Introspección abierta | [011](./specs/011-introspeccion/spec.md) | `GQL-01` | ⬜ Pendiente |
| 26 — Abuso de alias | [012](./specs/012-alias-rate/spec.md) | `GQL-02` | ⬜ Pendiente |
| 27 — Consultas profundas | [013](./specs/013-profundidad/spec.md) | `GQL-03` | ⬜ Pendiente |
| 28 — Consultas costosas | [014](./specs/014-costo-paginacion/spec.md) | `GQL-04` | ⬜ Pendiente |
| 29 — Batching sin límite | [015](./specs/015-batching/spec.md) | `GQL-05` | ⬜ Pendiente |
| 30 — Autorización por campo | [016](./specs/016-autorizacion-campo/spec.md) | `GQL-06` | ⬜ Pendiente |
| 31 — Mensajes que filtran | [017](./specs/017-sugerencias/spec.md) | `GQL-07` | ⬜ Pendiente |
| 32 — Tamaño de petición | [018](./specs/018-tamano/spec.md) | `GQL-08` | ⬜ Pendiente |

---

## Falla 25 — Introspección abierta en producción

**Qué es.** Con la introspección habilitada, cualquiera descarga el esquema completo, incluidas las
operaciones de administración, y planifica el ataque sin adivinar.

**Cómo se observó.**

<!-- COMPLETAR: petición exacta contra localhost, respuesta obtenida y fecha. -->

**Cómo se corrigió.**

<!-- COMPLETAR: mecanismo y archivos. Referencia: spec 011. -->

**Qué test la cubre.**

<!-- COMPLETAR: tests/seguridad-graphql/introspeccion.test.ts -> "CA-1: ..." -->

---

## Falla 26 — Abuso de alias

**Qué es.** GraphQL permite pedir el mismo campo muchas veces con alias distintos en una sola
petición. Cien `login` con alias esquivan un límite contado por petición HTTP (falla 12 del TP4).

**Cómo se observó.**

<!-- COMPLETAR: operación con alias contra localhost, cuántos intentos se ejecutaron y fecha. -->

**Cómo se corrigió.**

<!-- COMPLETAR: límite de alias y rate limit por intento. Referencia: spec 012. -->

**Qué test la cubre.**

<!-- COMPLETAR: tests/seguridad-graphql/alias.test.ts y rate-limit.test.ts -> "CA-3: ...", "CA-4: ..." -->

---

## Falla 27 — Consultas profundas

**Qué es.** Una consulta anidada en ciclo (`pedido → mesa → pedidos → mesa → …`) agota CPU y memoria
de la base.

**Cómo se observó.**

<!-- COMPLETAR: consulta con profundidad mayor al límite, tiempo de respuesta y fecha. -->

**Cómo se corrigió.**

<!-- COMPLETAR: regla de profundidad y valor. Referencia: spec 013. -->

**Qué test la cubre.**

<!-- COMPLETAR: tests/seguridad-graphql/profundidad.test.ts -> "CA-1: ...", "CA-3: ..." -->

---

## Falla 28 — Consultas costosas

**Qué es.** Listas enormes o muchos campos caros en una sola operación saturan la base aunque la
profundidad sea baja.

**Cómo se observó.**

<!-- COMPLETAR: operación costosa o lista sin limit, respuesta y fecha. -->

**Cómo se corrigió.**

<!-- COMPLETAR: presupuesto de costo y paginación. Referencia: spec 014. -->

**Qué test la cubre.**

<!-- COMPLETAR: tests/seguridad-graphql/costo.test.ts -> "CA-1: ...", "CA-4: ..." -->

---

## Falla 29 — Batching sin límite

**Qué es.** Apollo acepta un arreglo de operaciones en un solo `POST`; un arreglo grande multiplica
el trabajo y esquiva los límites pensados por operación.

**Cómo se observó.**

<!-- COMPLETAR: body en arreglo contra localhost, cuántas operaciones se ejecutaron y fecha. -->

**Cómo se corrigió.**

<!-- COMPLETAR: middleware antes de Apollo y segunda barrera. Referencia: spec 015. -->

**Qué test la cubre.**

<!-- COMPLETAR: tests/seguridad-graphql/batching.test.ts -> "CA-1: ..." y el E2E "CA-6: ..." -->

---

## Falla 30 — Autorización por campo ausente

**Qué es.** Controlar el rol solo en la query raíz deja caminos laterales; por ejemplo,
`pedido { mesa { pedidos } }` llega a datos privados a través de una relación.

**Cómo se observó.**

<!-- COMPLETAR: contexto anónimo o de cliente, consulta anidada y respuesta obtenida. -->

**Cómo se corrigió.**

<!-- COMPLETAR: control de rol por campo. Referencia: spec 016. -->

**Qué test la cubre.**

<!-- COMPLETAR: tests/seguridad-graphql/autorizacion.test.ts -> "CA-2: ..." -->

---

## Falla 31 — Mensajes que filtran el esquema

**Qué es.** Las sugerencias de GraphQL (`Did you mean …?`) revelan operaciones ocultas al atacante.

**Cómo se observó.**

<!-- COMPLETAR: campo mal escrito contra localhost en producción, mensaje con sugerencia y fecha. -->

**Cómo se corrigió.**

<!-- COMPLETAR: formatError (src/graphql/seguridad.ts) y, si existe, hideSchemaDetailsFromClientErrors en producción. Referencia: spec 017. -->

**Qué test la cubre.**

<!-- COMPLETAR: tests/seguridad-graphql/errores-sugerencias.test.ts -> "CA-1: ...", "CA-3: ..." -->

---

## Falla 32 — Tamaño de petición sin límite

**Qué es.** Un documento GraphQL de varios MB satura el parser antes de que actúen los límites de
profundidad, costo o alias.

**Cómo se observó.**

<!-- COMPLETAR: body de varios MB contra localhost, comportamiento y fecha. -->

**Cómo se corrigió.**

<!-- COMPLETAR: límite de body en /graphql. Referencia: spec 018. -->

**Qué test la cubre.**

<!-- COMPLETAR: tests/seguridad-graphql/tamano.test.ts -> "CA-2: ...", "CA-3: ..." -->

---

## Las 24 fallas del TP4 en GraphQL

Completar una fila por cada grupo de fallas del TP4 que se mantiene, con el mecanismo y el test que
lo cubre.

| Fallas TP4 | Cómo se mantiene en GraphQL | Test |
|---|---|---|
| 1–4 Inyección SQL | <!-- COMPLETAR --> | <!-- COMPLETAR --> |
| 5–7 XSS | <!-- COMPLETAR --> | <!-- COMPLETAR --> |
| 8 CSRF | <!-- COMPLETAR --> | <!-- COMPLETAR --> |
| 12 Fuerza bruta | <!-- COMPLETAR --> | <!-- COMPLETAR --> |
| 18–19 Autorización | <!-- COMPLETAR --> | <!-- COMPLETAR --> |
| 20 Inyección de comandos | <!-- COMPLETAR --> | <!-- COMPLETAR --> |
| 21–22 Exposición de información | <!-- COMPLETAR --> | <!-- COMPLETAR --> |
