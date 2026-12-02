/* Apartamentos Sierra · versión A «Mundo» · «A cuánto queda cada sitio»: el rodeo de la montaña.
   Sierra.alrededor.montar(el, { movimiento, densidad }) → { destruir(), elegir(id), estado() }.
   La lista (construir.mjs) ya trae cada sitio con sus minutos en coche, los km en línea recta y por carretera y, dibujado,
   el rodeo: un aro donde acaba la línea recta y un punto donde acaba la carretera (0 a 110 km). Esto le pone los filtros
   («Media hora», «Una hora», «Todo») y la ficha del sitio elegido, con la ruta en Google Maps desde la casa (un enlace:
   no se carga nada de Google). Sin JS, la lista y la tabla se leen igual. */
(function (w, d) {
  'use strict';
  var S = (w.Sierra = w.Sierra || {});
  var coma = function (v) { return (Math.round(v * 10) / 10).toFixed(1).replace('.', ',').replace(/,0$/, ''); };
  var tiempo = function (m) { return m >= 60 ? Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') + ' min' : m + ' min'; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  function montar(el) {
    var nodo = d.getElementById('datos-alrededor');
    if (!nodo) throw new Error('sin datos de alrededor');
    var D = JSON.parse(nodo.textContent);
    var filas = [].slice.call(el.querySelectorAll('.rodeo__fila'));
    var filtros = el.querySelector('.rodeo__filtros'), ficha = el.querySelector('.rodeo__ficha');
    var actual = null, hasta = 999;
    filtros.hidden = false;
    d.documentElement.classList.add('alrededor-vivo');

    function pintarFicha(id) {
      var s = D.sitios[id];
      if (!s) { ficha.hidden = true; return; }
      var url = 'https://www.google.com/maps/dir/?api=1&origin=' + D.casa.lat + ',' + D.casa.lon + '&destination=' + s.lat + ',' + s.lon + '&travelmode=driving';
      var rodeo = s.km / s.recta;
      ficha.innerHTML = '<div><h3>' + esc(s.nombre) + '</h3><p>' + esc(s.tipo) + '</p>' +
        '<p><span class="cifra">' + tiempo(s.minutos) + '</span> en coche, <span class="cifra">' + coma(s.km) + ' km</span> por ' + esc(s.carreteras.length ? s.carreteras.slice(0, 4).join(', ') : 'pistas y caminos del concejo') +
        '. En línea recta, <span class="cifra">' + coma(s.recta) + ' km</span>' + (rodeo >= 1.6 ? ': la carretera da un rodeo de ' + coma(rodeo) + ' veces la distancia.' : '.') + '</p></div>' +
        '<a class="btn btn--linea" href="' + url + '" target="_blank" rel="noopener">La ruta en Google Maps<span class="vh"> hasta ' + esc(s.nombre) + ' (se abre en otra pestaña)</span></a>';
      ficha.hidden = false;
    }
    function elegir(id) {
      actual = id;
      filas.forEach(function (f) { f.querySelector('.rodeo__btn').setAttribute('aria-pressed', String(f.dataset.sitio === id)); });
      pintarFicha(id);
    }
    function filtrar(n) {
      hasta = n;
      filas.forEach(function (f) { f.hidden = +f.dataset.min > n; });
      [].forEach.call(filtros.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', String(+b.dataset.hasta === n)); });
      if (actual && D.sitios[actual].minutos > n) elegir(null);
    }
    var alClic = function (e) {
      var b = e.target.closest('.rodeo__btn');
      if (b) { var id = b.closest('.rodeo__fila').dataset.sitio; elegir(actual === id ? null : id); return; }
      var f = e.target.closest('[data-hasta]');
      if (f) filtrar(+f.dataset.hasta);
    };
    el.addEventListener('click', alClic);
    elegir(filas[0] ? filas[0].dataset.sitio : null);
    return {
      elegir: elegir,
      estado: function () { return { actual: actual, hasta: hasta, visibles: filas.filter(function (f) { return !f.hidden; }).length }; },
      destruir: function () {
        el.removeEventListener('click', alClic);
        filtros.hidden = true; ficha.hidden = true; ficha.innerHTML = '';
        filas.forEach(function (f) { f.hidden = false; f.querySelector('.rodeo__btn').setAttribute('aria-pressed', 'false'); });
        d.documentElement.classList.remove('alrededor-vivo');
      },
    };
  }
  S.alrededor = { montar: montar };
})(window, document);
