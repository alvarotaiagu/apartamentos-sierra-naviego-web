/* Apartamentos Sierra · versión B · «La casa a esta hora»: el mando de la hora, la frase, el sol y la luna en el cielo,
   y el pie (la casa a la hora contraria). La luz la calcula Sierra.luz (js/arranque.js, en línea en el <head>) con el
   sol real de Naviego (js/sol.js) y el perfil del monte visto desde la casa.
   - En vivo: la hora de Naviego (Sierra.ahora(), con ?fecha= y ?hora= para probar), al minuto, con transición suave.
   - A mano: el deslizador, los cuatro momentos (amanecer, día, atardecer, noche), arrastrar el cielo de lado (ratón o
     dedo; en vertical la página baja) y «Ahora» para volver.
   - Sierra.hora = { fecha(), manual(), poner(fecha), vivo(), luz() }; evento «sierra:hora» con la luz en detail. */
(function (w, d) {
  'use strict';
  var S = (w.Sierra = w.Sierra || {});
  if (!S.luz || !S.sol || !S.casa) return;
  var h = d.documentElement;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var quieto = h.classList.contains('quieto');
  var portada = $('#portada'), caja = $('#hora'), frase = $('#hora-frase'), dial = $('#hora-dial');
  var sol = $('.cielo__sol'), luna = $('.cielo__luna'), escena = $('.escena');
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var hm = S.sol.hm;
  var datos = {};
  try { datos = JSON.parse($('#datos-hora').textContent); } catch (e) { /* sin datos */ }
  var casaImg = $('.escena__casa');
  if (casaImg && casaImg.complete && casaImg.naturalWidth) h.classList.add('casa-lista');
  var inicial = S.luzInicial || S.luz.para(S.ahora());
  var est = { fecha: inicial.fecha, manual: !!inicial.manual, momento: inicial.manual ? 'dia' : 'ahora', luz: inicial };

  /* ---------- la frase: qué pasa allí a esta hora (todo calculado: nada inventado) ---------- */
  function diaDe(f) { var m = S.sol.madrid(f); return { m: m, D: S.sol.dia(m.anio, m.mes, m.dia, S.casa) }; }
  function fraseDe(f, L, manual) {
    var x = diaDe(f), m = x.m, D = x.D, t = m.min;
    var cab = (manual ? 'A las ' : 'Son las ') + hm(t) + ' en Naviego: ';
    var tr = D.tramos;
    var dentro = tr.filter(function (r) { return t >= r[0] && t < r[1]; })[0];
    var siguiente = tr.filter(function (r) { return r[0] > t; })[0];
    var anterior = tr.filter(function (r) { return r[1] <= t; }).pop();
    if (L.altura < -6 || D.sale === null) {
      if (t < 720) return cab + 'aún es de noche. Amanece a las ' + hm(D.sale) + '.';
      var man = new Date(f.getTime() + 864e5), Dm = diaDe(man).D;
      return cab + 'es de noche. Mañana amanece a las ' + hm(Dm.sale) + '.';
    }
    if (t < D.sale) return cab + 'está amaneciendo; el sol sale a las ' + hm(D.sale) + (tr.length ? ' y no llega a la casa hasta las ' + hm(tr[0][0]) + ', por detrás del monte.' : '.');
    if (D.pone !== null && t >= D.pone) return cab + 'el sol se puso a las ' + hm(D.pone) + ' y está anocheciendo.';
    if (dentro) return cab + 'el sol da en la casa hasta las ' + hm(dentro[1]) + '.';
    if (!tr.length) return cab + 'el sol está fuera, pero hoy no llega a asomar por encima del monte para la casa. Se pone a las ' + hm(D.pone) + '.';
    if (!anterior) return cab + 'el sol ya ha salido, pero no asoma por encima del monte hasta las ' + hm(siguiente[0]) + '.';
    if (siguiente) return cab + 'el sol está detrás del monte; vuelve a asomar a las ' + hm(siguiente[0]) + '.';
    if (t - anterior[1] <= 30) return cab + 'el sol acaba de esconderse detrás del monte; se pone a las ' + hm(D.pone) + '.';
    return cab + 'el sol ya se escondió detrás del monte, a las ' + hm(anterior[1]) + ', y se pone a las ' + hm(D.pone) + '.';
  }

  /* ---------- el sol, la luna y el resplandor en el cielo de la portada ---------- */
  function colocarAstros(L) {
    if (!portada) return;
    var P = portada.getBoundingClientRect(), E = escena ? escena.getBoundingClientRect() : P;
    var campo = (S.casa.camara.campo || 70) / 2;
    var yH = (E.top - P.top) + E.height * 0.36;                           // la línea del monte, a ojo, en la portada
    var yTop = P.height * 0.08;
    var x = function (rel) { return 50 + Math.max(-1.15, Math.min(1.15, rel / campo)) * 42; };
    var y = function (sobre) { return Math.max(yTop, yH - sobre / 30 * (yH - yTop)); };
    var enCampo = Math.abs(L.rel) <= campo + 12;
    h.style.setProperty('--sol-x', x(L.rel).toFixed(2) + '%');
    h.style.setProperty('--sol-y', y(Math.max(0, L.altura - L.horizonte)).toFixed(1) + 'px');
    h.style.setProperty('--sol-a', L.visible && enCampo ? '1' : '0');
    h.style.setProperty('--resplandor-x', x(L.rel).toFixed(2) + '%');
    h.style.setProperty('--resplandor-y', (L.visible ? y(Math.max(0, L.altura - L.horizonte)) : yH).toFixed(1) + 'px');
    var lu = S.sol.luna(L.fecha, S.casa.lat, S.casa.lon);
    var hzL = S.casa.horizonte[Math.round(lu.az) % 360], relL = ((lu.az - S.casa.camara.rumbo + 540) % 360) - 180;
    var ve = lu.alt > hzL && Math.abs(relL) <= campo + 12 && L.altura < 2 && lu.luz > 0.04;
    h.style.setProperty('--luna-x', x(relL).toFixed(2) + '%');
    h.style.setProperty('--luna-y', y(Math.max(0, lu.alt - hzL)).toFixed(1) + 'px');
    h.style.setProperty('--luna-a', ve ? '1' : '0');
    h.style.setProperty('--luna-sombra', ((lu.fase < 0.5 ? -1 : 1) * Math.min(1.05, lu.luz * 1.05)).toFixed(3));
  }

  /* ---------- el pie: la casa a la hora contraria (el objeto se completa) ---------- */
  var pie = $('#pie'), pieFrase = $('#pie-frase');
  function pintarPie(L) {
    if (!pie) return;
    var f = L.fecha, x = diaDe(f), noche = L.franja === 'noche' || L.franja === 'atardecer';
    var otra, texto;
    if (noche) {
      var man = x.m.min >= 720 ? new Date(f.getTime() + 864e5) : f, y = diaDe(man).D;
      otra = S.luz.momento('dia', man);
      texto = (x.m.min >= 720 ? 'Mañana' : 'Hoy') + ' amanece a las ' + hm(y.sale) + (y.tramos.length ? ' y el sol llega a la casa a las ' + hm(y.tramos[0][0]) + '.' : '; el sol no llegará a asomar por encima del monte.');
    } else {
      otra = S.luz.momento('noche', f);
      texto = 'Esta tarde el sol se pone a las ' + hm(x.D.pone) + ' y a las ' + hm(x.D.nocheCivil) + ' ya es de noche en Naviego.';
    }
    S.luz.aplicar(S.luz.para(otra), pie);
    if (pieFrase) pieFrase.textContent = texto;
  }

  /* ---------- «hoy, el sol en la casa» (sección La casa) ---------- */
  function pintarHoy() {
    var el = $('#casa-hoy');
    if (!el) return;
    var x = diaDe(S.ahora()), D = x.D;
    var cuando = 'Hoy, ' + x.m.dia + ' de ' + MESES[x.m.mes - 1] + ', ';
    el.textContent = D.tramos.length
      ? cuando + 'el sol da en la casa ' + D.tramos.map(function (r) { return 'de ' + hm(r[0]) + ' a ' + hm(r[1]); }).join(' y ') + '; el resto del día lo tapa el monte. Sale a las ' + hm(D.sale) + ' y se pone a las ' + hm(D.pone) + '.'
      : cuando + 'el sol no llega a asomar por encima del monte para la casa. Sale a las ' + hm(D.sale) + ' y se pone a las ' + hm(D.pone) + '.';
    el.hidden = false;
  }

  /* ---------- pintar ---------- */
  var primera = true, diaCinta = null, pintarCinta = null;
  function pintar(fecha, suave) {
    var L = S.luz.para(fecha);
    est.fecha = fecha; est.luz = L;
    if (!suave || quieto) { h.classList.add('sin-transicion'); }
    S.luz.aplicar(L);
    colocarAstros(L);
    pintarPie(L);
    var texto = fraseDe(fecha, L, est.manual);
    if (frase && frase.textContent !== texto) frase.textContent = texto;
    if (dial) {
      var mm = S.sol.madrid(fecha).min;
      if (d.activeElement !== dial) dial.value = String(Math.round(mm / 10) * 10 % 1440);
      dial.setAttribute('aria-valuetext', hm(mm) + (est.manual ? '' : ' (ahora)'));
    }
    caja && caja.querySelectorAll('[data-momento]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.momento === est.momento)); });
    if (!suave || quieto) requestAnimationFrame(function () { requestAnimationFrame(function () { h.classList.remove('sin-transicion'); }); });
    var diaK = S.sol.madrid(fecha); diaK = diaK.anio + '-' + diaK.mes + '-' + diaK.dia;
    if (diaK !== diaCinta && pintarCinta) { diaCinta = diaK; pintarCinta(); }
    d.dispatchEvent(new CustomEvent('sierra:hora', { detail: L }));
    primera = false;
  }
  function deDia(min) {
    var m = S.sol.madrid(est.fecha);
    min = ((Math.round(min) % 1440) + 1440) % 1440;
    return new Date(S.sol.desdeMadrid(m.anio, m.mes, m.dia, Math.floor(min / 60), min % 60));
  }
  function poner(fecha, momento) { est.manual = true; est.momento = momento || null; pintar(fecha, true); }
  function vivo() { est.manual = false; est.momento = 'ahora'; pintar(S.ahora(), true); }

  if (caja) {
    caja.hidden = false;
    // la cinta del deslizador: el cielo de cada hora del día, y el tramo en que el sol da en la casa
    pintarCinta = function () {
      var x = diaDe(est.fecha), paradas = [];
      for (var i = 0; i <= 24; i++) {
        var f = new Date(S.sol.desdeMadrid(x.m.anio, x.m.mes, x.m.dia, i === 24 ? 23 : i, i === 24 ? 59 : 0));
        var L = S.luz.para(f);
        paradas.push(L.cielo[0] + ' ' + (i / 24 * 100).toFixed(1) + '%');
      }
      dial.style.setProperty('--cinta', 'linear-gradient(90deg,' + paradas.join(',') + ')');
      var tr = x.D.tramos[0], ult = x.D.tramos[x.D.tramos.length - 1];
      dial.style.setProperty('--casa-ini', tr ? (tr[0] / 14.4).toFixed(2) + '%' : '0%');
      dial.style.setProperty('--casa-fin', ult ? (ult[1] / 14.4).toFixed(2) + '%' : '0%');
    };
    dial.addEventListener('input', function () { poner(deDia(+dial.value), null); });
    caja.addEventListener('click', function (e) {
      var b = e.target.closest('[data-momento]');
      if (!b) return;
      if (b.dataset.momento === 'ahora') vivo();
      else poner(S.luz.momento(b.dataset.momento, est.fecha), b.dataset.momento);
    });
  }

  // arrastrar el cielo de lado mueve la hora (ratón y dedo; en vertical, la página baja: touch-action pan-y)
  if (portada) {
    var arr = null, ancla = 0;
    var interactivo = function (t) { return t.closest('a, button, input, label, .hora'); };
    portada.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || interactivo(e.target)) return;
      arr = { x: e.clientX, y: e.clientY, id: e.pointerId, min: S.sol.madrid(est.fecha).min, en: false };
    });
    portada.addEventListener('pointermove', function (e) {
      if (!arr || e.pointerId !== arr.id) return;
      var dx = e.clientX - arr.x, dy = e.clientY - arr.y;
      if (!arr.en) {
        if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) { if (Math.abs(dy) > 14) arr = null; return; }
        arr.en = true; portada.classList.add('arrastrando');
        try { portada.setPointerCapture(e.pointerId); } catch (er) { /* nada */ }
      }
      var min = arr.min + dx / Math.max(320, portada.clientWidth) * 720;
      if (Math.round(min / 5) !== ancla) { ancla = Math.round(min / 5); poner(deDia(Math.round(min / 5) * 5), null); }
    });
    var soltar = function () { if (arr && arr.en) portada.classList.remove('arrastrando'); arr = null; };
    portada.addEventListener('pointerup', soltar);
    portada.addEventListener('pointercancel', soltar);
  }

  // en vivo, cada medio minuto; y al volver a la pestaña
  setInterval(function () { if (!est.manual && !d.hidden) pintar(S.ahora(), true); }, 30000);
  d.addEventListener('visibilitychange', function () { if (!d.hidden && !est.manual) pintar(S.ahora(), true); });
  d.addEventListener('sierra:resize', function () { colocarAstros(est.luz); });
  addEventListener('load', function () { colocarAstros(est.luz); });

  pintar(est.fecha, false);
  pintarHoy();
  S.hora = { fecha: function () { return est.fecha; }, manual: function () { return est.manual; }, luz: function () { return est.luz; }, poner: function (f) { poner(f, null); }, vivo: vivo, frase: function () { return frase ? frase.textContent : ''; } };
})(window, document);
