/**
 * Contraseñas de los usuarios de prueba para el servidor E2E (spec 022).
 *
 * Solo valen para la base PGlite en memoria que levanta el servidor E2E;
 * nunca son las de Docker ni se documentan como credenciales reales.
 *
 * Única fuente: `playwright.config.ts` las pasa al servidor como
 * SEED_*_PASSWORD y los tests las leen de acá. El proceso de los tests no
 * recibe el `env` del webServer, así que no puede leerlas de process.env.
 */
export type UsuarioE2E = 'admin' | 'valentina' | 'barista' | 'mozo' | 'cliente';

const CONTRASENAS: Record<UsuarioE2E, string> = {
  admin: 'e2e-admin-2026',
  valentina: 'e2e-valentina-2026',
  barista: 'e2e-barista-2026',
  mozo: 'e2e-mozo-2026',
  cliente: 'e2e-cliente-2026',
};

export function passwordDe(usuario: UsuarioE2E): string {
  return CONTRASENAS[usuario];
}

/** Variables SEED_*_PASSWORD para el `env` del servidor E2E. */
export function envSemillas(): Record<string, string> {
  return {
    SEED_ADMIN_PASSWORD: CONTRASENAS.admin,
    SEED_VALENTINA_PASSWORD: CONTRASENAS.valentina,
    SEED_BARISTA_PASSWORD: CONTRASENAS.barista,
    SEED_MOZO_PASSWORD: CONTRASENAS.mozo,
    SEED_CLIENTE_PASSWORD: CONTRASENAS.cliente,
  };
}
