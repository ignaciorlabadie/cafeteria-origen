(function () {
  'use strict';

  var SESION_BARRA = 'query SesionBarra { yo { usuario rol } }';

  var COLA_BARRA =
    'query ColaBarra { ' +
    'pendientes: pedidos(estado: PENDIENTE) { ' +
    '  id estado creadoEn mesa { numero } items { cantidad producto { nombre } } ' +
    '} ' +
    'enPreparacion: pedidos(estado: EN_PREPARACION) { ' +
    '  id estado creadoEn mesa { numero } items { cantidad producto { nombre } } ' +
    '} }';

  var AVANZAR_PEDIDO =
    'mutation AvanzarPedido($id: ID!, $estado: EstadoPedido!) { ' +
    'cambiarEstadoPedido(id: $id, estado: $estado) { id estado } }';

  var colaEl = document.getElementById('cola');
  var feedbackEl = document.getElementById('barra-feedback');
  var usuarioEl = document.getElementById('barra-usuario');
  var rolActual = null;
  var cargando = false;
  var timer = null;

  function texto(el, valor) {
    el.textContent = valor;
  }

  function limpiar(el) {
    while (el.firstChild) el.removeChild(el.firstChild);
  }

  function mostrarError(mensaje) {
    texto(feedbackEl, mensaje);
    feedbackEl.className = 'feedback feedback-error';
  }

  function mostrarOk(mensaje) {
    texto(feedbackEl, mensaje);
    feedbackEl.className = 'feedback feedback-ok';
  }

  function limpiarFeedback() {
    texto(feedbackEl, '');
    feedbackEl.className = 'feedback';
  }

  function enlaceAdmin() {
    var p = document.createElement('p');
    p.className = 'muted';
    p.appendChild(document.createTextNode('Iniciá sesión como barista o mozo. '));
    var a = document.createElement('a');
    a.href = '/admin.html';
    a.textContent = 'Ir al panel';
    p.appendChild(a);
    return p;
  }

  function puedeAvanzar() {
    return rolActual === 'BARISTA' || rolActual === 'ADMIN';
  }

  function siguienteEstado(estado) {
    if (estado === 'PENDIENTE') return 'EN_PREPARACION';
    if (estado === 'EN_PREPARACION') return 'LISTO';
    return null;
  }

  function etiquetaBoton(estado) {
    if (estado === 'PENDIENTE') return 'Empezar';
    if (estado === 'EN_PREPARACION') return 'Listo';
    return '';
  }

  function formatearHora(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
  }

  function tarjetaPedido(pedido) {
    var card = document.createElement('article');
    card.className = 'card barra-pedido';

    var head = document.createElement('div');
    head.className = 'panel-head';
    var titulo = document.createElement('h3');
    titulo.textContent = 'Pedido #' + pedido.id;
    var badge = document.createElement('span');
    badge.className = 'badge badge-' + String(pedido.estado).toLowerCase();
    badge.textContent = pedido.estado;
    head.appendChild(titulo);
    head.appendChild(badge);
    card.appendChild(head);

    var meta = document.createElement('p');
    meta.className = 'muted';
    var mesa = pedido.mesa ? ('Mesa ' + pedido.mesa.numero) : 'Para retirar';
    meta.textContent = mesa + ' · ' + formatearHora(pedido.creadoEn);
    card.appendChild(meta);

    var ul = document.createElement('ul');
    ul.className = 'barra-items';
    (pedido.items || []).forEach(function (item) {
      var li = document.createElement('li');
      var nombre = item.producto && item.producto.nombre ? item.producto.nombre : 'Producto';
      li.textContent = item.cantidad + ' × ' + nombre;
      ul.appendChild(li);
    });
    card.appendChild(ul);

    var sig = siguienteEstado(pedido.estado);
    if (sig && puedeAvanzar()) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-primary';
      btn.textContent = etiquetaBoton(pedido.estado);
      btn.addEventListener('click', function () {
        avanzar(pedido.id, sig, btn);
      });
      card.appendChild(btn);
    }

    return card;
  }

  function renderSeccion(titulo, pedidos) {
    var sec = document.createElement('section');
    sec.className = 'barra-seccion';
    var h2 = document.createElement('h2');
    h2.textContent = titulo;
    sec.appendChild(h2);

    if (!pedidos || pedidos.length === 0) {
      var vacio = document.createElement('p');
      vacio.className = 'muted';
      vacio.textContent = 'No hay pedidos en esta sección.';
      sec.appendChild(vacio);
      return sec;
    }
    pedidos.forEach(function (p) { sec.appendChild(tarjetaPedido(p)); });
    return sec;
  }

  function renderCola(data) {
    limpiar(colaEl);
    var pendientes = data.pendientes || [];
    var enPrep = data.enPreparacion || [];

    if (!puedeAvanzar()) {
      var aviso = document.createElement('p');
      aviso.className = 'muted';
      aviso.textContent = 'Solo barista o admin puede avanzar estados.';
      colaEl.appendChild(aviso);
    }

    if (pendientes.length === 0 && enPrep.length === 0) {
      var vacio = document.createElement('p');
      vacio.className = 'muted';
      vacio.textContent = 'No hay pedidos en la cola.';
      colaEl.appendChild(vacio);
      return;
    }

    colaEl.appendChild(renderSeccion('Pendientes', pendientes));
    colaEl.appendChild(renderSeccion('En preparación', enPrep));
  }

  /**
   * Trae la cola. Un refresco correcto borra el aviso anterior, salvo que
   * venga de avanzar un pedido (conservarAviso): ese aviso (éxito o error de
   * la mutación) tiene que quedar a la vista (020 CA-7).
   */
  function cargarCola(conservarAviso) {
    if (cargando) return Promise.resolve();
    cargando = true;
    return consultar(COLA_BARRA)
      .then(function (data) {
        renderCola(data);
        if (conservarAviso !== true) limpiarFeedback();
      })
      .catch(function (err) {
        mostrarError(err && err.message ? err.message : 'No se pudo cargar la cola.');
      })
      .then(function () { cargando = false; });
  }

  function avanzar(id, estado, boton) {
    boton.disabled = true;
    limpiarFeedback();
    consultar(AVANZAR_PEDIDO, { id: id, estado: estado })
      .then(function () {
        mostrarOk('Pedido actualizado.');
        return cargarCola(true);
      })
      .catch(function (err) {
        mostrarError(err && err.message ? err.message : 'No se pudo cambiar el estado.');
        return cargarCola(true);
      })
      .then(function () { boton.disabled = false; });
  }

  function iniciar() {
    consultar(SESION_BARRA)
      .then(function (data) {
        var yo = data && data.yo;
        if (!yo || (yo.rol !== 'BARISTA' && yo.rol !== 'MOZO' && yo.rol !== 'ADMIN')) {
          texto(usuarioEl, '');
          limpiar(colaEl);
          colaEl.appendChild(enlaceAdmin());
          return;
        }
        rolActual = yo.rol;
        texto(usuarioEl, yo.usuario + ' (' + yo.rol + ')');
        cargarCola();
        timer = setInterval(cargarCola, 10000);
      })
      .catch(function (err) {
        mostrarError(err && err.message ? err.message : 'No se pudo verificar la sesión.');
        limpiar(colaEl);
        colaEl.appendChild(enlaceAdmin());
      });
  }

  iniciar();
})();