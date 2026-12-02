/* ------------------------------------------------------------------
   Apartamentos Sierra · versión A «Mundo» · mundo.js: la foto que se funde en la maqueta de Naviego
   window.Sierra.mundo.montar(el, { movimiento, densidad, webgl }) → { destruir(), estado(), ver3d(), verPlano(), s() }
   window.Sierra.mundo.pie(el) → { destruir() }: la vuelta cerrada sobre la ortofoto, en el pie.

   La portada es la FOTO de la casa (un <img> real: el LCP). Detrás, el cielo de ahora en Naviego. Al bajar, la foto se
   funde en la maqueta: la cámara empieza en el mismo punto de vista que la foto (data/mundo-paradas.json, «fotos») y la
   imagen de la maqueta queda encajada en el hueco de la foto (setViewOffset: el centro óptico en el centro de la foto y
   el campo de visión de la foto en su alto). Luego la cámara va SOBRE RAÍL, llevada por el scroll, entre paradas: la
   casa, tres vistas de la casa mientras se leen las fichas de los apartamentos (no marcan qué parte es cada uno), el
   tejado, el molino de Villajur, la iglesia de San Vicente y la vuelta entera desde lo alto. No sube el valle: se queda
   en Naviego. Cada ficha (HTML) va anclada a su tramo: [data-parada] en el recorrido.

   El motor del 3D es el de ../../js/lugar.js (agente Lugar 3D) copiado y adaptado: relieve MDT05/MDT25 y ortofoto PNOA
   del IGN a escala real, casas del Catastro, árboles de la ortofoto, la casa y su panera modeladas a ojo, el río, la
   vuelta, el sol y la luna de ahora (Sierra.ahora(), con ?fecha= y ?hora=), las estrellas, la sombra del relieve y, de
   noche, las ventanas y los faroles. Lo que cambia: la cámara (raíl entre paradas, no el paseo a ras de suelo), el
   encaje con la foto, los rótulos por tramo, la luz de cielo de noche ×2,6 (r160 la divide entre π: Apartantiguo salía
   invisible de noche) y que todo lo lee de la raíz por ruta relativa, sin duplicarlo: ../../img/lugar/,
   ../../data/lugar-escena.json y ../../vendor/three-0.160.0.module.min.js (solo lectura).

   Plan B en el MISMO hueco (sin WebGL2, con movimiento reducido, en «Sobria», con navigator.webdriver, si falla la carga
   o se pierde el contexto, y en el móvil hasta pulsar «Ver la maqueta en 3D»): la lámina de la vuelta sobre la ortofoto
   (pintada en un <canvas>, nunca un <img>, para que no sea el LCP) con la casa, la panera, los conos de cada vista y el
   camino, que se encuadra en las mismas paradas. Con movimiento reducido, salta de parada en parada sin animar.
   Calidad automática (baja sola si los fotogramas pasan de 30 ms), ?ligera (la del móvil), ?fps, pausa fuera de
   pantalla y con la pestaña oculta. ?mundo=3d fuerza el 3D en un navegador automatizado (solo para pruebas).
   ------------------------------------------------------------------ */
(function () {
  'use strict';
  var A = (window.Sierra = window.Sierra || {});
  if (A.mundo && A.mundo.montar) return;

  var SCRIPT = (typeof document !== 'undefined' && document.currentScript && document.currentScript.src) || '';
  var AQUI = SCRIPT ? new URL('../', SCRIPT).href : (typeof location !== 'undefined' ? new URL('./', location.href).href : './');
  var SITIO = new URL('../../', AQUI).href;                       // la raíz del proyecto: solo lectura
  var VER = SCRIPT.indexOf('?') > 0 ? SCRIPT.slice(SCRIPT.indexOf('?')) : '';
  var BASE = SITIO + 'img/lugar/';
  var ESCENA = SITIO + 'data/lugar-escena.json';
  var PARADAS = AQUI + 'data/mundo-paradas.json' + VER;
  var THREE_URL = SITIO + 'vendor/three-0.160.0.module.min.js';
  var RAD = Math.PI / 180;

  /* ============ utilidades ============ */
  var lim = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var suave = function (a, b, x) { var t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var hexA = function (c) { return [1, 3, 5].map(function (i) { return parseInt(c.slice(i, i + 2), 16); }); };
  var mezcla = function (a, b, t) { var x = hexA(a), y = hexA(b); return '#' + x.map(function (v, i) { return pad(Math.round(lim(lerp(v, y[i], t), 0, 255)).toString(16)); }).join(''); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var coma = function (v, d) { return v.toFixed(d === undefined ? 1 : d).replace('.', ','); };
  var miles = function (v) { var n = Math.round(v), t = String(Math.abs(n)); if (t.length > 3) t = t.slice(0, -3) + '.' + t.slice(-3); return (n < 0 ? '−' : '') + t; };
  var metros = function (m) { return m < 1000 ? miles(m) + ' m' : coma(m / 1000, 2) + ' km'; };
  var RUMBOS = ['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'];
  var rumbo = function (az) { return RUMBOS[Math.round((((az % 360) + 360) % 360) / 45) % 8]; };
  function ahora() { try { if (A.ahora) { var f = A.ahora(); if (f instanceof Date && !isNaN(f)) return f; } } catch (e) { /* sin ahora.js */ } return new Date(); }
  var fmtHora = null;
  function horaDe(f) {
    try { fmtHora = fmtHora || new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', hour12: false }); return fmtHora.format(f); }
    catch (e) { return pad(f.getHours()) + ':' + pad(f.getMinutes()); }
  }

  /* ============ el sol (fórmulas de la NOAA / Meeus; validadas contra JPL Horizons en Valles del Narcea) ============ */
  function sol(f, lat, lon) {
    var jd = f.valueOf() / 864e5 + 2440587.5, T = (jd - 2451545) / 36525;
    var L0 = (((280.46646 + T * (36000.76983 + T * 0.0003032)) % 360) + 360) % 360;
    var M = 357.52911 + T * (35999.05029 - 0.0001537 * T), Mr = M * RAD;
    var e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
    var C = Math.sin(Mr) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(2 * Mr) * (0.019993 - 0.000101 * T) + Math.sin(3 * Mr) * 0.000289;
    var om = (125.04 - 1934.136 * T) * RAD;
    var lam = (L0 + C - 0.00569 - 0.00478 * Math.sin(om)) * RAD;
    var eps = (23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(om)) * RAD;
    var dec = Math.asin(Math.sin(eps) * Math.sin(lam));
    var y = Math.tan(eps / 2); y *= y;
    var L0r = L0 * RAD;
    var eqT = 4 / RAD * (y * Math.sin(2 * L0r) - 2 * e * Math.sin(Mr) + 4 * e * y * Math.sin(Mr) * Math.cos(2 * L0r) - 0.5 * y * y * Math.sin(4 * L0r) - 1.25 * e * e * Math.sin(2 * Mr));
    var minUTC = (((f.valueOf() % 864e5) + 864e5) % 864e5) / 6e4;
    var tst = (((minUTC + eqT + 4 * lon) % 1440) + 1440) % 1440;
    var ha = (tst / 4 - 180) * RAD, la = lat * RAD;
    var cosZ = lim(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha), -1, 1);
    var geo = 90 - Math.acos(cosZ) / RAD;
    var az = (Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(la) - Math.tan(dec) * Math.cos(la)) / RAD + 180 + 360) % 360;
    var refr = geo > -1 ? 1.02 / Math.tan((geo + 10.3 / (geo + 5.11)) * RAD) / 60 : 0;
    return { azimut: az, altura: geo + refr, alturaGeometrica: geo };
  }

  /* ============ la luna (fórmulas de SunCalc, V. Agafonkin) ============ */
  var J1970 = 2440588, J2000 = 2451545, OBL = RAD * 23.4397;
  var diasJ = function (f) { return f.valueOf() / 864e5 - 0.5 + J1970 - J2000; };
  var ascRec = function (l, b) { return Math.atan2(Math.sin(l) * Math.cos(OBL) - Math.tan(b) * Math.sin(OBL), Math.cos(l)); };
  var declin = function (l, b) { return Math.asin(Math.sin(b) * Math.cos(OBL) + Math.cos(b) * Math.sin(OBL) * Math.sin(l)); };
  function luna(f, lat, lon) {
    var d = diasJ(f), phi = RAD * lat;
    var L = RAD * (218.316 + 13.176396 * d), M = RAD * (134.963 + 13.064993 * d), F = RAD * (93.272 + 13.22935 * d);
    var l = L + RAD * 6.289 * Math.sin(M), b = RAD * 5.128 * Math.sin(F), dist = 385001 - 20905 * Math.cos(M);
    var ra = ascRec(l, b), dec = declin(l, b);
    var Ms = RAD * (357.5291 + 0.98560028 * d), Ls = Ms + RAD * (1.9148 * Math.sin(Ms) + 0.02 * Math.sin(2 * Ms) + 0.0003 * Math.sin(3 * Ms)) + RAD * 102.9372 + Math.PI;
    var sra = ascRec(Ls, 0), sdec = declin(Ls, 0);
    var H = RAD * (280.16 + 360.9856235 * d) + RAD * lon - ra;
    var alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H)) / RAD;
    var az = (Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)) / RAD + 180 + 360) % 360;
    var fi = Math.acos(Math.sin(sdec) * Math.sin(dec) + Math.cos(sdec) * Math.cos(dec) * Math.cos(sra - ra));
    var inc = Math.atan2(149598000 * Math.sin(fi), dist - 149598000 * Math.cos(fi));
    var ang = Math.atan2(Math.cos(sdec) * Math.sin(sra - ra), Math.sin(sdec) * Math.cos(dec) - Math.cos(sdec) * Math.sin(dec) * Math.cos(sra - ra));
    return { alt: alt, az: az, luz: (1 + Math.cos(inc)) / 2, fase: 0.5 + 0.5 * inc * (ang < 0 ? -1 : 1) / Math.PI };
  }

  /* ============ el cielo según la altura del sol ============ */
  var CIELO = [[-18, '#04060d', '#0a0f1e'], [-10, '#0a1230', '#22284a'], [-4, '#22305c', '#8a5c6c'], [0, '#3c5893', '#ee9e7a'],
    [5, '#5a80bd', '#f4c7a0'], [15, '#6c96ce', '#dce5ec'], [40, '#4c82c4', '#cfdeea']];
  function cieloPara(alt) {
    if (alt <= CIELO[0][0]) return { cz: CIELO[0][1], ch: CIELO[0][2] };
    for (var i = 1; i < CIELO.length; i++) {
      if (alt <= CIELO[i][0]) { var a = CIELO[i - 1], b = CIELO[i], t = (alt - a[0]) / (b[0] - a[0]); return { cz: mezcla(a[1], b[1], t), ch: mezcla(a[2], b[2], t) }; }
    }
    var u = CIELO[CIELO.length - 1]; return { cz: u[1], ch: u[2] };
  }
  // ¿el sol está detrás del monte? horizonte[rumbo] = grados del relieve visto desde la casa (data/lugar-casa.json)
  function fraseCielo(f, lat, lon, fijada, horizonte) {
    var s = sol(f, lat, lon), h = horaDe(f), ini = fijada ? 'A las ' + h : 'Ahora, ' + h;
    if (s.altura > 0.5) {
      var monte = horizonte ? horizonte[Math.round(s.azimut) % 360] : -90;
      return ini + ': el sol está al ' + rumbo(s.azimut) + ', a ' + Math.round(s.altura) + '° sobre el horizonte' + (s.altura < monte ? ', todavía detrás del monte para la casa.' : '.');
    }
    if (s.altura > -6) return ini + ': el sol está justo bajo el horizonte, al ' + rumbo(s.azimut) + '.';
    var l = luna(f, lat, lon);
    return ini + ': es de noche en Palacio de Naviego' + (l.alt > 0 && l.luz > 0.05 ? '; la luna está al ' + rumbo(l.az) + ', a ' + Math.round(l.alt) + '°.' : '.');
  }

  /* ============ la estación de hoy (fecha de Madrid): tinte del prado y color de los árboles ============ */
  // La ortofoto es de un vuelo de verano. Según la fecha se tiñe el suelo y los árboles cambian de color (hoja nueva,
  // verde, ocre de otoño, ramaje pardo de invierno). Es un dibujo aproximado de la época del año (se dice en el texto).
  var NIEVE = [1350, 1350, 1500, 1800, 0, 0, 0, 0, 0, 0, 1750, 1450];
  function estacionDe(f) {
    var p = { m: f.getMonth() + 1, d: f.getDate() };
    try { new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', day: 'numeric', month: 'numeric' }).formatToParts(f).forEach(function (x) { if (x.type === 'day') p.d = +x.value; if (x.type === 'month') p.m = +x.value; }); } catch (e) { /* sin Intl */ }
    var md = p.m * 100 + p.d, nombre = md >= 1221 || md < 320 ? 'invierno' : md < 621 ? 'primavera' : md < 923 ? 'verano' : 'otoño';
    var TINTE = { primavera: [0.97, 1.05, 0.93], verano: [1, 1, 1], 'otoño': [1.08, 0.98, 0.84], invierno: [0.98, 0.97, 0.98] };
    var gris = { primavera: 0, verano: 0, 'otoño': 0.08, invierno: 0.3 }[nombre];
    // los árboles: [color al que tiran, cuánto, escala de la copa]; en otoño, por días (de verde a ocre y, al final, a ramaje)
    var dia = (Date.UTC(2001, p.m - 1, p.d) - Date.UTC(2001, 0, 1)) / 864e5;
    var hojas;
    if (nombre === 'otoño') { var t = lim((dia - 265) / 70, 0, 1); hojas = t < 0.75 ? ['#a8742e', 0.15 + t * 0.6, 1] : ['#6f6152', 0.6 + (t - 0.75) * 1.2, 1 - (t - 0.75) * 0.5]; }
    else if (nombre === 'invierno') hojas = ['#6f6152', 0.82, 0.82];
    else if (nombre === 'primavera') hojas = ['#9dbb5a', md < 415 ? 0.45 : 0.18, md < 415 ? 0.88 : 1];
    else hojas = ['#000000', 0, 1];
    var a = NIEVE[p.m - 1], b = NIEVE[p.m % 12], tt = (p.d - 1) / 30, cota = 0;
    if (a && b) cota = lerp(a, b, tt); else if (a) cota = lerp(a, 2100, tt * tt); else if (b) cota = lerp(2100, b, Math.sqrt(tt));
    return { nombre: nombre, tinte: TINTE[nombre], gris: gris, hojas: hojas, nieve: cota && cota < 2050 ? Math.round(cota / 10) * 10 : 0 };
  }
  function fraseEstacion(e) {
    var arb = e.nombre === 'invierno' ? 'los castaños y los robles, sin hoja' : e.nombre === 'otoño' ? (e.hojas[0] === '#6f6152' ? 'los castaños y los robles, ya casi sin hoja' : 'los árboles, con el ocre del otoño')
      : e.nombre === 'primavera' ? 'los árboles, con la hoja nueva' : 'los árboles, con toda la hoja';
    return 'Hoy es ' + e.nombre + ': el prado va con el color de esta época y ' + arb + (e.nieve ? '; las cumbres altas, con nieve dibujada desde unos ' + miles(e.nieve) + ' m' : '') + ' (aproximado; no es una foto de hoy).';
  }

  /* ============ interpolación monótona (Hermite con tangentes de Fritsch-Butland) ============ */
  function monotona(ps, vs) {
    var n = ps.length, d = [], m = [], i;
    for (i = 0; i < n - 1; i++) d[i] = (vs[i + 1] - vs[i]) / (ps[i + 1] - ps[i]);
    m[0] = 0; m[n - 1] = 0;
    for (i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) { m[i] = 0; continue; }
      var h0 = ps[i] - ps[i - 1], h1 = ps[i + 1] - ps[i];
      m[i] = 3 * (h0 + h1) / ((2 * h1 + h0) / d[i - 1] + (h1 + 2 * h0) / d[i]);
    }
    var k = 0;
    return function (p) {
      if (p <= ps[0]) return vs[0];
      if (p >= ps[n - 1]) return vs[n - 1];
      if (p < ps[k]) k = 0;
      while (k < n - 2 && p > ps[k + 1]) k++;
      var h = ps[k + 1] - ps[k], t = (p - ps[k]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * vs[k] + (t3 - 2 * t2 + t) * h * m[k] + (-2 * t3 + 3 * t2) * vs[k + 1] + (t3 - t2) * h * m[k + 1];
    };
  }
  function lineal(xs, ys) {
    var k = 0, n = xs.length;
    return function (x) {
      if (x <= xs[0]) return ys[0];
      if (x >= xs[n - 1]) return ys[n - 1];
      if (x < xs[k]) k = 0;
      while (k < n - 2 && x > xs[k + 1]) k++;
      return ys[k] + (ys[k + 1] - ys[k]) * (x - xs[k]) / (xs[k + 1] - xs[k]);
    };
  }
  // el paseo de la cámara: fotogramas clave { p, pos, mira, m } → función de p
  function camino(paseo) {
    var ps = paseo.map(function (r) { return r.p; });
    var f = [0, 1, 2].map(function (k) { return monotona(ps, paseo.map(function (r) { return r.pos[k]; })); });
    var g = [0, 1, 2].map(function (k) { return monotona(ps, paseo.map(function (r) { return r.mira[k]; })); });
    var mm = lineal(ps, paseo.map(function (r) { return r.m; }));
    return function (p) { return { pos: [f[0](p), f[1](p), f[2](p)], mira: [g[0](p), g[1](p), g[2](p)], m: mm(p) }; };
  }
  // el hito en el que se está (el último ya pasado) y el siguiente (los de tipo «pueblo» lejanos no cuentan)
  function hitoEn(hitos, m) {
    var i = 0;
    for (var k = 0; k < hitos.length; k++) if (hitos[k].m <= m + 4) i = k;
    return { actual: hitos[i], indice: i, siguiente: hitos[i + 1] || null };
  }

  /* ============ alturas: PNG RGB → metros ============ */
  function cargarAlturas(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error('alturas ' + r.status); return r.blob(); })
      .then(function (b) {
        var op = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' };
        return (window.createImageBitmap ? createImageBitmap(b, op).catch(function () { return createImageBitmap(b); }) : Promise.reject(new Error('sin createImageBitmap')));
      })
      .then(function (bmp) {
        var c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
        var g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0);
        var d = g.getImageData(0, 0, c.width, c.height).data, n = c.width * c.height, out = new Float32Array(n);
        for (var i = 0; i < n; i++) out[i] = (d[i * 4] * 256 + d[i * 4 + 1]) / 10 - 100;
        if (bmp.close) bmp.close();
        return { w: c.width, h: c.height, data: out };
      });
  }
  function muestreador(r) {
    var sx = (r.w - 1) / (r.x1 - r.x0), sz = (r.h - 1) / (r.z1 - r.z0), w = r.w, h = r.h, a = r.data;
    return function (x, z) {
      var fx = lim((x - r.x0) * sx, 0, w - 1.0001), fz = lim((z - r.z0) * sz, 0, h - 1.0001);
      var i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * w + i;
      return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + w] * (1 - u) + a[k + w + 1] * u) * v;
    };
  }
  function pesoCaja(r, x, z, b) { var d = Math.min(x - r.x0, r.x1 - x, z - r.z0, r.z1 - z); return lim(d / b, 0, 1); }

  /* ============ la sombra del relieve (en el navegador, sin GPU) ============ */
  function sombraRelieve(hFn, caja, W, H, az, alt, out, j0, j1, hMax) {
    var dx = Math.sin(az * RAD), dz = -Math.cos(az * RAD), tanS = Math.tan(alt * RAD);
    var pw = (caja.x1 - caja.x0) / W, ph = (caja.z1 - caja.z0) / H, wd = 0.0047 * (1 + tanS * tanS);
    for (var j = j0; j < j1; j++) {
      for (var i = 0; i < W; i++) {
        var luz = 0;
        if (alt > -1) {
          var x = caja.x0 + (i + 0.5) * pw, z = caja.z0 + (j + 0.5) * ph, y = hFn(x, z) + 2, t = 20, maxT = -10;
          while (t < 14000) {
            var a = (hFn(x + dx * t, z + dz * t) - y) / t;
            if (a > maxT) { maxT = a; if (maxT > tanS + wd) break; }
            if (y + (tanS + wd) * t > hMax) break;
            t += Math.min(t * 0.14 + 12, 200);
          }
          luz = suave(-wd, wd, tanS - maxT);
        }
        var k = (j * W + i) * 4, v = Math.round(luz * 255);
        out[k] = v; out[k + 1] = v; out[k + 2] = v; out[k + 3] = 255;
      }
    }
  }

  /* ============ texturas dibujadas (ligeras) ============ */
  function azar(semilla) { var s = semilla >>> 0 || 1; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function lienzo(lado, pintar, alto) { var c = document.createElement('canvas'); c.width = lado; c.height = alto || lado; pintar(c.getContext('2d'), lado, alto || lado); return c; }
  function ruidoPlano(g, L, H, r, k) {
    var im = g.getImageData(0, 0, L, H), d = im.data;
    for (var i = 0; i < d.length; i += 4) { var n = (r() - 0.5) * k; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    g.putImageData(im, 0, 0);
  }
  // la casa: lajas de pizarra puestas a hueso en hiladas horizontales, gris azulado con vetas de óxido (sus fotos)
  function texPiedra(semilla, claro) {
    return lienzo(512, function (g, L) {
      var r = azar(semilla);
      g.fillStyle = claro ? '#6d6a64' : '#3d3e41'; g.fillRect(0, 0, L, L);
      var y = 0;
      while (y < L) {
        var hh = 5 + r() * 11, x = -r() * 60;
        while (x < L + 60) {
          var ww = 30 + r() * 110, q = r();
          var base = q < 0.45 ? '#5d6066' : q < 0.7 ? '#6e6c68' : q < 0.88 ? '#4c4f55' : '#7d6a52';
          if (claro) base = mezcla(base, '#9a958c', 0.35);
          g.fillStyle = mezcla(base, r() < 0.5 ? '#2c2d31' : '#a6a39c', r() * 0.28);
          g.beginPath();
          g.moveTo(x + 1.5, y + 1.2 + (r() - 0.5) * 1.5); g.lineTo(x + ww - 2, y + 1.2 + (r() - 0.5) * 1.5); g.lineTo(x + ww - 2 + (r() - 0.5) * 3, y + hh - 1); g.lineTo(x + 1.5 + (r() - 0.5) * 3, y + hh - 1);
          g.closePath(); g.fill();
          if (r() < 0.18) { g.fillStyle = 'rgba(150,92,40,' + (0.12 + r() * 0.2).toFixed(2) + ')'; g.fillRect(x + ww * r() * 0.6, y + 1.5, ww * (0.2 + r() * 0.3), hh - 3); }   // óxido
          g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 1.5, y + hh - 2, ww - 3, 1.2);
          x += ww;
        }
        y += hh;
      }
      ruidoPlano(g, L, L, r, 12);
    });
  }
  function texRevoco(base, semilla) {
    return lienzo(256, function (g, L) {
      var r = azar(semilla); g.fillStyle = base; g.fillRect(0, 0, L, L);
      ruidoPlano(g, L, L, r, 9);
      for (var k = 0; k < 26; k++) { g.fillStyle = 'rgba(70,60,50,' + (r() * 0.03).toFixed(3) + ')'; g.fillRect(r() * L, r() * L, 10 + r() * 40, 2 + r() * 30); }
    });
  }
  function texMadera(base, semilla, horizontal) {       // tablas de castaño con veta
    return lienzo(256, function (g, L) {
      var r = azar(semilla); g.fillStyle = base; g.fillRect(0, 0, L, L);
      if (horizontal) { g.translate(L / 2, L / 2); g.rotate(Math.PI / 2); g.translate(-L / 2, -L / 2); }
      for (var x = 0; x < L; x += 28) {
        g.fillStyle = mezcla(base, r() < 0.5 ? '#1f140b' : '#a37848', r() * 0.22); g.fillRect(x, 0, 27, L);
        g.fillStyle = 'rgba(15,8,3,.6)'; g.fillRect(x + 27, 0, 1.5, L);
      }
      for (var k = 0; k < 160; k++) { g.fillStyle = 'rgba(' + (r() < 0.5 ? '30,18,8' : '170,120,70') + ',' + (0.05 + r() * 0.1).toFixed(2) + ')'; g.fillRect(r() * L, r() * L, 1 + r() * 2, 20 + r() * 80); }
    });
  }
  function texPizarra(semilla) {            // tejado de losa de pizarra en hileras, a matajunta, cada losa con su tono
    return lienzo(256, function (g, L) {
      var r = azar(semilla), fh = L / 12, cw = L / 9;
      g.fillStyle = '#2b2d31'; g.fillRect(0, 0, L, L);
      for (var j = 0; j < 12; j++) {
        for (var i = -1; i < 9; i++) {
          var x = i * cw + (j % 2) * cw / 2 + (r() - 0.5) * 3, y = j * fh;
          g.fillStyle = mezcla('#4f5358', r() < 0.5 ? '#3b3e43' : '#686a6c', r() * 0.7);
          g.beginPath(); g.moveTo(x + 1, y); g.lineTo(x + cw - 1, y); g.lineTo(x + cw - 1, y + fh + 2); g.lineTo(x + cw * 0.5, y + fh + 4); g.lineTo(x + 1, y + fh + 2); g.closePath(); g.fill();
          g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 1, y + fh - 1, cw - 2, 2);
          if (r() < 0.1) { g.fillStyle = 'rgba(150,140,110,.16)'; g.fillRect(x + 2, y + 2, cw * r(), fh * 0.5); }
        }
      }
      ruidoPlano(g, L, L, r, 10);
    });
  }
  function texLosas(semilla) {              // el patio enlosado de pizarra (lajas irregulares gris azulado con junta)
    return lienzo(256, function (g, L) {
      var r = azar(semilla);
      g.fillStyle = '#2f3134'; g.fillRect(0, 0, L, L);
      for (var k = 0; k < 80; k++) {
        var cx = r() * L, cy = r() * L, rad = 12 + r() * 24, n = 5 + Math.floor(r() * 3);
        g.fillStyle = mezcla('#5f646b', r() < 0.5 ? '#4b4f55' : '#767980', r());
        g.beginPath();
        for (var t = 0; t < n; t++) { var a = t / n * Math.PI * 2 + r() * 0.5, rr = rad * (0.7 + r() * 0.4); g[t ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
        g.closePath(); g.fill();
      }
      ruidoPlano(g, L, L, r, 10);
    });
  }

  /* ============ la lámina en SVG (metros: x al este, z al sur): río, camino, casas, la casa, la panera y los conos ============ */
  function svgPlano(PD, nombreFoto, conConos) {
    var P = PD.plano, W = P.x1 - P.x0, H = P.z1 - P.z0;
    var d = function (L) { var s = ''; L.forEach(function (p, i) { s += (i ? 'L' : 'M') + p[0] + ' ' + p[1]; }); return s; };
    var poly = function (L) { return d(L) + 'Z'; };
    var camino = d(P.cinta);
    var h = '<svg viewBox="' + P.x0 + ' ' + P.z0 + ' ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" aria-hidden="true" focusable="false">' +
      '<path class="pb-arroyo" d="' + P.arroyos.map(d).join('') + '"/><path class="pb-rio" d="' + P.rio.map(d).join('') + '"/>' +
      '<path class="pb-camino" d="' + camino + '"/><path class="pb-andado" data-andado d="' + camino + '" pathLength="1000" stroke-dasharray="' + (conConos ? '0' : '1000') + ' 1000"/>' +
      '<path class="pb-edif" d="' + P.edificios.map(function (e) { return poly(e.anillo); }).join('') + '"/>' +
      '<path class="pb-panera" d="' + poly(P.panera) + '"/><path class="pb-casa" d="' + P.casa.map(poly).join('') + '"/>';
    if (conConos) {
      // desde dónde mira la cámara en cada vista de la casa (y la foto): un cono de unos 30 m
      var cono = function (id, c) {
        var dx = c.mira[0] - c.pos[0], dz = c.mira[2] - c.pos[2], l = Math.hypot(dx, dz) || 1, a = Math.atan2(dz, dx), m = Math.min(30, l), ab = c.fov * 0.62 * RAD;
        var p1 = [c.pos[0] + Math.cos(a - ab) * m, c.pos[2] + Math.sin(a - ab) * m], p2 = [c.pos[0] + Math.cos(a + ab) * m, c.pos[2] + Math.sin(a + ab) * m];
        return '<path class="pb-cono" data-cono="' + id + '" d="M' + c.pos[0] + ' ' + c.pos[2] + 'L' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + 'L' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1) + 'Z"/>' +
          '<circle class="pb-ojo" data-cono="' + id + '" cx="' + c.pos[0] + '" cy="' + c.pos[2] + '" r="1.4"/>';
      };
      h += cono('foto', PD.fotos[nombreFoto] || PD.fotos['casa-dia']);
      PD.paradas.forEach(function (p) { if (Math.hypot(p.pos[0], p.pos[2]) < 60) h += cono(p.id, p); });
    }
    return h + '</svg>';
  }

  /* ============ el pie: la vuelta entera, cerrada, sobre la ortofoto (el objeto se completa) ============ */
  function pie(el) {
    var vivo = true, img = null;
    var listo = fetch(PARADAS).then(function (r) { if (!r.ok) throw new Error('mundo-paradas.json ' + r.status); return r.json(); }).then(function (PD) {
      if (!vivo) return;
      var P = PD.plano, cv = document.createElement('canvas');
      el.appendChild(cv);
      el.insertAdjacentHTML('beforeend', svgPlano(PD, '', false));
      var sv = el.querySelector('svg'); sv.setAttribute('preserveAspectRatio', 'xMidYMid slice');
      img = new Image(); img.decoding = 'async';
      img.onload = function () { if (!vivo) return; cv.width = img.naturalWidth; cv.height = img.naturalHeight; var g = cv.getContext('2d'); g.drawImage(img, 0, 0); g.fillStyle = 'rgba(8, 14, 22, .35)'; g.fillRect(0, 0, cv.width, cv.height); el.dataset.listo = '1'; };
      img.src = BASE + P.archivos.baja;
    });
    listo.catch(function (e) { console.warn('Mundo (pie): sin plano', e); });
    return { listo: listo, destruir: function () { vivo = false; el.innerHTML = ''; delete el.dataset.listo; } };
  }


  /* ============ el raíl: paradas → cámara (posición, mira, campo, lado libre, lo andado) ============ */
  // lista = [la foto de portada, casa, era, parreiro, pradin, tejado, molino, iglesia, vuelta]; s va de 0 a lista.length - 1
  function camaraEn(lista, s) {
    var n = lista.length, k = Math.max(0, Math.min(n - 1, Math.floor(s))), t = s - k;
    if (k >= n - 1) { k = n - 2; t = 1; }
    var a = lista[k], b = lista[k + 1];
    // del primer tramo, el primer tercio es la foto que se funde: la cámara espera quieta en su punto de vista
    var tt = k === 0 ? lim((t - 0.35) / 0.65, 0, 1) : t, e = tt * tt * (3 - 2 * tt);
    var pos = [0, 1, 2].map(function (i) { return lerp(a.pos[i], b.pos[i], e); });
    pos[1] += (b.arco || 0) * Math.sin(Math.PI * e);
    return { k: k, t: t, e: e, pos: pos, mira: [0, 1, 2].map(function (i) { return lerp(a.mira[i], b.mira[i], e); }), fov: lerp(a.fov, b.fov, e), andado: lerp(a.andado || 0, b.andado || 0, e) };
  }
  // de dónde a dónde va s según el scroll: cada ficha es un tramo de espera; entre fichas, el viaje
  function sDe(y, anclas) {
    if (!anclas.length || y <= anclas[0].fin) return 0;
    for (var i = 1; i < anclas.length; i++) {
      var a = anclas[i - 1], b = anclas[i];
      if (y < b.ini) return (i - 1) + lim((y - a.fin) / Math.max(1, b.ini - a.fin), 0, 1);
      if (y <= b.fin) return i;
    }
    return anclas.length - 1;
  }

  /* ============ módulo ============ */
  function montar(el, opciones) {
    opciones = opciones || {};
    var q = new URLSearchParams(location.search);
    var reduce = opciones.movimiento === false || matchMedia('(prefers-reduced-motion: reduce)').matches;
    var sobria = opciones.densidad === 'sobria';
    var movil = matchMedia('(max-width: 899px)').matches || matchMedia('(pointer: coarse)').matches;
    var ligera = q.has('ligera');
    var ahorro = !!(navigator.connection && navigator.connection.saveData);
    var forzar3d = q.get('mundo') === '3d';
    var automatizado = !!navigator.webdriver && !forzar3d;
    var sinWebgl = opciones.webgl === false || q.has('sin-webgl') || automatizado;
    if (!sinWebgl && !sobria && !reduce && !forzar3d) {
      try { var cv0 = document.createElement('canvas'); sinWebgl = !cv0.getContext('webgl2'); } catch (e) { sinWebgl = true; }
    }
    var puede3d = !sinWebgl && !sobria && !reduce;
    var auto3d = puede3d && !movil && !ahorro;
    var fijada = A.deprueba !== undefined ? !!A.deprueba : (q.has('hora') || q.has('fecha'));
    var escenario = el, recorrido = el.closest('.recorrido') || el.parentElement;
    var raizHtml = document.documentElement;
    var estado = { modo: 'plano', destruido: false, error3d: null, cargado: false, p: 0, pVis: 0, s: 0, calidad: 0, parada: '' };
    var escuchas = [];
    var escucha = function (o, ev, fn, op) { o.addEventListener(ev, fn, op); escuchas.push(function () { o.removeEventListener(ev, fn, op); }); };
    var t3 = null, PD = null, cargando = null, intervalo = 0, lista = null, tramos = [], anclas = [], vistaRef = { w: 0, h: 0 }, rectFoto = null;
    var creados = [];
    var nuevo = function (html, antes) { var t = document.createElement('div'); t.innerHTML = html; var n = t.firstChild; escenario.insertBefore(n, antes || null); creados.push(n); return n; };
    var $ = function (s) { return escenario.querySelector(s); };
    var velo = $('.mundo__velo'), nota = $('.mundo__nota'), vistaEl = $('.mundo__vista'), mandos = recorrido.querySelector('.mundo__mandos');
    var bA3d = mandos && mandos.querySelector('[data-mundo="a3d"]'), bPlano = mandos && mandos.querySelector('[data-mundo="aplano"]');
    var foto = function () { return escenario.querySelector(raizHtml.classList.contains('es-noche') ? '.mundo__foto--noche' : '.mundo__foto--dia'); };
    var nombreFoto = function () { var f = foto(); return f ? f.dataset.foto : 'casa-dia'; };

    /* ---------- DOM: el plan B, los rótulos, el aviso de espera ---------- */
    var planob = nuevo('<div class="planob" aria-hidden="true"><div class="planob__lamina"></div><div class="planob__tono"></div></div>', velo);
    var lamina = planob.querySelector('.planob__lamina');
    var capaRot = nuevo('<div class="mundo__rotulos" aria-hidden="true"></div>', velo ? velo.nextSibling : null);
    var espera = nuevo('<p class="mundo__espera" role="status"></p>');
    var avisar = function (t) { espera.textContent = t || ''; };
    if (mandos) mandos.hidden = sobria;

    function ponModo(m) {
      estado.modo = m;
      escenario.dataset.modo = m;
      escenario.classList.toggle('mundo--planb', !sobria && (m === 'plano' || !estado.cargado));
      if (bA3d) bA3d.hidden = !(puede3d && m === 'plano' && !estado.error3d);
      if (bPlano) bPlano.hidden = m !== '3d';
      if (t3) t3.activo(m === '3d');
      pintar();
    }

    /* ---------- el cielo de ahora: el degradado detrás de la foto y la frase de la esquina ---------- */
    function ponCielo() {
      if (!PD) return;
      var f = ahora(), s = sol(f, PD.lat, PD.lon), c = cieloPara(s.altura);
      escenario.style.setProperty('--cz', c.cz); escenario.style.setProperty('--ch', c.ch);
      nota.textContent = fraseCielo(f, PD.lat, PD.lon, fijada, PD.horizonte);
      // el plan B, de noche, más oscuro (la ortofoto es de día)
      var noche = lim((-s.altura - 2) / 10, 0, 1);
      planob.style.setProperty('--planob-velo', 'rgba(8, 14, 22, ' + (0.28 + 0.4 * noche).toFixed(2) + ')');
      if (t3) t3.luces(f);
    }

    /* ---------- las anclas: dónde empieza y acaba cada ficha (coordenadas del documento) ---------- */
    function medir() {
      var H = window.innerHeight, y0 = window.scrollY;
      vistaRef.w = escenario.clientWidth; vistaRef.h = escenario.clientHeight;
      anclas = tramos.map(function (t, i) {
        var f = i === 0 ? null : t.querySelector('.ficha') || t, r = f ? f.getBoundingClientRect() : null;
        if (i === 0) return { ini: -1e9, fin: y0 * 0 + H * 0.5 };
        var ini = r.top + y0 + H * 0.12, fin = Math.max(ini + H * 0.35, r.bottom + y0 - H * 0.25);   // al menos un tercio de pantalla de espera
        return { ini: ini, fin: fin };
      });
      var fe = foto(), img = fe && fe.querySelector('img');
      if (img) { var rf = img.getBoundingClientRect(), re = escenario.getBoundingClientRect(); rectFoto = { x: rf.left - re.left, y: rf.top - re.top, w: rf.width, h: rf.height }; }
      if (t3) t3.ajustar();
      pintar();
    }
    function objetivo() { return sDe(window.scrollY + window.innerHeight * 0.5, anclas); }

    /* ---------- encuadre: dónde cae lo mirado en la pantalla y el campo vertical de la pantalla entera ---------- */
    function centroDe(k, W, H) {
      var p = lista[k];
      if (k === 0 && rectFoto && rectFoto.h > 20) return { px: rectFoto.x + rectFoto.w / 2, py: rectFoto.y + rectFoto.h / 2, fovV: 2 * Math.atan(Math.tan(p.fov * RAD / 2) * H / rectFoto.h) / RAD };
      var ancho = W >= 900;
      return { px: ancho ? (p.lado === 'izq' ? W * 0.29 : W * 0.71) : W * 0.5, py: ancho ? H * 0.54 : H * 0.42, fovV: Math.min(78, p.fov * (ancho ? 1 : 1.25)) };
    }
    function rail(s, W, H) {
      var c = camaraEn(lista, s), a = centroDe(c.k, W, H), b = centroDe(c.k + 1, W, H);
      c.px = lerp(a.px, b.px, c.e); c.py = lerp(a.py, b.py, c.e);
      c.fovV = Math.exp(lerp(Math.log(a.fovV), Math.log(b.fovV), c.e));
      return c;
    }

    /* ---------- plan B: la lámina de la vuelta (1 px = 1 m) sobre la ortofoto, encuadrada en las mismas paradas ---------- */
    var planoListo = false, detallePedido = false, conos = [], rotPB = [];
    function montarPlanoB() {
      var P = PD.plano, W = P.x1 - P.x0, H = P.z1 - P.z0;
      lamina.style.width = W + 'px'; lamina.style.height = H + 'px';
      var base = document.createElement('canvas');
      base.style.cssText = 'left:0;top:0;width:' + W + 'px;height:' + H + 'px';
      lamina.appendChild(base);
      var img = new Image();
      img.decoding = 'async';
      img.onload = function () { if (estado.destruido) return; base.width = img.naturalWidth; base.height = img.naturalHeight; base.getContext('2d').drawImage(img, 0, 0); planoListo = true; pintar(); };
      img.src = BASE + (movil || ligera ? P.archivos.baja : P.archivos.alta);
      lamina.insertAdjacentHTML('beforeend', svgPlano(PD, nombreFoto(), true));
      conos = [].slice.call(lamina.querySelectorAll('[data-cono]'));
      // rótulos del plan B (HTML, proyectados con el encuadre de la lámina)
      var pon = function (nombre, sub, x, z, tipo, desde, hasta) {
        var s = document.createElement('span'); s.className = 'rotulo rotulo--' + tipo;
        s.innerHTML = '<span><b>' + esc(nombre) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>';
        capaRot.appendChild(s); rotPB.push({ el: s, x: x, z: z, desde: desde, hasta: hasta, visto: false });
      };
      pon('Apartamentos Sierra', 'Palacio de Naviego', 0, 0, 'casa', 0.6, 99);
      var pn = PD.plano.panera, pcx = (pn[0][0] + pn[2][0]) / 2, pcz = (pn[0][1] + pn[2][1]) / 2;
      pon('La panera', '', pcx, pcz, 'hito', 0.6, 5.5);
      P.hitos.forEach(function (h) { if (h.tipo === 'molino' && /Villajur/.test(h.nombre) || h.tipo === 'iglesia') pon(h.nombre, metros(h.m) + ' por la vuelta', h.x, h.z, 'hito', 5.4, 99); });
      P.hitos.forEach(function (h) { if (h.tipo === 'pueblo') pon(/Riegla/.test(h.nombre) ? 'Riegla' : h.nombre, '', h.x, h.z, 'pueblo', 5.4, 99); });
    }
    function cargarDetalle() {
      if (detallePedido || !PD) return;
      detallePedido = true;
      var Dd = PD.plano.detalle, P = PD.plano, lado = movil || ligera ? 512 : 1024, W = Dd.x1 - Dd.x0, H = Dd.z1 - Dd.z0;
      var cv = document.createElement('canvas'), escala = lado / 250;
      cv.width = Math.round(W * escala); cv.height = Math.round(H * escala);
      cv.style.cssText = 'left:' + (Dd.x0 - P.x0) + 'px;top:' + (Dd.z0 - P.z0) + 'px;width:' + W + 'px;height:' + H + 'px';
      lamina.insertBefore(cv, lamina.querySelector('svg'));
      var g = cv.getContext('2d');
      Dd.bloques.forEach(function (b) {
        var im = new Image(); im.decoding = 'async';
        im.onload = function () { if (!estado.destruido) { g.drawImage(im, (b.x0 - Dd.x0) * escala, (b.z0 - Dd.z0) * escala, (b.x1 - b.x0) * escala, (b.z1 - b.z0) * escala); } };
        im.src = BASE + b.archivos[lado === 512 ? 'baja' : 'alta'];
      });
    }
    var vistaPB = { kk: 1, tx: 0, ty: 0 };
    function encuadrePB(s, W, H) {
      var ss = reduce ? Math.round(s) : s;
      var c = camaraEn(lista, ss), ids = ['foto'].concat(PD.paradas.map(function (p) { return p.id; }));
      var va = PD.planob[ids[c.k]], vb = PD.planob[ids[c.k + 1]], a = centroDe(c.k, W, H), b = centroDe(c.k + 1, W, H);
      var libre = W >= 900 ? W * 0.44 : W * 0.88;
      var ancho = Math.exp(lerp(Math.log(va.ancho), Math.log(vb.ancho), c.e)), cx = lerp(va.cx, vb.cx, c.e), cz = lerp(va.cz, vb.cz, c.e);
      var kk = libre / ancho, px = lerp(a.px, b.px, c.e), py = lerp(a.py, b.py, c.e);
      var P = PD.plano;
      vistaPB = { kk: kk, tx: px - (cx - P.x0) * kk, ty: py - (cz - P.z0) * kk };
      return c;
    }
    var pintando = 0;
    function pintar() { if (!pintando && !estado.destruido) pintando = requestAnimationFrame(pintarYa); }
    function pintarYa() {
      pintando = 0;
      if (!lista) return;
      if (sobria) { estado.s = 0; return; }
      var s = objetivo(); estado.s = s;
      var W = vistaRef.w || escenario.clientWidth, H = vistaRef.h || escenario.clientHeight;
      // la foto se funde; el velo que deja leer la portada se va; el plan B aparece al dejar la foto
      escenario.style.setProperty('--foto-op', (1 - suave(0.04, 0.38, s)).toFixed(3));
      escenario.style.setProperty('--velo', (1 - suave(0.0, 0.45, s)).toFixed(3));
      escenario.style.setProperty('--nota-op', s < 0.5 ? '1' : s > 7.5 ? '1' : '0');
      escenario.classList.toggle('mundo--sin-foto', s > 0.6);
      planob.style.setProperty('--planob-op', suave(0.15, 0.6, s).toFixed(3));
      // la vista: qué se está mirando (solo parado en una ficha)
      var k = Math.round(s), parado = Math.abs(s - k) < 0.08 && k > 0;
      var id = parado && tramos[k] ? tramos[k].dataset.parada : '';
      if (id !== estado.parada) {
        estado.parada = id;
        vistaEl.textContent = id ? 'Vista: ' + tramos[k].dataset.vista : '';
        vistaEl.classList.toggle('es-visible', !!id);
        conos.forEach(function (c) { var ok = c.dataset.cono === id || (c.dataset.cono === 'foto' && k === 0); c.classList.toggle('es-actual', ok); });
      }
      var verPB = estado.modo === 'plano' || !estado.cargado;
      if (verPB && PD) {
        var c = encuadrePB(s, W, H);
        lamina.style.transform = 'translate(' + vistaPB.tx.toFixed(1) + 'px,' + vistaPB.ty.toFixed(1) + 'px) scale(' + vistaPB.kk.toFixed(4) + ')';
        if (vistaPB.kk > 2.2) cargarDetalle();
        var andado = lamina.querySelector('[data-andado]');
        if (andado) andado.setAttribute('stroke-dasharray', (lim(c.andado / PD.plano.largo, 0, 1) * 1000).toFixed(1) + ' 1000');
        rotPB.forEach(function (r) {
          var x = vistaPB.tx + (r.x - PD.plano.x0) * vistaPB.kk, y = vistaPB.ty + (r.z - PD.plano.z0) * vistaPB.kk;
          var ok = s >= r.desde && s <= r.hasta && x > 40 && x < W - 40 && y > 60 && y < H - 30;
          if (ok) r.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
          if (ok !== r.visto) { r.visto = ok; r.el.classList.toggle('es-visible', ok); }
        });
      } else rotPB.forEach(function (r) { if (r.visto) { r.visto = false; r.el.classList.remove('es-visible'); } });
    }


    /* ---------- el 3D: el motor de ../../js/lugar.js (crear3d), con la cámara sobre el raíl ---------- */
    function crear3d(THREE, m, R, hiDef) {
      var cv = document.createElement('canvas');
      cv.className = 'mundo__lienzo'; cv.setAttribute('aria-hidden', 'true');
      escenario.insertBefore(cv, velo);
      var ren = new THREE.WebGLRenderer({ canvas: cv, antialias: hiDef, powerPreference: 'high-performance', alpha: false, stencil: false });
      var topeDPR = function () { return estado.calidad >= 1 ? 1 : (movil ? 1.25 : 1.5); };
      ren.setPixelRatio(Math.min(devicePixelRatio || 1, topeDPR()));
      ren.outputColorSpace = THREE.SRGBColorSpace;
      ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false;
      var anis = Math.min(hiDef ? 8 : 4, ren.capabilities.getMaxAnisotropy());
      var esc3 = new THREE.Scene();
      var cam = new THREE.PerspectiveCamera(58, 1.6, 0.3, 50000);
      var disponer = [];
      var guarda = function (o) { disponer.push(o); return o; };
      var i, j, k;
      var CJ = { x0: m.cajas.cerca[0], z0: m.cajas.cerca[1], x1: m.cajas.cerca[2], z1: m.cajas.cerca[3] };
      var VJ = { x0: m.cajas.valle[0], z0: m.cajas.valle[1], x1: m.cajas.valle[2], z1: m.cajas.valle[3] };
      var estilo = getComputedStyle(el);
      var colorDe = function (v, def) { var c = (estilo.getPropertyValue(v) || '').trim(); return /^#[0-9a-f]{6}$/i.test(c) ? c : def; };
      var COL_TRAZO = colorDe('--acento', '#F2B39E');
      var COL_CLARO = '#fff3dc';

      /* --- alturas: cerca (2 m; 4 en el móvil), valle (20 m; 40) y lejos (250 m). A escala real. --- */
      var hC = muestreador(R.cerca), hV = muestreador(R.valle), hL = muestreador(R.lejos);
      function altura(x, z) {
        if (x <= VJ.x0 || x >= VJ.x1 || z <= VJ.z0 || z >= VJ.z1) return hL(x, z);
        var h = hV(x, z), w = pesoCaja(R.cerca, x, z, 40);
        return w > 0 ? lerp(h, hC(x, z), w) : h;
      }
      var hMax = 0; for (i = 0; i < R.valle.data.length; i += 5) if (R.valle.data[i] > hMax) hMax = R.valle.data[i];
      hMax += 30;

      /* --- la sombra del relieve: textura que se rehace en el navegador (por tandas) solo cuando el sol cambia --- */
      var SW = hiDef ? 300 : 150, SH = SW;
      var sDatos = new Uint8Array(SW * SH * 4).fill(255), sTrabajo = new Uint8Array(SW * SH * 4);
      var sTex = guarda(new THREE.DataTexture(sDatos, SW, SH, THREE.RGBAFormat, THREE.UnsignedByteType));
      sTex.minFilter = sTex.magFilter = THREE.LinearFilter; sTex.generateMipmaps = false; sTex.flipY = false; sTex.needsUpdate = true;
      var uSom = { sRelieve: { value: sTex }, scRelieve: { value: new THREE.Vector4(VJ.x0, VJ.z0, VJ.x1, VJ.z1) } };
      var sombra = { tarea: 0, fila: 0, az: 0, alt: 0, lista: false, veces: 0, pend: null };
      var uEst = { estTinte: { value: new THREE.Vector3(1, 1, 1) }, estGris: { value: 0 }, estNieve: { value: 0 } };
      var GLSL_ESTACION = [
        'float lumE = dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );',
        'diffuseColor.rgb = mix( diffuseColor.rgb, vec3( lumE ), estGris ) * estTinte;',
        'if ( estNieve > 0.0 ) {',
        '  float nv = smoothstep( estNieve - 60.0, estNieve + 160.0, vMundo.y + ( lumE - 0.3 ) * 260.0 );',
        '  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.88, 0.9, 0.93 ), nv * 0.85 );',
        '}'].join('\n');
      function pasoSombra() {
        sombra.tarea = 0;
        if (estado.destruido) return;
        var t0 = performance.now();
        while (sombra.fila < SH && performance.now() - t0 < 9) {
          var j1 = Math.min(SH, sombra.fila + 6);
          sombraRelieve(altura, VJ, SW, SH, sombra.az, sombra.alt, sTrabajo, sombra.fila, j1, hMax);
          sombra.fila = j1;
        }
        if (sombra.fila < SH) { sombra.tarea = setTimeout(pasoSombra, 0); return; }
        sDatos.set(sTrabajo); sTex.needsUpdate = true; sombra.lista = true; sombra.veces++;
        if (sombra.pend) { var n = sombra.pend; sombra.pend = null; pideSombra(n[0], n[1]); }
        pedir(true);
      }
      function pideSombra(az, alt) {
        if (sombra.tarea) { sombra.pend = [az, alt]; return; }
        sombra.az = az; sombra.alt = alt; sombra.fila = 0;
        sombra.tarea = setTimeout(pasoSombra, 0);
      }
      // Lambert + la sombra del relieve en la luz direccional (sol o luna); el suelo, además, aclara un poco la ortofoto y
      // lleva el color de la estación
      function parchea(mat, suelo) {
        mat.onBeforeCompile = function (sh) {
          Object.assign(sh.uniforms, uSom); if (suelo) Object.assign(sh.uniforms, uEst);
          sh.vertexShader = 'varying vec3 vMundo;\n' + sh.vertexShader.replace('#include <begin_vertex>', [
            '#include <begin_vertex>',
            'vec4 mw_ = vec4( transformed, 1.0 );',
            '#ifdef USE_INSTANCING', 'mw_ = instanceMatrix * mw_;', '#endif',
            'vMundo = ( modelMatrix * mw_ ).xyz;'].join('\n'));
          var luces = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );',
            'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= factorRelieve;');
          var fs = sh.fragmentShader.replace('#include <lights_fragment_begin>',
            'vec2 uvRelieve = clamp( ( vMundo.xz - scRelieve.xy ) / ( scRelieve.zw - scRelieve.xy ), 0.0, 1.0 );\nfloat factorRelieve = texture2D( sRelieve, uvRelieve ).r;\n' + luces);
          if (suelo) {
            fs = fs.replace('#include <map_fragment>', ['#ifdef USE_MAP', '  vec4 texelSuelo = texture2D( map, vMapUv );', '  texelSuelo.rgb = pow( texelSuelo.rgb, vec3( 0.88 ) );', '  diffuseColor *= texelSuelo;', '#endif'].join('\n'));
            fs = fs.replace('#include <color_fragment>', '#include <color_fragment>\n' + GLSL_ESTACION);
          }
          sh.fragmentShader = 'varying vec3 vMundo;\nuniform sampler2D sRelieve;\nuniform vec4 scRelieve;\n' + (suelo ? 'uniform vec3 estTinte;\nuniform float estGris;\nuniform float estNieve;\n' : '') + fs;
        };
        mat.customProgramCacheKey = function () { return suelo ? 'sierra-suelo' : 'sierra-relieve'; };
        return mat;
      }

      /* --- texturas del suelo: el valle (toda su caja), la cerca a 1 m/px y, según avanza la cámara, los bloques de 250 m --- */
      var ldr = new THREE.TextureLoader(), pendientes = 0, tListo = performance.now() + 9000;
      var cal = hiDef ? 'alta' : 'baja';
      var cargaTex = function (url, alListo) {
        pendientes++;
        return ldr.load(url, function (t) { if (estado.destruido) { t.dispose(); return; } t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anis; guarda(t); if (alListo) alListo(t); pendientes--; pedir(true); },
          undefined, function () { pendientes--; console.warn('Lugar: no carga', url); pedir(true); });
      };
      var O = m.orto, OC = O.cerca, NBX = OC.nbx, NBZ = OC.nbz, BL = (CJ.x1 - CJ.x0) / NBX;
      var matValle = parchea(guarda(new THREE.MeshLambertMaterial({ color: '#5f6a55' })), true);
      var texCerca = null;
      var bloques = OC.bloques.map(function (b) {
        var mat = parchea(guarda(new THREE.MeshLambertMaterial({ color: '#5f6a55' })), true);
        return { b: b, mat: mat, cx: (b.x0 + b.x1) / 2, cz: (b.z0 + b.z1) / 2, pedido: false, propia: false, pos: [], uv: [], nor: [], idx: [], n: 0 };
      });
      cargaTex(BASE + O.valle.archivos[cal] + VER, function (t) { matValle.map = t; matValle.color.set('#ffffff'); matValle.needsUpdate = true; });
      cargaTex(BASE + OC.archivos[cal] + VER, function (t) { texCerca = t; bloques.forEach(function (B) { if (!B.propia) { B.mat.map = t; B.mat.color.set('#ffffff'); B.mat.needsUpdate = true; } }); });
      var enCola = 0, nBloques = 0;
      function pideBloques(x, z) {              // el bloque más cercano a la cámara (a menos de 450 m) que aún no tiene su ortofoto
        if (enCola >= 2) return;
        var mejor = null, dm = 450;
        bloques.forEach(function (B) { if (B.b.archivos && !B.pedido) { var d = Math.hypot(B.cx - x, B.cz - z); if (d < dm) { dm = d; mejor = B; } } });
        if (!mejor) return;
        mejor.pedido = true; enCola++; pendientes++;
        ldr.load(BASE + mejor.b.archivos[cal] + VER, function (t) {
          pendientes--; enCola--; if (estado.destruido) { t.dispose(); return; }
          t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anis; guarda(t);
          t.repeat.set(NBX, NBZ); t.offset.set(-mejor.b.i, mejor.b.j + 1 - NBZ);
          mejor.mat.map = t; mejor.mat.color.set('#ffffff'); mejor.mat.needsUpdate = true; mejor.propia = true; nBloques++; pedir(true);
        }, undefined, function () { pendientes--; enCola--; pedir(true); });
      }

      /* --- el relieve: teselas de 100 m en la caja de cerca (2 m junto al camino) y de 500 m en el valle --- */
      var cinta = m.cinta;
      var normalEn = function (x, z, d, out) {
        var nx = (altura(x - d, z) - altura(x + d, z)) / (2 * d), nz = (altura(x, z - d) - altura(x, z + d)) / (2 * d), l = 1 / Math.sqrt(nx * nx + nz * nz + 1);
        out[0] = nx * l; out[1] = l; out[2] = nz * l;
      };
      function rejilla(B, x0, z0, n, s, faldon, uvFn) {
        var base = B.n, nv = n + 1, ii, jj, nor = [0, 0, 0];
        for (jj = 0; jj <= n; jj++) for (ii = 0; ii <= n; ii++) {
          var x = x0 + ii * s, z = z0 + jj * s;
          B.pos.push(x, altura(x, z), z); uvFn(B.uv, x, z);
          normalEn(x, z, Math.max(s, 3), nor); B.nor.push(nor[0], nor[1], nor[2]);
        }
        B.n += nv * nv;
        for (jj = 0; jj < n; jj++) for (ii = 0; ii < n; ii++) { var a = base + jj * nv + ii, b = a + 1, c = a + nv, d = c + 1; B.idx.push(a, c, b, b, c, d); }
        var borde = [];
        for (ii = 0; ii <= n; ii++) borde.push(ii);
        for (jj = 1; jj <= n; jj++) borde.push(jj * nv + n);
        for (ii = n - 1; ii >= 0; ii--) borde.push(n * nv + ii);
        for (jj = n - 1; jj > 0; jj--) borde.push(jj * nv);
        var f0 = B.n;
        borde.forEach(function (v) {
          var kk = (base + v) * 3, ku = (base + v) * 2;
          B.pos.push(B.pos[kk], B.pos[kk + 1] - faldon, B.pos[kk + 2]); B.uv.push(B.uv[ku], B.uv[ku + 1]); B.nor.push(B.nor[kk], B.nor[kk + 1], B.nor[kk + 2]);
        });
        B.n += borde.length;
        for (var q2 = 0; q2 < borde.length; q2++) {
          var v0 = base + borde[q2], v1 = base + borde[(q2 + 1) % borde.length], w0 = f0 + q2, w1 = f0 + (q2 + 1) % borde.length;
          B.idx.push(v0, w0, v1, v1, w0, w1, v0, v1, w0, v1, w1, w0);
        }
      }
      var uvCerca = function (uv, x, z) { uv.push((x - CJ.x0) / (CJ.x1 - CJ.x0), 1 - (z - CJ.z0) / (CJ.z1 - CJ.z0)); };
      var uvValle = function (uv, x, z) { uv.push((x - VJ.x0) / (VJ.x1 - VJ.x0), 1 - (z - VJ.z0) / (VJ.z1 - VJ.z0)); };
      function geoDe(B) {
        var g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(B.pos), 3));
        g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(B.nor), 3));
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(B.uv), 2));
        g.setIndex(B.n > 65535 ? new THREE.Uint32BufferAttribute(B.idx, 1) : new THREE.Uint16BufferAttribute(B.idx, 1));
        g.computeBoundingSphere();
        B.pos = B.uv = B.nor = B.idx = null;
        return guarda(g);
      }
      var distCamino = function (x, z) { var d = 1e9; for (var c4 = 0; c4 < cinta.length; c4 += 3) { var dd = Math.hypot(cinta[c4][0] - x, cinta[c4][1] - z); if (dd < d) d = dd; } return d; };
      var TC = 100, NTX = Math.round((CJ.x1 - CJ.x0) / TC), NTZ = Math.round((CJ.z1 - CJ.z0) / TC), pasoTes = new Float32Array(NTX * NTZ);
      var PASOS_C = hiDef ? [[75, 2], [220, 4], [1e9, 10]] : [[75, 4], [220, 10], [1e9, 20]];   // dividen los 100 m de la tesela
      for (j = 0; j < NTZ; j++) for (i = 0; i < NTX; i++) {
        var tx0 = CJ.x0 + i * TC, tz0 = CJ.z0 + j * TC, dmin = distCamino(tx0 + TC / 2, tz0 + TC / 2) - TC * 0.5;
        var s = PASOS_C[PASOS_C.length - 1][1]; for (var pp = 0; pp < PASOS_C.length; pp++) if (dmin < PASOS_C[pp][0]) { s = PASOS_C[pp][1]; break; }
        pasoTes[j * NTX + i] = s;
        var B = bloques[Math.min(NBZ - 1, Math.floor((tz0 + 1 - CJ.z0) / BL)) * NBX + Math.min(NBX - 1, Math.floor((tx0 + 1 - CJ.x0) / BL))];
        rejilla(B, tx0, tz0, TC / s, s, Math.max(3, s * 0.6), uvCerca);
      }
      var suelo = new THREE.Group(); esc3.add(suelo);
      bloques.forEach(function (B) { var me = new THREE.Mesh(geoDe(B), B.mat); me.name = 'cerca ' + B.b.i + B.b.j; me.receiveShadow = true; suelo.add(me); });
      // el valle: teselas de 500 m fuera de la caja de cerca, más bastas según se alejan
      (function () {
        var TV = 500, B = { pos: [], uv: [], nor: [], idx: [], n: 0 }, PV = hiDef ? [[600, 20], [1800, 50], [1e9, 100]] : [[600, 50], [1800, 100], [1e9, 250]];   // dividen los 500 m
        for (var zz = VJ.z0; zz < VJ.z1 - 1; zz += TV) for (var xx = VJ.x0; xx < VJ.x1 - 1; xx += TV) {
          if (xx >= CJ.x0 - 1 && xx + TV <= CJ.x1 + 1 && zz >= CJ.z0 - 1 && zz + TV <= CJ.z1 + 1) continue;
          var dx = Math.max(CJ.x0 - (xx + TV), xx - CJ.x1, 0), dz = Math.max(CJ.z0 - (zz + TV), zz - CJ.z1, 0), d = Math.hypot(dx, dz), st = PV[PV.length - 1][1];
          for (var p2 = 0; p2 < PV.length; p2++) if (d < PV[p2][0]) { st = PV[p2][1]; break; }
          rejilla(B, xx, zz, TV / st, st, Math.max(10, st * 0.5), uvValle);
        }
        var me = new THREE.Mesh(geoDe(B), matValle); me.name = 'valle'; suelo.add(me);
      })();
      // la altura de la MALLA en un punto (no la del MDT): la cinta del camino, el río y los árboles se apoyan en ella
      function alturaMalla(x, z) {
        if (x <= CJ.x0 || x >= CJ.x1 || z <= CJ.z0 || z >= CJ.z1) return altura(x, z);
        var s = pasoTes[Math.min(NTZ - 1, Math.floor((z - CJ.z0) / TC)) * NTX + Math.min(NTX - 1, Math.floor((x - CJ.x0) / TC))];
        var gx = Math.floor((x - CJ.x0) / s), gz = Math.floor((z - CJ.z0) / s), xa = CJ.x0 + gx * s, za = CJ.z0 + gz * s, fx = (x - xa) / s, fz = (z - za) / s;
        var hb = altura(xa + s, za), hc = altura(xa, za + s);
        if (fx + fz <= 1) { var ha = altura(xa, za); return ha + (hb - ha) * fx + (hc - ha) * fz; }
        var hd = altura(xa + s, za + s); return hd + (hc - hd) * (1 - fx) + (hb - hd) * (1 - fz);
      }
      // lejos: el anillo de las sierras del fondo (MDT25 a 250 m)
      var matLejos = parchea(guarda(new THREE.MeshLambertMaterial({ color: '#5c6658', polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 })), true);
      cargaTex(BASE + O.lejos.archivo + VER, function (t) { matLejos.map = t; matLejos.color.set('#ffffff'); matLejos.needsUpdate = true; });
      (function () {
        var L = R.lejos, B = { pos: [], uv: [], nor: [], idx: [], n: 0 }, sx = (L.x1 - L.x0) / (L.w - 1), sz = (L.z1 - L.z0) / (L.h - 1), ii, jj;
        for (jj = 0; jj < L.h; jj++) for (ii = 0; ii < L.w; ii++) {
          var x = L.x0 + ii * sx, z = L.z0 + jj * sz;
          B.pos.push(x, L.data[jj * L.w + ii], z); B.uv.push(ii / (L.w - 1), 1 - jj / (L.h - 1));
          var nx = (hL(x - sx, z) - hL(x + sx, z)) / (2 * sx), nz = (hL(x, z - sz) - hL(x, z + sz)) / (2 * sz), l = 1 / Math.sqrt(nx * nx + nz * nz + 1);
          B.nor.push(nx * l, l, nz * l);
        }
        B.n = L.w * L.h;
        var hu = L.hueco;
        for (jj = 0; jj < L.h - 1; jj++) for (ii = 0; ii < L.w - 1; ii++) {
          if (ii >= hu[0] && ii < hu[2] && jj >= hu[1] && jj < hu[3]) continue;
          var a = jj * L.w + ii, b = a + 1, c = a + L.w, d = c + 1;
          B.idx.push(a, c, b, b, c, d);
        }
        var me = new THREE.Mesh(geoDe(B), matLejos); me.name = 'lejos'; esc3.add(me);
      })();

      /* --- cielo: cúpula con el degradado en los vértices, sol y luna dibujados, estrellas --- */
      var RC = 40000;
      var geoCielo = guarda(new THREE.SphereGeometry(RC, 48, 24)), nC = geoCielo.attributes.position.count;
      geoCielo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(nC * 3), 3));
      var cielo = new THREE.Mesh(geoCielo, guarda(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false })));
      cielo.renderOrder = -10; cielo.frustumCulled = false; esc3.add(cielo);
      var cZ = new THREE.Color(), cH = new THREE.Color(), cL = new THREE.Color('#ffb27a');
      function pintarCielo(c, dir, brillo) {
        cZ.set(c.cz); cH.set(c.ch);
        var P = geoCielo.attributes.position.array, Cc = geoCielo.attributes.color.array;
        for (var kk = 0; kk < nC; kk++) {
          var x = P[kk * 3] / RC, y = P[kk * 3 + 1] / RC, z = P[kk * 3 + 2] / RC;
          var t = y < -0.02 ? 0 : suave(-0.02, 0.5, y), sd = Math.max(0, x * dir.x + y * dir.y + z * dir.z), vel = 1 - suave(0, 0.5, Math.abs(y));
          var g = brillo * (Math.pow(sd, 5) * 0.45 + Math.pow(sd, 40) * 0.4) * vel;
          Cc[kk * 3] = lerp(cH.r, cZ.r, t) + cL.r * g; Cc[kk * 3 + 1] = lerp(cH.g, cZ.g, t) + cL.g * g; Cc[kk * 3 + 2] = lerp(cH.b, cZ.b, t) + cL.b * g;
        }
        geoCielo.attributes.color.needsUpdate = true;
      }
      esc3.fog = new THREE.FogExp2('#d9e2e9', 1 / 12000);
      var rnd = azar(23), nE = hiDef ? 1000 : 500, ePos = new Float32Array(nE * 3);
      for (i = 0; i < nE; i++) {
        var a0 = rnd() * Math.PI * 2, hh0 = Math.asin(0.02 + rnd() * 0.97);
        ePos[i * 3] = Math.cos(hh0) * Math.sin(a0) * 37000; ePos[i * 3 + 1] = Math.sin(hh0) * 37000; ePos[i * 3 + 2] = -Math.cos(hh0) * Math.cos(a0) * 37000;
      }
      var eGeo = guarda(new THREE.BufferGeometry()); eGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
      var estrellas = new THREE.Points(eGeo, guarda(new THREE.PointsMaterial({ color: '#f3eee4', size: movil ? 1.4 : 1.7, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })));
      estrellas.frustumCulled = false; estrellas.visible = false; esc3.add(estrellas);
      var texDe = function (lado, f) { var c = lienzo(lado, f), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return guarda(t); };
      var solS = new THREE.Sprite(guarda(new THREE.SpriteMaterial({ map: texDe(128, function (g, l) { var r = g.createRadialGradient(l / 2, l / 2, 0, l / 2, l / 2, l / 2); r.addColorStop(0, 'rgba(255,248,226,1)'); r.addColorStop(0.13, 'rgba(255,236,190,1)'); r.addColorStop(0.3, 'rgba(255,205,150,.35)'); r.addColorStop(1, 'rgba(255,205,150,0)'); g.fillStyle = r; g.fillRect(0, 0, l, l); }), fog: false, depthWrite: false, transparent: true, toneMapped: false })));
      solS.scale.set(3300, 3300, 1); esc3.add(solS);
      var lunaCv = document.createElement('canvas'); lunaCv.width = lunaCv.height = 128;
      var lunaTex = guarda(new THREE.CanvasTexture(lunaCv)); lunaTex.colorSpace = THREE.SRGBColorSpace;
      var lunaS = new THREE.Sprite(guarda(new THREE.SpriteMaterial({ map: lunaTex, fog: false, depthWrite: false, transparent: true, toneMapped: false })));
      lunaS.scale.set(1300, 1300, 1); lunaS.visible = false; esc3.add(lunaS);
      var faseLuna = -1;
      function pintarLuna(fase) {
        var g = lunaCv.getContext('2d'), Ld = 128, r = Ld * 0.36, c = Ld / 2;
        g.clearRect(0, 0, Ld, Ld); g.save(); g.translate(c, c);
        g.fillStyle = 'rgba(40,50,70,.5)'; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
        var crec = fase < 0.5, p = crec ? fase : 1 - fase; if (!crec) g.scale(-1, 1);
        var kk = Math.cos(2 * Math.PI * p);
        g.shadowColor = 'rgba(242,236,227,.55)'; g.shadowBlur = Ld * 0.1; g.fillStyle = '#f1ebdc';
        g.beginPath(); g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, false);
        g.ellipse(0, 0, Math.max(0.01, Math.abs(kk)) * r, r, 0, Math.PI / 2, kk >= 0 ? -Math.PI / 2 : 3 * Math.PI / 2, kk >= 0);
        g.fill(); g.restore(); lunaTex.needsUpdate = true;
      }

      /* --- luces: el sol (sombras solo alrededor de la cámara, que se mueven con ella), la luna y el cielo --- */
      var luzSol = new THREE.DirectionalLight('#ffffff', 2.6);
      luzSol.castShadow = true;
      var SM = hiDef ? 2048 : 1024, SR = hiDef ? 70 : 50;
      luzSol.shadow.mapSize.set(SM, SM);
      Object.assign(luzSol.shadow.camera, { left: -SR, right: SR, top: SR, bottom: -SR, near: 1, far: 1200 });
      luzSol.shadow.camera.updateProjectionMatrix();
      luzSol.shadow.bias = -0.0006; luzSol.shadow.normalBias = 0.06;
      var centroSombra = new THREE.Vector3(0, m.cota, 0);
      luzSol.target.position.copy(centroSombra);
      var luzLuna = new THREE.DirectionalLight('#a8bce0', 0);
      luzLuna.target.position.copy(centroSombra);
      var hemi = new THREE.HemisphereLight('#dfe8f0', '#5d5444', 1.6);
      esc3.add(luzSol, luzSol.target, luzLuna, luzLuna.target, hemi);

      /* --- materiales y piezas --- */
      var texRep = function (c) { var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = anis; return guarda(t); };
      var lam = function (o) { return parchea(guarda(new THREE.MeshLambertMaterial(o)), false); };
      var MAT = {
        piedra: lam({ map: texRep(texPiedra(7)) }), piedraClara: lam({ map: texRep(texPiedra(19, true)) }), blanco: lam({ map: texRep(texRevoco('#e9e5dc', 5)) }),
        pizarra: lam({ map: texRep(texPizarra(3)), side: THREE.DoubleSide }), cumbrera: lam({ color: '#33363a' }),
        castano: lam({ map: texRep(texMadera('#4a3322', 9)) }), castanoH: lam({ map: texRep(texMadera('#4f3626', 4, true)) }), viga: lam({ map: texRep(texMadera('#3d2a1c', 6, true)) }),
        cristal: lam({ color: '#262d35' }), losas: lam({ map: texRep(texLosas(6)) }), farol: lam({ color: '#1d1e20' }),
        muro: lam({ map: texRep(texPiedra(31)) }), tejado: lam({ map: texRep(texPizarra(11)), vertexColors: true, side: THREE.DoubleSide }),
      };
      function cajaGeo(w, h, d, tesela) {
        var g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, T = tesela || 2.4;
        var dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
        for (var f = 0; f < 6; f++) for (var v = 0; v < 4; v++) { var ix = f * 4 + v; uv.setXY(ix, uv.getX(ix) * dims[f][0] / T, uv.getY(ix) * dims[f][1] / T); }
        return g;
      }
      // faldones a dos aguas sobre un rectángulo (cumbrera a lo largo de x), desde el borde del muro (y = 0 en z = ±lv/2)
      function tejadoGeo(lu, lv, pend, vuelo, vueloH) {
        var hu = lu / 2 + vueloH, hv = lv / 2 + vuelo, pos = [], uv = [], T = 2.0, alto = lv / 2 * pend, ye = -vuelo * pend;
        var Pp = [[-hu, ye, -hv], [hu, ye, -hv], [hu, alto, 0], [-hu, alto, 0], [-hu, ye, hv], [hu, ye, hv]];
        [[0, 1, 2, 0, 2, 3], [4, 3, 2, 4, 2, 5]].forEach(function (ids) {
          ids.forEach(function (id) { var p = Pp[id]; pos.push(p[0], p[1], p[2]); uv.push((p[0] + hu) / T, Math.hypot(p[2], p[1] - alto) / T); });
        });
        var g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        g.computeVertexNormals();
        return g;
      }
      // a cuatro aguas (la panera): cumbrera corta a lo largo de x
      function tejado4Geo(lu, lv, pend, vuelo) {
        var hu = lu / 2 + vuelo, hv = lv / 2 + vuelo, alto = hv * pend, cr = Math.max(0.2, hu - hv), ye = 0, pos = [], uv = [];
        var a = [-hu, ye, -hv], b = [hu, ye, -hv], c = [hu, ye, hv], d = [-hu, ye, hv], e = [-cr, alto, 0], f = [cr, alto, 0];
        [[a, b, f, a, f, e], [b, c, f], [c, d, e, c, e, f], [d, a, e]].forEach(function (tri) {
          tri.forEach(function (p) { pos.push(p[0], p[1], p[2]); uv.push(p[0] / 2, p[2] / 2 + p[1] / 2); });
        });
        var g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        g.computeVertexNormals();
        return g;
      }
      function hastialGeo(lv, alto) {
        var g = new THREE.BufferGeometry(), hv = lv / 2;
        g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, hv, 0, 0, -hv, 0, alto, 0], 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute([hv / 2.4, 0, -hv / 2.4, 0, 0, alto / 2.4], 2));
        g.computeVertexNormals();
        return g;
      }
      function muroGeo(anillo, y0, y1) {
        var pos = [], uv = [], u = 0, n = anillo.length, ar = 0, kk;
        for (kk = 0; kk < n; kk++) { var p0 = anillo[kk], p1 = anillo[(kk + 1) % n]; ar += p0[0] * p1[1] - p1[0] * p0[1]; }
        var sg = ar > 0 ? 1 : -1;
        for (kk = 0; kk < n; kk++) {
          var a = anillo[kk], b = anillo[(kk + 1) % n], lg = Math.hypot(b[0] - a[0], b[1] - a[1]);
          var qd = [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]];
          var o = sg > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3], uvs = [[u, y0], [u + lg, y0], [u + lg, y1], [u, y1]];
          o.forEach(function (id) { pos.push(qd[id][0], qd[id][1], qd[id][2]); uv.push(uvs[id][0] / 2.4, uvs[id][1] / 2.4); });
          u += lg;
        }
        var g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        g.computeVertexNormals();
        return g;
      }
      var mPieza = new THREE.Matrix4(), qPieza = new THREE.Quaternion(), ePieza = new THREE.Euler(), vPieza = new THREE.Vector3(), uno = new THREE.Vector3(1, 1, 1);
      function coloca(g, x, y, z, ry) { ePieza.set(0, ry || 0, 0); qPieza.setFromEuler(ePieza); mPieza.compose(vPieza.set(x, y, z), qPieza, uno); g.applyMatrix4(mPieza); return g; }
      function junta(lista, conColor) {
        var n = 0; lista.forEach(function (x) { n += x.g.attributes.position.count; });
        var Pp = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), Cc = conColor ? new Float32Array(n * 3) : null, o = 0;
        lista.forEach(function (x) {
          var g = x.g, c = g.attributes.position.count;
          Pp.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); U.set(g.attributes.uv.array, o * 2);
          if (Cc) for (var q3 = 0; q3 < c; q3++) { Cc[(o + q3) * 3] = x.c.r; Cc[(o + q3) * 3 + 1] = x.c.g; Cc[(o + q3) * 3 + 2] = x.c.b; }
          o += c; g.dispose();
        });
        var r = new THREE.BufferGeometry();
        r.setAttribute('position', new THREE.BufferAttribute(Pp, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('uv', new THREE.BufferAttribute(U, 2));
        if (Cc) r.setAttribute('color', new THREE.BufferAttribute(Cc, 3));
        r.computeBoundingSphere();
        return guarda(r);
      }
      function Lote() { this.l = {}; this.n = 0; }
      Lote.prototype.pon = function (mat, g, x, y, z, ry, color) { if (g.index) { var g2 = g.toNonIndexed(); g.dispose(); g = g2; } coloca(g, x, y, z, ry); (this.l[mat] = this.l[mat] || []).push({ g: g, c: color }); this.n++; return this; };
      Lote.prototype.caja = function (mat, w, h, d, x, y, z, ry) { return this.pon(mat, cajaGeo(w, h, d), x, y, z, ry); };
      Lote.prototype.mallas = function (grupo, sombraS) {
        var l = this.l;
        Object.keys(l).forEach(function (kk) { var me = new THREE.Mesh(junta(l[kk], kk === 'tejado'), MAT[kk]); me.name = kk; me.castShadow = !!sombraS; me.receiveShadow = !!sombraS; grupo.add(me); });
      };
      var eje = new THREE.Vector3(), Y1 = new THREE.Vector3(0, 1, 0), qBarra = new THREE.Quaternion();
      function barra(L, mat, a, b, r, lados) {
        eje.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); var len = eje.length(); if (len < 0.05) return;
        var g = new THREE.CylinderGeometry(r, r, len, lados || 6, 1); qBarra.setFromUnitVectors(Y1, eje.normalize()); g.applyQuaternion(qBarra);
        g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
        L.pon(mat, g, 0, 0, 0, 0);
      }
      var sueloEn = function (pts) { var mn = Infinity, mx = -Infinity; pts.forEach(function (p) { var h = alturaMalla(p[0], p[1]); if (h < mn) mn = h; if (h > mx) mx = h; }); return [mn, mx]; };
      var esquinas = function (r, mg) { var c = Math.cos(r.ang), s = Math.sin(r.ang), hu = r.lu / 2 + (mg || 0), hv = r.lv / 2 + (mg || 0); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (e) { return [r.cx + e[0] * hu * c - e[1] * hv * s, r.cz + e[0] * hu * s + e[1] * hv * c]; }); };

      /* --- LA CASA (Catastro Q20401000PH97B, Palacio de Naviego 10). A ojo desde sus fotos (LUGAR.md):
             · el bloque grande (19 × 13 m, cumbrera NE–SO): planta baja de piedra y arriba revoco blanco con carpinterías
               de castaño (la casa blanca de la foto de la panera), dos plantas sobre el suelo de arriba y el semisótano que
               asoma por el lado de abajo (el del río), tejado de losa de pizarra;
             · el ala del sureste (11 × 5 m): la casa de piedra de lajas del logo y de sus fotos, una planta y bajo cubierta,
               con el alero ancho sobre vigas de castaño, la puerta de dos hojas y el ventanuco del desván en el hastial
               que da al césped;
             · la franja adosada al suroeste (alpendre): piedra, a un agua;
             · la panera sobre seis pegollos con su muela, el corredor con balaústres y el tejado de losa a cuatro aguas,
               al este, junto al patio enlosado. --- */
      var CA = m.casa, LC = new Lote(), casaG = new THREE.Group(); esc3.add(casaG);
      var ventanasLuz = [], faroles = [];
      function bloque(r) {          // un grupo alineado con el rectángulo del bloque: x a lo largo, z de través; y desde el suelo de arriba
        var sp = sueloEn(esquinas(r, 0.5).concat([[r.cx, r.cz]]));
        return { r: r, y0: sp[1], yBajo: sp[0], hx: r.lu / 2, hz: r.lv / 2, a: function (u, v) { var c = Math.cos(r.ang), s = Math.sin(r.ang); return [r.cx + u * c - v * s, r.cz + u * s + v * c]; } };
      }
      // una pieza en el marco de un bloque: (u, y, v) del centro, tamaño (w a lo largo de u, h, d de través)
      function pz(Bq, mat, w, h, d, u, y, v, rot) { var p = Bq.a(u, v); LC.caja(mat, w, h, d, p[0], Bq.y0 + y, p[1], -Bq.r.ang + (rot || 0)); }
      // ventana en la cara ±v (lado largo) o ±u (hastial) del bloque
      function ventana(Bq, cara, a, y, w, h, o) {
        o = o || {};
        var fuera = cara === 'v+' || cara === 'u+' ? 1 : -1, eh = cara[0] === 'u';
        var pon = function (mat, ww, hh, dd, dsal) {
          if (eh) pz(Bq, mat, dd, hh, ww, fuera * (Bq.hx + dsal), y, a); else pz(Bq, mat, ww, hh, dd, a, y, fuera * (Bq.hz + dsal));
        };
        pon(o.marco || 'viga', w + 0.3, 0.16, 0.12, 0.03);                         // dintel de castaño
        pon(o.marco || 'castano', w, h, 0.08, 0.02);
        pon('cristal', w - 0.14, h - 0.14, 0.04, 0.06);
        if (!o.ciega) pon('castano', 0.06, h - 0.1, 0.06, 0.08);
        pon('piedraClara', w + 0.16, 0.07, 0.2, 0.08);                            // alféizar
        if (o.luz) ventanasLuz.push({ Bq: Bq, cara: cara, a: a, y: y, w: w - 0.14, h: h - 0.14 });
      }
      function puerta(Bq, cara, a, w, h, luz, farol) {
        var fuera = cara === 'v+' || cara === 'u+' ? 1 : -1, eh = cara[0] === 'u';
        var pon = function (mat, ww, hh, dd, dsal, yy) {
          if (eh) pz(Bq, mat, dd, hh, ww, fuera * (Bq.hx + dsal), yy, a); else pz(Bq, mat, ww, hh, dd, a, yy, fuera * (Bq.hz + dsal));
        };
        pon('viga', w + 0.5, 0.24, 0.16, 0.04, h + 0.12);
        pon('castano', w, h, 0.08, 0.02, h / 2);
        pon('viga', 0.05, h - 0.05, 0.06, 0.07, h / 2);
        pon('losas', w + 0.6, 0.12, 0.8, 0.4, 0.06);
        if (luz) ventanasLuz.push({ Bq: Bq, cara: cara, a: a, y: h * 0.7, w: w * 0.18, h: h * 0.18, rendija: true });
        if (farol) [-1, 1].forEach(function (sg) {
          var aa = a + sg * (w / 2 + 0.35);
          if (eh) pz(Bq, 'farol', 0.18, 0.28, 0.18, fuera * (Bq.hx + 0.16), h - 0.1, aa); else pz(Bq, 'farol', 0.18, 0.28, 0.18, aa, h - 0.1, fuera * (Bq.hz + 0.16));
          faroles.push({ Bq: Bq, cara: cara, a: aa, y: h - 0.1 });
        });
      }
      // un bloque con muros, alero de vigas y tejado a dos aguas (cumbrera a lo largo de u)
      function cuerpo(Bq, o) {
        var hx = Bq.hx, hz = Bq.hz, ALERO = o.alero, PEND = o.pend || 0.58, VU = o.vuelo || 0.7, VH = o.vueloH || 0.45, baja = Bq.y0 - Bq.yBajo + 0.6;
        // muros: piedra hasta «zocalo»; encima, el material del bloque
        var z0 = o.zocalo !== undefined ? o.zocalo : ALERO;
        pz(Bq, o.zocaloMat || 'piedra', Bq.r.lu, z0 + baja, Bq.r.lv, 0, (z0 - baja) / 2, 0);
        if (z0 < ALERO) pz(Bq, o.mat, Bq.r.lu - 0.04, ALERO - z0, Bq.r.lv - 0.04, 0, (z0 + ALERO) / 2, 0);
        // alero: vigas de castaño que asoman (los canecillos) y la tabla
        [-1, 1].forEach(function (sg) {
          for (var u = -hx + 0.3; u <= hx - 0.2; u += o.pasoVigas || 0.7) pz(Bq, 'viga', 0.14, 0.16, VU + 0.1, u, ALERO - 0.05, sg * (hz + VU / 2 - 0.02));
          pz(Bq, 'castanoH', Bq.r.lu + 2 * VH, 0.05, VU + 0.1, 0, ALERO + 0.05, sg * (hz + VU / 2 - 0.05));
        });
        var g = tejadoGeo(Bq.r.lu, Bq.r.lv, PEND, VU, VH), p = Bq.a(0, 0);
        LC.pon('pizarra', g, p[0], Bq.y0 + ALERO + 0.08, p[1], -Bq.r.ang);
        var cumbre = ALERO + 0.08 + hz * PEND;
        var c0 = Bq.a(-hx - VH, 0), c1 = Bq.a(hx + VH, 0);
        barra(LC, 'cumbrera', [c0[0], Bq.y0 + cumbre + 0.08, c0[1]], [c1[0], Bq.y0 + cumbre + 0.08, c1[1]], 0.09);
        [-1, 1].forEach(function (sg) {
          var h0 = Bq.a(sg * (hx - 0.02), 0);
          LC.pon(o.hastialMat || o.mat, hastialGeo(Bq.r.lv - 0.04, (hz - 0.02) * PEND), h0[0], Bq.y0 + ALERO, h0[1], -Bq.r.ang + (sg > 0 ? 0 : Math.PI));
          // las vigas que sostienen el vuelo del tejado en el hastial (se ven en sus fotos)
          [-0.55, 0, 0.55].forEach(function (f) {
            var vv = f * hz, yy = ALERO + (hz - Math.abs(vv)) * PEND - 0.12;
            pz(Bq, 'viga', VH + 0.4, 0.16, 0.14, sg * (hx + VH / 2 - 0.1), yy, vv);
          });
        });
        if (o.chimenea) { var ch = o.chimenea; pz(Bq, 'piedra', 0.7, 1.5, 0.6, ch[0], ALERO + (hz - Math.abs(ch[1])) * PEND + 0.4, ch[1]); pz(Bq, 'pizarra', 0.9, 0.07, 0.8, ch[0], ALERO + (hz - Math.abs(ch[1])) * PEND + 1.2, ch[1]); }
        return cumbre;
      }
      var BP = bloque(CA.bloques.principal), BA = bloque(CA.bloques.ala), BL2 = bloque(CA.bloques.alpendre);
      // el bloque grande: dos plantas sobre su suelo de arriba (el del lado del monte); planta baja de piedra
      var cumP = cuerpo(BP, { alero: 5.6, zocalo: 2.7, mat: 'blanco', hastialMat: 'blanco', pend: 0.5, vuelo: 0.75, vueloH: 0.5, chimenea: [-3.2, 2.4] });
      // el ala de piedra: una planta y bajo cubierta (hastial con el ventanuco del desván)
      var cumA = cuerpo(BA, { alero: 3.0, mat: 'piedra', pend: 0.62, vuelo: 0.95, vueloH: 0.75, pasoVigas: 0.65 });
      // el alpendre: piedra, un poco más bajo
      cuerpo(BL2, { alero: 2.7, mat: 'piedra', pend: 0.45, vuelo: 0.4, vueloH: 0.3 });
      (function () {
        var kk;
        // ventanas del bloque grande: abajo (piedra) pequeñas; arriba, en el revoco blanco, más anchas, con su dintel de castaño
        [-1, 1].forEach(function (sg) {
          var cara = sg > 0 ? 'v+' : 'v-';
          for (kk = -2; kk <= 2; kk++) {
            var u = kk * BP.hx * 0.38;
            ventana(BP, cara, u, 1.5, 0.75, 0.95, { luz: (kk + sg) % 3 === 0 });
            ventana(BP, cara, u, 4.1, 1.0, 1.15, { luz: (kk - sg) % 2 === 0 });
          }
        });
        [-1, 1].forEach(function (sg) { var cara = sg > 0 ? 'u+' : 'u-'; [-0.45, 0.45].forEach(function (f, n) { ventana(BP, cara, f * BP.hz, 4.1, 0.95, 1.1, { luz: n === 0 }); ventana(BP, cara, f * BP.hz, 1.5, 0.7, 0.9, {}); }); ventana(BP, cara, 0, 6.4, 0.6, 0.7, {}); });
        // el ala de piedra: en el hastial del césped (el del sureste, el +u o el −u según la planta: el más alejado del bloque
        // grande) la puerta de dos hojas con sus dos faroles, una ventana y el ventanuco del desván; en el lado largo, otra
        // puerta y dos ventanas
        var lejos = (function () { var a = BA.a(BA.hx, 0), b = BA.a(-BA.hx, 0); return Math.hypot(a[0] - BP.r.cx, a[1] - BP.r.cz) > Math.hypot(b[0] - BP.r.cx, b[1] - BP.r.cz) ? 'u+' : 'u-'; })();
        puerta(BA, lejos, -0.6, 1.5, 2.15, true, true);
        ventana(BA, lejos, 1.35, 1.45, 0.9, 1.0, { luz: true });
        ventana(BA, lejos, 0, 3.75, 0.55, 0.6, { luz: true });
        var largo = (function () { var a = BA.a(0, BA.hz), b = BA.a(0, -BA.hz); return Math.hypot(a[0] - CA.cesped.x, a[1] - CA.cesped.z) < Math.hypot(b[0] - CA.cesped.x, b[1] - CA.cesped.z) ? 'v+' : 'v-'; })();
        puerta(BA, largo, -BA.hx * 0.35, 1.3, 2.1, true, false);
        ventana(BA, largo, BA.hx * 0.15, 1.45, 0.95, 1.05, { luz: true });
        ventana(BA, largo, BA.hx * 0.62, 1.45, 0.95, 1.05, {});
        // el enlosado delante del ala (el caminito de lajas por el lado largo, como en sus fotos)
        var lb = BA.a(0, (largo === 'v+' ? 1 : -1) * (BA.hz + 0.9));
        LC.caja('losas', BA.r.lu + 1.5, 0.3, 1.6, lb[0], sueloEn([lb])[0] - 0.12, lb[1], -BA.r.ang);
      })();
      // la panera: seis pegollos de piedra con su muela, la caja de castaño, el corredor con balaústres y el tejado a
      // cuatro aguas de losa (Panera-de-Casa-Sierra.jpg, panera-apartamentos-sierra.jpg y home-2.jpg)
      (function () {
        var Pn = CA.panera, yS = alturaMalla(Pn.x, Pn.z), c = Math.cos(Pn.ang), s = Math.sin(Pn.ang);
        var a = function (u, v) { return [Pn.x + u * c - v * s, Pn.z + u * s + v * c]; };
        var hu = Pn.largo / 2, hv = Pn.fondo / 2, PEG = 1.75, MUELA = 0.14, Y0 = yS + PEG + MUELA, CAJA = 2.2, COR = 0.75, ry = -Pn.ang;
        var bajoP = sueloEn([a(-hu, -hv), a(hu, -hv), a(hu, hv), a(-hu, hv)]);
        // el patio enlosado bajo la panera
        LC.caja('losas', Pn.largo + 4, 0.4, Pn.fondo + 4, Pn.x, bajoP[0] - 0.12, Pn.z, ry);
        [[-hu + 0.4, -hv + 0.4], [0, -hv + 0.4], [hu - 0.4, -hv + 0.4], [-hu + 0.4, hv - 0.4], [0, hv - 0.4], [hu - 0.4, hv - 0.4]].forEach(function (e) {
          var p = a(e[0], e[1]), ys = alturaMalla(p[0], p[1]);
          var peg = new THREE.CylinderGeometry(0.2, 0.3, Y0 - MUELA - ys + 0.3, 8); LC.pon('piedraClara', peg, p[0], (Y0 - MUELA + ys - 0.3) / 2, p[1], 0);
          LC.pon('piedraClara', new THREE.CylinderGeometry(0.45, 0.42, MUELA, 10), p[0], Y0 - MUELA / 2, p[1], 0);     // la muela
        });
        var p0 = a(0, 0);
        LC.caja('viga', Pn.largo + 0.2, 0.22, Pn.fondo + 0.2, p0[0], Y0 + 0.11, p0[1], ry);                    // las vigas del piso
        LC.caja('castano', Pn.largo, CAJA, Pn.fondo, p0[0], Y0 + 0.22 + CAJA / 2, p0[1], ry);                    // la caja de tablas
        // el corredor alrededor: suelo, balaústres y barandal
        LC.caja('castanoH', Pn.largo + 2 * COR, 0.07, Pn.fondo + 2 * COR, p0[0], Y0 + 0.26, p0[1], ry);
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (e) {
          var lado = e[0] ? Pn.fondo + 2 * COR : Pn.largo + 2 * COR, du = e[0] * (hu + COR), dv = e[1] * (hv + COR);
          for (var t = -lado / 2 + 0.1; t <= lado / 2 - 0.05; t += 0.14) {
            var p = a(e[0] ? du : t, e[1] ? dv : t);
            LC.caja('castano', 0.05, 0.75, 0.05, p[0], Y0 + 0.66, p[1], ry);
          }
          var pm = a(du, dv);
          LC.caja('viga', e[0] ? 0.09 : lado, 0.09, e[0] ? lado : 0.09, pm[0], Y0 + 1.06, pm[1], ry);
        });
        // los pies derechos del corredor hasta el alero y el tejado a cuatro aguas
        [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1]].forEach(function (e) { var p = a(e[0] * (hu + COR - 0.05), e[1] * (hv + COR - 0.05)); LC.caja('viga', 0.13, CAJA + 0.1, 0.13, p[0], Y0 + 0.3 + (CAJA + 0.1) / 2, p[1], ry); });
        LC.pon('pizarra', tejado4Geo(Pn.largo + 2 * COR, Pn.fondo + 2 * COR, 0.62, 0.55), p0[0], Y0 + 0.32 + CAJA + 0.12, p0[1], ry);
        // la escalera de piedra (en sus fotos, adosada a un lado; aquí, en el lado largo que mira a la casa): cinco peldaños
        var NPE = 5, arriba = Y0 + 0.26;
        for (var e2 = 0; e2 < NPE; e2++) {
          var pe = a(-hu + 1.0, -(hv + COR + 0.2 + e2 * 0.34)), ye = alturaMalla(pe[0], pe[1]), techoP = arriba - (e2 + 1) * (arriba - ye) / (NPE + 1);
          LC.caja('piedraClara', 1.1, Math.max(0.2, techoP - ye + 0.3), 0.36, pe[0], (techoP + ye - 0.3) / 2, pe[1], ry);
        }
      })();
      LC.mallas(casaG, true);
      // de noche: las ventanas con luz y los faroles de la puerta, con un halo dibujado (sin bloom)
      var luzV = new THREE.Group(); luzV.visible = false; esc3.add(luzV);
      var matLuz = guarda(new THREE.MeshBasicMaterial({ color: '#ffc883', toneMapped: false, transparent: true, opacity: 0 }));
      var haloTex = texDe(64, function (g, l) { var r = g.createRadialGradient(l / 2, l / 2, 0, l / 2, l / 2, l / 2); r.addColorStop(0, 'rgba(255,196,120,.85)'); r.addColorStop(0.3, 'rgba(255,190,110,.25)'); r.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = r; g.fillRect(0, 0, l, l); });
      var matHalo = guarda(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, opacity: 0, toneMapped: false, fog: false }));
      function enCara(Bq, cara, a, y, d) { var fuera = cara === 'v+' || cara === 'u+' ? 1 : -1; var p = cara[0] === 'u' ? Bq.a(fuera * (Bq.hx + d), a) : Bq.a(a, fuera * (Bq.hz + d)); return new THREE.Vector3(p[0], Bq.y0 + y, p[1]); }
      ventanasLuz.forEach(function (v) {
        var fuera = v.cara === 'v+' || v.cara === 'u+' ? 1 : -1, pl = new THREE.Mesh(guarda(new THREE.PlaneGeometry(v.w, v.h)), matLuz);
        pl.position.copy(enCara(v.Bq, v.cara, v.a, v.y, 0.085));
        pl.rotation.y = -v.Bq.r.ang + (v.cara[0] === 'u' ? (fuera > 0 ? Math.PI / 2 : -Math.PI / 2) : (fuera > 0 ? 0 : Math.PI));
        luzV.add(pl);
        var hs = new THREE.Sprite(matHalo); hs.scale.set(v.w * 2.6 + 0.6, v.h * 2.6 + 0.6, 1); hs.position.copy(enCara(v.Bq, v.cara, v.a, v.y, 0.4)); luzV.add(hs);
      });
      faroles.forEach(function (f) { var hs = new THREE.Sprite(matHalo); hs.scale.set(1.5, 1.5, 1); hs.position.copy(enCara(f.Bq, f.cara, f.a, f.y, 0.2)); luzV.add(hs); });

      /* --- los vecinos (partes de edificio del Catastro): piedra y tejado de losa con el color de la ortofoto; la iglesia y
             el molino, algo más: la iglesia, más alta; el molino, bajo y de piedra --- */
      var colTmp = new THREE.Color(), nVecinos = 0, pueblo = new THREE.Group(); esc3.add(pueblo);
      (function () {
        var L = new Lote();
        m.edificios.forEach(function (e) {
          var cx = 0, cz = 0; e.anillo.forEach(function (p) { cx += p[0]; cz += p[1]; }); cx /= e.anillo.length; cz /= e.anillo.length;
          if (!hiDef && distCamino(cx, cz) > 260) return;
          var sp = sueloEn(e.anillo), rc = e.rect, igl = e.tipo === 'iglesia', mol = e.tipo === 'molino';
          var alto = igl ? 6.8 : mol ? 2.6 : Math.max(1, e.pisos) * 2.75 + 0.2, techo = sp[1] + alto;
          L.pon(igl ? 'piedraClara' : 'muro', muroGeo(e.anillo, sp[0] - 1.5, techo), 0, 0, 0);
          var c = hexA(e.tejado), lu = (c[0] + c[1] + c[2]) / 3;
          colTmp.set(lu > 170 ? '#7a7c80' : mezcla(e.tejado, '#55585c', 0.3));
          var pend = igl ? 0.55 : 0.5;
          L.pon('tejado', tejadoGeo(rc.lu, rc.lv, pend, 0.5, 0.35), rc.cx, techo, rc.cz, -rc.ang, colTmp.clone());
          [-1, 1].forEach(function (sg) { L.pon(igl ? 'piedraClara' : 'muro', hastialGeo(rc.lv, rc.lv / 2 * pend), rc.cx + Math.cos(rc.ang) * sg * rc.lu / 2, techo, rc.cz + Math.sin(rc.ang) * sg * rc.lu / 2, -rc.ang + (sg > 0 ? 0 : Math.PI)); });
          nVecinos++;
        });
        L.mallas(pueblo, true);
      })();

      /* --- los árboles: copas de la ortofoto (instanciadas), con el color de la época del año. Dos mallas: los cercanos al
             camino, con más caras y tronco; los lejanos (hasta 450 m), más simples y sin tronco (no se ve) --- */
      var AR = m.arboles, NC = AR.campos.length, nTot = AR.n, CERCA_ARB = hiDef ? 150 : 140, nArb = 0, nCerca = 0;
      for (i = 0; i < nTot; i++) { var dd0 = AR.datos[i * NC + 5]; if (hiDef || dd0 < CERCA_ARB) nArb = i + 1; if (dd0 < CERCA_ARB) nCerca = i + 1; }
      var nLejos = nArb - nCerca;
      function copaGeo(detalle) {
        var g = guarda(new THREE.IcosahedronGeometry(1, detalle)), P = g.attributes.position, v = new THREE.Vector3();
        // la copa, un poco irregular (cada vértice movido según su dirección): no parece una bola perfecta
        for (var q4 = 0; q4 < P.count; q4++) { v.fromBufferAttribute(P, q4); var f = 1 + 0.16 * Math.sin(v.x * 5.1 + v.z * 3.7) * Math.cos(v.y * 4.3); v.multiplyScalar(f); P.setXYZ(q4, v.x, v.y * 0.9, v.z); }
        g.computeVertexNormals(); return g;
      }
      var geoTronco = guarda(new THREE.CylinderGeometry(0.12, 0.2, 1, 5, 1)); geoTronco.translate(0, 0.5, 0);
      var matCopa = parchea(guarda(new THREE.MeshLambertMaterial({ color: '#ffffff' })), false), matTronco = parchea(guarda(new THREE.MeshLambertMaterial({ color: '#4a3d33' })), false);
      var copas = new THREE.InstancedMesh(copaGeo(hiDef ? 1 : 0), matCopa, Math.max(1, nCerca)), copasL = new THREE.InstancedMesh(copaGeo(0), matCopa, Math.max(1, nLejos));
      var troncos = new THREE.InstancedMesh(geoTronco, matTronco, Math.max(1, nCerca));
      copas.count = troncos.count = nCerca; copasL.count = nLejos;
      copas.castShadow = troncos.castShadow = copasL.castShadow = hiDef; copas.name = 'copas'; copasL.name = 'copas lejos'; troncos.name = 'troncos';
      var colOrig = new Float32Array(nArb * 3), baseA = new Float32Array(nArb * 6), mA = new THREE.Matrix4(), qA = new THREE.Quaternion(), vA = new THREE.Vector3(), sA = new THREE.Vector3(), eA = new THREE.Euler(), cA = new THREE.Color();
      var rA = azar(99);
      var malla = function (k) { return k < nCerca ? [copas, k] : [copasL, k - nCerca]; };
      function ponCopa(k, esc) {
        var b = baseA.subarray(k * 6, k * 6 + 6), mm = malla(k);
        eA.set(0, b[5], 0); qA.setFromEuler(eA);
        mA.compose(vA.set(b[0], b[1], b[2]), qA, sA.set(b[3] * esc, b[4] * esc, b[3] * esc)); mm[0].setMatrixAt(mm[1], mA);
      }
      for (i = 0; i < nArb; i++) {
        var o = i * NC, x = AR.datos[o], z = AR.datos[o + 1], rr = AR.datos[o + 2], hh = AR.datos[o + 3], col = AR.datos[o + 4], y = alturaMalla(x, z) - 0.25;
        var copaH = Math.min(hh * 0.62, rr * 2.2), fuste = hh - copaH * 0.85, giro = rA() * 6.28;
        cA.setRGB(((col >> 16) & 255) / 255, ((col >> 8) & 255) / 255, (col & 255) / 255, THREE.SRGBColorSpace);
        cA.multiplyScalar(0.92 + rA() * 0.16);
        colOrig[i * 3] = cA.r; colOrig[i * 3 + 1] = cA.g; colOrig[i * 3 + 2] = cA.b;
        baseA.set([x, y + fuste + copaH * 0.42, z, rr, copaH * 0.52, giro], i * 6);
        ponCopa(i, 1);
        var mm0 = malla(i); mm0[0].setColorAt(mm0[1], cA);
        if (i < nCerca) { eA.set(0, giro, 0); qA.setFromEuler(eA); mA.compose(vA.set(x, y, z), qA, sA.set(1 + rr * 0.08, fuste + copaH * 0.3, 1 + rr * 0.08)); troncos.setMatrixAt(i, mA); }
      }
      [copas, copasL, troncos].forEach(function (im) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); });
      esc3.add(copas, copasL, troncos);
      var hojasAnt = '';
      function tiñeArboles(est) {
        var h = est.hojas, clave = h.join(',');
        if (clave === hojasAnt || !nArb) return; hojasAnt = clave;
        var cT = new THREE.Color(h[0]);
        for (var q5 = 0; q5 < nArb; q5++) {
          // las copas muy oscuras (pinos, acebos, encinas: hoja perenne) cambian mucho menos
          var lu = 0.2126 * colOrig[q5 * 3] + 0.7152 * colOrig[q5 * 3 + 1] + 0.0722 * colOrig[q5 * 3 + 2], perenne = lu < 0.022, peso = h[1] * (perenne ? 0.2 : 1);
          cA.setRGB(lerp(colOrig[q5 * 3], cT.r, peso), lerp(colOrig[q5 * 3 + 1], cT.g, peso), lerp(colOrig[q5 * 3 + 2], cT.b, peso));
          var mm = malla(q5); mm[0].setColorAt(mm[1], cA);
          ponCopa(q5, perenne ? 1 : h[2]);
        }
        [copas, copasL].forEach(function (im) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; });
      }

      /* --- el camino: una cinta de 1,8 m sobre la malla; lo andado en el color de la marca y lo que queda en claro --- */
      var nP = cinta.length, ANCHO = 0.9, cPos = new Float32Array(nP * 9), cIdx = [], mCinta = new Float32Array(nP);
      for (i = 0; i < nP; i++) {
        var pa = cinta[Math.max(0, i - 1)], pb = cinta[Math.min(nP - 1, i + 1)], tx = pb[0] - pa[0], tz = pb[1] - pa[1], tl = Math.hypot(tx, tz) || 1;
        var nxr = -tz / tl, nzr = tx / tl;
        for (var e3 = -1; e3 <= 1; e3++) { var px = cinta[i][0] + nxr * ANCHO * e3, pz2 = cinta[i][1] + nzr * ANCHO * e3, o3 = (i * 3 + e3 + 1) * 3; cPos[o3] = px; cPos[o3 + 1] = alturaMalla(px, pz2) + 0.08; cPos[o3 + 2] = pz2; }
        mCinta[i] = cinta[i][2];
        if (i < nP - 1) { var v0 = i * 3; cIdx.push(v0, v0 + 3, v0 + 1, v0 + 1, v0 + 3, v0 + 4, v0 + 1, v0 + 4, v0 + 2, v0 + 2, v0 + 4, v0 + 5); }
      }
      var cAtr = new THREE.BufferAttribute(cPos, 3), cInd = new THREE.Uint16BufferAttribute(cIdx, 1);
      var geoHecho = guarda(new THREE.BufferGeometry()), geoFalta = guarda(new THREE.BufferGeometry());
      [geoHecho, geoFalta].forEach(function (g) { g.setAttribute('position', cAtr); g.setIndex(cInd); g.computeBoundingSphere(); });
      var opCinta = { side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, depthWrite: false };
      var cHecho = new THREE.Mesh(geoHecho, guarda(new THREE.MeshBasicMaterial(Object.assign({ color: COL_TRAZO, transparent: true, opacity: 0.92 }, opCinta))));
      var cFalta = new THREE.Mesh(geoFalta, guarda(new THREE.MeshBasicMaterial(Object.assign({ color: COL_CLARO, transparent: true, opacity: 0.5 }, opCinta))));
      cHecho.name = 'camino andado'; cFalta.name = 'camino por andar'; cHecho.frustumCulled = cFalta.frustumCulled = false; cHecho.renderOrder = 3; cFalta.renderOrder = 2;
      esc3.add(cHecho, cFalta);
      function ponCinta(mm) {
        var a = 0, b = nP - 1;
        while (b - a > 1) { var c = (a + b) >> 1; if (mCinta[c] <= mm) a = c; else b = c; }
        var n = (mm >= mCinta[nP - 1] ? nP - 1 : a) * 12;
        geoHecho.setDrawRange(0, n); geoFalta.setDrawRange(n, cIdx.length - n);
      }
      /* --- el río Naviego y el arroyo (líneas de OSM): cintas de agua sobre la malla, con la luz y la sombra --- */
      function cintaAgua(L, ancho, nombre) {
        var n = L.length, P = new Float32Array(n * 6), N = new Float32Array(n * 6), U = new Float32Array(n * 4), I = [];
        for (var q6 = 0; q6 < n; q6++) {
          var ra = L[Math.max(0, q6 - 1)], rb = L[Math.min(n - 1, q6 + 1)], rtx = rb[0] - ra[0], rtz = rb[1] - ra[1], rtl = Math.hypot(rtx, rtz) || 1;
          for (var e5 = 0; e5 < 2; e5++) {
            var sg = e5 ? 1 : -1, qx = L[q6][0] - rtz / rtl * ancho * sg, qz = L[q6][1] + rtx / rtl * ancho * sg, o5 = (q6 * 2 + e5) * 3;
            P[o5] = qx; P[o5 + 1] = Math.min(alturaMalla(qx, qz), alturaMalla(L[q6][0], L[q6][1])) + 0.35; P[o5 + 2] = qz; N[o5 + 1] = 1;
            U[(q6 * 2 + e5) * 2] = e5; U[(q6 * 2 + e5) * 2 + 1] = q6;
          }
          if (q6 < n - 1) { var w5 = q6 * 2; I.push(w5, w5 + 2, w5 + 1, w5 + 1, w5 + 2, w5 + 3); }
        }
        var g = guarda(new THREE.BufferGeometry());
        g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
        g.setIndex(I); g.computeBoundingSphere();
        var me = new THREE.Mesh(g, matRio); me.name = nombre; me.renderOrder = 1; esc3.add(me);
      }
      var matRio = parchea(guarda(new THREE.MeshLambertMaterial({ color: '#6b8f96', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })), false);
      m.rio.forEach(function (L) { if (L.length > 1) cintaAgua(L, 2.6, 'río Naviego'); });
      (m.arroyos || []).forEach(function (a) { if (a.linea.length > 1) cintaAgua(a.linea, 0.9, a.nombre); });
      // el paso: una laja de luz en el camino, donde va el caminante
      var xDe = lineal(cinta.map(function (p) { return p[2]; }), cinta.map(function (p) { return p[0]; })), zDe = lineal(cinta.map(function (p) { return p[2]; }), cinta.map(function (p) { return p[1]; }));
      var marca = new THREE.Sprite(guarda(new THREE.SpriteMaterial({ map: texDe(96, function (g, l) {
        g.beginPath(); g.arc(l / 2, l / 2, l * 0.42, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.25)'; g.fill();
        g.beginPath(); g.arc(l / 2, l / 2, l * 0.26, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill();
        g.beginPath(); g.arc(l / 2, l / 2, l * 0.17, 0, Math.PI * 2); g.fillStyle = COL_TRAZO; g.fill();
      }), depthTest: false, depthWrite: false, transparent: true, toneMapped: false, fog: false })));
      marca.renderOrder = 20; marca.name = 'el paso'; marca.visible = false; esc3.add(marca);

      /* --- rótulos (HTML encima del lienzo): los hitos según se acercan, los pueblos, el río y las cumbres del IGN --- */
      var rotulos = [];
      function rot(h, tipo, sub, v) {
        var s = document.createElement('span');
        s.className = 'rotulo rotulo--' + tipo;
        s.innerHTML = '<span><b>' + esc(h.nombre) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>';
        capaRot.appendChild(s);
        rotulos.push({ el: s, h: h, tipo: tipo, v: v, visto: false });
      }
      m.hitos.forEach(function (h) {
        if (h.tipo === 'llegada') return;
        var alto = h.tipo === 'iglesia' ? 7.5 : h.tipo === 'casa' ? 9.5 : h.tipo === 'pueblo' ? 8 : h.tipo === 'molino' ? 5 : 3.2;
        rot(h, h.tipo, h.tipo === 'casa' ? 'Palacio de Naviego · ' + miles(h.cota) + ' m' : h.tipo === 'pueblo' ? '' : 'a ' + metros(h.m) + ' de la casa · ' + miles(h.cota) + ' m', new THREE.Vector3(h.x, alturaMalla(h.x, h.z) + alto, h.z));
      });
      (m.pueblos || []).forEach(function (p) { rot(p, 'pueblo', '', new THREE.Vector3(p.x, alturaMalla(p.x, p.z) + 9, p.z)); });
      (m.rioRotulo || []).forEach(function (r) { rot({ nombre: r.nombre, m: r.m }, 'rio', 'Ríu Naviegu', new THREE.Vector3(r.x, alturaMalla(r.x, r.z) + 1.5, r.z)); });
      (m.cumbres || []).forEach(function (c) { rot(c, 'cumbre', miles(c.y) + ' m', new THREE.Vector3(c.x, altura(c.x, c.z) + 25, c.z)); });
      function tapado(a, b) {
        var d = a.distanceTo(b), n = Math.min(40, Math.max(8, Math.round(d / 40)));
        for (var q7 = 1; q7 < n; q7++) {
          var t = q7 / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, y = a.y + (b.y - a.y) * t;
          if ((1 - t) * d < 30) break;          // el terraplén junto al hito (la iglesia en su atrio) no lo tapa
          if (altura(x, z) > y + 1.5) return true;
        }
        return false;
      }
      var v3 = new THREE.Vector3(), vista = { w: 0, h: 0 };
      function colocarRotulos(s) {
        var w = vista.w, h = vista.h, n = 0, nc = 0, MAX = movil ? 3 : 5, MAXC = movil ? 2 : 4;
        rotulos.forEach(function (r) {
          var t = r.tipo, ok;
          if (s < 0.6) ok = false;                                     // mientras se ve la foto, nada encima
          else if (t === 'cumbre') ok = nc < MAXC && s > 7.4;
          else if (t === 'casa') ok = s < 5.4 || s > 7.6;
          else ok = n < MAX && s > 5.4 && (t === 'molino' || t === 'iglesia' || t === 'pueblo' || t === 'rio' || s > 7.6);
          if (ok) {
            v3.copy(r.v).project(cam);
            ok = v3.z < 1 && Math.abs(v3.x) < 0.92 && v3.y > -0.55 && v3.y < 0.9 && r.v.distanceTo(cam.position) < (t === 'cumbre' ? 12000 : 2600);
            if (ok && t !== 'casa') ok = !tapado(cam.position, r.v);
          }
          if (ok) { if (t === 'cumbre') nc++; else n++; r.el.style.transform = 'translate3d(' + ((v3.x + 1) / 2 * w).toFixed(1) + 'px,' + ((1 - v3.y) / 2 * h).toFixed(1) + 'px,0)'; }
          if (ok !== r.visto) { r.visto = ok; r.el.classList.toggle('es-visible', ok); }
        });
      }

      /* --- la luz de un instante: sol, luna, cielo, sombra del relieve y la estación --- */
      var dirSol = new THREE.Vector3(0, 1, 0), dirLuna = new THREE.Vector3(0, 1, 0), dirPase = new THREE.Vector3(), ultPase = new THREE.Vector3(9, 9, 9);
      var dirDe = function (az, alt, v) { return v.set(Math.sin(az * RAD) * Math.cos(alt * RAD), Math.sin(alt * RAD), -Math.cos(az * RAD) * Math.cos(alt * RAD)); };
      var noche = 0, solAhora = { azimut: 180, altura: 30 }, estAhora = null;
      function colocaLuces() {
        luzSol.target.position.copy(centroSombra); luzLuna.target.position.copy(centroSombra);
        luzSol.position.copy(centroSombra).addScaledVector(dirSol, 500); luzLuna.position.copy(centroSombra).addScaledVector(dirLuna, 500);
        luzSol.target.updateMatrixWorld(); luzLuna.target.updateMatrixWorld();
      }
      function luces(f) {
        f = f || ahora();
        var s = sol(f, m.lat, m.lon), l = luna(f, m.lat, m.lon), c = cieloPara(s.altura), est = estacionDe(f);
        solAhora = s; estAhora = est;
        uEst.estTinte.value.set(est.tinte[0], est.tinte[1], est.tinte[2]); uEst.estGris.value = est.gris; uEst.estNieve.value = est.nieve;
        tiñeArboles(est);
        noche = lim((-s.altura - 2) / 10, 0, 1);
        var diaL = lim((s.altura + 4) / 14, 0, 1);
        dirDe(s.azimut, s.altura, dirSol); dirDe(l.az, l.alt, dirLuna);
        pintarCielo(c, dirSol, lim(1 - Math.abs(s.altura - 2) / 16, 0, 1));
        esc3.fog.color.set(mezcla(c.ch, c.cz, 0.15));
        colocaLuces();
        luzSol.intensity = 2.6 * suave(-1, 8, s.altura);
        luzSol.color.set(mezcla('#fff4e6', '#ff9a5a', lim(1 - s.altura / 20, 0, 1)));
        solS.visible = s.altura > -3; solS.material.opacity = lim((s.altura + 3) / 4, 0, 1);
        luzLuna.intensity = l.alt > 0 ? (0.2 + 0.8 * l.luz) * noche : 0;
        lunaS.visible = l.alt > -1.5 && l.luz > 0.03;
        if (lunaS.visible) { var fk = Math.round(l.fase * 100); if (fk !== faseLuna) { faseLuna = fk; pintarLuna(l.fase); } lunaS.material.opacity = lim((l.alt + 1.5) / 3, 0, 1); }
        // r160 divide la luz de cielo entre π: de noche, ×2,6 o la maqueta sale invisible (lo que pasó en Apartantiguo)
        hemi.intensity = lerp(1.3, 1.6, diaL);
        hemi.color.set(mezcla('#4c5f96', '#d8e4f0', diaL)); hemi.groundColor.set(mezcla('#15131c', '#5a5040', diaL));
        estrellas.visible = noche > 0.02; estrellas.material.opacity = noche * noche;
        var deSol = s.altura > -4;
        dirPase.copy(deSol ? dirSol : dirLuna);
        if (dirPase.distanceToSquared(ultPase) > 2e-6) { ultPase.copy(dirPase); pideSombra(deSol ? s.azimut : l.az, deSol ? s.altura : l.alt); }
        cFalta.material.color.set(mezcla(COL_CLARO, '#5e6478', noche)); cFalta.material.opacity = 0.5 - 0.15 * noche;
        matRio.color.set(mezcla('#6b8f96', '#2c3a44', noche));
        luzV.visible = noche > 0.05; matLuz.opacity = lim(noche * 1.4, 0, 1); matHalo.opacity = noche * 0.9;
        ren.shadowMap.needsUpdate = true;
        pedir(true);
      }

      /* --- cámara: sobre el raíl. El punto mirado cae donde dice el encuadre (en la foto, el centro de la foto; en las
             fichas, el lado libre): setViewOffset con el centro óptico desplazado; fovV es el campo vertical de la pantalla --- */
      var hCam = 0, vista = vistaRef;
      function ajustar() {
        var w = escenario.clientWidth, h = escenario.clientHeight;
        if (!w || !h) return;
        // la barra del navegador del móvil cambia solo el alto: no se rehace nada (si no, salta)
        if (vista.cw === w && Math.abs(vista.ch - h) < 160 && vista.ch) { if (vista.ch !== h) { vista.ch = h; vista.h = h; ren.setSize(w, h, false); pedir(true); } return; }
        vista.cw = w; vista.ch = h; vista.w = w; vista.h = h;
        ren.setPixelRatio(Math.min(devicePixelRatio || 1, estado.calidad >= 2 ? 0.8 : topeDPR()));
        ren.setSize(w, h, false);
        pedir(true);
      }
      var mAnt = -1, sombraEn = new THREE.Vector3(1e9, 0, 0);
      function situar(s) {
        var W = vista.w, H = vista.h, r = rail(s, W, H);
        var suelo = altura(r.pos[0], r.pos[2]);
        if (r.pos[1] < suelo + 1.2) r.pos[1] = suelo + 1.2;            // nunca bajo el suelo en los viajes
        cam.position.set(r.pos[0], r.pos[1], r.pos[2]);
        cam.lookAt(r.mira[0], r.mira[1], r.mira[2]);
        var fw = 2 * Math.max(r.px, W - r.px), fh = 2 * Math.max(r.py, H - r.py);
        cam.fov = 2 * Math.atan(Math.tan(r.fovV * RAD / 2) * fh / H) / RAD;
        cam.aspect = fw / fh;
        cam.setViewOffset(fw, fh, fw / 2 - r.px, fh / 2 - r.py, W, H);
        cam.updateMatrixWorld();
        hCam = r.pos[1] - suelo;
        var cerca2 = lim(hCam * 0.12, 0.25, 4);
        if (Math.abs(cerca2 - cam.near) / cam.near > 0.15) { cam.near = cerca2; cam.updateProjectionMatrix(); }
        if (Math.abs(r.andado - mAnt) > 0.05) { mAnt = r.andado; ponCinta(r.andado); }
        // las sombras de las casas y los árboles: alrededor de lo que se mira; se rehacen al moverse 12 m
        var gx = r.pos[0] * 0.35 + r.mira[0] * 0.65, gz = r.pos[2] * 0.35 + r.mira[2] * 0.65;
        if (Math.hypot(gx - sombraEn.x, gz - sombraEn.z) > 12) { sombraEn.set(gx, 0, gz); centroSombra.set(gx, altura(gx, gz), gz); colocaLuces(); ren.shadowMap.needsUpdate = true; }
        pideBloques(r.pos[0] * 0.4 + r.mira[0] * 0.6, r.pos[2] * 0.4 + r.mira[2] * 0.6);
        return r;
      }

      /* --- bucle: pinta solo si algo cambia; se para fuera de pantalla --- */
      var raf = 0, tPrev = 0, activo = false, visible = true, sucio = true, primero = true, pAnt = -1;
      var fpsEl = null, fN = 0, fT0 = 0, tAc = 0, nAc = 0;
      if (q.has('fps')) { fpsEl = document.createElement('p'); fpsEl.className = 'mundo__fps'; escenario.appendChild(fpsEl); }
      function leerScroll() { estado.p = objetivo(); }
      function paso(t) {
        raf = 0;
        if (estado.destruido || !activo || !visible) return;
        var dt = tPrev ? Math.min(0.1, (t - tPrev) / 1000) : 0.016; tPrev = t;
        leerScroll();
        var kk = reduce ? 1 : 1 - Math.exp(-dt * 6);
        var pV = estado.pVis + (estado.p - estado.pVis) * kk;
        if (Math.abs(estado.p - pV) < 0.0002) pV = estado.p;
        var mueve = Math.abs(pV - pAnt) > 0.00004;
        estado.pVis = pV;
        if (mueve || sucio || primero) {
          var r = situar(pV);
          cielo.position.copy(cam.position); estrellas.position.copy(cam.position);
          solS.position.copy(cam.position).addScaledVector(dirSol, 37000);
          lunaS.position.copy(cam.position).addScaledVector(dirLuna, 37000);
          ren.render(esc3, cam);
          colocarRotulos(pV);
          pAnt = pV; sucio = false;
          if (primero && ((sombra.lista && texCerca && pendientes <= 0) || t > tListo)) { primero = false; estado.cargado = true; escenario.classList.add('mundo--3d-listo'); avisar(''); ponModo(estado.modo); }
          if (fpsEl) { fN++; if (!fT0) fT0 = t; if (t - fT0 > 500) { fpsEl.textContent = (fN * 1000 / (t - fT0)).toFixed(0) + ' fps · calidad ' + estado.calidad + ' · DPR ' + ren.getPixelRatio().toFixed(2) + ' · cámara a ' + hCam.toFixed(1) + ' m del suelo · ' + Math.round(ren.info.render.triangles / 1000) + ' k triángulos · ' + ren.info.render.calls + ' llamadas · árboles ' + nArb + ' · bloques ' + nBloques + ' · sol ' + solAhora.altura.toFixed(1) + '° al ' + Math.round(solAhora.azimut) + '° · sombras ' + sombra.veces; fN = 0; fT0 = t; } }
          if (mueve) { tAc += dt; nAc++; }
          if (nAc >= 45) { var media = tAc / nAc; tAc = 0; nAc = 0; if (media > 0.03 && estado.calidad < 3 && !document.hidden) bajarCalidad(); }
          raf = requestAnimationFrame(paso);
        }
      }
      function pedir(ensuciar) { if (ensuciar) sucio = true; if (!raf && activo && visible && !estado.destruido) { tPrev = 0; raf = requestAnimationFrame(paso); } }
      // calidad automática: DPR 1 → sin sombras de casas y árboles y DPR 0,8 → la mitad de los árboles
      function bajarCalidad() {
        estado.calidad++;
        if (estado.calidad === 1) { ren.setPixelRatio(1); ren.setSize(vista.w, vista.h, false); }
        if (estado.calidad === 2) { ren.shadowMap.enabled = false; luzSol.castShadow = false; ren.setPixelRatio(0.8); ren.setSize(vista.w, vista.h, false); esc3.traverse(function (o) { if (o.material) o.material.needsUpdate = true; }); }
        if (estado.calidad === 3) { copasL.count = Math.round(nLejos * 0.4); }
        pedir(true);
      }
      var alRedim = new ResizeObserver(function () { ajustar(); });
      alRedim.observe(escenario);
      var io = new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible) pedir(true); else { cancelAnimationFrame(raf); raf = 0; }
      }, { rootMargin: '160px' });
      io.observe(recorrido);
      escucha(window, 'scroll', function () { pedir(false); }, { passive: true });
      escucha(document, 'visibilitychange', function () { if (!document.hidden) pedir(true); });
      cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); estado.error3d = 'contexto perdido'; ponModo('plano'); });

      ajustar();
      try { ren.compile(esc3, cam); } catch (e) { /* sin compilación previa */ }

      t3 = {
        luces: luces, ajustar: function () { vista.cw = 0; ajustar(); pedir(true); },
        activo: function (si) { activo = si; cv.hidden = !si; if (si) { vista.cw = 0; ajustar(); pedir(true); } else { cancelAnimationFrame(raf); raf = 0; } },
        estado: function () {
          return { s: estado.p, sVis: estado.pVis, andado: mAnt, calidad: estado.calidad, near: cam.near, fov: cam.fov, hCam: hCam, triangulos: ren.info.render.triangles, llamadas: ren.info.render.calls,
            piezasCasa: LC.n, vecinos: nVecinos, arboles: nArb, ventanasConLuz: ventanasLuz.length, faroles: faroles.length, bloques: nBloques, sombras: sombra.veces,
            sol: solAhora, noche: noche, estacion: estAhora, cam: [cam.position.x, cam.position.y, cam.position.z], centro: [cam.view ? cam.view.fullWidth / 2 - cam.view.offsetX : 0, cam.view ? cam.view.fullHeight / 2 - cam.view.offsetY : 0], indicesCinta: geoHecho.drawRange.count, hemi: hemi.intensity };
        },
        // para las pruebas (no pinta): los shaders de Lambert ya parcheados, con los #include resueltos
        shaders: function () {
          var res = function (s) { for (var n = 0; n < 6 && /#include <\w+>/.test(s); n++) s = s.replace(/^[ \t]*#include <(\w+)>/gm, function (_, c) { return THREE.ShaderChunk[c] || ''; }); return s; };
          return [bloques[0].mat, matCopa, MAT.piedra].map(function (mt) {
            var sh = { uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader };
            mt.onBeforeCompile(sh);
            return { clave: mt.customProgramCacheKey(), uniformes: Object.keys(sh.uniforms), v: res(sh.vertexShader), f: res(sh.fragmentShader) };
          });
        },
        alturaMalla: alturaMalla, altura: altura,
        destruir: function () {
          cancelAnimationFrame(raf); raf = 0; clearTimeout(sombra.tarea); alRedim.disconnect(); io.disconnect();
          disponer.forEach(function (o) { try { o.dispose(); } catch (e) { /* ya */ } });
          esc3.traverse(function (o) { if (o.geometry && o.geometry.dispose) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); });
          try { ren.dispose(); ren.forceContextLoss(); } catch (e) { /* ya */ }
          cv.remove(); capaRot.innerHTML = '';
        },
      };
      luces(ahora());
      return t3;
    }

    /* ---------- cargar el 3D (después de la foto: Three.js y el relieve no se piden hasta que hacen falta) ---------- */
    function cargar3d() {
      if (t3) return Promise.resolve(t3);
      if (cargando) return cargando;
      avisar('Cargando la maqueta del valle del Naviego…');
      var hiDef = !movil && !ahorro && !ligera;
      cargando = pDatos.then(function () {
        return fetch(ESCENA).then(function (r) { if (!r.ok) throw new Error('lugar-escena.json ' + r.status); return r.json(); });
      }).then(function (m) {
        var R = m.rasters;
        return Promise.all([
          import(THREE_URL),
          cargarAlturas(BASE + (hiDef ? R.cerca : R.cerca4).archivo), cargarAlturas(BASE + (hiDef ? R.valle : R.valle40).archivo), cargarAlturas(BASE + R.lejos.archivo),
        ]).then(function (r) {
          if (estado.destruido) return null;
          var RR = {};
          [['cerca', hiDef ? R.cerca : R.cerca4], ['valle', hiDef ? R.valle : R.valle40], ['lejos', R.lejos]].forEach(function (x, i) { var b = r[i + 1]; RR[x[0]] = Object.assign({}, x[1], { w: b.w, h: b.h, data: b.data }); });
          return crear3d(r[0], m, RR, hiDef);
        });
      }).then(function (t) { return t; }, function (e) {
        estado.error3d = String((e && e.message) || e);
        console.warn('Mundo: el 3D no está disponible:', e);
        avisar(''); cargando = null; ponModo('plano');
        return null;
      });
      return cargando;
    }
    function activar3d() {
      ponModo('3d');
      cargar3d().then(function (t) { if (t && !estado.destruido && estado.modo === '3d') { t.activo(true); ponModo('3d'); } });
    }

    /* ---------- datos (pequeños: el raíl y el plano) ---------- */
    var pDatos = fetch(PARADAS).then(function (r) { if (!r.ok) throw new Error('mundo-paradas.json ' + r.status); return r.json(); }).then(function (d) {
      PD = d;
      if (estado.destruido) return d;
      var f = PD.fotos[nombreFoto()] || PD.fotos['casa-dia'];
      lista = [{ id: 'foto', pos: f.pos, mira: f.mira, fov: f.fov, lado: 'der', andado: 0, arco: 0 }].concat(PD.paradas);
      var ids = lista.map(function (p) { return p.id; });
      tramos = ids.map(function (id) { return recorrido.querySelector('[data-parada="' + id + '"]'); });
      if (tramos.some(function (t) { return !t; })) throw new Error('faltan tramos del recorrido');
      if (!sobria) montarPlanoB();          // en «Sobria» la portada es una pantalla: la foto y el cielo, sin plano ni 3D
      ponCielo(); medir();
      return d;
    });

    /* ---------- mandos, scroll, tamaño ---------- */
    if (bA3d) escucha(bA3d, 'click', function () { activar3d(); });
    if (bPlano) escucha(bPlano, 'click', function () { ponModo('plano'); });
    escucha(window, 'scroll', pintar, { passive: true });
    escucha(window, 'load', medir);
    escucha(document, 'sierra:resize', medir);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!estado.destruido) medir(); });
    var roRec = new ResizeObserver(function () { medir(); });
    pDatos.then(function () { if (!estado.destruido) roRec.observe(recorrido); });
    function alDensidad(e) {
      var dd = e && e.detail; dd = dd && typeof dd === 'object' ? dd.densidad : dd;
      if (!dd) return;
      sobria = dd === 'sobria'; puede3d = !sinWebgl && !sobria && !reduce;
      if (sobria) ponModo('plano');
    }
    escucha(document, 'sierra:densidad', alDensidad);
    intervalo = setInterval(function () { if (!document.hidden) ponCielo(); }, 60000);

    ponModo('plano');
    var listo = pDatos.then(function () {
      if (auto3d) {
        // el 3D, después de la carga y en un rato libre: nunca compite con la foto de portada
        var ir = function () { if (!estado.destruido && estado.modo !== '3d') activar3d(); };
        var tras = function () { if (window.requestIdleCallback) requestIdleCallback(ir, { timeout: 1500 }); else setTimeout(ir, 300); };
        if (document.readyState === 'complete') tras(); else escucha(window, 'load', tras);
      }
    });
    el.dataset.montado = '1';

    return {
      listo: listo,
      destruir: function () {
        estado.destruido = true;
        clearInterval(intervalo); cancelAnimationFrame(pintando); roRec.disconnect();
        escuchas.forEach(function (f) { f(); });
        if (t3) t3.destruir();
        t3 = null;
        creados.forEach(function (n) { n.remove(); });
        ['--cz', '--ch', '--foto-op', '--velo', '--nota-op'].forEach(function (v) { escenario.style.removeProperty(v); });
        escenario.classList.remove('mundo--planb', 'mundo--3d-listo', 'mundo--sin-foto');
        nota.textContent = ''; vistaEl.textContent = ''; vistaEl.classList.remove('es-visible');
        if (mandos) mandos.hidden = true;
        delete el.dataset.montado; delete el.dataset.modo;
      },
      estado: function () { return { modo: estado.modo, puede3d: puede3d, auto3d: auto3d, error3d: estado.error3d, cargado: estado.cargado, s: estado.s, parada: estado.parada, anclas: anclas.length, foto: nombreFoto(), planoListo: planoListo, detalle: detallePedido, lamina: vistaPB, t3: t3 ? t3.estado() : null }; },
      ver3d: function () { activar3d(); },
      verPlano: function () { ponModo('plano'); },
      s: function () { return estado.s; },
      rail: function (s) { return lista ? rail(s, vistaRef.w, vistaRef.h) : null; },
      _t3: function () { return t3; },
    };
  }

  A.mundo = { montar: montar, pie: pie, camaraEn: camaraEn, sDe: sDe, sol: sol, luna: luna, cieloPara: cieloPara, fraseCielo: fraseCielo, estacionDe: estacionDe, svgPlano: svgPlano };
})();
