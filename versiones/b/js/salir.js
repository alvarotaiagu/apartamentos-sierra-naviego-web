/* Apartamentos Sierra · versión B · «Si sales ahora»: la pieza de distancias. Para cada sitio, la hora a la que llegas
   saliendo de casa a la hora elegida (minutos de OSRM, ../../data/distancias.json) y cuánta luz te queda ALLÍ (la puesta
   de sol astronómica calculada para las coordenadas de cada sitio con js/sol.js, sin contar sus montes). La barra de
   cada viaje lleva los colores del cielo de esas horas. Sale a la hora de la portada y se cambia con su deslizador.
   Contrato: Sierra.salir.montar(el, { movimiento, densidad }) → { destruir() }. El HTML de el (la tabla) es el respaldo. */
(function (w, d) {
  'use strict';
  var S = (w.Sierra = w.Sierra || {});
  var ESCALA = 120;  // minutos que mide el eje (el sitio más lejos, Oviedo, está a 97)
  function montar(el) {
    var R = JSON.parse(d.getElementById('datos-salir').textContent);
    if (!S.sol || !S.luz) throw new Error('sin el sol');
    var hm = S.sol.hm;
    var sitios = R.sitios.slice().sort(function (a, b) { return a.minutos - b.minutos || a.km - b.km; });
    var ruta = function (s) { return 'https://www.google.com/maps/dir/?api=1&origin=' + R.casa.lat + ',' + R.casa.lon + '&destination=' + s.lat + ',' + s.lon + '&travelmode=driving'; };
    var raiz = d.createElement('div');
    raiz.className = 'salir__vivo';
    raiz.innerHTML =
      '<div class="salir__mando">' +
      '<label class="salir__eti" for="salir-hora">Sales de casa a las <output id="salir-txt" class="cifra" for="salir-hora"></output></label>' +
      '<input class="salir__rango" type="range" id="salir-hora" min="0" max="1430" step="10">' +
      '<button type="button" class="btn btn--linea btn--peq" data-salir="ahora">A la hora de arriba</button>' +
      '</div>' +
      '<div class="salir__eje" aria-hidden="true"><span>salida</span><span>+30 min</span><span>+1 h</span><span>+1 h 30</span><span>+2 h</span></div>' +
      '<ol class="salir__lista">' + sitios.map(function (s) {
        return '<li><a class="salir__fila" data-sitio="' + s.id + '" href="' + ruta(s) + '" target="_blank" rel="noopener" style="--min:' + s.minutos + '">' +
          '<span class="salir__nombre"><b>' + s.nombre + '</b><small>' + s.tipo + '</small></span>' +
          '<span class="salir__barra"><span class="salir__viaje"></span></span>' +
          '<span class="salir__llega"><b class="cifra"></b><span></span></span>' +
          '<span class="vh"> (ruta en Google Maps; se abre en otra pestaña)</span></a></li>';
      }).join('') + '</ol>';
    el.appendChild(raiz);
    el.classList.add('es-vivo');
    var rango = raiz.querySelector('#salir-hora'), txt = raiz.querySelector('#salir-txt');
    var propio = false, base = S.hora ? S.hora.fecha() : S.ahora();

    function deDia(f, min) { var m = S.sol.madrid(f); return new Date(S.sol.desdeMadrid(m.anio, m.mes, m.dia, Math.floor(min / 60), min % 60)); }
    function pintar(salida) {
      var m = S.sol.madrid(salida), t0 = m.min;
      txt.textContent = hm(t0);
      if (d.activeElement !== rango) rango.value = String(Math.round(t0 / 10) * 10 % 1440);
      rango.setAttribute('aria-valuetext', hm(t0));
      // la cinta: el cielo de Naviego cada 10 minutos del viaje
      var paradas = [];
      for (var k = 0; k <= ESCALA; k += 10) paradas.push(S.luz.para(new Date(salida.getTime() + k * 60000)).cielo[0] + ' ' + (k / ESCALA * 100).toFixed(1) + '%');
      el.style.setProperty('--banda', 'linear-gradient(90deg,' + paradas.join(',') + ')');
      sitios.forEach(function (s) {
        var fila = raiz.querySelector('[data-sitio="' + s.id + '"]');
        var llega = new Date(salida.getTime() + s.minutos * 60000), ml = S.sol.madrid(llega), tl = ml.min + (ml.dia !== m.dia ? 1440 : 0);
        var D = S.sol.dia(ml.anio, ml.mes, ml.dia, { lat: s.lat, lon: s.lon, horizonte: null }), tm = ml.min;
        var luz;
        if (tm < D.sale) luz = 'aún de noche allí: amanece a las ' + hm(D.sale);
        else if (tm < D.pone) { var q = D.pone - tm; luz = 'te quedan ' + (q >= 60 ? Math.floor(q / 60) + ' h ' + String(q % 60).padStart(2, '0') + ' min' : q + ' min') + ' de sol: allí se pone a las ' + hm(D.pone); }
        else if (tm < D.nocheCivil) luz = 'con la última luz: el sol se puso a las ' + hm(D.pone);
        else luz = 'de noche: el sol se puso a las ' + hm(D.pone);
        fila.querySelector('.salir__llega b').textContent = 'Llegas a las ' + hm(tl);
        fila.querySelector('.salir__llega span').textContent = luz;
        fila.dataset.luz = tm < D.sale || tm >= D.nocheCivil ? 'noche' : tm >= D.pone ? 'ultima' : 'sol';
      });
      el.dataset.salida = hm(t0);
    }
    var alHora = function (e) { if (!propio) { base = e.detail.fecha; pintar(base); } };
    var alRango = function () { propio = true; pintar(deDia(base, +rango.value)); };
    var alClic = function (e) { if (e.target.closest('[data-salir="ahora"]')) { propio = false; base = S.hora ? S.hora.fecha() : S.ahora(); pintar(base); } };
    d.addEventListener('sierra:hora', alHora);
    rango.addEventListener('input', alRango);
    raiz.addEventListener('click', alClic);
    pintar(base);
    return {
      estado: function () { return { salida: el.dataset.salida, filas: sitios.length }; },
      destruir: function () { d.removeEventListener('sierra:hora', alHora); raiz.remove(); el.classList.remove('es-vivo'); el.style.removeProperty('--banda'); },
    };
  }
  S.salir = { montar: montar };
})(window, document);
