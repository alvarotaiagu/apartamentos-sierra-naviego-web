/* Apartamentos Sierra · versión B · el sol y la luna de Naviego (sin dependencias; vale en el navegador y en Node).
   - sol(fecha, lat, lon): fórmulas de la NOAA / Meeus, LA MISMA receta que js/lugar.js de la raíz (validada contra JPL
     Horizons en Valles del Narcea). Devuelve { azimut, altura (aparente, con refracción), alturaGeometrica }.
   - luna(fecha, lat, lon): fórmulas de SunCalc (V. Agafonkin), como js/lugar.js: { alt, az, luz (0-1), fase }.
   - dia(anio, mes, dia, casa): el día en Naviego, minuto a minuto (hora de Madrid): cuándo sale y se pone el sol
     (astronómico: centro a −0,833° geométricos), el crepúsculo civil (−6°) y, con casa.horizonte (el perfil del monte
     visto desde la casa, data/lugar-casa.json: 360 valores, MDT05/MDT25 del IGN, sin árboles ni casas), los TRAMOS en
     que el sol asoma por encima del monte para la casa. Minutos desde las 0:00 de Madrid.
   Sierra.sol = { sol, luna, dia, desdeMadrid, madrid, hm }. */
(function (raiz) {
  'use strict';
  var RAD = Math.PI / 180;
  var lim = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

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

  /* hora de Madrid (receta de js/ahora.js) */
  var fmt = null;
  function partes(t) {
    var p = {};
    try {
      fmt = fmt || new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
      fmt.formatToParts(new Date(t)).forEach(function (x) { p[x.type] = +x.value; });
    } catch (er) {
      var u = new Date(t + 3600000);
      p = { year: u.getUTCFullYear(), month: u.getUTCMonth() + 1, day: u.getUTCDate(), hour: u.getUTCHours(), minute: u.getUTCMinutes() };
    }
    return p;
  }
  function desdeMadrid(a, m, d, hh, mi) {
    var base = Date.UTC(a, m - 1, d, hh || 0, mi || 0), x = base - 3600000;
    for (var k = 0; k < 3; k++) { var v = partes(x), vista = Date.UTC(v.year, v.month - 1, v.day, v.hour, v.minute); if (vista === base) break; x += base - vista; }
    return x;
  }
  function madrid(f) { var v = partes(f.valueOf()); return { anio: v.year, mes: v.month, dia: v.day, hora: v.hour, minuto: v.minute, min: v.hour * 60 + v.minute }; }
  var hm = function (m) { m = Math.round(m); m = ((m % 1440) + 1440) % 1440; return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };

  var cache = {};
  function dia(a, m, d, casa) {
    var k = a + '-' + m + '-' + d + '@' + casa.lat;
    if (cache[k]) return cache[k];
    var t0 = desdeMadrid(a, m, d, 0, 0), H = casa.horizonte;
    var r = { sale: null, pone: null, albaCivil: null, nocheCivil: null, tramos: [], mediodia: null, alturaMax: -90, muestras: [] };
    var antes = null, visto = false;
    for (var i = 0; i <= 1440; i += 2) {
      var s = sol(new Date(t0 + i * 60000), casa.lat, casa.lon), g = s.alturaGeometrica;
      var hz = H ? H[Math.round(s.azimut) % 360] : 0, v = s.altura > hz;
      if (i % 10 === 0) r.muestras.push([i, Math.round(s.altura * 10) / 10]);
      if (antes) {
        if (antes.g < -0.833 && g >= -0.833) r.sale = i;
        if (antes.g >= -0.833 && g < -0.833) r.pone = i;
        if (antes.g < -6 && g >= -6) r.albaCivil = i;
        if (antes.g >= -6 && g < -6) r.nocheCivil = i;
        if (v && !visto) r.tramos.push([i, null]);
        if (!v && visto) r.tramos[r.tramos.length - 1][1] = i;
      } else if (v) r.tramos.push([0, null]);
      if (s.altura > r.alturaMax) { r.alturaMax = s.altura; r.mediodia = i; }
      antes = { g: g }; visto = v;
    }
    r.tramos.forEach(function (t) { if (t[1] === null) t[1] = 1440; });
    // el sol rozando el borde del monte da cortes de 2 a 4 minutos: tramos separados por 6 minutos o menos, uno solo
    r.tramos = r.tramos.reduce(function (acc, t) { var u = acc[acc.length - 1]; if (u && t[0] - u[1] <= 6) u[1] = t[1]; else acc.push(t); return acc; }, []);
    r.alturaMax = Math.round(r.alturaMax * 10) / 10;
    cache[k] = r;
    return r;
  }
  var S = (raiz.Sierra = raiz.Sierra || {});
  S.sol = { sol: sol, luna: luna, dia: dia, desdeMadrid: desdeMadrid, madrid: madrid, hm: hm };
})(typeof window !== 'undefined' ? window : globalThis);
