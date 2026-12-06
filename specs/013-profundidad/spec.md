# Especificación: 013 — Límite de profundidad (falla 27)

**Rama**: `feature/013-profundidad`
**Creada**: 2026-12-04
**Estado**: Borrador para revisión
**Falla del PDF**: 27 — Consultas profundas
**Depende de**: 001 (servidor), 006 (Mesa.pedidos)

## 1. Contexto

El esquema es cíclico: `Pedido.mesa → Mesa.pedidos → Pedido.mesa …`. Una consulta como
`pedido { mesa { pedidos { mesa { pedidos } } } }` agota la base. Se limita la profundidad a 6 con
`graphql-depth-limit`, que ya está en `package.json`.

## 2. Criterios de aceptación

### CA-1 — Profundidad máxima

- **Dado** una operación con profundidad 7.
- **Cuando** se envía a `/graphql`.
- **Entonces** se rechaza con `TOO_MANY_REQUESTS` antes de ejecutar resolvers.

### CA-2 — Dentro del límite

- **Dado** una operación con profundidad 6.
- **Cuando** se ejecuta.
- **Entonces** funciona normalmente.

### CA-3 — Ciclo bloqueado

- **Dado** una consulta **válida** en todo lo demás, con sesión de BARISTA:
  `query Ciclo { pedido(id: "1") { mesa { pedidos { mesa { pedidos { mesa { pedidos { id } } } } } } } }`
  (profundidad 8).
- **Cuando** se envía.
- **Entonces** se rechaza con `TOO_MANY_REQUESTS` por profundidad, y no por otro error de
  validación (el test verifica el código y el mensaje, no solo que haya un error).

### CA-4 — Fragmentos

- **Dado** una operación que alcanza profundidad 7 usando fragmentos o inline fragments.
- **Cuando** se envía.
- **Entonces** también se rechaza; los fragmentos cuentan.

### CA-5 — Alias no reducen profundidad

- **Dado** una operación profunda con alias.
- **Cuando** se envía.
- **Entonces** el alias no baja la profundidad medida.

### CA-6 — Introspección de desarrollo

- **Dado** `NODE_ENV=development`.
- **Cuando** se consulta `__schema` con profundidad alta.
- **Entonces** la regla ignora los campos `__schema` y `__type` para no romper codegen.

### CA-7 — Control estático

- **Dado** `npm run check:security`.
- **Cuando** se evalúa GQL-03.
- **Entonces** falla si no hay `graphql-depth-limit` o si el máximo no es 6.

## 3. Contrato SDL

No cambia.

## 4. Errores

| Caso | `extensions.code` | Mensaje esperado |
|---|---|---|
| Profundidad > 6 | `TOO_MANY_REQUESTS` | `La consulta es demasiado profunda.` |

## 5. Diseño

### Servidor

- `validationRules: [reglaProfundidad(entorno)]`, que envuelve
  `depthLimit(MAX_DEPTH, { ignore })`:
  - en desarrollo y test, `ignore: ['__schema', '__type']` (solo esos dos campos, no la regex
    `/_/`, que ignoraría cualquier campo con guion bajo);
  - en producción, `ignore: []` (la introspección ya está apagada por 011).
- `graphql-depth-limit` lanza un `GraphQLError` sin código propio. `reglaProfundidad` lo
  reemplaza por uno con `extensions.code = 'TOO_MANY_REQUESTS'` y el mensaje
  `La consulta es demasiado profunda.`, y `formatError` conserva ese código en lugar de
  convertirlo en el `BAD_USER_INPUT` genérico de `GRAPHQL_VALIDATION_FAILED`.
- `MAX_DEPTH = 6` vive en `seguridad.ts` y se reutiliza en el control estático.

### Riesgos de seguridad

- Contar solo la raíz no alcanza: hay que medir campos anidados.
- Ignorar todo lo que empieza con `__` en producción abriría un hueco; se ignora solo en dev/test.
- Un límite demasiado bajo rompe consultas legítimas del panel; 6 alcanza para la consulta más
  profunda del front, `pedidos → items → producto → variedad → nombre` (5).

## 6. Autorización

No cambia. La profundidad se aplica antes de cualquier resolver.

## 7. Tareas

Ver [`tasks.md`](./tasks.md). Resumen:

1. Enganchar `depthLimit(6)`.
2. Mapear el error a `TOO_MANY_REQUESTS`.
3. GQL-03.
4. Tests de CA-1 a CA-7.

## 8. Fuera de alcance

- Límite de costo (014).
- Límite de ancho (breadth) separado del costo.
- Persisted queries.

## 9. Decisiones y preguntas resueltas

- Máximo 6 niveles.
- La introspección se ignora solo fuera de producción, donde además está apagada.
