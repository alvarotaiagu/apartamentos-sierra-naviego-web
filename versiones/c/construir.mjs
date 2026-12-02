/* Versión C · «Cuaderno de Naviego»: genera index.html y las cuatro legales.
     node construir.mjs                         (desde versiones/c, o con la ruta)
     node construir.mjs --fotos ref/prueba/fotos.json --salida ref/prueba-portada.html --base ../
                                                (solo pruebas: la portada grande con un fichero de 2400 px que no se publica)
   Una sola fuente de datos, leída en la construcción y sin copiarla:
     ../../data/sierra.json (apartamentos, simulador, huéspedes, contacto, legales), ../../data/distancias.json (OSRM),
     ../../data/lugar-casa.json (la casa en el Catastro: GPS, mapa y rutas), y las fotos de esta versión: data/fotos.json
     (scripts/fotos.py). Ninguna ruta ni tamaño de foto está escrito a mano: todo sale de data/fotos.json.
   Al acabar ejecuta versionar.mjs (?v=<huella> en CSS y JS). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const C = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.join(C, '..', '..');
const args = process.argv.slice(2);
const opc = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const leer = (f) => fs.readFileSync(f, 'utf8');
const json = (f) => JSON.parse(leer(f));
const D = json(path.join(RAIZ, 'data/sierra.json'));
const DIST = json(path.join(RAIZ, 'data/distancias.json'));
const CASA = json(path.join(RAIZ, 'data/lugar-casa.json'));
const FOTOS_F = opc('--fotos', 'data/fotos.json');
const SALIDA = opc('--salida', null);
const BASE = opc('--base', null);
const CAT = json(path.join(C, FOTOS_F));
const F = new Map(CAT.fotos.map((f) => [f.nombre, f]));
const PORTADA = F.get(CAT.portada);
if (!PORTADA) throw new Error('La portada de data/fotos.json no existe: ' + CAT.portada);
const GRANDE = PORTADA.ancho >= 1920; // el hueco elástico: con 1920 px o más, la portada pasa a pantalla completa

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const ico = (n, t = 24) => `<svg class="ico" width="${t}" height="${t}" aria-hidden="true" focusable="false"><use href="#i-${n}" width="${t}" height="${t}"/></svg>`;
const kmTxt = (v) => (v < 30 ? (Math.round(v * 10) / 10).toFixed(1).replace('.', ',').replace(/,0$/, '') : String(Math.round(v)));
const tiempoTxt = (m) => (m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min` : `${m} min`);
const Ct = D.contacto;
const TEL = `<a href="tel:${Ct.telefono.tel}">${Ct.telefono.texto}</a>`;
const CORREO = `<a href="mailto:${Ct.correo}">${Ct.correo}</a>`;
const WA = (t) => `https://wa.me/${Ct.whatsapp}${t ? '?text=' + encodeURIComponent(t) : ''}`;
const APTO = Object.fromEntries(D.apartamentos.map((a) => [a.id, a]));
const NOMBRE_APTO = { era: 'La Era', parreiro: 'El Parreiro', pradin: 'El Pradín' };
const BLANDA = 0.6; // nitidez por debajo: foto blanda, solo en huecos pequeños (≤ la mitad de su tamaño)

/* Palabras de Ángela, literales de su web (ref/origen/paginas/: inicio y las fichas de cada apartamento). */
const ANGELA = {
  casa: 'He nacido en esta casa, la que hoy son los apartamentos Sierra, en la que han vivido mis padres, los padres de mis padres y los padres de ellos.',
  era: 'Cuando era pequeña desde la ventana de La Era me tiraba a forma de columpio, mi columpio particular, justo abajo me esperaba la hierba mullida.',
  parreiro: 'Mil historias y trabajo duro respiran en sus paredes.',
  pradin: 'En la época de mis abuelos se visitaba muy a menudo para tender la ropa, comer una manzana o simplemente ver el paisaje del valle en los pocos ratos de ocio que pudiesen tener.',
};

/* ---------- fotos: todo sale de data/fotos.json ---------- */
function pic(nombre, { sizes, eager = false, prioridad = false, clase = '' } = {}) {
  const f = F.get(nombre);
  if (!f) throw new Error('Foto desconocida: ' + nombre);
  const set = (e) => f.ficheros[e].map((x, i) => `${x} ${f.anchos[i]}w`).join(', ');
  return `<picture><source type="image/webp" srcset="${set('webp')}" sizes="${sizes}"><img${clase ? ` class="${clase}"` : ''} src="${f.ficheros.jpg.at(-1)}" srcset="${set('jpg')}" sizes="${sizes}" width="${f.ancho}" height="${f.alto}" alt="${esc(f.alt)}" data-foto="${nombre}"${eager ? '' : ' loading="lazy"'} decoding="async"${prioridad ? ' fetchpriority="high"' : ''}></picture>`;
}
const pie = (f, conApto = true) => `<figcaption>${conApto && f.apartamento ? `<b>${NOMBRE_APTO[f.apartamento]}</b> ` : ''}${esc(f.pie)}</figcaption>`;

/* Una fila de fotos a la MISMA altura. La altura de la fila nunca pasa de la de la foto más baja (ni de la mitad de una
   blanda, o de «tope»), así que ninguna se pinta más grande que sus píxeles: el ancho máximo de la fila es
   Σ(ancho/alto) × altoMax + huecos. Cada foto crece en proporción a su ancho/alto (flex), y por eso tienen todas el mismo alto.
   «desliza»: en el móvil, la fila se desliza de lado a una altura fija; «apila»: en el móvil, una debajo de otra. */
function fila(nombres, { movil = 'apila', tope = Infinity, conPie = true, visor = true, clase = '', vw = 92, altoMovil = 230, eager = false } = {}) {
  const fs_ = nombres.map((n) => { const f = F.get(n); if (!f) throw new Error('Foto desconocida: ' + n); return f; });
  if (fs_.length === 1) movil = 'apila'; // una sola foto no se desliza: en el móvil, a lo ancho (sin pasar de su tamaño)
  const r = fs_.map((f) => f.ancho / f.alto);
  const suma = r.reduce((a, b) => a + b, 0);
  const hmax = Math.floor(Math.min(tope, ...fs_.map((f) => (f.nitidez < BLANDA ? f.alto * 0.5 : f.alto))));
  const items = fs_.map((f, i) => {
    const anchoMax = Math.round(r[i] * hmax);
    const sizes = movil === 'desliza'
      ? `(max-width: 699px) ${Math.ceil(r[i] * altoMovil)}px, min(${anchoMax}px, ${Math.ceil((1.25 * vw * r[i]) / suma)}vw)`
      : `(max-width: 699px) min(${f.ancho}px, 100vw), min(${anchoMax}px, ${Math.ceil((1.25 * vw * r[i]) / suma)}vw)`; // con un 25 % de margen: el fichero elegido nunca queda por debajo de lo pintado
    const dentro = pic(f.nombre, { sizes, eager });
    const cuerpo = visor ? `<button class="foto__btn" type="button" data-visor="${f.nombre}" aria-label="Ver en grande: ${esc(f.pie)}${f.apartamento ? ' (' + NOMBRE_APTO[f.apartamento] + ')' : ''}">${dentro}</button>` : dentro;
    return `<figure class="foto${f.nitidez < BLANDA ? ' foto--blanda' : ''}" style="--r:${r[i].toFixed(4)};--w:${f.ancho}px">${cuerpo}${conPie ? pie(f) : ''}</figure>`;
  });
  return `<div class="fila fila--${movil}${clase ? ' ' + clase : ''}" style="--suma:${suma.toFixed(4)};--hmax:${hmax}px;--n:${fs_.length};--alto-movil:${altoMovil}px">${items.join('')}</div>`;
}
/* una foto sola, a su tamaño como mucho */
function sola(nombre, { sizes, clase = '', visor = true, conPie = true, eager = false, prioridad = false, conApto = true } = {}) {
  const f = F.get(nombre);
  const dentro = pic(nombre, { sizes: sizes || `min(${f.ancho}px, 92vw)`, eager, prioridad });
  const cuerpo = visor ? `<button class="foto__btn" type="button" data-visor="${nombre}" aria-label="Ver en grande: ${esc(f.pie)}">${dentro}</button>` : dentro;
  return `<figure class="foto foto--sola${clase ? ' ' + clase : ''}" style="--w:${f.ancho}px;--r:${(f.ancho / f.alto).toFixed(4)}">${cuerpo}${conPie ? pie(f, conApto) : ''}</figure>`;
}

/* ---------- 1. portada: la cabecera de la revista ---------- */
function portada() {
  const texto = `
    <div class="portada__texto">
      <p class="portada__lugar">${esc(D.lugar.pueblo)}, ${esc(D.lugar.municipio)} (${esc(D.lugar.provincia)})</p>
      <h1 class="portada__nombre" id="t-portada"><span class="portada__ap">Apartamentos</span> <span class="portada__si">Sierra</span></h1>
      <p class="portada__lema">${esc(D.lema)}.</p>
      <p class="portada__acc"><a class="btn btn--marca" href="#reservar">Ver fechas</a><a class="btn btn--linea" href="#apartamentos">Los tres apartamentos</a></p>
    </div>`;
  if (GRANDE) {
    // hueco elástico, composición GRANDE: la foto a lo ancho de la pantalla, bajo la cabecera (nunca más ancha que su fichero)
    return `  <section class="portada portada--grande" id="portada" aria-labelledby="t-portada" data-portada-ancho="${PORTADA.ancho}">${texto}
    <figure class="portada__plena foto" style="--w:${PORTADA.ancho}px">${pic(PORTADA.nombre, { sizes: `min(${PORTADA.ancho}px, 100vw)`, eager: true, prioridad: true, clase: 'portada__img' })}<figcaption>${esc(PORTADA.pie)}</figcaption></figure>
  </section>`;
  }
  // composición COMPUESTA (hoy: fotos de 567 a 800 px): la portada a su tamaño real y, debajo, dos más a la misma altura
  const otras = CAT.fotos.filter((f) => f.estancia === 'exteriores' && f.nombre !== PORTADA.nombre && f.nitidez >= 1 && !/panera|puerta|noche/.test(f.nombre)).slice(0, 2).map((f) => f.nombre);
  return `  <section class="portada portada--compuesta" id="portada" aria-labelledby="t-portada" data-portada-ancho="${PORTADA.ancho}">${texto}
    <div class="portada__fotos">
      <figure class="portada__lead foto" style="--w:${PORTADA.ancho}px;--r:${(PORTADA.ancho / PORTADA.alto).toFixed(4)}"><button class="foto__btn" type="button" data-visor="${PORTADA.nombre}" aria-label="Ver en grande: ${esc(PORTADA.pie)}">${pic(PORTADA.nombre, { sizes: `min(${PORTADA.ancho}px, 92vw)`, eager: true, prioridad: true, clase: 'portada__img' })}</button><figcaption>${esc(PORTADA.pie)}, con el caminito de lajas.</figcaption></figure>
      ${fila(otras, { movil: 'desliza', conPie: false, vw: 52, altoMovil: 150, eager: true, clase: 'portada__par' })}
    </div>
  </section>`;
}

/* ---------- 2. la casa: artículo y ficha ---------- */
function casa() {
  const m2 = D.apartamentos.reduce((s, a) => s + a.m2, 0);
  const items = [
    ['panera', 'Panera propia', 'de madera, con corredor, sobre pegollos de piedra con muela'],
    ['jardin', 'Jardín común', 'césped, un caminito de lajas, tumbonas de madera y frutales'],
    ['infantil', 'Zona infantil', 'en el jardín, a la vista de la casa'],
    ['coche', 'Aparcamiento', 'en la propia casa'],
    ['lavadora', 'Lavadora común', 'para los tres apartamentos'],
  ];
  return `  <section class="casa" id="casa" aria-labelledby="t-casa">
    <div class="env casa__in">
      <header class="casa__cab aparece">
        <h2 class="sec-tit" id="t-casa">Una casa de pizarra con más de 250 años</h2>
        <p class="entradilla">Muros de lajas a hueso, tejado de losa, vigas y carpinterías de castaño y un patio enlosado de pizarra, en el valle de Naviego.</p>
      </header>
      <div class="casa__articulo aparece">
        <p class="capitular">Ángela nació en esta casa, y así lo cuenta: «${esc(ANGELA.casa)}»</p>
        <p>La casa se dedicó a la labranza hasta que ella la convirtió en turismo rural, respetando todo lo que pudo «el encanto de un hogar con más de 250 años de historia». En el patio sigue la panera de madera, sobre sus pegollos de piedra; alrededor, el jardín con su caminito de lajas, los frutales y el prado.</p>
      </div>
      <aside class="ficha aparece" aria-labelledby="t-ficha">
        <h3 class="ficha__tit" id="t-ficha">La casa, en la mano</h3>
        <dl class="ficha__cifras">
          <div><dt>apartamentos</dt><dd class="cifra-g">${D.apartamentos.length}</dd></div>
          <div><dt>m² entre los tres (${D.apartamentos.map((a) => a.m2).join(', ').replace(/, (\d+)$/, ' y $1')})</dt><dd class="cifra-g">${m2}</dd></div>
          <div><dt>años de historia, y más</dt><dd class="cifra-g">250</dd></div>
        </dl>
        <ul class="ficha__lista">
${items.map(([i, t, s]) => `          <li>${ico(i, 34)}<b>${t}</b><span>${s}</span></li>`).join('\n')}
        </ul>
      </aside>
      ${fila(['panera', 'puerta'], { movil: 'apila', clase: 'casa__par aparece', vw: 92 })}
      ${sola('noche', { clase: 'casa__noche aparece', sizes: `(max-width: 699px) min(1200px, 100vw), min(${F.get('noche').ancho}px, 92vw)`, conApto: false })}
    </div>
  </section>`;
}

/* ---------- 3. los tres capítulos (en horizontal con JS; sin JS, uno debajo de otro) ---------- */
const ROMANO = ['I', 'II', 'III'];
const BANO = { era: ['Bañera', 'de patas, clásica'], parreiro: ['Ducha', 'baño aparte'], pradin: ['Bañera', 'dentro de la habitación'] };
const COMPO = {
  era: { fotos: ['era-cama', 'era-bano'], vw: 52 },
  parreiro: { fotos: ['parreiro-cama', 'parreiro-armario'], vw: 60 },
  pradin: { fotos: ['pradin-habitacion', 'pradin-sala', 'pradin-camas'], vw: 92, tope: 240 },
};
function capitulo(a, i) {
  const cifras = `<dl class="cap__cifras">
          <div><dt>superficie</dt><dd><span class="cifra-g">${a.m2}</span> m²</dd></div>
          <div><dt>plazas</dt><dd><span class="cifra-g">${a.porConfirmar ? '3' : a.plazas}</span>${a.porConfirmar ? ' como mucho <small class="hueco-txt">(por confirmar)</small>' : ' personas'}</dd></div>
          <div><dt>cama</dt><dd><span class="cifra-g">${esc(a.camaCifra)}</span> ${esc(a.camaUnidad)}</dd></div>
          <div><dt>baño</dt><dd><span class="cifra-g cifra-g--txt">${BANO[a.id][0]}</span> ${BANO[a.id][1]}</dd></div>
        </dl>`;
  const acc = `<p class="cap__acc"><a class="btn btn--marca" href="#reservar" data-reservar="${a.id}">Ver fechas<span class="vh"> de ${esc(a.nombre)}</span></a><a class="btn btn--linea" href="${a.url}" target="_blank" rel="noopener">Reservar de verdad<span class="vh"> ${esc(a.nombre)} en su web (se abre en otra pestaña)</span>${ico('fuera', 18)}</a></p>`;
  const cab = `<header class="cap__cab">
          <p class="cap__num" aria-hidden="true">${ROMANO[i]}</p>
          <h3 class="cap__nombre" id="t-${a.id}"><span class="vh">${ROMANO[i]}. </span>${esc(a.nombre)}</h3>
          <p class="cap__origen">${esc(a.origen)}</p>
        </header>`;
  const cita = `<blockquote class="cap__cita"><p>«${esc(ANGELA[a.id])}»</p><footer>Ángela</footer></blockquote>`;
  const fotos = fila(COMPO[a.id].fotos, { movil: 'apila', vw: COMPO[a.id].vw, tope: COMPO[a.id].tope, clase: 'cap__fotos' });
  const rasgo = `<p class="cap__rasgo"><b>${esc(a.tipo)}.</b> ${esc(a.rasgo)}</p>`;
  return `      <article class="capitulo capitulo--${a.id}" id="apto-${a.id}" aria-labelledby="t-${a.id}" data-cap="${i}">
        <div class="cap__hoja">
        ${cab}
        ${fotos}
        <div class="cap__texto">${rasgo}${cita}</div>
        ${cifras}
        ${acc}
        </div>
      </article>`;
}
function apartamentos() {
  const comun = [
    ['cocina', 'Cocina completa', 'microondas, nevera, congelador, vajilla, cubertería y utensilios'],
    ['calefaccion', 'Calefacción central', 'en los tres'],
    ['wifi', 'Wifi', 'gratis'],
    ['tele', 'Televisión', 'en la sala'],
    ['ropero', 'Ropero', 'para colgar y guardar'],
    ['aseo', 'Toallas y aseo', 'toallas, secador y productos de aseo'],
  ];
  return `  <section class="aptos" id="apartamentos" aria-labelledby="t-aptos">
    <div class="env">
      <header class="aptos__cab aparece">
        <h2 class="sec-tit" id="t-aptos">La Era, El Parreiro y El Pradín</h2>
        <p class="entradilla">Cada apartamento lleva el nombre de lo que fue en la finca: la era, el pajar y el prado de al lado. Dos estudios para dos personas y un apartamento con habitación aparte.</p>
      </header>
    </div>
    <div class="capitulos" data-capitulos>
      <div class="capitulos__barra env" role="group" aria-label="Pasar de apartamento" hidden>
        <ol class="capitulos__indice">
${D.apartamentos.map((a, i) => `          <li><button type="button" data-ir="${i}" aria-controls="apto-${a.id}"><span class="capitulos__rom" aria-hidden="true">${ROMANO[i]}</span>${esc(a.nombre)}</button></li>`).join('\n')}
        </ol>
        <p class="capitulos__flechas"><button type="button" data-paso="-1" aria-label="Apartamento anterior">${ico('izquierda', 22)}</button><button type="button" data-paso="1" aria-label="Apartamento siguiente">${ico('derecha', 22)}</button></p>
        <span class="capitulos__hilo" aria-hidden="true"></span>
      </div>
      <div class="capitulos__pista env" tabindex="-1" aria-label="Los tres apartamentos: se pasan con las flechas, con los botones o deslizando de lado">
${D.apartamentos.map(capitulo).join('\n')}
      </div>
    </div>
    <div class="env">
      <div class="vistazo" id="vistazo">
        <h3 class="sub-tit">Los tres, de un vistazo</h3>
        <div class="tabla-caja" role="group" aria-label="Tabla comparativa de los tres apartamentos">
          <table class="tabla">
            <caption class="vh">Los tres apartamentos comparados</caption>
            <thead><tr><th scope="col"><span class="vh">Dato</span></th>${D.apartamentos.map((a) => `<th scope="col">${esc(a.nombre)}</th>`).join('')}</tr></thead>
            <tbody>
              <tr><th scope="row">Tipo</th>${D.apartamentos.map((a) => `<td>${esc(a.tipo)}</td>`).join('')}</tr>
              <tr><th scope="row">Superficie</th>${D.apartamentos.map((a) => `<td>${a.m2} m²</td>`).join('')}</tr>
              <tr><th scope="row">Plazas</th>${D.apartamentos.map((a) => `<td>${a.porConfirmar ? 'Hasta 3 (por confirmar)' : a.plazas}</td>`).join('')}</tr>
              <tr><th scope="row">Camas</th>${D.apartamentos.map((a) => `<td>${esc(a.cama)}</td>`).join('')}</tr>
              <tr><th scope="row">Baño</th>${D.apartamentos.map((a) => `<td>${esc(a.bano)}</td>`).join('')}</tr>
            </tbody>
          </table>
        </div>
      </div>
      <div class="comun aparece">
        <h3 class="sub-tit">En los tres</h3>
        <ul class="comun__lista">
${comun.map(([i, t, s]) => `          <li>${ico(i, 30)}<b>${t}</b><span>${s}</span></li>`).join('\n')}
        </ul>
      </div>
    </div>
  </section>`;
}

/* ---------- 4. galería por estancias ---------- */
const ESTANCIAS = [
  ['dormitorio', 'Dormitorios', [['era-cama', 'pradin-habitacion'], ['parreiro-cama', 'era-dormitorio', 'pradin-camas'], ['parreiro-armario', 'parreiro-forja', 'era-arcon']]],
  ['sala', 'Sala y cocina', [['era-cocina', 'pradin-sala', 'era-velux'], ['parreiro-sala', 'pradin-ventana', 'era-estudio'], ['parreiro-ventana', 'parreiro-aparador', 'pradin-cocina']]],
  ['bano', 'Baños', [['era-bano', 'parreiro-bano', 'pradin-bano']]],
  ['exteriores', 'La casa por fuera', [['fachada', 'panera'], ['noche'], ['casa-valle', 'esquina', 'hastial'], ['panera-patio', 'panera-frente', 'puerta'], ['prado', 'mesa', 'senal']]],
];
const SERIE = ESTANCIAS.flatMap(([, , filas]) => filas.flat());
function galeria() {
  const faltan = CAT.fotos.filter((f) => !SERIE.includes(f.nombre) && f.nombre !== 'portada-prueba').map((f) => f.nombre);
  if (faltan.length) console.warn('  (fotos fuera de la galería: ' + faltan.join(', ') + ')');
  const cuenta = (filas) => filas.flat().length;
  return `  <section class="galeria" id="galeria" aria-labelledby="t-galeria">
    <div class="env">
      <header class="galeria__cab aparece">
        <h2 class="sec-tit" id="t-galeria">La casa, estancia por estancia</h2>
        <p class="entradilla">Todas las fotos, ordenadas por lo que enseñan y con el apartamento al pie. Pulsa una para verla a su tamaño.</p>
      </header>
      <div class="galeria__cuerpo">
        <nav class="galeria__indice" aria-label="Estancias">
          <ol>
${ESTANCIAS.map(([id, t, filas]) => `            <li><a href="#est-${id}" data-est="${id}">${t}<span>${cuenta(filas)}</span></a></li>`).join('\n')}
          </ol>
        </nav>
        <div class="galeria__estancias">
${ESTANCIAS.map(([id, t, filas]) => `          <section class="estancia" id="est-${id}" aria-labelledby="t-est-${id}" data-estancia="${id}">
            <h3 class="estancia__tit" id="t-est-${id}">${t}</h3>
${filas.map((fs_) => `            ${fila(fs_, { movil: 'desliza', vw: 72, clase: 'aparece' })}`).join('\n')}
          </section>`).join('\n')}
        </div>
      </div>
    </div>
  </section>`;
}

/* ---------- 5. huéspedes ---------- */
function huespedes() {
  const [primera, ...resto] = D.opiniones;
  const firma = (o) => `<footer>${esc(o.firma)}${o.de ? `, ${esc(o.de)}` : ''}</footer>`;
  return `  <section class="huespedes" id="huespedes" aria-labelledby="t-huespedes">
    <div class="env">
      <h2 class="sec-tit aparece" id="t-huespedes">Lo que escriben los huéspedes</h2>
      <blockquote class="huespedes__grande aparece"><p>«${esc(primera.cita)}»</p>${firma(primera)}</blockquote>
      <div class="huespedes__resto">
${resto.map((o) => `        <blockquote class="cita aparece"><p>«${esc(o.cita)}»</p>${firma(o)}</blockquote>`).join('\n')}
      </div>
      <p class="fino">Frases de las cartas que los huéspedes le escriben a Ángela, tal como las publica su web, con su firma.</p>
    </div>
  </section>`;
}

/* ---------- 6. ver fechas (simulador marcado + su motor real) ---------- */
function reserva() {
  return `  <section class="reservar" id="reservar" aria-labelledby="t-reservar">
    <div class="env">
      <header class="reservar__cab aparece">
        <h2 class="sec-tit" id="t-reservar">Ver fechas</h2>
        <p class="demo" role="note">${ico('info', 22)}<span><b>Demostración:</b> así funcionaría su motor de reservas; no envía nada. Los días ocupados y los precios son de ejemplo.</span></p>
      </header>
      <div class="sim" data-modulo="reserva">
        <div class="sim__respaldo">
          <p>Para reservar, cada apartamento tiene su ficha en la web de la casa, y Ángela atiende por teléfono, WhatsApp y correo.</p>
          <ul class="sim__fichas">
${D.apartamentos.map((a) => `            <li><a href="${a.url}" target="_blank" rel="noopener">Reservar ${esc(a.nombre)} de verdad<span class="vh"> (se abre en otra pestaña)</span></a></li>`).join('\n')}
          </ul>
          <p class="sim__otra">${TEL}, <a href="${WA('Hola, quería preguntar por los apartamentos.')}" target="_blank" rel="noopener">WhatsApp</a> o ${CORREO}</p>
        </div>
      </div>
    </div>
  </section>`;
}

/* ---------- 7. excursiones: un sumario (sin JS, una tabla) ---------- */
function excursiones() {
  const ids = DIST.orden.slice().sort((a, b) => DIST.sitios[a].minutos - DIST.sitios[b].minutos || DIST.sitios[a].km - DIST.sitios[b].km);
  const fecha = new Date(DIST.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
  const ruta = (s) => `https://www.google.com/maps/dir/?api=1&origin=${CASA.lat},${CASA.lon}&destination=${s.lat},${s.lon}&travelmode=driving`;
  const por = (s) => (s.carreteras.length ? s.carreteras.slice(0, 3).join(', ') : 'carreteras locales y pista');
  const filtros = [[25, 'Hasta 25 min'], [60, 'Hasta 1 hora'], [999, 'Todo']];
  return `  <section class="excursiones" id="excursiones" aria-labelledby="t-excursiones">
    <div class="env">
      <header class="excursiones__cab aparece">
        <h2 class="sec-tit" id="t-excursiones">Excursiones desde la puerta</h2>
        <p class="entradilla">En coche desde la casa, del sitio más cerca al más lejos. Elige cuánto quieres conducir y abre cada uno para ver la ruta.</p>
      </header>
      <div class="sumario" data-sumario>
        <p class="sumario__filtros" role="group" aria-label="Cuánto quieres conducir" hidden>${filtros.map(([m, t], i) => `<button type="button" data-max="${m}" aria-pressed="${i === filtros.length - 1}">${t}</button>`).join('')}</p>
        <ol class="sumario__lista" hidden>
${ids.map((id) => { const s = DIST.sitios[id]; return `          <li data-min="${s.minutos}"><details><summary><span class="sumario__min"><b>${s.minutos >= 60 ? tiempoTxt(s.minutos).replace(/ min$/, '') : s.minutos}</b>${s.minutos >= 60 ? '' : ' min'}</span><span class="sumario__nombre">${esc(s.nombre)}</span><span class="sumario__puntos" aria-hidden="true"></span><span class="sumario__km">${kmTxt(s.km)} km</span></summary><div class="sumario__det"><p>${esc(s.tipo)}. Por ${esc(por(s))}.</p><p><a href="${ruta(s)}" target="_blank" rel="noopener">La ruta en Google Maps, desde la casa<span class="vh"> (se abre en otra pestaña)</span>${ico('fuera', 16)}</a></p></div></details></li>`; }).join('\n')}
        </ol>
        <p class="sumario__vacio" hidden></p>
        <div class="tabla-caja sumario__tabla" role="group" aria-label="Tabla: a cuánto queda cada sitio">
          <table class="tabla">
            <caption class="vh">Minutos y kilómetros en coche desde la casa</caption>
            <thead><tr><th scope="col">Sitio</th><th scope="col">En coche</th><th scope="col">Distancia</th><th scope="col">Por</th></tr></thead>
            <tbody>
${ids.map((id) => { const s = DIST.sitios[id]; return `              <tr><th scope="row">${esc(s.nombre)}<small>${esc(s.tipo)}</small></th><td>${tiempoTxt(s.minutos)}</td><td>${kmTxt(s.km)} km</td><td>${esc(por(s))}</td></tr>`; }).join('\n')}
            </tbody>
          </table>
        </div>
      </div>
      <p class="fino">Rutas de OSRM sobre OpenStreetMap, calculadas el ${fecha} desde la casa: tiempos sin tráfico ni paradas, orientativos. En carreteras de montaña, cuenta con algo más.</p>
    </div>
  </section>`;
}

/* ---------- 8. cómo llegar ---------- */
function contacto() {
  const L = DIST.llegar;
  const ruta = (desde, s, texto) => `          <div class="llegar__ruta"><dt>Desde ${desde}</dt><dd><span class="cifra-g">${tiempoTxt(s.minutos)}</span><span class="llegar__km">${kmTxt(s.km)} km</span><p>${texto}</p></dd></div>`;
  const q = `${CASA.lat},${CASA.lon} (${D.nombre}, ${D.lugar.pueblo})`;
  const gps = `${CASA.lat.toFixed(6)}, ${CASA.lon.toFixed(6)}`;
  return `  <section class="contacto" id="contacto" aria-labelledby="t-contacto">
    <div class="env contacto__in">
      <div class="contacto__texto aparece">
        <h2 class="sec-tit" id="t-contacto">Cómo llegar</h2>
        <p class="contacto__dir">${esc(D.lugar.calle)}<br>${esc(D.lugar.cp)} ${esc(D.lugar.municipio)}, ${esc(D.lugar.provincia)}</p>
        <dl class="llegar">
${ruta('Oviedo', L.oviedo, 'Por la A-63, la N-634 y la AS-15 hasta Cangas del Narcea; allí, la AS-213 valle del Naviego arriba.')}
${ruta('León, por Villablino', L.leon, 'Un kilómetro después de Villablino, la LE-497 hacia Cangas del Narcea (el puente queda a la izquierda, sin cruzarlo) y por el Puerto de Leitariegos.')}
${ruta('Galicia, por A Fonsagrada', L.fonsagrada, 'Por el Puerto del Palo. Hay otra opción con más kilómetros y mejor carretera: la autovía que llega a Ponferrada.')}
        </dl>
        <p class="fino">Tiempos y kilómetros de OSRM hasta la casa, sin tráfico ni paradas.</p>
      </div>
      <div class="contacto__lado aparece">
        <div class="gps">
          <p class="gps__tit">Coordenadas para el GPS</p>
          <p class="gps__num" id="gps-num">${gps}</p>
          <button class="btn btn--linea btn--peq" type="button" id="gps-copiar" data-copiar="${gps}" hidden>${ico('copiar', 18)}<span>Copiar</span></button>
          <p class="fino">Las de la casa en el Catastro. Las de su web caen en la casa de al lado.</p>
        </div>
        <ul class="contacto__medios">
          <li>${ico('tel', 24)}${TEL}<small>Teléfono</small></li>
          <li>${ico('whatsapp', 24)}<a href="${WA('Hola, quería preguntar por los apartamentos.')}" target="_blank" rel="noopener">WhatsApp<span class="vh"> (se abre en otra pestaña)</span></a><small>Al mismo número</small></li>
          <li>${ico('correo', 24)}${CORREO}<small>Correo</small></li>
        </ul>
        <div class="mapa" id="mapa" data-q="${esc(q)}">
          <button class="mapa__btn" type="button" id="mapa-btn">${ico('mapa', 30)}<b>Ver el mapa</b><small>Se carga Google Maps, que puede poner sus cookies.</small></button>
        </div>
      </div>
    </div>
  </section>`;
}

/* ---------- cabecera, pie, cookies, visor, mando ---------- */
const NAV = [['#casa', 'La casa'], ['#apartamentos', 'Apartamentos'], ['#galeria', 'Galería'], ['#excursiones', 'Excursiones'], ['#contacto', 'Cómo llegar']];
const cabecera = () => `<header class="cab" id="cab">
  <div class="cab__in">
    <a class="cab__marca" href="#portada">Apartamentos <b>Sierra</b></a>
    <nav class="cab__nav" aria-label="Principal">
${NAV.map(([h, t]) => `      <a href="${h}">${t}</a>`).join('\n')}
    </nav>
    <a class="btn btn--marca btn--peq cab__reservar" href="#reservar">Ver fechas</a>
    <button class="cab__menu" id="menu-btn" type="button" aria-expanded="false" aria-controls="menu-movil">Sumario</button>
  </div>
  <div class="menu-movil" id="menu-movil" hidden>
    <nav aria-label="Sumario">
      <ol>
${[['#casa', 'La casa'], ['#apartamentos', 'Los tres apartamentos'], ['#galeria', 'Galería por estancias'], ['#huespedes', 'Lo que escriben'], ['#reservar', 'Ver fechas'], ['#excursiones', 'Excursiones'], ['#contacto', 'Cómo llegar']].map(([h, t]) => `        <li><a href="${h}">${t}</a></li>`).join('\n')}
      </ol>
    </nav>
    <p class="menu-movil__tel">${TEL}<a href="${WA('')}" target="_blank" rel="noopener">WhatsApp</a></p>
  </div>
</header>`;

const piePagina = () => `<footer class="pie" id="pie">
  <div class="env pie__in">
    <p class="pie__nombre" aria-hidden="true"><span>Apartamentos</span> Sierra</p>
    <p class="pie__lema">${esc(D.lema)}.</p>
    <div class="pie__cols">
      <div>
        <h2 class="pie__h">Dónde</h2>
        <p>${esc(D.lugar.calle)}<br>${esc(D.lugar.cp)} ${esc(D.lugar.municipio)}, ${esc(D.lugar.provincia)}</p>
        <p><a href="#contacto">Cómo llegar</a></p>
      </div>
      <div>
        <h2 class="pie__h">Reservas</h2>
        <p>${TEL}<br><a href="${WA('')}" target="_blank" rel="noopener">WhatsApp</a><br>${CORREO}</p>
      </div>
      <div>
        <h2 class="pie__h">Cerca</h2>
        <p>Dónde comer: el restaurante de la familia en Cangas, <a href="${D.restaurante.web}" target="_blank" rel="noopener">Casa del Río<span class="vh"> (se abre en otra pestaña)</span></a> <span class="hueco-txt">(relación por confirmar)</span>.</p>
      </div>
    </div>
    <div class="pie__creditos">
      <h2 class="pie__h">Fotos y datos</h2>
      <p>Fotos: las de la web de la casa, a su tamaño o menos; las de dentro llevan un retoque de color suave y común. Rutas: OSRM sobre © colaboradores de OpenStreetMap (ODbL). La casa, situada sobre el Catastro. Iconos: Phosphor (MIT). Letras: Ibarra Real Nova y Albert Sans (SIL OFL).</p>
    </div>
    <div class="pie__legal">
      <nav aria-label="Legal"><a href="aviso-legal.html">Aviso legal</a><a href="privacidad.html">Privacidad</a><a href="cookies.html">Cookies</a><a href="accesibilidad.html">Accesibilidad</a><button type="button" id="abrir-cookies">Preferencias de cookies</button></nav>
      <p>© <span id="anno">${new Date().getFullYear()}</span> ${esc(D.nombre)}. Registro de turismo: <span class="hueco-txt">por confirmar</span></p>
      <p class="pie__version">Esta es una de las versiones de la propuesta. <a href="../">Ver las demás</a></p>
    </div>
  </div>
</footer>

<div class="cookies" id="cookies" role="region" aria-label="Aviso de cookies" hidden>
  <p>Sin cookies de análisis ni de publicidad: solo se guarda en tu navegador que has visto este aviso. El mapa es de Google y solo se carga si lo pides. <a href="cookies.html">Más información</a></p>
  <div class="cookies__acc">
    <button class="btn btn--marca btn--peq" type="button" id="ck-si">Entendido</button>
    <button class="btn btn--linea btn--peq" type="button" id="ck-no">Solo lo necesario</button>
  </div>
</div>

<!-- el visor de fotos: se abre por el NOMBRE de la foto, no por su puesto -->
<dialog class="visor" id="visor" aria-label="Fotos de la casa">
  <figure class="visor__fig"><img id="visor-img" alt=""><figcaption id="visor-pie"></figcaption></figure>
  <button class="visor__btn visor__ant" type="button" data-visor-paso="-1" aria-label="Foto anterior">${ico('izquierda', 26)}</button>
  <button class="visor__btn visor__sig" type="button" data-visor-paso="1" aria-label="Foto siguiente">${ico('derecha', 26)}</button>
  <button class="visor__btn visor__cerrar" type="button" data-visor-cerrar aria-label="Cerrar">${ico('cerrar', 24)}</button>
  <p class="visor__cuenta" id="visor-cuenta" aria-live="polite"></p>
</dialog>

<!-- el foco del teclado: las marcas de corte de una página de revista (lo coloca main.js) -->
<div class="foco-marcas" id="foco-marcas" aria-hidden="true"></div>

<!-- MANDO DE MAQUETA (no viaja al cliente): solo con ?revision -->
<div class="mando" id="mando" role="group" aria-label="Dos versiones de la misma web" hidden>
  <span class="mando__eti">Versión</span>
  <button type="button" data-densidad="cuaderno" aria-pressed="true">Cuaderno</button>
  <button type="button" data-densidad="sobria" aria-pressed="false">Sobria</button>
</div>
<!-- fin del MANDO DE MAQUETA -->`;

function datos() {
  const j = (id, o) => `<script type="application/json" id="${id}">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
  const res = { contacto: { tel: Ct.telefono.tel, telTxt: Ct.telefono.texto, correo: Ct.correo, whatsapp: Ct.whatsapp }, simulador: D.simulador,
    apartamentos: D.apartamentos.map((a) => ({ id: a.id, nombre: a.nombre, plazas: a.plazas, porConfirmar: a.porConfirmar, m2: a.m2, url: a.url })) };
  const visor = SERIE.concat(F.has('portada-prueba') ? ['portada-prueba'] : []).map((n) => { const f = F.get(n); return { n, w: f.ancho, h: f.alto, src: f.ficheros.webp.at(-1), alt: f.alt, pie: f.pie, apto: f.apartamento ? NOMBRE_APTO[f.apartamento] : '' }; });
  return [j('datos-reserva', res), j('datos-visor', visor)].join('\n');
}

const cabeza = (titulo, desc) => `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex, nofollow">
<meta name="viewport" content="width=device-width, initial-scale=1">${BASE ? `\n<base href="${BASE}">` : ''}
<!-- Apartamentos Sierra · versión C «Cuaderno de Naviego». Propuesta no encargada: generada por construir.mjs (no editar). -->
<title>${titulo}</title>
<meta name="description" content="${esc(desc)}">
<!-- script bloqueante: clase «js», «mov» si no se pide quietud, entrar siempre arriba y el mando de maqueta -->
<script>
(function (d, w) {
  var h = d.documentElement;
  h.classList.add('js');
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {}
  if (!location.hash) w.scrollTo(0, 0);
  try {
    if (!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches)) h.classList.add('mov');
    var q = new URLSearchParams(location.search);
    // MANDO DE MAQUETA (no viaja al cliente): solo con ?revision
    if (q.has('revision')) {
      h.classList.add('revision');
      if (q.get('densidad') === 'sobria') h.classList.add('densidad-sobria');
    }
    // fin del MANDO DE MAQUETA
  } catch (e) {}
})(document, window);
</script>
<link rel="preload" href="fuentes/ibarra-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fuentes/albert-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/fuentes.css">
<link rel="stylesheet" href="css/estilos.css">
<link rel="icon" href="marca/favicon.svg" type="image/svg+xml">
<link rel="icon" href="marca/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="marca/apple-touch-icon.png">
<link rel="manifest" href="manifest.json">
<meta name="theme-color" content="#6D2A13">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_ES">
<meta property="og:title" content="Apartamentos Sierra · Palacio de Naviego">
<meta property="og:description" content="${esc(D.lema)}: La Era, El Parreiro y El Pradín.">
<meta property="og:image" content="img/og.jpg">
<meta name="twitter:card" content="summary_large_image">
</head>`;

function indice() {
  const iconos = leer(path.join(C, 'partes/iconos.html')).trim();
  return `${cabeza('Apartamentos Sierra · Apartamentos rurales en Palacio de Naviego, Cangas del Narcea (Asturias)', 'Tres apartamentos rurales en una casa de piedra de pizarra de más de 250 años, con panera propia, en Palacio de Naviego (Cangas del Narcea, Asturias).')}
<body>
<a class="saltar" href="#contenido">Saltar al contenido</a>
${iconos}
${cabecera()}

<main id="contenido">
${portada()}
${casa()}
${apartamentos()}
${galeria()}
${huespedes()}
${reserva()}
${excursiones()}
${contacto()}
</main>

${piePagina()}

${datos()}
<script src="js/ahora.js" defer></script>
<script src="js/reserva.js" defer></script>
<script src="js/main.js" defer></script>
</body>
</html>
`;
}

/* ---------- legales (textos de ../../scripts/legales.mjs, adaptados a esta versión) ---------- */
function legales() {
  const T = D.titular, LG = D.lugar;
  const MARCADO = '<span class="hueco-txt">(tomado de su aviso legal de 2021, por confirmar)</span>';
  const TITULAR = `<dl class="legal__datos">
  <dt>Titular</dt><dd>${esc(T.nombre)} ${MARCADO}</dd>
  <dt>NIF</dt><dd>${esc(T.nif)} ${MARCADO}</dd>
  <dt>Domicilio</dt><dd>${esc(LG.calle)}, ${LG.cp} ${esc(LG.municipio)} (${esc(LG.provincia)})</dd>
  <dt>Nombre comercial</dt><dd>${esc(D.nombre)}</dd>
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
<p>Esta web informa sobre ${esc(D.nombre)}, tres apartamentos rurales en Palacio de Naviego (Cangas del Narcea, Asturias). La disponibilidad, los precios y las condiciones de cada estancia los confirma la casa en su motor de reservas, por teléfono, por WhatsApp o por correo.</p>
<p>El calendario de «Ver fechas» es una <b>demostración</b> de cómo funcionaría un motor de reservas: los días ocupados y los precios son de ejemplo, no reserva nada, no envía nada y no pide datos personales. «Reservar de verdad» lleva a la ficha de cada apartamento en la web de la casa. Los botones de WhatsApp y de correo solo abren tu aplicación con un mensaje ya escrito; lo envías tú si quieres.</p>
<h2>Propiedad intelectual</h2>
<p>Las fotos son las que la casa publica en su web, servidas a su tamaño o menos; las de dentro llevan un retoque de color suave y común. Las frases de Ángela y de los huéspedes son las que publica su web.</p>
<p class="aviso">PENDIENTE: confirmar con la casa el uso de sus fotos y pedirle las originales, a más tamaño.</p>
<p>Las carreteras, los pueblos y las rutas son de OpenStreetMap (© colaboradores de OpenStreetMap, ODbL, <a href="https://www.openstreetmap.org/copyright">openstreetmap.org/copyright</a>), con el enrutador OSRM. La casa está situada sobre la cartografía del Catastro (Dirección General del Catastro).</p>
<p>Las letras Ibarra Real Nova y Albert Sans se usan con su licencia libre (SIL Open Font License) y van alojadas en esta misma web. Los iconos son de Phosphor (licencia MIT).</p>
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
<p>Una sola cosa: <code>sierra-c-cookies</code> en el almacenamiento local, para recordar que ya has visto el aviso de cookies. Más detalles en <a href="cookies.html">cookies</a>.</p>
<p class="aviso">PENDIENTE: revisar con la casa (y con quien lleve su protección de datos) antes de publicar.</p>`],
    cookies: ['Política de cookies', `
<p>Esta web no usa cookies propias de análisis ni de publicidad.</p>
<h2>Lo que se guarda en tu navegador</h2>
<ul>
  <li><b>sierra-c-cookies</b> (almacenamiento local): recuerda que has visto el aviso, para no enseñártelo en cada visita. Es técnica y no caduca sola; puedes borrarla desde tu navegador.</li>
</ul>
<h2>Servicios de terceros</h2>
<ul>
  <li><b>Google Maps</b>: el mapa de «Cómo llegar» solo se carga si pulsas «Ver el mapa». A partir de ese momento, Google puede poner sus cookies.</li>
  <li><b>La web de la casa, las rutas de Google Maps, WhatsApp y el restaurante</b>: los enlaces abren esos servicios en otra pestaña; hasta que los pulsas, no se carga nada suyo.</li>
</ul>
<h2>Las letras, las fotos y el calendario</h2>
<p>Las letras, las fotos, el calendario de «Ver fechas» y el sumario de excursiones se sirven desde esta misma web y se dibujan en tu navegador: no ponen cookies.</p>
<p>Puedes volver a ver el aviso desde «Preferencias de cookies», en el pie de la página.</p>`],
    accesibilidad: ['Declaración de accesibilidad', `
<p>El titular se compromete a que esta web sea accesible conforme a la norma UNE-EN 301 549 (nivel AA de las WCAG 2.1).</p>
<h2>Situación de cumplimiento</h2>
<p class="aviso">PENDIENTE: completar tras la revisión de accesibilidad previa a la publicación.</p>
<p>La web se ha construido para poder usarse entera con el teclado y con lector de pantalla: contrastes de al menos 4,5:1 en el texto, foco visible, textos alternativos en las fotos, los tres apartamentos que se pasan con las flechas o con botones (y sin JavaScript se leen uno debajo de otro), el calendario con flechas, y animaciones que se quitan si tu sistema pide reducir el movimiento. Las distancias están también en una tabla.</p>
<h2>Contenido de terceros</h2>
<p>El mapa de Google y el motor de reservas de la web de la casa no dependen de esta web: su accesibilidad es la de sus servicios.</p>
<h2>Contacto</h2>
<p>Si encuentras una barrera, llama al ${TEL} o escribe a ${CORREO}. Te daremos la información en un formato accesible.</p>`],
  };
  for (const [nombre, [titulo, cuerpo]] of Object.entries(P)) {
    const html = `${cabeza(`${titulo} · Apartamentos Sierra`, `${titulo} de Apartamentos Sierra, Palacio de Naviego.`)}
<body class="pag-legal">
<header class="legal-cab"><div class="env"><a class="cab__marca" href="./">Apartamentos <b>Sierra</b></a><a class="volver" href="./">Volver a la portada</a></div></header>
<main class="legal" id="contenido"><div class="env legal__in">
<h1>${titulo}</h1>
${cuerpo}
</div></main>
<footer class="legal-pie"><div class="env"><a href="aviso-legal.html">Aviso legal</a><a href="privacidad.html">Privacidad</a><a href="cookies.html">Cookies</a><a href="accesibilidad.html">Accesibilidad</a></div></footer>
</body>
</html>
`;
    fs.writeFileSync(path.join(C, `${nombre}.html`), html);
    console.log(`${nombre}.html`);
  }
}

const html = indice();
if (/[—–]/.test(html.replace(/<script[\s\S]*?<\/script>/g, ''))) console.warn('  (OJO: hay rayas largas en el texto)');
const destino = path.join(C, SALIDA || 'index.html');
fs.mkdirSync(path.dirname(destino), { recursive: true });
fs.writeFileSync(destino, html);
console.log(`${path.relative(C, destino)} (${(html.length / 1024).toFixed(0)} KB; portada «${PORTADA.nombre}» de ${PORTADA.ancho} px → ${GRANDE ? 'pantalla completa' : 'compuesta'})`);
if (!SALIDA) {
  legales();
  execFileSync(process.execPath, [path.join(C, 'versionar.mjs')], { stdio: 'inherit' });
}
