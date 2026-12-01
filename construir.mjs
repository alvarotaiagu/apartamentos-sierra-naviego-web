/* Genera las páginas a partir de sus fuentes *.src.html (arquitectura de ../valles-del-narcea-bimeda-web):
   1. <!--parte:partes/archivo--> → el contenido de ese archivo (si falta, un comentario y la web sigue).
   2. Una sola fuente de datos del negocio: data/sierra.json (de ref/DATOS-SIERRA.md).
   3. La casa: data/lugar-casa.json (Lugar 3D); si aún no existe, data/casa-provisional.json (mismo esquema). El 3D:
      data/lugar-ruta.json (si existe, sus cifras y sus hitos en la cabecera y el respaldo de «La vuelta por Villajur»).
   4. El muro de lajas: data/lajas.json y img/muro/muro.json (scripts/lajas.py); los adornos: data/adornos.json.
   5. «Alrededor»: data/distancias.json (OSRM desde la casa; scripts/distancias-rutas.mjs).
   6. <img data-foto="nombre" ...> → <picture> WebP + JPG en los anchos de img/fotos/fotos.json (nunca se amplía).
   7. Los <link>/<script> propios que no existen se quitan con un aviso, SALVO los de Lugar 3D (css/lugar.css,
      js/lugar.js): se dejan siempre, para que en cuanto existan se carguen sin reconstruir.
   8. Ejecuta versionar.mjs (?v=<huella> en CSS y JS).
   Se edita SIEMPRE el *.src.html (o la parte); el .html generado se sobrescribe. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const existe = (f) => fs.existsSync(path.join(RAIZ, f));
const leerJson = (f) => JSON.parse(fs.readFileSync(path.join(RAIZ, f), 'utf8'));
const leerSi = (f) => (existe(f) ? leerJson(f) : null);
const D = leerJson('data/sierra.json');
const FOTOS = new Map(leerJson('img/fotos/fotos.json').map((f) => [f.nombre, f]));
const LAJAS = leerJson('data/lajas.json');
const MURO = leerJson('img/muro/muro.json');
const ADORNOS = leerJson('data/adornos.json');
const CASA = leerSi('data/lugar-casa.json') || leerSi('data/casa-provisional.json');
if (!existe('data/lugar-casa.json')) console.warn('  (aún no está data/lugar-casa.json, de Lugar 3D: se usa el provisional)');
const RUTA = leerSi('data/lugar-ruta.json');
const DIST = leerSi('data/distancias.json');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const ico = (n, t = 24) => `<svg class="ico" width="${t}" height="${t}" aria-hidden="true" focusable="false"><use href="#i-${n}" width="${t}" height="${t}"/></svg>`;
const kmTxt = (v) => (v < 30 ? (Math.round(v * 10) / 10).toFixed(1).replace('.', ',').replace(/,0$/, '') : String(Math.round(v)));
const tiempoTxt = (m) => (m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min` : `${m} min`);
const miles = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const C = D.contacto;
const TEL = `<a class="cifra" href="tel:${C.telefono.tel}">${C.telefono.texto}</a>`;
const CORREO = `<a href="mailto:${C.correo}">${C.correo}</a>`;
const WA = (texto) => `https://wa.me/${C.whatsapp}${texto ? '?text=' + encodeURIComponent(texto) : ''}`;
// el único adorno de la web: la laja. Una hilada corta separa las secciones (Cantería; en la Sobria no está).
const hilada = () => '<svg class="hilada" viewBox="-2 -2 ' + (ADORNOS.hilada.w + 4) + ' ' + (ADORNOS.hilada.h + 4) + '" aria-hidden="true" focusable="false"><use href="#laja-hilada"/></svg>';

/* ---------- fotos ---------- */
function picture(atrs) {
  const nombre = /data-foto="([^"]+)"/.exec(atrs)[1];
  const f = FOTOS.get(nombre);
  if (!f) throw new Error('Foto desconocida: ' + nombre);
  const set = (ext) => f.anchos.map((w) => `img/fotos/${nombre}-${w}.${ext} ${w}w`).join(', ');
  const sizes = (/\bsizes="([^"]+)"/.exec(atrs) || [, '100vw'])[1];
  let resto = atrs.replace(/\s*data-foto="[^"]+"/, '').replace(/\s*\bsizes="[^"]+"/, '');
  if (!/\bloading=/.test(resto)) resto += ' loading="lazy"';
  if (!/\bdecoding=/.test(resto)) resto += ' decoding="async"';
  return `<picture data-foto="${nombre}"><source type="image/webp" srcset="${set('webp')}" sizes="${sizes}"><img src="img/fotos/${nombre}-${f.anchos[0]}.jpg" srcset="${set('jpg')}" sizes="${sizes}" width="${f.ancho}" height="${f.alto}"${resto}></picture>`;
}

/* ---------- los adornos: la hilada, las tres lajas del menú y la laja del sello (scripts/lajas.py → data/adornos.json) ---------- */
function simbolos() {
  const A = ADORNOS;
  const tonos = ['#6D6A65', '#5B646A', '#786E63', '#635F5B', '#6F675F'];
  return `<!-- La laja, único adorno de la web (scripts/lajas.py → data/adornos.json). -->
<svg class="sprite" width="0" height="0" aria-hidden="true" focusable="false">
<symbol id="laja-hilada" viewBox="-2 -2 ${A.hilada.w + 4} ${A.hilada.h + 4}">${A.hilada.lajas.map((d, i) => `<path d="${d}" fill="${tonos[i % tonos.length]}"/>`).join('')}</symbol>
<symbol id="laja-menu" viewBox="-1 0 46 40">${A.menu.lajas.map((d) => `<path d="${d}"/>`).join('')}</symbol>
<symbol id="laja-sello" viewBox="-4 -4 208 72" preserveAspectRatio="none"><path d="${A.sello.laja}"/></symbol>
</svg>`;
}
// el cargador para el 3D de Lugar: tres lajas que se apilan (CSS en base.css; se puede copiar tal cual)
const cargador = () => `<svg class="lajas-cargador" viewBox="-1 0 46 40" aria-hidden="true" focusable="false">${ADORNOS.menu.lajas.slice().reverse().map((d, i) => `<path class="lajas-cargador__l${i + 1}" d="${d}"/>`).join('')}</svg>`;

/* ---------- 1. la portada: el muro ya asentado (imagen, el respaldo y el LCP) ---------- */
function muroPicture(clase, extra, sizesAncho, sizesAlto) {
  const fuentes = (nombre, ext) => MURO[nombre].anchos.filter((w) => ext === 'webp' || existe(`img/muro/muro-${nombre}-${w}.png`))
    .map((w) => `img/muro/muro-${nombre}-${w}.${ext} ${Math.round(MURO[nombre].w * w / MURO[nombre].anchos.at(-1))}w`).join(', ');
  const png = (n) => `img/muro/muro-${n}-${MURO[n].anchos[1]}.png`;
  const W = Math.round(MURO.ancho.w * MURO.ancho.anchos[1] / MURO.ancho.anchos.at(-1)), H = Math.round(MURO.ancho.h * MURO.ancho.anchos[1] / MURO.ancho.anchos.at(-1));
  return `<picture>
          <source media="(max-width: 699px)" type="image/webp" srcset="${fuentes('alto', 'webp')}" sizes="${sizesAlto}">
          <source media="(max-width: 699px)" type="image/png" srcset="${png('alto')}">
          <source type="image/webp" srcset="${fuentes('ancho', 'webp')}" sizes="${sizesAncho}">
          <img class="${clase}" src="${png('ancho')}" width="${W}" height="${H}" alt="Sierra"${extra}>
        </picture>`;
}
const muro = () => `<h1 class="muro" id="t-portada" style="--m-ancho:${MURO.ancho.margen_rel};--m-alto:${MURO.alto.margen_rel};--ar-ancho:${(MURO.ancho.w / MURO.ancho.h).toFixed(5)};--ar-alto:${(MURO.alto.w / MURO.alto.h).toFixed(5)}"><span class="vh">Apartamentos </span>${muroPicture('muro__img', ' fetchpriority="high" decoding="async"', 'min(1240px, 94vw)', '92vw')}</h1>`;
const muroPie = () => muroPicture('pie__muro-img', ' loading="lazy" decoding="async"', 'min(1100px, 90vw)', '90vw').replace('alt="Sierra"', 'alt="Sierra, con sus lajas ya asentadas"');

/* ---------- 2. la casa ---------- */
const casa = () => `    <div class="env casa__in">
      <figure class="casa__noche"><img data-foto="noche" alt="La casa de noche: la fachada de piedra de pizarra con la puerta de madera iluminada por dos faroles, el tejado de losa, el jardín y los árboles alrededor" sizes="(max-width: 899px) 92vw, min(1200px, 86vw)"><figcaption>La casa de noche, con el jardín delante.</figcaption></figure>
      <div class="casa__texto">
        ${hilada()}
        <h2 class="sec-tit" id="t-casa">Una casa de pizarra con más de 250 años</h2>
        <blockquote class="casa__cita"><p>«He nacido en esta casa, la que hoy son los apartamentos Sierra, en la que han vivido mis padres, los padres de mis padres y los padres de ellos.»</p><footer>Ángela, la dueña</footer></blockquote>
        <p class="casa__p">Fue casa de labranza hasta que Ángela la convirtió en turismo rural, respetando lo que pudo el encanto de un hogar de más de 250 años: muros de lajas a hueso, tejado de losa, vigas y carpinterías de castaño y el patio enlosado de pizarra.</p>
      </div>
      <figure class="casa__panera"><img data-foto="panera" alt="La panera de la casa: de madera, con su corredor y su tejado de losa, sobre pegollos de piedra, con la escalera de piedra y el patio enlosado de pizarra" sizes="(max-width: 899px) 92vw, 46vw"><figcaption>La panera, sobre sus pegollos de piedra.</figcaption></figure>
      <ul class="casa__lista" aria-label="Lo que tiene la casa">
        <li>${ico('panera', 30)}<b>Panera propia</b><small>de madera, con corredor, sobre pegollos de piedra</small></li>
        <li>${ico('jardin', 30)}<b>Jardín común</b><small>con césped, un caminito de lajas, tumbonas y frutales</small></li>
        <li>${ico('infantil', 30)}<b>Zona infantil</b><small>en el jardín</small></li>
        <li>${ico('coche', 30)}<b>Aparcamiento</b><small>en la casa</small></li>
        <li>${ico('lavadora', 30)}<b>Lavadora común</b><small>para los tres apartamentos</small></li>
      </ul>
      <figure class="casa__puerta"><img data-foto="puerta" alt="La puerta de la casa: dos hojas de madera oscura en el muro de lajas, entre dos faroles, con una ventana de madera y flores a la derecha y el patio enlosado delante" sizes="(max-width: 899px) 60vw, 26vw"></figure>
      <figure class="casa__jardin"><img data-foto="jardin" alt="La casa desde el jardín: el muro de piedra, el tejado de losa, el césped con un caminito de lajas y dos tumbonas de madera" sizes="(max-width: 899px) 60vw, 22vw"></figure>
    </div>`;

/* ---------- 3. los tres apartamentos ---------- */
const ALT = {
  'era-cama': 'La Era: la cama de 180 con colcha verde y blanca bajo las vigas de castaño, un velux en el techo abuhardillado y una ventana pequeña con un asiento rojo',
  'era-velux': 'La Era: el rincón de lectura bajo un velux, con un sillón de mimbre, las vigas del techo y la televisión sobre un mueble de madera',
  'era-banera': 'La Era: la bañera de patas, gris por fuera, junto a una pared de lajas de piedra y bajo una viga de castaño',
  'era-cocina': 'La Era: la cocina de madera bajo las vigas, con microondas y una mesa plegable con dos taburetes',
  'era-estudio': 'La Era: el estudio, con la cocina al fondo bajo un velux, una mesa alta, un sillón de mimbre y la televisión',
  'era-arcon': 'La Era: la cama con manta naranja y un arcón a los pies, bajo las vigas, con la puerta y el baño al fondo',
  'parreiro-cama': 'El Parreiro: la cama de 135 con cabecero de forja, dos sillones, una mesita y la cocina al fondo junto a la ventana',
  'parreiro-sala': 'El Parreiro: el rincón de estar con dos sillones estampados, una mesita y un aparador de madera ante una pared naranja',
  'parreiro-ventana': 'El Parreiro: la ventana abierta al jardín verde, entre dos sillones, con la cocina de madera a la derecha',
  'parreiro-forja': 'El Parreiro: la cama de 135 con cabecero de forja y una manta de punto, una mesa de madera y cuadros pequeños',
  'parreiro-aparador': 'El Parreiro: la cama y, enfrente, el aparador de madera con la televisión, la pared naranja y un sillón',
  'parreiro-bano': 'El Parreiro: el baño con ducha de plato, azulejo oscuro y blanco, toallero y un lavabo sobre encimera de madera',
  'pradin-habitacion': 'El Pradín: la habitación con dos camas de 90 juntas, una pared de lajas de piedra con ventana y una lámpara de cristal',
  'pradin-sala': 'El Pradín: la sala con la cocina de madera a la izquierda, un sofá, una alfombra roja redonda y una pared de piedra con ventana',
  'pradin-cocina': 'El Pradín: la cocina de madera con microondas y campana, y el sofá con una manta junto a la pared de piedra',
  'pradin-ventana': 'El Pradín: una ventana de madera abierta en el muro de piedra, con geranios rojos, y una mesita con una revista',
  'pradin-bano': 'El Pradín: el lavabo blanco sobre encimera de madera con un espejo grande, toallero y secador',
  'pradin-camas': 'El Pradín: las dos camas juntas con colcha gris, dos mesillas, un radiador y la ventana con geranios en la pared de piedra',
};
const GALERIA = {
  era: [['era-cama', 'era-velux', 'era-banera'], ['era-cocina', 'era-estudio', 'era-arcon']],
  parreiro: [['parreiro-cama', 'parreiro-bano'], ['parreiro-sala', 'parreiro-ventana', 'parreiro-forja', 'parreiro-aparador']],
  pradin: [['pradin-habitacion', 'pradin-ventana', 'pradin-sala'], ['pradin-cocina', 'pradin-bano', 'pradin-camas']],
};
function apartamentos() {
  const fila = (fs) => `<div class="galeria__fila">${fs.map((n) => { const F = FOTOS.get(n); return `<button class="galeria__foto" type="button" data-visor="${n}" style="--a:${(F.ancho / F.alto).toFixed(3)}"><img data-foto="${n}" alt="${esc(ALT[n])}" sizes="(max-width: 899px) 46vw, 24vw"><span class="vh">Ampliar</span></button>`; }).join('')}</div>`;
  const ficha = (a) => {
    const g = GALERIA[a.id];
    return `      <article class="apto apto--${a.id}" id="apto-${a.id}" aria-labelledby="t-${a.id}">
        <header class="apto__cab">
          <h3 class="apto__nombre" id="t-${a.id}">${esc(a.nombre)}</h3>
          <p class="apto__origen">${esc(a.origen)}</p>
        </header>
        <dl class="apto__cifras">
          <div><dt>Superficie</dt><dd><span class="gorda">${a.m2}</span><span class="apto__ud">m²</span></dd></div>
          <div><dt>Plazas</dt><dd><span class="gorda">${a.porConfirmar ? '3' : a.plazas}</span><span class="apto__ud">${a.porConfirmar ? 'como mucho <em class="hueco-txt">(por confirmar)</em>' : 'personas'}</span></dd></div>
          <div><dt>Cama</dt><dd><span class="gorda">${esc(a.camaCifra)}</span><span class="apto__ud">${esc(a.camaUnidad)}</span></dd></div>
          <div><dt>Baño</dt><dd><span class="gorda gorda--txt">${esc(a.banoCifra)}</span><span class="apto__ud">${a.id === 'pradin' ? 'dentro de la habitación' : a.id === 'era' ? 'bañera clásica' : 'baño con ducha'}</span></dd></div>
        </dl>
        <p class="apto__rasgo">${esc(a.rasgo)}</p>
        <div class="galeria" role="group" aria-label="Fotos de ${esc(a.nombre)}">
          ${fila(g[0])}
          ${fila(g[1])}
        </div>
        <p class="apto__acc"><a class="btn btn--marca" href="#reservar" data-reservar="${a.id}">Ver fechas<span class="vh"> de ${esc(a.nombre)}</span></a><a class="btn btn--linea" href="${a.url}" target="_blank" rel="noopener">Reservar de verdad<span class="vh"> ${esc(a.nombre)} en su web (se abre en otra pestaña)</span>${ico('fuera', 18)}</a></p>
      </article>`;
  };
  const comun = [
    ['cocina', 'Cocina completa', 'microondas, nevera, congelador, vajilla, cubertería y utensilios'],
    ['calefaccion', 'Calefacción central', 'en los tres'],
    ['wifi', 'Wifi', 'gratis'],
    ['tele', 'Televisión', ''],
    ['ropero', 'Ropero', ''],
    ['aseo', 'Toallas y aseo', 'toallas, secador y productos de aseo'],
  ];
  return `    <div class="env aptos__in">
      ${hilada()}
      <h2 class="sec-tit" id="t-aptos">Tres apartamentos con el nombre de lo que fueron</h2>
      <p class="sec-sub">Cada parte de la finca tenía su oficio: la era, el pajar y el prado. Hoy son dos estudios para dos personas y un apartamento con habitación aparte.</p>
      <div class="aptos__cuerpo">
        <nav class="aptos__indice" aria-label="Los tres apartamentos">
          <ol>
${D.apartamentos.map((a) => `            <li><a href="#apto-${a.id}" data-apto="${a.id}"><svg class="aptos__laja" viewBox="-1 0 46 14" aria-hidden="true" focusable="false"><path d="${ADORNOS.menu.lajas[0]}"/></svg>${esc(a.nombre)}<small>${a.m2} m² · ${a.porConfirmar ? 'hasta 3' : a.plazas} plazas</small></a></li>`).join('\n')}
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
${comun.map(([i, t, s]) => `          <li>${ico(i, 32)}<b>${t}</b>${s ? `<small>${s}</small>` : ''}</li>`).join('\n')}
        </ul>
        <p class="fino">Lo de fuera es común: jardín, zona infantil, aparcamiento y lavadora. Las fotos son las de su web; las de dentro llevan un retoque suave y común de color para que se vean como lo que son, tres apartamentos de la misma casa.</p>
      </div>
    </div>`;
}

/* ---------- 4. la vuelta por Villajur (#lugar): solo la cabecera y el respaldo; el 3D es de Lugar ---------- */
function lugarCab() {
  const cifras = RUTA ? ` <span class="lugar__cifras">Son <span class="cifra">${kmTxt(RUTA.largo_m / 1000)} km</span> y <span class="cifra">${miles(RUTA.desnivel_m)} m</span> de desnivel.</span>` : '';
  return `    <div class="env lugar__cab">
      ${hilada()}
      <h2 class="sec-tit" id="t-lugar">La vuelta por Villajur</h2>
      <p class="sec-sub">La ruta circular que propone su web («hacia el Camino Real que une las aldeas, cogiendo el Paseo de Villajur»), a pie desde la puerta: el antiguo molino de maquila de Villajur (hoy centro de alevinaje de trucha), la iglesia parroquial y, por el monte, de vuelta a casa.${cifras}</p>
    </div>`;
}
function lugarRespaldo() {
  const dist = (m) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${kmTxt(m / 1000)} km`);
  const hitos = RUTA && RUTA.hitos && RUTA.hitos.length ? RUTA.hitos.map((h) => [h.tipo === 'casa' ? 'Sale de casa' : h.tipo === 'llegada' ? 'De vuelta en casa' : h.nombre, h.tipo === 'casa' ? '' : dist(h.m)]) : [
    ['La casa, en Palacio de Naviego', ''], ['El Camino Real, que une las aldeas', ''], ['El Paseo de Villajur', ''],
    ['La iglesia parroquial', ''], ['El antiguo molino de maquila de Villajur, hoy centro de alevinaje de trucha de alta montaña', ''], ['Por el monte, de vuelta a casa', ''],
  ];
  return `      <div class="lugar__respaldo env">
        <ol class="vuelta" aria-label="La vuelta por Villajur, paso a paso">
${hitos.map(([n, m]) => `          <li><span class="vuelta__laja" aria-hidden="true"></span><b>${esc(n)}</b>${m ? `<span class="cifra">${m}</span>` : ''}</li>`).join('\n')}
        </ol>
        <p class="fino">${RUTA ? 'Los puntos del camino, con lo andado desde casa (trazado de Lugar 3D sobre el IGN y OpenStreetMap; ver LUGAR.md).' : 'El recorrido, como lo cuenta su web.'}</p>
      </div>`;
}

/* ---------- 5. alrededor ---------- */
function alrededor() {
  if (!DIST) return '    <div class="env"><h2 class="sec-tit" id="t-alrededor">Alrededor</h2><p class="fino">Las distancias están por confirmar.</p></div>';
  const fecha = new Date(DIST.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
  const ids = DIST.orden.slice().sort((a, b) => DIST.sitios[a].minutos - DIST.sitios[b].minutos || DIST.sitios[a].km - DIST.sitios[b].km);
  const filas = ids.map((id) => { const s = DIST.sitios[id]; return `              <tr data-sitio="${id}"><th scope="row">${esc(s.nombre)}<small>${esc(s.tipo)}</small></th><td class="cifra">${tiempoTxt(s.minutos)}</td><td class="cifra">${kmTxt(s.km)} km</td><td>${esc(s.carreteras.slice(0, 3).join(', ') || 'Pista y caminos del concejo')}</td></tr>`; }).join('\n');
  return `    <div class="env">
      ${hilada()}
      <h2 class="sec-tit" id="t-alrededor">Alrededor, laja a laja</h2>
      <p class="sec-sub">Cada laja es un sitio, y su largo, los minutos en coche desde la puerta de casa. Arrástrala, recórrela con la rueda o con las flechas.</p>
      <div class="alrededor__modulo" data-modulo="alrededor">
        <div class="tabla-caja alrededor__tabla" role="group" aria-label="Tabla: a cuánto queda cada sitio">
          <table class="tabla">
            <caption class="vh">Minutos y kilómetros en coche desde la casa</caption>
            <thead><tr><th scope="col">Sitio</th><th scope="col">En coche</th><th scope="col">Distancia</th><th scope="col">Por</th></tr></thead>
            <tbody>
${filas}
            </tbody>
          </table>
        </div>
      </div>
      <p class="fino">Rutas de OSRM sobre OpenStreetMap, calculadas el ${fecha} desde la casa: tiempos sin tráfico ni paradas, orientativos (en carreteras de montaña, cuenta con algo más).</p>
    </div>`;
}

/* ---------- 6. lo que dicen ---------- */
function opiniones() {
  const [primera, ...resto] = D.opiniones;
  const firma = (o) => `<footer>${esc(o.firma)}${o.de ? `<span>, ${esc(o.de)}</span>` : ''}</footer>`;
  return `    <div class="env opiniones__in">
      ${hilada()}
      <h2 class="sec-tit" id="t-opiniones">Lo que dicen</h2>
      <blockquote class="opiniones__grande"><p>«${esc(primera.cita)}»</p>${firma(primera)}</blockquote>
      <div class="opiniones__resto">
${resto.map((o) => `        <blockquote class="opinion"><p>«${esc(o.cita)}»</p>${firma(o)}</blockquote>`).join('\n')}
      </div>
      <p class="fino">Frases de las cartas que sus huéspedes le escriben a Ángela, tal como las publica su web, con su firma.</p>
    </div>`;
}

/* ---------- 7. reservar ---------- */
const reserva = () => `    <div class="env">
      ${hilada()}
      <h2 class="sec-tit" id="t-reservar">Ver fechas</h2>
      <p class="demo" role="note">${ico('info', 22)}<span><b>Demostración:</b> así funcionaría su motor de reservas; no envía nada. Los días ocupados y los precios son de ejemplo.</span></p>
      <div class="sim" data-modulo="reserva">
        <div class="sim__respaldo">
          <p>Para reservar, cada apartamento tiene su ficha en la web de la casa, y Ángela atiende por teléfono, WhatsApp y correo.</p>
          <ul class="sim__fichas">
${D.apartamentos.map((a) => `            <li><a href="${a.url}" target="_blank" rel="noopener">Reservar ${esc(a.nombre)} de verdad<span class="vh"> (se abre en otra pestaña)</span></a></li>`).join('\n')}
          </ul>
          <p class="sim__otra">${TEL} · <a href="${WA('Hola, quería preguntar por los apartamentos.')}" target="_blank" rel="noopener">WhatsApp</a> · ${CORREO}</p>
        </div>
      </div>
    </div>`;

/* ---------- 8. cómo llegar y contacto ---------- */
function contacto() {
  const L = DIST ? DIST.llegar : {};
  const ruta = (desde, s, texto) => `          <div class="llegar__ruta"><dt>Desde ${desde}</dt><dd>${s ? `<span class="llegar__t gorda">${tiempoTxt(s.minutos)}</span><span class="llegar__km cifra">${kmTxt(s.km)} km</span>` : ''}<p>${texto}</p></dd></div>`;
  const q = `${CASA.lat},${CASA.lon} (${D.nombre}, ${D.lugar.pueblo})`;
  const gps = `${CASA.lat.toFixed(6)}, ${CASA.lon.toFixed(6)}`;
  return `    <div class="env contacto__in">
      <div class="contacto__texto">
        ${hilada()}
        <h2 class="sec-tit" id="t-contacto">Cómo llegar</h2>
        <p class="contacto__dir">${esc(D.lugar.calle)}<br>${esc(D.lugar.cp)} ${esc(D.lugar.municipio)}, ${esc(D.lugar.provincia)}</p>
        <dl class="llegar">
${ruta('Oviedo', L.oviedo, 'Por la A-63, la N-634 y la AS-15 hasta Cangas del Narcea; allí, la AS-213 valle del Naviego arriba.')}
${ruta('León, por Villablino', L.leon, 'Un kilómetro después de Villablino, la LE-497 hacia Cangas del Narcea (el puente queda a la izquierda, sin cruzarlo) y por el Puerto de Leitariegos.')}
${ruta('Galicia, por A Fonsagrada', L.fonsagrada, 'Por el Puerto del Palo. Hay otra opción con más kilómetros y mejor carretera: la autovía que llega a Ponferrada.')}
        </dl>
        <p class="fino">Tiempos y kilómetros de OSRM hasta la casa, sin tráfico ni paradas.</p>
      </div>
      <div class="contacto__lado">
        <div class="gps">
          <p class="gps__tit">Coordenadas para el GPS</p>
          <p class="gps__num cifra" id="gps-num">${gps}</p>
          <button class="btn btn--linea btn--peq" type="button" id="gps-copiar" data-copiar="${gps}" hidden>${ico('copiar', 18)}Copiar</button>
          <p class="fino">${existe('data/lugar-casa.json') ? 'Las de la casa en el Catastro. Las de su web caen en la casa de al lado.' : 'Las de su web, sin comprobar todavía.'}</p>
        </div>
        <ul class="contacto__medios">
          <li>${ico('tel', 26)}${TEL}<small>Teléfono</small></li>
          <li>${ico('whatsapp', 26)}<a href="${WA('Hola, quería preguntar por los apartamentos.')}" target="_blank" rel="noopener">WhatsApp<span class="vh"> (se abre en otra pestaña)</span></a><small>Al mismo número</small></li>
          <li>${ico('correo', 26)}${CORREO}<small>Correo</small></li>
        </ul>
        <div class="mapa" id="mapa" data-q="${esc(q)}">
          <button class="mapa__btn" type="button" id="mapa-btn">${ico('mapa', 34)}<b>Ver el mapa</b><small>Se carga Google Maps, que puede poner sus cookies.</small></button>
        </div>
        <figure class="contacto__senal"><img data-foto="senal" alt="El cartel de madera de Apartamentos Sierra, con letras verdes, cubierto de nieve" sizes="(max-width: 899px) 60vw, 20vw"><figcaption>El cartel de la casa, un día de nieve.</figcaption></figure>
      </div>
    </div>`;
}

function creditos() {
  return `    <div class="pie__creditos">
      <h2 class="pie__h">Fotos y datos</h2>
      <p>Fotos: las de la web de la casa; las de dentro llevan un retoque de color común. El nombre de piedra de la portada no es una foto: cada laja se dibuja con un material de pizarra generado por ordenador sobre la forma de las letras. Física: Matter.js (MIT). Rutas: OSRM sobre © colaboradores de OpenStreetMap (ODbL). La casa, situada sobre el Catastro. Iconos: Phosphor (MIT). Letras: Anybody y Onest (SIL OFL).</p>
    </div>`;
}

/* ---------- los datos que leen los módulos ---------- */
function datos() {
  const json = (id, o) => `<script type="application/json" id="${id}">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
  const juego = (j) => ({ w: Math.round(j.w), h: Math.round(j.h), cap: j.cap, suelos: j.suelos, hiladas: j.hiladas, letras: j.letras,
    lajas: j.lajas.map((l) => [Math.round(l.x), Math.round(l.y), Math.round(l.h), l.hilada, l.linea, l.s, ...l.p.flat().map((v) => Math.round(v))]) });
  const F = FOTOS.get('noche');
  const muroD = { juegos: { ancho: juego(LAJAS.ancho), alto: juego(LAJAS.alto) }, margen: { ancho: MURO.ancho.margen_rel, alto: MURO.alto.margen_rel },
    casa: { w: F.ancho, h: F.alto, anchos: F.anchos, base: 'img/fotos/noche-' }, matter: 'vendor/matter-0.20.0.min.js' };
  const dist = DIST ? { fecha: DIST.fecha, casa: { lat: CASA.lat, lon: CASA.lon }, orden: DIST.orden, sitios: Object.fromEntries(DIST.orden.map((id) => {
    const s = DIST.sitios[id];
    return [id, { nombre: s.nombre, tipo: s.tipo, lat: s.lat, lon: s.lon, km: s.km, minutos: s.minutos, carreteras: s.carreteras }];
  })) } : null;
  const res = { contacto: { tel: C.telefono.tel, telTxt: C.telefono.texto, correo: C.correo, whatsapp: C.whatsapp }, simulador: D.simulador,
    apartamentos: D.apartamentos.map((a) => ({ id: a.id, nombre: a.nombre, plazas: a.plazas, porConfirmar: a.porConfirmar, m2: a.m2, url: a.url })) };
  const visor = Object.fromEntries(Object.entries(GALERIA).map(([id, filas]) => [id, filas.flat().map((n) => { const F2 = FOTOS.get(n); return { n, w: F2.ancho, h: F2.alto, anchos: F2.anchos, alt: ALT[n] }; })]));
  return [json('datos-muro', muroD), dist ? json('datos-alrededor', dist) : '', json('datos-reserva', res), json('datos-visor', visor)].join('\n');
}

/* ---------- partes y ausentes ---------- */
const partes = (html, prof = 0) => html.replace(/<!--parte:([^\s>]+)\s*-->/g, (m, ruta) => {
  const f = path.join(RAIZ, ruta);
  if (!fs.existsSync(f)) { console.warn('  (falta ' + ruta + ')'); return `<!-- sin ${ruta} -->`; }
  if (prof > 3) throw new Error('Partes anidadas de más: ' + ruta);
  return partes(fs.readFileSync(f, 'utf8').trim(), prof + 1);
});
const DE_LUGAR = new Set(['css/lugar.css', 'js/lugar.js']);
const quitarAusentes = (html) => html
  .replace(/[ \t]*<link rel="stylesheet" href="(css\/[^"?]+)"[^>]*>\r?\n?/g, (m, r) => (DE_LUGAR.has(r) || existe(r) ? m : (console.warn('  (sin ' + r + ': se quita su <link>)'), '')))
  .replace(/[ \t]*<script src="(js\/[^"?]+)"[^>]*><\/script>\r?\n?/g, (m, r) => (DE_LUGAR.has(r) || existe(r) ? m : (console.warn('  (sin ' + r + ': se quita su <script>)'), '')));
for (const r of DE_LUGAR) if (!existe(r)) console.warn(`  (aún no está ${r}, de Lugar 3D: la etiqueta se queda y la página usa el respaldo)`);

const fuentes = fs.readdirSync(RAIZ).filter((f) => f.endsWith('.src.html'));
for (const src of fuentes) {
  let html = quitarAusentes(partes(fs.readFileSync(path.join(RAIZ, src), 'utf8')));
  const rep = (marca, fn) => { if (html.includes(marca)) html = html.split(marca).join(fn()); };
  rep('<!--simbolos-->', simbolos);
  rep('<!--muro-->', muro);
  rep('<!--muro-pie-->', muroPie);
  rep('<!--casa-->', casa);
  rep('<!--apartamentos-->', apartamentos);
  rep('<!--lugar-cab-->', lugarCab);
  rep('<!--lugar-respaldo-->', lugarRespaldo);
  rep('<!--alrededor-->', alrededor);
  rep('<!--opiniones-->', opiniones);
  rep('<!--reserva-->', reserva);
  rep('<!--contacto-->', contacto);
  rep('<!--creditos-->', creditos);
  rep('<!--cargador-->', cargador);
  rep('<!--marca-->', () => `<svg class="marca__lajas" viewBox="-1 0 46 40" aria-hidden="true" focusable="false"><use href="#laja-menu"/></svg><span class="marca__nombre">Apartamentos <b>Sierra</b></span>`);
  rep('<!--menu-contacto-->', () => `${TEL}<a href="${WA('')}" target="_blank" rel="noopener">WhatsApp</a>${CORREO}`);
  rep('<!--pie-donde-->', () => `${esc(D.lugar.calle)}<br>${esc(D.lugar.cp)} ${esc(D.lugar.municipio)}, ${esc(D.lugar.provincia)}`);
  rep('<!--pie-contacto-->', () => `${TEL}<br><a href="${WA('')}" target="_blank" rel="noopener">WhatsApp</a><br>${CORREO}`);
  rep('<!--pie-comer-->', () => `Dónde comer: el restaurante de la familia en Cangas, <a href="${D.restaurante.web}" target="_blank" rel="noopener">Casa del Río<span class="vh"> (se abre en otra pestaña)</span></a> <span class="hueco-txt">(relación por confirmar)</span>.`);
  rep('<!--pie-titular-->', () => `© <span id="anno">${new Date().getFullYear()}</span> ${esc(D.nombre)} · Registro de turismo: <span class="hueco-txt">por confirmar</span>`);
  rep('<!--datos-->', datos);
  html = html.replace(/<img\b([^>]*\bdata-foto="[^"]+"[^>]*)>/g, (m, a) => picture(a.replace(/\s*\/$/, '')));
  const destino = src.replace('.src.html', '.html');
  fs.writeFileSync(path.join(RAIZ, destino), html);
  console.log(`${src} → ${destino} (${(html.length / 1024).toFixed(0)} KB)`);
}
execFileSync(process.execPath, [path.join(RAIZ, 'versionar.mjs')], { stdio: 'inherit' });
