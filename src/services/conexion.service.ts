import { spawn } from 'child_process';

import { ErrorValidacion } from '../validacion';

/**
 * Prueba de conexión del panel (spec 009, plan.md D4).
 *
 * Fallas CMD del TP4: el host se valida contra una lista blanca ANTES de
 * ejecutar nada, y `ping` se lanza con `spawn` sin shell y con los argumentos
 * separados: la entrada del usuario nunca se interpreta como comando.
 */

/** Lista blanca de hosts (CMD-03). La usan también las rutas REST del TP4. */
export const HOSTS_PERMITIDOS: readonly string[] = ['127.0.0.1', 'proveedor.origen.com'];

/** Si el proceso no termina en este tiempo se corta y la prueba da `false` (CA-16). */
export const TIEMPO_MAXIMO_MS = 5000;

/** Ejecuta un comando y devuelve su código de salida, o `null` si se cortó o falló al arrancar. */
export type Ejecutor = (comando: string, args: string[], tiempoMaximoMs: number) => Promise<number | null>;

/** Ejecutor real: `spawn` sin shell, cortado por tiempo. */
export const ejecutarSinShell: Ejecutor = (comando, args, tiempoMaximoMs) =>
  new Promise((resolver) => {
    const proceso = spawn(comando, args, { shell: false, stdio: 'ignore' });
    const temporizador = setTimeout(() => {
      proceso.kill('SIGKILL');
      resolver(null);
    }, tiempoMaximoMs);

    proceso.on('error', () => {
      clearTimeout(temporizador);
      resolver(null);
    });
    proceso.on('close', (codigo) => {
      clearTimeout(temporizador);
      resolver(codigo);
    });
  });

/** `true` si el host responde al ping. Lanza `ErrorValidacion` si no está en la lista blanca. */
export async function probar(host: string, ejecutar: Ejecutor = ejecutarSinShell): Promise<boolean> {
  if (!HOSTS_PERMITIDOS.includes(host)) {
    throw new ErrorValidacion('Host no permitido.');
  }
  const codigo = await ejecutar('ping', ['-c', '3', host], TIEMPO_MAXIMO_MS);
  return codigo === 0;
}
