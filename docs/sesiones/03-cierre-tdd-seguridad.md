# Sesión 03 · Cierre: E2E, front admin y seguridad (specs 022, 021 y falla 28)

> Sesión de Claude Code (Opus 5.5) del 16/12/2026, exportada con `/export`.
>
> **Qué muestra**:
>
> - **TDD**: la corrección de la 022 (la E2E no arrancaba en Windows y el recorrido de la barista
>   faltaba) y la spec 021 (panel admin sobre GraphQL), cada una con `spec:` → test en rojo →
>   código en verde. Después, la 022 CA-10 sobre el build de producción del menú de mesa.
> - **Seguridad**: la observación real de la falla 28 (consulta anidada de 6 121 objetos antes del
>   límite de costo, `TOO_MANY_REQUESTS` y 0 consultas SQL después), CSRF y autorización por rol en
>   el panel, y la única ruta REST que queda (subida de imágenes).
> - **Mediciones**: `REST-VS-GRAPHQL.md` con DevTools, repetidas con la misma base que REST.
> - **Errores del agente** (entradas 17 a 23 de `USO-DE-IA.md`): el test de la 021 que dejaba al
>   mozo con otro rol, la primera evidencia de la falla 28 tomada en un commit equivocado, el commit
>   de spec sin el plan y el test laxo del menú de mesa que escondía un pedido doble.

---

 ▐▛███▛█   Claude Code v2.1.348
▝▜██████▀  Opus 5.5 · Claude Pro
 ▝▝   ▝▝   ~\Desktop\Practicos Programacion 4\TP_Final\cafeteria-origen


[…]

  Ran 8 shell commands (ctrl+o to expand)

● Los E2E de la barista (e2e/barra.spec.ts) están todos como test.fixme con
  expect(true), así que el recorrido que exige el PDF no está implementado; lo
  agrego a la lista y corro la línea base de tests antes de tocar nada. 
  · summary

  Ran 1 shell command (ctrl+o to expand)

● Bash(npm run typecheck 2>&1 | grep -v "npm
      notice" | tail -3; npm run check:security…)
  ⎿  > cafeteria-origen@1.0.0 typecheck
     > tsc --noEmit
     … +11 lines (ctrl+o to expand)
  ⎿  Created test-results\.last-run.json +4
      1 +{                                                               
      2 +  "status": "failed",                                           
      3 +  "failedTests": []                                             
      4 +}                                                               
     […]

● La E2E no arranca en Windows porque el script usa NODE_ENV=test node …
  (sintaxis Unix). Pruebo indicándole a npm que use Git Bash, sin tocar el repo.

● Bash(which bash; export
      npm_config_script_shell="$(cygpath -w "$(which bash)")"; npx…)
  ⎿  /usr/bin/bash

       7) [chromium] › e2e\sitio.spec.ts:75:1 › 019 CA-14: reseña con <b>ho
     … +26 lines (ctrl+o to expand)
  ⎿  Updated test-results\.last-run.json +9 -1
       1  {
       2    "status": "failed",
       3 -  "failedTests": []                                            
       3 +  "failedTests": [                                             
       4 +    "cc519a5ddd5b11240f5a-7fe61502c99c77af95a8",               
       5 +    "cc519a5ddd5b11240f5a-ebd3883fcdc2085eebd0",               
       6 +    "cc519a5ddd5b11240f5a-921b9c6f8d7baf7a7dc6",               
       7 +    "cc519a5ddd5b11240f5a-d8217b5c3c1fb5da26f4",               
       8 +    "58fe6fe8685d136c06e4-8e5fb0b516bcf3eba3f9",               
       9 +    "58fe6fe8685d136c06e4-ecc2d9c714bc21672e55",               
      10 +    "58fe6fe8685d136c06e4-9fd318c7346fbc804c8e"                
      11 +  ]                                                            
      12  }
         \ No newline at end of file
  ⎿  Created test-results\pedido-cliente-CA-4-client-5191a-k-con-total-y-ca
     rrito-vacío-chromium\error-context.md +24
       1 +# Instructions                                                 
       2 +                                                               
       3 +- Following Playwright test failed.                            
       4 +- Explain why, be concise, respect Playwright best practices.  
       5 +- Provide a snippet of code with the fix, if possible.         
       6 +                                                               
       7 +# Test info                                                    
       8 +                                                               
       9 +- Name: pedido-cliente.spec.ts >> CA-4: cliente envía pedido en
         + mesa 4 → feedback con total y carrito vacío                   
      10 +- Location: e2e\pedido-cliente.spec.ts:26:1                    
      11 +                                                               
      12 +# Error details                                                
      13 +                                                               
      14 +```                                                            
      15 +Error: browserType.launch: Executable doesn't exist at C:\Users
         +\<usuario>\AppData\Local\ms-playwright\chromium_headless_shell-1255
         +\chrome-headless-shell-win64\chrome-headless-shell.exe         
      16 +╔════════════════════════════════════════════════════════════╗ 
      17 +║ Looks like Playwright was just installed or updated.       ║ 
      18 +║ Please run the following command to download new browsers: ║ 
      19 +║                                                            ║ 
      20 +║     npx playwright install                                 ║ 
      21 +║                                                            ║ 
      22 +║ <3 Playwright Team                                         ║ 
      23 +╚════════════════════════════════════════════════════════════╝ 
      24 +```                                                            
         \ No newline at end of file
  ⎿  Created test-results\pedido-cliente-CA-5-exacta-71e71-Pedido-valores-e
     n-variables-chromium\error-context.md +24
       1 +# Instructions                                                 
       2 +                                                               
       3 +- Following Playwright test failed.                            
       4 +- Explain why, be concise, respect Playwright best practices.  
       5 +- Provide a snippet of code with the fix, if possible.         
       6 +                                                               
       7 +# Test info                                                    
       8 +                                                               
       9 +- Name: pedido-cliente.spec.ts >> CA-5: exactamente un POST /gr
         +aphql con CrearPedido, valores en variables                    
      10 +- Location: e2e\pedido-cliente.spec.ts:58:1                    
      11 +                                                               
      12 +# Error details                                                
      13 +                                                               
      14 +```                                                            
      15 +Error: browserType.launch: Executable doesn't exist at C:\Users
         +\<usuario>\AppData\Local\ms-playwright\chromium_headless_shell-1255
         +\chrome-headless-shell-win64\chrome-headless-shell.exe         
      16 +╔════════════════════════════════════════════════════════════╗ 
      17 +║ Looks like Playwright was just installed or updated.       ║ 
      18 +║ Please run the following command to download new browsers: ║ 
      19 +║                                                            ║ 
      20 +║     npx playwright install                                 ║ 
      21 +║                                                            ║ 
      22 +║ <3 Playwright Team                                         ║ 
      23 +╚════════════════════════════════════════════════════════════╝ 
      24 +```                                                            
         \ No newline at end of file
  ⎿  Created test-results\pedido-cliente-CA-6-el-cat-380fd-atalogoSitio-sin
     -gramosCafe-chromium\error-context.md +24
       1 +# Instructions                                                 
       2 +                                                               
       3 +- Following Playwright test failed.                            
       4 +- Explain why, be concise, respect Playwright best practices.  
       5 +- Provide a snippet of code with the fix, if possible.         
       6 +                                                               
       7 +# Test info                                                    
       8 +                                                               
       9 +- Name: pedido-cliente.spec.ts >> CA-6: el catálogo llega en un
         + POST /graphql (CatalogoSitio) sin gramosCafe                  
      10 +- Location: e2e\pedido-cliente.spec.ts:100:1                   
      11 +                                                               
      12 +# Error details                                                
      13 +                                                               
      14 +```                                                            
      15 +Error: browserType.launch: Executable doesn't exist at C:\Users
         +\<usuario>\AppData\Local\ms-playwright\chromium_headless_shell-1255
         +\chrome-headless-shell-win64\chrome-headless-shell.exe         
      16 +╔════════════════════════════════════════════════════════════╗ 
      17 +║ Looks like Playwright was just installed or updated.       ║ 
      18 +║ Please run the following command to download new browsers: ║ 
      19 +║                                                            ║ 
      20 +║     npx playwright install                                 ║ 
      21 +║                                                            ║ 
      22 +║ <3 Playwright Team                                         ║ 
      23 +╚════════════════════════════════════════════════════════════╝ 
      24 +```                                                            
         \ No newline at end of file
  ⎿  Created test-results\pedido-cliente-019-CA-12-c-71ed7-ito-no-se-envía-
     CrearPedido-chromium\error-context.md +24
       1 +# Instructions                                                 
       2 +                                                               
       3 +- Following Playwright test failed.                            
       4 +- Explain why, be concise, respect Playwright best practices.  
       5 +- Provide a snippet of code with the fix, if possible.         
       6 +                                                               
       7 +# Test info                                                    
       8 +                                                               
       9 +- Name: pedido-cliente.spec.ts >> 019 CA-12: carrito vacío desp
         +ués de enviar; sin carrito no se envía CrearPedido             
      10 +- Location: e2e\pedido-cliente.spec.ts:118:1                   
      11 +                                                               
      12 +# Error details                                                
      13 +                                                               
      14 +```                                                            
      15 +Error: browserType.launch: Executable doesn't exist at C:\Users
         +\<usuario>\AppData\Local\ms-playwright\chromium_headless_shell-1255
         +\chrome-headless-shell-win64\chrome-headless-shell.exe         
      16 +╔════════════════════════════════════════════════════════════╗ 
      17 +║ Looks like Playwright was just installed or updated.       ║ 
      18 +║ Please run the following command to download new browsers: ║ 
      19 +║                                                            ║ 
      20 +║     npx playwright install                                 ║ 
      21 +║                                                            ║ 
      22 +║ <3 Playwright Team                                         ║ 
      23 +╚════════════════════════════════════════════════════════════╝ 
      24 +```                                                            
         \ No newline at end of file
  ⎿  … +3 files changed
     test-results\sitio-019-CA-11-mesa-inexi-88ba4-sage-carrito-conserva-ít
     ems-chromium\error-context.md
     test-results\sitio-019-CA-13-anónimo-ve-ba889-login-fallido-mismo-mens
     aje-chromium\error-context.md
     test-results\sitio-019-CA-14-reseña-con-ce9e0-elemento-b-en-lista-rese
     nas-chromium\error-context.md
  ⎿  (timeout 10m)

● El servidor E2E levanta con Git Bash. Falta el navegador de Playwright en esta
  máquina, así que instalo Chromium; es lo que pide el propio mensaje de error.

● Bash(npx playwright install chromium 2>&1 | tail
      -3; export npm_config_script_shell="…)
  ⎿  |■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■
     ■■■        |  90% of 123.8 MiB
     |■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■
     … +19 lines (ctrl+o to expand)
  ⎿  Updated test-results\.last-run.json -2
       4      "cc519a5ddd5b11240f5a-7fe61502c99c77af95a8",
       5      "cc519a5ddd5b11240f5a-ebd3883fcdc2085eebd0",
       6      "cc519a5ddd5b11240f5a-921b9c6f8d7baf7a7dc6",
     […]

● Con el navegador instalado, 5 E2E fallan en dev tal como está. Veo por qué.

  Ran 2 shell commands (ctrl+o to expand)

● Encontré cinco problemas en la E2E de la 022, que figura como "verde" pero
  tiene fallas: CA-4 compara con un espacio común y la app usa uno no separable,
  CA-5 y CA-6 fallan porque graphql.js no envía operationName, 019 CA-13 le
  falta await, 019 CA-14 usa una contraseña fija por falta de
  SEED_CLIENTE_PASSWORD, y los CA-7 y CA-8 de la barista son test.fixme sin
  recorrido real. Necesito que decidas cómo seguir, porque AGENTS.md me obliga a
  frenar cuando un test está mal. · summary

[…]

● Bien. Orden: primero la rama fix/022-e2e, porque la E2E de la barista también
  sirve para la 021; después feature/021-front-admin y al final docs/cierre. Leo
  la spec 022 completa.

  Ran 3 shell commands (ctrl+o to expand)

● Hay un conflicto entre las specs 019 y 022 sobre el body de la petición. Para
  no romper la 019, resuelvo identificando la operación por el nombre de la
  query; leo los tests completos antes de escribir. · summary

  Ran 3 shell commands (ctrl+o to expand)

● Creo la rama y hago el primer commit: la corrección de la spec 022.

  Read 1 file, ran 1 shell command (ctrl+o to expand)

● Update(specs\022-e2e\spec.md)
  ⎿  Added 4 lines, removed 1 line
      45 
      46  - **CA-1**: **Dado** un clon limpio con `npm ci` y el navegador
           de Playwright instalado, **cuando** se
      47    ejecuta `npm run test:e2e`, **entonces** Playwright levanta e
          l servidor con `NODE_ENV=test`,
      48 -  `GET /api/salud` responde 200 y la suite corre sin ningún con
         -tenedor.                                                       
      48 +  `GET /api/salud` responde 200 y la suite corre sin ningún con
         +tenedor. Vale en Linux, macOS y                                
      49 +  Windows: el comando del servidor no puede depender de la sint
         +axis `VAR=valor comando` de sh                                 
      50 +  (`NODE_ENV` lo fija el `env` del `webServer`). *(Corregido el
         + 16/12: en Windows el script                                   
      51 +  `e2e:servidor` no arrancaba.)*                               
      52  - **CA-2**: **Dado** un test que creó un pedido, **cuando** emp
          ieza el siguiente test, **entonces** la
      53    cola de la barra está vacía y el catálogo tiene los 20 produc
          tos sembrados.
      54  - **CA-3**: **Dado** el script del servidor E2E, **cuando** se
          lo ejecuta con `NODE_ENV` distinto de

● Update(specs\022-e2e\spec.md)
  ⎿  Added 10 lines, removed 5 lines
      62  - **CA-4**: **Dado** el sitio en `/`, **cuando** el cliente agr
          ega dos veces «Espresso Mediano
      63    Colombia» y una vez «Muffin de chocolate», escribe la mesa 4
          y envía, **entonces**
      64    `#pedido-feedback` muestra «¡Pedido #N recibido! Total $ 17.2
          20,00. Te atendemos en la mesa 4.»
      65 -  (con el formato de moneda `es-AR`) y el carrito queda vacío (
         -cubre **019 CA-12**).                                          
      65 +  (con el formato de moneda `es-AR`, que separa `$` del número 
         +con un espacio no separable, U+00A0;                           
      66 +  el test lo acepta como espacio) y el carrito queda vacío (cub
         +re **019 CA-12**).                                             
      67  - **CA-5**: **Dado** el envío de CA-4, **cuando** se observan l
          as peticiones, **entonces** hay
      67 -  **exactamente un** `POST /graphql` con `operationName = Crear
         -Pedido`, la mesa y los ítems viajan en                         
      68 -  `variables` (`mesaId: 4`, `productoId: "5"` × 2 y `"19"` × 1)
         - y el texto de la operación no contiene                        
      69 -  ninguno de esos valores.                                     
      68 +  **exactamente un** `POST /graphql` cuya operación se llama `C
         +rearPedido`, la mesa y los ítems viajan                        
     […]

● Update(specs\022-e2e\spec.md)
  ⎿  Added 5 lines
      189  ## Supuestos
      190 
      191  - La 020 está mergeada antes de implementar esta spec (las His
           torias 3 y 5 la necesitan).
      192 +- Las contraseñas de prueba viven **una sola vez** en `e2e/cre
          +denciales.ts`: la configuración de                            
      193 +  Playwright las pasa al servidor (`SEED_*_PASSWORD`) y los te
          +sts las leen del mismo módulo. El                             
      194 +  proceso de los tests no recibe el `env` del `webServer`, así
          + que no puede leerlas de                                      
      195 +  `process.env`. *(Agregado el 16/12: 019 CA-13 y CA-14 inicia
          +ban sesión con una contraseña que no                          
      196 +  era la sembrada.)*                                          
      197  - La barista inicia sesión desde el formulario del sitio (`ind
           ex.html`, ya en GraphQL por la 019): la
      198    cookie de sesión es del sitio y sirve para `barra.html`. Así
            los E2E no dependen de la 021 (panel
      199    admin).

● Ahora el plan (D2 y D3) y las tareas de la 022.

● Bash(python - <<'EOF'
      import io…)
  ⎿  no se encontr� Python; ejecutar sin argumentos para instalar desde el
     Microsoft Store o deshabilitar este acceso directo desde Configuraci�n
      > Aplicaciones > Configuraci�n avanzada de aplicaciones > Alias de ej
     … +4 lines (ctrl+o to expand)
  ⎿  Updated specs\022-e2e\tasks.md +14
      39  | CA-7, CA-8, 020 CA-3 a CA-8 | e2e/barra.spec.ts | T010 (y la
          020) |
      40  | 019 CA-11, CA-13, CA-14 | e2e/sitio.spec.ts | T010 (y la 019)
     […]
● No hay Python en esta máquina, así que el cambio al plan.md no se aplicó. Lo
  hago con Edit y corrijo el commit, que es local y todavía no se compartió.

  Read 1 file (ctrl+o to expand)

● Update(specs\022-e2e\plan.md)
  ⎿  Added 3 lines, removed 1 line
      71  ```
      72 
      73  Las contraseñas viven en un módulo `e2e/credenciales.ts` que im
          portan la config y los tests, para no
      74 -repetirlas.                                                    
      74 +repetirlas. El script `e2e:servidor` es `node --import tsx scri
         +pts/servidor-e2e.ts`, sin prefijo                              
      75 +`NODE_ENV=test`: ese prefijo es sintaxis de sh y no corre en Wi
         +ndows; `NODE_ENV` llega por el `env`                           
      76 +del `webServer` (corrección del 16/12, CA-1).                  
      77 
      78  **D3 · Helpers** (`e2e/helpers.ts`):
      79 

● Update(specs\022-e2e\plan.md)
  ⎿  Added 3 lines, removed 1 line
      84    en `test.beforeEach`.
      85  - `iniciarSesion(page, usuario)`: completa `#form-login` del si
          tio y espera «Hola, …».
      86  - `capturarOperaciones(page)`: escucha `request` y guarda `{ op
          erationName, query, variables }` de cada
      87 -  `POST /graphql` (CA-5, CA-6, CA-7, 020 CA-3, 020 CA-8, CA-10)
         -.                                                              
      87 +  `POST /graphql` (CA-5, CA-6, CA-7, 020 CA-3, 020 CA-8, CA-10)
         +. `operationName` se toma del texto de                         
      88 +  la query (`query|mutation Nombre`), porque `consultar` (019 C
         +A-1) manda solo `{ query, variables }`                         
      89 +  (corrección del 16/12).                                      
      90 
      91  **D4 · Dos contextos en CA-7.** `browser.newContext()` para la
          barista: cookies separadas de las del
      92  cliente, como dos dispositivos.

  Ran 1 shell command (ctrl+o to expand)

● Ahora los tests (commit en rojo). Primero las credenciales y los helpers.

● Write(e2e\credenciales.ts)
  ⎿  Added 25 lines, removed 9 lines
       3   *
       4   * Solo valen para la base PGlite en memoria que levanta el ser
          vidor E2E;
       5   * nunca son las de Docker ni se documentan como credenciales r
          eales.
       6 + *                                                             
       7 + * Única fuente: `playwright.config.ts` las pasa al servidor co
         +mo                                                             
       8 + * SEED_*_PASSWORD y los tests las leen de acá. El proceso de l
         +os tests no                                                    
       9 + * recibe el `env` del webServer, así que no puede leerlas de p
         +rocess.env.                                                    
      10   */
       7 -export const CREDENCIALES_E2E = {                              
       8 -  admin: { username: 'admin', password: 'SEED_ADMIN_PASSWORD' }
         -,                                                              
       9 -  valentina: { username: 'valentina', password: 'SEED_VALENTINA
         -_PASSWORD' },                                                  
      10 -  barista: { username: 'barista', password: 'SEED_BARISTA_PASSW
         -ORD' },                                                        
      11 -  mozo: { username: 'mozo', password: 'SEED_MOZO_PASSWORD' },  
     […]

● Bash(cat > playwright.config.ts <<'EOF'
      import { defineConfig, devices } from '@playw…)
  ⎿  warning: in the working copy of 'e2e/credenciales.ts', LF will be repl
     aced by CRLF the next time Git touches it
     warning: in the working copy of 'playwright.config.ts', LF will be rep
     … +4 lines (ctrl+o to expand)
  ⎿  Updated playwright.config.ts +3 -5
      1  import { defineConfig, devices } from '@playwright/test';
      2 
      3 +import { envSemillas } from './e2e/credenciales';               
     […]

● Ahora los helpers: el nombre de la operación se toma del texto de la query y
  iniciarSesion usa las credenciales.

  Ran 1 shell command (ctrl+o to expand)

● El archivo tiene finales de línea CRLF; uso el Edit tool.

  Read 1 file (ctrl+o to expand)

● Update(e2e\helpers.ts)
  ⎿  Added 3 lines, removed 7 lines
      58 
      59  /**
      60   * Inicia sesión en el sitio completando #form-login y esperand
          o «Hola, …».
      61 - * Devuelve true si el login fue exitoso.                      
      61 + * La contraseña sale de e2e/credenciales.ts (la misma que se s
         +embró).                                                        
      62   */
      63 -export async function iniciarSesion(                           
      64 -  page: Page,                                                  
      65 -  usuario: string,                                             
      66 -  password: string                                             
      67 -): Promise<boolean> {                                          
      63 +export async function iniciarSesion(page: Page, usuario: Usuari
         +oE2E): Promise<boolean> {                                      
      64    await page.goto('/');
      65    await page.fill('#login-usuario', usuario);
      70 -  await page.fill('#login-contrasena', password);              
      66 +  await page.fill('#login-contrasena', passwordDe(usuario));   
      67    await page.click('#form-login button[type="submit"]');
      68 
     […]

● Update(e2e\helpers.ts)
  ⎿  Added 8 lines, removed 1 line
      75    return true;
      76  }
      77 
      78 +/** Nombre de la operación según su texto: `query Nombre` o `mu
         +tation Nombre`. */                                             
      79 +export function nombreDeOperacion(query: string | null): string
         + | null {                                                      
      80 +  const coincidencia = /^\s*(?:query|mutation)\s+([A-Za-z_][A-Z
         +a-z0-9_]*)/.exec(query ?? '');                                 
      81 +  return coincidencia?.[1] ?? null;                            
      82 +}                                                              
      83 +                                                               
      84  /**
      85   * Captura todas las peticiones POST /graphql realizadas por la
           página.
      80 - * Devuelve un array de { operationName, query, variables }.   
      86 + * Devuelve un array de { operationName, query, variables }. El
         + front                                                         
      87 + * (019 CA-1) manda solo { query, variables }: el nombre se lee
         + de la query.                                                  
      88   */
     […]

● Update(e2e\helpers.ts)
  ⎿  Added 1 line, removed 1 line
      104        try {
      105          const cuerpo = JSON.parse(postData);
      106          operaciones.push({
      107 -          operationName: cuerpo.operationName ?? null,        
      107 +          operationName: cuerpo.operationName ?? nombreDeOpera
          +cion(cuerpo.query ?? null),                                   
      108            query: cuerpo.query ?? null,
      109            variables: cuerpo.variables ?? null,
      110          });

● Update(e2e\helpers.ts)
  ⎿  Added 2 lines
       8 
       9  import type { APIRequestContext, APIResponse, Page } from '@pla
          ywright/test';
      10 
      11 +import { passwordDe, type UsuarioE2E } from './credenciales';  
      12 +                                                               
      13  const ENDPOINT = '/graphql';
      14 
      15  /**

● Ahora los arreglos puntuales en pedido-cliente.spec.ts y sitio.spec.ts.

● Update(e2e\pedido-cliente.spec.ts)
  ⎿  Added 3 lines, removed 2 lines
      45    await page.fill('#pedido-mesa', '4');
      46    await page.click('#form-pedido button[type="submit"]');
      47 
      48 -  // Feedback con el total ($ 17.220,00 = 2 × 7360 + 2500) y la
         - mesa                                                          
      48 +  // Feedback con el total ($ 17.220,00 = 2 × 7360 + 2500) y la
         + mesa.                                                         
      49 +  // es-AR separa «$» del número con U+00A0: \s lo acepta.     
      50    const feedback = page.locator('#pedido-feedback');
      51    await expect(feedback).toHaveText(
      51 -    /¡Pedido #\d+ recibido! Total \$ 17\.220,00\. Te atendemos 
         -en la mesa 4\./                                                
      52 +    /¡Pedido #\d+ recibido! Total \$\s17\.220,00\. Te atendemos
         + en la mesa 4\./                                               
      53    );
      54 
      55    // El carrito queda vacío

● Update(e2e\pedido-cliente.spec.ts)
  ⎿  Added 3 lines, removed 1 line
      120    page,
      121    request,
      122  }) => {
      123 +  // Se escucha desde antes de cargar la página: así se ve si 
          +se envió algo.                                                
      124 +  const operaciones = capturarOperaciones(page);              
      125 +                                                              
      126    // Con carrito vacío, al intentar enviar se muestra «Agregá 
           al menos un producto.»
      127    await page.goto('/');
      128    await page.fill('#pedido-mesa', '4');
     ...
      132    await expect(feedback).toHaveText('Agregá al menos un produc
           to.');
      133 
      134    // No se envió CrearPedido
      132 -  const operaciones = capturarOperaciones(page);              
      135    const crears = operaciones.filter((o) => o.operationName ===
            'CrearPedido');
      136    expect(crears).toHaveLength(0);
      137  });

  Ran 1 shell command (ctrl+o to expand)

● Leave unused imports alone. Now sitio.spec.ts:

● Update(e2e\sitio.spec.ts)
  ⎿  Added 1 line, removed 1 line
      48    await page.fill('#login-contrasena', 'cualquiera');
      49    await page.click('#form-login button[type="submit"]');
      50    await page.waitForTimeout(500);
      51 -  const mensajeUsuarioInexistente = page.locator('#login-feedba
         -ck').textContent();                                            
      51 +  const mensajeUsuarioInexistente = await page.locator('#login-
         +feedback').textContent();                                      
      52 
      53    // Intenta login fallido con contraseña incorrecta
      54    await page.fill('#login-usuario', 'cliente');

● Update(e2e\sitio.spec.ts)
  ⎿  Added 4 lines, removed 3 lines
      55    await page.fill('#login-contrasena', 'contraseña-equivocada')
          ;
      56    await page.click('#form-login button[type="submit"]');
      57    await page.waitForTimeout(500);
      58 -  const mensajeContrasenaIncorrecta = page.locator('#login-feed
         -back').textContent();                                          
      58 +  const mensajeContrasenaIncorrecta = await page.locator('#logi
         +n-feedback').textContent();                                    
      59 
      60 -  // El mismo mensaje para ambos casos                         
      60 +  // El mismo mensaje para ambos casos (y no vacío)            
      61 +  expect(mensajeUsuarioInexistente).toBeTruthy();              
      62    expect(mensajeUsuarioInexistente).toBe(mensajeContrasenaIncor
          recta);
      63 
      64    // Login correcto como cliente
      65    await page.fill('#login-usuario', 'cliente');
      65 -  await page.fill('#login-contrasena', process.env.SEED_CLIENTE
         -_PASSWORD ?? 'cliente');                                       
      66 +  await page.fill('#login-contrasena', passwordDe('cliente')); 
      67    await page.click('#form-login button[type="submit"]');
     […]

● Update(e2e\sitio.spec.ts)
  ⎿  Added 1 line, removed 1 line
      80 
      81    // Inicia sesión como cliente para poder dejar reseña
      82    await page.fill('#login-usuario', 'cliente');
      83 -  await page.fill('#login-contrasena', process.env.SEED_CLIENTE
         -_PASSWORD ?? 'cliente');                                       
      83 +  await page.fill('#login-contrasena', passwordDe('cliente')); 
      84    await page.click('#form-login button[type="submit"]');
      85 
      86    await page.waitForFunction(() => {

● Update(e2e\sitio.spec.ts)
  ⎿  Added 1 line
       5   */
       6 
       7  import { test, expect } from '@playwright/test';
       8 +import { passwordDe } from './credenciales';                   
       9  import { prepararBase } from './helpers';
      10 
      11  test.use({ storageState: { cookies: [], origins: [] } });

● Ahora el recorrido de la barista: reemplazo los test.fixme por tests reales.
  Antes reviso el mensaje de transición inválida y barra.html.
  Ran 1 shell command (ctrl+o to expand)

● Write(e2e\barra.spec.ts)
  ⎿  Added 190 lines, removed 45 lines
        2   * Spec 022 · Historia 3: la barista ve el pedido y lo pasa a
           LISTO (CA-7, CA-8).
        3   * Historia 5: tests de navegador heredados de la 020 (020 CA-
           3, CA-4, CA-7, CA-8).
        4   *
        5 - * NOTA: estos tests dependen de `barra.html` y `barra.js` (sp
          -ec 020, aún no                                                
        6 - * implementada en este repo). Se dejan con `test.fixme` para 
          -que no fallen                                                 
        7 - * hasta que la 020 se mergee. No se borran.                  
        5 + * El pedido siempre lo arma un cliente desde el sitio (FR-004
          +). Las únicas                                                 
        6 + * llamadas directas a la API son resetear/sembrar, la verific
          +ación de                                                      
        7 + * pedido(id) en CA-8 y el cambio de estado de otra barista en
          + 020 CA-7.                                                    
        8   */
        9 
       10  import { test, expect } from '@playwright/test';
       11 -import { prepararBase } from './helpers';                     
       11 +import type { APIRequestContext, Browser, Page } from '@playwr
     […]

● Bash(npm run typecheck 2>&1 | grep -v notice |
      tail -5; export npm_config_script_shel…)
  ⎿  > cafeteria-origen@1.0.0 typecheck
     > tsc --noEmit
     … +37 lines (ctrl+o to expand)
  ⎿  Updated test-results\.last-run.json +2 -5
       1  {
       2    "status": "failed",
       3    "failedTests": [
       4 -    "cc519a5ddd5b11240f5a-7fe61502c99c77af95a8",               
     […]

● Dos fallas distintas: en barra.js, cargarCola() borra el error de CA-7 antes
  de que se vea; en CA-8 el fallo está en mi test, que choca con la ruta
  retenida, y lo reescribiré con un solo route y un modo. · summary

● Update(e2e\barra.spec.ts)
  ⎿  Added 17 lines, removed 10 lines
      177    const operaciones = capturarOperaciones(page);
      178    const colas = () => operaciones.filter((o) => o.operationNam
           e === 'ColaBarra').length;
      179 
      180 +  // Una sola ruta para todo el test: deja pasar, retiene o co
          +rta /graphql.                                                 
      181 +  let modo: 'pasar' | 'retener' | 'abortar' = 'pasar';        
      182 +  let liberar: () => void = () => undefined;                  
      183 +  const retenida = new Promise<void>((resolve) => {           
      184 +    liberar = resolve;                                        
      185 +  });                                                         
      186 +  await page.route('**/graphql', async (route) => {           
      187 +    if (modo === 'abortar') return route.abort();             
      188 +    if (modo === 'retener') await retenida;                   
      189 +    return route.continue();                                  
      190 +  });                                                         
      191 +                                                              
      192    await page.goto('/barra.html');
      193    await expect(tarjeta(page, id)).toBeVisible();
      194    expect(colas()).toBe(1);
     ...
     […]

● Bash(export npm_config_script_shell="$(cygpath -w
      "$(which bash)")"; npx playwright t…)
  ⎿    ✓  1 [chromium] › e2e\barra.spec.ts:64:1 › CA-7: barista ve el pedid
     o en la cola y lo pasa a LISTO (otro contexto) (3.2s)
       ✓  2 [chromium] › e2e\barra.spec.ts:83:1 › CA-8: después de «Empezar
     … +16 lines (ctrl+o to expand)
  ⎿  Updated test-results\barra-020-CA-8-a-los-10-s--3e753-nsaje-y-se-conse
     rva-la-cola-chromium\error-context.md +48 -36
      12  # Error details
      13 
     […]

● Bash(export npm_config_script_shell="$(cygpath -w
      "$(which bash)")"; npx playwright t…)
  ⎿      Error: expect(received).toBe(expected) // Object.is equality

         Expected: 3
     … +12 lines (ctrl+o to expand)
  ⎿  Updated test-results\.last-run.json -1
      1  {
      2    "status": "failed",
      3    "failedTests": [
      4 -    "034d722829a48cbf643b-304a47253c8ec7f48af9",                
      4      "034d722829a48cbf643b-ba690a62f1cebc054761"
      5    ]
      6  }
        \ No newline at end of file
  ⎿  Updated test-results\barra-020-CA-8-a-los-10-s--3e753-nsaje-y-se-conse
     rva-la-cola-chromium\error-context.md +2 -2
      52            - heading "Pendientes" [level=2] [ref=f1e22]
      53            - article [ref=f1e23]:
      54              - generic [ref=f1e24]:
      55 -              - 'heading "Pedido #5" [level=3] [ref=f1e25]'    
      55 +              - 'heading "Pedido #1" [level=3] [ref=f1e25]'    
      56                - generic [ref=f1e26]: PENDIENTE
      57 -            - paragraph [ref=f1e27]: Mesa 4 · 06:36 p. m.      
      57 +            - paragraph [ref=f1e27]: Mesa 4 · 06:37 p. m.      
      58              - list [ref=f1e28]:
      59                - listitem [ref=f1e29]: 2 × Espresso Mediano Colo
          mbia
      60                - listitem [ref=f1e30]: 1 × Muffin de chocolate
  ⎿  Deleted test-results\barra-020-CA-7-pedido-movi-e3c42-a-no-se-borra-y-
     se-refresca-chromium\error-context.md -222
        1 -# Instructions                                                
        2 -                                                              
        3 -- Following Playwright test failed.                           
        4 -- Explain why, be concise, respect Playwright best practices. 
        5 -- Provide a snippet of code with the fix, if possible.        
        6 -                                                              
        7 -# Test info                                                   
        8 -                                                              
        9 -- Name: barra.spec.ts >> 020 CA-7: pedido movido a EN_PREPARAC
          -ION por otra sesión; al hacer clic en «Empezar» se muestra BAD
          -_USER_INPUT en #barra-feedback, la cola no se borra y se refre
          -sca                                                           
       10 -- Location: e2e\barra.spec.ts:134:1                           
       11 -                                                              
       12 -# Error details                                               
       13 -                                                              
       14 -```                                                           
       15 -Error: expect(locator).toHaveText(expected) failed            
       16 -                                                              
       17 -Locator: locator('#barra-feedback')                           
       18 -Expected pattern: /No se puede pasar un pedido/               
       19 -Received string:  ""                                          
       20 -Timeout: 5000ms                                               
       21 -                                                              
       22 -Call log:                                                     
       23 -  - Expect "toHaveText" locator('#barra-feedback') with timeou
          -t 5000ms                                                      
       24 -  - waiting for locator('#barra-feedback')                    
       25 -    14 × locator resolved to <p class="feedback" aria-live="po
          -lite" id="barra-feedback"></p>                                
       26 -       - unexpected value ""                                  
       27 -                                                              
       28 -```                                                           
       29 -                                                              
       30 -```yaml                                                       
       31 -- banner:                                                     
       32 -  - link "O Origen cola de la barra":                         
       33 -    - /url: /                                                 
       34 -    - text: O                                                 
       35 -    - strong: Origen                                          
       36 -    - text: cola de la barra                                  
       37 -  - navigation:                                               
       38 -    - link "Sitio":                                           
       39 -      - /url: /                                               
       40 -    - link "Panel":                                           
     … +183 lines (ctrl+o to expand)
  ⎿  (timeout 10m)

● El tick de los 10 s llega cuando la 2.ª ColaBarra todavía no respondió (la
  bandera cargando la frena bien). El test tiene que esperar que la respuesta
  termine antes de avanzar el reloj.

● Update(e2e\barra.spec.ts)
  ⎿  Added 5 lines
      176    await page.clock.install();
      177    const operaciones = capturarOperaciones(page);
      178    const colas = () => operaciones.filter((o) => o.operationNam
           e === 'ColaBarra').length;
      179 +  // Respuestas de ColaBarra ya terminadas (para no avanzar el
          + reloj con una en vuelo).                                     
      180 +  let terminadas = 0;                                         
      181 +  page.on('requestfinished', (req) => {                       
      182 +    if (req.url().endsWith('/graphql') && (req.postData() ?? '
          +').includes('ColaBarra')) terminadas++;                       
      183 +  });                                                         
      184 
      185    // Una sola ruta para todo el test: deja pasar, retiene o co
           rta /graphql.
      186    let modo: 'pasar' | 'retener' | 'abortar' = 'pasar';

● Update(e2e\barra.spec.ts)
  ⎿  Added 2 lines
      197    await page.goto('/barra.html');
      198    await expect(tarjeta(page, id)).toBeVisible();
      199    expect(colas()).toBe(1);
      200 +  await expect.poll(() => terminadas).toBe(1);                
      201 
      202    // A los 10 s se repite la consulta.
      203    await page.clock.runFor(10_000);
      204    await expect.poll(colas).toBe(2);
      205 +  await expect.poll(() => terminadas).toBe(2);                
      206    await expect(tarjeta(page, id)).toBeVisible();
      207 
      208    // Si la respuesta queda retenida, el siguiente tick no lanz
           a otra.

● Update(e2e\barra.spec.ts)
  ⎿  Added 1 line
      214    expect(colas()).toBe(3);
      215    modo = 'pasar';
      216    liberar();
      217 +  await expect.poll(() => terminadas).toBe(3);                
      218    await expect(tarjeta(page, id)).toBeVisible();
      219 
      220    // Si la consulta falla, se muestra el mensaje y la última c
           ola sigue visible.

● Bash(export npm_config_script_shell="$(cygpath -w
      "$(which bash)")"; npx playwright t…)
  ⎿    ✓  1 [chromium] › e2e\barra.spec.ts:104:1 › 020 CA-3: anónimo y clie
     nte que abren /barra.html ven «Iniciá sesión como barista o mozo» y no
      se envía ColaBarra (1.9s)
     … +12 lines (ctrl+o to expand)
  ⎿  Updated test-results\.last-run.json +1 -1
      1  {
      2    "status": "failed",
      3    "failedTests": [
     […]

● Queda en rojo solo lo que corresponde: 020 CA-7 (el bug de barra.js) y CA-1 en
  Windows (el script con sintaxis de sh). Hago el commit en rojo.

● Bash(sed -i 's/^- \[ \] T016/- [x] T016/; s/^- \[
      \] T017/- [x] T017/; s/^- \[ \] T01…)
  ⎿  warning: in the working copy of 'e2e/barra.spec.ts', LF will be replac
     ed by CRLF the next time Git touches it
     warning: in the working copy of 'e2e/credenciales.ts', LF will be repl
     … +6 lines (ctrl+o to expand)
  ⎿  Updated specs\022-e2e\tasks.md +45 -45
       1 ----                                                            
       2 -description: "Tareas de la spec 022 · Recorridos E2E con Playwr
         -ight"                                                          
     […]

  Ran 1 shell command (ctrl+o to expand)

● Ahora el verde: el script multiplataforma y el arreglo de barra.js (el aviso
  de error no se borra en el refresco que sigue a una mutación fallida).

● Bash(sed -i 's#"e2e:servidor": "NODE_ENV=test
      node --import tsx scripts/servidor-e2e.…)
  ⎿  16:    "e2e:servidor": "node --import tsx scripts/servidor-e2e.ts",
  ⎿  Updated package.json +1 -1
      13      "test:seguir-pedido": "vitest run --configLoader runner tes
          ts/graphql/seguir-pedido.test.ts",
      14      "test:seguridad": "vitest run --configLoader runner tests/s
          eguridad.test.ts tests/seguridad-login.test.ts tests/seguridad-
          fuerza-bruta.test.ts tests/graphql/seguridad-introspeccion.test
          .ts tests/graphql/seguridad-profundidad.test.ts tests/graphql/s
     […]

  Read 1 file, ran 1 shell command (ctrl+o to expand)

● Update(src\public\js\barra.js)
  ⎿  Added 7 lines, removed 2 lines
      167      colaEl.appendChild(renderSeccion('En preparación', enPrep)
           );
      168    }
      169 
      170 -  function cargarCola() {                                     
      170 +  /**                                                         
      171 +   * Trae la cola. Un refresco correcto borra el aviso anterio
          +r, salvo que                                                  
      172 +   * venga de avanzar un pedido (conservarAviso): ese aviso (é
          +xito o error de                                               
      173 +   * la mutación) tiene que quedar a la vista (020 CA-7).     
      174 +   */                                                         
      175 +  function cargarCola(conservarAviso) {                       
      176      if (cargando) return Promise.resolve();
      177      cargando = true;
      178      return consultar(COLA_BARRA)
      179        .then(function (data) {
      180          renderCola(data);
      176 -        limpiarFeedback();                                    
      181 +        if (conservarAviso !== true) limpiarFeedback();       
      182        })
     […]

● Update(src\public\js\barra.js)
  ⎿  Added 2 lines, removed 2 lines
      192      consultar(AVANZAR_PEDIDO, { id: id, estado: estado })
      193        .then(function () {
      194          mostrarOk('Pedido actualizado.');
      195 -        return cargarCola();                                  
      195 +        return cargarCola(true);                              
      196        })
      197        .catch(function (err) {
      198          mostrarError(err && err.message ? err.message : 'No se
            pudo cambiar el estado.');
      199 -        return cargarCola();                                  
      199 +        return cargarCola(true);                              
      200        })
      201        .then(function () { boton.disabled = false; });
      202    }

● Ahora la suite E2E completa sin el truco de Git Bash, para confirmar que
  arranca sola en Windows.

● Bash(unset npm_config_script_shell; npm run
      test:e2e 2>&1 | grep -E "✓|✘|passed|faile…)
  ⎿    ✓   1 [chromium] › e2e\barra.spec.ts:64:1 › CA-7: barista ve el pedi
     do en la cola y lo pasa a LISTO (otro contexto) (3.2s)
       ✓   2 [chromium] › e2e\barra.spec.ts:83:1 › CA-8: después de «Empeza
     … +36 lines (ctrl+o to expand)
  ⎿  Updated test-results\.last-run.json +2 -4
      1  {
      2 -  "status": "failed",                                           
      3 -  "failedTests": [                                              
     […]

● 16 de 16 en verde, sin Git Bash, y el archivo de la barista estable en 3
  repeticiones. Verifico que el menú de mesa siga pasando NODE_ENV y corro
  typecheck y npm test.

  Ran 1 shell command (ctrl+o to expand)

● Bash(sed -i 's/^- \[ \] T020/- [x] T020/'
      specs/022-e2e/tasks.md; git add package.jso…)
  ⎿  warning: in the working copy of 'package.json', LF will be replaced by
      CRLF the next time Git touches it
     warning: in the working copy of 'specs/022-e2e/tasks.md', LF will be r
     … +4 lines (ctrl+o to expand)
  ⎿  Updated specs\022-e2e\tasks.md +1 -1
      52  - [x] T018 Corregir CA-4 (U+00A0), 019 CA-12 (capturar antes de
           enviar), 019 CA-13 (`await`) y
      53    019 CA-14 (contraseña sembrada)
     […]
● La 022 queda cerrada en su rama (3 commits). Sigo con la 021. Para diseñarla
  reviso qué devuelve cada operación del panel y cómo llega la cookie CSRF.

  Ran 6 shell commands (ctrl+o to expand)

● Tengo lo que necesito; la carga del panel pasará de 10 peticiones REST a una
  sola operación PanelAdmin, que es justo lo que mediremos, y la rama saldrá de
  fix/022-e2e para reutilizar sus helpers. · summary

  Ran 1 shell command (ctrl+o to expand)

● Ahora escribo la spec 021.

● Write(specs\021-front-admin\spec.md)
  ⎿  Wrote 199 lines to specs\021-front-admin\spec.md
      1 # Especificación: 021 · Panel de administración sobre GraphQL (`a
        dmin.html`)
      2 
      3 **Rama**: `feature/021-front-admin`
      4 
      5 **Creada**: 2026-12-16
      6 
      7 **Estado**: Borrador (pendiente de aprobación del grupo en PR)
      8 
[…]
     … +190 lines (ctrl+o to expand)

● Write(specs\021-front-admin\plan.md)
  ⎿  Wrote 81 lines to specs\021-front-admin\plan.md
      1 # Plan de implementación: 021 · Panel de administración sobre Gra
        phQL
      2 
      3 **Rama**: `feature/021-front-admin` | **Fecha**: 2026-12-16 | **S
        pec**: [spec.md](./spec.md)
      4 
      5 ## Resumen
      6 
      7 Se reescribe `admin.js` sobre `consultar` (019) y se agrega `subi
        rImagen` a `graphql.js` para la
     … +74 lines (ctrl+o to expand)

● Write(specs\021-front-admin\tasks.md)
  ⎿  Wrote 44 lines to specs\021-front-admin\tasks.md
       1 ---
       2 description: "Tareas de la spec 021 · Panel de administración so
         bre GraphQL"
       3 ---
       4 
       5 # Tareas: 021 · Panel de administración sobre GraphQL (`admin.ht
         ml`)
       6 
       7 Orden TDD: `test: 021 front admin (rojo)` y `feat: 021 front adm
         in (verde)`. `[P]` = en paralelo.
     … +37 lines (ctrl+o to expand)

[…]

● Write(tests\front-admin.test.ts)
  ⎿  Wrote 125 lines to tests\front-admin.test.ts
       1 import { readFileSync } from 'node:fs';
       2 import path from 'node:path';
       3 
       4 import { buildSchema, Kind, parse, validate, visit } from 'graph
         ql';
       5 import request from 'supertest';
       6 import { describe, expect, test } from 'vitest';
       7 
       8 import { app } from './helpers';
       9 
     … +116 lines (ctrl+o to expand)

● Write(tests\unit\subir-imagen.test.ts)
  ⎿  Wrote 122 lines to tests\unit\subir-imagen.test.ts
       1 import { readFileSync } from 'node:fs';
       2 import path from 'node:path';
       3 import vm from 'node:vm';
       4 
       5 import { describe, expect, test } from 'vitest';
       6 
       7 /**
       8  * Spec 021 · `window.subirImagen` en `public/js/graphql.js` (CA
         -14).
       9  *
     … +113 lines (ctrl+o to expand)

[…]

  Ran 1 shell command (ctrl+o to expand)

● Write(e2e\admin.spec.ts)
  ⎿  Wrote 258 lines to e2e\admin.spec.ts
      1 /**
      2  * Spec 021 · panel de administración sobre GraphQL (CA-4 a CA-13
         y CA-15).
      3  *
      4  * Login por admin.html; los pedidos los arma un cliente desde el
         sitio, en su
      5  * propio contexto (igual que barra.spec.ts).
      6  */
      7 
      8 import { test, expect } from '@playwright/test';
     … +250 lines (ctrl+o to expand)

● Dos filtros del test darían falsos positivos, porque las <option> de los
  selectores contienen «MOZO» y «PENDIENTE». Los ajusto antes de correr.

● Bash(node -e "
      const fs=require('fs');const p='e2e/admin.spec.ts';let s=fs.readFileSy…)
  ⎿  src/inicializar.ts:32:    username: 'valentina',
     src/inicializar.ts:44:    username: 'mozo',
     src/inicializar.ts:46:    rol: 'mozo',
     … +2 lines (ctrl+o to expand)
  ⎿  Updated e2e\admin.spec.ts +4 -2
      134    await abrirPestania(page, 'pedidos');
      135    const fila = filaDe(page, '#tabla-pedidos', id);
      136    await expect(fila).toContainText('Mesa 4');
     […]

● Bash(grep -n
      "mozo\$\|badge')).toHaveText('PENDIENTE')" e2e/admin.spec.ts | head; sed…)
  ⎿  137:  await expect(fila.locator('.badge')).toHaveText('PENDIENTE');
     171:  await expect(fila.locator('.badge')).toHaveText('PENDIENTE');
     1
     … +18 lines (ctrl+o to expand)
  ⎿  Updated package.json +1 -1
       8      "start": "node --import tsx src/server.ts",
       9      "dev": "node --import tsx --watch src/server.ts",
      10      "typecheck": "tsc --noEmit",
     […]

  Ran 1 shell command (ctrl+o to expand)

● Las 12 fallas vienen de admin.html (falta graphql.js), formularios viejos,
  fetch en admin.js y subirImagen inexistente; confirmo con un E2E que también
  falla. · summary

● Bash(npx playwright test e2e/admin.spec.ts -g
      "CA-4" 2>&1 | grep -E "✓|✘|passed|faile…)
  ⎿    ✘  1 [chromium] › e2e\admin.spec.ts:61:1 › CA-4: el admin inicia ses
     ión, la sesión sigue al recargar y «Cerrar sesión» vuelve al login; lo
     gin fallido con el mismo mensaje (7.5s)
     … +2 lines (ctrl+o to expand)
  ⎿  Updated test-results\.last-run.json +4 -2
      1  {
      2 -  "status": "passed",                                           
      3 -  "failedTests": []                                             
     […]

● Bash(sed -i 's/^- \[ \] T00\([1-6]\)/- [x]
      T00\1/' specs/021-front-admin/tasks.md; gi…)  ⎿  warning: in the working copy of 'package.json', LF will be replaced by
      CRLF the next time Git touches it
     warning: in the working copy of 'specs/021-front-admin/tasks.md', LF w
     … +8 lines (ctrl+o to expand)
  ⎿  Updated specs\021-front-admin\tasks.md +6 -6
       9 
      10  ## Fase 1: Tests en rojo
      11 
      12 -- [ ] T001 [P] [US1] `tests/front-admin.test.ts`: **CA-1** (`GE
     […]

● Ahora el verde. Primero subirImagen en graphql.js.

● Update(src\public\js\graphql.js)
  ⎿  Added 40 lines
       99      });
      100    }
      101 
      102 +  /**                                                         
      103 +   * Spec 021 (D1): la subida de imágenes del panel es la únic
          +a ruta REST que                                               
      104 +   * queda (POST /api/admin/imagenes). Vive acá para que este 
          +siga siendo el                                                
      105 +   * único archivo del front con fetch. Resuelve con { url } o
          + rechaza con                                                  
      106 +   * Error { message, code } como consultar.                  
      107 +   */                                                         
      108 +  function subirImagen(nombre, contenidoBase64) {             
      109 +    var headers = { 'Content-Type': 'application/json' };     
      110 +    var token = leerCookie('csrf');                           
      111 +    if (token) headers['X-CSRF-Token'] = token;               
      112 +                                                              
      113 +    var pedido = fetch('/api/admin/imagenes', {               
      114 +      method: 'POST',                                         
      115 +      credentials: 'same-origin',                             
      116 +      headers: headers,                                       
     […]

● Bash(sed -i 's/^\(   Es el ÚNICO archivo del
      front que hace fetch. Las pantallas llam…)
  ⎿   Test Files  2 passed (2)
           Tests  18 passed (18)
  ⎿  Updated src\public\js\graphql.js +40
       99      });
      100    }
      101 
      102 +  /**                                                         
      103 +   * Spec 021 (D1): la subida de imágenes del panel es la únic
     […]

  Read 1 file (ctrl+o to expand)

● Update(src\public\js\graphql.js)
  ⎿  Added 3 lines
      11       fuera del formato GraphQL ({ error }) o si falla la conexi
          ón.
      12     - Reenvía el token anti-CSRF de la cookie `csrf` en X-CSRF-T
          oken (doble
      13       envío del TP4). La cookie se lee en cada llamada: el login
           la renueva.
      14 +                                                               
      15 +   También expone window.subirImagen(nombre, contenidoBase64) p
         +ara la única                                                   
      16 +   ruta REST que queda, POST /api/admin/imagenes (spec 021).   
      17     ============================================================
          ================= */
      18  (function () {
      19    'use strict';

● Ahora admin.html.

● Write(src\public\admin.html)
  ⎿  Added 41 lines, removed 80 lines
      28      <!-- ============ LOGIN ============ -->
      29      <section class="card login-card" id="vista-login">
      30        <h1>Iniciar sesión</h1>
      31 -      <p class="muted">Acceso al panel de la cafetería.</p>    
      31 +      <p class="muted">Acceso del personal de la cafetería.</p>
      32        <form id="form-login" novalidate>
      33          <label class="field">
      34            <span>Usuario</span>
      35 -          <input type="text" id="login-usuario" name="username"
         - required placeholder="admin">                                 
      35 +          <input type="text" id="login-usuario" name="usuario" 
         +required placeholder="admin" autocomplete="username">          
      36          </label>
      37          <label class="field">
      38            <span>Contraseña</span>
      39 -          <input type="password" id="login-password" name="pass
         -word" required placeholder="••••••••">                         
      39 +          <input type="password" id="login-password" name="cont
         +rasena" required placeholder="••••••••" autocomplete="current-p
         +assword">                                                      
      40          </label>
     […]

● Ahora reescribo admin.js.

● Write(src\public\js\admin.js)
  ⎿  Added 286 lines, removed 368 lines
       1  /* ============================================================
          =================
       2 -   Cafetería Origen — lógica del panel de administración       
       2 +   Cafetería Origen — panel de administración (spec 021)       
       3 
       4 +   Habla con la API solo a través de graphql.js: consultar(oper
         +acion,                                                         
       5 +   variables) para GraphQL y subirImagen(nombre, base64) para l
         +a única ruta                                                   
       6 +   REST que queda. Las operaciones son constantes con nombre y 
         +los valores del                                                
       7 +   usuario viajan siempre en `variables`.                      
       8 +                                                               
       9     XSS: los datos de la API, del parámetro ?vista= y de los for
          mularios se
      10     insertan como TEXTO (textContent / createTextNode / createEl
          ement). No se
      11     construye HTML con valores que pueda controlar un usuario.
     ...
      13  (function () {
      14    'use strict';
     […]

  Ran 1 shell command (ctrl+o to expand)

[…]

  Read 1 file (ctrl+o to expand)

● Los 12 tests de Vitest de la 021 pasan. Falta la E2E del panel, que sigue
  corriendo; espero el aviso.

✻ Crunched for 22m 10s · done 6:48 PM

● Background command "npx vitest run --configLoader runner
  tests/front-admin.test.ts tests/unit/subir-imagen.test.ts 2>&1 | grep -E
  "×|Test Files|Tests |Expected|Received|\+ |- " | head -20; npx playwright test
  e2e/admin.spec.ts 2>&1 | grep -E "✓|✘|passed|failed|Error:|Expected|Received"
  | head -40" completed (exit code 0)

  Read 1 file (ctrl+o to expand)

● Las 13 E2E del panel pasan. Corro la verificación completa que pide AGENTS.md
  antes del commit en verde.

● Bash(npm run typecheck 2>&1 | grep -v notice |
      tail -2; npm run codegen >/dev/null 2>…)
  ⎿  > tsc --noEmit

     codegen: 1 cambios
     … +13 lines (ctrl+o to expand)
  ⎿  Updated test-results\.last-run.json +4 -2
      1  {
      2 -  "status": "passed",                                           
      3 -  "failedTests": []                                             
      2 +  "status": "failed",                                           
      3 +  "failedTests": [                                              
      4 +    "034d722829a48cbf643b-4e45e451ec3d42c1fc04"                 
      5 +  ]                                                             
      6  }
        \ No newline at end of file
  ⎿  Created test-results\barra-020-CA-4-el-mozo-ve--28db7-dmin-puede-avanz
     ar-estados»-chromium\error-context.md +245
        1 +# Instructions                                                
        2 +                                                              
        3 +- Following Playwright test failed.                           
        4 +- Explain why, be concise, respect Playwright best practices. 
        5 +- Provide a snippet of code with the fix, if possible.        
        6 +                                                              
        7 +# Test info                                                   
        8 +                                                              
        9 +- Name: barra.spec.ts >> 020 CA-4: el mozo ve la cola sin boto
          +nes de avance y con la leyenda «Solo barista o admin puede ava
          +nzar estados»                                                 
       10 +- Location: e2e\barra.spec.ts:120:1                           
       11 +                                                              
       12 +# Error details                                               
       13 +                                                              
       14 +```                                                           
       15 +Error: expect(locator).toContainText(expected) failed         
       16 +                                                              
       17 +Locator: locator('#cola')                                     
       18 +Expected substring: "Solo barista o admin puede avanzar estado
          +s"                                                            
       19 +Received string:    "PendientesPedido #7PENDIENTEMesa 4 · 06:5
          +1 p. m.2 × Espresso Mediano Colombia1 × Muffin de chocolateEmp
          +ezarEn preparaciónNo hay pedidos en esta sección."            
       20 +Timeout: 5000ms                                               
       21 +                                                              
       22 +Call log:                                                     
       23 +  - Expect "toContainText" locator('#cola') with timeout 5000m
          +s                                                             
       24 +  - waiting for locator('#cola')                              
       25 +    14 × locator resolved to <div id="cola" class="barra-cola"
          +>…</div>                                                      
       26 +       - unexpected value "PendientesPedido #7PENDIENTEMesa 4 
          +· 06:51 p. m.2 × Espresso Mediano Colombia1 × Muffin de chocol
          +ateEmpezarEn preparaciónNo hay pedidos en esta sección."      
       27 +                                                              
       28 +```                                                           
       29 +                                                              
       30 +```yaml                                                       
       31 +- heading "Pendientes" [level=2]                              
       32 +- article:                                                    
       33 +  - 'heading "Pedido #7" [level=3]'                           
       34 +  - text: PENDIENTE                                           
       35 +  - paragraph: Mesa 4 · 06:51 p. m.                           
       36 +  - list:                                                     
       37 +    - listitem: 2 × Espresso Mediano Colombia                 
       38 +    - listitem: 1 × Muffin de chocolate                       
       39 +  - button "Empezar"                                          
       40 +- heading "En preparación" [level=2]                          
     … +206 lines (ctrl+o to expand)
  ⎿  (timeout 10m)

● Hay tres cosas para revisar: una E2E falló en la corrida completa, codegen
  dejó un cambio y no vi el resumen de check:security.

  Ran 1 shell command (ctrl+o to expand)

● codegen no cambió nada real (solo finales de línea) y check:security dio
  52/52. Ahora reviso por qué falla la E2E 020 CA-4 (mozo), sospechando que el
  cambio de rol de CA-12 sobrevive al reseteo. · summary

● Bash(git checkout --
      src/graphql/generated/tipos.ts; cat src/graphql/resolvers/Test.t…)
  ⎿  import * as db from '../../db';
     import { inicializarBase } from '../../inicializar';
     import type { MutationResolvers } from '../generated/tipos';
     … +23 lines (ctrl+o to expand)
  ⎿  1 file changed (binary, mode only, too large, or hidden by a rule or 
     hook)
     src\graphql\generated\tipos.ts
  ⎿  (a git step in this command can move the working tree, so these may be
     […]

● Confirmé que resetear no restaura usuarios, así que mi test CA-12 dejó al mozo
  como BARISTA y rompió un test de la barra. Lo corrijo en un commit de test
  aparte con un afterEach que restaura el rol. · summary

  Read 1 file (ctrl+o to expand)

● Update(e2e\admin.spec.ts)
  ⎿  Added 27 lines
      17    await prepararBase(request);
      18  });
      19 
      20 +/**                                                            
      21 + * `resetear`/`sembrar` no restauran los roles de los usuarios:
         + si un test                                                    
      22 + * (CA-12) cambia el del mozo, los tests siguientes (barra.spec
         +.ts, 020 CA-4)                                                 
      23 + * lo verían como barista. Limpieza por la API, aunque el test 
         +falle.                                                         
      24 + */                                                            
      25 +test.afterEach(async ({ request }) => {                        
      26 +  await operacion(                                             
      27 +    request,                                                   
      28 +    'LoginLimpieza',                                           
      29 +    'mutation LoginLimpieza($usuario: String!, $contrasena: Str
         +ing!) { login(usuario: $usuario, contrasena: $contrasena) { rol
         + } }',                                                         
      30 +    { usuario: 'admin', contrasena: passwordDe('admin') }      
      31 +  );                                                           
      32 +  const data = (await operacion(request, 'UsuariosLimpieza', 'q
     […]

● Bash(sed -i "s/^import { capturarOperaciones,
      prepararBase } from '.\/helpers';/impor…)
  ⎿  warning: in the working copy of 'src/public/admin.html', LF will be re
     placed by CRLF the next time Git touches it
     warning: in the working copy of 'src/public/js/admin.js', LF will be r
     … +15 lines (ctrl+o to expand)
  ⎿  Updated e2e\admin.spec.ts +1 -1
  ⎿  Updated src\public\js\graphql.js +146 -146
  ⎿  Updated src\public\admin.html +176 -176
  ⎿  Updated test-results\.last-run.json +1 -1
     […]

● Con el código sin aplicar, el test sigue en rojo, así que el cambio no ablanda
  nada. Hago el commit del test aparte.

● Bash(git add e2e/admin.spec.ts; git commit -q -m
      "test: 021 restaurar el rol del mozo…)
  ⎿  warning: in the working copy of 'e2e/admin.spec.ts', LF will be replac
     ed by CRLF the next time Git touches it
       29 passed (1.2m)
  ⎿  Updated test-results\.last-run.json +2 -4
      1  {
      2 -  "status": "failed",                                           
      3 -  "failedTests": [                                              
      4 -    "d4043a9dd1ab94463227-0cf0bd114d0c4e9ab5d9"                 
     […]
● E2E completa: 29 de 29 en verde. Commit del verde de la 021.

● Bash(sed -i 's/^- \[ \] T0\(07\|08\|09\|10\)/-
      [x] T0\1/' specs/021-front-admin/tasks…)
  ⎿  warning: in the working copy of 'specs/021-front-admin/tasks.md', LF w
     ill be replaced by CRLF the next time Git touches it
     7f87c3e feat: 021 front admin (verde)
     … +7 lines (ctrl+o to expand)
  ⎿  Updated specs\021-front-admin\tasks.md +4 -4
      22 
      23  ## Fase 2: Implementación en verde
      24 
     […]

● La 021 queda cerrada: graphql.js es el único archivo del front con fetch. Paso
  a la rama de documentación, apilada sobre la 021. Leo el formato de las
  reflexiones y de la bitácora.

  Ran 2 shell commands (ctrl+o to expand)

● Para la reflexión de la falla 28 necesito ver el "antes" real, así que voy a
  levantar el commit del rojo de la 014 (7fef301, sin la corrección) en un
  worktree temporal y correr sus tests. · summary

  Ran 3 shell commands · 1 failed (ctrl+o to expand)

● En ese commit el esquema aún no tenía limit, así que la consulta "Cara" no
  validaba y no sirve como referencia del "antes"; voy a reproducir el caso con
  una consulta sin limit sobre el código previo a la 014, mirando primero el
  arnés de tests. · summary

  Ran 3 shell commands (ctrl+o to expand)

● Corro la observación en el código anterior a la 014 (7fef301~1) y en el
  actual.

  Ran 1 shell command (ctrl+o to expand)

● La corrida no mostró salida: el filtro se comió el resultado. Repito mostrando
  el final de la salida completa.

  Ran 1 shell command (ctrl+o to expand)

● Vitest silencia el console.log en este repo. Hago que la observación escriba a
  un archivo.

  Ran 2 shell commands (ctrl+o to expand)

● Con 60 pedidos en 3 mesas, la consulta anidada devuelve 6 121 objetos y 133 KB
  sin el límite 014, mientras que con él responde TOO_MANY_REQUESTS sin tocar
  la base. Con eso redacto la reflexión de la falla 28 y actualizo la tabla de
  estado. · summary

  Ran 2 shell commands (ctrl+o to expand)

● Update(SEGURIDAD-GRAPHQL.md)
  ⎿  Added 71 lines
      197 
      198  ---
      199 
      200 +## Falla 28 · Consultas costosas                              
      201 +                                                              
      202 +**Qué es.** El límite de profundidad (falla 27) no mide cuánto
          + trabajo pide una consulta. Con pocas                         
      203 +líneas y profundidad 5 se pueden anidar **listas dentro de lis
          +tas**: cada pedido trae su mesa, cada                         
      204 +mesa todos sus pedidos y cada uno de esos pedidos sus ítems. E
          +l tamaño de la respuesta crece como                           
      205 +pedidos × pedidos por mesa × ítems, y además antes de la corre
          +cción ninguna lista tenía tope:                               
      206 +`productos`, `pedidos`, `resenas` y `usuarios` devolvían la ta
          +bla entera.                                                   
      207 +                                                              
      208 +**Cómo se observó** (16/12): sobre el código anterior a la spe
          +c 014 (commit `7fef301~1`), con PGlite,                       
      209 +60 pedidos de 2 ítems repartidos en 3 mesas y sesión de barist
          +a, se ejecutó:                                                
      210 +                                                              
     […]

● Bash(sed -i 's/^| 28 · Consultas costosas | 014 |
      ⬜ |$/| 28 · Consultas costosas | [0…)
  ⎿  |---|---|---|
     | 25 · Introspección abierta | [011](specs/011-introspeccion/spec.md)
     | ✅ Corregida |
     … +14 lines (ctrl+o to expand)
  ⎿  1 file changed (binary, mode only, too large, or hidden by a rule or 
     hook)
     SEGURIDAD-GRAPHQL.md

● Verifico el costo de PanelAdmin (370) con la función real, en vez de dejarlo
  calculado a mano.

  Ran 1 shell command (ctrl+o to expand)

● Pido las peticiones a Playwright, porque son deterministas; los kB y los
  tiempos quedan pendientes para que los midas en DevTools, como pide el PDF. 
  · summary

  Ran 2 shell commands · 1 failed (ctrl+o to expand)

● Bash(S=C:/Users/<usuario>/AppData/Local/Temp/claude/s/845369155288/scratchpad; cat
      > $S/z…)
  ⎿    1 passed (11.5s)
     menu    POST /graphql   CatalogoSitio   2670
     menu    POST /graphql   ResenasSitio    24
     … +5 lines (ctrl+o to expand)
  ⎿  Updated test-results\.last-run.json +2 -4
      1  {
      2 -  "status": "failed",                                           
     […]

● Medí las tres pantallas con GraphQL: el menú hace 3 POST (REST hacía 2, por la
  sesión de reseñas que añadió la 019), enviar pedido hace 1 POST (REST hacía
  2) y el panel admin tras el login hace 2 POST (REST hacía 10). Ahora actualizo
  el documento y desarrollo los temas del PDF. · summary

  Read 1 file, ran 1 shell command (ctrl+o to expand)

● Reescribo la sección "Después" y los temas.

● Bash(node - <<'EOF'
      const fs = require('fs');…)
  ⎿  1:# REST vs GraphQL — qué ganamos y qué perdimos
     6:## Mediciones con DevTools
     12:### Antes: API REST
     … +10 lines (ctrl+o to expand)
  ⎿  Updated REST-VS-GRAPHQL.md +86 -15
      1  # REST vs GraphQL — qué ganamos y qué perdimos
      2 
      3 -> Documento en construcción. Las mediciones REST se tomaron el 0
     […]

● Corrijo dos afirmaciones que no se sostienen al revisarlas. La cookie csrf no
  llega con la página: la pone el login. Y comparé el cuerpo de GraphQL con un
  valor REST de otra métrica.

● Bash(node - <<'EOF'
      const fs = require('fs');…)
  ⎿  ok
  ⎿  Updated REST-VS-GRAPHQL.md +6 -4
      60  - **Pedidos con ítems: de 6 peticiones a 1.** Es el N+1 del lad
          o del cliente que motivó la migración:
      61    con REST, la lista no traía ítems y había que pedir cada pedi
          do; con GraphQL, `ColaBarra` trae
      62    pedidos, mesa e ítems juntos, y DataLoader evita el N+1 del l
          ado del servidor (tabla siguiente).
     […]

● Ahora la bitácora. Miro el formato de las entradas.

  Ran 1 shell command (ctrl+o to expand)

● Bash(node - <<'EOF'
      const fs = require('fs');…)
  ⎿  256:## 15. Spec 016 con ID de control duplicado y sin rojo honesto por
      guard ya implementado
     278:  ## 16. Medición de la 020 bloqueada por login del panel en REST
     … +13 lines (ctrl+o to expand)
  ⎿  Updated USO-DE-IA.md +87 -1
      289    `/api/auth/login` en el backend.
      290  - **Cómo se corrigió**: se inició sesión en `/` (el formulario
            del sitio, que usa la mutación GraphQL
     […]

● Bash(sed -i 's/ \*\*Resuelto en la 021\*\*
      (entrada 21)\./ **Resuelto en la spec 021*…)  ⎿  292:  migrar el login de `admin.js` a GraphQL (spec 021). **Resuelto e
     n la spec 021** (panel admin sobre GraphQL).
     5:entradas, y al menos 2 sobre las fallas 25 a 32.
     … +14 lines (ctrl+o to expand)
  ⎿  1 file changed (binary, mode only, too large, or hidden by a rule or 
     hook)
     USO-DE-IA.md

  Ran 1 shell command (ctrl+o to expand)

● La tabla índice solo llega a la entrada 11. Busco en el historial la fecha y
  el autor de las entradas 12 a 16 para completarla sin inventar.

  Ran 1 shell command (ctrl+o to expand)

● Update(USO-DE-IA.md)
  ⎿  Added 11 lines
      21  | 9 | 11/12 | Ignacio · Claude Code | 023 (opcional) | Tests en
           rojo que no compilaban, y un amend que metió código en el comm
          it del test |
      22  | 10 | 12/12 | Juan · OpenCode | 006 | `Mesa.ts` perdió el impo
          rt de `MesaResolvers` al reemplazar imports |
      23  | 11 | 12/12 | Juan · OpenCode | 006 (SQLI-01) | `listarFilas`
          interpolaba el `WHERE` en SQL; lo detectó `check:security` |
      24 +| 12 | 12/12 | Ignacio · Claude Code | 019 | La spec del front 
         +dejaba que el carrito calculara el total |                     
      25 +| 13 | 12/12 | Ignacio · Claude Code | 019 | Un criterio que el
         + código viejo ya cumplía (test que pasaba en rojo) |           
      26 +| 14 | 13/12 | Juan · OpenCode | 010 | El resolver pasó al load
         +er pero quedó un import muerto |                               
      27 +| 15 | 15/12 | Juan · OpenCode | 016 (falla 30) | ID de control
         + duplicado y sin rojo honesto |                                
      28 +| 16 | 15/12 | Juan · OpenCode | 020 | Medición bloqueada por e
         +l login REST del panel |                                       
      29 +| 17 | 16/12 | Ignacio · Claude Code | 022 | Tests E2E mergeado
         +s como verdes que nunca habían pasado |                        
      30 +| 18 | 16/12 | Ignacio · Claude Code | 019 ↔ 022 | Dos specs qu
         +e se contradecían (`operationName`) |                          
     […]

  Ran 2 shell commands (ctrl+o to expand)

● Ajustes del README: la ruta de imágenes no usa multipart/form-data sino JSON
  con base64, la E2E ahora cubre el panel y falta la spec 021 en la tabla.

● Bash(node - <<'EOF'
      const fs = require('fs');…)
  ⎿  README.md:394:| `GET` | `/api/csrf-token` | Token anti-CSRF del TP4 (d
     ouble-submit) |
     src/app.ts:47:app.get('/api/csrf-token', emitirTokenCsrf);
  ⎿  Updated README.md +3 -3
      110  | Unitarios + integración GraphQL | `npm test` | Reglas de neg
           ocio (`calcularPrecio()`, máquina de estados), cada query/muta
           tion con `executeOperation`, errores con `extensions.code`, se
           sión por HTTP, DataLoader (cuenta las consultas SQL) y el clie
     […]

● Ahora el ROADMAP.md y el .gitignore (la carpeta test-results/ de Playwright
  aparece como archivo nuevo).

● Bash(node - <<'EOF'
      const fs = require('fs');…)
  ⎿   M .gitignore
      M README.md
      M REST-VS-GRAPHQL.md
     … +4 lines (ctrl+o to expand)
  ⎿  Updated ROADMAP.md +11 -10
      3  > Único lugar para saber en qué fase está el trabajo y qué sigue
         .
      4  > Si una tarea no está en `specs/NNN-nombre/spec.md`, no se impl
     […]

  Ran 1 shell command (ctrl+o to expand)

● Commits de documentación, separados por tema.

  Ran 1 shell command (ctrl+o to expand)

● Última verificación: el E2E del menú de mesa usa el mismo script e2e:servidor
  que modifiqué en la 022, así que lo corro.

  Ran 1 shell command (ctrl+o to expand)

● El servidor arrancó bien; falta el navegador de la versión de Playwright que
  usa menu-mesa/. Lo instalo y repito.

  Ran 1 shell command (ctrl+o to expand)

● Bash(npm run test:e2e:menu-mesa 2>&1 | grep -E
      "✘|Error:|Expected|Received|^\s+>" | h…)
  ⎿    ✘  3 [chromium] › e2e\peticiones.spec.ts:17:1 › CA-10: cada acción d
     el menú de mesa hace exactamente un POST /graphql (5.5s)
         Error: expect(received).toBeGreaterThan(expected)
     … +5 lines (ctrl+o to expand)
  ⎿  Updated specs\021-front-admin\plan.md +81 -81
  ⎿  Updated specs\021-front-admin\spec.md +199 -199
  ⎿  Updated specs\021-front-admin\tasks.md +44 -44
  ⎿  Updated tests\front-admin.test.ts +125 -125
     […]

● En dev la suite del menú de mesa ni siquiera arranca en Windows (es el mismo
  problema del script). En mi rama arranca, y falla 022 CA-10. Veo si es el
  mismo problema de operationName.

  Ran 2 shell commands (ctrl+o to expand)

● El test de la 022 está roto: busca Productos o CatalogoSitio, pero el menú de
  mesa usa MenuProductos, y verifica "más de cero" cuando CA-10 pide exactamente
  un POST. Lo corrijo en fix/022-e2e, y después vuelvo a apilar la 021 y los
  docs encima. · summary

● Bash(git switch -q fix/022-e2e; grep -n "CA-10"
      specs/022-e2e/spec.md)
  ⎿  123:- **CA-10** (023 SC-003): **Dado** el menú de mesa, **cuando** car
     ga y cuando se confirma un pedido,
  ⎿  Deleted e2e\admin.spec.ts -287
  ⎿  Deleted specs\021-front-admin\plan.md -81
  ⎿  Deleted specs\021-front-admin\spec.md -199
  ⎿  Deleted specs\021-front-admin\tasks.md -44
  ⎿  Deleted tests\front-admin.test.ts -125
  ⎿  … +11 files changed
     […]

  Read 1 file (ctrl+o to expand)

● Update(specs\022-e2e\spec.md)
  ⎿  Added 5 lines, removed 1 line
      121    de `menu-mesa/e2e/` (`menu`, `mobile`, `pedido`) pasan contr
           a el servidor E2E de este repo, con
      122    `resetear` y `sembrar` por `POST /graphql` en lugar de `/__t
           est__/reset` y `/__test__/seed`.
      123  - **CA-10** (023 SC-003): **Dado** el menú de mesa, **cuando**
            carga y cuando se confirma un pedido,
      124 -  **entonces** cada acción hace **exactamente un** `POST /grap
          -hql`.                                                         
      124 +  **entonces** cada acción hace **exactamente un** `POST /grap
          +hql`: la carga, uno con                                       
      125 +  `operationName = MenuProductos`, y la confirmación, uno con 
          +`CrearPedido` (los nombres de                                 
      126 +  `menu-mesa/src/api/operaciones.ts`; ese cliente sí manda `op
          +erationName`, spec 023).                                      
      127 +  *(Corregido el 16/12: el test buscaba `Productos` o `Catalog
          +oSitio` y aceptaba cualquier                                  
      128 +  cantidad mayor que cero.)*                                  
      129 
      130  ### Casos borde
      131 

● Bash(git add specs/022-e2e/spec.md; git commit -q
      -m "spec: 022 corregir CA-10…)
  ⎿  npm warn install-scripts .npmrc allow-scripts setting is being ignored
      because --allow-scripts was passed on the command line
       ✘  3 [chromium] › e2e\peticiones.spec.ts:17:1 › CA-10: cada acción d
     … +5 lines (ctrl+o to expand)
  ⎿  Updated menu-mesa\e2e\peticiones.spec.ts +6 -7
      34 
      35    await page.goto('/');
      36 
     […]

  Ran 1 shell command (ctrl+o to expand)

● El menú de mesa se carga dos veces en MenuProductos, y el test viejo no lo
  detectaba porque solo pedía más de cero. Voy a buscar la causa, sospechando
  del StrictMode de React en desarrollo. · summary

  Ran 2 shell commands (ctrl+o to expand)

● El doble pedido viene del StrictMode de React, que ejecuta el useEffect dos
  veces en desarrollo, y la E2E del menú de mesa corre contra npm run dev. Como
  arreglarlo implica una decisión que excede lo pedido, guardo el test corregido
  como parche sin commitear y dejo el archivo como estaba. · summary

● Bash(S=C:/Users/<usuario>/AppData/Local/Temp/claude/s/845369155288/scratchpad; git
      diff m…)
  ⎿  ?? TP_final_GraphQL.pdf
     ?? test-results/
     hint: use --reapply-cherry-picks to include skipped commits
     … +15 lines (ctrl+o to expand)
  ⎿  Updated .gitignore +2
  ⎿  Updated README.md +3 -3
  ⎿  Updated REST-VS-GRAPHQL.md +88 -15
     […]

● Las tres ramas quedaron re-apiladas, con los 12 commits en orden. Último
  chequeo rápido sobre la punta (docs/cierre).

  Ran 1 shell command (ctrl+o to expand)
● Quedó todo en local, en tres ramas apiladas y sin push. Abrí los PRs en este
  orden, porque cada rama sale de la anterior:

  #: 1
  Rama: fix/022-e2e
  Qué trae: Arregla la E2E de la 022
  Commits: spec → test (rojo) → feat (verde), más la spec de CA-10
  ────────────────────────────────────────
  #: 2
  Rama: feature/021-front-admin
  Qué trae: Panel admin sobre GraphQL
  Commits: spec → test (rojo) → test de limpieza → feat (verde)
  ────────────────────────────────────────
  #: 3
  Rama: docs/cierre
  Qué trae: Falla 28, REST-VS-GRAPHQL.md, bitácora, ROADMAP.md, README.md
  Commits: 4 commits docs:

  Estado de los tests en la punta: typecheck sin errores, npm test 181/181,
  test:seguridad 96/96, check:security 52/52 y test:e2e 29/29.

  Lo que encontré y arreglé además de lo que faltaba

  - La E2E de la 022 nunca había pasado. Cinco tests fallaban y el recorrido
    obligatorio de la barista eran test.fixme vacíos. Ahora es real y pasa.
    Además npm run test:e2e no arrancaba en Windows.
  - Bug en barra.js: el mensaje de error de una transición inválida se borraba
    antes de verse.
  - Panel admin: la carga pasó de 10 peticiones REST a 2 (LoginPanel +
    PanelAdmin). Se quitaron el ABM de productos, el cambio de contraseña y el
    diagnóstico, como decidiste. Cada operación del panel se valida en un test
    contra el esquema.
  - Bitácora: sumé las entradas 17 a 22. Incluyen dos errores míos de esta
    sesión: un test que dejaba la base sucia y una primera "evidencia" de la
    falla 28 que no servía. Los dos se detectaron y se corrigieron.

  Lo que queda para vos

  1. Medir con DevTools los kB y los tiempos de GraphQL en REST-VS-GRAPHQL.md.
     Las celdas dicen "pendiente". La cantidad de peticiones ya está medida.
  2. Decidir sobre el menú de mesa (022 CA-10). El test viejo estaba mal y
     tapaba que la carga manda MenuProductos dos veces. La causa es el
     StrictMode de React en modo desarrollo; en producción sería una sola
     petición. Ya commiteé la corrección de la spec, pero no el test, porque
     queda en rojo hasta que elijas una salida:
     - correr esa E2E contra un build de producción (build + preview);
     - o aceptar el doble pedido en desarrollo.

     El test corregido está guardado en C:\Users\<usuario>\AppData\Local\Temp\claude
     \s\845369155288\scratchpad\022-CA-10-test.patch. Mientras tanto, npm run 
     test:e2e:menu-mesa da 3 de 4.
  3. Exportar la sesión: cuando quieras, /export a un archivo y lo editamos
     juntos antes de commitearlo en docs/sesiones/.
  4. El PR final dev → main.

[…]

✻ Crunched for 15m 50s · done 7:04 PM

❯ vayamos de a un punto                                                         

● Dale. Arrancamos por el punto 1: medir con DevTools lo que falta en
  REST-VS-GRAPHQL.md.

  Para que sea comparable con la tabla REST, hay que medir en las mismas
  condiciones: con Docker, en http://localhost:8080, con Chrome.

  Antes de medir

  1. Levantá la app con el código nuevo. Como el front cambió, conviene estar
     parado en la punta de las ramas: git switch docs/cierre y después docker 
     compose up -d --build.
  2. Abrí DevTools (F12) en la pestaña Network, con Disable cache activado.

  Qué medir. En cada caso anotá lo que muestra la barra de abajo de Network:
  peticiones, transferred y Finish. Primero con el filtro Fetch/XHR y después
  sin filtro (total).

  ┌────────────────────────────┬────────────────────────────────────────────┐
  │         Escenario          │                    Cómo                    │
  ├────────────────────────────┼────────────────────────────────────────────┤
  │ A. Panel admin, carga      │ Abrí /admin.html, limpiá Network (🚫) y    │
  │ después del login          │ entrá como admin                           │
  ├────────────────────────────┼────────────────────────────────────────────┤
  │ B. Menú del sitio          │ Abrí / con Network limpio                  │
  ├────────────────────────────┼────────────────────────────────────────────┤
  │ C. Enviar pedido           │ En /, limpiá Network, agregá un producto,  │
  │                            │ poné la mesa 4 y enviá                     │
  └────────────────────────────┴────────────────────────────────────────────┘

  Después repetí A y B con el throttling en Slow 4G; alcanza con el Finish.

  Pasame los números como te salgan, por ejemplo A: 2 / 6 · 3,1 kB / 60 kB · 150
  ms · Slow4G 2,9 s, y yo completo la tabla y hago el commit en docs/cierre.

✻ Baked for 7s · done 7:06 PM

❯ levanta el docker correctamente asi puedo hacer las mediciones                

  Ran 2 shell commands (ctrl+o to expand)

● Ya hay un volumen base de una corrida anterior (cafeteria-origen_datos_origen,
  probablemente de la medición REST del 07/12). Lo monto y reviso si es
  compatible con el esquema actual. · summary

  Ran 1 shell command (ctrl+o to expand)

● Los dos contenedores están healthy. Antes de confirmarte, verifico que la base
  vieja tenga el esquema nuevo (la tabla mesas es de la 004) y que el login del
  admin funcione.

  Ran 1 shell command (ctrl+o to expand)

● La base está, pero es vieja: tiene pedidos con estados del TP4 (abierto,
  preparando) y usuarios que dejaron tests anteriores (func_*). Pruebo si el
  panel aguanta esos datos.

  Ran 1 shell command (ctrl+o to expand)

● Docker está levantado y funcionando con el código de docs/cierre:

  - Sitio: http://localhost:8080
  - Panel: http://localhost:8080/admin.html, usuario admin y contraseña admin

  Verifiqué que la app y la base estén healthy, que el esquema nuevo exista (12
  mesas, 20 productos), que el login del admin funcione por GraphQL y que el
  panel traiga los pedidos. Los estados viejos del TP4 se traducen bien (abierto
  → PENDIENTE).

  La base es la de una corrida anterior. Tiene alrededor de 19 pedidos (cuando
  se midió REST había 5) y usuarios que dejaron tests (func_*). Eso no cambia la
  cantidad de peticiones, pero sí los kB del panel, porque trae más pedidos y
  más usuarios. Si querés que los kB sean comparables con la medición REST,
  puedo recrear la base desde cero con docker compose down -v. Eso borra los
  datos actuales de la base local de Docker.

  ¿Medís con la base como está, o preferís que la recree desde cero antes?

✻ Brewed for 1m 34s · done 7:08 PM

[…]

❯ como está                                                                     

● Perfecto, la dejamos como está. Podés medir cuando quieras:
  http://localhost:8080, y el panel con admin / admin.

  Recordatorio de qué medir, con Disable cache activado y limpiando Network (🚫)
  antes de cada escenario:

  ┌─────────────┬────────────────────────────┬─────────────────────────────┐
  │  Escenario  │            Cómo            │         Qué anotar          │
  ├─────────────┼────────────────────────────┼─────────────────────────────┤
  │ A. Panel    │ En /admin.html, limpiá y   │ Fetch/XHR y total:          │
  │ admin       │ entrá como admin           │ peticiones, transferred,    │
  │             │                            │ Finish                      │
  ├─────────────┼────────────────────────────┼─────────────────────────────┤
  │ B. Menú     │ Abrí /                     │ Lo mismo                    │
  ├─────────────┼────────────────────────────┼─────────────────────────────┤
  │ C. Enviar   │ En /, limpiá, agregá un    │ Fetch/XHR: peticiones y     │
  │ pedido      │ producto, mesa 4 y enviá   │ transferred                 │
  ├─────────────┼────────────────────────────┼─────────────────────────────┤
  │ A y B en    │ Igual que arriba, con      │ Solo el Finish              │
  │ Slow 4G     │ throttling Slow 4G         │                             │
  └─────────────┴────────────────────────────┴─────────────────────────────┘

  Pasame los números como te salgan. Como la base no es la misma que en la
  medición REST, voy a agregar una nota en el documento que lo aclare.

✻ Cooked for 5s · done 7:40 PM

❯ A)                                                                            
  graphql    200    fetch    graphql.js:87    0.9 kB    9 ms                    
  graphql    200    fetch    graphql.js:87    6.2 kB    27 ms                   
  2 / 6 requests                                                                
  7.1 kB / 60.3 kB transferred                                                  
  5.4 kB / 54.8 kB resources                                                    
  Finish: 139 ms                                                                
                                                                                
  SLOW 4G                                                                       
                                                                                
  graphql    200    fetch    graphql.js:87    0.9 kB    614 ms                  
  graphql    200    fetch    graphql.js:87    6.3 kB    636 ms                  
  2 / 6 requests                                                                
  7.2 kB / 60.4 kB transferred                                                  
  5.5 kB / 54.9 kB resources                                                    
  Finish: 2.70 s                                                                
                                                                                
  B)                                                                            
  graphql    200    fetch    graphql.js:87    3.5 kB    13 ms                   
  graphql    200    fetch    graphql.js:87    1.0 kB    14 ms                   
  graphql    200    fetch    graphql.js:87    0.9 kB    11 ms                   
  3 / 7 requests                                                                
  5.4 kB / 60.3 kB transferred                                                  
  2.8 kB / 53.9 kB resources                                                    
  Finish: 71 ms                                                                 
                                                                                
  SLOW 4G                                                                       
                                                                                
  graphql    200    fetch    graphql.js:87    3.5 kB    624 ms                  
  graphql    200    fetch    graphql.js:87    1.0 kB    608 ms                  
  graphql    200    fetch    graphql.js:87    0.9 kB    624 ms                  
  3 / 7 requests                                                                
  5.4 kB / 60.3 kB transferred                                                  
  2.8 kB / 53.9 kB resources                                                    
  Finish: 2.06 s                                                                
                                                                                
  C)                                                                            
  graphql    200    fetch    graphql.js:87    1.0 kB    37 ms                   
  1 requests                                                                    
  958 B transferred                                                             
  91 B resources                                                                

● Gracias. Con esto completo la tabla.

  Read 1 file, ran 1 shell command (ctrl+o to expand)

● Escribo la tabla con el mismo formato que la de REST, así se comparan fila por
  fila, y ajusto las conclusiones con los números reales.

● Bash(node - <<'EOF'
      const fs = require('fs');…)
  ⎿  85:  login de reseñas y `SesionSitio` pregunta si hay sesión. Las tres
      consultas son independientes y
     ### Después: API GraphQL
     … +18 lines (ctrl+o to expand)
  ⎿  Updated REST-VS-GRAPHQL.md +42 -23
      1  # REST vs GraphQL — qué ganamos y qué perdimos
      2 
      3  > Las mediciones REST se tomaron el 07/12/2026, antes de la migr
     […]

● Ajusto la nota 6 para que sea más clara y actualizo esa fila del ROADMAP.

● Bash(node - <<'EOF'
      const fs = require('fs');…)
  ⎿  52:| 5 · Cierre | 18–21/12 | Documentación, bitácora, sesiones, video,
      `dev` → `main` | 🚧 Video, bitácora, README y reflexiones 25–32 listo
     s; `REST-VS-GRAPHQL.md` listo; faltan 3.ª sesión y PR final |
     … +3 lines (ctrl+o to expand)
  ⎿  Updated REST-VS-GRAPHQL.md +2 -1
      57  ⁵ `LoginPanel` 0,9 kB (9 ms) y `PanelAdmin` 6,2 kB (27 ms). En
          Slow 4G, 614 y 636 ms.
      58 
     […]

● El punto 1 está cerrado: tus mediciones quedaron en REST-VS-GRAPHQL.md, junto
  con el ROADMAP.md actualizado, en el commit 6feed03 de docs/cierre.

  ┌───────────────┬────────────┬────────────────┬───────────────┐
  │   Escenario   │ Peticiones │  Transferido   │    Slow 4G    │
  ├───────────────┼────────────┼────────────────┼───────────────┤
  │ Panel admin   │ 10 → 2     │ 17,1 → 7,1 kB  │ 3,79 → 2,70 s │
  ├───────────────┼────────────┼────────────────┼───────────────┤
  │ Menú          │ 2 → 3      │ 7,5 → 5,4 kB   │ 2,01 → 2,06 s │
  ├───────────────┼────────────┼────────────────┼───────────────┤
  │ Enviar pedido │ 2 → 1      │ 2,3 kB → 958 B │ —             │
  └───────────────┴────────────┴────────────────┴───────────────┘

  - El panel bajó a menos de la mitad de los datos aunque ahora trae unos 19
    pedidos y en la medición REST había 5. Lo aclaré en el documento.
  - El menú no mejoró en tiempo. Hace una petición más (la sesión de las
    reseñas), pero las tres salen al mismo tiempo, y en Slow 4G lo que pesa es
    la demora de la red, no el tamaño. Lo dejé escrito así, sin maquillarlo.
  - Enviar pedido tardó 37 ms contra 17 ms. Con una sola medición en local no
    saco conclusiones; también quedó aclarado.

  Docker sigue levantado por si querés repetir alguna medición.

  Punto 2: el test del menú de mesa (022 CA-10). Al corregirlo se vio que la
  carga pide los productos dos veces. Es por el StrictMode de React, que en modo
  desarrollo repite los efectos a propósito; en un build de producción sería
  una sola petición. Hay que elegir:

  - A. Probar contra el build de producción. La E2E del menú de mesa corre vite 
    build + vite preview en lugar de npm run dev. Mide lo que vería un cliente
    real y el test queda pidiendo exactamente una petición. Cambia la config de
    Playwright de menu-mesa/.
  - B. Aceptar el doble pedido en desarrollo. El test cuenta las peticiones
    distintas y la spec lo aclara. No toca la config, pero el criterio
    "exactamente un POST" queda menos estricto.

  Te recomiendo la A. ¿Cuál preferís?

✻ Sautéed for 48s · done 7:45 PM

❯ dale, el A                                                                    

● Voy con la A. Trabajo en fix/022-e2e (la CA-10 es de esa spec) y después
  re-apilo las otras dos ramas. Primero miro cómo levanta hoy el menú de mesa.

● Bash(git switch -q fix/022-e2e; cat
      menu-mesa/playwright.config.ts; cat menu-mesa/vit…)
  ⎿  import { defineConfig, devices } from '@playwright/test';

     export default defineConfig({
     … +85 lines (ctrl+o to expand)
  ⎿  Deleted e2e\admin.spec.ts -287
  ⎿  Deleted specs\021-front-admin\plan.md -81
  ⎿  Deleted specs\021-front-admin\spec.md -199
  ⎿  Deleted specs\021-front-admin\tasks.md -44
  ⎿  Deleted tests\front-admin.test.ts -125
  ⎿  … +11 files changed
     tests\unit\subir-imagen.test.ts (deleted)
     .gitignore
     README.md
     +8 more
  ⎿  (a git step in this command can move the working tree, so these may be
     its changes, not edits) (ctrl+o to expand)

● vite preview ya hereda el mismo proxy de server.proxy, así que /graphql sigue
  llegando al servidor E2E sin tocar vite.config.ts. Ahora corrijo la spec y el
  plan, primero con un test en rojo y luego la config en verde. · summary

  Ran 1 shell command (ctrl+o to expand)

● Update(specs\022-e2e\spec.md)
  ⎿  Added 6 lines, removed 3 lines
      123  - **CA-10** (023 SC-003): **Dado** el menú de mesa, **cuando**
            carga y cuando se confirma un pedido,
      124    **entonces** cada acción hace **exactamente un** `POST /grap
           hql`: la carga, uno con
      125    `operationName = MenuProductos`, y la confirmación, uno con
           `CrearPedido` (los nombres de
      126 -  `menu-mesa/src/api/operaciones.ts`; ese cliente sí manda `op
          -erationName`, spec 023).                                      
      127 -  *(Corregido el 16/12: el test buscaba `Productos` o `Catalog
          -oSitio` y aceptaba cualquier                                  
      128 -  cantidad mayor que cero.)*                                  
      126 +  `menu-mesa/src/api/operaciones.ts`; ese cliente sí manda `op
          +erationName`, spec 023). Se mide                              
      127 +  sobre el **build de producción** del menú (`vite build` + `v
          +ite preview`): en desarrollo,                                 
      128 +  `StrictMode` de React ejecuta cada efecto dos veces a propós
          +ito y la carga hace dos                                       
      129 +  `MenuProductos`, algo que el cliente real nunca ve. *(Correg
          +ido el 16/12: el test buscaba                                 
      130 +  `Productos` o `CatalogoSitio`, aceptaba cualquier cantidad m
          +ayor que cero y corría contra                                 
     […]

● Update(specs\022-e2e\plan.md)
  ⎿  Added 4 lines, removed 1 line
      100  `env` (importado de `../e2e/credenciales.ts`). El proxy de Vit
           e ya apunta `/graphql` a
      101  `localhost:3000`. `helpers.ts` reemplaza `/__test__/reset` y `
           /__test__/seed` por `prepararBase` contra
      102  `http://localhost:3000`. Los tests de `menu-mesa/e2e/` no camb
           ian: si alguno falla, se corrige primero
      103 -su spec (023), como dice `AGENTS.md`.                         
      103 +su spec (023), como dice `AGENTS.md`. El segundo `webServer` l
          +evanta el **build de producción**                             
      104 +(`npm run build` y `vite preview --port 5173 --strictPort`, si
          +n reutilizar un servidor abierto):                            
      105 +`vite preview` hereda `server.proxy`, así que `/graphql` sigue
          + yendo a `localhost:3000`. Con                                
      106 +`npm run dev`, `StrictMode` duplica los efectos y CA-10 contar
          +ía dos cargas (corrección del 16/12).                         
      107 
      108  **D7 · Orden rojo → verde.** El commit en rojo trae tests, `pl
           aywright.config.ts`, helpers y el script
      109  `test:e2e`; falla porque `e2e:servidor` no existe. El verde ag
           rega `servidor-e2e.ts` y el script
● Bash(cat >> specs/022-e2e/tasks.md <<'EOF'
      - [x] T021 Spec y plan: CA-10 con los nomb…)
  ⎿  warning: in the working copy of 'specs/022-e2e/tasks.md', LF will be r
     eplaced by CRLF the next time Git touches it
      menu-mesa/e2e/peticiones.spec.ts | 13 ++++++-------
     … +8 lines (ctrl+o to expand)
  ⎿  Updated menu-mesa\e2e\peticiones.spec.ts +6 -7
      34 
      35    await page.goto('/');
      36 
     […]

● Rojo por la razón esperada: dos MenuProductos contra npm run dev. Commit del
  test.

● Bash(sed -i 's/^- \[ \] T022/- [x] T022/'
      specs/022-e2e/tasks.md; git add menu-mesa/e…)
  ⎿  warning: in the working copy of 'specs/022-e2e/tasks.md', LF will be r
     eplaced by CRLF the next time Git touches it
     5ec4805 test: 022 CA-10 exactamente un POST por acción del menú de mes
     a (rojo)
  ⎿  Updated specs\022-e2e\tasks.md +56 -56
       1 ----                                                            
       2 -description: "Tareas de la spec 022 · Recorridos E2E con Playwr
         -ight"                                                          
     […]

● Ahora la config de Playwright del menú de mesa: build de producción con
  preview en el mismo puerto.

● Update(menu-mesa\playwright.config.ts)
  ⎿  Added 7 lines, removed 3 lines
      37        timeout: 120_000,
      38      },
      39      {
      40 -      command: 'npm run dev',                                  
      40 +      // Build de producción (spec 022, CA-10): en `npm run dev
         +`, StrictMode                                                  
      41 +      // ejecuta cada efecto dos veces y la carga haría dos Men
         +uProductos.                                                    
      42 +      // `vite preview` hereda `server.proxy`, así que /graphql
         + va a :3000.                                                   
      43 +      // No se reutiliza un servidor abierto: podría ser el de 
         +desarrollo.                                                    
      44 +      command: 'npm run build && npx vite preview --port 5173 -
         +-strictPort',                                                  
      45        cwd: '.',
      46        url: 'http://localhost:5173/',
      43 -      reuseExistingServer: !process.env.CI,                    
      44 -      timeout: 120_000,                                        
      47 +      reuseExistingServer: false,                              
      48 +      timeout: 180_000,                                        
      49      },
     […]

  Ran 1 shell command (ctrl+o to expand)

● 4 de 4 en verde. Lo repito una vez más para descartar que haya sido
  casualidad, y hago el commit.

● Bash(npm run test:e2e:menu-mesa 2>&1 | grep -E
      "passed|failed"; sed -i 's/^- \[ \] T0…)
  ⎿  npm warn install-scripts .npmrc allow-scripts setting is being ignored
      because --allow-scripts was passed on the command line
     [WebServer] npm warn install-scripts .npmrc allow-scripts setting is b
     … +20 lines (ctrl+o to expand)
  ⎿  Updated .gitignore +2
  ⎿  Updated README.md +3 -3
  ⎿  Updated REST-VS-GRAPHQL.md +107 -14
  ⎿  Updated ROADMAP.md +11 -10
     […]

● Las ramas quedaron re-apiladas. Para cerrar el punto, sumo a la bitácora este
  hallazgo (el test laxo que tapaba el doble pedido) y actualizo la fila de la
  022 en el ROADMAP.

● Bash(node - <<'EOF'
      const fs = require('fs');…)
  ⎿  2d48ae2 docs: bitácora 23 (menú de mesa sobre el build de producción)
     ?? TP_final_GraphQL.pdf
  ⎿  Updated ROADMAP.md +2 -2
      110  | 019-front-cliente | `public/js/graphql.js` (`consultar`), mi
           grar `app.js`, login de reseñas, carrito sin totales | ✅ Merg
           eada (#42 spec, #43 implementación) | Ignacio (reasignada el 1
           2/12) |
      111  | 020-barra | `barra.html`: cola en una consulta, avanzar esta
     […]

● El punto 2 está cerrado: la E2E del menú de mesa ahora corre sobre el build de
  producción y da 4 de 4 en dos corridas seguidas.

  Cómo quedó, en fix/022-e2e. Tres commits en el orden de siempre:
  1. spec: CA-10 se mide sobre el build de producción. La razón quedó escrita en
     la spec y en el plan: en modo desarrollo, el StrictMode de React repite
     los efectos.
  2. test: (rojo) exige exactamente MenuProductos en la carga y CrearPedido al
     confirmar. Falló contra npm run dev con dos MenuProductos, que era lo
     esperado.
  3. feat: (verde) cambia la config de Playwright de menu-mesa/ a npm run build
     + vite preview en el puerto 5173. Es la única configuración que cambió.
     /graphql sigue llegando al servidor de tests sin tocar vite.config.ts, y si
     hay un servidor de desarrollo abierto no se reutiliza, para no medir el
     modo equivocado.

  Además sumé la entrada 23 a la bitácora y actualicé el ROADMAP, en
  docs/cierre. Las tres ramas siguen apiladas en orden (022 → 021 → docs).

  Punto 3: exportar la sesión. Cuando quieras, corré /export y guardala en un
  archivo, por ejemplo docs/sesiones/03-cierre-tdd-seguridad.md. Avisame la ruta
  y la editamos juntos: qué partes sacar y cuáles dejar.

✻ Churned for 1m 57s · done 7:49 PM

❯ vamos a corregir el punto 1. hagamos las mediciones con la misma base, asi    
  queda correctamente comparado                                                 

● Para que sea comparable, la base tiene que quedar como estaba en la medición
  REST del 07/12. Primero averiguo de dónde salían esos 5 pedidos: si eran de la
  semilla o se cargaron a mano.

  Ran 1 shell command (ctrl+o to expand)

● La semilla no carga pedidos, así que los 5 de la medición REST los cargué a
  mano el 07/12; voy a recrear la base con 5 pedidos equivalentes (uno por mesa)
  y luego borrar el volumen cafeteria-origen_datos_origen con down -v. 
  · summary

  Ran 1 shell command (ctrl+o to expand)

● Base nueva: 0 pedidos, 5 usuarios, 0 reseñas y 20 productos, igual que la
  semilla. Cargo los 5 pedidos por la API, con la misma mutación que usa el
  sitio.

  Ran 1 shell command (ctrl+o to expand)

● Listo. La base quedó como en la medición REST: semilla nueva, 5 usuarios, 20
  productos, sin reseñas y 5 pedidos (#1 a #5, mesas 1 a 5, todos PENDIENTE).

  Medí en este orden: A → B → C. El escenario C crea un 6.º pedido, y si medís A
  después, el panel ya no tendría los mismos datos.

  ┌─────────────┬───────────────────────────────────────────────────────────┐
  │  Escenario  │                           Cómo                            │
  ├─────────────┼───────────────────────────────────────────────────────────┤
  │ A. Panel    │ /admin.html, limpiar Network, entrar con admin / admin.   │
  │ admin       │ Para repetirlo en Slow 4G: «Cerrar sesión», limpiar y     │
  │             │ volver a entrar                                           │
  ├─────────────┼───────────────────────────────────────────────────────────┤
  │ B. Menú     │ Abrir / con Network limpio, sin throttling y después en   │
  │             │ Slow 4G                                                   │
  ├─────────────┼───────────────────────────────────────────────────────────┤
  │ C. Enviar   │ En /, limpiar, agregar un producto, mesa 4 y enviar (sin  │
  │ pedido      │ throttling)                                               │
  └─────────────┴───────────────────────────────────────────────────────────┘

  Siempre con Disable cache activado. Pasame los números en el mismo formato que
  la vez anterior y reemplazo la tabla, incluida la nota que decía que la base
  era distinta.

✻ Worked for 51s · done 7:50 PM

※ recap: Estamos terminando el TP en ramas locales listas para PR, y ahora repetimos las mediciones de DevTools sobre la misma base que REST (5 pedidos). Te toca medir A (panel), B (menú) y C (enviar pedido), en ese orden, y pasarme los números. (turn off recaps in /config)

❯ A)                                                                            
  graphql    200    fetch    graphql.js:87    0.9 kB    6 ms                    
  graphql    200    fetch    graphql.js:87    4.0 kB    9 ms                    
  2 / 6 requests                                                                
  4.9 kB / 58.1 kB transferred                                                  
  3.2 kB / 52.6 kB resources                                                    
  Finish: 113 ms                                                                
                                                                                
  SLOW 4G                                                                       
  graphql    200    fetch    graphql.js:87    0.9 kB    623 ms                  
  graphql    200    fetch    graphql.js:87    4.0 kB    630 ms                  
  2 / 6 requests                                                                
  4.9 kB / 58.1 kB transferred                                                  
  3.2 kB / 52.6 kB resources                                                    
  Finish: 2.73 s                                                                
                                                                                
  B)                                                                            
  graphql    200    fetch    graphql.js:87    3.5 kB    10 ms                   
  graphql    200    fetch    graphql.js:87    0.9 kB    10 ms                   
  graphql    200    fetch    graphql.js:87    0.9 kB    10 ms                   
  3 / 7 requests                                                                
  5.3 kB / 60.2 kB transferred                                                  
  2.7 kB / 53.9 kB resources                                                    
  Finish: 109 ms                                                                
                                                                                
  SLOW 4G                                                                       
  graphql    200    fetch    graphql.js:87    3.5 kB    624 ms                  
  graphql    200    fetch    graphql.js:87    0.9 kB    608 ms                  
  graphql    200    fetch    graphql.js:87    0.9 kB    624 ms                  
  3 / 7 requests                                                                
  5.3 kB / 60.2 kB transferred                                                  
  2.7 kB / 53.9 kB resources                                                    
  Finish: 2.08 s                                                                
                                                                                
  C)                                                                            
  graphql    200    fetch    graphql.js:87    1.0 kB    16 ms                   
  1 requests                                                                    
  957 B transferred                                                             
  90 B resources                                                                

● Reemplazo las mediciones en docs/cierre.

  Ran 1 shell command (ctrl+o to expand)

● Bash(node - <<'EOF'
      const fs = require('fs');…)
  ⎿   REST-VS-GRAPHQL.md | 60 +++++++++++++++++++++++++++++----------------
     ---------
      1 file changed, 32 insertions(+), 28 deletions(-)
     1213ad9 docs: REST-VS-GRAPHQL medido con la misma base que REST
  ⎿  Updated REST-VS-GRAPHQL.md +31 -27
      42  ### Después: API GraphQL
      43 
      44  Medido el 16/12/2026 igual que la tabla REST: DevTools → Networ
     […]

● El punto 1 quedó corregido, ahora comparando con la misma base: la volví a
  crear desde la semilla y le cargué los 5 pedidos que había en la medición
  REST. Está en el commit 1213ad9 de docs/cierre.

  ┌──────────────┬────────────┬───────────────┬───────────────┬─────────────┐
  │  Escenario   │ Peticiones │  Transferido  │    Finish     │   Slow 4G   │
  ├──────────────┼────────────┼───────────────┼───────────────┼─────────────┤
  │ Panel admin  │ 10 → 2     │ 17,1 → 4,9 kB │ 160 → 113 ms  │ 3,79 → 2,73 │
  │              │            │               │               │  s          │
  ├──────────────┼────────────┼───────────────┼───────────────┼─────────────┤
  │ Menú         │ 2 → 3      │ 7,5 → 5,3 kB  │ 79–118 → 109  │ 2,01 → 2,08 │
  │              │            │               │ ms            │  s          │
  ├──────────────┼────────────┼───────────────┼───────────────┼─────────────┤
  │ Enviar       │ 2 → 1      │ 2,3 kB → 957  │ 17 → 16 ms    │ —           │
  │ pedido       │            │ B             │               │             │
  └──────────────┴────────────┴───────────────┴───────────────┴─────────────┘

  Qué cambió respecto de la medición anterior:
  - El panel mejora más de lo que parecía: transfiere un 71 % menos (antes daba
    7,1 kB, porque la base tenía unos 19 pedidos).
  - Enviar pedido ya no tarda más que con REST: 16 ms contra 17 ms. Saqué la
    aclaración de los 37 ms.
  - El menú sigue igual que antes: transfiere menos, pero tarda lo mismo, porque
    las tres consultas salen en paralelo. Quedó explicado así.

  En el documento aclaré cómo se preparó la base (volumen nuevo, semilla y 5
  pedidos en las mesas 1 a 5) y el orden en que se midió. La fila de la cola de
  la barra quedó marcada como medida en la 020, con otra base, porque no la
  repetimos ahora.

  Docker sigue levantado, con 6 pedidos (el último es el del escenario C).

  Si te parece, seguimos con el punto 3: exportar la sesión para editarla. Corré
  /export, guardala por ejemplo en docs/sesiones/03-cierre-tdd-seguridad.md y
  avisame la ruta.

✻ Sautéed for 29s · done 7:54 PM

[…]
