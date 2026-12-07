# Uso de IA — bitácora

Registro de lo que se le pidió al agente, qué devolvió, qué estaba mal o era inseguro, cómo se
detectó y cómo se corrigió. Se completa **durante** el TP, no al final. El enunciado pide al menos 5
entradas, y al menos 2 sobre las fallas 25 a 32.

> Las entradas 1 a 5 las redactó el agente (Claude Code) como borrador a partir de lo que pasó en
> las sesiones de la Fase 0 y la spec 001. **El grupo tiene que revisarlas, corregirlas y agregar su
> propia mirada crítica** antes de la entrega.

| # | Fecha | Integrante · agente | Spec / fase | Tema |
|---|---|---|---|---|
| 1 | 07/12 | Ignacio · Claude Code | Fase 0 | Dependencia de test dentro de `src/` (falso positivo de CMD-01) |
| 2 | 07/12 | Ignacio · Claude Code | Fase 0 | La base de test corría como superusuario (falla 24) |
| 3 | 07/12 | Ignacio · Claude Code | Fase 0 | Tests que no corrían dentro del contenedor |
| 4 | 07/12 | Ignacio · Claude Code | 001 | SDL vacío por finales de línea CRLF |
| 5 | 07/12 | Ignacio · Claude Code | 001 | Un test que agregaba un requisito que la spec no tenía |

---

## 1. Dependencia de test dentro de `src/`

- **Qué se pidió**: que `npm test` corra sin Docker con una base en memoria (PGlite).
- **Qué devolvió**: puso el driver de PGlite dentro de `src/db.ts`, elegido según `NODE_ENV=test`.
- **Qué estaba mal**: código de producción importando una `devDependency`, y el método `exec()` de
  PGlite hizo saltar el control **CMD-01** del checklist («no se ejecutan comandos con la entrada del
  usuario»), que busca `exec(` en `src/`.
- **Cómo se detectó**: `npm run check:security` pasó de 37/37 a 36/37.
- **Cómo se corrigió**: en lugar de cambiar la expresión del checklist para que pase (que habría sido
  debilitar un control de seguridad), se movió el driver a `tests/setup/pglite.ts` y `src/db.ts`
  expone `usarDriver()` para inyectarlo. Volvió a 37/37.
- **Aprendizaje**: cuando un control de seguridad falla, primero hay que preguntarse si el código está
  en el lugar correcto, no ajustar el control.

## 2. La base de test corría como superusuario (falla 24)

- **Qué se pidió**: la misma migración a PGlite.
- **Qué devolvió**: una base PGlite con el usuario por defecto, `postgres`.
- **Qué estaba mal**: `postgres` es superusuario; en Docker la app usa `origen_app` con permisos
  mínimos. Los tests dejaban de reflejar la corrección de la falla 24 del TP4.
- **Cómo se detectó**: el test de seguridad «la aplicación NO se conecta con un superusuario» quedó
  en rojo.
- **Cómo se corrigió**: sin tocar el test, la base de test crea el rol `origen_app` con los mismos
  permisos que `docker/initdb/02-usuario-aplicacion.sql` y opera con `SET ROLE origen_app`.

## 3. Tests que no corrían dentro del contenedor

- **Qué se pidió**: que la suite de Vitest también corra en Docker.
- **Qué devolvió**: la configuración de Vitest sin revisar el contenedor.
- **Qué estaba mal**: (a) el contenedor corre como `node` sin permiso de escritura en `/app` y Vite
  escribe un archivo temporal junto a la config; (b) faltaban el esquema SQL y, en la spec 001, la
  carpeta `specs/` que lee el test de CA-2.
- **Cómo se detectó**: corriendo `npm test` con `docker compose exec`: `EACCES` y `ENOENT`.
- **Cómo se corrigió**: `--configLoader runner`, `COPY docker/initdb` y montajes de solo lectura en
  `docker-compose.yml`.
- **Aprendizaje**: «en verde en mi máquina» no alcanza; hay que verificar en el mismo entorno en que
  corre la app.

## 4. SDL vacío por finales de línea CRLF

- **Qué se pidió**: copiar el SDL de `spec.md` a `src/graphql/schema.graphql` (T003).
- **Qué devolvió**: un script que extraía el bloque con una expresión regular que esperaba `\n`.
- **Qué estaba mal**: en Windows, Git convierte los archivos a CRLF al hacer checkout; la expresión no
  encontraba el bloque y escribió `undefined` en el esquema.
- **Cómo se detectó**: revisando el archivo generado antes de commitear.
- **Cómo se corrigió**: se normalizan los finales de línea antes de buscar, también en el test de
  CA-2, que lee el SDL desde la spec.

## 5. Un test que agregaba un requisito que la spec no tenía

- **Qué se pidió**: los tests de CA-11 a CA-13 (`formatError`).
- **Qué devolvió**: además de los tests pedidos, uno que verificaba que un error esperado **no** se
  registre en el log.
- **Qué estaba mal**: ese comportamiento no figura en ningún criterio de la spec. Un test sin criterio
  rompe la trazabilidad spec → test y mete un requisito por la puerta de atrás.
- **Cómo se detectó**: revisión de los tests contra la tabla de cobertura de `tasks.md` antes del
  commit en rojo.
- **Cómo se corrigió**: se quitó el test. Si el grupo quiere ese comportamiento, primero se agrega a
  la spec como criterio nuevo.

---

## Pendientes detectados (todavía sin entrada)

- **Mensajes que reflejan la entrada (fallas 5–7).** Los errores de coerción de variables de Apollo
  (`BAD_USER_INPUT`) incluyen el valor que mandó el usuario, en inglés. Verificado el 07/12 contra la
  app en Docker, mandando `{"u": {"x": "<img src=x onerror=alert(1)>"}}` a `login`:

  ```text
  Variable "$u" got invalid value { x: "<img src=x onerror=alert(1)>" }; String cannot represent ...
  ```

  `formatError` lo deja pasar porque `BAD_USER_INPUT` es un código esperado. El enunciado exige que
  `errors[].message` no refleje la entrada sin escapar. Hoy no es explotable (el front de la spec 019
  muestra los mensajes con `textContent`), pero viola la regla y el mensaje no está en castellano.
  Propuesta: agregarlo a la spec 017 (o a una enmienda de la 001) con un criterio que reemplace esos
  mensajes por uno fijo, por ejemplo «El valor de una variable no es válido.».
