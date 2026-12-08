import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';

import { calcularPrecio } from '../../src/catalogo';
import * as db from '../../src/db';
import { HOSTS_PERMITIDOS, probar, TIEMPO_MAXIMO_MS, type Ejecutor } from '../../src/services/conexion.service';
import type { Producto, UsuarioSesion } from '../../src/tipos';
import { agente, borrarUsuarioDePrueba, crearUsuarioDePrueba, prepararBase, tokenCsrf, type Agente } from '../helpers';
import { codigoDeError, contextoDe, ejecutar, type Perfil, type Resultado } from './arnes';

/**
 * Spec 009 · administración: usuarios, cambiarRol, reportePorOrigen y
 * probarConexion. Ningún test ejecuta `ping` de verdad (SC-002): el servicio
 * se prueba con un ejecutor falso y `spawn` está reemplazado por un espía.
 */

const spawnFalso = vi.hoisted(() => vi.fn());
vi.mock('child_process', async (original) => ({
  ...(await original<typeof import('child_process')>()),
  spawn: spawnFalso,
}));

const USUARIOS = 'query Usuarios { usuarios { id usuario rol } }';
const CAMBIAR_ROL = 'mutation CambiarRol($id: ID!, $rol: Rol!) { cambiarRol(usuarioId: $id, rol: $rol) { id usuario rol } }';
const REPORTE = 'query Reporte($desde: String, $hasta: String) { reportePorOrigen(desde: $desde, hasta: $hasta) { origen unidades facturado } }';
const PROBAR = 'mutation Probar($host: String!) { probarConexion(host: $host) }';
const RESETEAR = 'mutation Resetear { resetear }';
const YO = 'query Yo { yo { id usuario rol } }';
const LOGIN = 'mutation Login($u: String!, $c: String!) { login(usuario: $u, contrasena: $c) { id } }';

const CLIENTE = { usuario: 'gql_adm_cliente', contrasena: 'Cliente-009-segura' };
const ADMIN = { usuario: 'gql_adm_admin', contrasena: 'Admin-009-segura' };
const AFECTADO = { usuario: 'gql_adm_afectado', contrasena: 'Afectado-009-segura' };

const FORMATO_FECHA = 'Las fechas deben tener el formato AAAA-MM-DD.';

let idCliente = 0;
let idAdmin = 0;
let idAfectado = 0;

/** Las cuatro operaciones de la spec, con variables válidas. */
function operaciones(): Array<[string, string, Record<string, unknown>]> {
  return [
    ['usuarios', USUARIOS, {}],
    ['cambiarRol', CAMBIAR_ROL, { id: String(idCliente), rol: 'ADMIN' }],
    ['reportePorOrigen', REPORTE, {}],
    ['probarConexion', PROBAR, { host: '127.0.0.1' }],
  ];
}

/** Contexto de un admin que existe en la base (para «no cambiar el propio rol»). */
function contextoDeAdminReal() {
  const usuario: UsuarioSesion = { id: idAdmin, username: ADMIN.usuario, rol: 'admin', nombre: 'Admin' };
  return { ...contextoDe('admin'), usuario };
}

async function rolEnBase(id: number): Promise<string> {
  const { rows } = await db.query<{ rol: string }>('SELECT rol FROM usuarios WHERE id = $1', [id]);
  return rows[0]?.rol ?? '';
}

/**
 * Inserta un pedido con sus ítems por SQL (spec 009, T005), con el precio
 * unitario que da `calcularPrecio()`. No depende de `crearPedido` (spec 004).
 */
async function insertarPedido(
  items: Array<[string, number]>,
  opciones: { estado?: string; creadoEn?: string } = {}
): Promise<number> {
  const { rows } = await db.query<{ id: number }>(
    `INSERT INTO pedidos (cliente, estado, total, creado_en)
     VALUES ($1, $2, 0, COALESCE($3::timestamptz, now()))
     RETURNING id`,
    ['__administracion__', opciones.estado ?? 'PENDIENTE', opciones.creadoEn ?? null]
  );
  const pedidoId = rows[0].id;
  for (const [nombre, cantidad] of items) {
    const producto = (await db.query<Producto>('SELECT * FROM productos WHERE nombre = $1', [nombre])).rows[0];
    if (!producto) throw new Error(`El producto "${nombre}" no está en el catálogo`);
    await db.query(
      'INSERT INTO pedido_items (pedido_id, producto_id, cantidad, precio_unitario) VALUES ($1, $2, $3, $4)',
      [pedidoId, producto.id, cantidad, calcularPrecio(producto)]
    );
  }
  return pedidoId;
}

function reporte(variables: Record<string, unknown> = {}): Promise<Resultado> {
  return ejecutar(REPORTE, variables, 'admin');
}

/** POST /graphql con JSON y, si se pasa, el token anti-CSRF. */
function graphql(cliente: Agente, query: string, variables: Record<string, unknown> = {}, token?: string | null) {
  const peticion = cliente.post('/graphql').set('Content-Type', 'application/json');
  if (token) peticion.set('X-CSRF-Token', token);
  return peticion.send(JSON.stringify({ query, variables }));
}

describe('Spec 009 · administración', () => {
  beforeAll(async () => {
    await prepararBase();
    idCliente = (await crearUsuarioDePrueba(CLIENTE.usuario, CLIENTE.contrasena, 'cliente')).id ?? 0;
    idAdmin = (await crearUsuarioDePrueba(ADMIN.usuario, ADMIN.contrasena, 'admin')).id ?? 0;
    idAfectado = (await crearUsuarioDePrueba(AFECTADO.usuario, AFECTADO.contrasena, 'admin')).id ?? 0;
    expect(idCliente).toBeGreaterThan(0);
    expect(idAdmin).toBeGreaterThan(0);
    expect(idAfectado).toBeGreaterThan(0);
  });

  afterAll(async () => {
    for (const { usuario } of [CLIENTE, ADMIN, AFECTADO]) await borrarUsuarioDePrueba(usuario);
  });

  beforeEach(async () => {
    spawnFalso.mockClear();
    await db.query("UPDATE usuarios SET rol = 'cliente' WHERE id = $1", [idCliente]);
  });

  describe('Historia 1 · solo el admin administra', () => {
    test('CA-1: las cuatro operaciones responden UNAUTHENTICATED a un anónimo', async () => {
      for (const [nombre, operacion, variables] of operaciones()) {
        const resultado = await ejecutar(operacion, variables, 'anonimo');
        expect(codigoDeError(resultado), nombre).toBe('UNAUTHENTICATED');
      }
    });

    test('CA-2: las cuatro operaciones responden FORBIDDEN a cliente, barista y mozo, sin efecto', async () => {
      const perfiles: Perfil[] = ['cliente', 'barista', 'mozo'];
      for (const perfil of perfiles) {
        for (const [nombre, operacion, variables] of operaciones()) {
          const resultado = await ejecutar(operacion, variables, perfil);
          expect(codigoDeError(resultado), `${perfil} · ${nombre}`).toBe('FORBIDDEN');
        }
      }
      expect(await rolEnBase(idCliente)).toBe('cliente');
      expect(spawnFalso).not.toHaveBeenCalled();
    });
  });

  describe('Historia 2 · usuarios y roles', () => {
    test('CA-3: el admin lista todos los usuarios ordenados por id, con el rol en mayúsculas y sin hashes', async () => {
      const resultado = await ejecutar(USUARIOS, {}, 'admin');
      const { rows } = await db.query<{ id: number; username: string; rol: string }>(
        'SELECT id, username, rol FROM usuarios ORDER BY id'
      );

      expect(resultado.errors).toBeUndefined();
      expect(resultado.data?.usuarios).toEqual(
        rows.map((fila) => ({ id: String(fila.id), usuario: fila.username, rol: fila.rol.toUpperCase() }))
      );
      const json = JSON.stringify(resultado);
      expect(json).not.toContain('password');
      expect(json).not.toContain('$2');
    });

    test('CA-4: el admin pasa un cliente a BARISTA y la base guarda «barista»', async () => {
      const resultado = await ejecutar(CAMBIAR_ROL, { id: String(idCliente), rol: 'BARISTA' }, 'admin');

      expect(resultado.errors).toBeUndefined();
      expect(resultado.data?.cambiarRol).toEqual({ id: String(idCliente), usuario: CLIENTE.usuario, rol: 'BARISTA' });
      expect(await rolEnBase(idCliente)).toBe('barista');
    });

    test('CA-5: un admin no puede cambiar su propio rol', async () => {
      const resultado = await ejecutar(CAMBIAR_ROL, { id: String(idAdmin), rol: 'CLIENTE' }, contextoDeAdminReal());

      expect(codigoDeError(resultado)).toBe('BAD_USER_INPUT');
      expect(resultado.errors?.[0]?.message).toBe('No podés cambiar tu propio rol.');
      expect(await rolEnBase(idAdmin)).toBe('admin');
    });

    test('CA-6: un id inexistente o inválido responde NOT_FOUND', async () => {
      for (const id of ['99999', 'abc']) {
        const resultado = await ejecutar(CAMBIAR_ROL, { id, rol: 'BARISTA' }, 'admin');
        expect(codigoDeError(resultado), id).toBe('NOT_FOUND');
        expect(resultado.errors?.[0]?.message).toBe('Usuario no encontrado.');
      }
    });

    test('CA-7: al cambiarle el rol a un admin con sesión, su sesión se cierra', async () => {
      const afectado = agente();
      const entrada = await graphql(afectado, LOGIN, { u: AFECTADO.usuario, c: AFECTADO.contrasena });
      expect(entrada.body.errors).toBeUndefined();
      const antes = await graphql(afectado, YO, {}, await tokenCsrf(afectado));
      expect(antes.body.data.yo).toMatchObject({ usuario: AFECTADO.usuario, rol: 'ADMIN' });

      const admin = agente();
      await graphql(admin, LOGIN, { u: ADMIN.usuario, c: ADMIN.contrasena });
      const cambio = await graphql(admin, CAMBIAR_ROL, { id: String(idAfectado), rol: 'CLIENTE' }, await tokenCsrf(admin));
      expect(cambio.body.errors).toBeUndefined();

      const despues = await graphql(afectado, YO);
      expect(despues.status).toBe(200);
      expect(despues.body.data.yo).toBeNull();
    });
  });

  describe('Historia 3 · reporte por origen', () => {
    beforeEach(async () => {
      expect((await ejecutar(RESETEAR)).data?.resetear).toBe(true);
    });

    test('CA-8: agrupa por origen, ordena por facturado y excluye pastelería', async () => {
      const vacio = await reporte();
      expect(vacio.errors).toBeUndefined();
      expect(vacio.data?.reportePorOrigen).toEqual([]);

      await insertarPedido([['Espresso Pocillo Colombia', 2], ['Muffin de chocolate', 1]]);
      await insertarPedido([['Filtrado Mediano Colombia', 1], ['Espresso Pocillo Etiopía', 1]]);

      const resultado = await reporte();
      expect(resultado.errors).toBeUndefined();
      expect(resultado.data?.reportePorOrigen).toEqual([
        { origen: 'Colombia', unidades: 3, facturado: 17380 },
        { origen: 'Etiopía', unidades: 1, facturado: 6820 },
      ]);
    });

    test('CA-9: un pedido CANCELADO no se cuenta', async () => {
      await insertarPedido([['Espresso Pocillo Etiopía', 1]]);
      await insertarPedido([['Espresso Pocillo Etiopía', 5]], { estado: 'CANCELADO' });

      const resultado = await reporte();
      expect(resultado.data?.reportePorOrigen).toEqual([{ origen: 'Etiopía', unidades: 1, facturado: 6820 }]);
    });

    test('CA-10: desde y hasta son inclusivos y hasta cubre todo el día', async () => {
      await insertarPedido([['Espresso Pocillo Colombia', 1]], { creadoEn: '2026-12-01T12:00:00Z' });
      await insertarPedido([['Espresso Pocillo Etiopía', 1]], { creadoEn: '2026-12-05T12:00:00Z' });

      const primero = await reporte({ desde: '2026-12-01', hasta: '2026-12-01' });
      expect(primero.errors).toBeUndefined();
      expect(primero.data?.reportePorOrigen).toEqual([{ origen: 'Colombia', unidades: 1, facturado: 5740 }]);

      const desdeEl2 = await reporte({ desde: '2026-12-02' });
      expect(desdeEl2.data?.reportePorOrigen).toEqual([{ origen: 'Etiopía', unidades: 1, facturado: 6820 }]);
    });

    test('CA-11: una fecha con otro formato responde BAD_USER_INPUT', async () => {
      const casos: Array<Record<string, string>> = [
        { desde: '01/12/2026' },
        { desde: '2026-13-01' },
        { hasta: 'hoy' },
      ];
      for (const variables of casos) {
        const resultado = await reporte(variables);
        expect(codigoDeError(resultado), JSON.stringify(variables)).toBe('BAD_USER_INPUT');
        expect(resultado.errors?.[0]?.message).toBe(FORMATO_FECHA);
      }
    });

    test('CA-12: desde posterior a hasta responde BAD_USER_INPUT', async () => {
      const resultado = await reporte({ desde: '2026-12-05', hasta: '2026-12-01' });
      expect(codigoDeError(resultado)).toBe('BAD_USER_INPUT');
      expect(resultado.errors?.[0]?.message).toBe('La fecha desde no puede ser posterior a hasta.');
    });

    test('CA-13: un intento de inyección en la fecha da el error de formato', async () => {
      const resultado = await reporte({ desde: "2026-12-01' OR '1'='1" });
      expect(codigoDeError(resultado)).toBe('BAD_USER_INPUT');
      expect(resultado.errors?.[0]?.message).toBe(FORMATO_FECHA);
    });
  });

  describe('Historia 4 · probar conexión sin inyección de comandos', () => {
    test('CA-14: ejecuta ping con argumentos separados y devuelve true solo con código 0', async () => {
      expect(HOSTS_PERMITIDOS).toContain('127.0.0.1');

      const exito = vi.fn<Ejecutor>(async () => 0);
      expect(await probar('127.0.0.1', exito)).toBe(true);
      expect(exito).toHaveBeenCalledWith('ping', ['-c', '3', '127.0.0.1'], TIEMPO_MAXIMO_MS);

      const fallo = vi.fn<Ejecutor>(async () => 1);
      expect(await probar('127.0.0.1', fallo)).toBe(false);
    });

    test('CA-15: un host fuera de la lista blanca da «Host no permitido.» y no ejecuta nada', async () => {
      const ejecutor = vi.fn<Ejecutor>(async () => 0);
      for (const host of ['8.8.8.8', '127.0.0.1; cat /etc/passwd', '$(id)']) {
        await expect(probar(host, ejecutor)).rejects.toThrow('Host no permitido.');

        const resultado = await ejecutar(PROBAR, { host }, 'admin');
        expect(codigoDeError(resultado), host).toBe('BAD_USER_INPUT');
        expect(resultado.errors?.[0]?.message).toBe('Host no permitido.');
      }
      expect(ejecutor).not.toHaveBeenCalled();
      expect(spawnFalso).not.toHaveBeenCalled();
    });

    test('CA-16: si el ping no termina a tiempo (código null) responde false', async () => {
      expect(TIEMPO_MAXIMO_MS).toBe(5000);
      const colgado = vi.fn<Ejecutor>(async () => null);
      expect(await probar('127.0.0.1', colgado)).toBe(false);
    });
  });

  test('CA-17: las cuatro operaciones ya no responden NOT_IMPLEMENTED', async () => {
    const casos: Array<[string, Record<string, unknown>]> = [
      [USUARIOS, {}],
      [CAMBIAR_ROL, { id: String(idCliente), rol: 'MOZO' }],
      [REPORTE, {}],
      [PROBAR, { host: 'no-permitido.example' }],
    ];
    for (const [operacion, variables] of casos) {
      const resultado = await ejecutar(operacion, variables, 'admin');
      expect(codigoDeError(resultado), operacion).not.toBe('NOT_IMPLEMENTED');
    }
  });
});
