# 🔀 REST vs GraphQL — Plantilla

> **Estado: plantilla.** Se completa cuando el front de 019 y 020 esté implementado y se pueda medir
> la misma pantalla contra la API REST del TP4 y contra `/graphql`.
>
> No escribir números estimados como si fueran medidos: cada valor de la tabla se llena con la
> medición real de DevTools y su fecha.

## Cómo usar esta plantilla

1. Medir el recorrido **antes** (REST del TP4) y anotar cantidad de peticiones y peso transferido.
2. Medir el mismo recorrido **después** (GraphQL, specs 019 y 020) y anotar los mismos datos.
3. Reemplazar cada `<!-- COMPLETAR -->` por el texto o el número real.
4. Registrar fecha, navegador, versión y la lista de acciones del recorrido.
5. Adjuntar el screenshot de ambas mediciones en el PR de cierre.
6. Borrar este bloque de instrucciones y el aviso de estado.

### Procedimiento de medición

1. Levantar la app con `docker compose up -d --build`.
2. Abrir DevTools → Network con **Disable cache** y la caché del navegador vacía.
3. Ejecutar el recorrido de la pantalla de pedidos: abrir el menú, filtrar por origen, agregar dos
   productos, enviar el pedido y ver la confirmación.
4. Anotar la cantidad de peticiones y el peso transferido.
5. Repetir sobre la rama que corresponde a cada medición, sin cambiar el recorrido.

## Índice

- [Qué se ganó](#qué-se-ganó)
- [Qué se perdió](#qué-se-perdió)
- [Qué quedó igual](#qué-quedó-igual)
- [Caché HTTP](#caché-http)
- [Códigos de estado](#códigos-de-estado)
- [Subida de archivos](#subida-de-archivos)
- [Cantidad de peticiones de la pantalla de pedidos](#cantidad-de-peticiones-de-la-pantalla-de-pedidos)
- [Conclusión](#conclusión)

## Qué se ganó

<!-- COMPLETAR: 3 a 5 puntos concretos con evidencia (una sola puerta, consultas a medida, tipado,
errores uniformes, autorización por campo). -->

## Qué se perdió

<!-- COMPLETAR: 3 a 5 puntos concretos (caché HTTP, códigos de estado, subida de archivos,
simplicidad de curl, límites explícitos). -->

## Qué quedó igual

<!-- COMPLETAR: dominio, reglas de negocio, sesión/CSRF, base de datos, E2E. -->

## Caché HTTP

<!-- COMPLETAR: cómo se cachea en REST, cómo cambia en GraphQL y qué decisión tomó el grupo. -->

| Aspecto | REST (TP4) | GraphQL |
|---|---|---|
| Unidad de caché | <!-- COMPLETAR --> | <!-- COMPLETAR --> |
| Catálogo | <!-- COMPLETAR --> | <!-- COMPLETAR --> |
| Invalidación | <!-- COMPLETAR --> | <!-- COMPLETAR --> |
| Decisión del grupo | <!-- COMPLETAR --> | <!-- COMPLETAR --> |

## Códigos de estado

<!-- COMPLETAR: completar la tabla con los códigos reales y la excepción de CSRF. -->

| Situación | REST (TP4) | GraphQL |
|---|---|---|
| Éxito | <!-- COMPLETAR --> | <!-- COMPLETAR --> |
| Entrada inválida | <!-- COMPLETAR --> | <!-- COMPLETAR --> |
| Sin sesión | <!-- COMPLETAR --> | <!-- COMPLETAR --> |
| Sin permiso | <!-- COMPLETAR --> | <!-- COMPLETAR --> |
| No encontrado | <!-- COMPLETAR --> | <!-- COMPLETAR --> |
| Demasiadas peticiones | <!-- COMPLETAR --> | <!-- COMPLETAR --> |
| Error inesperado | <!-- COMPLETAR --> | <!-- COMPLETAR --> |
| CSRF | <!-- COMPLETAR --> | <!-- COMPLETAR --> |
| Body demasiado grande | <!-- COMPLETAR --> | <!-- COMPLETAR --> |

## Subida de archivos

<!-- COMPLETAR: por qué GraphQL no reemplaza multipart, qué ruta REST queda y qué validaciones se
conservan. -->

## Cantidad de peticiones de la pantalla de pedidos

Fecha de la medición: <!-- COMPLETAR -->
Navegador y versión: <!-- COMPLETAR -->
Procedimiento: <!-- COMPLETAR o enlazar el screenshot -->

| Acción | REST (TP4) — peticiones | GraphQL — peticiones |
|---|---|---|
| Abrir el menú | <!-- COMPLETAR --> | <!-- COMPLETAR --> |
| Filtrar por origen | <!-- COMPLETAR --> | <!-- COMPLETAR --> |
| Cargar reseñas | <!-- COMPLETAR --> | <!-- COMPLETAR --> |
| Enviar el pedido | <!-- COMPLETAR --> | <!-- COMPLETAR --> |
| Ver la confirmación | <!-- COMPLETAR --> | <!-- COMPLETAR --> |
| **Total del recorrido** | <!-- COMPLETAR --> | <!-- COMPLETAR --> |

Peso transferido: REST <!-- COMPLETAR --> · GraphQL <!-- COMPLETAR -->.

## Conclusión

<!-- COMPLETAR: balance final, qué se gana y qué se pierde en este TP, y por qué la decisión es
razonable. -->
