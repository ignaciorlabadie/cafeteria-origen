/// <reference types="@playwright/test" />

/**
 * Contraseñas de los usuarios de prueba para el servidor E2E (spec 022).
 *
 * Solo valen para la base PGlite en memoria que levanta el servidor E2E;
 * nunca son las de Docker ni se documentan como credenciales reales.
 */
export const CREDENCIALES_E2E = {
  admin: { username: 'admin', password: 'SEED_ADMIN_PASSWORD' },
  valentina: { username: 'valentina', password: 'SEED_VALENTINA_PASSWORD' },
  barista: { username: 'barista', password: 'SEED_BARISTA_PASSWORD' },
  mozo: { username: 'mozo', password: 'SEED_MOZO_PASSWORD' },
  cliente: { username: 'cliente', password: 'SEED_CLIENTE_PASSWORD' },
} as const;

export function passwordDe(usuario: 'admin' | 'valentina' | 'barista' | 'mozo' | 'cliente'): string {
  return process.env[CREDENCIALES_E2E[usuario].password] || CREDENCIALES_E2E[usuario].password;
}

