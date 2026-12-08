/**
 * Límite de intentos de login (spec 008, plan.md D2).
 *
 * Cuenta cada ejecución del resolver `login`, no cada petición HTTP: varios
 * `login` con alias en una misma petición son varios intentos (falla 26).
 *
 * Dos contadores independientes: por cuenta (frena el ataque repartido entre
 * IPs) y por IP (frena el ataque contra muchas cuentas desde un lugar).
 * `MAXIMO` fallos dentro de la ventana bloquean durante `VENTANA_MS`.
 *
 * El parámetro `ahora` permite probar el vencimiento sin esperar (CA-12).
 * Los contadores viven en memoria: se pierden al reiniciar y no se comparten
 * entre instancias. Se acepta para el TP (una sola instancia), como en el TP4.
 */

export const VENTANA_MS = 15 * 60 * 1000;
export const MAXIMO = 5;

interface Registro {
  fallos: number;
  /** Momento del primer fallo de la ventana actual. */
  desde: number;
  /** Hasta cuándo queda bloqueado (0 si no lo está). */
  bloqueadoHasta: number;
}

const porCuenta = new Map<string, Registro>();
const porIp = new Map<string, Registro>();

/** Normaliza la cuenta para que cambiar mayúsculas no saltee el límite. */
export function normalizarCuenta(cuenta: string): string {
  return cuenta.trim().toLowerCase();
}

/** Devuelve el registro vigente de la clave, descartando el vencido. */
function vigente(mapa: Map<string, Registro>, clave: string, ahora: number): Registro | null {
  const registro = mapa.get(clave);
  if (!registro) return null;
  const vencioBloqueo = registro.bloqueadoHasta > 0 && ahora >= registro.bloqueadoHasta;
  const vencioVentana = registro.bloqueadoHasta === 0 && ahora - registro.desde >= VENTANA_MS;
  if (vencioBloqueo || vencioVentana) {
    mapa.delete(clave);
    return null;
  }
  return registro;
}

function estaBloqueada(mapa: Map<string, Registro>, clave: string, ahora: number): boolean {
  if (!clave) return false;
  const registro = vigente(mapa, clave, ahora);
  return registro !== null && registro.bloqueadoHasta > ahora;
}

function sumarFallo(mapa: Map<string, Registro>, clave: string, ahora: number): void {
  if (!clave) return;
  const registro = vigente(mapa, clave, ahora) ?? { fallos: 0, desde: ahora, bloqueadoHasta: 0 };
  registro.fallos += 1;
  if (registro.fallos >= MAXIMO) registro.bloqueadoHasta = ahora + VENTANA_MS;
  mapa.set(clave, registro);
}

/** `true` si la cuenta o la IP están bloqueadas. */
export function bloqueado(cuenta: string, ip: string, ahora: number = Date.now()): boolean {
  return estaBloqueada(porCuenta, normalizarCuenta(cuenta), ahora) || estaBloqueada(porIp, ip, ahora);
}

/** Registra un intento fallido para la cuenta y para la IP. */
export function registrarFallo(cuenta: string, ip: string, ahora: number = Date.now()): void {
  sumarFallo(porCuenta, normalizarCuenta(cuenta), ahora);
  sumarFallo(porIp, ip, ahora);
}

/** Un login correcto reinicia el contador de la cuenta (CA-11). */
export function registrarExito(cuenta: string): void {
  porCuenta.delete(normalizarCuenta(cuenta));
}

/** Borra todos los contadores. Solo para tests. */
export function reiniciarIntentos(): void {
  porCuenta.clear();
  porIp.clear();
}
