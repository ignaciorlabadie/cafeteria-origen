# Especificación: 018 — Tamaño de petición (falla 32)

**Rama**: `feature/018-tamano`
**Creada**: 2026-12-04
**Estado**: Borrador para revisión
**Falla del PDF**: 32 — Tamaño de petición sin límite
**Depende de**: 001 (montaje de `/graphql`)

## 1. Contexto

Un documento GraphQL de varios MB satura el parser aunque la operación sea inválida. Se limita el
body de `/graphql` a **100 KB** y se aplica antes de Apollo y de la validación, pero sin tocar el
límite de 8 MB de la subida de imágenes, que es una ruta REST aparte.

El `express.json({ limit: '1mb' })` global actual no sirve: hay que montar un parser específico
para `/graphql` antes del global.

## 2. Criterios de aceptación

### CA-1 — Body dentro del límite

- **Dado** una operación de menos de 100 KB.
- **Cuando** se envía a `/graphql`.
- **Entonces** se procesa normalmente.

### CA-2 — Body por encima del límite

- **Dado** un body de más de 102 400 bytes.
- **Cuando** se envía a `/graphql`.
- **Entonces** se rechaza con `TOO_MANY_REQUESTS` (o HTTP 413 traducido) y no llega al parser de
  GraphQL ni a la base.

### CA-3 — Documento de varios MB

- **Dado** un documento de 5 MB.
- **Cuando** se envía.
- **Entonces** se rechaza sin consumir CPU de parsing.

### CA-4 — Límite exacto

- **Dado** un body de exactamente 102 400 bytes.
- **Cuando** se envía.
- **Entonces** se acepta si la operación es válida.

### CA-5 — La subida conserva su límite

- **Dado** `POST /api/admin/imagenes`.
- **Cuando** se sube una imagen de hasta 2 MB.
- **Entonces** se acepta con las validaciones del TP4 (extensión, magic number, tamaño y nombre).
- **Y** el límite de 100 KB no se aplica a esa ruta.

### CA-6 — Error genérico

- **Dado** un body rechazado por tamaño.
- **Cuando** se inspecciona la respuesta.
- **Entonces** no se refleja el body ni se filtra el stack.

### CA-7 — Otros endpoints

- **Dado** `GET /api/salud` y las rutas REST transitorias.
- **Cuando** se usan.
- **Entonces** conservan su parser y su límite hasta 019.

### CA-8 — Control estático

- **Dado** `npm run check:security`.
- **Cuando** se evalúa GQL-08.
- **Entonces** falla si `/graphql` no tiene un límite de 100 KB montado antes de Apollo.

### CA-9 — E2E del límite

- **Dado** la app real levantada con Playwright en `NODE_ENV=test` y la base reiniciada y sembrada.
- **Cuando** un cliente envía un body de más de 102 400 bytes a `/graphql`.
- **Entonces** recibe `TOO_MANY_REQUESTS` (o HTTP 413 traducido) y la operación no llega al parser
  ni a la base.
- **Y** una operación normal sigue funcionando después del rechazo.

## 3. Contrato SDL

No cambia.

## 4. Errores

| Caso | `extensions.code` | Mensaje esperado |
|---|---|---|
| Body > 100 KB | `TOO_MANY_REQUESTS` | `La petición es demasiado grande.` |
| Body malformado | `BAD_USER_INPUT` | `La petición debe enviarse como JSON.` |

## 5. Diseño

### App

```ts
app.use('/graphql', express.json({ limit: '100kb' }));
app.use('/graphql', expressMiddleware(apollo, { context }));
app.use(express.json({ limit: '1mb' })); // resto de REST transitorio
```

- El parser de `/graphql` va **antes** de Apollo y del parser global.
- Un middleware de error para `entity.too.large` responde con el formato GraphQL y
  `TOO_MANY_REQUESTS`.
- La subida de imágenes mantiene `express.json({ limit: '8mb' })` en su ruta y el límite de 2 MB
  del contenido decodificado.

### Riesgos de seguridad

- Montar el parser global antes del específico hace que el límite de 1 MB gane.
- El límite debe medir bytes, no caracteres.
- El mensaje no debe repetir el body.
- Un límite demasiado bajo rompe consultas legítimas grandes; 100 KB es holgado para este esquema.
- La ruta de imágenes no debe heredar el límite de 100 KB.

## 6. Autorización

No cambia.

## 7. Tareas

Ver [`tasks.md`](./tasks.md). Resumen:

1. Montar el parser de 100 KB específico para `/graphql`.
2. Manejar `entity.too.large` con formato GraphQL.
3. Conservar el límite de imágenes.
4. GQL-08 y tests de CA-1 a CA-8, más E2E de CA-9.

## 8. Fuera de alcance

- Compresión.
- Límite de respuesta.
- Límite de cantidad de campos (cubierto por 014).

## 9. Decisiones y preguntas resueltas

- 100 KB para `/graphql`, 8 MB de body para imágenes y 2 MB de imagen decodificada.
- El E2E de CA-9 es requisito del PDF y complementa las pruebas de integración.
- El error de tamaño es `TOO_MANY_REQUESTS`, consistente con los demás límites.
- No depende de 019: el retiro de REST es posterior y no cambia el límite de `/graphql`. Por eso
  esta spec va en la Fase 3 y no crea una dependencia hacia adelante.
