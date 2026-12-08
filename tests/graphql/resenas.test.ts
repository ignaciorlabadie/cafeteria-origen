import { beforeAll, beforeEach, describe, expect, test } from 'vitest';

import * as db from '../../src/db';
import { prepararBase } from '../helpers';
import { codigoDeError, ejecutar, USUARIOS_DE_PRUEBA, type Perfil, type Resultado } from './arnes';

/**
 * Spec 007 · reseñas: `resenas` (pública) y `crearResena` (cualquier usuario
 * con sesión). El autor sale de la sesión y el texto se guarda tal cual.
 */

const RESENAS = 'query Resenas { resenas { id autor texto puntaje creadaEn } }';
const CREAR =
  'mutation Crear($texto: String!, $puntaje: Int!) { crearResena(texto: $texto, puntaje: $puntaje) { id autor texto puntaje creadaEn } }';

const LARGO_INVALIDO = 'La reseña debe tener entre 1 y 500 caracteres.';
const PUNTAJE_INVALIDO = 'El puntaje debe estar entre 1 y 5.';

interface ResenaRecibida {
  id: string;
  autor: string;
  texto: string;
  puntaje: number;
  creadaEn: string;
}

function crear(texto: string, puntaje: number, perfil: Perfil = 'cliente'): Promise<Resultado> {
  return ejecutar(CREAR, { texto, puntaje }, perfil);
}

function creada(resultado: Resultado): ResenaRecibida {
  expect(resultado.errors).toBeUndefined();
  return resultado.data?.crearResena as ResenaRecibida;
}

async function listar(): Promise<ResenaRecibida[]> {
  const resultado = await ejecutar(RESENAS, {}, 'anonimo');
  expect(resultado.errors).toBeUndefined();
  return resultado.data?.resenas as ResenaRecibida[];
}

async function contarFilas(): Promise<number> {
  const { rows } = await db.query<{ n: number }>('SELECT count(*)::int AS n FROM comentarios');
  return rows[0].n;
}

describe('Spec 007 · reseñas', () => {
  beforeAll(async () => {
    await prepararBase();
  });

  beforeEach(async () => {
    await db.query('DELETE FROM comentarios');
  });

  describe('Historia 1 · leer reseñas', () => {
    test('CA-1: un anónimo recibe las reseñas de la más nueva a la más vieja, con creadaEn en ISO 8601', async () => {
      creada(await crear('Primera', 3));
      creada(await crear('Segunda', 4));
      creada(await crear('Tercera', 5));

      const resenas = await listar();
      expect(resenas.map((r) => r.texto)).toEqual(['Tercera', 'Segunda', 'Primera']);
      for (const resena of resenas) {
        expect(new Date(resena.creadaEn).toISOString()).toBe(resena.creadaEn);
      }
    });

    test('CA-2: una reseña vieja con calificacion o texto en NULL no aparece', async () => {
      await db.query('INSERT INTO comentarios (autor, texto, calificacion) VALUES ($1, $2, $3)', ['viejo', 'Sin puntaje', null]);
      await db.query('INSERT INTO comentarios (autor, texto, calificacion) VALUES ($1, $2, $3)', ['viejo', null, 4]);
      creada(await crear('Completa', 5));

      const resenas = await listar();
      expect(resenas.map((r) => r.texto)).toEqual(['Completa']);
    });
  });

  describe('Historia 2 · publicar una reseña', () => {
    test('CA-3: un cliente publica y la reseña vuelve con su usuario como autor y aparece primera', async () => {
      creada(await crear('Otra anterior', 2, 'barista'));

      const resena = creada(await crear('Muy rico el filtrado', 5));
      expect(resena).toMatchObject({ autor: 'cliente_prueba', texto: 'Muy rico el filtrado', puntaje: 5 });
      expect(new Date(resena.creadaEn).toISOString()).toBe(resena.creadaEn);

      const [primera] = await listar();
      expect(primera).toEqual(resena);
    });

    test('CA-4: cliente, barista, mozo y admin pueden publicar', async () => {
      const perfiles: Array<Exclude<Perfil, 'anonimo'>> = ['cliente', 'barista', 'mozo', 'admin'];
      for (const perfil of perfiles) {
        const resena = creada(await crear(`Reseña de ${perfil}`, 4, perfil));
        expect(resena.autor, perfil).toBe(USUARIOS_DE_PRUEBA[perfil].username);
      }
      expect(await contarFilas()).toBe(4);
    });

    test('CA-5: un anónimo recibe UNAUTHENTICATED y no se guarda nada', async () => {
      const resultado = await crear('Sin sesión', 5, 'anonimo');
      expect(codigoDeError(resultado)).toBe('UNAUTHENTICATED');
      expect(await contarFilas()).toBe(0);
    });

    test('CA-6: el autor no se puede elegir (el argumento no existe en el contrato)', async () => {
      const resultado = await ejecutar(
        'mutation Suplantar { crearResena(texto: "Hola", puntaje: 5, autor: "admin") { id } }',
        {},
        'cliente'
      );
      expect(codigoDeError(resultado)).toBe('GRAPHQL_VALIDATION_FAILED');
      expect(await contarFilas()).toBe(0);
    });
  });

  describe('Historia 3 · validación', () => {
    test('CA-7: un texto vacío o solo con espacios responde BAD_USER_INPUT', async () => {
      for (const texto of ['', '   ']) {
        const resultado = await crear(texto, 5);
        expect(codigoDeError(resultado), JSON.stringify(texto)).toBe('BAD_USER_INPUT');
        expect(resultado.errors?.[0]?.message).toBe(LARGO_INVALIDO);
      }
      expect(await contarFilas()).toBe(0);
    });

    test('CA-8: 501 caracteres (después de recortar) se rechazan y 500 se aceptan', async () => {
      const largo = await crear('a'.repeat(501), 5);
      expect(codigoDeError(largo)).toBe('BAD_USER_INPUT');
      expect(largo.errors?.[0]?.message).toBe(LARGO_INVALIDO);

      const justo = creada(await crear(`  ${'b'.repeat(500)}  `, 5));
      expect(justo.texto).toBe('b'.repeat(500));
      expect(await contarFilas()).toBe(1);
    });

    test('CA-9: un puntaje de 0, 6 o -1 responde BAD_USER_INPUT', async () => {
      for (const puntaje of [0, 6, -1]) {
        const resultado = await crear('Puntaje raro', puntaje);
        expect(codigoDeError(resultado), String(puntaje)).toBe('BAD_USER_INPUT');
        expect(resultado.errors?.[0]?.message).toBe(PUNTAJE_INVALIDO);
      }
      expect(await contarFilas()).toBe(0);
    });

    test('CA-10: el texto se guarda recortado', async () => {
      const resena = creada(await crear('  hola  ', 4));
      expect(resena.texto).toBe('hola');

      const { rows } = await db.query<{ texto: string }>('SELECT texto FROM comentarios');
      expect(rows.map((r) => r.texto)).toEqual(['hola']);
    });
  });

  describe('Historia 4 · el texto se guarda tal cual', () => {
    test('CA-11: un payload de XSS vuelve idéntico (el escape lo hace quien lo muestra)', async () => {
      const payload = '<img src=x onerror=alert(1)>';
      expect(creada(await crear(payload, 1)).texto).toBe(payload);

      const [leida] = await listar();
      expect(leida.texto).toBe(payload);
    });

    test('CA-12: comillas y un intento de inyección SQL se guardan literales y la tabla sigue', async () => {
      const texto = `"comillas" y 'simples' '); DROP TABLE comentarios; --`;
      expect(creada(await crear(texto, 3)).texto).toBe(texto);

      expect(await contarFilas()).toBe(1);
      const { rows } = await db.query<{ texto: string }>('SELECT texto FROM comentarios');
      expect(rows[0].texto).toBe(texto);
    });

    test('CA-13: resenas y crearResena ya no responden NOT_IMPLEMENTED', async () => {
      const lectura = await ejecutar(RESENAS, {}, 'anonimo');
      const escritura = await crear('Implementada', 5);
      expect(lectura.errors).toBeUndefined();
      expect(escritura.errors).toBeUndefined();
    });
  });
});
