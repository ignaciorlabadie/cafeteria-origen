# Sesión 02 · Fase 3: TDD y seguridad (specs 011, 013 y 015)

> **Extracto.** Sesión de Claude Code (Opus 5.5) del 07/12/2026, exportada con `/export` y
> **recortada**: se conserva sin cambios el tramo continuo desde «ya estan los pr en dev, asi se se
> puede comenzar» hasta el cierre de la spec 015. Se omitió lo anterior (análisis del enunciado,
> Fase 0, spec 001, redacción de las specs 002–010 y 011–018, ya respaldado por
> `01-fase0-spec-infra.md` y los PR #18 a #21) y lo posterior (la elección de estas sesiones).
> Las salidas de los comandos aparecen colapsadas, como las deja `/export`.
>
> **Qué muestra**:
>
> - **TDD**: las specs 011 (falla 25), 013 (falla 27) y 015 (falla 29), cada una con su test en rojo
>   (y qué fallaba), su commit verde, la verificación en Docker y la documentación en
>   `SEGURIDAD-GRAPHQL.md`.
> - **Seguridad**: introspección y landing page cerradas en producción, profundidad máxima 6 y
>   batching deshabilitado, medidos antes y después con `curl`.
> - **Errores del agente** (entradas 6 y 7 de `USO-DE-IA.md`): la expresión regular rota de la 013,
>   detectada por el test CA-1, y la lista blanca de `formatError` sin `OPERATION_RESOLUTION_FAILURE`.

---

❯ ya estan los pr en dev, asi se se puede comenzar                              

  Ran 2 shell commands (ctrl+o to expand)

● Arranco con la 011. Escribo los tests en rojo (T001–T005):

● Write(tests\graphql\seguridad-introspeccion.test.ts)
  ⎿  Wrote 65 lines to tests\graphql\seguridad-introspeccion.test.ts
       1 import express from 'express';
       2 import request from 'supertest';
       3 import { beforeAll, describe, expect, test } from 'vitest';
       4 import { getIntrospectionQuery } from 'graphql';
       5 
       6 import { crearMiddlewareGraphQL } from '../../src/graphql/servid
         or';
       7 import { codigoDeError, crearEjecutor } from './arnes';
       8 
       9 /**
     … +56 lines (ctrl+o to expand)

● Update(scripts\check-security.ts)
  ⎿  Added 22 lines
      583      patron: /^\s*USER\s+\w+/m,
      584      critico: false,
      585    },
      586 +                                                              
      587 +  /* ------------------------------ GraphQL ------------------
          +------------- */                                              
      588 +  {                                                           
      589 +    id: 'GQL-01',                                             
      590 +    categoria: 'GraphQL',                                     
      591 +    titulo: 'Introspección cerrada en producción (falla 25)', 
      592 +    detalle: 'Configurar introspection según el entorno: false
          + con NODE_ENV=production.',                                   
      593 +    tipo: 'presente',                                         
      594 +    archivos: ['src/graphql/servidor.ts'],                    
      595 +    patron: /introspection:\s*!esProduccion/,                 
      596 +    critico: true,                                            
      597 +  },                                                          
      598 +  {                                                           
      599 +    id: 'GQL-02',                                             
      600 +    categoria: 'GraphQL',                                     
      601 +    titulo: 'Sin Sandbox ni landing page en producción (falla 
          +25)',                                                         
      602 +    detalle: 'Usar ApolloServerPluginLandingPageDisabled() con
          + NODE_ENV=production.',                                       
      603 +    tipo: 'presente',                                         
      604 +    archivos: ['src/graphql/servidor.ts'],                    
      605 +    patron: /ApolloServerPluginLandingPageDisabled\(\)/,      
      606 +    critico: true,                                            
      607 +  },                                                          
      608  ];
      609 
      610  /* ============================== evaluación =================
           ============= */

● Bash(cd "C:/Users/nacho/Desktop/Practicos Programacion
      4/TP_Final/cafeteria-origen" && sed -i 's#"test:seguridad": "vitest run
      --configLoader runner tests/seguridad.…)
  ⎿  12:    "test:seguridad": "vitest run --configLoader runner tests/segur
     idad.test.ts tests/seguridad-login.test.ts tests/seguridad-fuerza-brut
     a.test.ts tests/graphql/seguridad-introspeccion.test.ts",
     … +18 lines (ctrl+o to expand)
  ⎿  Updated package.json +49 -49
       1 -{                                                              
       2 -  "name": "cafeteria-origen",                                  
       3 -  "version": "1.0.0",                                          
       4 -  "private": true,                                             
       5 -  "description": "Cafetería Origen — sitio web + API para el pr
         -áctico de Ciberseguridad (OWASP Top 10) - Programación IV",    
       6 -  "main": "src/server.ts",                                     
       7 -  "scripts": {                                                 
       8 -    "start": "node --import tsx src/server.ts",                
       9 -    "dev": "node --import tsx --watch src/server.ts",          
      10 -    "typecheck": "tsc --noEmit",                               
      11 -    "test": "vitest run --configLoader runner tests/productos.t
         -est.ts tests/pedidos.test.ts tests/auth.test.ts tests/reportes.
         -test.ts tests/graphql/errores.test.ts tests/graphql/seguridad.t
         -est.ts tests/graphql/esquema.test.ts tests/graphql/http.test.ts
         -",                                                             
      12 -    "test:seguridad": "vitest run --configLoader runner tests/s
         -eguridad.test.ts tests/seguridad-login.test.ts tests/seguridad-
         -fuerza-bruta.test.ts",                                         
      13 -    "test:todo": "vitest run --configLoader runner",           
      14 -    "check:security": "node --import tsx scripts/check-security
         -.ts",                                                          
      15 -    "codegen": "graphql-codegen --config codegen.ts"           
      16 -  },                                                           
      17 -  "engines": {                                                 
      18 -    "node": ">=22.12"                                          
      19 -  },                                                           
      20 -  "dependencies": {                                            
      21 -    "@apollo/server": "4.13.0",                                
      22 -    "bcryptjs": "^2.4.3",                                      
      23 -    "dataloader": "2.2.3",                                     
      24 -    "express": "^4.19.2",                                      
      25 -    "express-rate-limit": "^7.4.0",                            
      26 -    "graphql": "16.15.0",                                      
      27 -    "graphql-depth-limit": "1.1.0",                            
      28 -    "helmet": "^7.1.0",                                        
      29 -    "pg": "^8.12.0",                                           
      30 -    "tsx": "^4.19.2",                                          
      31 -    "zod": "4.6.7"                                             
      32 -  },                                                           
      33 -  "devDependencies": {                                         
      34 -    "@electric-sql/pglite": "0.6.2",                           
      35 -    "@graphql-codegen/cli": "8.0.0",                           
      36 -    "@graphql-codegen/typescript": "7.0.1",                    
      37 -    "@graphql-codegen/typescript-resolvers": "7.0.1",          
      38 -    "@playwright/test": "1.65.2",                              
      39 -    "@types/bcryptjs": "^2.4.6",                               
      40 -    "@types/express": "^4.17.21",                              
     … +58 lines (ctrl+o to expand)
  ⎿  (timeout 5m)
● El rojo está confirmado: CA-1, CA-2, CA-4, GQL-01 y GQL-02 fallan, porque
  Apollo decide la introspección por NODE_ENV del proceso y falta
  crearMiddlewareGraphQL. Ahora commiteo el test en rojo. · summary

  Ran 1 shell command (ctrl+o to expand)

● Ahora la implementación (T007–T008):

● Update(src\graphql\servidor.ts)
  ⎿  Added 1 line
      2  import path from 'path';
      3  import { ApolloServer } from '@apollo/server';
      4  import { expressMiddleware } from '@apollo/server/express4';
      5 +import { ApolloServerPluginLandingPageDisabled } from '@apollo/s
        +erver/plugin/disabled';                                         
      6  import type { RequestHandler } from 'express';
      7 
      8  import { crearContexto, type Contexto } from './contexto';

● Update(src\graphql\servidor.ts)
  ⎿  Added 1 line
      29  export function crearServidorGraphQL(opciones: OpcionesServidor
           = {}): ApolloServer<Contexto> {
      30    const entorno = opciones.entorno ?? process.env.NODE_ENV ?? '
          development';
      31    const esTest = entorno === 'test';
      32 +  const esProduccion = entorno === 'production';               
      33 
      34    const typeDefs = [leerSdl('schema.graphql')];
      35    // resetear y sembrar existen SOLO en test: fuera de test ni 
          siquiera validan (CA-21).

● Update(src\graphql\servidor.ts)
  ⎿  Added 19 lines, removed 9 lines
      44      // Fallas 21–22: nunca enviar el stack, tampoco en desarrol
          lo (D4).
      45      includeStacktraceInErrorResponses: false,
      46      formatError,
      47 +    // Falla 25 (spec 011): en producción nadie descarga el esq
         +uema ni abre el                                                
      48 +    // Sandbox. Se decide acá, explícitamente, y no por el valo
         +r por defecto de                                               
      49 +    // Apollo (que mira el NODE_ENV del proceso).              
      50 +    introspection: !esProduccion,                              
      51 +    plugins: esProduccion ? [ApolloServerPluginLandingPageDisab
         +led()] : [],                                                   
      52    });
      53  }
      54 
      55 +/**                                                            
      56 + * Arranca un servidor para el entorno indicado y devuelve su m
         +iddleware de                                                   
      57 + * Express. Lo usa la app y, en los tests, una app mínima con e
         +ntorno de                                                      
      58 + * producción (spec 011, D2).                                  
      59 + */                                                            
      60 +export async function crearMiddlewareGraphQL(opciones: Opciones
         +Servidor = {}): Promise<RequestHandler> {                      
      61 +  const servidor = crearServidorGraphQL(opciones);             
      62 +  await servidor.start();                                      
      63 +  return expressMiddleware(servidor, {                         
      64 +    context: async ({ req }) => crearContexto(req),            
      65 +  });                                                          
      66 +}                                                              
      67 +                                                               
      68  let arranque: Promise<RequestHandler> | null = null;
      69 
      70  /**
     ...
      72   * Las peticiones que lleguen mientras arranca esperan la misma
           promesa (D1).
      73   */
      74  export function iniciarGraphQL(): Promise<RequestHandler> {
      57 -  if (!arranque) {                                             
      58 -    arranque = (async () => {                                  
      59 -      const servidor = crearServidorGraphQL();                 
      60 -      await servidor.start();                                  
      61 -      return expressMiddleware(servidor, {                     
      62 -        context: async ({ req }) => crearContexto(req),        
      63 -      });                                                      
      64 -    })();                                                      
      65 -  }                                                            
      75 +  if (!arranque) arranque = crearMiddlewareGraphQL();          
      76    return arranque;
      77  }

● Bash(cd "C:/Users/nacho/Desktop/Practicos Programacion
      4/TP_Final/cafeteria-origen" && npm run typecheck 2>&1 | tail -3 && npm
      run test:seguridad 2>&1 | grep -E "×|F…)
  ⎿  > cafeteria-origen@1.0.0 typecheck
     > tsc --noEmit
     … +6 lines (ctrl+o to expand)
  ⎿  1 file changed (binary, mode only, too large, or hidden by a Read 
     rule)
     src\graphql\generated\tipos.ts
  ⎿  (timeout 10m)

● Todo en verde (seguridad 35/35, npm test 59/59, checklist 39/39). Pero npm run
  codegen modificó tipos.ts, así que reviso qué cambió:

  Ran 1 shell command (ctrl+o to expand)

● Es solo una diferencia de finales de línea: en Windows Git hace checkout con
  CRLF y codegen escribe LF. El contenido es idéntico y en CI (Linux) no pasa.
  Restauro el archivo y commiteo el verde:

● Bash(cd "C:/Users/nacho/Desktop/Practicos Programacion
      4/TP_Final/cafeteria-origen" && git checkout --
      src/graphql/generated/tipos.ts && git add src/graphql/servidor…)
  ⎿  f974fa4 feat: 011 introspeccion (verde)
     d8ccfc9 test: 011 introspeccion (rojo)
  ⎿  1 file changed (binary, mode only, too large, or hidden by a Read 
     rule)
     src\graphql\generated\tipos.ts
  ⎿  (a git step in this command can move the working tree, so these may be
     its changes, not edits) (ctrl+o to expand)

● Pruebo a mano en Docker con NODE_ENV=production, levantando un segundo
  contenedor en el puerto 8081:

  Ran 1 shell command (ctrl+o to expand)

● El contenedor de producción no respondió. Reviso por qué:

  Ran 1 shell command (ctrl+o to expand)

● Lo que corta el arranque es una protección del TP4: en producción la app exige
  SESSION_SECRET. Le paso un secreto aleatorio, solo para esta prueba:

  Ran 1 shell command (ctrl+o to expand)

● En producción __schema ya está rechazado, sin landing page, y __typename sigue
  funcionando; el mensaje aún menciona a Apollo, cosa que corrige la 017. Ahora
  documento la falla en SEGURIDAD-GRAPHQL.md como último paso de la 011. 
  · summary

  Ran 1 shell command · 1 failed (ctrl+o to expand)

● Write(SEGURIDAD-GRAPHQL.md)
  ⎿  Wrote 67 lines to SEGURIDAD-GRAPHQL.md
       1 # Seguridad GraphQL — fallas 25 a 32
       2 
       3 Para cada falla nueva: qué es, cómo se observó en la app, cómo s
         e corrigió, qué test la cubre y qué
       4 cambiaría en un proyecto real. Las 24 fallas del TP4 siguen docu
         mentadas en `VULNERABILIDADES.md` y
       5 cubiertas por `npm run test:seguridad`.
       6 
       7 | Falla | Spec | Estado |
       8 |---|---|---|
     … +59 lines (ctrl+o to expand)

● Bash(cd "C:/Users/nacho/Desktop/Practicos Programacion
      4/TP_Final/cafeteria-origen" && sed -i -E 's/^(\| 011-introspeccion
      \|.*)\| 📝 Spec en revisión \| Ignacio \|/…)
  ⎿  80:| 011-introspeccion | 25 | `introspection: false` y sin landing pag
     e en producción | 📝 Spec en revisión | Ignacio |
     warning: in the working copy of 'ROADMAP.md', LF will be replaced by C
     … +6 lines (ctrl+o to expand)
  ⎿  Updated ROADMAP.md +121 -121
        1 -# Roadmap — TP Final: Cafetería Origen de REST a GraphQL      
        2 -                                                              
        3 -> Único lugar para saber en qué fase está el trabajo y qué sig
          -ue.                                                           
        4 -> Si una tarea no está en `specs/NNN-nombre/spec.md`, no se im
          -plementa.                                                     
        5 ->                                                             
        6 -> Entrega: **21/12/2026** · Herramienta SDD: **Spec-Kit** · Úl
          -tima actualización: 07/12/2026                                
        7 -                                                              
        8 -## Cómo trabaja el equipo                                     
        9 -                                                              
       10 -1. Buscar en este roadmap la primera spec `🚧` o `📝 Spec en r
          -evisión` asignada.                                            
       11 -2. Crear la rama `feature/NNN-nombre` desde `dev`.            
       12 -3. Seguir el ciclo, sin excepciones y en commits separados:   
       13 -   ```text                                                    
       14 -   spec: NNN nombre              (spec.md, plan.md, tasks.md —
          - se aprueba en PR antes de implementar)                       
       15 -   test: NNN nombre (rojo)       (tests que nombran sus criter
          -ios: "CA-3: rechaza cantidad 0 con BAD_USER_INPUT")           
       16 -   feat: NNN nombre (verde)                                   
       17 -   refactor: NNN nombre          (solo si hace falta)         
       18 -   ```                                                        
       19 -4. Antes de abrir el PR:                                      
       20 -   ```bash                                                    
       21 -   npm run typecheck && npm test && npm run test:seguridad && 
          -npm run check:security                                        
       22 -   ```                                                        
       23 -5. PR a `dev`, revisado por **otro integrante**. Los commits d
          -el agente llevan `Co-Authored-By`.                            
       24 -6. El agente **no modifica un test para que pase**: si un test
          - está mal, primero se corrige la spec en un commit propio.    
       25 -                                                              
       26 -Reglas completas: `AGENTS.md`.                                
       27 -                                                              
       28 -## Estado de fases                                            
       29 -                                                              
       30 -| Fase | Fechas | Alcance | Estado |                          
       31 -|---|---|---|---|                                             
       32 -| 0 · Infraestructura | 07–09/12 | Spec-Kit, AGENTS.md, deps, 
          -Vitest + PGlite, contador de queries, CI sin Docker | ✅ Merge
          -ada (PR #17) |                                                
       33 -| 1 · Esquema base | 09–10/12 | SDL, codegen, contexto, errore
          -s, `formatError`, `/graphql` montado | ✅ Mergeada (#18 spec, 
          -#19 implementación) |                                         
       34 -| 2 · Funcionalidades | 10–15/12 | Specs 002–010 | 📝 Specs es
          -critas, en revisión (rama `spec/fase-2`) |                    
       35 -| 3 · Seguridad GraphQL | 14–17/12 | Fallas 25–32 (specs 011–0
          -18) + batería TP4 migrada | 📝 Spec en revisión |             
       36 -| 4 · Front | 15–18/12 | `graphql.js`, `barra.html`, admin, E2
          -E Playwright | 📝 Spec en revisión |                          
       37 -| 5 · Cierre | 18–21/12 | Documentación, bitácora, sesiones, v
          -ideo, `dev` → `main` | 📝 Spec en revisión |                  
       38 -                                                              
       39 -## Fase 0 — Infraestructura                                   
       40 -                                                              
     … +202 lines (ctrl+o to expand)

  Read 1 file (ctrl+o to expand)

● Update(ROADMAP.md)
  ⎿  Added 1 line, removed 1 line
      77 
      78  | Spec | Falla | Corrección | Estado | Dueño |
      79  |---|---|---|---|---|
      80 -| 011-introspeccion | 25 | `introspection: false` y sin landing
         - page en producción | 📝 Spec en revisión | Ignacio |          
      80 +| 011-introspeccion | 25 | `introspection: false` y sin landing
         + page en producción | 🚧 Implementada, PR en revisión | Ignacio
         + |                                                             
      81  | 012-alias-rate | 26 | Límite de alias + rate limit por intent
          o de login | ⬜ Después de la 008 | — |
      82  | 013-profundidad | 27 | Profundidad máxima 6 | 📝 Spec en revi
          sión | Ignacio |
      83  | 014-costo | 28 | Límite de costo + `limit` máximo | ⬜ Despué
          s de la 002 y la 006 | — |

  Ran 1 shell command (ctrl+o to expand)

● La spec 011 (falla 25) está implementada en feature/011-introspeccion-impl.
  Falta abrir el PR (no hice push).

  d8ccfc9 test: 011 introspeccion (rojo)
  f974fa4 feat: 011 introspeccion (verde)
  ebecf82 docs: 011 falla 25 en SEGURIDAD-GRAPHQL.md y roadmap

  - Tests: test:seguridad da 35/35, npm test 59/59 y check:security 39/39 (se
    sumaron GQL-01 y GQL-02). typecheck sale limpio.
  - Rojo: en el commit de tests fallaban CA-1, CA-2 y CA-4, y los dos controles
    nuevos.
  - Por qué fallaba: Apollo decidía la introspección por el NODE_ENV del
    proceso, no por el entorno que se le pedía al crear el servidor. Por eso el
    comportamiento de producción no se podía probar.
  - Prueba en Docker: levanté un contenedor con NODE_ENV=production.
    - __schema se rechaza con GRAPHQL_VALIDATION_FAILED.
    - GET /graphql responde 400, sin la página de Apollo.
    - __typename sigue funcionando.
  - SEGURIDAD-GRAPHQL.md: lo creé con la tabla de las fallas 25–32 y la falla 25
    completa (cómo se observó, corrección, verificación, tests y reflexión).

  Dos cosas que conviene saber:

  1. En producción la app exige SESSION_SECRET. El contenedor de producción no
     arrancaba sin esa variable; es una protección del TP4. Para la demo o el
     video con NODE_ENV=production hay que pasársela.
  2. En Windows, npm run codegen marca tipos.ts como modificado aunque el 
     contenido es igual. Es solo por los finales de línea (CRLF al hacer
     checkout, LF al generar), y en CI no pasa. Si a tus compañeros les molesta,
     se arregla con una línea en .gitattributes (src/graphql/generated/** text 
     eol=lf). No lo agregué porque ninguna spec lo pide.

  Título del PR:

  feat: 011 introspección cerrada en producción (falla 25)

  Descripción:

  ## Qué hace

  Implementa la spec [`011-introspeccion`](specs/011-introspeccion/spec.md)
  (falla 25).

  - `crearServidorGraphQL()` decide según el entorno pedido, no según el
  `NODE_ENV` del proceso: `introspection: !esProduccion` y
  `ApolloServerPluginLandingPageDisabled()` en producción.
  - `crearMiddlewareGraphQL(opciones)` arranca un servidor y devuelve su
  middleware; `iniciarGraphQL()` la reutiliza. Permite probar producción por
  HTTP en los tests.
  - Controles `GQL-01` y `GQL-02` en `check:security`.
  - `SEGURIDAD-GRAPHQL.md` con la falla 25 documentada.

  ## TDD

  | Commit | Estado |
  |---|---|
  | `test: 011 introspeccion (rojo)` | Fallan CA-1, CA-2, CA-4, GQL-01 y GQL-02
  |
  | `feat: 011 introspeccion (verde)` | `test:seguridad` 35/35, `npm test`
  59/59, `check:security` 39/39 |

  ## Verificación manual (Docker, `NODE_ENV=production`)

  - `__schema` → `GRAPHQL_VALIDATION_FAILED`, sin datos
  - `GET /graphql` con `Accept: text/html` → 400, sin la página de Apollo
  - `__typename` → `{"data":{"__typename":"Query"}}`

  Nota: en producción la app exige `SESSION_SECRET` (protección del TP4).

  🤖 Generated with [Claude Code](https://claude.com/claude-code)

  Para abrirlo, subí la rama con git push -u origin 
  feature/011-introspeccion-impl y abrí el PR hacia dev.

  Si querés, sigo con la 013 (profundidad) en su propia rama mientras revisan
  este PR. No choca con la 011.

✻ Worked for 6m 0s · done 3:31 PM

※ recap: Estamos migrando Cafetería Origen a GraphQL con specs y TDD, y la falla 25 (spec 011) ya está implementada y verificada en `feature/011-introspeccion-impl`. Lo siguiente es que subas la rama y abras el PR hacia `dev` con el texto que te dejé.

❯ dale                                                                          

● Bash(cd "C:/Users/nacho/Desktop/Practicos Programacion
      4/TP_Final/cafeteria-origen" && git switch dev -q && git pull -q && git
      log --oneline -1 && git switch -c feat…)
  ⎿  42ec2e7 Merge pull request #21 from ignaciorlabadie/spec/fase-3-seguri
     dad
     Switched to a new branch 'feature/013-profundidad-impl'
  ⎿  Updated ROADMAP.md +121 -121
  ⎿  Deleted SEGURIDAD-GRAPHQL.md -67
  ⎿  Updated package.json +49 -49
  ⎿  Updated scripts\check-security.ts -22
  ⎿  Updated src\graphql\servidor.ts +9 -21
  ⎿  … +1 file changed
     tests\graphql\seguridad-introspeccion.test.ts (deleted)
  ⎿  (a git step in this command can move the working tree, so these may be
     its changes, not edits) (ctrl+o to expand)

● No saco la 013 de dev, porque la 011 aún no está mergeada y ambas tocan los
  mismos archivos de seguridad. La saco de la rama de la 011 en su lugar. 
  · summary

● Bash(cd "C:/Users/nacho/Desktop/Practicos Programacion
      4/TP_Final/cafeteria-origen" && git switch -q dev && git branch -D
      feature/013-profundidad-impl && git switch…)  ⎿  Deleted branch feature/013-profundidad-impl (was 42ec2e7).
     Switched to a new branch 'feature/013-profundidad-impl'
     ebecf82 docs: 011 falla 25 en SEGURIDAD-GRAPHQL.md y roadmap
     … +32 lines (ctrl+o to expand)
  ⎿  Updated ROADMAP.md +1 -1
  ⎿  Created SEGURIDAD-GRAPHQL.md +67
  ⎿  Updated package.json +1 -1
  ⎿  Updated scripts\check-security.ts +22
  ⎿  Updated src\graphql\servidor.ts +21 -9
  ⎿  … +1 file changed
     tests\graphql\seguridad-introspeccion.test.ts
  ⎿  (a git step in this command can move the working tree, so these may be
     its changes, not edits) (ctrl+o to expand)
  ⎿  Referenced file scripts\check-security.ts
  ⎿  Read src\graphql\servidor.ts (77 lines)
  ⎿  Read specs\018-tamano\tasks.md (33 lines)
  ⎿  Read specs\018-tamano\spec.md (88 lines)
  ⎿  Read specs\018-tamano\plan.md (45 lines)
  ⎿  Plan file referenced (~\.claude\plans\arma-el-plan-por-purrfect-orbit-of-95
     f72217-67ee-41cd-a0c9-5dd8f1b19222.md)
  ⎿  Skills restored (speckit-tasks, speckit-plan, speckit-specify, 
     speckit-constitution, anthropic-skills:chrome-browser)

  Ran 4 shell commands (ctrl+o to expand)

● Write(tests\graphql\seguridad-profundidad.test.ts)
  ⎿  Wrote 102 lines to tests\graphql\seguridad-profundidad.test.ts
       1 import { describe, expect, test } from 'vitest';
       2 import { getIntrospectionQuery } from 'graphql';
       3 
       4 import { consultasEjecutadas, query, reiniciarContador } from '.
         ./../src/db';
       5 import { codigoDeError, ejecutar, type Resultado } from './arnes
         ';
       6 
       7 /**
       8  * Spec 013 · Falla 27: profundidad máxima 6, validada antes de
     … +95 lines (~4 KB) (ctrl+o to expand)

● Update(scripts\check-security.ts)
  ⎿  Added 20 lines
      605      patron: /ApolloServerPluginLandingPageDisabled\(\)/,
      606      critico: true,
      607    },
      608 +  {                                                           
      609 +    id: 'GQL-03',                                             
      610 +    categoria: 'GraphQL',                                     
      611 +    titulo: 'Límite de profundidad en la validación (falla 27)
          +',                                                            
      612 +    detalle: 'Incluir depthLimit(PROFUNDIDAD_MAXIMA) en las re
          +glas de validación del servidor.',                            
      613 +    tipo: 'presente',                                         
      614 +    archivos: ['src/graphql/seguridad.ts'],                   
      615 +    patron: /depthLimit\(PROFUNDIDAD_MAXIMA\)/,               
      616 +    critico: true,                                            
      617 +  },                                                          
      618 +  {                                                           
      619 +    id: 'GQL-04',                                             
      620 +    categoria: 'GraphQL',                                     
      621 +    titulo: 'Profundidad máxima 6 (falla 27)',                
      622 +    detalle: 'Definir PROFUNDIDAD_MAXIMA = 6 en src/graphql/se
          +guridad.ts.',                                                 
      623 +    tipo: 'presente',                                         
      624 +    archivos: ['src/graphql/seguridad.ts'],                   
      625 +    patron: /PROFUNDIDAD_MAXIMA\s*=\s*6\b/,                   
      626 +    critico: true,                                            
      627 +  },                                                          
      628  ];
      629 
      630  /* ============================== evaluación =================
           ============= */

● Bash(cd "C:/Users/nacho/Desktop/Practicos Programacion
      4/TP_Final/cafeteria-origen" && sed -i
      's#tests/graphql/seguridad-introspeccion.test.ts"#tests/graphql/segurid…)
  ⎿  1
     > cafeteria-origen@1.0.0 typecheck
     > tsc --noEmit
     … +19 lines (ctrl+o to expand)
  ⎿  Updated package.json +49 -49
       1 -{                                                              
       2 -  "name": "cafeteria-origen",                                  
       3 -  "version": "1.0.0",                                          
       4 -  "private": true,                                             
       5 -  "description": "Cafetería Origen — sitio web + API para el pr
         -áctico de Ciberseguridad (OWASP Top 10) - Programación IV",    
       6 -  "main": "src/server.ts",                                     
       7 -  "scripts": {                                                 
       8 -    "start": "node --import tsx src/server.ts",                
       9 -    "dev": "node --import tsx --watch src/server.ts",          
      10 -    "typecheck": "tsc --noEmit",                               
      11 -    "test": "vitest run --configLoader runner tests/productos.t
         -est.ts tests/pedidos.test.ts tests/auth.test.ts tests/reportes.
         -test.ts tests/graphql/errores.test.ts tests/graphql/seguridad.t
         -est.ts tests/graphql/esquema.test.ts tests/graphql/http.test.ts
         -",                                                             
      12 -    "test:seguridad": "vitest run --configLoader runner tests/s
         -eguridad.test.ts tests/seguridad-login.test.ts tests/seguridad-
         -fuerza-bruta.test.ts tests/graphql/seguridad-introspeccion.test
         -.ts",                                                          
      13 -    "test:todo": "vitest run --configLoader runner",           
      14 -    "check:security": "node --import tsx scripts/check-security
         -.ts",                                                          
      15 -    "codegen": "graphql-codegen --config codegen.ts"           
      16 -  },                                                           
      17 -  "engines": {                                                 
      18 -    "node": ">=22.12"                                          
      19 -  },                                                           
      20 -  "dependencies": {                                            
      21 -    "@apollo/server": "4.13.0",                                
      22 -    "bcryptjs": "^2.4.3",                                      
      23 -    "dataloader": "2.2.3",                                     
      24 -    "express": "^4.19.2",                                      
      25 -    "express-rate-limit": "^7.4.0",                            
      26 -    "graphql": "16.15.0",                                      
      27 -    "graphql-depth-limit": "1.1.0",                            
      28 -    "helmet": "^7.1.0",                                        
      29 -    "pg": "^8.12.0",                                           
      30 -    "tsx": "^4.19.2",                                          
      31 -    "zod": "4.6.7"                                             
      32 -  },                                                           
      33 -  "devDependencies": {                                         
      34 -    "@electric-sql/pglite": "0.6.2",                           
      35 -    "@graphql-codegen/cli": "8.0.0",                           
      36 -    "@graphql-codegen/typescript": "7.0.1",                    
      37 -    "@graphql-codegen/typescript-resolvers": "7.0.1",          
      38 -    "@playwright/test": "1.65.2",                              
      39 -    "@types/bcryptjs": "^2.4.6",                               
      40 -    "@types/express": "^4.17.21",                              
     … +58 lines (ctrl+o to expand)
  ⎿  (timeout 5m)

● Confirmado el rojo: CA-1, CA-3, CA-4, CA-5, GQL-03 y GQL-04 fallan, y CA-2 ya
  pasa en rojo por el NOT_IMPLEMENTED de pedido, así que queda de guarda hasta
  la 005. Ahora commiteo ese estado y empiezo la implementación. · summary

  Ran 1 shell command (ctrl+o to expand)

● Bash(cd "C:/Users/nacho/Desktop/Practicos Programacion
      4/TP_Final/cafeteria-origen" && cat >
      "C:/Users/nacho/AppData/Local/Temp/claude/s/557027968630/scratchpad/s013…)
  ⎿  43:const TRADUCCIONES: ReadonlyArray<{ patron: RegExp; mensaje: string
      }> = [
     45:    patron: /exceeds maximum operation depth of d+$/,
     … +4 lines (ctrl+o to expand)
  ⎿  Updated src\graphql\seguridad.ts +83 -57
       1 -import { unwrapResolverError } from '@apollo/server/errors';   
       2 -import type { GraphQLFormattedError } from 'graphql';          
       3 -                                                               
       4 -import { CODIGOS_ESPERADOS } from './errores';                 
       5 -                                                               
       6 -/**                                                            
       7 - * Seguridad de la API GraphQL.                                
       8 - *                                                             
       9 - * Spec 001: `formatError` (fallas 21–22, exposición de informa
         -ción).                                                         
      10 - * Las specs 011 a 018 agregan acá los límites de profundidad, 
         -costo, alias,                                                  
      11 - * batching y tamaño, y el cierre de introspección y sugerencia
         -s.                                                             
      12 - */                                                            
      13 -                                                               
      14 -/**                                                            
      15 - * Códigos que pueden llegar al cliente tal cual: los errores e
         -sperados de la                                                 
      16 - * API y los errores de la propia petición GraphQL (sintaxis, v
         -alidación,                                                     
      17 - * petición mal formada). Es una lista blanca: cualquier otro c
         -ódigo se oculta.                                               
      18 - */                                                            
      19 -const CODIGOS_PUBLICOS = new Set<string>([                     
      20 -  ...CODIGOS_ESPERADOS,                                        
      21 -  'GRAPHQL_PARSE_FAILED',                                      
      22 -  'GRAPHQL_VALIDATION_FAILED',                                 
      23 -  'BAD_REQUEST',                                               
      24 -]);                                                            
      25 -                                                               
      26 -const MENSAJE_INTERNO = 'Error interno del servidor.';         
      27 -                                                               
      28 -/**                                                            
      29 - * Formatea cada error antes de enviarlo (spec 001, D4).       
      30 - *                                                             
      31 - * - Error esperado: se envía su mensaje y su código, sin stack
         - ni detalles.                                                  
      32 - * - Cualquier otro (excepción, error de la base, bug): se regi
         -stra completo                                                  
      33 - *   en el log del servidor y el cliente recibe un mensaje gené
         -rico con                                                       
      34 - *   `INTERNAL_SERVER_ERROR`. Nunca viaja stack trace, SQL ni r
         -utas internas.                                                 
      35 - */                                                            
      36 -export function formatError(formateado: GraphQLFormattedError, 
         -error: unknown): GraphQLFormattedError {                       
      37 -  const codigo = formateado.extensions?.code;                  
      38 -  const { locations, path } = formateado;                      
      39 -                                                               
      40 -  if (typeof codigo === 'string' && CODIGOS_PUBLICOS.has(codigo
         -)) {                                                           
     … +100 lines (ctrl+o to expand)

● Bash(cd "C:/Users/nacho/Desktop/Practicos Programacion
      4/TP_Final/cafeteria-origen" && sed -i "s#import { formatError } from
      './seguridad';#import { formatError, reg…)
  ⎿  10:import { formatError, reglasDeValidacion } from './seguridad';
     48:    validationRules: reglasDeValidacion,
     > tsc --noEmit
     … +17 lines (ctrl+o to expand)
  ⎿  Updated src\graphql\servidor.ts +79 -77
       1 -import fs from 'fs';                                           
       2 -import path from 'path';                                       
       3 -import { ApolloServer } from '@apollo/server';                 
       4 -import { expressMiddleware } from '@apollo/server/express4';   
       5 -import { ApolloServerPluginLandingPageDisabled } from '@apollo/
         -server/plugin/disabled';                                       
       6 -import type { RequestHandler } from 'express';                 
       7 -                                                               
       8 -import { crearContexto, type Contexto } from './contexto';     
       9 -import { crearResolvers } from './resolvers';                  
      10 -import { formatError } from './seguridad';                     
      11 -                                                               
      12 -/**                                                            
      13 - * Servidor GraphQL (spec 001).                                
      14 - *                                                             
      15 - * `crearServidorGraphQL()` arma el esquema y la configuración;
         - lo usan la app                                                
      16 - * y el arnés de tests. `iniciarGraphQL()` lo arranca una sola 
         -vez y devuelve                                                 
      17 - * el middleware de Express que `app.ts` monta en `/graphql`.  
      18 - */                                                            
      19 -                                                               
      20 -export interface OpcionesServidor {                            
      21 -  /** Entorno del esquema. Por defecto, `NODE_ENV`. Solo `test`
         - incluye resetear y sembrar. */                                
      22 -  entorno?: string;                                            
      23 -}                                                              
      24 -                                                               
      25 -function leerSdl(archivo: string): string {                    
      26 -  return fs.readFileSync(path.join(__dirname, archivo), 'utf8')
         -;                                                              
      27 -}                                                              
      28 -                                                               
      29 -export function crearServidorGraphQL(opciones: OpcionesServidor
         - = {}): ApolloServer<Contexto> {                               
      30 -  const entorno = opciones.entorno ?? process.env.NODE_ENV ?? '
         -development';                                                  
      31 -  const esTest = entorno === 'test';                           
      32 -  const esProduccion = entorno === 'production';               
      33 -                                                               
      34 -  const typeDefs = [leerSdl('schema.graphql')];                
      35 -  // resetear y sembrar existen SOLO en test: fuera de test ni 
         -siquiera validan (CA-21).                                      
      36 -  if (esTest) typeDefs.push(leerSdl('schema.test.graphql'));   
      37 -                                                               
      38 -  return new ApolloServer<Contexto>({                          
      39 -    typeDefs,                                                  
      40 -    resolvers: crearResolvers({ conMutacionesDeTest: esTest }),
     … +116 lines (ctrl+o to expand)
  ⎿  … +1 file changed
     src\graphql\generated\tipos.ts
  ⎿  (timeout 10m)

● The heredoc lost the regex backslash (d+ instead of \d+). I'll fix it:

  Ran 1 shell command (ctrl+o to expand)

● Update(src\graphql\seguridad.ts)
  ⎿  Added 1 line, removed 1 line
      42   */
      43  const TRADUCCIONES: ReadonlyArray<{ patron: RegExp; mensaje: st
          ring }> = [
      44    {
      45 -    patron: /exceeds maximum operation depth of d+$/,          
      45 +    patron: /exceeds maximum operation depth of \d+$/,         
      46      mensaje: `La consulta supera la profundidad máxima permitid
          a (${PROFUNDIDAD_MAXIMA}).`,
      47    },
      48  ];

● Bash(cd "C:/Users/nacho/Desktop/Practicos Programacion
      4/TP_Final/cafeteria-origen" && npm run typecheck 2>&1 | tail -1; npm run
      test:seguridad 2>&1 | grep -E "×|Tes…)
  ⎿        Tests  42 passed (42)
           Tests  59 passed (59)
       ✔ Todos los controles críticos están cubiertos (41/41).
     … +3 lines (ctrl+o to expand)
  ⎿  1 file changed (binary, mode only, too large, or hidden by a Read 
     rule)
     src\graphql\generated\tipos.ts
  ⎿  (a git step in this command can move the working tree, so these may be
     its changes, not edits) (ctrl+o to expand)
  ⎿  (timeout 10m)

  Ran 1 shell command (ctrl+o to expand)

● Verde. Ahora pruebo a mano contra Docker, después de reiniciar la app para que
  tome el código nuevo:

  Ran 1 shell command (ctrl+o to expand)

● Funciona en Docker: Siete → 400 con el mensaje en castellano; Seis pasa la
  validación (el NOT_IMPLEMENTED es de la 005, todavía pendiente). Documento la
  falla 27:

● Bash(cd "C:/Users/nacho/Desktop/Practicos Programacion
      4/TP_Final/cafeteria-origen" && sed -i 's#^| 27 · Consultas profundas |
      \[013\](specs/013-profundidad/spec.md)…)
  ⎿  warning: in the working copy of 'SEGURIDAD-GRAPHQL.md', LF will be rep
     laced by CRLF the next time Git touches it
     9:| 25 · Introspección abierta | [011](specs/011-introspeccion/spec.md
     … +5 lines (ctrl+o to expand)
  ⎿  Updated SEGURIDAD-GRAPHQL.md +121 -67
        1 -# Seguridad GraphQL — fallas 25 a 32                          
        2 -                                                              
        3 -Para cada falla nueva: qué es, cómo se observó en la app, cómo
          - se corrigió, qué test la cubre y qué                         
        4 -cambiaría en un proyecto real. Las 24 fallas del TP4 siguen do
          -cumentadas en `VULNERABILIDADES.md` y                         
        5 -cubiertas por `npm run test:seguridad`.                       
        6 -                                                              
        7 -| Falla | Spec | Estado |                                     
        8 -|---|---|---|                                                 
        9 -| 25 · Introspección abierta | [011](specs/011-introspeccion/s
          -pec.md) | ✅ Corregida |                                      
       10 -| 26 · Abuso de alias | 012 | ⬜ |                            
       11 -| 27 · Consultas profundas | [013](specs/013-profundidad/spec.
          -md) | ⬜ |                                                    
       12 -| 28 · Consultas costosas | 014 | ⬜ |                        
       13 -| 29 · Batching sin límite | [015](specs/015-batching/spec.md)
          - | ⬜ |                                                       
       14 -| 30 · Autorización por campo | 016 | ⬜ |                    
       15 -| 31 · Sugerencias que filtran el esquema | [017](specs/017-su
          -gerencias/spec.md) | ⬜ |                                     
       16 -| 32 · Cuerpo sin límite | [018](specs/018-tamano/spec.md) |  
          -⬜ |                                                          
       17 -                                                              
       18 ----                                                           
       19 -                                                              
       20 -## Falla 25 · Introspección abierta                           
       21 -                                                              
       22 -**Qué es.** GraphQL permite pedirle al servidor la descripción
          - de su propio esquema (`__schema`,                            
       23 -`__type`). Es útil para desarrollar, pero en producción le ent
          -rega a un atacante el mapa completo de                        
       24 -la API: todas las operaciones (también las de administración, 
          -como `cambiarRol` o `probarConexion`),                        
       25 -sus argumentos y sus tipos, sin tener que adivinar nada.      
       26 -                                                              
       27 -**Cómo se observó** (07/12, app en Docker):                   
       28 -                                                              
       29 -- `query M { __schema { types { name } } }` respondía 200 con 
          -todos los tipos del esquema.                                  
       30 -- `GET /graphql` con `Accept: text/html` servía la landing pag
          -e de Apollo, que carga JavaScript de                          
       31 -  `apollo-server-landing-page.cdn.apollographql.com` y `embedd
          -able-sandbox.cdn.apollographql.com`.                          
       32 -- La configuración dependía del valor por defecto de Apollo, q
          -ue mira el `NODE_ENV` del proceso: no                         
       33 -  había una decisión explícita en el código, y en los tests no
          - se podía comprobar el comportamiento                         
       34 -  de producción.                                              
       35 -                                                              
       36 -**Cómo se corrigió** (`src/graphql/servidor.ts`):             
       37 -                                                              
       38 -```ts                                                         
       39 -const esProduccion = entorno === 'production';                
       40 -// ...                                                        
     … +148 lines (ctrl+o to expand)

● Bash(cd "C:/Users/nacho/Desktop/Practicos Programacion
      4/TP_Final/cafeteria-origen" && sed -i 's#^| 013-profundidad | 27 |
      Profundidad máxima 6 | 📝 Spec en revisión…)
  ⎿  82:| 013-profundidad | 27 | Profundidad máxima 6 | 📝 Spec en revisión
      | Ignacio |
     warning: in the working copy of 'ROADMAP.md', LF will be replaced by C
     … +7 lines (ctrl+o to expand)
  ⎿  Updated ROADMAP.md +121 -121
        1 -# Roadmap — TP Final: Cafetería Origen de REST a GraphQL      
        2 -                                                              
        3 -> Único lugar para saber en qué fase está el trabajo y qué sig
          -ue.                                                           
        4 -> Si una tarea no está en `specs/NNN-nombre/spec.md`, no se im
          -plementa.                                                     
        5 ->                                                             
        6 -> Entrega: **21/12/2026** · Herramienta SDD: **Spec-Kit** · Úl
          -tima actualización: 07/12/2026                                
        7 -                                                              
        8 -## Cómo trabaja el equipo                                     
        9 -                                                              
       10 -1. Buscar en este roadmap la primera spec `🚧` o `📝 Spec en r
          -evisión` asignada.                                            
       11 -2. Crear la rama `feature/NNN-nombre` desde `dev`.            
       12 -3. Seguir el ciclo, sin excepciones y en commits separados:   
       13 -   ```text                                                    
       14 -   spec: NNN nombre              (spec.md, plan.md, tasks.md —
          - se aprueba en PR antes de implementar)                       
       15 -   test: NNN nombre (rojo)       (tests que nombran sus criter
          -ios: "CA-3: rechaza cantidad 0 con BAD_USER_INPUT")           
       16 -   feat: NNN nombre (verde)                                   
       17 -   refactor: NNN nombre          (solo si hace falta)         
       18 -   ```                                                        
       19 -4. Antes de abrir el PR:                                      
       20 -   ```bash                                                    
       21 -   npm run typecheck && npm test && npm run test:seguridad && 
          -npm run check:security                                        
       22 -   ```                                                        
       23 -5. PR a `dev`, revisado por **otro integrante**. Los commits d
          -el agente llevan `Co-Authored-By`.                            
       24 -6. El agente **no modifica un test para que pase**: si un test
          - está mal, primero se corrige la spec en un commit propio.    
       25 -                                                              
       26 -Reglas completas: `AGENTS.md`.                                
       27 -                                                              
       28 -## Estado de fases                                            
       29 -                                                              
       30 -| Fase | Fechas | Alcance | Estado |                          
       31 -|---|---|---|---|                                             
       32 -| 0 · Infraestructura | 07–09/12 | Spec-Kit, AGENTS.md, deps, 
          -Vitest + PGlite, contador de queries, CI sin Docker | ✅ Merge
          -ada (PR #17) |                                                
       33 -| 1 · Esquema base | 09–10/12 | SDL, codegen, contexto, errore
          -s, `formatError`, `/graphql` montado | ✅ Mergeada (#18 spec, 
          -#19 implementación) |                                         
       34 -| 2 · Funcionalidades | 10–15/12 | Specs 002–010 | 📝 Specs es
          -critas, en revisión (rama `spec/fase-2`) |                    
       35 -| 3 · Seguridad GraphQL | 14–17/12 | Fallas 25–32 (specs 011–0
          -18) + batería TP4 migrada | 📝 Spec en revisión |             
       36 -| 4 · Front | 15–18/12 | `graphql.js`, `barra.html`, admin, E2
          -E Playwright | 📝 Spec en revisión |                          
       37 -| 5 · Cierre | 18–21/12 | Documentación, bitácora, sesiones, v
          -ideo, `dev` → `main` | 📝 Spec en revisión |                  
       38 -                                                              
       39 -## Fase 0 — Infraestructura                                   
       40 -                                                              
     … +202 lines (ctrl+o to expand)

● The sed didn't change the roadmap row (CRLF line endings), so I'll fix it with
  Edit:

  Read 1 file (ctrl+o to expand)

● Update(ROADMAP.md)  ⎿  Added 1 line, removed 1 line
      79  |---|---|---|---|---|
      80  | 011-introspeccion | 25 | `introspection: false` y sin landing
           page en producción | 🚧 Implementada, PR en revisión | Ignacio
           |
      81  | 012-alias-rate | 26 | Límite de alias + rate limit por intent
          o de login | ⬜ Después de la 008 | — |
      82 -| 013-profundidad | 27 | Profundidad máxima 6 | 📝 Spec en revi
         -sión | Ignacio |                                               
      82 +| 013-profundidad | 27 | Profundidad máxima 6 | 🚧 Implementada
         +, PR en revisión | Ignacio |                                   
      83  | 014-costo | 28 | Límite de costo + `limit` máximo | ⬜ Despué
          s de la 002 y la 006 | — |
      84  | 015-batching | 29 | Batching deshabilitado (o máx. 5) | 📝 Sp
          ec en revisión | Ignacio |
      85  | 016-auth-campo | 30 | Rol controlado en `Mesa.pedidos` y camp
          os sensibles | ⬜ Después de la 006 | — |

  Ran 1 shell command (ctrl+o to expand)

● La spec 013 (falla 27, profundidad máxima 6) está implementada en
  feature/013-profundidad-impl. Falta abrir el PR (no hice push).

  5dcd80f test: 013 profundidad (rojo)
  94096af feat: 013 profundidad (verde)
  4c285fd docs: 013 falla 27 en SEGURIDAD-GRAPHQL.md y roadmap

  - Tests: test:seguridad da 42/42, npm test 59/59 y check:security 41/41 (se
    sumaron GQL-03 y GQL-04). typecheck sale limpio.
  - Rojo: fallaban CA-1, CA-3, CA-4, CA-5 y los dos controles nuevos. CA-2 ya
    pasaba, porque pedido todavía responde NOT_IMPLEMENTED sin tocar la base.
    Queda como protección para cuando se implemente la 005.
  - Prueba en Docker:
    - query Siete responde HTTP 400 con «La consulta supera la profundidad
      máxima permitida (6).».
    - query Seis pasa la validación. El NOT_IMPLEMENTED que devuelve corresponde
      a la 005, todavía pendiente.
  - SEGURIDAD-GRAPHQL.md: agregué la falla 27 con la consulta de ataque, la
    respuesta antes y después, los tests y la reflexión.
  - TRADUCCIONES: quedó creada en formatError. La van a usar la 015 y la 017.

  Dos avisos:

  1. La rama sale de feature/011-introspeccion-impl, no de dev. Cuando la creé,
     la 011 todavía no estaba en dev, y las dos tocan servidor.ts y
     check-security.ts. Conviene mergear el PR de la 011 primero; así el de la
     013 muestra solo sus 3 commits.
  2. Error mío que agarraron los tests: al generar el código con un script, la
     expresión regular perdió una barra (d+ en vez de \d+) y el mensaje no se
     traducía. CA-1 falló, lo vi y lo corregí antes del commit verde. Si
     quieren, lo anoto en USO-DE-IA.md como ejemplo de error del agente
     detectado por un test.

  Título del PR:

  feat: 013 profundidad máxima 6 (falla 27)

  Descripción:

  ## Qué hace

  Implementa la spec [`013-profundidad`](specs/013-profundidad/spec.md) (falla
  27).

  - `seguridad.ts`: `PROFUNDIDAD_MAXIMA = 6`, `reglasDeValidacion =
  [depthLimit(PROFUNDIDAD_MAXIMA)]` y la tabla `TRADUCCIONES` en `formatError`,
  que reemplaza el mensaje en inglés de `graphql-depth-limit` (incluye el nombre
  de la operación) por uno fijo en castellano.
  - `servidor.ts`: `validationRules: reglasDeValidacion`. El rechazo ocurre en
  la validación, antes de ejecutar cualquier resolver o consulta SQL.
  - Controles `GQL-03` y `GQL-04` en `check:security`.
  - `SEGURIDAD-GRAPHQL.md`: falla 27.

  ## TDD

  | Commit | Estado |
  |---|---|
  | `test: 013 profundidad (rojo)` | Fallan CA-1, CA-3, CA-4, CA-5, GQL-03 y
  GQL-04 |
  | `feat: 013 profundidad (verde)` | `test:seguridad` 42/42, `npm test` 59/59,
  `check:security` 41/41 |

  ## Verificación manual (Docker)

  - `query Siete` (profundidad 7) → HTTP 400, `GRAPHQL_VALIDATION_FAILED`, «La
  consulta supera la profundidad máxima permitida (6).»
  - `query Seis` (profundidad 6) → pasa la validación

  Depende del PR de la 011 (la rama sale de `feature/011-introspeccion-impl`).

  🤖 Generated with [Claude Code](https://claude.com/claude-code)

  Para abrirlo, subí la rama con git push -u origin feature/013-profundidad-impl
  y abrí el PR hacia dev.

  La siguiente es la 015 (batching): la armo sobre esta rama y suma al CA-5 el
  error de la 001 que encontramos con OPERATION_RESOLUTION_FAILURE. ¿Sigo?

✻ Worked for 4m 59s · done 3:39 PM

※ recap: Estamos corrigiendo las fallas de seguridad GraphQL de la Fase 3, y la 013 (profundidad máxima 6) ya está implementada con los tests en verde en su rama, sin push. Lo siguiente es que subas esa rama y abras el PR después del de la 011; ¿sigo con la 015 (batching)?

❯ la 13 ya esta mergeada a dev                                                  

● Bash(cd "C:/Users/nacho/Desktop/Practicos Programacion
      4/TP_Final/cafeteria-origen" && git switch -q dev && git pull -q && git
      log --oneline -4 && git switch -c feat…)
  ⎿  91f04b6 Merge pull request #23 from ignaciorlabadie/feature/013-profun
     didad-impl
     ec6604b Merge pull request #22 from ignaciorlabadie/feature/011-intros
     … +100 lines (ctrl+o to expand)
  ⎿  Updated ROADMAP.md +121 -121
  ⎿  Updated SEGURIDAD-GRAPHQL.md +121 -121
  ⎿  Updated package.json +49 -49
  ⎿  Updated src\graphql\seguridad.ts +83 -83
  ⎿  Updated src\graphql\servidor.ts +79 -79
  ⎿  … +1 file changed
     tests\graphql\seguridad-profundidad.test.ts
  ⎿  (a git step in this command can move the working tree, so these may be
     its changes, not edits) (ctrl+o to expand)

  Ran 1 shell command (ctrl+o to expand)

● Write(tests\graphql\seguridad-batching.test.ts)
  ⎿  Wrote 85 lines to tests\graphql\seguridad-batching.test.ts
       1 import { afterEach, beforeAll, describe, expect, test, vi } from
          'vitest';
       2 import request from 'supertest';
       3 
       4 import { app, prepararBase } from '../helpers';
       5 
       6 /**
       7  * Spec 015 · Falla 29: una petición HTTP lleva una sola operaci
         ón.
       8  * Tests por HTTP (Supertest sobre `app`), porque el batching se
     … +78 lines (~3 KB) (ctrl+o to expand)

● Update(scripts\check-security.ts)
  ⎿  Added 10 lines
      625      patron: /PROFUNDIDAD_MAXIMA\s*=\s*6\b/,
      626      critico: true,
      627    },
      628 +  {                                                           
      629 +    id: 'GQL-05',                                             
      630 +    categoria: 'GraphQL',                                     
      631 +    titulo: 'Batching deshabilitado explícitamente (falla 29)'
          +,                                                             
      632 +    detalle: 'Escribir allowBatchedHttpRequests: false en la c
          +onfiguración de Apollo, sin depender del valor por defecto.', 
      633 +    tipo: 'presente',                                         
      634 +    archivos: ['src/graphql/servidor.ts'],                    
      635 +    patron: /allowBatchedHttpRequests:\s*false/,              
      636 +    critico: true,                                            
      637 +  },                                                          
      638  ];
      639 
      640  /* ============================== evaluación =================
           ============= */

● Bash(cd "C:/Users/nacho/Desktop/Practicos Programacion
      4/TP_Final/cafeteria-origen" && sed -i
      's#tests/graphql/seguridad-profundidad.test.ts"#tests/graphql/seguridad…)
  ⎿  1
     TC_OK
          × CA-1: un arreglo de 2 operaciones responde 400 con BAD_REQUEST
     … +13 lines (ctrl+o to expand)
  ⎿  Updated package.json +49 -49
       1 -{                                                              
       2 -  "name": "cafeteria-origen",                                  
       3 -  "version": "1.0.0",                                          
       4 -  "private": true,                                             
       5 -  "description": "Cafetería Origen — sitio web + API para el pr
         -áctico de Ciberseguridad (OWASP Top 10) - Programación IV",    
       6 -  "main": "src/server.ts",                                     
       7 -  "scripts": {                                                 
       8 -    "start": "node --import tsx src/server.ts",                
       9 -    "dev": "node --import tsx --watch src/server.ts",          
      10 -    "typecheck": "tsc --noEmit",                               
      11 -    "test": "vitest run --configLoader runner tests/productos.t
         -est.ts tests/pedidos.test.ts tests/auth.test.ts tests/reportes.
         -test.ts tests/graphql/errores.test.ts tests/graphql/seguridad.t
         -est.ts tests/graphql/esquema.test.ts tests/graphql/http.test.ts
         -",                                                             
      12 -    "test:seguridad": "vitest run --configLoader runner tests/s
         -eguridad.test.ts tests/seguridad-login.test.ts tests/seguridad-
         -fuerza-bruta.test.ts tests/graphql/seguridad-introspeccion.test
         -.ts tests/graphql/seguridad-profundidad.test.ts",              
      13 -    "test:todo": "vitest run --configLoader runner",           
      14 -    "check:security": "node --import tsx scripts/check-security
         -.ts",                                                          
      15 -    "codegen": "graphql-codegen --config codegen.ts"           
      16 -  },                                                           
      17 -  "engines": {                                                 
      18 -    "node": ">=22.12"                                          
      19 -  },                                                           
      20 -  "dependencies": {                                            
      21 -    "@apollo/server": "4.13.0",                                
      22 -    "bcryptjs": "^2.4.3",                                      
      23 -    "dataloader": "2.2.3",                                     
      24 -    "express": "^4.19.2",                                      
      25 -    "express-rate-limit": "^7.4.0",                            
      26 -    "graphql": "16.15.0",                                      
      27 -    "graphql-depth-limit": "1.1.0",                            
      28 -    "helmet": "^7.1.0",                                        
      29 -    "pg": "^8.12.0",                                           
      30 -    "tsx": "^4.19.2",                                          
      31 -    "zod": "4.6.7"                                             
      32 -  },                                                           
      33 -  "devDependencies": {                                         
      34 -    "@electric-sql/pglite": "0.6.2",                           
      35 -    "@graphql-codegen/cli": "8.0.0",                           
      36 -    "@graphql-codegen/typescript": "7.0.1",                    
      37 -    "@graphql-codegen/typescript-resolvers": "7.0.1",          
      38 -    "@playwright/test": "1.65.2",                              
      39 -    "@types/bcryptjs": "^2.4.6",                               
      40 -    "@types/express": "^4.17.21",                              
     … +58 lines (ctrl+o to expand)
  ⎿  (timeout 5m)

● Rojo como se esperaba: CA-1, CA-3, CA-5 y GQL-05. Commiteo los tests y paso a
  la implementación.

  Ran 1 shell command (ctrl+o to expand)

● Update(src\graphql\seguridad.ts)
  ⎿  Added 15 lines
      45      patron: /exceeds maximum operation depth of \d+$/,
      46      mensaje: `La consulta supera la profundidad máxima permitid
          a (${PROFUNDIDAD_MAXIMA}).`,
      47    },
      48 +  {                                                            
      49 +    // Falla 29 (spec 015): lo lanza Apollo cuando el cuerpo es
         + un arreglo.                                                   
      50 +    patron: /^Operation batching disabled\.$/,                 
      51 +    mensaje: 'No se permite enviar varias operaciones en una mi
         +sma petición.',                                                
      52 +  },                                                           
      53  ];
      54 
      55 +/**                                                            
      56 + * Códigos de Apollo que son errores del cliente pero no están 
         +en la lista                                                    
      57 + * blanca: se convierten en `BAD_REQUEST` con un mensaje propio
         +, en lugar de                                                  
      58 + * tratarse como error interno (spec 015, CA-5).               
      59 + */                                                            
      60 +const ERRORES_DE_PETICION: Readonly<Record<string, string>> = {
      61 +  OPERATION_RESOLUTION_FAILURE:                                
      62 +    'La petición tiene varias operaciones: indicá cuál ejecutar
         + con operationName.',                                          
      63 +};                                                             
      64 +                                                               
      65  function traducir(mensaje: string): string {
      66    return TRADUCCIONES.find((t) => t.patron.test(mensaje))?.mens
          aje ?? mensaje;
      67  }

● Update(src\graphql\seguridad.ts)
  ⎿  Added 8 lines
      78    const codigo = formateado.extensions?.code;
      79    const { locations, path } = formateado;
      80 
      81 +  if (typeof codigo === 'string' && codigo in ERRORES_DE_PETICI
         +ON) {                                                          
      82 +    return {                                                   
      83 +      message: ERRORES_DE_PETICION[codigo],                    
      84 +      ...(locations ? { locations } : {}),                     
      85 +      extensions: { code: 'BAD_REQUEST' },                     
      86 +    };                                                         
      87 +  }                                                            
      88 +                                                               
      89    if (typeof codigo === 'string' && CODIGOS_PUBLICOS.has(codigo
          )) {
      90      return {
      91        message: traducir(formateado.message),

● Update(src\graphql\servidor.ts)
  ⎿  Added 3 lines
      41      // Falla 8: rechaza peticiones «simples» (formularios, text
          /plain) que un
      42      // sitio ajeno podría disparar. Se suma a verificarCsrf del
           TP4 (D2).
      43      csrfPrevention: true,
      44 +    // Falla 29 (spec 015): una petición, una operación. Es el 
         +valor por defecto                                              
      45 +    // de Apollo 4, pero se escribe para que un cambio no lo ha
         +bilite en silencio.                                            
      46 +    allowBatchedHttpRequests: false,                           
      47      // Fallas 21–22: nunca enviar el stack, tampoco en desarrol
          lo (D4).
      48      includeStacktraceInErrorResponses: false,
      49      formatError,

● Bash(cd "C:/Users/nacho/Desktop/Practicos Programacion
      4/TP_Final/cafeteria-origen" && npx tsc --noEmit && echo TC_OK; npm run
      test:seguridad 2>&1 | grep -E "×|Tests…)
  ⎿  TC_OK
           Tests  48 passed | 1 todo (49)
           Tests  59 passed (59)
     … +6 lines (ctrl+o to expand)
  ⎿  1 file changed (binary, mode only, too large, or hidden by a Read 
     rule)
     src\graphql\generated\tipos.ts
  ⎿  (timeout 10m)

● Bash(cd "C:/Users/nacho/Desktop/Practicos Programacion
      4/TP_Final/cafeteria-origen" && git checkout --
      src/graphql/generated/tipos.ts && git add src/graphql/segurida…)
  ⎿  3bc2121 feat: 015 batching (verde)
     arreglo:   {"errors":[{"message":"No se permite enviar varias operacio
     nes en una misma petición.","extensions":{"code":"BAD_REQUEST"}}]}
     … +8 lines (ctrl+o to expand)
  ⎿  1 file changed (binary, mode only, too large, or hidden by a Read 
     rule)
     src\graphql\generated\tipos.ts
  ⎿  (a git step in this command can move the working tree, so these may be
     its changes, not edits) (ctrl+o to expand)
  ⎿  (timeout 2m)

● Verificado en Docker y sin errores internos en el log. Ahora la documentación:
  la falla 29 y, como pide la spec, la entrada en USO-DE-IA.md sobre el error
  de la 001.

  Ran 2 shell commands (ctrl+o to expand)

● Bash(cd "C:/Users/nacho/Desktop/Practicos Programacion
      4/TP_Final/cafeteria-origen" && cat >
      "C:/Users/nacho/AppData/Local/Temp/claude/s/557027968630/scratchpad/uso.…)
  ⎿  106:  la barra de `/exceeds maximum operation depth of d+$/` se perdió
     : quedó `d+`.
  ⎿  Updated USO-DE-IA.md +131 -97
        1 -# Uso de IA — bitácora                                        
        2 -                                                              
        3 -Registro de lo que se le pidió al agente, qué devolvió, qué es
          -taba mal o era inseguro, cómo se                              
        4 -detectó y cómo se corrigió. Se completa **durante** el TP, no 
          -al final. El enunciado pide al menos 5                        
        5 -entradas, y al menos 2 sobre las fallas 25 a 32.              
        6 -                                                              
        7 -> Las entradas 1 a 5 las redactó el agente (Claude Code) como 
          -borrador a partir de lo que pasó en                           
        8 -> las sesiones de la Fase 0 y la spec 001. **El grupo tiene qu
          -e revisarlas, corregirlas y agregar su                        
        9 -> propia mirada crítica** antes de la entrega.                
       10 -                                                              
       11 -| # | Fecha | Integrante · agente | Spec / fase | Tema |      
       12 -|---|---|---|---|---|                                         
       13 -| 1 | 07/12 | Ignacio · Claude Code | Fase 0 | Dependencia de 
          -test dentro de `src/` (falso positivo de CMD-01) |            
       14 -| 2 | 07/12 | Ignacio · Claude Code | Fase 0 | La base de test
          - corría como superusuario (falla 24) |                        
       15 -| 3 | 07/12 | Ignacio · Claude Code | Fase 0 | Tests que no co
          -rrían dentro del contenedor |                                 
       16 -| 4 | 07/12 | Ignacio · Claude Code | 001 | SDL vacío por fina
          -les de línea CRLF |                                           
       17 -| 5 | 07/12 | Ignacio · Claude Code | 001 | Un test que agrega
          -ba un requisito que la spec no tenía |                        
       18 -                                                              
       19 ----                                                           
       20 -                                                              
       21 -## 1. Dependencia de test dentro de `src/`                    
       22 -                                                              
       23 -- **Qué se pidió**: que `npm test` corra sin Docker con una ba
          -se en memoria (PGlite).                                       
       24 -- **Qué devolvió**: puso el driver de PGlite dentro de `src/db
          -.ts`, elegido según `NODE_ENV=test`.                          
       25 -- **Qué estaba mal**: código de producción importando una `dev
          -Dependency`, y el método `exec()` de                          
       26 -  PGlite hizo saltar el control **CMD-01** del checklist («no 
          -se ejecutan comandos con la entrada del                       
       27 -  usuario»), que busca `exec(` en `src/`.                     
       28 -- **Cómo se detectó**: `npm run check:security` pasó de 37/37 
          -a 36/37.                                                      
       29 -- **Cómo se corrigió**: en lugar de cambiar la expresión del c
          -hecklist para que pase (que habría sido                       
       30 -  debilitar un control de seguridad), se movió el driver a `te
          -sts/setup/pglite.ts` y `src/db.ts`                            
       31 -  expone `usarDriver()` para inyectarlo. Volvió a 37/37.      
       32 -- **Aprendizaje**: cuando un control de seguridad falla, prime
          -ro hay que preguntarse si el código está                      
       33 -  en el lugar correcto, no ajustar el control.                
       34 -                                                              
       35 -## 2. La base de test corría como superusuario (falla 24)     
       36 -                                                              
       37 -- **Qué se pidió**: la misma migración a PGlite.              
       38 -- **Qué devolvió**: una base PGlite con el usuario por defecto
          -, `postgres`.                                                 
       39 -- **Qué estaba mal**: `postgres` es superusuario; en Docker la
          - app usa `origen_app` con permisos                            
       40 -  mínimos. Los tests dejaban de reflejar la corrección de la f
          -alla 24 del TP4.                                              
     … +188 lines (ctrl+o to expand)

● Pasó lo mismo que cuenta la entrada: el heredoc volvió a comerse la barra. Lo
  corrijo con Edit:

● Update(USO-DE-IA.md)
  ⎿  Added 1 line, removed 1 line
      103 
      104  - **Qué se pidió**: implementar la spec 013 (traducir el mensa
           je de `graphql-depth-limit`).
      105  - **Qué devolvió**: el agente escribió el cambio con un script
            de Node dentro de un heredoc de bash, y
      106 -  la barra de `/exceeds maximum operation depth of d+$/` se pe
          -rdió: quedó `d+`.                                             
      106 +  la barra de `/exceeds maximum operation depth of \d+$/` se p
          +erdió: quedó `d+`.                                            
      107  - **Qué estaba mal**: la expresión ya no coincidía con el mens
           aje real, así que el error se enviaba
      108    sin traducir y con el nombre de la operación del cliente (co
           ntra FR-003 de la spec).
      109  - **Cómo se detectó**: por el test. CA-1 (que compara el mensa
           je exacto) siguió en rojo después de la

● Update(USO-DE-IA.md)
  ⎿  Added 3 lines, removed 2 lines
      109  - **Cómo se detectó**: por el test. CA-1 (que compara el mensa
           je exacto) siguió en rojo después de la
      110    implementación; el agente miró el diff en lugar de asumir qu
           e estaba bien.
      111  - **Cómo se corrigió**: se corrigió la expresión con una edici
           ón directa del archivo antes del commit
      112 -  verde. Lección: un test que compara el mensaje exacto atrapa
          - lo que un `toContain` o una revisión                         
      113 -  rápida dejan pasar.                                         
      112 +  verde. Al escribir esta misma entrada con el mismo método, l
          +a barra volvió a perderse; se corrigió                        
      113 +  igual. Lección: un test que compara el mensaje exacto atrapa
          + lo que un `toContain` o una revisión                         
      114 +  rápida dejan pasar, y el texto con barras invertidas se edit
          +a directamente, no dentro de un heredoc.                      
      115 
      116  ---
      117 

  Ran 1 shell command (ctrl+o to expand)

● Update(SEGURIDAD-GRAPHQL.md)
  ⎿  Added 1 line, removed 1 line
      10  | 26 · Abuso de alias | 012 | ⬜ |
      11  | 27 · Consultas profundas | [013](specs/013-profundidad/spec.m
          d) | ✅ Corregida |
      12  | 28 · Consultas costosas | 014 | ⬜ |
      13 -| 29 · Batching sin límite | [015](specs/015-batching/spec.md) 
         -| ⬜ |                                                         
      13 +| 29 · Batching sin límite | [015](specs/015-batching/spec.md) 
         +| ✅ Corregida |                                               
      14  | 30 · Autorización por campo | 016 | ⬜ |
      15  | 31 · Sugerencias que filtran el esquema | [017](specs/017-sug
          erencias/spec.md) | ⬜ |
      16  | 32 · Cuerpo sin límite | [018](specs/018-tamano/spec.md) | ⬜
           |

● Update(ROADMAP.md)  ⎿  Added 1 line, removed 1 line
      81  | 012-alias-rate | 26 | Límite de alias + rate limit por intent
          o de login | ⬜ Después de la 008 | — |
      82  | 013-profundidad | 27 | Profundidad máxima 6 | 🚧 Implementada
          , PR en revisión | Ignacio |
      83  | 014-costo | 28 | Límite de costo + `limit` máximo | ⬜ Despué
          s de la 002 y la 006 | — |
      84 -| 015-batching | 29 | Batching deshabilitado (o máx. 5) | 📝 Sp
         -ec en revisión | Ignacio |                                     
      84 +| 015-batching | 29 | Batching deshabilitado (o máx. 5) | 🚧 Im
         +plementada, PR en revisión | Ignacio |                         
      85  | 016-auth-campo | 30 | Rol controlado en `Mesa.pedidos` y camp
          os sensibles | ⬜ Después de la 006 | — |
      86  | 017-sugerencias | 31 | Sin "Did you mean" en producción | 📝
          Spec en revisión | Ignacio |
      87  | 018-tamano | 32 | Body máximo 100 KB | 📝 Spec en revisión |
          Ignacio |

● Bash(cd "C:/Users/nacho/Desktop/Practicos Programacion
      4/TP_Final/cafeteria-origen" && cat >> SEGURIDAD-GRAPHQL.md <<'EOF'…)
  ⎿  warning: in the working copy of 'SEGURIDAD-GRAPHQL.md', LF will be rep
     laced by CRLF the next time Git touches it
     warning: in the working copy of 'USO-DE-IA.md', LF will be replaced by
     … +6 lines (ctrl+o to expand)
  ⎿  Updated SEGURIDAD-GRAPHQL.md +52
      119  - El límite tiene que estar en el servidor y no en el front: e
           l atacante no usa nuestro front.
      120  - Otra defensa es no exponer ciclos innecesarios en el esquema
           . Acá `Mesa.pedidos` se mantiene
      121    porque lo usa el mozo, pero queda protegido por rol (spec 00
           6 y falla 30).
      122 +                                                              
      123 +---                                                           
      124 +                                                              
      125 +## Falla 29 · Batching sin límite                             
      126 +                                                              
      127 +**Qué es.** Algunos servidores GraphQL aceptan un arreglo de o
          +peraciones en un mismo cuerpo                                 
      128 +(`[{ "query": … }, { "query": … }, …]`) y las ejecutan todas. 
          +Para cualquier control que cuente                             
      129 +peticiones (rate limit por IP, registro, auditoría) eso es **u
          +na** petición, aunque haga N                                  
      130 +operaciones: 100 intentos de `login` en una sola petición, por
          + ejemplo.                                                     
      131 +                                                              
      132 +**Cómo se observó** (07/12, Docker):                          
      133 +                                                              
      134 +- Un arreglo de 2 operaciones respondía HTTP 400 con `Operatio
          +n batching disabled.`: estaba cerrado,                        
      135 +  pero **solo por el valor por defecto** de Apollo 4. Nada en 
          +el código lo decía, y un cambio de                            
      136 +  versión o de configuración lo podía abrir sin que fallara ni
          +ngún test. El mensaje estaba en inglés.                       
      137 +- Caso vecino: un documento con dos operaciones y sin `operati
          +onName` respondía «Error interno del                          
      138 +  servidor.» con `INTERNAL_SERVER_ERROR` y dejaba un «error in
          +esperado» en el log. Era un error del                         
      139 +  cliente, pero `formatError` (spec 001) no conocía el código 
          +de Apollo `OPERATION_RESOLUTION_FAILURE`                      
      140 +  (`USO-DE-IA.md`, entrada 6).                                
      141 +                                                              
      142 +**Cómo se corrigió**:                                         
      143 +                                                              
      144 +```ts                                                         
      145 +// servidor.ts                                                
      146 +allowBatchedHttpRequests: false,                              
      147 +// seguridad.ts: TRADUCCIONES                                 
      148 +{ patron: /^Operation batching disabled\.$/, mensaje: 'No se p
          +ermite enviar varias operaciones en una misma petición.' },   
      149 +// seguridad.ts: ERRORES_DE_PETICION (→ BAD_REQUEST)          
      150 +OPERATION_RESOLUTION_FAILURE: 'La petición tiene varias operac
          +iones: indicá cuál ejecutar con operationName.',              
      151 +```                                                           
      152 +                                                              
      153 +**Antes y después** (Docker, 07/12):                          
      154 +                                                              
      155 +| Petición | Antes | Después |                                
      156 +|---|---|---|                                                 
      157 +| Arreglo de 2 operaciones | 400, «Operation batching disabled
          +.» | 400, `BAD_REQUEST`, «No se permite enviar varias operacio
          +nes en una misma petición.» |                                 
      158 +| `query A … query B …` sin `operationName` | 400, `INTERNAL_S
          +ERVER_ERROR`, «Error interno del servidor.» y error en el log 
          +| 400, `BAD_REQUEST`, «La petición tiene varias operaciones: i
          +ndicá cuál ejecutar con operationName.», sin log |            
     … +15 lines (ctrl+o to expand)

  Ran 1 shell command (ctrl+o to expand)

● La spec 015 (falla 29, batching) está implementada en
  feature/015-batching-impl, que esta vez sale directo de dev. Falta abrir el PR
  (no hice push).

  f20901e test: 015 batching (rojo)
  3bc2121 feat: 015 batching (verde)
  4378ef2 docs: 015 falla 29 en SEGURIDAD-GRAPHQL.md, USO-DE-IA y roadmap

  - Tests: test:seguridad da 48/48 más un test.todo, npm test 59/59 y
    check:security 42/42 (se sumó GQL-05). typecheck sale limpio.
  - Rojo: fallaban CA-1 y CA-3 (mensaje en inglés), CA-5 (INTERNAL_SERVER_ERROR)
    y GQL-05.
  - El test.todo es la parte de CA-2 que cuenta pedidos en la base. Depende de
    que exista crearPedido (004), como prevé el plan. Mientras tanto, CA-2
    verifica con 10 logout que no se ejecuta nada.
  - Prueba en Docker:

  ┌─────────────────────┬───────────────────────────────────────────────────┐
  │      Petición       │                     Respuesta                     │
  ├─────────────────────┼───────────────────────────────────────────────────┤
  │ Arreglo de 2        │ 400, BAD_REQUEST, «No se permite enviar varias    │
  │ operaciones         │ operaciones en una misma petición.»               │
  ├─────────────────────┼───────────────────────────────────────────────────┤
  │                     │ 400, BAD_REQUEST, «La petición tiene varias       │
  │ Dos operaciones sin │ operaciones: indicá cuál ejecutar con             │
  │  operationName      │ operationName.» Antes daba «Error interno del     │
  │                     │ servidor.»; ahora no deja errores en el log       │
  ├─────────────────────┼───────────────────────────────────────────────────┤
  │ Dos operaciones con │ 200, se ejecuta solo A                            │
  │  operationName: "A" │                                                   │
  └─────────────────────┴───────────────────────────────────────────────────┘

  - USO-DE-IA.md: agregué dos entradas que tienen que revisar ustedes:
    - 6: formatError trataba un error del cliente como error interno; lo detecté
      al medir para la 015.
    - 7: la expresión regular de la 013 se rompió y la detectó el test. Al
      escribir esta misma entrada volvió a perderse la barra; lo corregí y
      también quedó anotado.

    Con esto quedan 7 entradas, 2 de ellas sobre las fallas 25–32: alcanza el
    mínimo que pide el enunciado.

  Título del PR:

  feat: 015 batching deshabilitado (falla 29)

  Descripción:

  ## Qué hace

  Implementa la spec [`015-batching`](specs/015-batching/spec.md) (falla 29).

  - `servidor.ts`: `allowBatchedHttpRequests: false` escrito explícitamente
  (antes dependía del valor por defecto de Apollo).
  - `seguridad.ts`:
    - traducción de «Operation batching disabled.» en `TRADUCCIONES`;
    - nuevo `ERRORES_DE_PETICION`, que convierte `OPERATION_RESOLUTION_FAILURE`
  en `BAD_REQUEST` con mensaje propio. Corrige un error de la 001: varias
  operaciones sin `operationName` respondían `INTERNAL_SERVER_ERROR` y
  ensuciaban el log.
  - Control `GQL-05` en `check:security`.
  - `SEGURIDAD-GRAPHQL.md`: falla 29. `USO-DE-IA.md`: entradas 6 y 7 (**revisar 
  y sumar mirada crítica del grupo**).

  ## TDD

  | Commit | Estado |
  |---|---|
  | `test: 015 batching (rojo)` | Fallan CA-1, CA-3, CA-5 y GQL-05 |
  | `feat: 015 batching (verde)` | `test:seguridad` 48/48 (+1 todo), `npm test`
  59/59, `check:security` 42/42 |

  El conteo de pedidos de CA-2 queda como `test.todo` hasta la spec 004 (plan.md
  D3).

  ## Verificación manual (Docker)

  - Arreglo de 2 operaciones → 400, `BAD_REQUEST`, mensaje en castellano
  - `query A … query B …` sin `operationName` → 400, `BAD_REQUEST`, sin error en
  el log
  - Con `operationName: "A"` → 200, solo A

  🤖 Generated with [Claude Code](https://claude.com/claude-code)

  Para abrirlo, subí la rama con git push -u origin feature/015-batching-impl y
  abrí el PR hacia dev.

  La siguiente es la 017 (sugerencias y mensajes que repiten la entrada).
  Reorganiza formatError según el entorno y se apoya en TRADUCCIONES y
  ERRORES_DE_PETICION, así que conviene que este PR entre antes. Si querés, la
  arranco ya sobre esta rama.

✻ Worked for 3m 15s · done 4:00 PM

※ recap: Estamos corrigiendo las fallas de seguridad GraphQL de la Fase 3: la 011 y la 013 ya están en dev, y la 015 (batching) está lista en su rama, sin push. Lo siguiente es que subas esa rama y abras el PR; después sigo con la 017.

