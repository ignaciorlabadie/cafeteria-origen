import express from 'express';
import fs from 'fs';
import path from 'path';

import config from '../config';
import { requiereSesion, requiereRol } from '../middleware/auth';
import {
  texto,
  ErrorValidacion,
  validarExtension,
  validarMagicNumber,
  validarTamaño,
  nombreArchivoSeguro,
} from '../validacion';

const router = express.Router();

/** Sólo imágenes: un .html/.svg se ejecutaría como HTML en el propio origen. */
const EXTENSIONES_IMAGEN = ['.png', '.jpg', '.jpeg', '.webp'];
const TAMANO_MAXIMO = 2 * 1024 * 1024; // 2 MB
const MIME_IMAGENES: Record<string, Buffer[]> = {
  'image/png': [Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
  'image/jpeg': [Buffer.from([0xff, 0xd8, 0xff])],
  'image/webp': [Buffer.from('RIFF')],
};

/**
 * Rutas del panel de administración que se mantienen como REST.
 *
 * Toda la API de dominio se fue a GraphQL; esta es la única ruta REST que
 * queda, porque subir archivos por GraphQL agrega riesgos que no vale la pena
 * asumir (falla del TP4 conservada).
 *
 * AUTH-14: exige sesión y rol admin. CSRF se aplica de forma global en
 * src/app.ts mediante `verificarCsrf`.
 */
router.use(requiereSesion);
router.use(requiereRol('admin'));

/**
 * POST /api/admin/imagenes
 *
 * Práctica 4: lista blanca de extensiones de imagen, comprobación del tipo
 * MIME real por magic number, límite de tamaño y nombre generado en el
 * servidor. El nombre del cliente nunca decide la ruta de escritura.
 */
router.post('/imagenes', express.json({ limit: '8mb' }), (req, res, next) => {
  try {
    const nombre = texto(req.body?.nombre, 1, 200, 'nombre');
    const contenidoBase64 = texto(req.body?.contenidoBase64, 1, 11_000_000, 'contenidoBase64');

    // Sólo el nombre base: se descarta cualquier "../" que viniera del cliente.
    const extension = validarExtension(
      path.extname(path.basename(nombre)),
      EXTENSIONES_IMAGEN
    );
    const buffer = Buffer.from(contenidoBase64, 'base64');
    validarTamaño(buffer.length, TAMANO_MAXIMO);
    validarMagicNumber(buffer, MIME_IMAGENES);

    // Defensa en profundidad: aunque el nombre viniera saneado, verificamos
    // que el destino resuelto siga dentro de uploads/.
    const archivo = nombreArchivoSeguro(extension);
    const raiz = path.resolve(config.uploadsDir) + path.sep;
    const destino = path.resolve(config.uploadsDir, archivo);
    if (!destino.startsWith(raiz)) {
      throw new ErrorValidacion('Ruta de destino no permitida.');
    }

    fs.mkdirSync(config.uploadsDir, { recursive: true });
    fs.writeFileSync(destino, buffer);

    res.json({
      mensaje: 'Archivo subido.',
      url: `/uploads/${archivo}`,
      bytes: buffer.length,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
