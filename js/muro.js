/* Apartamentos Sierra · «Laja a laja»: la portada. SIERRA hecho de lajas de pizarra, con física de verdad.
   Contrato: Sierra.muro.montar(el, { movimiento, densidad, webgl }) → { destruir(), estado(), empujar(), recolocar(),
   golpe(x, y) }. Lo que ya tiene el (la imagen del muro asentado, el h1 y el LCP; el texto) es el RESPALDO: con
   movimiento reducido no se monta nada y se queda la imagen, quieta.
   - Las lajas: data/lajas.json (scripts/lajas.py), en <script id="datos-muro">. El material de pizarra se pinta AQUÍ,
     laja a laja, a la resolución de la pantalla (tope de DPR 2), con la MISMA receta que scripts/comun_lajas.py
     (azar(), ruido2(), pizarra()): nítido a cualquier tamaño y sin bajar imágenes.
   - Entrada: el muro se levanta hilada a hilada de abajo arriba, como un cantero; cada laja cae y se asienta con su
     rebote. Menos de 2,2 s.
   - Gesto (ratón, dedo y teclado): el puntero empuja; un toque golpea; «Empujar el muro» y «Recolocar». La física es
     Matter.js 0.20.0 (vendor/, MIT), que se carga al primer gesto. Las lajas están quietas (como en un muro a hueso)
     hasta que algo las toca; si se deja de tocar 3 s, cada una vuelve a su sitio con un muelle, de abajo arriba.
   - Al bajar (con movimiento y en «Cantería»): la portada se ancla y las lajas se desmoronan hasta el suelo, donde
     forman un enlosado; por el hueco de las letras se ve la casa, que acaba enmarcada. El montón se calcula UNA vez
     por tamaño de pantalla (una caída simulada sobre una línea de alturas: cada laja cae, se apoya en lo que ya hay y
     resbala hacia lo más bajo) y el scroll interpola entre «muro» y «montón» con retraso, arco y giro por laja: es
     determinista y reversible. La física en vivo, solo con el scroll arriba.
   - Rendimiento: solo pinta cuando algo cambia; pausa fuera de pantalla y con la pestaña oculta; si los fotogramas
     van lentos, baja la densidad de píxeles y quita las sombras. */
(function (w, d) {
  'use strict';
  var S = (w.Sierra = w.Sierra || {});

  /* ================= 1. el azar y la pizarra (MISMA receta que scripts/comun_lajas.py) ================= */
  function azar(a) {
    a = a >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash2(ix, iy, s) {
    var h = Math.imul(ix | 0, 0x27D4EB2D) ^ Math.imul(iy | 0, 0x165667B1) ^ Math.imul(s | 0, 0x9E3779B1);
    h = Math.imul(h ^ (h >>> 15), 0x2C1B3C6D);
    h = Math.imul(h ^ (h >>> 12), 0x297A2D39);
    h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  }
  function ruido2(x, y, s) {
    var x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    var sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    var a = hash2(x0, y0, s), b = hash2(x0 + 1, y0, s), c = hash2(x0, y0 + 1, s), e = hash2(x0 + 1, y0 + 1, s);
    var ab = a + (b - a) * sx, ce = c + (e - c) * sx;
    return ab + (ce - ab) * sy;
  }
  function suave(a, b, x) { var t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  var PIZARRA = [0x6D / 255, 0x6A / 255, 0x65 / 255], AZULADA = [0x5B / 255, 0x64 / 255, 0x6A / 255], CALIDA = [0x78 / 255, 0x6E / 255, 0x63 / 255], OXIDO = [0x7E / 255, 0x62 / 255, 0x42 / 255];
  var LUZ = [-0.36, -0.93];
  function parametros(semilla, h) {
    var r = azar(semilla), p = {};
    p.lum = 0.84 + 0.30 * r();
    p.tinte = r() * 2 - 1;
    p.pendiente = (r() - 0.5) * 0.08;
    var nb = 3 + Math.floor(r() * 4), cortes = [], k;
    for (k = 0; k < nb; k++) cortes.push(0.12 + 0.76 * r());
    cortes.sort(function (x, y) { return x - y; });
    p.bandas = cortes.map(function (c) {
      var delta = (r() - 0.5) * 0.2;
      var hay = r() < 0.55;
      var grieta = hay ? 0.10 + 0.22 * r() : 0;
      var ancho = (0.022 + 0.03 * r()) * h;
      return [c * h, delta, grieta, ancho];
    });
    p.base = (r() - 0.5) * 0.12;
    var ox = r() < 0.42;
    p.oxido = ox ? 0.35 + 0.45 * r() : 0;
    p.ox = [r() * 97, r() * 89];
    p.n = Math.floor(r() * 100000);
    return p;
  }
  /* pinta una laja (polígono convexo relativo a su centro, en unidades del rótulo) a `escala` píxeles por unidad.
     Devuelve { c: lienzo, ox, oy }: el centro de la laja cae en (ox, oy) del lienzo. */
  function pintarLaja(poli, h, semilla, escala) {
    var n = poli.length / 2, i, j, minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9, cx = 0, cy = 0;
    for (i = 0; i < n; i++) { var X = poli[2 * i], Y = poli[2 * i + 1]; cx += X; cy += Y; if (X < minx) minx = X; if (X > maxx) maxx = X; if (Y < miny) miny = Y; if (Y > maxy) maxy = Y; }
    cx /= n; cy /= n;
    var pad = 2, W = Math.max(2, Math.ceil((maxx - minx) * escala) + 2 * pad), H = Math.max(2, Math.ceil((maxy - miny) * escala) + 2 * pad);
    // lados: punto, normal hacia fuera
    var ax = [], ay = [], nx = [], ny = [];
    for (i = 0; i < n; i++) {
      var x1 = poli[2 * i], y1 = poli[2 * i + 1], x2 = poli[2 * ((i + 1) % n)], y2 = poli[2 * ((i + 1) % n) + 1];
      var ex = x2 - x1, ey = y2 - y1, L = Math.hypot(ex, ey) || 1e-9, onx = ey / L, ony = -ex / L;
      if (((x1 + x2) / 2 - cx) * onx + ((y1 + y2) / 2 - cy) * ony < 0) { onx = -onx; ony = -ony; }
      ax.push(x1); ay.push(y1); nx.push(onx); ny.push(ony);
    }
    var p = parametros(semilla, h), t = p.tinte, otro = t < 0 ? AZULADA : CALIDA, f = Math.abs(t) * 0.75;
    var base = [PIZARRA[0] + (otro[0] - PIZARRA[0]) * f, PIZARRA[1] + (otro[1] - PIZARRA[1]) * f, PIZARRA[2] + (otro[2] - PIZARRA[2]) * f];
    var c = d.createElement('canvas'); c.width = W; c.height = H;
    var g = c.getContext('2d'), img = g.createImageData(W, H), px = img.data;
    var nm = p.n % 1000, bandas = p.bandas, nb = bandas.length, rim = 0.10 * h;
    for (j = 0; j < H; j++) {
      var py = miny + (j + 0.5 - pad) / escala;
      for (i = 0; i < W; i++) {
        var pxx = minx + (i + 0.5 - pad) / escala;
        var dmin = 1e9, bnx = 0, bny = 0;
        for (var e = 0; e < n; e++) {
          var dd = -((pxx - ax[e]) * nx[e] + (py - ay[e]) * ny[e]);
          if (dd < dmin) { dmin = dd; bnx = nx[e]; bny = ny[e]; }
        }
        var al = dmin * escala + 0.5;
        if (al <= 0) continue;
        if (al > 1) al = 1;
        var u = pxx - minx, v = py - miny;
        var vv = v + p.pendiente * u + 0.035 * h * (ruido2(u / (1.7 * h) + nm, 0.5, p.n) - 0.5);
        var lam = p.base, osc = 1;
        for (var b = 0; b < nb; b++) {
          var B = bandas[b];
          lam += B[1] * suave(B[0] - 0.012 * h, B[0] + 0.012 * h, vv) - B[1] * 0.5;
          if (B[2]) { var q = (vv - B[0]) / B[3]; osc *= 1 - B[2] * Math.exp(-q * q); }
        }
        var grano = (ruido2(u / (0.8 * h), vv / (0.11 * h), p.n + 1) - 0.5) * 0.11 + (ruido2(u / (0.23 * h), vv / (0.05 * h), p.n + 2) - 0.5) * 0.06;
        var k = (1 + lam + grano) * osc * p.lum * (1 + 0.06 * (0.5 - v / h));
        var r0 = base[0] * k, g0 = base[1] * k, b0 = base[2] * k;
        if (p.oxido) {
          var m = suave(0.5, 0.8, ruido2(u / (1.3 * h) + p.ox[0], v / (0.7 * h) + p.ox[1], p.n + 3)) * p.oxido, og = 0.92 + grano;
          r0 += (OXIDO[0] * og - r0) * m; g0 += (OXIDO[1] * og - g0) * m; b0 += (OXIDO[2] * og - b0) * m;
        }
        var borde = 1 - dmin / rim; if (borde < 0) borde = 0;
        var cara = bnx * LUZ[0] + bny * LUZ[1];
        var k2 = 1 + 0.26 * borde * (cara > 0 ? cara : 0) - 0.34 * borde * (cara < 0 ? -cara : 0);
        var o = (j * W + i) * 4;
        px[o] = Math.min(255, r0 * k2 * 255 + 0.5); px[o + 1] = Math.min(255, g0 * k2 * 255 + 0.5); px[o + 2] = Math.min(255, b0 * k2 * 255 + 0.5); px[o + 3] = al * 255 + 0.5;
      }
    }
    g.putImageData(img, 0, 0);
    return { c: c, ox: (cx - minx) * escala + pad, oy: (cy - miny) * escala + pad };
  }
  S.pizarra = { pintarLaja: pintarLaja, azar: azar };

  /* ================= 2. utilidades ================= */
  var cl = function (x, a, b) { return x < a ? a : x > b ? b : x; };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };
  var easeInOut = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var ahora = function () { return w.performance.now(); };
  var anguloCorto = function (a) { a = a % (2 * Math.PI); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; return a; };
  function centroArea(pts) {
    var A = 0, X = 0, Y = 0, n = pts.length;
    for (var i = 0; i < n; i++) { var a = pts[i], b = pts[(i + 1) % n], cr = a.x * b.y - b.x * a.y; A += cr; X += (a.x + b.x) * cr; Y += (a.y + b.y) * cr; }
    A /= 2; return Math.abs(A) < 1e-9 ? { x: 0, y: 0 } : { x: X / (6 * A), y: Y / (6 * A) };
  }
  var cargaMatter = null;
  function cargarMatter(src) {
    if (w.Matter) return Promise.resolve(w.Matter);
    if (cargaMatter) return cargaMatter;
    cargaMatter = new Promise(function (ok, mal) {
      var s = d.createElement('script'); s.src = src; s.async = true;
      s.onload = function () { w.Matter ? ok(w.Matter) : mal(new Error('Matter no está')); };
      s.onerror = function () { cargaMatter = null; mal(new Error('no se pudo cargar ' + src)); };
      d.head.appendChild(s);
    });
    return cargaMatter;
  }

  /* ================= 3. montar ================= */
  function montar(el, op) {
    op = op || {};
    var raiz = d.documentElement;
    if (!op.movimiento) return { destruir: function () {}, estado: function () { return { quieto: true }; } };
    var nodo = d.getElementById('datos-muro');
    if (!nodo) throw new Error('sin datos del muro');
    var DATOS = JSON.parse(nodo.textContent);
    var img = el.querySelector('.muro__img'), suelo = el.querySelector('.portada__suelo'), portada = el.closest('.portada') || el;
    var textos = [].slice.call(el.querySelectorAll('.portada__sobre, .portada__pie, .portada__suelo, .portada__mandos'));
    var pieCasa = el.querySelector('.portada__casa');
    var mandos = el.querySelector('.portada__mandos');
    if (!img) throw new Error('sin la imagen del muro');
    var lienzo = d.createElement('canvas');
    lienzo.className = 'muro-lienzo';
    lienzo.setAttribute('aria-hidden', 'true');
    var ctx = lienzo.getContext('2d');
    if (!ctx) throw new Error('sin lienzo 2D');
    el.insertBefore(lienzo, el.firstChild);
    var derrumbe = function () { return raiz.classList.contains('con-derrumbe') && op.densidad !== 'sobria'; };

    var calidad = { dpr: 2, sombras: true, nivel: 0 };
    var E = { juego: null, nombre: '', W: 0, H: 0, dpr: 1, k: 1, ox: 0, oy: 0, suelo: 0, escala: 0, letras: null, F: null, F0: null, foto: null };
    var L = [];                     // las lajas
    var orden = [];                 // orden de pintado (el de caída)
    var progreso = 0, visible = true, raf = 0, sucio = true;
    var entrada = { t0: 0, activa: false, hecha: false };
    var fis = null;                 // la física (Matter), al primer gesto
    var ultimoGesto = 0, quietoDesde = ahora();
    var tiempos = [], nTiempos = 0;
    var meneo = null;

    function juegoActual() { return w.matchMedia('(max-width: 699px)').matches ? 'alto' : 'ancho'; }

    /* ---------- medir: dónde está el muro, la escala, el montón y el marco de la casa ---------- */
    function medir() {
      var nombre = juegoActual(), J = DATOS.juegos[nombre];
      var cambiaJuego = nombre !== E.nombre;
      E.nombre = nombre; E.juego = J;
      E.W = el.clientWidth; E.H = el.clientHeight;
      E.dpr = Math.min(w.devicePixelRatio || 1, calidad.dpr);
      var fr = el.getBoundingClientRect(), r = img.getBoundingClientRect(), m = DATOS.margen[nombre];
      var Wc = r.width / (1 + 2 * m);
      E.k = Wc / J.w;
      E.ox = r.left - fr.left + m * Wc; E.oy = r.top - fr.top + m * Wc;
      E.suelo = suelo ? suelo.getBoundingClientRect().top - fr.top : E.oy + J.h * E.k;
      var escala = E.k * E.dpr;
      var regenerar = cambiaJuego || !E.escala || Math.abs(escala / E.escala - 1) > 0.08;
      E.escala = escala;
      lienzo.width = Math.round(E.W * E.dpr); lienzo.height = Math.round(E.H * E.dpr);
      E.letras = new Path2D(J.letras);
      if (cambiaJuego || !L.length) construirLajas(J);
      L.forEach(function (l) { l.hx = E.ox + l.x * E.k; l.hy = E.oy + l.y * E.k; if (regenerar) { l.sprite = null; l.sombra = null; } });
      calcularMonton();
      calcularMarco();
      if (fis) fis.rehacer();
      sucio = true;
    }

    function construirLajas(J) {
      L = J.lajas.map(function (a, i) {
        var poli = a.slice(6), pts = [];
        for (var q = 0; q < poli.length; q += 2) pts.push({ x: poli[q], y: poli[q + 1] });
        var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        pts.forEach(function (p) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
        var r = azar(a[5] ^ 0x5151);
        return { i: i, x: a[0], y: a[1], h: a[2], hilada: a[3], linea: a[4], s: a[5], poli: poli, pts: pts, ca: centroArea(pts), lw: x1 - x0, lh: y1 - y0,
          r1: r(), r2: r(), r3: r(), r4: r(), r5: r(), sprite: null, sombra: null, body: null, anim: null };
      });
      // orden de obra: de abajo arriba (la última línea de letras primero), como un cantero
      var lineas = Math.max.apply(null, L.map(function (l) { return l.linea; })) + 1;
      var claves = L.map(function (l) { return (lineas - 1 - l.linea) * 1000 + l.hilada; });
      var unicas = claves.slice().sort(function (a, b) { return a - b; }).filter(function (v, i, a) { return !i || a[i - 1] !== v; });
      L.forEach(function (l, i) { l.obra = unicas.indexOf(claves[i]) / Math.max(1, unicas.length - 1); });
      // retraso de la caída: las de arriba se desprenden antes (con algo de azar)
      var ymin = Math.min.apply(null, L.map(function (l) { return l.y; })), ymax = Math.max.apply(null, L.map(function (l) { return l.y; }));
      L.forEach(function (l) { l.retraso = 0.07 + 0.42 * (0.55 * l.r1 + 0.45 * (1 - (l.y - ymin) / Math.max(1, ymax - ymin))); l.giro = l.r2 < 0.38 ? (l.r3 < 0.5 ? -1 : 1) * 2 * Math.PI : 0; });
      orden = L.slice().sort(function (a, b) { return a.retraso - b.retraso; });
      entrada.fin = Math.max.apply(null, L.map(function (l) { return l.obra * 1.45 + l.r1 * 0.12; })) + 0.5 + 0.02;
      // en qué lajas se apoya cada una (las de la hilada de abajo, en la misma línea, que pisa): si se quedan sin apoyo, caen
      L.forEach(function (u) {
        var x0 = u.x - u.lw / 2, x1 = u.x + u.lw / 2;
        u.apoyos = L.filter(function (b) { return b.linea === u.linea && b.hilada === u.hilada - 1 && b.x + b.lw / 2 > x0 && b.x - b.lw / 2 < x1; })
          .map(function (b) { return [b, Math.min(x1, b.x + b.lw / 2) - Math.max(x0, b.x - b.lw / 2)]; });
        u.encima = [];
      });
      L.forEach(function (u) { u.apoyos.forEach(function (a) { a[0].encima.push(u); }); });
    }

    /* el montón: una caída simulada sobre una línea de alturas (determinista para cada tamaño de pantalla) */
    function calcularMonton() {
      var W = E.W, k = E.k, paso = 3, n = Math.ceil(W / paso) + 1, cielo = new Float32Array(n);
      var sueloY = E.H - 2;
      var alto = function (x0, x1) { var m = 0; for (var b = Math.max(0, Math.floor(x0 / paso)); b <= Math.min(n - 1, Math.ceil(x1 / paso)); b++) if (cielo[b] > m) m = cielo[b]; return m; };
      var mayor = 0;
      orden.forEach(function (l) {
        var lw = l.lw * k, th = l.lh * k;
        var x = l.hx + (l.hx - W / 2) * 0.14 + (l.r4 - 0.5) * lw * 0.9;
        x = cl(x, lw / 2 + 3, W - lw / 2 - 3);
        // busca lo más bajo a unas cuantas lajas de lado (las piedras resbalan del montón): así se tiende como un enlosado
        var mejor = x, hm = alto(x - lw / 2, x + lw / 2);
        for (var f = -3; f <= 3; f += 0.5) {
          var xx = cl(x + f * lw, lw / 2 + 3, W - lw / 2 - 3), hh = alto(xx - lw / 2, xx + lw / 2);
          if (hh < hm - 0.1 * th || (Math.abs(hh - hm) <= 0.1 * th && Math.abs(xx - x) < Math.abs(mejor - x))) { mejor = xx; hm = hh; }
        }
        x = mejor;
        var base = alto(x - lw / 2, x + lw / 2);
        var hiz = alto(x - lw / 2, x - lw / 4), hde = alto(x + lw / 4, x + lw / 2);
        l.ex = x; l.ey = sueloY - base - th / 2;
        l.ea = cl(Math.atan2(hiz - hde, lw) * 0.6, -0.12, 0.12) + (l.r5 - 0.5) * 0.05;
        var tope = base + th * 0.86;
        for (var b = Math.max(0, Math.floor((x - lw / 2) / paso)); b <= Math.min(n - 1, Math.ceil((x + lw / 2) / paso)); b++) cielo[b] = Math.max(cielo[b], tope);
        mayor = Math.max(mayor, tope);
      });
      E.montonAlto = mayor;
    }
    /* el marco de la casa: la foto de noche a su tamaño real como mucho, encima del enlosado */
    function calcularMarco() {
      var C = DATOS.casa, W = E.W, H = E.H, cab = parseFloat(getComputedStyle(raiz).getPropertyValue('--cabecera')) || 68;
      var gut = parseFloat(getComputedStyle(el.querySelector('.portada__escena')).paddingLeft) || 16;
      var aspecto = W >= 700 ? C.w / C.h : 1.22;
      var arriba = cab + 14, abajo = H - E.montonAlto - 22 - (W >= 700 ? 0 : 22);
      var fw = Math.min(C.w, W - 2 * gut, Math.max(120, (abajo - arriba)) * aspecto);
      var fh = fw / aspecto;
      E.F = { x: (W - fw) / 2, y: arriba + Math.max(0, (abajo - arriba - fh) / 2), w: fw, h: fh, aspecto: aspecto };
      var J = E.juego, rcx = E.ox + J.w * E.k / 2, rcy = E.oy + J.h * E.k / 2;
      E.F0 = { x: rcx - fw / 2, y: rcy - fh / 2, w: fw, h: fh };
      if (pieCasa) { pieCasa.style.setProperty('--casa-x', E.F.x + 'px'); pieCasa.style.setProperty('--casa-y', (E.F.y + fh + 8) + 'px'); pieCasa.style.setProperty('--casa-w', fw + 'px'); }
    }
    function cargarFoto() {
      if (E.foto || !derrumbe()) return;
      var C = DATOS.casa, hace = E.F ? E.F.w * E.dpr : 1200, anchoF = C.anchos.filter(function (a) { return a >= hace; })[0] || C.anchos[C.anchos.length - 1];
      var f = new Image(); f.decoding = 'async';
      f.onload = function () { E.foto = f; sucio = true; pedir(); };
      f.src = C.base + anchoF + '.webp';
      E.foto = null; E.fotoCargando = f;
    }

    /* ---------- los sprites, a demanda (las primeras que se ven, las primeras que se pintan) ---------- */
    var pintadas = 0;   // sprites pintados en este fotograma: ese fotograma no cuenta para la calidad (es trabajo de una vez)
    function sprite(l) {
      if (!l.sprite) { l.sprite = pintarLaja(l.poli, l.h, l.s, E.escala); pintadas++; }
      return l.sprite;
    }
    function sombra(l) {
      if (l.sombra !== null) return l.sombra;
      var s = sprite(l), b = Math.max(1, Math.round(0.06 * E.juego.cap * E.escala * 0.18));
      var c = d.createElement('canvas'); c.width = s.c.width + 4 * b; c.height = s.c.height + 4 * b;
      var g = c.getContext('2d');
      var t = d.createElement('canvas'); t.width = s.c.width; t.height = s.c.height;
      var tg = t.getContext('2d'); tg.drawImage(s.c, 0, 0); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = '#121619'; tg.fillRect(0, 0, t.width, t.height);
      if ('filter' in g) g.filter = 'blur(' + b + 'px)';
      g.drawImage(t, 2 * b, 2 * b);
      l.sombra = { c: c, ox: s.ox + 2 * b, oy: s.oy + 2 * b };
      return l.sombra;
    }

    /* ---------- la pose de cada laja ---------- */
    function pose(l, t) {
      var x = l.hx, y = l.hy, a = 0, al = 1;
      if (l.anim) {
        var A = l.anim, u = cl((t - A.t0) / A.dur, 0, 1), e = easeOut(u);
        if (u <= 0) { x = A.x0; y = A.y0; a = A.a0; }
        else {
          var lift = Math.min(90, Math.abs(A.y0 - l.hy) * 0.35 + 0.9 * l.h * E.k);
          x = lerp(A.x0, l.hx, e); y = lerp(A.y0, l.hy, e) - lift * Math.sin(Math.PI * u) * (1 - u * 0.4);
          a = A.a0 * (1 - e) + 0.06 * Math.sin(Math.PI * 2 * u) * (1 - u);
        }
        if (u >= 1) l.anim = null;
      } else if (l.body && !l.body.isStatic) {
        var B = l.body, c = Math.cos(B.angle), s = Math.sin(B.angle), ca = { x: l.ca.x * E.k, y: l.ca.y * E.k };
        x = B.position.x - (c * ca.x - s * ca.y); y = B.position.y - (s * ca.x + c * ca.y); a = B.angle;
      } else if (progreso > 0 && derrumbe()) {
        var tt = cl((progreso - l.retraso) / 0.34, 0, 1);
        if (tt > 0) {
          var caida = cl(tt / 0.86, 0, 1), rebote = tt > 0.86 ? (tt - 0.86) / 0.14 : 0;
          x = lerp(l.hx, l.ex, easeOut(caida));
          y = l.hy + (l.ey - l.hy) * caida * caida - 0.5 * l.h * E.k * Math.sin(Math.PI * cl(tt / 0.22, 0, 1)) * (tt < 0.22 ? 1 : 0) - 0.3 * l.h * E.k * Math.sin(Math.PI * rebote) * (1 - rebote * 0.5);
          a = lerp(0, l.ea + l.giro, easeInOut(caida)) + 0.08 * Math.sin(Math.PI * rebote) * (l.r3 - 0.5);
        }
      }
      if (entrada.activa) {
        var te = (t - entrada.t0) / 1000 - (l.obra * 1.45 + l.r1 * 0.12);
        var du = 0.5;
        if (te < 0) { al = 0; }
        else if (te < du) {
          var q = te / du, D = 0.5 * E.juego.cap * E.k;
          if (q < 0.62) { var f = q / 0.62; y -= D * (1 - f * f); a += (l.r4 - 0.5) * 0.3 * (1 - f); }
          else { var ub = (q - 0.62) / 0.38; y -= 0.24 * l.h * E.k * Math.sin(Math.PI * ub) * (1 - ub); a += 0.05 * Math.sin(2 * Math.PI * ub) * (1 - ub) * (l.r5 < 0.5 ? -1 : 1); }
          al = Math.min(1, q / 0.16);
        }
      }
      if (meneo && meneo.l === l) {
        var um = (t - meneo.t0) / 900;
        if (um >= 1) meneo = null; else { a += 0.045 * Math.sin(um * Math.PI * 3) * (1 - um); y -= 0.08 * l.h * E.k * Math.sin(um * Math.PI) ; }
      }
      return { x: x, y: y, a: a, al: al };
    }

    /* ---------- pintar ---------- */
    var NUCLEO = '#242322';
    function dibujarFoto(R, clip) {
      var f = E.foto, C = DATOS.casa;
      if (!f) return false;
      var sw = C.w, sh = C.h, sx = 0, sy = 0;
      if (sw / sh > R.w / R.h) { var nw = sh * R.w / R.h; sx = (sw - nw) / 2; sw = nw; } else { var nh = sw * R.h / R.w; sy = (sh - nh) / 2; sh = nh; }
      var e = f.naturalWidth / C.w;
      ctx.drawImage(f, sx * e, sy * e, sw * e, sh * e, R.x * E.dpr, R.y * E.dpr, R.w * E.dpr, R.h * E.dpr);
      return true;
    }
    function pintar(t) {
      var dpr = E.dpr, J = E.juego;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, lienzo.width, lienzo.height);
      var p = derrumbe() ? progreso : 0;
      var oscuro = 0.94 * (1 - cl((p - 0.1) / 0.3, 0, 1));
      var mueve = easeInOut(cl((p - 0.5) / 0.42, 0, 1));
      var Fp = E.F && E.F0 ? { x: lerp(E.F0.x, E.F.x, mueve), y: lerp(E.F0.y, E.F.y, mueve), w: E.F.w, h: E.F.h } : null;
      // 1. el hueco de las letras: la hondura oscura del muro (y, al caer, la casa detrás)
      if (!(entrada.activa && t - entrada.t0 < 120)) {
        ctx.save();
        ctx.setTransform(dpr * E.k, 0, 0, dpr * E.k, dpr * E.ox, dpr * E.oy);
        ctx.clip(E.letras, 'evenodd');
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        var hayFoto = p > 0 && Fp && dibujarFoto(Fp);
        ctx.globalAlpha = hayFoto ? oscuro : (entrada.activa ? cl((t - entrada.t0) / 1800, 0, 1) : 1);
        ctx.fillStyle = NUCLEO;
        ctx.fillRect(dpr * E.ox - 4, dpr * E.oy - 4, dpr * J.w * E.k + 8, dpr * J.h * E.k + 8);
        ctx.restore();
      }
      // 2. la casa, en el hueco que se abre al caer la piedra
      var q = easeOut(cl((p - 0.4) / 0.4, 0, 1));
      if (q > 0 && Fp && E.foto) {
        ctx.save();
        var rh = Fp.h * q, ry = lerp(E.oy + J.h * E.k / 2, Fp.y + Fp.h / 2, mueve) - rh / 2;
        ctx.beginPath(); ctx.rect(Fp.x * dpr, Math.max(Fp.y, ry) * dpr, Fp.w * dpr, Math.min(rh, Fp.h) * dpr); ctx.clip();
        dibujarFoto(Fp);
        ctx.restore();
      }
      // 3. sombras y 4. lajas
      var poses = new Array(orden.length);
      for (var i = 0; i < orden.length; i++) poses[i] = pose(orden[i], t);
      if (calidad.sombras) {
        var sdx = 0, sdy = 0;
        for (i = 0; i < orden.length; i++) {
          var l = orden[i], P = poses[i]; if (P.al <= 0) continue;
          var sh = sombra(l), c = Math.cos(P.a), s = Math.sin(P.a);
          sdx = 0.05 * l.h * E.escala; sdy = 0.11 * l.h * E.escala;
          ctx.globalAlpha = 0.42 * P.al;
          ctx.setTransform(c, s, -s, c, P.x * dpr + sdx, P.y * dpr + sdy);
          ctx.drawImage(sh.c, -sh.ox, -sh.oy);
        }
      }
      for (i = 0; i < orden.length; i++) {
        var l2 = orden[i], P2 = poses[i]; if (P2.al <= 0) continue;
        var sp = sprite(l2), c2 = Math.cos(P2.a), s2 = Math.sin(P2.a);
        ctx.globalAlpha = P2.al;
        ctx.setTransform(c2, s2, -s2, c2, P2.x * dpr, P2.y * dpr);
        ctx.drawImage(sp.c, -sp.ox, -sp.oy);
      }
      ctx.globalAlpha = 1;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }

    /* ---------- el bucle: solo mientras algo se mueve ---------- */
    function hayMovimiento(t) {
      if (entrada.activa) return true;
      if (meneo) return true;
      for (var i = 0; i < L.length; i++) { if (L[i].anim) return true; if (L[i].body && !L[i].body.isStatic && !L[i].body.isSleeping) return true; }
      return !!(fis && fis.puntero.activo && t - ultimoGesto < 400);
    }
    function pedir() { if (!raf && visible && !d.hidden) raf = w.requestAnimationFrame(tick); }
    var tPrev = 0, pintadasAntes = 0;
    function tick(t) {
      raf = 0;
      if (!visible || d.hidden) return;
      if (entrada.activa && (t - entrada.t0) / 1000 > entrada.fin) { entrada.activa = false; entrada.hecha = true; entrada.duracion = Math.round(t - entrada.t0); quietoDesde = ahora(); }
      if (fis) fis.paso(t);
      var mov = hayMovimiento(t);
      pintadas = 0;
      if (sucio || mov) { pintar(t); sucio = false; }
      if (mov) {
        if (tPrev && !pintadas && !pintadasAntes) medirFotograma(t - tPrev);
        pintadasAntes = pintadas;
        tPrev = t;
        pedir();
      } else tPrev = 0;
      if (fis && !entrada.activa && progreso === 0) {
        var sueltas = L.some(function (l) { return l.body && !l.body.isStatic; });
        if (sueltas && ahora() - ultimoGesto > 3200) recolocar(false);
      }
    }
    function medirFotograma(dt) {
      if (dt > 200) return;
      tiempos[nTiempos++ % 40] = dt;
      if (nTiempos >= 40 && nTiempos % 20 === 0) {
        var m = tiempos.reduce(function (a, b) { return a + b; }, 0) / tiempos.length;
        if (m > 26 && calidad.nivel < 2) {
          calidad.nivel++;
          if (calidad.nivel === 1) { calidad.dpr = 1.25; medir(); }
          else calidad.sombras = false;
          tiempos = []; nTiempos = 0;
        }
      }
    }

    /* ---------- el scroll: la portada anclada y el derrumbe ---------- */
    function alScroll() {
      if (!derrumbe()) { if (progreso) { progreso = 0; ponerTextos(0); sucio = true; pedir(); } return; }
      var r = portada.getBoundingClientRect(), rec = r.height - E.H;
      var p = rec > 0 ? cl(-r.top / rec, 0, 1) : 0;
      if (p === progreso) return;
      if (p > 0 && progreso === 0) { cargarFoto(); if (fis) recolocar(true); if (entrada.activa) { entrada.activa = false; entrada.hecha = true; } }
      progreso = p;
      ponerTextos(p);
      sucio = true; pedir();
    }
    function ponerTextos(p) {
      var q = cl(p / 0.14, 0, 1);
      textos.forEach(function (t) {
        if (q === 0) { t.style.transform = ''; t.style.opacity = ''; t.style.visibility = ''; }
        else { t.style.transform = 'translateY(' + (-36 * q).toFixed(1) + 'px)'; t.style.opacity = (1 - q).toFixed(3); t.style.visibility = q >= 1 ? 'hidden' : ''; }
      });
      if (pieCasa) pieCasa.classList.toggle('es-visible', p > 0.93);
    }
    var pendScroll = 0;
    var onScroll = function () { if (!pendScroll) pendScroll = w.requestAnimationFrame(function () { pendScroll = 0; alScroll(); }); };

    /* ================= 4. la física (Matter.js, al primer gesto) ================= */
    function crearFisica(M) {
      var motor = M.Engine.create({ enableSleeping: true, positionIterations: 8, velocityIterations: 6 });
      motor.gravity.y = 1;
      var mundo = motor.world, cuerpos = [], fijos = [];
      var puntero = { cuerpo: M.Bodies.circle(-200, -200, 14, { isStatic: true, label: 'puntero' }), activo: false, x: -200, y: -200, vx: 0, vy: 0, t: 0 };
      var acum = 0, tUlt = 0;
      function rehacer() {
        M.Composite.clear(mundo, false);
        cuerpos = [];
        L.forEach(function (l) {
          var pts = l.pts.map(function (p) { return { x: p.x * E.k, y: p.y * E.k }; });
          var b = M.Body.create({ position: { x: l.hx + l.ca.x * E.k, y: l.hy + l.ca.y * E.k }, vertices: pts, friction: 0.7, frictionStatic: 1, restitution: 0.06, density: 0.0018, slop: 0.03, label: 'laja' });
          M.Body.setPosition(b, { x: l.hx + l.ca.x * E.k, y: l.hy + l.ca.y * E.k });
          M.Body.setStatic(b, true);
          b.laja = l; l.body = b; cuerpos.push(b);
        });
        fijos = [
          M.Bodies.rectangle(E.W / 2, E.suelo + 40, E.W * 3, 80, { isStatic: true, label: 'suelo', friction: 0.9 }),
          M.Bodies.rectangle(-40, E.H / 2, 80, E.H * 3, { isStatic: true, label: 'pared' }),
          M.Bodies.rectangle(E.W + 40, E.H / 2, 80, E.H * 3, { isStatic: true, label: 'pared' }),
        ];
        var rp = Math.max(10, Math.min(22, 0.11 * E.juego.cap * E.k));
        puntero.cuerpo = M.Bodies.circle(-200, -200, rp, { isStatic: true, label: 'puntero' });
        M.Composite.add(mundo, cuerpos.concat(fijos, [puntero.cuerpo]));
      }
      function despertar(l, vx, vy, av, prof) {
        var b = l.body; if (!b) return;
        prof = prof || 0;
        l.anim = null;
        if (b.isStatic) l.prof = prof;
        if (b.isStatic) {
          M.Body.setStatic(b, false);
          M.Body.setPosition(b, { x: l.hx + l.ca.x * E.k, y: l.hy + l.ca.y * E.k });
          M.Body.setAngle(b, 0);
        }
        M.Sleeping.set(b, false);
        M.Body.setVelocity(b, { x: vx, y: vy });
        M.Body.setAngularVelocity(b, av);
        // las que pisaban esta laja: si les queda menos de un 25 % de apoyo, se asientan hacia abajo (sin empujón)
        if (prof >= 2) return;   // como mucho dos hiladas más: el resto del muro aguanta trabado
        l.encima.forEach(function (u) {
          if (!u.body || !u.body.isStatic || u.apoyos.length === 0) return;
          var apoyo = u.apoyos.reduce(function (s, a) { return s + (a[0].body && a[0].body.isStatic ? a[1] : 0); }, 0);
          if (apoyo < 0.25 * u.lw) despertar(u, 0, 0.5, (Math.random() - 0.5) * 0.02, prof + 1);
        });
      }
      M.Events.on(motor, 'collisionStart', function (ev) {
        ev.pairs.forEach(function (pr) {
          var a = pr.bodyA, b = pr.bodyB;
          if (a.label !== 'laja' || b.label !== 'laja') return;
          var quieta = a.isStatic ? a : b.isStatic ? b : null, viva = quieta === a ? b : a;
          if (!quieta || viva.isStatic) return;
          var v = Math.hypot(viva.velocity.x, viva.velocity.y);
          if (v > 9 && !(viva.laja.prof >= 1)) despertar(quieta.laja, viva.velocity.x * 0.3, viva.velocity.y * 0.3 - 0.5, (Math.random() - 0.5) * 0.06, 2);
        });
      });
      function moverPuntero(x, y, t, tipo) {
        var dt = Math.max(8, t - (puntero.t || t - 16));
        var vx = (x - puntero.x) / dt * 16.67, vy = (y - puntero.y) / dt * 16.67;
        if (!puntero.activo) { vx = 0; vy = 0; }
        puntero.x = x; puntero.y = y; puntero.t = t; puntero.vx = vx; puntero.vy = vy; puntero.activo = true;
        M.Body.setPosition(puntero.cuerpo, { x: x, y: y }, true);
        var v = Math.hypot(vx, vy);
        if (v > (tipo === 'touch' ? 1.6 : 3.2)) {
          M.Query.collides(puntero.cuerpo, cuerpos.filter(function (b) { return b.isStatic; })).forEach(function (col) {
            var b = col.bodyA === puntero.cuerpo ? col.bodyB : col.bodyA;
            despertar(b.laja, cl(vx * 0.55, -14, 14), cl(vy * 0.55 - 1.2, -14, 10), (Math.random() - 0.5) * 0.18 + vx * 0.004);
          });
        }
      }
      function soltarPuntero() { puntero.activo = false; M.Body.setPosition(puntero.cuerpo, { x: -200, y: -200 }); }
      function golpe(x, y) {
        var R = Math.max(30, 2.6 * E.juego.cap / 12 * E.k);
        L.forEach(function (l) {
          var cx = l.hx, cy = l.hy, dd = Math.hypot(cx - x, cy - y);
          if (l.body && l.body.isStatic && dd < R) {
            var f = 1 - dd / R, ux = (cx - x) / (dd || 1), uy = (cy - y) / (dd || 1);
            despertar(l, ux * (2 + 7 * f), uy * (2 + 5 * f) - 2.5 - 3 * f, (Math.random() - 0.5) * 0.3);
          }
        });
      }
      function empujar() {
        // un barrido de izquierda a derecha por la mitad del muro: como un hombro contra la pared
        var porLinea = {};
        L.forEach(function (l) { (porLinea[l.linea] = porLinea[l.linea] || []).push(l.hilada); });
        L.forEach(function (l) {
          var hs = porLinea[l.linea], hmin = Math.min.apply(null, hs), hmax = Math.max.apply(null, hs), mitad = (hmin + hmax) / 2;
          if (Math.abs(l.hilada - mitad) <= 1.1 && l.r3 < 0.62 && l.body && l.body.isStatic) despertar(l, 4 + 5 * l.r4, -2 - 3 * l.r5, (l.r1 - 0.5) * 0.25);
        });
      }
      function paso(t) {
        if (!tUlt) tUlt = t;
        acum = Math.min(acum + (t - tUlt), 50); tUlt = t;
        var vivos = cuerpos.some(function (b) { return !b.isStatic && !b.isSleeping; }) || puntero.activo;
        if (!vivos) { acum = 0; return; }
        while (acum >= 16.666) { M.Engine.update(motor, 1000 / 60); acum -= 16.666; }
      }
      function fijarTodas() { cuerpos.forEach(function (b) { if (!b.isStatic) { M.Body.setStatic(b, true); } var l = b.laja; M.Body.setPosition(b, { x: l.hx + l.ca.x * E.k, y: l.hy + l.ca.y * E.k }); M.Body.setAngle(b, 0); }); }
      rehacer();
      return { motor: motor, puntero: puntero, rehacer: rehacer, despertar: despertar, moverPuntero: moverPuntero, soltarPuntero: soltarPuntero, golpe: golpe, empujar: empujar, paso: paso, fijarTodas: fijarTodas,
        limpiar: function () { M.Events.off(motor); M.Composite.clear(mundo, false); M.Engine.clear(motor); } };
    }
    var cargandoFis = null;
    function conFisica(fn) {
      if (fis) { fn(fis); return; }
      if (!cargandoFis) cargandoFis = cargarMatter(DATOS.matter).then(function (M) { if (!vivo) return; fis = crearFisica(M); }).catch(function (er) { console.warn('Sin física: ', er.message); });
      cargandoFis.then(function () { if (fis && vivo) { fn(fis); pedir(); } });
    }
    /* «Recolocar»: cada laja vuelve a su sitio con un muelle, de abajo arriba (rápido si es porque se baja) */
    function recolocar(rapido) {
      var t = ahora(), mueven = [];
      L.forEach(function (l) {
        if (l.body && !l.body.isStatic) { var P = pose(l, t); mueven.push([l, P]); }
      });
      mueven.sort(function (a, b) { return a[0].obra - b[0].obra; });
      mueven.forEach(function (m, k) {
        var l = m[0], P = m[1];
        l.anim = { x0: P.x, y0: P.y, a0: anguloCorto(P.a), t0: t + (rapido ? k * 6 : Math.min(1100, k * 38)), dur: rapido ? 300 : 620 };
      });
      if (fis) fis.fijarTodas();
      sucio = true; pedir();
    }

    /* ================= 5. el gesto: ratón, dedo y teclado ================= */
    var vivo = true;
    function local(e) { var r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function sobreMuro(p) { var J = E.juego, m = 0.25 * J.cap * E.k; return p.x > E.ox - m && p.x < E.ox + J.w * E.k + m && p.y > E.oy - m && p.y < E.suelo + 4; }
    function puedeGesto() { return entrada.hecha && progreso === 0 && vivo; }
    var onMove = function (e) {
      if (!puedeGesto() || (e.pointerType === 'touch' && !e.isPrimary)) return;
      var p = local(e);
      if (!sobreMuro(p) && !(fis && fis.puntero.activo)) return;
      ultimoGesto = ahora(); quietoDesde = ultimoGesto;
      conFisica(function (F) { F.moverPuntero(p.x, p.y, ahora(), e.pointerType); });
      pedir();
    };
    var onDown = function (e) {
      if (!puedeGesto() || e.target.closest('a, button, input, label')) return;
      var p = local(e);
      if (!sobreMuro(p)) return;
      ultimoGesto = ahora(); quietoDesde = ultimoGesto;
      conFisica(function (F) { F.golpe(p.x, p.y); });
    };
    var onLeave = function () { if (fis) fis.soltarPuntero(); };
    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerdown', onDown, { passive: true });
    el.addEventListener('pointerleave', onLeave, { passive: true });
    el.addEventListener('pointercancel', onLeave, { passive: true });
    var onMando = function (e) {
      var b = e.target.closest('[data-muro]');
      if (!b) return;
      ultimoGesto = ahora(); quietoDesde = ultimoGesto;
      if (!entrada.hecha) { entrada.activa = false; entrada.hecha = true; }
      if (b.dataset.muro === 'empujar') conFisica(function (F) { F.empujar(); });
      else recolocar(false);
      pedir();
    };
    if (mandos) { mandos.hidden = false; mandos.addEventListener('click', onMando); }

    /* ================= 6. la pestaña, la pantalla y el tamaño ================= */
    var io = null;
    if ('IntersectionObserver' in w) {
      io = new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) { sucio = true; pedir(); } });
      io.observe(el);
    }
    var onVis = function () { if (!d.hidden) { tPrev = 0; sucio = true; pedir(); } };
    d.addEventListener('visibilitychange', onVis);
    var onResize = function () { medir(); alScroll(); pedir(); };
    d.addEventListener('sierra:resize', onResize);
    d.addEventListener('sierra:densidad', onResize);
    var ro = null;
    if ('ResizeObserver' in w) {
      var anchoRo = 0, altoRo = 0;
      ro = new ResizeObserver(function () { if (Math.abs(el.clientWidth - anchoRo) < 2 && Math.abs(el.clientHeight - altoRo) < 2) return; anchoRo = el.clientWidth; altoRo = el.clientHeight; if (E.juego) onResize(); });
      ro.observe(el);
    }
    w.addEventListener('scroll', onScroll, { passive: true });
    // inactividad (§5 bis): tras 18 s quieto, una laja de arriba se asienta con un pequeño crujido
    var reloj = w.setInterval(function () {
      if (!visible || d.hidden || progreso > 0 || entrada.activa || meneo) return;
      if (L.some(function (l) { return l.body && !l.body.isStatic; })) { if (ahora() - ultimoGesto > 3200) recolocar(false); return; }
      if (L.some(function (l) { return l.anim || (l.body && !l.body.isStatic); })) return;
      if (ahora() - quietoDesde < 18000) return;
      var arriba = L.filter(function (l) { return l.obra > 0.85; });
      if (!arriba.length) return;
      meneo = { l: arriba[Math.floor(Math.random() * arriba.length)], t0: ahora() };
      quietoDesde = ahora();
      pedir();
    }, 1500);

    /* ================= 7. arrancar: medir, levantar el muro y quitar la imagen fija ================= */
    function arrancar() {
      medir();
      entrada.t0 = ahora(); entrada.activa = true;
      raiz.classList.add('muro-vivo');
      alScroll();
      if (progreso > 0) { entrada.activa = false; entrada.hecha = true; }
      sucio = true; pedir();
      if (derrumbe()) {
        var luego = function () { cargarFoto(); };
        if ('requestIdleCallback' in w) w.requestIdleCallback(luego, { timeout: 2500 }); else w.setTimeout(luego, 1200);
      }
    }
    arrancar();
    // las letras de la página pueden mover el muro unos píxeles al llegar: se vuelve a medir
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { if (vivo) { medir(); pedir(); } });

    return {
      destruir: function () {
        vivo = false;
        if (raf) w.cancelAnimationFrame(raf);
        w.clearInterval(reloj);
        el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerdown', onDown); el.removeEventListener('pointerleave', onLeave); el.removeEventListener('pointercancel', onLeave);
        if (mandos) { mandos.removeEventListener('click', onMando); mandos.hidden = true; }
        d.removeEventListener('visibilitychange', onVis); d.removeEventListener('sierra:resize', onResize); d.removeEventListener('sierra:densidad', onResize);
        w.removeEventListener('scroll', onScroll);
        if (io) io.disconnect(); if (ro) ro.disconnect();
        if (fis) fis.limpiar();
        ponerTextos(0);
        lienzo.remove();
        raiz.classList.remove('muro-vivo');
      },
      estado: function () {
        var sueltas = L.filter(function (l) { return l.body && !l.body.isStatic; }).length;
        return { juego: E.nombre, lajas: L.length, entrando: entrada.activa, levantado: entrada.hecha, entrada: entrada.duracion || null, sueltas: sueltas, volviendo: L.filter(function (l) { return l.anim; }).length,
          progreso: progreso, dpr: E.dpr, calidad: calidad.nivel, sombras: calidad.sombras, motor: fis ? 'matter' : (cargandoFis ? 'cargando' : 'sin cargar'),
          sprites: L.filter(function (l) { return l.sprite; }).length, foto: !!E.foto, marco: E.F, monton: E.montonAlto, k: E.k, suelo: E.suelo, origen: [E.ox, E.oy], lienzo: [lienzo.width, lienzo.height] };
      },
      poses: function () { var t = ahora(); return L.map(function (l) { var P = pose(l, t); return [Math.round(P.x * 10) / 10, Math.round(P.y * 10) / 10, Math.round(P.a * 1000) / 1000]; }); },
      empujar: function () { return new Promise(function (ok) { ultimoGesto = ahora(); entrada.activa = false; entrada.hecha = true; conFisica(function (F) { F.empujar(); ok(); }); }); },
      golpe: function (x, y) { return new Promise(function (ok) { ultimoGesto = ahora(); entrada.activa = false; entrada.hecha = true; conFisica(function (F) { F.golpe(x, y); ok(); }); }); },
      recolocar: function () { recolocar(false); },
    };
  }
  S.muro = { montar: montar };
})(window, document);
