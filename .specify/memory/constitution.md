# Cafetería Origen — Constitución del TP final

## Core Principles

### I. La especificación manda (SDD)

Ninguna funcionalidad de GraphQL se implementa sin una spec aprobada en `specs/NNN-nombre/spec.md`.
La spec define criterios de aceptación verificables (`CA-n`), el fragmento de SDL, los errores con
`extensions.code`, el diseño de resolvers/servicios/loaders y los riesgos de seguridad. Si un test
está mal, primero se corrige la spec en un commit propio; nunca se cambia un test para que pase.

### II. TDD visible y trazable

Cada criterio de aceptación se convierte en al menos un test cuyo nombre referencia el `CA-n`.
El orden de commits es obligatorio: `spec:` → `test:` (rojo) → `feat:` (verde) → `refactor:`.
`npm test` debe poder correr sin Docker (PGlite). La pirámide se respeta: muchos unitarios, menos
de integración y pocos E2E.

### III. Seguridad por diseño

Las 24 correcciones del TP4 se conservan y las fallas 25–32 se previenen desde el primer commit:
consultas parametrizadas, autorización por campo en el resolver, errores sin stack ni SQL, límites de
profundidad/costo/alias/batching/tamaño, introspección y sugerencias desactivadas en producción.
Ningún resolver confía en la entrada: se valida con Zod y se vuelve a validar en el servicio.

### IV. Contrato tipado de punta a punta

El SDL es la única fuente de verdad. Los tipos se generan con GraphQL Code Generator y el proyecto
compila con `strict: true` y sin `any`, incluidos resolvers y contexto. Los resolvers son delgados:
validan, controlan el rol y delegan en `src/services/`.

### V. Dominio intacto

GraphQL es otra puerta al mismo dominio. Los precios salen de `calcularPrecio()` y las reglas de
negocio viven en `services/`. No se duplica lógica ni se recalculan precios en la API o el front.

## Restricciones adicionales

- Stack: Apollo Server 4, `graphql` 16, Express 4, TypeScript, Vitest, Playwright, PGlite para tests.
- La única ruta REST que se conserva es la subida de imágenes del panel.
- `GET /api/salud` se conserva para el healthcheck de Docker.
- Las mutaciones solo se aceptan por `POST /graphql`.
- El body de GraphQL tiene un límite de 100 KB.
- Los tests funcionales del TP4 se migran; no se borran sin justificación en el PR.

## Flujo de trabajo

1. Crear la spec y el plan en `specs/NNN-nombre/`.
2. Escribir los tests de los criterios y verlos fallar.
3. Implementar hasta ponerlos en verde.
4. Refactorizar sin cambiar comportamiento.
5. PR revisado por otro integrante; commits con `Co-Authored-By` del agente.

## Governance

Esta constitución prevalece sobre cualquier práctica anterior. Un cambio de alcance se documenta en
la spec y se aprueba en el PR antes de tocar código. `npm test`, `npm run test:seguridad` y
`npm run check:security` deben quedar en verde en cada integración.

**Version**: 1.0.0 | **Ratified**: 2026-12-04 | **Last Amended**: 2026-12-04
