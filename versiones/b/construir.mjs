/* Apartamentos Sierra · versión B «La casa a esta hora» · genera index.html y las cuatro legales.
   Uso: node construir.mjs                (después pone ?v=<huella> en CSS y JS: versionar.mjs)
        node construir.mjs --prueba-grande  → ref/prueba-grande.html: la composición GRANDE de la portada (foto de 1920 px
                                             o más) con las capas de prueba de ref/prueba-grande/ (portada-capas.py
                                             --prueba-grande). No se publica (ref/ no va a git): solo la mira verificar.mjs.
   Una sola fuente de datos (solo lectura, de la raíz): ../../data/sierra.json, ../../data/distancias.json y
   ../../data/lugar-casa.json. Las fotos: data/fotos.json (scripts/fotos.py). La portada: data/portada-capas.json y
   img/portada/portada.json (scripts/portada-capas.py). El rótulo: fuentes/medidas.json (scripts/fuentes.py).
   Nada de rutas ni tamaños de foto escritos a mano: todo sale de esos ficheros. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const B = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.join(B, '..', '..');
const PRUEBA = process.argv.includes('--prueba-grande');
const leer = (f) => fs.readFileSync(f, 'utf8');
const json = (f) => JSON.parse(leer(f));
const D = json(path.join(RAIZ, 'data/sierra.json'));
const DIST = json(path.join(RAIZ, 'data/distancias.json'));
const CASA = json(path.join(RAIZ, 'data/lugar-casa.json'));
const FOTOS = new Map(json(path.join(B, 'data/fotos.json')).map((f) => [f.nombre, f]));
const CAPAS = json(path.join(B, 'data/portada-capas.json'));
const PORTADA = json(path.join(B, PRUEBA ? 'ref/prueba-grande/portada.json' : 'img/portada/portada.json'));
const LETRA = json(path.join(B, 'fuentes/medidas.json'));
const PREF = PRUEBA ? '../' : '';            // la página de prueba vive en ref/: sus rutas suben un nivel
const CAPAS_DIR = PRUEBA ? 'prueba-grande/' : `${PREF}img/portada/`;

// el sol de Naviego, el mismo fichero que usa el navegador (js/sol.js), para la tabla del año de la «Sobria»
const ctx = { Intl, Date, Math, String };
ctx.globalThis = ctx;
vm.runInNewContext(leer(path.join(B, 'js/sol.js')), ctx);
const SOL = ctx.Sierra.sol;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ico = (n, t = 24, cl = 'ico') => `<svg class="${cl}" width="${t}" height="${t}" aria-hidden="true" focusable="false"><use href="#i-${n}" width="${t}" height="${t}"/></svg>`;
const kmTxt = (v) => (v < 30 ? (Math.round(v * 10) / 10).toFixed(1).replace('.', ',').replace(/,0$/, '') : String(Math.round(v)));
const tiempoTxt = (m) => (m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min` : `${m} min`);
const C = D.contacto;
const TEL = `<a class="cifra" href="tel:${C.telefono.tel}">${C.telefono.texto}</a>`;
const CORREO = `<a href="mailto:${C.correo}">${C.correo}</a>`;
const WA = (texto) => `https://wa.me/${C.whatsapp}${texto ? '?text=' + encodeURIComponent(texto) : ''}`;
const fuera = (texto) => `<span class="vh"> ${texto ? texto + ' ' : ''}(se abre en otra pestaña)</span>`;

/* ---------- fotos: <img data-foto> → <picture> WebP + JPG en los anchos servidos (nunca ampliadas) ---------- */
function foto(nombre, { sizes = '100vw', clase = '', eager = false, alt = null } = {}) {
  const f = FOTOS.get(nombre);
  if (!f || !f.servidos) throw new Error('Foto sin preparar (scripts/fotos.py): ' + nombre);
  const set = (ext) => f.servidos.map((w) => `${PREF}img/fotos/${nombre}-${w}.${ext} ${w}w`).join(', ');
  const w = f.servidos.at(-1), h = Math.round(f.alto * w / f.ancho);
  return `<picture data-foto="${nombre}"><source type="image/webp" srcset="${set('webp')}" sizes="${sizes}"><img${clase ? ` class="${clase}"` : ''} src="${PREF}img/fotos/${nombre}-${f.servidos[0]}.jpg" srcset="${set('jpg')}" sizes="${sizes}" width="${w}" height="${h}" alt="${esc(alt ?? f.alt)}"${eager ? '' : ' loading="lazy"'} decoding="async"></picture>`;
}
const proporcion = (n) => { const f = FOTOS.get(n); return (f.ancho / f.alto).toFixed(3); };

/* ---------- 1. portada: el cielo de la hora, el nombre detrás del monte y la casa recortada ---------- */
function portada() {
  const P = PORTADA, N = CAPAS.nombre;
  const grande = P.ancho >= 1920;
  const ar = P.ancho / P.alto;
  const vb = LETRA.viewBox, margenArriba = 24;
  const letras = LETRA.letras.map((l, i) => `<path class="nombre__l" style="--i:${i}" d="${l.d}"/>`).join('');
  // el hueco elástico: con menos de 1920 px, la foto a su tamaño real como mucho; con 1920 o más, a pantalla completa
  const estilo = [`--fw:${P.ancho}px`, `--ar:${ar.toFixed(4)}`, `--base:${N.base}`, `--nk:${grande ? N.anchoGrande : N.anchoPequena}`,
    `--nar:${(vb[2] / (vb[3] + margenArriba)).toFixed(4)}`, `--centro-estrecho:${CAPAS.encuadreEstrecho ?? 0.66}`].join(';');
  const casaSet = (ext) => P.servidos.map((w) => `${CAPAS_DIR}casa-${w}.${ext} ${w}w`).join(', ');
  const mayor = P.servidos.at(-1), menor = P.servidos[0];
  const sizes = grande ? 'max(100vw, 160vh)' : `${P.ancho}px`;
  const mascara = `${CAPAS_DIR}casa-${grande ? P.servidos[Math.min(1, P.servidos.length - 1)] : mayor}.webp`;
  const altCasa = FOTOS.get(CAPAS.foto).alt;
  // en pantallas más estrechas que la foto (móvil), la foto sigue a su tamaño y se recorta de lado: se ve la parte que
  // dice encuadreEstrecho (data/portada-capas.json), sin fundido en los lados (los bordes son los de la pantalla)
  const estrecho = grande ? '' : `<style>@media (max-width: ${P.ancho}px) { .portada:not(.es-grande) .escena { left: clamp(calc(100vw - var(--ew)), calc(50vw - var(--centro-estrecho) * var(--ew)), 0px); transform: none; } .portada:not(.es-grande) .escena__foto { -webkit-mask-image: linear-gradient(180deg, transparent 0, #000 7%, #000 80%, transparent 100%); mask-image: linear-gradient(180deg, transparent 0, #000 7%, #000 80%, transparent 100%); } }</style>`;
  return `  ${estrecho}
  <section class="portada${grande ? ' es-grande' : ''}" id="portada" aria-labelledby="t-portada" data-modo="${grande ? 'grande' : 'pequena'}" style="${estilo}">
    <div class="cielo" aria-hidden="true">
      <div class="cielo__estrellas"></div>
      <div class="cielo__resplandor"></div>
      <div class="cielo__sol"></div>
      <div class="cielo__luna"><span class="cielo__sombra"></span></div>
    </div>
    <div class="portada__texto env">
      <div class="portada__dice">
        <p class="portada__sobre">Apartamentos rurales · Palacio de Naviego</p>
        <p class="portada__lema">${esc(D.lema)}.</p>
        <p class="portada__acc"><a class="btn btn--marca" href="#reservar">Ver fechas</a><a class="btn btn--linea" href="#apartamentos">Los tres apartamentos</a></p>
      </div>
      <div class="hora" id="hora" role="group" aria-labelledby="hora-tit" hidden>
        <p class="hora__tit" id="hora-tit">La luz de Naviego, a esta hora</p>
        <p class="hora__frase" id="hora-frase" aria-live="polite"></p>
        <div class="hora__dial">
          <label class="vh" for="hora-dial">Mover la hora del día</label>
          <input class="hora__rango" type="range" id="hora-dial" min="0" max="1430" step="10" value="720">
          <div class="hora__ejes" aria-hidden="true"><span>0 h</span><span>6</span><span>12</span><span>18</span><span>24 h</span></div>
        </div>
        <div class="hora__botones">
          <button type="button" data-momento="amanecer" aria-pressed="false">${ico('amanecer', 18)}Amanecer</button>
          <button type="button" data-momento="dia" aria-pressed="false">${ico('sol', 18)}Día</button>
          <button type="button" data-momento="atardecer" aria-pressed="false">${ico('monte', 18)}Atardecer</button>
          <button type="button" data-momento="noche" aria-pressed="false">${ico('luna', 18)}Noche</button>
          <button type="button" data-momento="ahora" class="hora__ahora" aria-pressed="true">${ico('reloj', 18)}Ahora</button>
        </div>
      </div>
    </div>
    <div class="portada__escenario">
      <h1 class="nombre" id="t-portada"><span class="vh">Apartamentos Sierra</span><svg class="nombre__svg" viewBox="0 ${-margenArriba} ${vb[2]} ${vb[3] + margenArriba}" aria-hidden="true" focusable="false">${letras}</svg></h1>
      <div class="escena">
        <div class="escena__foto">
          <picture><source type="image/webp" srcset="${casaSet('webp')}" sizes="${sizes}"><img class="escena__casa" src="${CAPAS_DIR}casa-${grande ? P.servidos[Math.min(1, P.servidos.length - 1)] : menor}.png" srcset="${casaSet('png')}" sizes="${sizes}" width="${mayor}" height="${Math.round(P.alto * mayor / P.ancho)}" alt="${esc(altCasa)}" fetchpriority="high" decoding="async" onload="document.documentElement.classList.add('casa-lista')"></picture>
          <div class="escena__tinte" style="-webkit-mask-image:url(${mascara});mask-image:url(${mascara})"></div>
          <div class="escena__luz" style="-webkit-mask-image:url(${mascara});mask-image:url(${mascara})"></div>
          <img class="escena__luces" style="-webkit-mask-image:url(${mascara});mask-image:url(${mascara})" src="${CAPAS_DIR}luces-${grande ? P.servidos[Math.min(1, P.servidos.length - 1)] : mayor}.webp" width="${mayor}" height="${Math.round(P.alto * mayor / P.ancho)}" alt="" aria-hidden="true" decoding="async">
        </div>
      </div>
    </div>
  </section>`;
}

/* ---------- 2. la casa ---------- */
function casa() {
  const L = DIST.sitios;
  return `  <section class="casa" id="casa" aria-labelledby="t-casa">
    <div class="env casa__in">
      <div class="casa__texto">
        <h2 class="sec-tit" id="t-casa">Una casa de pizarra con más de 250 años</h2>
        <blockquote class="casa__cita"><p>«He nacido en esta casa, la que hoy son los apartamentos Sierra, en la que han vivido mis padres, los padres de mis padres y los padres de ellos.»</p><footer>Ángela, la dueña</footer></blockquote>
        <p>Fue casa de labranza hasta que Ángela la convirtió en turismo rural, respetando el encanto de un hogar de más de 250 años: muros de lajas a hueso, tejado de losa, vigas y carpinterías de castaño y el patio enlosado de pizarra.</p>
        <p class="casa__hoy" id="casa-hoy" hidden></p>
      </div>
      <dl class="casa__cifras">
        <div><dt>Apartamentos</dt><dd><span class="gorda">3</span><span class="ud">La Era, El Parreiro y El Pradín</span></dd></div>
        <div><dt>Años de casa</dt><dd><span class="gorda">+250</span><span class="ud">cuatro generaciones de la familia</span></dd></div>
        <div><dt>Altitud</dt><dd><span class="gorda">${CASA.cota}</span><span class="ud">metros, en el valle del Naviego</span></dd></div>
        <div><dt>A Cangas del Narcea</dt><dd><span class="gorda">${L.cangas.minutos}</span><span class="ud">minutos en coche</span></dd></div>
      </dl>
      <figure class="casa__noche">${foto('noche', { sizes: '(max-width: 899px) 100vw, min(1200px, 62vw)' })}<figcaption>La casa de noche, en una foto de su web.</figcaption></figure>
      <ul class="casa__lista" aria-label="Lo que tiene la casa">
        <li>${ico('panera', 34)}<b>Panera propia</b><small>de madera, con corredor, sobre pegollos de piedra</small></li>
        <li>${ico('jardin', 34)}<b>Jardín común</b><small>césped, caminito de lajas, tumbonas y frutales</small></li>
        <li>${ico('infantil', 34)}<b>Zona infantil</b><small>en el jardín</small></li>
        <li>${ico('coche', 34)}<b>Aparcamiento</b><small>en la misma casa</small></li>
        <li>${ico('lavadora', 34)}<b>Lavadora común</b><small>para los tres apartamentos</small></li>
      </ul>
      <div class="casa__fotos galeria" role="group" aria-label="La casa por fuera">
        <div class="galeria__fila">${['panera', 'puerta', 'jardin'].map(miniatura).join('')}</div>
        <div class="galeria__fila">${['frutales', 'esquina'].map(miniatura).join('')}</div>
      </div>
    </div>
  </section>`;
}
function miniatura(n) {
  return `<button class="galeria__foto" type="button" data-visor="${n}" style="--a:${proporcion(n)}">${foto(n, { sizes: '(max-width: 699px) 70vw, 30vw' })}<span class="vh">Ampliar</span></button>`;
}

/* ---------- 3. los tres apartamentos ---------- */
const GALERIA = {
  era: [['era-cama', 'era-velux', 'era-banera'], ['era-cocina', 'era-estudio', 'era-arcon']],
  parreiro: [['parreiro-cama', 'parreiro-bano'], ['parreiro-sala', 'parreiro-ventana', 'parreiro-forja', 'parreiro-aparador']],
  pradin: [['pradin-habitacion', 'pradin-ventana', 'pradin-sala'], ['pradin-cocina', 'pradin-bano', 'pradin-camas']],
};
function apartamentos() {
  const ficha = (a) => {
    const g = GALERIA[a.id];
    const banoIco = a.id === 'parreiro' ? 'ducha' : 'banera';
    return `        <article class="apto apto--${a.id}" id="apto-${a.id}" aria-labelledby="t-${a.id}">
          <header class="apto__cab">
            <h3 class="apto__nombre" id="t-${a.id}">${esc(a.nombre)}</h3>
            <p class="apto__origen">${esc(a.origen)}</p>
            <p class="apto__tipo">${esc(a.tipo)}</p>
          </header>
          <dl class="apto__cifras">
            <div>${ico('superficie', 30)}<dt>Superficie</dt><dd><span class="gorda">${a.m2}</span><span class="ud">m²</span></dd></div>
            <div>${ico('personas', 30)}<dt>Plazas</dt><dd><span class="gorda">${a.porConfirmar ? '3' : a.plazas}</span><span class="ud">${a.porConfirmar ? 'como mucho <em class="hueco-txt">(por confirmar)</em>' : 'personas'}</span></dd></div>
            <div>${ico('cama', 30)}<dt>Cama</dt><dd><span class="gorda">${esc(a.camaCifra)}</span><span class="ud">${esc(a.camaUnidad)}</span></dd></div>
            <div>${ico(banoIco, 30)}<dt>Baño</dt><dd><span class="gorda gorda--txt">${esc(a.banoCifra)}</span><span class="ud">${a.id === 'pradin' ? 'con bañera, dentro de la habitación' : a.id === 'era' ? 'bañera clásica de patas' : 'baño con ducha'}</span></dd></div>
          </dl>
          <p class="apto__rasgo">${esc(a.rasgo)}</p>
          <div class="galeria" role="group" aria-label="Fotos de ${esc(a.nombre)}">
            <div class="galeria__fila">${g[0].map(miniatura).join('')}</div>
            <div class="galeria__fila">${g[1].map(miniatura).join('')}</div>
          </div>
          <p class="apto__acc"><a class="btn btn--marca" href="#reservar" data-reservar="${a.id}">Ver fechas<span class="vh"> de ${esc(a.nombre)}</span></a><a class="btn btn--linea" href="${a.url}" target="_blank" rel="noopener">Reservar de verdad${fuera(esc(a.nombre) + ' en su web')}${ico('fuera', 18)}</a></p>
        </article>`;
  };
  const comun = [
    ['cocina', 'Cocina completa', 'microondas, nevera, congelador, vajilla, cubertería y utensilios'],
    ['calefaccion', 'Calefacción central', 'en los tres'],
    ['wifi', 'Wifi', 'en los tres'],
    ['tele', 'Televisión', 'en los tres'],
    ['ropero', 'Ropero', 'para colgar y guardar'],
    ['aseo', 'Toallas y aseo', 'toallas, secador y productos de aseo'],
  ];
  return `  <section class="aptos" id="apartamentos" aria-labelledby="t-aptos">
    <div class="env">
      <h2 class="sec-tit" id="t-aptos">Tres apartamentos con el nombre de lo que fueron</h2>
      <p class="sec-sub">Cada parte de la finca tenía su oficio: la era, el pajar y el prado. Hoy son dos estudios para dos personas y un apartamento con habitación aparte.</p>
      <div class="aptos__cuerpo">
        <nav class="aptos__indice" aria-label="Los tres apartamentos">
          <ol>
${D.apartamentos.map((a) => `            <li><a href="#apto-${a.id}" data-apto="${a.id}"><b>${esc(a.nombre)}</b><small>${a.m2} m² · ${a.porConfirmar ? 'hasta 3' : a.plazas} plazas</small></a></li>`).join('\n')}
          </ol>
        </nav>
        <div class="aptos__fichas">
${D.apartamentos.map(ficha).join('\n')}
        </div>
      </div>
      <div class="vistazo" id="vistazo">
        <h3 class="sub-tit">Los tres, de un vistazo</h3>
        <div class="tabla-caja" role="group" aria-label="Tabla comparativa de los tres apartamentos">
          <table class="tabla">
            <caption class="vh">Los tres apartamentos comparados</caption>
            <thead><tr><th scope="col"><span class="vh">Dato</span></th>${D.apartamentos.map((a) => `<th scope="col">${esc(a.nombre)}</th>`).join('')}</tr></thead>
            <tbody>
              <tr><th scope="row">Tipo</th>${D.apartamentos.map((a) => `<td>${esc(a.tipo)}</td>`).join('')}</tr>
              <tr><th scope="row">Superficie</th>${D.apartamentos.map((a) => `<td class="cifra">${a.m2} m²</td>`).join('')}</tr>
              <tr><th scope="row">Plazas</th>${D.apartamentos.map((a) => `<td class="cifra">${a.porConfirmar ? 'Hasta 3 (por confirmar)' : a.plazas}</td>`).join('')}</tr>
              <tr><th scope="row">Camas</th>${D.apartamentos.map((a) => `<td>${esc(a.cama)}</td>`).join('')}</tr>
              <tr><th scope="row">Baño</th>${D.apartamentos.map((a) => `<td>${esc(a.bano)}</td>`).join('')}</tr>
            </tbody>
          </table>
        </div>
      </div>
      <div class="comun">
        <h3 class="sub-tit">En los tres</h3>
        <ul class="comun__lista">
${comun.map(([i, t, s]) => `          <li>${ico(i, 36)}<b>${t}</b><small>${s}</small></li>`).join('\n')}
        </ul>
        <p class="fino">Lo de fuera es común: jardín, zona infantil, aparcamiento y lavadora. Las fotos son las de su web; las de dentro llevan un retoque suave y común de color.</p>
      </div>
    </div>
  </section>`;
}

/* ---------- 4. alrededor: «Si sales ahora» (pieza propia; sin JS, la tabla) ---------- */
function alrededor() {
  const fecha = new Date(DIST.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
  const ids = DIST.orden.slice().sort((a, b) => DIST.sitios[a].minutos - DIST.sitios[b].minutos || DIST.sitios[a].km - DIST.sitios[b].km);
  const ruta = (s) => `https://www.google.com/maps/dir/?api=1&origin=${CASA.lat},${CASA.lon}&destination=${s.lat},${s.lon}&travelmode=driving`;
  const filas = ids.map((id) => { const s = DIST.sitios[id]; return `              <tr data-sitio="${id}"><th scope="row">${esc(s.nombre)}<small>${esc(s.tipo)}</small></th><td class="cifra">${tiempoTxt(s.minutos)}</td><td class="cifra">${kmTxt(s.km)} km</td><td>${esc(s.carreteras.slice(0, 3).join(', ') || 'Pistas y caminos del concejo')}</td><td><a href="${ruta(s)}" target="_blank" rel="noopener">Ruta${fuera('a ' + esc(s.nombre) + ' en Google Maps')}</a></td></tr>`; }).join('\n');
  return `  <section class="alrededor" id="alrededor" aria-labelledby="t-alrededor">
    <div class="env">
      <h2 class="sec-tit" id="t-alrededor">Si sales ahora</h2>
      <p class="sec-sub">A qué hora llegas a cada sitio saliendo de la puerta de casa, y cuánta luz te queda allí. Mueve la hora de salida.</p>
      <div class="salir" data-modulo="salir">
        <div class="tabla-caja salir__tabla" role="group" aria-label="Tabla: a cuánto queda cada sitio">
          <table class="tabla">
            <caption class="vh">Minutos y kilómetros en coche desde la casa</caption>
            <thead><tr><th scope="col">Sitio</th><th scope="col">En coche</th><th scope="col">Distancia</th><th scope="col">Por</th><th scope="col"><span class="vh">Ruta</span></th></tr></thead>
            <tbody>
${filas}
            </tbody>
          </table>
        </div>
      </div>
      <p class="fino">Rutas de OSRM sobre OpenStreetMap, calculadas el ${fecha} desde la casa: tiempos sin tráfico ni paradas, orientativos (en carreteras de montaña, cuenta con algo más). La puesta de sol de cada sitio es la astronómica, calculada para sus coordenadas, sin contar los montes.</p>
    </div>
  </section>`;
}

/* ---------- 5. lo que dicen ---------- */
function opiniones() {
  const [primera, ...resto] = D.opiniones;
  const firma = (o) => `<footer>${esc(o.firma)}${o.de ? `<span>, ${esc(o.de)}</span>` : ''}</footer>`;
  return `  <section class="opiniones" id="opiniones" aria-labelledby="t-opiniones">
    <div class="env opiniones__in">
      <h2 class="sec-tit" id="t-opiniones">Lo que dicen</h2>
      <blockquote class="opiniones__grande"><p>«${esc(primera.cita)}»</p>${firma(primera)}</blockquote>
      <div class="opiniones__resto">
${resto.map((o) => `        <blockquote class="opinion"><p>«${esc(o.cita)}»</p>${firma(o)}</blockquote>`).join('\n')}
      </div>
      <p class="fino">Frases de las cartas que sus huéspedes le escriben a Ángela, tal como las publica su web, con su firma.</p>
    </div>
  </section>`;
}

/* ---------- 6. ver fechas (simulador) ---------- */
const reserva = () => `  <section class="reservar" id="reservar" aria-labelledby="t-reservar">
    <div class="env">
      <h2 class="sec-tit" id="t-reservar">Ver fechas</h2>
      <p class="demo" role="note">${ico('info', 22)}<span><b>Demostración:</b> así funcionaría su motor de reservas; no envía nada. Los días ocupados y los precios son de ejemplo.</span></p>
      <div class="sim" data-modulo="reserva">
        <div class="sim__respaldo">
          <p>Para reservar, cada apartamento tiene su ficha en la web de la casa, y Ángela atiende por teléfono, WhatsApp y correo.</p>
          <ul class="sim__fichas">
${D.apartamentos.map((a) => `            <li><a href="${a.url}" target="_blank" rel="noopener">Reservar ${esc(a.nombre)} de verdad${fuera('')}</a></li>`).join('\n')}
          </ul>
          <p class="sim__otra">${TEL} · <a href="${WA('Hola, quería preguntar por los apartamentos.')}" target="_blank" rel="noopener">WhatsApp${fuera('')}</a> · ${CORREO}</p>
        </div>
      </div>
    </div>
  </section>`;

/* ---------- 7. cómo llegar y contacto ---------- */
function llegar() {
  const L = DIST.llegar;
  const ruta = (desde, s, texto) => `          <div class="llegar__ruta"><dt>Desde ${desde}</dt><dd><span class="gorda">${tiempoTxt(s.minutos)}</span><span class="cifra llegar__km">${kmTxt(s.km)} km</span><p>${texto}</p></dd></div>`;
  const q = `${CASA.lat},${CASA.lon} (${D.nombre}, ${D.lugar.pueblo})`;
  const gps = `${CASA.lat.toFixed(6)}, ${CASA.lon.toFixed(6)}`;
  return `  <section class="llegar-sec" id="llegar" aria-labelledby="t-llegar">
    <div class="env llegar__in">
      <div class="llegar__texto">
        <h2 class="sec-tit" id="t-llegar">Cómo llegar</h2>
        <p class="llegar__dir">${esc(D.lugar.calle)}<br>${esc(D.lugar.cp)} ${esc(D.lugar.municipio)}, ${esc(D.lugar.provincia)}</p>
        <dl class="llegar">
${ruta('Oviedo', L.oviedo, 'Por la A-63, la N-634 y la AS-15 hasta Cangas del Narcea; allí, la AS-213 valle del Naviego arriba.')}
${ruta('León, por Villablino', L.leon, 'Un kilómetro después de Villablino, la LE-497 hacia Cangas del Narcea, por el Puerto de Leitariegos.')}
${ruta('Galicia, por A Fonsagrada', L.fonsagrada, 'Por el Puerto del Palo. Hay otra opción con más kilómetros y mejor carretera: la autovía que llega a Ponferrada.')}
        </dl>
        <p class="fino">Tiempos y kilómetros de OSRM hasta la casa, sin tráfico ni paradas.</p>
      </div>
      <div class="llegar__lado">
        <div class="gps">
          <p class="gps__tit">Coordenadas para el GPS</p>
          <p class="gps__num cifra" id="gps-num">${gps}</p>
          <button class="btn btn--linea btn--peq" type="button" id="gps-copiar" data-copiar="${gps}" hidden>${ico('copiar', 18)}<span>Copiar</span></button>
          <p class="fino">Las de la casa en el Catastro. Las de su web caen en la casa de al lado.</p>
        </div>
        <ul class="medios">
          <li>${ico('tel', 28)}${TEL}<small>Teléfono</small></li>
          <li>${ico('whatsapp', 28)}<a href="${WA('Hola, quería preguntar por los apartamentos.')}" target="_blank" rel="noopener">WhatsApp${fuera('')}</a><small>Al mismo número</small></li>
          <li>${ico('correo', 28)}${CORREO}<small>Correo</small></li>
        </ul>
        <div class="mapa" id="mapa" data-q="${esc(q)}">
          <button class="mapa__btn" type="button" id="mapa-btn">${ico('mapa', 34)}<b>Ver el mapa</b><small>Se carga Google Maps, que puede poner sus cookies.</small></button>
        </div>
        <figure class="llegar__senal">${foto('senal', { sizes: '(max-width: 899px) 70vw, 22vw' })}<figcaption>El cartel de la casa, un día de nieve.</figcaption></figure>
      </div>
    </div>
  </section>`;
}

/* ---------- la Sobria añade: el sol en la casa, mes a mes (el día 15 de cada mes del año que viene) ---------- */
function solAnio() {
  const anio = new Date().getFullYear() + (new Date().getMonth() >= 6 ? 1 : 0);
  const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const casaSol = { lat: CASA.lat, lon: CASA.lon, horizonte: CASA.horizonte.grados };
  const filas = MES.map((m, i) => {
    const d = SOL.dia(anio, i + 1, 15, casaSol);
    const tr = d.tramos.map((t) => `${SOL.hm(t[0])} a ${SOL.hm(t[1])}`).join(' y ') || 'no asoma';
    const horas = d.tramos.reduce((s, t) => s + t[1] - t[0], 0);
    return `<tr><th scope="row">15 de ${m}</th><td class="cifra">${SOL.hm(d.sale)}</td><td class="cifra">${tr}</td><td class="cifra">${Math.floor(horas / 60)} h ${String(horas % 60).padStart(2, '0')}</td><td class="cifra">${SOL.hm(d.pone)}</td></tr>`;
  }).join('\n');
  return `      <div class="sol-anio" id="sol-anio">
        <h3 class="sub-tit">El sol en la casa, mes a mes</h3>
        <div class="tabla-caja" role="group" aria-label="Tabla: horas de sol en la casa a lo largo del año">
          <table class="tabla">
            <caption class="vh">A qué hora sale el sol, cuándo asoma por encima del monte para la casa y cuándo se pone</caption>
            <thead><tr><th scope="col">Día</th><th scope="col">Sale</th><th scope="col">Da en la casa</th><th scope="col">Horas de sol</th><th scope="col">Se pone</th></tr></thead>
            <tbody>
${filas}
            </tbody>
          </table>
        </div>
        <p class="fino">Calculado para la casa con el perfil del monte del IGN (MDT05/MDT25), sin contar árboles ni casas; horas de Madrid.</p>
      </div>`;
}

/* ---------- pie: el objeto se completa (la casa a la hora contraria) ---------- */
function pie() {
  const P = PORTADA, mayor = P.servidos.at(-1), h = Math.round(P.alto * mayor / P.ancho);
  const chica = P.ancho >= 1920 ? P.servidos[0] : mayor;
  return `<footer class="pie" id="pie" data-franja-pie="noche" style="--ar-pie:${(P.ancho / P.alto).toFixed(4)};--pie-ancho:${chica}px">
  <div class="pie__escena" aria-hidden="true">
    <div class="pie__cielo"></div>
    <div class="pie__foto"><img class="pie__casa" src="${CAPAS_DIR}casa-${chica}.webp" width="${mayor}" height="${h}" alt="" loading="lazy" decoding="async"><div class="pie__tinte" style="-webkit-mask-image:url(${CAPAS_DIR}casa-${chica}.webp);mask-image:url(${CAPAS_DIR}casa-${chica}.webp)"></div><img class="pie__luces" style="-webkit-mask-image:url(${CAPAS_DIR}casa-${chica}.webp);mask-image:url(${CAPAS_DIR}casa-${chica}.webp)" src="${CAPAS_DIR}luces-${chica}.webp" width="${mayor}" height="${h}" alt="" loading="lazy" decoding="async"></div>
  </div>
  <div class="env pie__in">
    <p class="pie__frase" id="pie-frase">La casa, de noche, con las ventanas encendidas.</p>
    <div class="pie__cols">
      <div>
        <h2 class="pie__h">Dónde</h2>
        <p>${esc(D.lugar.calle)}<br>${esc(D.lugar.cp)} ${esc(D.lugar.municipio)}, ${esc(D.lugar.provincia)}</p>
        <p><a href="#llegar">Cómo llegar</a></p>
      </div>
      <div>
        <h2 class="pie__h">Reservas</h2>
        <p>${TEL}<br><a href="${WA('')}" target="_blank" rel="noopener">WhatsApp${fuera('')}</a><br>${CORREO}</p>
      </div>
      <div>
        <h2 class="pie__h">La casa</h2>
        <p><a href="#apartamentos">Los tres apartamentos</a><br><a href="#alrededor">Si sales ahora</a><br><a href="#reservar">Ver fechas</a></p>
        <p class="pie__comer">Dónde comer: el restaurante de la familia en Cangas, <a href="${D.restaurante.web}" target="_blank" rel="noopener">Casa del Río${fuera('')}</a> <span class="hueco-txt">(relación por confirmar)</span>.</p>
      </div>
    </div>
    <div class="pie__creditos">
      <h2 class="pie__h">Fotos y datos</h2>
      <p>Fotos: las de la web de la casa; las de dentro llevan un retoque de color común. La portada es una foto de día: el cielo, el color de la luz y las ventanas encendidas de la noche se calculan en tu navegador con el sol real de Naviego (fórmulas de la NOAA) y el perfil del monte del IGN (MDT05/MDT25, CC BY 4.0). La casa, situada sobre el Catastro. Rutas: OSRM sobre © colaboradores de OpenStreetMap (ODbL). Iconos: Phosphor (MIT). Letras: Big Shoulders Display y Rethink Sans (SIL OFL).</p>
    </div>
    <div class="pie__legal">
      <nav aria-label="Legal"><a href="${PREF}aviso-legal.html">Aviso legal</a><a href="${PREF}privacidad.html">Privacidad</a><a href="${PREF}cookies.html">Cookies</a><a href="${PREF}accesibilidad.html">Accesibilidad</a><button type="button" id="abrir-cookies">Preferencias de cookies</button></nav>
      <p>© <span id="anno">${new Date().getFullYear()}</span> ${esc(D.nombre)} · Registro de turismo: <span class="hueco-txt">por confirmar</span></p>
      <p class="pie__versiones">Esta es una de las versiones de la propuesta · <a href="${PREF}../">Ver las demás</a></p>
    </div>
  </div>
</footer>`;
}

/* ---------- cabeza común: el script bloqueante (la hora ANTES de pintar) ---------- */
const AHORA = leer(path.join(B, 'js/ahora.js'));
const SOLJS = leer(path.join(B, 'js/sol.js'));
const ARRANQUE = leer(path.join(B, 'js/arranque.js'));
function cabeza({ titulo, descripcion, portada = false }) {
  return `<!DOCTYPE html>
<html lang="es" data-franja="dia">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex, nofollow">
<meta name="viewport" content="width=device-width, initial-scale=1">
<!-- Propuesta de web para Apartamentos Sierra · versión B «La casa a esta hora». No encargada: sin publicar.
     index.html y las legales los genera construir.mjs: no se editan a mano. -->
<title>${titulo}</title>
<meta name="description" content="${esc(descripcion)}">
${portada ? `<script>
${AHORA.trim()}
${SOLJS.trim()}
window.Sierra.casa = ${JSON.stringify({ lat: CASA.lat, lon: CASA.lon, horizonte: CASA.horizonte.grados, camara: { rumbo: CAPAS.camara.rumbo, campo: CAPAS.camara.campo } })};
${ARRANQUE.trim()}
</script>
<link rel="preload" href="${PREF}fuentes/rethink-latin.woff2" as="font" type="font/woff2" crossorigin>` : `<script>document.documentElement.classList.add('js');</script>`}
<link rel="stylesheet" href="${PREF}css/fuentes.css">
<link rel="stylesheet" href="${PREF}css/estilos.css">
<link rel="icon" href="${PREF}marca/favicon.svg" type="image/svg+xml">
<link rel="icon" href="${PREF}marca/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="${PREF}marca/apple-touch-icon.png">
<link rel="manifest" href="${PREF}manifest.json">
<meta name="theme-color" content="#6D2A13">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_ES">
<meta property="og:title" content="Apartamentos Sierra · Palacio de Naviego">
<meta property="og:description" content="${esc(D.lema)}: La Era, El Parreiro y El Pradín.">
<meta property="og:image" content="${PREF}img/og.jpg">
<meta name="twitter:card" content="summary_large_image">
</head>`;
}
const marca = () => `<a class="marca" href="./" aria-label="Apartamentos Sierra: a la portada"><svg class="marca__sello" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><use href="#marca-sello"/></svg><span class="marca__nombre">Apartamentos <b>Sierra</b></span></a>`;
const SELLO = `<svg class="sprite" width="0" height="0" aria-hidden="true" focusable="false"><symbol id="marca-sello" viewBox="0 0 32 32"><path d="M3 29V15L16 4l13 11v14z" fill="currentColor"/><circle cx="16" cy="18.5" r="5.2" fill="var(--sello-sol, #F3C58F)"/><path d="M3 29h26v-4.2c-3.2-1.6-6.5-2.4-13-2.4S6.2 23.2 3 24.8z" fill="var(--sello-monte, #2D4B3A)"/></symbol></svg>`;

const cabecera = () => `<header class="cab" id="cab">
  <div class="cab__in">
    ${marca()}
    <nav class="cab__nav" aria-label="Principal">
      <a href="#casa">La casa</a>
      <a href="#apartamentos">Apartamentos</a>
      <a href="#alrededor">Alrededor</a>
      <a href="#llegar">Cómo llegar</a>
    </nav>
    <a class="btn btn--marca cab__reservar" href="#reservar">Ver fechas</a>
    <button class="cab__menu" id="menu-btn" type="button" aria-expanded="false" aria-controls="menu-movil"><span>Menú</span><svg class="cab__menu-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 17h18M3 11h18M7 5h10" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg></button>
  </div>
  <div class="menu-movil" id="menu-movil" aria-hidden="true">
    <nav aria-label="Menú">
      <a href="#casa">La casa</a>
      <a href="#apartamentos">Los tres apartamentos</a>
      <a href="#alrededor">Si sales ahora</a>
      <a href="#opiniones">Lo que dicen</a>
      <a href="#reservar">Ver fechas</a>
      <a href="#llegar">Cómo llegar</a>
    </nav>
    <p class="menu-movil__tel">${TEL}<a href="${WA('')}" target="_blank" rel="noopener">WhatsApp${fuera('')}</a>${CORREO}</p>
  </div>
</header>`;

const capas = () => `
<div class="cookies" id="cookies" role="region" aria-label="Aviso de cookies" hidden>
  <p>Sin cookies de análisis ni de publicidad: solo se guarda en tu navegador que has visto este aviso. El mapa es de Google y solo se carga si lo pides. <a href="${PREF}cookies.html">Más información</a></p>
  <div class="cookies__acc">
    <button class="btn btn--marca" type="button" id="ck-si">Entendido</button>
    <button class="btn btn--linea" type="button" id="ck-no">Solo lo necesario</button>
  </div>
</div>
<dialog class="visor" id="visor" aria-label="Fotos">
  <figure class="visor__fig"><img id="visor-img" alt=""><figcaption id="visor-pie"></figcaption></figure>
  <button class="visor__btn visor__ant" type="button" data-visor-paso="-1" aria-label="Foto anterior">${ico('izquierda', 28)}</button>
  <button class="visor__btn visor__sig" type="button" data-visor-paso="1" aria-label="Foto siguiente">${ico('derecha', 28)}</button>
  <button class="visor__btn visor__cerrar" type="button" data-visor-cerrar aria-label="Cerrar">${ico('cerrar', 26)}</button>
  <p class="visor__cuenta" id="visor-cuenta" aria-live="polite"></p>
</dialog>
<svg class="foco-hastial" id="foco-hastial" aria-hidden="true" focusable="false"><path class="foco-hastial__borde"/></svg>
<!-- MANDO DE MAQUETA (no viaja al cliente): solo con ?revision -->
<div class="mando" id="mando" role="group" aria-label="Dos versiones de la misma web" hidden>
  <span class="mando__eti">Versión</span>
  <button type="button" data-densidad="hora" aria-pressed="true">A esta hora</button>
  <button type="button" data-densidad="sobria" aria-pressed="false">Sobria</button>
</div>
<!-- fin del MANDO DE MAQUETA -->`;

/* ---------- datos para los módulos ---------- */
function datos() {
  const j = (id, o) => `<script type="application/json" id="${id}">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
  const hora = { casa: { lat: CASA.lat, lon: CASA.lon, horizonte: CASA.horizonte.grados }, camara: CAPAS.camara, horizonteFoto: PORTADA.horizonte, base: CAPAS.nombre.base };
  const sitios = DIST.orden.map((id) => { const s = DIST.sitios[id]; return { id, nombre: s.nombre, tipo: s.tipo, lat: s.lat, lon: s.lon, km: s.km, minutos: s.minutos, carreteras: s.carreteras }; });
  const res = { contacto: { tel: C.telefono.tel, telTxt: C.telefono.texto, correo: C.correo, whatsapp: C.whatsapp }, simulador: D.simulador,
    apartamentos: D.apartamentos.map((a) => ({ id: a.id, nombre: a.nombre, plazas: a.plazas, porConfirmar: a.porConfirmar, m2: a.m2, url: a.url })) };
  const serie = (nombres) => nombres.map((n) => { const f = FOTOS.get(n); return { n, w: f.servidos.at(-1), h: Math.round(f.alto * f.servidos.at(-1) / f.ancho), anchos: f.servidos, alt: f.alt }; });
  const visor = { casa: serie(['panera', 'puerta', 'jardin', 'frutales', 'esquina']), ...Object.fromEntries(Object.entries(GALERIA).map(([id, filas]) => [id, serie(filas.flat())])) };
  return [j('datos-hora', hora), j('datos-salir', { casa: { lat: CASA.lat, lon: CASA.lon }, sitios }), j('datos-reserva', res), j('datos-visor', visor)].join('\n');
}

/* ---------- index ---------- */
const ICONOS = leer(path.join(B, 'partes/iconos.html')).trim();
const index = `${cabeza({ titulo: 'Apartamentos Sierra · Apartamentos rurales en Palacio de Naviego, Cangas del Narcea (Asturias)', descripcion: 'Tres apartamentos rurales en una casa de piedra de pizarra de más de 250 años, con panera propia, en Palacio de Naviego (Cangas del Narcea, Asturias).', portada: true })}
<body>
<a class="saltar" href="#contenido">Saltar al contenido</a>
${ICONOS}
${SELLO}
${cabecera()}
<main id="contenido">
${portada()}
${casa()}
${apartamentos()}
${alrededor()}
${opiniones()}
${reserva()}
${llegar()}
  <section class="anio" id="anio" aria-label="El sol en la casa a lo largo del año">
    <div class="env">
${solAnio()}
    </div>
  </section>
</main>
${pie()}
${capas()}
${datos()}
<script src="${PREF}js/hora.js" defer></script>
<script src="${PREF}js/salir.js" defer></script>
<script src="${PREF}js/reserva.js" defer></script>
<script src="${PREF}js/main.js" defer></script>
</body>
</html>
`;

if (PRUEBA) {
  fs.writeFileSync(path.join(B, 'ref/prueba-grande.html'), index);
  console.log('ref/prueba-grande.html (composición grande, NO se publica)');
} else {
  fs.writeFileSync(path.join(B, 'index.html'), index);
  console.log(`index.html (${(index.length / 1024).toFixed(0)} KB)`);
  legales();
  execFileSync(process.execPath, [path.join(B, 'versionar.mjs')], { stdio: 'inherit' });
}

/* ---------- las cuatro legales (textos de ../../scripts/legales.mjs, adaptados a esta versión) ---------- */
function legales() {
  const T = D.titular, LG = D.lugar;
  const MARCADO = '<span class="hueco-txt">(tomado de su aviso legal de 2021, por confirmar)</span>';
  const TITULAR = `<dl class="legal__datos">
  <dt>Titular</dt><dd>${T.nombre} ${MARCADO}</dd>
  <dt>NIF</dt><dd>${T.nif} ${MARCADO}</dd>
  <dt>Domicilio</dt><dd>${LG.calle}, ${LG.cp} ${LG.municipio} (${LG.provincia})</dd>
  <dt>Nombre comercial</dt><dd>${D.nombre}</dd>
  <dt>Teléfono</dt><dd>${TEL}</dd>
  <dt>Correo</dt><dd>${CORREO}</dd>
  <dt>Registro de turismo</dt><dd><span class="hueco-txt">por confirmar</span></dd>
</dl>
<p class="aviso">PENDIENTE: el titular y el NIF son los que publica su aviso legal (actualizado el 07/06/2021); el número de registro de turismo no consta. Esta web es una propuesta que nadie ha encargado todavía: hay que confirmarlo todo con la casa antes de publicar.</p>`;
  const P = {
    'aviso-legal': ['Aviso legal', `
<p>En cumplimiento del artículo 10 de la Ley 34/2002, de Servicios de la Sociedad de la Información y de Comercio Electrónico (LSSI-CE), estos son los datos del titular de esta web:</p>
${TITULAR}
<h2>Uso de la web</h2>
<p>Esta web informa sobre ${D.nombre}, tres apartamentos rurales en Palacio de Naviego (Cangas del Narcea, Asturias). La disponibilidad, los precios y las condiciones de cada estancia los confirma la casa en su motor de reservas, por teléfono, por WhatsApp o por correo.</p>
<p>El calendario de «Ver fechas» es una <b>demostración</b> de cómo funcionaría un motor de reservas: los días ocupados y los precios son de ejemplo, no reserva nada, no envía nada y no pide datos personales. «Reservar de verdad» lleva a la ficha de cada apartamento en la web de la casa. Los botones de WhatsApp y de correo solo abren tu aplicación con un mensaje ya escrito; lo envías tú si quieres.</p>
<h2>Propiedad intelectual</h2>
<p>Las fotos son las que la casa publica en su web; las de dentro llevan un retoque de color común. La foto de la portada es de día: el cielo, el color de la luz según la hora y las ventanas encendidas de la noche se calculan y se dibujan en tu navegador sobre esa foto, con el sol real de Naviego.</p>
<p class="aviso">PENDIENTE: confirmar con la casa el uso de sus fotos y pedirle las originales, a más tamaño.</p>
<p>Las carreteras, los pueblos y las rutas son de OpenStreetMap (© colaboradores de OpenStreetMap, ODbL, <a href="https://www.openstreetmap.org/copyright">openstreetmap.org/copyright</a>), con el enrutador OSRM. La casa está situada sobre la cartografía del Catastro (Dirección General del Catastro) y el perfil del monte sale del modelo digital del terreno del IGN (CC BY 4.0).</p>
<p>Las letras Big Shoulders Display y Rethink Sans se usan con su licencia libre (SIL Open Font License) y van alojadas en esta misma web. Los iconos son de Phosphor (licencia MIT).</p>
<h2>Enlaces</h2>
<p>Los enlaces a la web de la casa, a Google Maps, a WhatsApp y al restaurante se abren en otra pestaña y llevan a servicios que no dependen de esta web.</p>`],
    privacidad: ['Política de privacidad', `
<h2>Quién es el responsable</h2>
${TITULAR}
<h2>Qué datos se tratan</h2>
<p>Esta web no tiene formularios, no pide datos personales y no los guarda. Si llamas, escribes por WhatsApp o por correo, o reservas en el motor de la web de la casa, los datos que des (nombre, teléfono, correo, fechas) se usan solo para contestarte y, si reservas, para gestionar la estancia.</p>
<h2>Por qué y durante cuánto tiempo</h2>
<p>Para atender tu consulta o tu reserva (base legal: tu petición y, si reservas, el contrato). Se guardan mientras dure la relación y lo que obligue la ley.</p>
<h2>Con quién se comparten</h2>
<p>Con nadie, salvo lo que obliga la ley (el registro de viajeros). Si escribes por WhatsApp, ese servicio es de Meta y tiene su propia política.</p>
<h2>Tus derechos</h2>
<p>Puedes pedir el acceso, la rectificación, la supresión, la oposición, la limitación o la portabilidad de tus datos escribiendo a ${CORREO} o llamando al ${TEL}. Si crees que no se han respetado, puedes reclamar ante la Agencia Española de Protección de Datos (<a href="https://www.aepd.es">aepd.es</a>).</p>
<h2>Lo que guarda esta web en tu navegador</h2>
<p>Una sola cosa: <code>sierra-b-cookies</code> en el almacenamiento local, para recordar que ya has visto el aviso de cookies. La hora que elijas en la portada no se guarda. Más detalles en <a href="cookies.html">cookies</a>.</p>
<p class="aviso">PENDIENTE: revisar con la casa (y con quien lleve su protección de datos) antes de publicar.</p>`],
    cookies: ['Política de cookies', `
<p>Esta web no usa cookies propias de análisis ni de publicidad.</p>
<h2>Lo que se guarda en tu navegador</h2>
<ul>
  <li><b>sierra-b-cookies</b> (almacenamiento local): recuerda que has visto el aviso, para no enseñártelo en cada visita. Es técnica y no caduca sola; puedes borrarla desde tu navegador.</li>
</ul>
<h2>Servicios de terceros</h2>
<ul>
  <li><b>Google Maps</b>: el mapa de «Cómo llegar» solo se carga si pulsas «Ver el mapa». A partir de ese momento, Google puede poner sus cookies.</li>
  <li><b>La web de la casa, las rutas de Google Maps, WhatsApp y el restaurante</b>: los enlaces abren esos servicios en otra pestaña; hasta que los pulsas, no se carga nada suyo.</li>
</ul>
<h2>La hora, las letras y el calendario</h2>
<p>La luz de la portada según la hora, las letras, la pieza «Si sales ahora» y el calendario se sirven desde esta misma web y se calculan en tu navegador: no ponen cookies ni piden nada a otros servicios.</p>
<p>Puedes volver a ver el aviso desde «Preferencias de cookies», en el pie de la página.</p>`],
    accesibilidad: ['Declaración de accesibilidad', `
<p>El titular se compromete a que esta web sea accesible conforme a la norma UNE-EN 301 549 (nivel AA de las WCAG 2.1).</p>
<h2>Situación de cumplimiento</h2>
<p class="aviso">PENDIENTE: completar tras la revisión de accesibilidad previa a la publicación.</p>
<p>La web se ha construido para poder usarse entera con el teclado y con lector de pantalla: contrastes de al menos 4,5:1 en el texto (comprobados con los colores de las cuatro horas del día), foco visible, textos alternativos en las fotos, el mando de la hora con un deslizador y botones, la pieza «Si sales ahora» con su tabla, el calendario con flechas, y animaciones que se quitan si tu sistema pide reducir el movimiento (entonces la portada sale de día, quieta y completa).</p>
<h2>Contenido de terceros</h2>
<p>El mapa de Google y el motor de reservas de la web de la casa no dependen de esta web: su accesibilidad es la de sus servicios.</p>
<h2>Contacto</h2>
<p>Si encuentras una barrera, llama al ${TEL} o escribe a ${CORREO}. Te daremos la información en un formato accesible.</p>`],
  };
  for (const [nombre, [titulo, cuerpo]] of Object.entries(P)) {
    const html = `${cabeza({ titulo: `${titulo} · Apartamentos Sierra`, descripcion: `${titulo} de Apartamentos Sierra (Palacio de Naviego, Cangas del Narcea).` })}
<body class="pag-legal">
${SELLO}
<header class="legal-cab">
  <div class="env">
    ${marca()}
    <a class="volver" href="./">Volver a la portada</a>
  </div>
</header>
<main class="legal">
  <div class="env">
    <h1>${titulo}</h1>
${cuerpo}
  </div>
</main>
<footer class="legal-pie">
  <div class="env">
    <a href="aviso-legal.html">Aviso legal</a>
    <a href="privacidad.html">Privacidad</a>
    <a href="cookies.html">Cookies</a>
    <a href="accesibilidad.html">Accesibilidad</a>
    <a href="../">Ver las demás versiones</a>
  </div>
</footer>
</body>
</html>
`;
    fs.writeFileSync(path.join(B, `${nombre}.html`), html);
    console.log(`${nombre}.html`);
  }
}
