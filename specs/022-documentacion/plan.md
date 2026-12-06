# Plan técnico: 022 — Documentación y cierre

## Enfoque

Convertir los entregables de la Fase 5 en documentos verificables, completados con la evidencia real
de 001–021. Un test liviano de documentación comprueba archivos, secciones obligatorias y enlaces
internos, para que el cierre no dependa de la memoria del grupo.

## Archivos

| Archivo | Cambio |
|---|---|
| `SEGURIDAD-GRAPHQL.md` | Ocho reflexiones, una por falla 25–32 |
| `REST-VS-GRAPHQL.md` | Comparativa con caché, códigos, subida y conteo de peticiones |
| `USO-DE-IA.md` | Bitácora de al menos 5 entradas, 2 de las fallas 25–32 |
| `docs/sesiones/README.md` | Índice, método de exportación y advertencia de datos sensibles |
| `docs/sesiones/sesion-01-especificacion.md` | Sesión de especificación |
| `docs/sesiones/sesion-02-tdd.md` | Sesión de implementación con TDD |
| `docs/sesiones/sesion-03-seguridad.md` | Sesión de seguridad |
| `README.md` | Levantamiento, tests, esquema final, ejemplos y video |
| `.github/workflows/ci.yml` | E2E en CI con PGlite |
| `tests/docs.test.ts` | CA-1 a CA-8: archivos, secciones y enlaces |

## Cambios de esquema o datos

Ninguno.

## Estrategia de tests

| Nivel | Archivo | Qué cubre |
|---|---|---|
| Unitario | `tests/docs.test.ts` | CA-1, CA-2, CA-3, CA-4, CA-5, CA-7, CA-8 |
| Manual | Revisión del video | CA-6 |

El test de documentación:

1. verifica que cada archivo obligatorio exista;
2. busca las secciones mínimas (`Qué es`, `Cómo se observó`, `Cómo se corrigió`, `Test que la cubre`
   para seguridad; `Antes`, `Después`, `Medición` para la comparativa);
3. cuenta las entradas de `USO-DE-IA.md` y las reflexiones de seguridad;
4. resuelve los enlaces relativos del README y de `docs/sesiones/README.md`;
5. verifica que `ci.yml` nombre `npm run test:e2e`.

No valida la prosa ni la calidad de las mediciones: eso lo revisa el grupo en el PR.

## Riesgos

- Documentar antes de terminar el código produce números y tests inventados.
- Copiar logs sin depurar puede filtrar cookies, tokens o contraseñas.
- Las mediciones sin fecha, navegador y procedimiento no son reproducibles.
- El esquema final cambia en 009, 014 y 019; el README debe regenerarse al final.
- El video supera los 5 minutos o no muestra el rojo; conviene guionizarlo.

## Orden de commits

1. `spec: 022 documentacion`
2. `test: 022 documentacion (rojo)`
3. `feat: 022 documentacion (verde)`
4. `refactor: 022 documentacion` (solo si hace falta)

## Dependencias

Esta spec se puede escribir ahora, pero su versión final se completa después de 021. El E2E en CI
depende de `playwright.config.ts` (019) y del seed de `sembrar` (004).
