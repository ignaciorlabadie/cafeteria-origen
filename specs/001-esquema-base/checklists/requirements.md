# Checklist de calidad de la especificación: 001 · Esquema base de la API GraphQL

**Propósito**: validar que la spec esté completa antes de pasar a planificación
**Creada**: 2026-12-07
**Spec**: [spec.md](../spec.md)

## Calidad del contenido

- [x] Sin detalles de implementación (lenguajes, frameworks, APIs) — *excepción deliberada*: el
  enunciado del TP exige SDL, `extensions.code` y riesgos en la spec (constitución, principio I).
  El cómo (archivos, librerías, estructura) queda para `plan.md`.
- [x] Centrada en el valor para los usuarios y el negocio
- [x] Comprensible para quien no programa (historias y criterios en lenguaje llano)
- [x] Todas las secciones obligatorias completas

## Completitud de los requisitos

- [x] No quedan marcadores [NEEDS CLARIFICATION]
- [x] Los requisitos son verificables y no ambiguos
- [x] Los criterios de éxito son medibles
- [x] Los criterios de éxito no dependen de la tecnología
- [x] Todos los escenarios de aceptación están definidos (CA-1 a CA-24)
- [x] Se identificaron los casos borde
- [x] El alcance está acotado (sección *Supuestos*, fuera de alcance explícito)
- [x] Dependencias y supuestos identificados

## Preparación

- [x] Cada requisito funcional tiene criterios de aceptación claros
- [x] Las historias cubren los flujos principales
- [x] La funcionalidad cumple los resultados medibles de los criterios de éxito
- [x] No se filtran detalles de implementación más allá de los que exige el enunciado

## Notas

- Decisión a validar en la revisión del PR: el código transitorio `NOT_IMPLEMENTED` (CA-14, FR-010)
  para las operaciones aún sin spec. Alternativa descartada: dejar que fallen como
  `INTERNAL_SERVER_ERROR`, que confundiría errores reales con trabajo pendiente.
- Decisión a validar: `/graphql` sigue pasando por `verificarCsrf` del TP4 además de
  `csrfPrevention` (defensa en profundidad). El front tendrá que enviar `X-CSRF-Token` cuando hay
  sesión (spec 019).
