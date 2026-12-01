/* Apartamentos Sierra · «Alrededor, laja a laja»: las distancias como una hilada de piedra. Contrato:
   Sierra.alrededor.montar(el, { movimiento, densidad, webgl }) → { destruir(), elegir(id), filtro(n), estado() }.
   Lo que ya tiene el (la tabla) es el respaldo sin JS; en «Sobria» la tabla se queda también debajo.
   Cada laja es un sitio y su LARGO, los minutos en coche desde la casa (OSRM, data/distancias.json); su pizarra es la del
   muro de la portada (Sierra.pizarra, la misma receta). Se recorre arrastrando, con la rueda (después de tocarla, para no
   robar el scroll de la página) y con las flechas (es un grupo de opciones: flechas, Inicio y Fin). La ficha: minutos,
   km, carreteras y la ruta en Google Maps (se abre en otra pestaña). Filtros: 30 min, 1 hora, medio día (hasta 1 h 30). */
(function (w, d) {
  'use strict';
  var S = (w.Sierra = w.Sierra || {});
  var tiempoTxt = function (m) { return m >= 60 ? Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') + ' min' : m + ' min'; };
  var kmTxt = function (v) { return v < 30 ? (Math.round(v * 10) / 10).toFixed(1).replace('.', ',').replace(/,0$/, '') : String(Math.round(v)); };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var FILTROS = [[30, '30 min'], [60, '1 hora'], [90, 'Medio día'], [0, 'Todo']];

  function forma(semilla, wpx, hpx) {
    // una laja irregular (esquinas desconchadas, cantos algo combados), en píxeles y relativa a su centro
    var r = S.pizarra.azar(semilla), pts = [], h = hpx;
    var j = function (a) { return (r() - 0.5) * 2 * a * h; };
    var x0 = -wpx / 2, x1 = wpx / 2, y0 = -hpx / 2, y1 = hpx / 2;
    var esq = [[x0 + j(0.05), y1 + j(0.04)], [x1 + j(0.05), y1 + j(0.04)], [x1 + j(0.05), y0 + j(0.04)], [x0 + j(0.05), y0 + j(0.04)]];
    esq.forEach(function (c, i) {
      var a = 0.08 + 0.22 * r(), b = 0.08 + 0.22 * r(), prev = esq[(i + 3) % 4], sig = esq[(i + 1) % 4];
      var hacia = function (q, dd) { var L = Math.hypot(q[0] - c[0], q[1] - c[1]) || 1; dd = Math.min(dd * h, L * 0.4); return [c[0] + (q[0] - c[0]) * dd / L, c[1] + (q[1] - c[1]) * dd / L]; };
      pts.push(hacia(prev, a), hacia(sig, b));
    });
    return pts;
  }

  function montar(el, op) {
    var nodo = d.getElementById('datos-alrededor');
    if (!nodo) throw new Error('sin distancias');
    if (!S.pizarra) throw new Error('sin la pizarra del muro');
    var D = JSON.parse(nodo.textContent);
    var ids = D.orden.slice().sort(function (a, b) { return D.sitios[a].minutos - D.sitios[b].minutos || D.sitios[a].km - D.sitios[b].km; });
    var movil = w.matchMedia('(max-width: 699px)').matches;
    var porMin = movil ? 3.3 : 5.2, alto = movil ? 22 : 30;
    var caja = d.createElement('div');
    caja.className = 'alr';
    caja.innerHTML =
      '<div class="alr__filtros" role="group" aria-label="Hasta dónde quieres ir">' + FILTROS.map(function (f, i) { return '<button type="button" class="alr__filtro" data-filtro="' + f[0] + '" aria-pressed="' + (i === 3) + '">' + f[1] + '</button>'; }).join('') + '</div>' +
      '<div class="alr__pista" tabindex="-1"><div class="alr__hilada" role="radiogroup" aria-label="Los sitios, del más cercano al más lejano: el largo de cada laja son sus minutos en coche">' +
      ids.map(function (id, i) {
        var s = D.sitios[id], wpx = Math.round(s.minutos * porMin);
        return '<button type="button" role="radio" class="alr__sitio" id="alr-' + id + '" data-sitio="' + id + '" aria-checked="false" tabindex="' + (i ? -1 : 0) + '" style="--w:' + wpx + 'px;--h:' + alto + 'px"><span class="alr__laja" aria-hidden="true"></span><span class="alr__min">' + tiempoTxt(s.minutos) + '</span><span class="alr__nombre">' + esc(s.nombre) + '</span></button>';
      }).join('') + '</div></div>' +
      '<p class="alr__ayuda">Arrastra la hilada, gira la rueda encima o usa las flechas.</p>' +
      '<div class="alr__ficha" aria-live="polite"></div>';
    el.insertBefore(caja, el.firstChild);
    el.classList.add('es-vivo');
    var pista = caja.querySelector('.alr__pista'), ficha = caja.querySelector('.alr__ficha');
    var botones = [].slice.call(caja.querySelectorAll('.alr__sitio'));
    var filtroBtns = [].slice.call(caja.querySelectorAll('.alr__filtro'));
    var est = { id: null, filtro: 0 };

    // la pizarra de cada laja (la misma del muro), pintada a la resolución de la pantalla
    var dpr = Math.min(w.devicePixelRatio || 1, 2);
    botones.forEach(function (b, i) {
      var id = b.dataset.sitio, s = D.sitios[id], wpx = Math.round(s.minutos * porMin), pts = forma(9000 + i * 37, wpx, alto);
      var flat = []; pts.forEach(function (p) { flat.push(p[0], p[1]); });
      try {
        var sp = S.pizarra.pintarLaja(flat, alto, 777 + i * 131, dpr);
        var c = sp.c;
        c.style.left = (wpx / 2 - sp.ox / dpr) + 'px'; c.style.top = (alto / 2 - sp.oy / dpr) + 'px';
        c.style.width = (c.width / dpr) + 'px'; c.style.height = (c.height / dpr) + 'px';
        c.style.right = 'auto'; c.style.bottom = 'auto';
        b.querySelector('.alr__laja').appendChild(c);
      } catch (er) { b.querySelector('.alr__laja').style.background = '#6D6A65'; }
    });

    function visibles() { return botones.filter(function (b) { return !b.hidden; }); }
    function pintarFicha() {
      var s = D.sitios[est.id];
      var url = 'https://www.google.com/maps/dir/?api=1&origin=' + D.casa.lat + ',' + D.casa.lon + '&destination=' + s.lat + ',' + s.lon + '&travelmode=driving';
      ficha.innerHTML = '<div><h3 class="alr__ficha-nombre">' + esc(s.nombre) + '</h3><p class="alr__ficha-tipo">' + esc(s.tipo) + '</p></div>' +
        '<dl class="alr__ficha-cifras"><div><dt>En coche</dt><dd class="gorda">' + tiempoTxt(s.minutos) + '</dd></div><div><dt>Distancia</dt><dd class="gorda">' + kmTxt(s.km) + ' km</dd></div></dl>' +
        '<p class="alr__ficha-por"><span>Por ' + esc(s.carreteras.length ? s.carreteras.slice(0, 4).join(', ') : 'carreteras locales del concejo') + '</span><a class="btn btn--linea btn--peq" href="' + url + '" target="_blank" rel="noopener">Ver la ruta en Google Maps<span class="vh"> (se abre en otra pestaña)</span></a></p>';
    }
    function centrar(b, suave) {
      var objetivo = b.offsetLeft - (pista.clientWidth - b.offsetWidth) / 2;
      pista.scrollTo({ left: Math.max(0, objetivo), behavior: suave && op.movimiento ? 'smooth' : 'auto' });
    }
    function elegir(id, enfocar, suave) {
      var b = caja.querySelector('#alr-' + id);
      if (!b || b.hidden) return;
      est.id = id;
      botones.forEach(function (x) { var si = x === b; x.setAttribute('aria-checked', String(si)); x.tabIndex = si ? 0 : -1; });
      pintarFicha();
      centrar(b, suave);
      if (enfocar) b.focus({ preventScroll: true });
    }
    function filtro(n) {
      est.filtro = n;
      filtroBtns.forEach(function (f) { f.setAttribute('aria-pressed', String(+f.dataset.filtro === n)); });
      botones.forEach(function (b) { b.hidden = n > 0 && D.sitios[b.dataset.sitio].minutos > n; });
      var v = visibles();
      if (!v.some(function (b) { return b.dataset.sitio === est.id; })) elegir(v[v.length - 1].dataset.sitio, false, true);
      else centrar(caja.querySelector('#alr-' + est.id), true);
    }

    // arrastrar con el ratón (en táctil, el desplazamiento horizontal es el del navegador)
    var arr = null, movido = false, tocada = false;
    var onDown = function (e) { if (e.pointerType !== 'mouse' || e.button !== 0) return; arr = { x: e.clientX, s: pista.scrollLeft }; movido = false; tocada = true; };
    var onMove = function (e) { if (!arr) return; var dx = e.clientX - arr.x; if (Math.abs(dx) > 4) { movido = true; pista.classList.add('es-arrastre'); } if (movido) pista.scrollLeft = arr.s - dx; };
    var onUp = function () { arr = null; pista.classList.remove('es-arrastre'); };
    var onRueda = function (e) {
      if (!tocada || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      var max = pista.scrollWidth - pista.clientWidth;
      if (max <= 0) return;
      if ((e.deltaY < 0 && pista.scrollLeft <= 0) || (e.deltaY > 0 && pista.scrollLeft >= max - 1)) return;   // en los extremos, la página sigue
      e.preventDefault();
      pista.scrollLeft += e.deltaY;
    };
    var onClic = function (e) {
      var f = e.target.closest('.alr__filtro');
      if (f) { filtro(+f.dataset.filtro); return; }
      var b = e.target.closest('.alr__sitio');
      if (b) { if (movido) { movido = false; return; } tocada = true; elegir(b.dataset.sitio, false, true); }
    };
    var onTecla = function (e) {
      var b = e.target.closest('.alr__sitio');
      if (!b) return;
      var v = visibles(), i = v.indexOf(b), j = { ArrowLeft: i - 1, ArrowUp: i - 1, ArrowRight: i + 1, ArrowDown: i + 1, Home: 0, End: v.length - 1 }[e.key];
      if (j === undefined) return;
      e.preventDefault();
      tocada = true;
      j = Math.max(0, Math.min(v.length - 1, j));
      elegir(v[j].dataset.sitio, true, true);
    };
    var onFoco = function () { tocada = true; };
    pista.addEventListener('pointerdown', onDown);
    w.addEventListener('pointermove', onMove, { passive: true });
    w.addEventListener('pointerup', onUp);
    pista.addEventListener('wheel', onRueda, { passive: false });
    caja.addEventListener('click', onClic);
    caja.addEventListener('keydown', onTecla);
    caja.addEventListener('focusin', onFoco);
    elegir(ids[0], false, false);
    el.dataset.montado = '1';

    return {
      elegir: function (id) { elegir(id, false, false); },
      filtro: filtro,
      estado: function () { return { id: est.id, filtro: est.filtro, visibles: visibles().map(function (b) { return b.dataset.sitio; }), scroll: pista.scrollLeft, ancho: pista.scrollWidth, caja: pista.clientWidth }; },
      destruir: function () {
        pista.removeEventListener('pointerdown', onDown); w.removeEventListener('pointermove', onMove); w.removeEventListener('pointerup', onUp);
        pista.removeEventListener('wheel', onRueda); caja.removeEventListener('click', onClic); caja.removeEventListener('keydown', onTecla); caja.removeEventListener('focusin', onFoco);
        caja.remove(); el.classList.remove('es-vivo');
      },
    };
  }
  S.alrededor = { montar: montar };
})(window, document);
