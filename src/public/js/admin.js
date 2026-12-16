/* =============================================================================
   Cafetería Origen — panel de administración (spec 021)

   Habla con la API solo a través de graphql.js: consultar(operacion,
   variables) para GraphQL y subirImagen(nombre, base64) para la única ruta
   REST que queda. Las operaciones son constantes con nombre y los valores del
   usuario viajan siempre en `variables`.

   XSS: los datos de la API, del parámetro ?vista= y de los formularios se
   insertan como TEXTO (textContent / createTextNode / createElement). No se
   construye HTML con valores que pueda controlar un usuario.
   ============================================================================= */
(function () {
  'use strict';

  /* ------------------------------------------------------------ operaciones */
  var SESION_PANEL = 'query SesionPanel { yo { usuario rol } }';

  var LOGIN_PANEL =
    'mutation LoginPanel($usuario: String!, $contrasena: String!) { ' +
    'login(usuario: $usuario, contrasena: $contrasena) { usuario rol } }';

  var LOGOUT_PANEL = 'mutation LogoutPanel { logout }';

  var PANEL_ADMIN =
    'query PanelAdmin($limitePedidos: Int, $limiteProductos: Int, $limiteUsuarios: Int) { ' +
    'pedidos(limit: $limitePedidos) { id estado total creadoEn mesa { numero } } ' +
    'productos(limit: $limiteProductos) { id nombre tipo precio variedad { nombre } } ' +
    'reportePorOrigen { origen unidades facturado } ' +
    'usuarios(limit: $limiteUsuarios) { id usuario rol } }';

  var REPORTE_PANEL =
    'query ReportePanel($desde: String, $hasta: String) { ' +
    'reportePorOrigen(desde: $desde, hasta: $hasta) { origen unidades facturado } }';

  var CAMBIAR_ESTADO_PANEL =
    'mutation CambiarEstadoPanel($id: ID!, $estado: EstadoPedido!) { ' +
    'cambiarEstadoPedido(id: $id, estado: $estado) { id estado } }';

  var CAMBIAR_ROL_PANEL =
    'mutation CambiarRolPanel($usuarioId: ID!, $rol: Rol!) { ' +
    'cambiarRol(usuarioId: $usuarioId, rol: $rol) { id rol } }';

  var PROBAR_CONEXION_PANEL =
    'mutation ProbarConexionPanel($host: String!) { probarConexion(host: $host) }';

  /** Límites explícitos de las listas (falla 28). */
  var LIMITES = { limitePedidos: 50, limiteProductos: 100, limiteUsuarios: 50 };

  var ESTADOS = ['PENDIENTE', 'EN_PREPARACION', 'LISTO', 'ENTREGADO', 'CANCELADO'];
  var ROLES = ['CLIENTE', 'MOZO', 'BARISTA', 'ADMIN'];

  /* ---------------------------------------------------------------- helpers */
  function $(sel) { return document.querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  function txt(valor) {
    return valor == null ? '' : String(valor);
  }

  function elemento(etiqueta, clase, texto) {
    var el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto !== undefined) el.textContent = txt(texto);
    return el;
  }

  function vaciar(nodo) {
    while (nodo.firstChild) nodo.removeChild(nodo.firstChild);
  }

  function celda(texto, clase) {
    return elemento('td', clase || '', texto);
  }

  function crearTabla(tabla, columnas) {
    vaciar(tabla);
    var thead = document.createElement('thead');
    var cabecera = document.createElement('tr');
    columnas.forEach(function (col) {
      cabecera.appendChild(elemento('th', col.clase || '', col.texto));
    });
    thead.appendChild(cabecera);
    tabla.appendChild(thead);

    var tbody = document.createElement('tbody');
    tabla.appendChild(tbody);
    return tbody;
  }

  function filaVacia(tbody, columnas, texto) {
    var fila = document.createElement('tr');
    var td = elemento('td', 'empty', texto);
    td.colSpan = columnas;
    fila.appendChild(td);
    tbody.appendChild(fila);
  }

  function agregarKpis(contenedor, kpis) {
    vaciar(contenedor);
    kpis.forEach(function (k) {
      var tarjeta = elemento('div', 'kpi');
      tarjeta.appendChild(elemento('div', 'kpi-label', k.label));
      tarjeta.appendChild(elemento('div', 'kpi-value', k.value));
      contenedor.appendChild(tarjeta);
    });
  }

  function money(valor) {
    return Number(valor || 0).toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
  }

  function fecha(iso) {
    var d = new Date(iso);
    return isNaN(d.getTime()) ? txt(iso) : d.toLocaleString('es-AR');
  }

  function mensajeDe(err, porDefecto) {
    return err && err.message ? err.message : porDefecto;
  }

  function feedback(el, mensaje, ok) {
    el.className = 'form-feedback ' + (ok ? 'is-ok' : 'is-error');
    el.textContent = txt(mensaje);
  }

  function limpiarFeedback(el) {
    el.className = 'form-feedback';
    el.textContent = '';
  }

  function selector(clase, atributo, id, opciones, actual) {
    var select = elemento('select', clase);
    select.setAttribute(atributo, txt(id));
    opciones.forEach(function (valor) {
      var opcion = elemento('option', '', valor);
      opcion.value = valor;
      if (valor === actual) opcion.selected = true;
      select.appendChild(opcion);
    });
    return select;
  }

  /* ----------------------------------------------------------------- vistas */
  function mostrarVista(nombre) {
    $('#vista-login').hidden = nombre !== 'login';
    $('#vista-sin-permiso').hidden = nombre !== 'sin-permiso';
    $('#vista-panel').hidden = nombre !== 'panel';
  }

  function mostrarUsuario(yo) {
    var adminUser = $('#admin-user');
    vaciar(adminUser);
    if (!yo) return;
    adminUser.appendChild(document.createTextNode('Sesión de '));
    adminUser.appendChild(elemento('strong', '', yo.usuario));
    adminUser.appendChild(document.createTextNode(' · rol: '));
    adminUser.appendChild(elemento('strong', '', yo.rol));
  }

  /** D3: el panel solo para ADMIN; el resto ve el enlace a la barra. */
  function entrar(yo) {
    mostrarUsuario(yo);
    if (yo.rol !== 'ADMIN') {
      mostrarVista('sin-permiso');
      return;
    }
    mostrarVista('panel');
    if (!$('#panel-bienvenida').getAttribute('data-vista')) {
      $('#panel-bienvenida').textContent = 'Hola, ' + txt(yo.usuario);
    }
    cargarPanel();
  }

  /* ------------------------------------------------------------------ login */
  function iniciarSesion(evento) {
    evento.preventDefault();
    var caja = $('#login-feedback');
    limpiarFeedback(caja);

    consultar(LOGIN_PANEL, {
      usuario: $('#login-usuario').value,
      contrasena: $('#login-password').value,
    })
      .then(function (data) {
        $('#login-password').value = '';
        entrar(data.login);
      })
      .catch(function (err) {
        feedback(caja, mensajeDe(err, 'No pudimos iniciar sesión.'), false);
      });
  }

  function cerrarSesion() {
    consultar(LOGOUT_PANEL)
      .catch(function () { return null; })
      .then(function () {
        mostrarUsuario(null);
        mostrarVista('login');
      });
  }

  /* ------------------------------------------------------------------ panel */
  function cargarPanel() {
    var caja = $('#panel-feedback');
    return consultar(PANEL_ADMIN, LIMITES)
      .then(function (data) {
        limpiarFeedback(caja);
        var pedidos = data.pedidos || [];
        tablaPedidos($('#tabla-pedidos'), pedidos, true);
        tablaPedidos($('#tabla-ultimos'), pedidos.slice(0, 5), false);
        tablaProductos(data.productos || []);
        mostrarReporte(data.reportePorOrigen || [], pedidos.length);
        tablaUsuarios(data.usuarios || []);
      })
      .catch(function (err) {
        feedback(caja, mensajeDe(err, 'No se pudo cargar el panel.'), false);
      });
  }

  /* ---------------------------------------------------------------- pedidos */
  function tablaPedidos(tabla, pedidos, conAcciones) {
    var columnas = [
      { texto: '#' }, { texto: 'Mesa' }, { texto: 'Estado' },
      { texto: 'Total', clase: 'num' }, { texto: 'Fecha' },
    ];
    if (conAcciones) columnas.push({ texto: 'Cambiar estado' });
    var tbody = crearTabla(tabla, columnas);

    if (pedidos.length === 0) {
      filaVacia(tbody, columnas.length, 'No hay pedidos.');
      return;
    }

    pedidos.forEach(function (p) {
      var fila = document.createElement('tr');
      fila.appendChild(celda(p.id));
      fila.appendChild(celda(p.mesa ? 'Mesa ' + txt(p.mesa.numero) : 'Para retirar'));

      var estado = celda();
      estado.appendChild(elemento('span', 'badge badge-' + txt(p.estado).toLowerCase(), p.estado));
      fila.appendChild(estado);

      fila.appendChild(celda(money(p.total), 'num'));
      fila.appendChild(celda(fecha(p.creadoEn)));

      if (conAcciones) {
        var accion = celda();
        accion.appendChild(selector('sel-estado', 'data-pedido', p.id, ESTADOS, p.estado));
        fila.appendChild(accion);
      }
      tbody.appendChild(fila);
    });
  }

  /** D4: el servidor decide si la transición vale; el front muestra el resultado. */
  function cambiarEstado(evento) {
    var select = evento.target.closest('.sel-estado');
    if (!select) return;
    var caja = $('#pedidos-feedback');
    limpiarFeedback(caja);

    consultar(CAMBIAR_ESTADO_PANEL, {
      id: select.getAttribute('data-pedido'),
      estado: select.value,
    })
      .then(function (data) {
        var p = data.cambiarEstadoPedido;
        feedback(caja, 'Pedido #' + txt(p.id) + ' en ' + txt(p.estado) + '.', true);
      })
      .catch(function (err) {
        feedback(caja, mensajeDe(err, 'No se pudo cambiar el estado.'), false);
      })
      .then(cargarPanel);
  }

  /* -------------------------------------------------------------- productos */
  function tablaProductos(productos) {
    var columnas = [
      { texto: '#' }, { texto: 'Nombre' }, { texto: 'Tipo' }, { texto: 'Origen' },
      { texto: 'Precio', clase: 'num' },
    ];
    var tbody = crearTabla($('#tabla-productos'), columnas);
    if (productos.length === 0) {
      filaVacia(tbody, columnas.length, 'No hay productos.');
      return;
    }
    productos.forEach(function (p) {
      var fila = document.createElement('tr');
      fila.appendChild(celda(p.id));
      fila.appendChild(celda(p.nombre));
      fila.appendChild(celda(p.tipo));
      fila.appendChild(celda(p.variedad ? p.variedad.nombre : '—'));
      fila.appendChild(celda(money(p.precio), 'num'));
      tbody.appendChild(fila);
    });
  }

  /* --------------------------------------------------------------- imágenes */
  function subirArchivo(evento) {
    evento.preventDefault();
    var caja = $('#upload-feedback');
    var input = $('#archivo-subida');
    if (!input.files || !input.files[0]) {
      feedback(caja, 'Elegí un archivo primero.', false);
      return;
    }

    var archivo = input.files[0];
    var lector = new FileReader();
    lector.onload = function () {
      var base64 = String(lector.result).split(',')[1] || '';
      subirImagen(archivo.name, base64)
        .then(function (resultado) {
          feedback(caja, 'Imagen subida: ' + txt(resultado.url), true);
        })
        .catch(function (err) {
          feedback(caja, mensajeDe(err, 'No se pudo subir la imagen.'), false);
        });
    };
    lector.readAsDataURL(archivo);
  }

  /* --------------------------------------------------------------- reportes */
  /** D5: suma totales que ya calculó el servidor; no recalcula precios. */
  function mostrarReporte(filas, cantidadPedidos) {
    var facturado = 0;
    var unidades = 0;
    var masVendido = null;
    filas.forEach(function (f) {
      facturado += Number(f.facturado) || 0;
      unidades += Number(f.unidades) || 0;
      if (!masVendido || f.unidades > masVendido.unidades) masVendido = f;
    });
    var origen = masVendido ? txt(masVendido.origen) + ' (' + txt(masVendido.unidades) + ')' : '—';

    if (cantidadPedidos !== undefined) {
      agregarKpis($('#kpis'), [
        { label: 'Facturación por origen', value: money(facturado) },
        { label: 'Pedidos (últimos ' + LIMITES.limitePedidos + ')', value: cantidadPedidos },
        { label: 'Origen más vendido', value: origen },
      ]);
    }
    agregarKpis($('#kpis-reportes'), [
      { label: 'Facturación', value: money(facturado) },
      { label: 'Unidades', value: unidades },
      { label: 'Origen más vendido', value: origen },
    ]);

    var columnas = [
      { texto: 'Origen' }, { texto: 'Unidades', clase: 'num' }, { texto: 'Facturado', clase: 'num' },
    ];
    var tbody = crearTabla($('#tabla-reporte'), columnas);
    if (filas.length === 0) {
      filaVacia(tbody, columnas.length, 'Sin ventas en el período.');
      return;
    }
    filas.forEach(function (f) {
      var fila = document.createElement('tr');
      fila.appendChild(celda(f.origen));
      fila.appendChild(celda(f.unidades, 'num'));
      fila.appendChild(celda(money(f.facturado), 'num'));
      tbody.appendChild(fila);
    });
  }

  function consultarReporte() {
    var caja = $('#reporte-feedback');
    limpiarFeedback(caja);
    consultar(REPORTE_PANEL, {
      desde: $('#reporte-desde').value || null,
      hasta: $('#reporte-hasta').value || null,
    })
      .then(function (data) {
        mostrarReporte(data.reportePorOrigen || []);
        feedback(caja, 'Consulta realizada.', true);
      })
      .catch(function (err) {
        feedback(caja, mensajeDe(err, 'No se pudo consultar el reporte.'), false);
      });
  }

  /* --------------------------------------------------------------- usuarios */
  function tablaUsuarios(usuarios) {
    var columnas = [{ texto: '#' }, { texto: 'Usuario' }, { texto: 'Rol' }, { texto: 'Cambiar rol' }];
    var tbody = crearTabla($('#tabla-usuarios'), columnas);
    usuarios.forEach(function (u) {
      var fila = document.createElement('tr');
      fila.appendChild(celda(u.id));
      fila.appendChild(celda(u.usuario));

      var rol = celda();
      rol.appendChild(elemento('span', 'badge' + (u.rol === 'ADMIN' ? ' badge-admin' : ''), u.rol));
      fila.appendChild(rol);

      var accion = celda();
      accion.appendChild(selector('sel-rol', 'data-usuario', u.id, ROLES, u.rol));
      fila.appendChild(accion);
      tbody.appendChild(fila);
    });
  }

  function cambiarRol(evento) {
    var select = evento.target.closest('.sel-rol');
    if (!select) return;
    var caja = $('#usuarios-feedback');
    limpiarFeedback(caja);

    consultar(CAMBIAR_ROL_PANEL, {
      usuarioId: select.getAttribute('data-usuario'),
      rol: select.value,
    })
      .then(function () {
        feedback(caja, 'Rol actualizado.', true);
      })
      .catch(function (err) {
        feedback(caja, mensajeDe(err, 'No se pudo cambiar el rol.'), false);
      })
      .then(cargarPanel);
  }

  /* ----------------------------------------------------------- herramientas */
  function probarConexion(evento) {
    evento.preventDefault();
    var salida = $('#salida-conexion');
    salida.textContent = 'Probando…';

    consultar(PROBAR_CONEXION_PANEL, { host: $('#conexion-host').value })
      .then(function (data) {
        salida.textContent = data.probarConexion ? 'El servidor respondió.' : 'El servidor no respondió.';
      })
      .catch(function (err) {
        salida.textContent = mensajeDe(err, 'No se pudo probar la conexión.');
      });
  }

  /* ------------------------------------------------------------------- tabs */
  function activarTab(evento) {
    var tab = evento.target.closest('.tab');
    if (!tab) return;
    var vista = tab.getAttribute('data-vista');
    $$('.tab').forEach(function (t) { t.classList.remove('is-active'); });
    tab.classList.add('is-active');
    $$('.tab-panel').forEach(function (p) {
      p.classList.toggle('is-active', p.getAttribute('data-panel') === vista);
    });
  }

  /* ------------------------------------------------------------------- init */
  function init() {
    // El parámetro ?vista= se escribe como texto: nunca se interpreta como HTML.
    var objetivo = new URLSearchParams(window.location.search).get('vista');
    if (objetivo) {
      $('#panel-bienvenida').textContent = 'Panel ' + objetivo;
      $('#panel-bienvenida').setAttribute('data-vista', 'si');
    }

    $('#form-login').addEventListener('submit', iniciarSesion);
    $('#btn-logout').addEventListener('click', cerrarSesion);
    $('#btn-logout-sin-permiso').addEventListener('click', cerrarSesion);
    $('#btn-refrescar').addEventListener('click', cargarPanel);
    $('#tabs').addEventListener('click', activarTab);
    $('#tabla-pedidos').addEventListener('change', cambiarEstado);
    $('#tabla-usuarios').addEventListener('change', cambiarRol);
    $('#form-upload').addEventListener('submit', subirArchivo);
    $('#btn-reporte').addEventListener('click', consultarReporte);
    $('#form-conexion').addEventListener('submit', probarConexion);

    // ¿Ya hay sesión?
    consultar(SESION_PANEL)
      .then(function (data) {
        if (data.yo) entrar(data.yo);
        else mostrarVista('login');
      })
      .catch(function () { mostrarVista('login'); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
