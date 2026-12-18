/* =============================================================================
   Cafetería Origen — lógica del sitio público (spec 019)

   Datos: todo pasa por window.consultar (js/graphql.js), el único módulo que
   habla con la red. Las operaciones son constantes con nombre y los valores
   del usuario viajan siempre en `variables`, nunca dentro del texto.

   XSS: los datos que vienen de la API, de los mensajes de error o del
   localStorage se insertan siempre como TEXTO (textContent / createTextNode /
   createElement). No se construye HTML con valores que pueda controlar un
   usuario.

   Precios: el front no calcula subtotales ni totales. El carrito muestra el
   precio unitario que devolvió la API y la cantidad; el total lo calcula el
   servidor al crear el pedido.
   ============================================================================= */
(function () {
  'use strict';

  /* ------------------------------------------------------------ operaciones */
  var CATALOGO =
    'query CatalogoSitio($filtro: FiltroProductos) { productos(filtro: $filtro) { id nombre tipo tamanio precio variedad { nombre } } }';
  var CREAR_PEDIDO =
    'mutation CrearPedido($input: NuevoPedidoInput!) { crearPedido(input: $input) { id estado total mesa { numero } } }';
  var RESENAS = 'query ResenasSitio { resenas { id autor texto puntaje } }';
  var CREAR_RESENA =
    'mutation CrearResena($texto: String!, $puntaje: Int!) { crearResena(texto: $texto, puntaje: $puntaje) { id } }';
  var SESION = 'query SesionSitio { yo { usuario rol } }';
  var LOGIN =
    'mutation LoginSitio($usuario: String!, $contrasena: String!) { login(usuario: $usuario, contrasena: $contrasena) { usuario rol } }';
  var LOGOUT = 'mutation LogoutSitio { logout }';

  var CARRITO_KEY = 'origen.carrito';
  var ETIQUETA_TIPO = { EXPRESO: 'Espresso', FILTRADO: 'Filtrado', PASTELERIA: 'Pastelería' };

  var estado = {
    tipo: '',
    origen: '',
    texto: '',
    carrito: cargarCarrito(),
    pedidoCatalogo: 0,
  };

  /* ---------------------------------------------------------------- utils */
  function $(sel) { return document.querySelector(sel); }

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

  function money(valor) {
    var n = Number(valor || 0);
    return n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
  }

  function mensajeDe(error) {
    return error && error.message ? error.message : 'Error de conexión con el servidor.';
  }

  function feedback(selector, clase, texto) {
    var el = $(selector);
    el.className = 'form-feedback' + (clase ? ' ' + clase : '');
    el.textContent = texto;
  }

  function guardarCarrito() {
    try {
      localStorage.setItem(CARRITO_KEY, JSON.stringify(estado.carrito));
    } catch (e) { /* almacenamiento no disponible */ }
  }

  function cargarCarrito() {
    try {
      var guardado = JSON.parse(localStorage.getItem(CARRITO_KEY));
      return Array.isArray(guardado) ? guardado : [];
    } catch (e) {
      return [];
    }
  }

  /* ------------------------------------------------------------- catálogo */
  function filtroActual() {
    var filtro = {};
    if (estado.tipo) filtro.tipo = estado.tipo;
    if (estado.origen) filtro.origen = estado.origen;
    if (estado.texto) filtro.texto = estado.texto;
    return filtro;
  }

  function cargarProductos() {
    // Si el usuario escribe rápido, sólo se pinta la respuesta más reciente.
    var numero = ++estado.pedidoCatalogo;
    return window.consultar(CATALOGO, { filtro: filtroActual() })
      .then(function (data) {
        if (numero !== estado.pedidoCatalogo) return;
        var productos = data.productos || [];
        renderProductos(productos);
        renderResultado(productos.length);
      })
      .catch(function (error) {
        if (numero !== estado.pedidoCatalogo) return;
        renderErrorProductos(mensajeDe(error));
      });
  }

  function renderProductos(productos) {
    var grid = $('#productos-grid');
    vaciar(grid);

    if (productos.length === 0) {
      grid.appendChild(elemento('p', 'empty', 'No encontramos productos con esos filtros.'));
      return;
    }

    productos.forEach(function (p) {
      window.__productos[p.id] = p;

      var tarjeta = elemento('article', 'product-card');

      var top = elemento('div', 'product-top');
      top.appendChild(elemento('h3', 'product-name', p.nombre));
      top.appendChild(elemento('span', 'product-price', money(p.precio)));
      tarjeta.appendChild(top);

      var tags = elemento('div', 'product-tags');
      tags.appendChild(elemento('span', 'tag', ETIQUETA_TIPO[p.tipo] || p.tipo));
      if (p.variedad) tags.appendChild(elemento('span', 'tag tag-origen', p.variedad.nombre));
      if (p.tamanio) tags.appendChild(elemento('span', 'tag', p.tamanio));
      tarjeta.appendChild(tags);

      var agregar = elemento('button', 'btn btn-ghost btn-agregar', 'Agregar');
      agregar.setAttribute('data-id', txt(p.id));
      tarjeta.appendChild(agregar);

      grid.appendChild(tarjeta);
    });
  }

  function renderResultado(cantidad) {
    var el = $('#resultado-busqueda');
    vaciar(el);

    if (estado.texto) {
      el.appendChild(document.createTextNode('Resultados para '));
      el.appendChild(elemento('strong', '', estado.texto));
      el.appendChild(document.createTextNode(' — ' + txt(cantidad) + ' producto(s)'));
    } else {
      el.textContent = txt(cantidad) + ' producto(s) en el menú';
    }
  }

  function renderErrorProductos(mensaje) {
    var grid = $('#productos-grid');
    vaciar(grid);
    vaciar($('#resultado-busqueda'));
    grid.appendChild(elemento('p', 'empty', 'No se pudo cargar el menú: ' + mensaje));
  }

  /* --------------------------------------------------------------- carrito */
  function agregarAlCarrito(productoId) {
    var producto = window.__productos[productoId];
    if (!producto) return;

    var existente = null;
    for (var i = 0; i < estado.carrito.length; i++) {
      if (String(estado.carrito[i].id) === String(productoId)) existente = estado.carrito[i];
    }
    if (existente) {
      existente.cantidad += 1;
    } else {
      estado.carrito.push({
        id: String(producto.id),
        nombre: producto.nombre,
        precio: producto.precio,
        cantidad: 1,
      });
    }
    guardarCarrito();
    renderCarrito();
  }

  function cambiarCantidad(indice, delta) {
    var item = estado.carrito[indice];
    if (!item) return;
    item.cantidad += delta;
    if (item.cantidad <= 0) estado.carrito.splice(indice, 1);
    guardarCarrito();
    renderCarrito();
  }

  function quitarDelCarrito(indice) {
    estado.carrito.splice(indice, 1);
    guardarCarrito();
    renderCarrito();
  }

  function botonCantidad(accion, indice, etiqueta) {
    var btn = elemento('button', '', etiqueta);
    btn.type = 'button';
    btn.setAttribute('data-acc', accion);
    btn.setAttribute('data-i', txt(indice));
    return btn;
  }

  function renderCarrito() {
    var cont = $('#carrito');
    var lista = $('#resumen-carrito');

    vaciar(cont);
    vaciar(lista);

    if (estado.carrito.length === 0) {
      cont.appendChild(elemento('p', 'empty', 'El carrito está vacío.'));
      return;
    }

    estado.carrito.forEach(function (item, i) {
      var fila = elemento('div', 'cart-item');

      var datos = elemento('div');
      datos.appendChild(elemento('div', 'cart-item-name', item.nombre));
      datos.appendChild(elemento('div', 'cart-item-meta', money(item.precio) + ' c/u'));
      fila.appendChild(datos);

      var cantidad = elemento('div', 'qty-control');
      cantidad.appendChild(botonCantidad('menos', i, '−'));
      cantidad.appendChild(elemento('span', '', item.cantidad));
      cantidad.appendChild(botonCantidad('mas', i, '+'));
      fila.appendChild(cantidad);

      var derecha = elemento('div');
      var quitar = elemento('button', 'link-danger', 'Quitar');
      quitar.type = 'button';
      quitar.setAttribute('data-acc', 'quitar');
      quitar.setAttribute('data-i', txt(i));
      derecha.appendChild(quitar);
      fila.appendChild(derecha);

      cont.appendChild(fila);

      var li = document.createElement('li');
      li.appendChild(elemento('span', '', txt(item.nombre) + ' × ' + txt(item.cantidad)));
      li.appendChild(elemento('span', '', money(item.precio) + ' c/u'));
      lista.appendChild(li);
    });
  }

  /* ---------------------------------------------------------------- pedidos */
  function leerMesa() {
    var valor = $('#pedido-mesa').value.trim();
    if (valor === '') return { mesaId: null };
    var numero = Number(valor);
    if (!Number.isInteger(numero) || numero < 1) {
      return { error: 'La mesa debe ser un número entero mayor que 0.' };
    }
    return { mesaId: numero };
  }

  function enviarPedido(evento) {
    evento.preventDefault();

    if (estado.carrito.length === 0) {
      feedback('#pedido-feedback', 'is-error', 'Agregá al menos un producto.');
      return;
    }

    var mesa = leerMesa();
    if (mesa.error) {
      feedback('#pedido-feedback', 'is-error', mesa.error);
      return;
    }

    feedback('#pedido-feedback', '', 'Enviando…');

    var input = {
      mesaId: mesa.mesaId,
      items: estado.carrito.map(function (item) {
        return { productoId: String(item.id), cantidad: item.cantidad };
      }),
    };

    window.consultar(CREAR_PEDIDO, { input: input })
      .then(function (data) {
        var pedido = data.crearPedido;
        var destino = pedido.mesa
          ? 'Te atendemos en la mesa ' + txt(pedido.mesa.numero) + '.'
          : 'Es para retirar en la barra.';
        feedback(
          '#pedido-feedback',
          'is-ok',
          '¡Pedido #' + txt(pedido.id) + ' recibido! Total ' + money(pedido.total) + '. ' + destino
        );
        estado.carrito = [];
        guardarCarrito();
        renderCarrito();
        $('#form-pedido').reset();
      })
      .catch(function (error) {
        // El carrito se conserva: el cliente corrige y vuelve a enviar.
        feedback('#pedido-feedback', 'is-error', 'No pudimos enviar el pedido: ' + mensajeDe(error));
      });
  }

  /* --------------------------------------------------------------- reseñas */
  function cargarResenas() {
    var cont = $('#lista-resenas');
    return window.consultar(RESENAS)
      .then(function (data) {
        var resenas = data.resenas || [];
        vaciar(cont);

        if (resenas.length === 0) {
          cont.appendChild(elemento('p', 'empty', 'Todavía no hay reseñas. ¡Sé el primero!'));
          return;
        }

        resenas.forEach(function (r) {
          var estrellas = '';
          for (var i = 0; i < Number(r.puntaje || 0); i++) estrellas += '★';

          var resena = elemento('article', 'review');
          var head = elemento('div', 'review-head');
          head.appendChild(elemento('span', 'review-author', r.autor));
          head.appendChild(elemento('span', 'review-stars', estrellas));
          resena.appendChild(head);
          resena.appendChild(elemento('p', 'review-text', r.texto));
          cont.appendChild(resena);
        });
      })
      .catch(function (error) {
        vaciar(cont);
        cont.appendChild(elemento('p', 'empty', 'No se pudieron cargar las reseñas: ' + mensajeDe(error)));
      });
  }

  function enviarResena(evento) {
    evento.preventDefault();
    feedback('#resena-feedback', '', 'Publicando…');

    window.consultar(CREAR_RESENA, {
      texto: $('#resena-texto').value,
      puntaje: Number($('#resena-calificacion').value),
    })
      .then(function () {
        feedback('#resena-feedback', 'is-ok', '¡Gracias por tu reseña!');
        $('#resena-texto').value = '';
        cargarResenas();
      })
      .catch(function (error) {
        feedback('#resena-feedback', 'is-error', 'No se pudo publicar: ' + mensajeDe(error));
      });
  }

  /* ----------------------------------------------------------------- sesión */
  function mostrarSesion(usuario) {
    var conSesion = Boolean(usuario);
    $('#form-login').hidden = conSesion;
    $('#form-resena').hidden = !conSesion;
    $('#sesion-usuario').textContent = conSesion ? txt(usuario.usuario) : '';
  }

  function cargarSesion() {
    return window.consultar(SESION)
      .then(function (data) { mostrarSesion(data.yo); })
      .catch(function () { mostrarSesion(null); });
  }

  function iniciarSesion(evento) {
    evento.preventDefault();
    feedback('#login-feedback', '', 'Ingresando…');

    window.consultar(LOGIN, {
      usuario: $('#login-usuario').value,
      contrasena: $('#login-contrasena').value,
    })
      .then(function (data) {
        feedback('#login-feedback', '', '');
        $('#form-login').reset();
        feedback('#resena-feedback', '', '');
        mostrarSesion(data.login);
      })
      .catch(function (error) {
        $('#login-contrasena').value = '';
        feedback('#login-feedback', 'is-error', mensajeDe(error));
      });
  }

  function cerrarSesion() {
    window.consultar(LOGOUT)
      .then(function () {
        feedback('#resena-feedback', '', '');
        mostrarSesion(null);
      })
      .catch(function (error) {
        feedback('#resena-feedback', 'is-error', 'No se pudo cerrar la sesión: ' + mensajeDe(error));
      });
  }

  /* ------------------------------------------------------------- listeners */
  function init() {
    window.__productos = {};

    // Filtros
    document.querySelectorAll('.chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        document.querySelectorAll('.chip').forEach(function (c) { c.classList.remove('is-active'); });
        chip.classList.add('is-active');
        estado.tipo = chip.getAttribute('data-tipo') || '';
        cargarProductos();
      });
    });

    $('#filtro-variedad').addEventListener('change', function (e) {
      estado.origen = e.target.value;
      cargarProductos();
    });

    var temporizador = null;
    $('#filtro-busqueda').addEventListener('input', function (e) {
      estado.texto = e.target.value.trim();
      clearTimeout(temporizador);
      temporizador = setTimeout(cargarProductos, 250);
    });

    // Carrito (delegación de eventos)
    $('#productos-grid').addEventListener('click', function (e) {
      var btn = e.target.closest('.btn-agregar');
      if (!btn) return;
      agregarAlCarrito(btn.getAttribute('data-id'));
    });

    $('#carrito').addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      var i = Number(btn.getAttribute('data-i'));
      var accion = btn.getAttribute('data-acc');
      if (accion === 'mas') cambiarCantidad(i, 1);
      else if (accion === 'menos') cambiarCantidad(i, -1);
      else if (accion === 'quitar') quitarDelCarrito(i);
    });

    $('#form-pedido').addEventListener('submit', enviarPedido);
    $('#form-login').addEventListener('submit', iniciarSesion);
    $('#form-resena').addEventListener('submit', enviarResena);
    $('#btn-salir').addEventListener('click', cerrarSesion);

    // Carga inicial
    cargarProductos();
    cargarResenas();
    cargarSesion();
    renderCarrito();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
