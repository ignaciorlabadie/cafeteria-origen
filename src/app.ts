import path from 'path';
import express from 'express';
import helmet from 'helmet';

import config from './config';
import { emitirTokenCsrf, verificarCsrf } from './middleware/csrf';
import { rutaNoEncontrada, manejadorErrores } from './middleware/errores';
import authRoutes from './routes/auth.routes';
import productosRoutes from './routes/productos.routes';
import pedidosRoutes from './routes/pedidos.routes';
import reportesRoutes from './routes/reportes.routes';
import comentariosRoutes from './routes/comentarios.routes';
import adminRoutes from './routes/admin.routes';
import debugRoutes from './routes/debug.routes';
import { iniciarGraphQL } from './graphql/servidor';
import { LIMITE_CUERPO_GRAPHQL, manejarCuerpoGrande } from './graphql/seguridad';

const app = express();

/**
 * Cabeceras de seguridad. La CSP es una capa extra frente al XSS: incluso si
 * algún dato llega a pintarse como HTML, el navegador no ejecuta scripts
 * inline ni eval. El rate limiting del login se agregó en la Práctica 5;
 * quedan pendientes CORS y el límite de tamaño por ruta.
 */
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        // La demo corre por HTTP en localhost: no forzar HTTPS aquí.
        upgradeInsecureRequests: null,
      },
    },
  })
);

// Falla 32 (spec 018): /graphql tiene su propio parser de 100 KB y va ANTES del
// global; el global no vuelve a leer un cuerpo ya leído. Si el cuerpo es más
// grande, responde 413 en formato GraphQL sin llegar a Apollo.
app.use('/graphql', express.json({ limit: LIMITE_CUERPO_GRAPHQL }), manejarCuerpoGrande);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// El cliente pide acá su token (anónimo o de la sesión) antes de escribir.
app.get('/api/csrf-token', emitirTokenCsrf);
// Toda petición que cambia estado debe traer el token y la cookie `csrf`.
app.use(verificarCsrf);

// Archivos subidos por el panel de administración.
app.use('/uploads', express.static(config.uploadsDir));

// Sitio web estático
app.use(express.static(path.join(__dirname, 'public')));

// --- API --------------------------------------------------------------------
app.get('/api/salud', (req, res) => {
  res.json({ ok: true, servicio: 'cafeteria-origen', hora: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/productos', productosRoutes);
app.use('/api/pedidos', pedidosRoutes);
app.use('/api/reportes', reportesRoutes);
app.use('/api/comentarios', comentariosRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/_diagnostico', debugRoutes);

// --- API GraphQL (spec 001) ---------------------------------------------------
// Va después de express.json y de verificarCsrf: /graphql NO está exento del
// token anti-CSRF del TP4 (falla 8). Apollo arranca de forma asíncrona, así que
// cada petición espera a que termine el arranque; `app` sigue siendo sincrónico.
app.use('/graphql', (req, res, next) => {
  iniciarGraphQL()
    .then((middleware) => middleware(req, res, next))
    .catch(next);
});

app.use('/api', rutaNoEncontrada);

app.use(manejadorErrores);

export default app;
