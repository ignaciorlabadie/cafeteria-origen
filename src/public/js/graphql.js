/* =============================================================================
   Cafetería Origen — cliente GraphQL del front (spec 019)

   Es el ÚNICO archivo del front que hace fetch. Las pantallas llaman a
   window.consultar(operacion, variables):

   - La operación es una constante con nombre (query/mutation Nombre). Los
     valores del usuario viajan siempre en `variables`, nunca interpolados.
   - Resuelve con `data`. Rechaza con un Error { message, code } si la
     respuesta trae `errors` (aunque el HTTP sea 200), si el servidor responde
     fuera del formato GraphQL ({ error }) o si falla la conexión.
   - Reenvía el token anti-CSRF de la cookie `csrf` en X-CSRF-Token (doble
     envío del TP4). La cookie se lee en cada llamada: el login la renueva.
   ============================================================================= */
(function () {
  'use strict';

  var ENDPOINT = '/graphql';
  var ERROR_CONEXION = 'Error de conexión con el servidor.';
  var OPERACION_CON_NOMBRE = /^\s*(query|mutation)\s+[A-Za-z_][A-Za-z0-9_]*/;

  /** Códigos para las respuestas que no llegan a Apollo (middlewares del TP4). */
  var CODIGO_POR_ESTADO = {
    400: 'BAD_USER_INPUT',
    401: 'UNAUTHENTICATED',
    403: 'FORBIDDEN',
    404: 'NOT_FOUND',
    413: 'BAD_USER_INPUT',
    429: 'TOO_MANY_REQUESTS',
  };

  function errorConCodigo(mensaje, codigo) {
    var error = new Error(mensaje);
    error.code = codigo;
    return error;
  }

  function leerCookie(nombre) {
    var partes = String(document.cookie || '').split(';');
    for (var i = 0; i < partes.length; i++) {
      var igual = partes[i].indexOf('=');
      if (igual < 0) continue;
      if (partes[i].slice(0, igual).trim() === nombre) {
        try {
          return decodeURIComponent(partes[i].slice(igual + 1).trim());
        } catch (e) {
          return '';
        }
      }
    }
    return '';
  }

  function interpretar(respuesta) {
    var cuerpo = respuesta.cuerpo;

    if (cuerpo && Array.isArray(cuerpo.errors) && cuerpo.errors.length > 0) {
      var primero = cuerpo.errors[0] || {};
      var codigo = primero.extensions && primero.extensions.code;
      throw errorConCodigo(
        typeof primero.message === 'string' ? primero.message : ERROR_CONEXION,
        typeof codigo === 'string' ? codigo : 'INTERNAL_SERVER_ERROR'
      );
    }

    if (cuerpo && typeof cuerpo.error === 'string') {
      throw errorConCodigo(cuerpo.error, CODIGO_POR_ESTADO[respuesta.status] || 'INTERNAL_SERVER_ERROR');
    }

    if (cuerpo && typeof cuerpo === 'object' && 'data' in cuerpo) return cuerpo.data;

    throw errorConCodigo(ERROR_CONEXION, 'INTERNAL_SERVER_ERROR');
  }

  function consultar(operacion, variables) {
    if (typeof operacion !== 'string' || !OPERACION_CON_NOMBRE.test(operacion)) {
      return Promise.reject(errorConCodigo('La operación debe tener nombre.', 'BAD_USER_INPUT'));
    }

    var headers = { 'Content-Type': 'application/json' };
    var token = leerCookie('csrf');
    if (token) headers['X-CSRF-Token'] = token;

    var pedido = fetch(ENDPOINT, {
      method: 'POST',
      credentials: 'same-origin',
      headers: headers,
      body: JSON.stringify({ query: operacion, variables: variables || {} }),
    }).then(function (res) {
      return res.json().then(function (cuerpo) {
        return { status: res.status, cuerpo: cuerpo };
      });
    });

    // Red caída o cuerpo que no es JSON: mensaje genérico. Los errores de
    // `interpretar` no pasan por acá porque se lanzan en el mismo `then`.
    return pedido.then(interpretar, function () {
      throw errorConCodigo(ERROR_CONEXION, 'INTERNAL_SERVER_ERROR');
    });
  }

  window.consultar = consultar;
})();
