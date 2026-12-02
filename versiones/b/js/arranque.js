/* Apartamentos Sierra · versión B · arranque (va EN LÍNEA en el <head>, después de ahora.js y sol.js, para que la
   página pinte ya con la luz de su hora y no salte de día a noche al cargar).
   - Clases: js, revision y densidad-sobria (MANDO DE MAQUETA, solo con ?revision), quieto (movimiento reducido).
   - Sierra.luz.para(fecha) → la luz de Naviego a esa hora: altura y rumbo del sol, si asoma por encima del monte para la
     casa (Sierra.casa.horizonte), la franja (amanecer, día, atardecer, noche: la paleta de la página) y los valores
     visuales (colores del cielo, filtro y tinte de la foto, luz lateral, ventanas encendidas, estrellas).
   - Sierra.luz.aplicar(luz) los escribe como variables CSS en <html> (y data-franja, data-cielo).
   - Sierra.luz.momento(nombre, fecha) → la hora de «amanecer», «dia», «atardecer» o «noche» de ese día, calculada.
   Sin JS: la página es de día (data-franja="dia" en el HTML y los colores por defecto del CSS). Con movimiento reducido
   también arranca de día (encargo: «la casa de día, quieta y completa»), y la hora se puede cambiar a mano. */
(function (w, d) {
  'use strict';
  var h = d.documentElement, S = (w.Sierra = w.Sierra || {});
  h.classList.add('js');
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) { /* nada */ }
  if (!location.hash) w.scrollTo(0, 0);
  var q = null;
  try { q = new URLSearchParams(location.search); } catch (e) { /* nada */ }
  // MANDO DE MAQUETA (no viaja al cliente): solo con ?revision
  if (q && q.has('revision')) {
    h.classList.add('revision');
    if (q.get('densidad') === 'sobria') h.classList.add('densidad-sobria');
  }
  // fin del MANDO DE MAQUETA
  var quieto = !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (quieto) h.classList.add('quieto');

  var lisa = function (a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  var rgb = function (hex) { var n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  var hex = function (c) { return '#' + c.map(function (v) { return Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0'); }).join(''); };
  var mezcla = function (a, b, t) { var x = rgb(a), y = rgb(b); return hex([0, 1, 2].map(function (i) { return x[i] + (y[i] - x[i]) * t; })); };
  var lum = function (c) { return rgb(c).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce(function (s, v, i) { return s + v * [0.2126, 0.7152, 0.0722][i]; }, 0); };

  // el cielo de Naviego según la altura del sol: cénit, medio y horizonte (el de día, claro: el texto va oscuro encima)
  // (a 4,5° hay un SALTO a propósito: entre el cielo oscuro del alba o del ocaso y el claro de día no hay ningún color
  // intermedio sobre el que se lea bien ni el texto claro ni el oscuro; la transición CSS de 1,6 s lo suaviza)
  var CIELO = [
    [-18, '#060a17', '#0a1124', '#0f1730'], [-10, '#0a1331', '#121d44', '#1d2952'], [-6, '#152251', '#262f5f', '#5a4f78'],
    [-3, '#22356c', '#363f74', '#b07a83'], [0, '#2d4783', '#454b80', '#eb9f80'], [3, '#38579a', '#44528a', '#f4c59c'],
    [4.5, '#3d5c99', '#46548a', '#f3cfa8'], [4.5, '#8db3dd', '#c1d2e6', '#f1dcc6'], [14, '#9cc3e8', '#cde0f1', '#eaf0ef'], [40, '#94bfe8', '#c8def2', '#e8f0f3']];
  function cielo(alt) {
    if (alt <= CIELO[0][0]) return CIELO[0].slice(1);
    for (var i = 1; i < CIELO.length; i++) if (alt <= CIELO[i][0]) {
      var a = CIELO[i - 1], b = CIELO[i], t = (alt - a[0]) / (b[0] - a[0]);
      return [mezcla(a[1], b[1], t), mezcla(a[2], b[2], t), mezcla(a[3], b[3], t)];
    }
    return CIELO[CIELO.length - 1].slice(1);
  }
  // el tinte de la foto (se multiplica sobre ella, solo donde hay casa)
  var T = { noche: '#43578f', crep: '#a68cb4', dorado: '#ffd0a2', sombraTarde: '#c9b9cf', sol: '#fff8ee', sombra: '#dfe7f3' };
  function tinte(alt, visible) {
    if (alt < -8) return T.noche;
    if (alt < -3) return mezcla(T.noche, T.crep, (alt + 8) / 5);
    if (alt < 2) return mezcla(T.crep, visible ? T.dorado : T.sombraTarde, (alt + 3) / 5);
    if (alt < 12) return mezcla(visible ? T.dorado : T.sombraTarde, visible ? T.sol : T.sombra, (alt - 2) / 10);
    return visible ? T.sol : T.sombra;
  }

  // ¿el texto de la portada va claro (cielo oscuro) u oscuro (cielo claro)? Se mira el cielo donde va el texto: del cénit
  // al 62 % del alto (el gradiente: cénit 0 %, medio 58 %, horizonte 88 %). Lo usa también scripts/paleta.mjs.
  function zonaTexto(c) { return [c[0], mezcla(c[0], c[1], 0.5), c[1], mezcla(c[1], c[2], 0.12)]; }
  function sobreOscuro(c) {
    var z = zonaTexto(c), claroMin = 99, oscuroMin = 99;
    z.forEach(function (f) { var L = lum(f); claroMin = Math.min(claroMin, (0.82 + 0.05) / (L + 0.05)); oscuroMin = Math.min(oscuroMin, (L + 0.05) / (0.0135 + 0.05)); });
    return claroMin > oscuroMin;
  }
  function para(fecha) {
    var C = S.casa, s = S.sol.sol(fecha, C.lat, C.lon), alt = s.altura;
    var hz = C.horizonte ? C.horizonte[Math.round(s.azimut) % 360] : 0, visible = alt > hz;
    var dia = lisa(-6, 6, alt);
    var manana = s.azimut < 180;
    var franja = alt < -6 ? 'noche' : alt < 6 ? (manana ? 'amanecer' : 'atardecer') : 'dia';
    var rel = ((s.azimut - C.camara.rumbo + 540) % 360) - 180;          // el sol respecto a hacia dónde mira la foto
    var brillo = 0.26 + 0.74 * dia, sat = 0.42 + 0.58 * dia;
    if (visible && alt > 0) { brillo *= 1 + 0.05 * lisa(0, 8, alt); sat *= 1 + 0.06 * lisa(0, 8, alt); }
    else if (alt > 0) brillo *= 1 - 0.1 * lisa(0, 10, alt);
    var c = cielo(alt);
    var oscuro = sobreOscuro(c);
    var luzLado = visible ? lisa(0, 4, alt) * (0.35 + 0.35 * Math.abs(Math.sin(rel * Math.PI / 180))) : 0;
    return {
      fecha: fecha, altura: alt, rumbo: s.azimut, horizonte: hz, visible: visible, franja: franja, rel: rel,
      cielo: c, oscuro: oscuro,
      vars: {
        '--c-cenit': c[0], '--c-medio': c[1], '--c-horizonte': c[2],
        '--foto-brillo': brillo.toFixed(3), '--foto-sat': sat.toFixed(3),
        '--tinte': tinte(alt, visible),
        '--luz-a': luzLado.toFixed(3), '--luz-dir': rel < 0 ? '90deg' : '270deg',
        '--luces': (1 - lisa(-7, -1, alt)).toFixed(3),
        '--estrellas': (1 - lisa(-12, -4, alt)).toFixed(3),
        '--resplandor-a': ((visible ? 0.55 : 0.85) * (1 - lisa(6, 16, alt)) * lisa(-9, -2, alt) * (1 - lisa(80, 130, Math.abs(rel)))).toFixed(3),  // solo si el sol cae hacia donde mira la foto
      },
    };
  }
  function aplicar(L, el) {
    el = el || h;
    for (var k in L.vars) el.style.setProperty(k, L.vars[k]);
    if (el === h) { h.setAttribute('data-franja', L.franja); h.setAttribute('data-cielo', L.oscuro ? 'oscuro' : 'claro'); }
    else { el.setAttribute('data-franja-pie', L.franja); el.setAttribute('data-cielo', L.oscuro ? 'oscuro' : 'claro'); }
  }
  function momento(nombre, fecha) {
    var m = S.sol.madrid(fecha), D = S.sol.dia(m.anio, m.mes, m.dia, S.casa);
    var largo = D.tramos.slice().sort(function (a, b) { return (b[1] - b[0]) - (a[1] - a[0]); })[0];
    var min = nombre === 'amanecer' ? D.sale + 14
      : nombre === 'atardecer' ? D.pone - 12
      : nombre === 'noche' ? Math.min(23 * 60 + 50, Math.max((D.nocheCivil || 1320) + 60, 22 * 60 + 30))
      : largo ? Math.round((largo[0] + largo[1]) / 2) : D.mediodia;
    return new Date(S.sol.desdeMadrid(m.anio, m.mes, m.dia, Math.floor(min / 60), min % 60));
  }
  S.luz = { para: para, aplicar: aplicar, momento: momento, cielo: cielo, lum: lum, mezcla: mezcla, zonaTexto: zonaTexto, sobreOscuro: sobreOscuro };
  try {
    var ahora = S.ahora ? S.ahora() : new Date();
    S.luzInicial = para(quieto ? momento('dia', ahora) : ahora);
    S.luzInicial.manual = quieto;
    aplicar(S.luzInicial);
  } catch (e) { /* sin luz calculada: la página se queda de día */ }
})(window, document);
