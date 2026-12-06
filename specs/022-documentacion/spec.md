# Especificación: 022 — Documentación y cierre

**Rama**: `feature/022-documentacion`
**Creada**: 2026-12-05
**Estado**: Borrador para revisión
**Funcionalidad del PDF**: Entregables de cierre y rúbrica de agentes
**Depende de**: 001 a 021 (para completar resultados y mediciones reales)

## 1. Contexto

El PDF no solo pide código: exige evidencia de SDD, TDD, seguridad y uso crítico de agentes. Hoy
`ROADMAP.md` lista esos entregables en la Fase 5, pero no tienen criterios ni tareas. Esta spec los
convierte en trabajo verificable: `SEGURIDAD-GRAPHQL.md`, `REST-VS-GRAPHQL.md`, `USO-DE-IA.md`,
`docs/sesiones/`, el README final, el video y el E2E en CI.

La documentación no se inventa: cada reflexión, medición y bitácora se completa con evidencia real
de las specs 001–021 y de los commits del repositorio.

## 2. Criterios de aceptación

### CA-1 — Reflexiones de seguridad

- **Dado** `SEGURIDAD-GRAPHQL.md` en la raíz.
- **Cuando** se revisa.
- **Entonces** contiene **una reflexión por cada falla 25 a 32** (8 en total).
- **Y** cada reflexión sigue el formato: qué es, cómo se observó, cómo se corrigió y qué test la
  cubre, con el nombre del test que empieza con `CA-n:`.
- **Y** las afirmaciones coinciden con el código y las specs; no hay fallas inventadas ni
  corregidas solo en el documento.

### CA-2 — Comparativa REST vs GraphQL

- **Dado** `REST-VS-GRAPHQL.md` en la raíz.
- **Cuando** se revisa.
- **Entonces** incluye como mínimo: caché HTTP, códigos de estado, subida de archivos y cantidad de
  peticiones de la pantalla de pedidos **antes y después** de la migración.
- **Y** las cantidades se midieron con las DevTools del navegador y se indica el procedimiento y la
  fecha de la medición.
- **Y** la medición "antes" (REST) se tomó **antes de que 019 retire las rutas REST**, sobre el
  commit indicado en el documento. Si se toma después, se hace sobre un checkout de ese commit, no
  se reconstruye de memoria.
- **Y** el documento distingue lo que se ganó, lo que se perdió y lo que quedó igual.

### CA-3 — Bitácora de uso de IA

- **Dado** `USO-DE-IA.md` en la raíz.
- **Cuando** se revisa.
- **Entonces** contiene **al menos 5 entradas** con: qué se le pidió al agente, qué devolvió, qué
  estaba mal o era inseguro, cómo se detectó (test o revisión) y cómo se corrigió.
- **Y** **al menos 2 entradas** tratan fallas de la 25 a la 32.
- **Y** cada entrada referencia el archivo, commit o test concreto donde se ve la corrección.
- **Y** no se presenta como propio nada que haya generado el agente sin revisión.

### CA-4 — Sesiones exportadas

- **Dado** `docs/sesiones/`.
- **Cuando** se revisa.
- **Entonces** contiene al menos **3 sesiones exportadas** o enlazadas: una de especificación, una
  de implementación con TDD y una de seguridad.
- **Y** `docs/sesiones/README.md` explica cómo se exportó cada una y qué se decidió en ella.
- **Y** no se incluyen tokens, cookies, contraseñas ni datos personales en los logs.

### CA-5 — README final

- **Dado** `README.md`.
- **Cuando** un integrante nuevo sigue las instrucciones.
- **Entonces** puede levantar el proyecto, correr cada nivel de tests y encontrar el esquema final y
  **un ejemplo de cada operación** (query y mutación).
- **Y** el README indica la herramienta de agente elegida, el link al video y el estado de los
  entregables.
- **Y** los comandos y rutas documentados existen en `package.json` y en el código.

### CA-6 — Video de 3 a 5 minutos

- **Dado** el video del grupo.
- **Cuando** se mira.
- **Entonces** muestra el recorrido de una funcionalidad: spec, test en rojo, código que lo pone en
  verde y un error del agente detectado y corregido.
- **Y** dura entre 3 y 5 minutos.
- **Y** el enlace está en el README y es accesible para el corrector.

### CA-7 — E2E en CI

- **Dado** `.github/workflows/ci.yml`.
- **Cuando** corre en un pull request.
- **Entonces** ejecuta `npm test`, `npm run test:seguridad`, `npm run check:security`,
  `npm run typecheck` y `npm run test:e2e`.
- **Y** el job de E2E levanta la app con `NODE_ENV=test` y `DB_DRIVER=pglite`, sin depender de
  Docker.
- **Y** un fallo de E2E bloquea el merge.

### CA-8 — Coherencia documental

- **Dado** un cambio de contrato, comando o límite en el código.
- **Cuando** se actualiza una spec o un documento.
- **Entonces** `specs/README.md`, `ROADMAP.md`, el README y los documentos de cierre quedan
  alineados.
- **Y** un test de documentación verifica que los archivos existen, que las secciones obligatorias
  están y que los enlaces internos resuelven.

## 3. Contrato SDL

No cambia. Esta spec no agrega tipos ni campos.

## 4. Errores

No aplica: no hay operaciones nuevas. Los documentos no deben reproducir mensajes internos, SQL,
stack traces, tokens ni datos de sesión (CA-1, CA-4 y CA-8).

## 5. Diseño

### Archivos

| Archivo | Contenido |
|---|---|
| `SEGURIDAD-GRAPHQL.md` | Ocho reflexiones, una por falla 25–32 |
| `REST-VS-GRAPHQL.md` | Comparativa con medición de DevTools antes/después |
| `USO-DE-IA.md` | Bitácora crítica de al menos 5 entradas |
| `docs/sesiones/README.md` | Índice y método de exportación |
| `docs/sesiones/*.md` | Al menos 3 sesiones: spec, TDD y seguridad |
| `README.md` | Levantamiento, tests, esquema final, ejemplos y video |
| `.github/workflows/ci.yml` | E2E en CI con PGlite |
| `tests/docs.test.ts` | Verificación de archivos, secciones y enlaces |

### Recolección de evidencia

- Los documentos arrancan como **plantillas** con la estructura, los placeholders y los datos fijos
  (falla, spec y control); se completan a medida que cada spec pasa a verde.
- Cada falla 25–32 se toma de su spec (011 a 018) y de su test con nombre `CA-n:`.
- Las mediciones de DevTools se hacen sobre la pantalla de pedidos del cliente: una medición con el
  REST del TP4 y otra con GraphQL, en la misma máquina y con caché vacía.
- **La medición REST se hace ahora, antes de empezar 019**, porque 019 retira las rutas REST y
  migra el front. Se registran en `REST-VS-GRAPHQL.md` la cantidad de peticiones, los bytes
  transferidos, el commit medido y una captura de la pestaña Network. Esta tarea no depende de
  001–021 y es la única de 022 que se adelanta.
- Las sesiones se exportan desde la herramienta elegida por el grupo; si el log es muy largo, se
  enlaza el share y se resume la decisión.
- La bitácora de IA se completa durante el trabajo, no al final: cada error del agente se anota
  cuando se detecta.

### Riesgos

- Escribir la documentación antes del código produce resultados inventados; por eso depende de
  001–021. La excepción es la medición REST, que tiene que hacerse antes de 019 o se pierde.
- Un documento puede filtrar tokens o datos de sesión si se copia un log sin revisar.
- Las mediciones de DevTools sin procedimiento no son reproducibles.
- El README puede quedar desactualizado si el esquema cambia en 009, 014 o 019.
- El video puede exceder la duración o no mostrar el test en rojo.

## 6. Autorización

No cambia. Los documentos públicos no incluyen credenciales ni sesiones reales.

## 7. Tareas

Ver [`tasks.md`](./tasks.md). Resumen:

1. Verificar que existen los documentos y sus secciones.
2. Completar las ocho reflexiones de seguridad.
3. Medir REST vs GraphQL con DevTools y escribir la comparativa.
4. Completar la bitácora de IA y exportar las tres sesiones.
5. Actualizar el README con esquema final y ejemplos.
6. Grabar el video y enlazarlo.
7. Agregar E2E al CI y el test de documentación.

## 8. Fuera de alcance

- Documentación de una API pública externa.
- Traducción a otro idioma.
- Sitio de documentación generado.
- Métricas de rendimiento más allá de la comparación pedida.

## 9. Decisiones y preguntas resueltas

- Los entregables se gobiernan con esta spec para que no queden sin criterio ni dueño.
- La documentación se completa con evidencia real; no se aceptan resultados inventados.
- El test de documentación es liviano: existencia, secciones y enlaces, no prosa.
