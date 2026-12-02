/* Versión A «Mundo» · genera index.html y las cuatro legales (node construir.mjs, desde versiones/a/).
   - Datos del negocio: UNA sola fuente, la de la raíz (solo lectura): ../../data/sierra.json, ../../data/distancias.json
     (OSRM), ../../data/lugar-casa.json (la casa en el Catastro) y ../../data/lugar-ruta.json (la vuelta).
   - Fotos: data/fotos.json (scripts/fotos.py). Ninguna ruta ni tamaño de foto va escrito a mano: sale de ahí.
   - El raíl de la cámara y las vistas: data/mundo-paradas.json (scripts/mundo-rail.py).
   - Legales: el texto de las de la raíz (../../*.src.html) con lo propio de esta versión cambiado.
   - <!--parte:partes/x.html--> mete esa parte. Al final, versionar.mjs (?v=<huella> en CSS y JS).
   - node construir.mjs --prueba-portada: además, ref/portada-grande/index.html con una foto de portada de 1920 px
     (scripts/fotos.py --prueba-portada) para probar la composición a pantalla completa. ref/ no se publica. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const SITIO = path.join(RAIZ, '..', '..');
const leer = (f, base = RAIZ) => fs.readFileSync(path.join(base, f), 'utf8');
const json = (f, base = RAIZ) => JSON.parse(leer(f, base));
const D = json('data/sierra.json', SITIO);
const DIST = json('data/distancias.json', SITIO);
const CASA = json('data/lugar-casa.json', SITIO);
const RUTA = json('data/lugar-ruta.json', SITIO);
const FOT = json('data/fotos.json').fotos;
const PAR = json('data/mundo-paradas.json');
const PRUEBA = process.argv.includes('--prueba-portada');
const FOTOS = new Map(FOT.map((f) => [f.nombre, f]));

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ico = (n, t = 24) => `<svg class="ico" width="${t}" height="${t}" aria-hidden="true" focusable="false"><use href="#i-${n}" width="${t}" height="${t}"/></svg>`;
const coma = (v, d = 1) => v.toFixed(d).replace('.', ',');
const kmTxt = (v) => (v < 30 ? coma(Math.round(v * 10) / 10).replace(/,0$/, '') : String(Math.round(v)));
const tiempoTxt = (m) => (m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min` : `${m} min`);
const miles = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const metros = (m) => (m < 1000 ? `${miles(m)} m` : `${coma(m / 1000, 2)} km`);
const C = D.contacto;
const TEL = `<a class="cifra" href="tel:${C.telefono.tel}">${C.telefono.texto}</a>`;
const CORREO = `<a href="mailto:${C.correo}">${C.correo}</a>`;
const WA = (texto) => `https://wa.me/${C.whatsapp}${texto ? '?text=' + encodeURIComponent(texto) : ''}`;
const EXT = '<span class="vh"> (se abre en otra pestaña)</span>';

/* ---------- fotos: <picture> WebP + JPG con los anchos de data/fotos.json (nunca más que el ancho real) ---------- */
const fuentes = (f, ext, pre = 'img/fotos/') => f.anchos.map((w) => `${pre}${f.nombre}-${w}.${ext} ${w}w`).join(', ');
function foto(nombre, { sizes = '100vw', clase = '', extra = '', alt, pre = 'img/fotos/' } = {}) {
  const f = FOTOS.get(nombre);
  if (!f) throw new Error('Foto desconocida: ' + nombre);
  return `<picture><source type="image/webp" srcset="${fuentes(f, 'webp', pre)}" sizes="${sizes}"><img${clase ? ` class="${clase}"` : ''} src="${pre}${f.nombre}-${f.anchos[0]}.jpg" srcset="${fuentes(f, 'jpg', pre)}" sizes="${sizes}" width="${f.ancho}" height="${f.alto}" alt="${esc(alt ?? f.alt)}"${extra}></picture>`;
}
// la composición de la portada sale del ancho REAL de la foto: con 1920 px o más, a pantalla completa
const comp = (f) => (f.ancho >= 1920 ? 'completa' : f.ancho / f.alto >= 1.8 ? 'apilada' : 'lado');
const sizesPortada = (f) => ({ completa: '100vw', apilada: `(max-width: 899px) min(${f.ancho}px, calc(100vw - 32px)), min(${f.ancho}px, calc(100vw - 88px))`, lado: `(max-width: 899px) min(${f.ancho}px, calc(100vw - 32px)), min(${f.ancho}px, 50vw)` }[comp(f)]);
const PORTADA = { dia: 'casa-dia', noche: 'casa-noche' };
const PIE_PORTADA = { 'casa-dia': 'La casa desde el césped, de día. Foto de su web.', 'casa-noche': 'La casa de noche, desde arriba. Foto de su web.' };
function fotoPortada(cual) {
  const f = FOTOS.get(PORTADA[cual]);
  return `      <figure class="mundo__foto mundo__foto--${cual}" data-foto="${f.nombre}" data-comp="${comp(f)}" style="--fw:${f.ancho};--fh:${f.alto}">
        ${foto(f.nombre, { sizes: sizesPortada(f), extra: ' loading="lazy" fetchpriority="high" decoding="async"' })}
        <figcaption>${PIE_PORTADA[f.nombre] || 'Foto de su web.'}</figcaption>
      </figure>`;
}
const fotosCabeza = () => JSON.stringify(Object.fromEntries(Object.entries(PORTADA).map(([k, n]) => { const f = FOTOS.get(n); return [k, { comp: comp(f), srcset: fuentes(f, 'webp'), sizes: sizesPortada(f) }]; })));

/* ---------- galerías ---------- */
const GALERIA = {
  casa: [['puerta', 'panera', 'esquina']],
  era: [['era-cama', 'era-velux', 'era-banera'], ['era-cocina', 'era-estudio', 'era-arcon']],
  parreiro: [['parreiro-cama', 'parreiro-bano'], ['parreiro-sala', 'parreiro-ventana', 'parreiro-forja', 'parreiro-aparador']],
  pradin: [['pradin-habitacion', 'pradin-ventana', 'pradin-sala'], ['pradin-cocina', 'pradin-bano', 'pradin-camas']],
};
function galeria(id, etiqueta) {
  const fila = (fs) => `<div class="galeria__fila">${fs.map((n) => { const F = FOTOS.get(n); return `<button class="galeria__foto" type="button" data-visor="${n}" style="--a:${(F.ancho / F.alto).toFixed(3)}">${foto(n, { sizes: '(max-width: 899px) 46vw, 220px', extra: ' loading="lazy" decoding="async"' })}<span class="vh">Ampliar</span></button>`; }).join('')}</div>`;
  return `<div class="galeria" role="group" aria-label="${esc(etiqueta)}">${GALERIA[id].map(fila).join('')}</div>`;
}

/* ---------- 1. el recorrido: el escenario fijo y las fichas ancladas a sus tramos ---------- */
const VISTA = {
  casa: 'La casa entera desde el sureste, con la panera', era: 'El hastial de la puerta, desde el césped', parreiro: 'El patio enlosado y la panera',
  pradin: 'Desde detrás de la casa, hacia el valle del Naviego', tejado: 'Los tres apartamentos, bajo el mismo tejado de losa',
  molino: 'El molino de Villajur, junto al Naviego', iglesia: 'La iglesia de San Vicente, en Riegla', vuelta: 'La vuelta entera, desde lo alto',
};
const tramo = (id, lado, cuerpo, { etiqueta = 'section', ident = '', clase = '' } = {}) => `  <${etiqueta} class="tramo tramo--ficha${clase}"${ident ? ` id="${ident}"` : ''} data-parada="${id}" data-vista="${esc(VISTA[id])}" aria-labelledby="t-${id}">
    <div class="ficha ficha--${lado}">
${cuerpo}
    </div>
  </${etiqueta}>`;
const cifras = (filas) => `<dl class="cifras">${filas.map(([i, dt, gorda, ud, txt]) => `<div>${ico(i, 30)}<dt>${dt}</dt><dd><span class="gorda${txt ? ' gorda--txt' : ''}${txt ? '' : ' cifra'}">${gorda}</span>${ud ? `<span class="ud">${ud}</span>` : ''}</dd></div>`).join('')}</dl>`;
const dotes = (items, etiqueta) => `<ul class="dotes" aria-label="${esc(etiqueta)}">${items.map(([i, b, s]) => `<li>${ico(i, 34)}<b>${b}</b><small>${s}</small></li>`).join('')}</ul>`;

function portadaTexto() {
  return `  <section class="tramo tramo--portada" data-parada="foto" data-vista="" aria-labelledby="t-portada">
    <div class="portada__texto">
      <p class="portada__sobre">Apartamentos rurales · Palacio de Naviego</p>
      <h1 class="portada__titulo" id="t-portada">Apartamentos Sierra</h1>
      <p class="portada__lema">Una casa de cuento, en el manto verde de Palacio de Naviego.</p>
      <p class="portada__acc"><a class="btn btn--marca" href="#fechas">Ver fechas</a><a class="btn btn--linea" href="#apartamentos">Los tres apartamentos</a></p>
    </div>
  </section>`;
}
function fichaCasa() {
  return tramo('casa', 'izq', `      <h2 class="ficha__tit" id="t-casa">Una casa de pizarra con más de 250 años</h2>
      <blockquote class="ficha__cita"><p>«He nacido en esta casa, la que hoy son los apartamentos Sierra, en la que han vivido mis padres, los padres de mis padres y los padres de ellos.»</p><footer>Ángela, la dueña</footer></blockquote>
      <p class="ficha__p">Fue casa de labranza hasta que Ángela la convirtió en turismo rural, respetando el encanto de un hogar de más de 250 años: muros de lajas a hueso, tejado de losa, vigas y carpinterías de castaño y el patio enlosado de pizarra.</p>
      ${dotes([['panera', 'Panera propia', 'de madera, con corredor, sobre pegollos de piedra'], ['jardin', 'Jardín común', 'césped, caminito de lajas, tumbonas y frutales'], ['infantil', 'Zona infantil', 'en el jardín'], ['coche', 'Aparcamiento', 'en la casa'], ['lavadora', 'Lavadora común', 'para los tres apartamentos']], 'Lo que tiene la casa')}
      ${galeria('casa', 'Fotos de la casa')}`, { ident: 'casa' });
}
const BANO = { era: ['banera', 'Bañera de patas', 'la bañera clásica'], parreiro: ['ducha', 'Ducha', 'baño con ducha'], pradin: ['banera', 'Con bañera', 'dentro de la habitación'] };
const RASGO_ICO = { era: 'velux', parreiro: 'avellano', pradin: 'valle' };
function fichaApto(a, lado, nota) {
  const b = BANO[a.id];
  return tramo(a.id, lado, `      <h3 class="ficha__tit ficha__tit--apto" id="t-${a.id}">${esc(a.nombre)}</h3>
      <p class="ficha__origen">${esc(a.origen)}</p>
      ${cifras([['superficie', 'Superficie', a.m2, 'm²'], ['personas', 'Plazas', a.porConfirmar ? '3' : a.plazas, a.porConfirmar ? 'como mucho <em class="hueco-txt">(por confirmar)</em>' : 'personas'], ['cama', 'Cama', esc(a.camaCifra), esc(a.camaUnidad)], [b[0], 'Baño', b[1], b[2], true]])}
      <p class="ficha__p">${ico(RASGO_ICO[a.id], 22)} ${esc(a.rasgo)}</p>
      ${galeria(a.id, 'Fotos de ' + a.nombre)}
      <p class="ficha__acc"><a class="btn btn--marca" href="#fechas" data-reservar="${a.id}">Ver fechas<span class="vh"> de ${esc(a.nombre)}</span></a><a class="btn btn--linea" href="${a.url}" target="_blank" rel="noopener">Reservar de verdad${ico('fuera', 18)}<span class="vh"> ${esc(a.nombre)} en su web (se abre en otra pestaña)</span></a></p>${nota ? `\n      <p class="ficha__nota">${nota}</p>` : ''}`, { etiqueta: 'article', ident: 'apto-' + a.id });
}
function fichaTejado() {
  const A = D.apartamentos;
  return tramo('tejado', 'izq', `      <h3 class="ficha__tit" id="t-tejado">Lo mismo en los tres</h3>
      ${dotes([['cocina', 'Cocina completa', 'microondas, nevera, congelador, vajilla, cubertería y utensilios'], ['calefaccion', 'Calefacción central', 'en los tres'], ['wifi', 'Wifi', 'en los tres'], ['tele', 'Televisión', 'en los tres'], ['ropero', 'Ropero', 'en los tres'], ['aseo', 'Toallas y aseo', 'toallas, secador y productos de aseo']], 'Lo que tienen los tres')}
      <p class="ficha__nota">Lo de fuera es común: jardín, zona infantil, aparcamiento y lavadora. Las fotos son las de su web; las de dentro llevan un retoque suave y común de color.</p>
      <div class="vistazo" id="vistazo">
        <h4 class="vh">Los tres, de un vistazo</h4>
        <div class="tabla-caja" role="group" aria-label="Los tres apartamentos comparados">
          <table class="tabla">
            <caption class="vh">Los tres apartamentos comparados</caption>
            <thead><tr><th scope="col"><span class="vh">Dato</span></th>${A.map((a) => `<th scope="col">${esc(a.nombre)}</th>`).join('')}</tr></thead>
            <tbody>
              <tr><th scope="row">Superficie</th>${A.map((a) => `<td class="cifra">${a.m2} m²</td>`).join('')}</tr>
              <tr><th scope="row">Plazas</th>${A.map((a) => `<td>${a.porConfirmar ? 'Hasta 3 (por confirmar)' : a.plazas}</td>`).join('')}</tr>
              <tr><th scope="row">Camas</th>${A.map((a) => `<td>${esc(a.cama)}</td>`).join('')}</tr>
              <tr><th scope="row">Baño</th>${A.map((a) => `<td>${esc(a.bano)}</td>`).join('')}</tr>
            </tbody>
          </table>
        </div>
      </div>`, { etiqueta: 'article', ident: 'en-los-tres' });
}
const hito = (tipo) => RUTA.hitos.find((h) => h.tipo === tipo && (tipo !== 'molino' || /Villajur/.test(h.nombre)));
function fichasLugar() {
  const mol = hito('molino'), igl = hito('iglesia');
  const molino = tramo('molino', 'der', `      <h3 class="ficha__tit" id="t-molino">El molino de Villajur</h3>
      <p class="ficha__p">El antiguo molino de maquila de Villajur, junto al Naviego: hoy, según cuenta su web, centro de alevinaje de trucha de alta montaña de la Asociación de pescadores de Cangas. Queda en la vuelta a pie que propone la casa, por la orilla del río.</p>
      ${cifras([['ruta', 'Desde la puerta, andando', miles(mol.m), 'm por la vuelta'], ['altura', 'Altura', miles(mol.cota), 'm']])}`);
  const iglesia = tramo('iglesia', 'izq', `      <h3 class="ficha__tit" id="t-iglesia">La iglesia de San Vicente</h3>
      <p class="ficha__p">La iglesia parroquial de Naviego, en Riegla, al otro lado del río. Su web cuenta que guarda tallas de escuela castellana.</p>
      ${cifras([['ruta', 'Desde la puerta, andando', miles(igl.m), 'm por la vuelta'], ['altura', 'Altura', miles(igl.cota), 'm']])}`);
  const hitos = RUTA.hitos.filter((h) => h.tipo !== 'casa').map((h) => `<li><span class="cifra">${h.tipo === 'llegada' ? metros(RUTA.largo_m) : metros(h.m)}</span><span>${esc(h.tipo === 'llegada' ? 'De vuelta en casa, por el aparcamiento' : h.nombre)}</span></li>`).join('');
  const vuelta = tramo('vuelta', 'izq', `      <h3 class="ficha__tit" id="t-vuelta">La vuelta, entera</h3>
      <p class="ficha__p">La ruta circular que propone su web, a pie desde la puerta: por la orilla del Naviego hasta Villajur y su molino, la iglesia de Riegla y, por el monte, de vuelta a casa.</p>
      ${cifras([['ruta', 'Largo', coma(RUTA.largo_m / 1000), 'km'], ['reloj', 'A paso tranquilo', 'unos ' + RUTA.minutos, 'min (estimado)'], ['subida', 'Subida', miles(RUTA.subida_m), 'm'], ['altura', 'Alturas', `${miles(RUTA.cotaMin)} a ${miles(RUTA.cotaMax)}`, 'm']])}
      <ol class="hitos" aria-label="La vuelta, punto a punto">${hitos}</ol>
      <p class="ficha__nota">Trazado sobre la red de caminos del IGN y OpenStreetMap; los minutos son una estimación. Su web llama a parte del camino «Camino Real» y «Paseo de Villajur»: esos nombres no figuran en ningún mapa y no se ponen sobre ningún tramo.</p>`, { clase: ' tramo--ultimo' });
  return `  <section id="lugar" aria-labelledby="t-lugar">
  <h2 class="vh" id="t-lugar">El lugar: la vuelta por Villajur</h2>
${molino}
${iglesia}
${vuelta}
  </section>`;
}
function recorrido() {
  const A = D.apartamentos, byId = Object.fromEntries(A.map((a) => [a.id, a]));
  return `<div class="recorrido" id="recorrido">
    <p class="mundo__mandos" hidden><a class="btn btn--linea btn--peq" href="#alrededor" data-mundo="saltar">Saltar el recorrido</a><button class="btn btn--linea btn--peq" type="button" data-mundo="a3d" hidden>${ico('cubo', 18)}Ver la maqueta en 3D</button><button class="btn btn--linea btn--peq" type="button" data-mundo="aplano" hidden>${ico('mapa', 18)}Ver el plano</button></p>
    <div class="mundo" data-modulo="mundo">
      <div class="mundo__cielo" aria-hidden="true"></div>
      <div class="mundo__velo" aria-hidden="true"></div>
${fotoPortada('dia')}
${fotoPortada('noche')}
      <p class="mundo__nota" aria-hidden="true"></p>
      <p class="mundo__vista" aria-hidden="true"></p>
    </div>
${portadaTexto()}
${fichaCasa()}
  <section id="apartamentos" aria-labelledby="t-aptos">
  <h2 class="vh" id="t-aptos">Los tres apartamentos</h2>
${fichaApto(byId.era, 'der', 'Mientras lees cada ficha, la maqueta enseña una vista de la casa. No marca qué parte de la casa es cada apartamento.')}
${fichaApto(byId.parreiro, 'izq')}
${fichaApto(byId.pradin, 'der')}
${fichaTejado()}
  </section>
${fichasLugar()}
  </div>`;
}

/* ---------- 2. alrededor: a vuelo de pájaro y por carretera (el rodeo de la montaña) ---------- */
function alrededor() {
  const ids = DIST.orden.slice().sort((a, b) => DIST.sitios[a].minutos - DIST.sitios[b].minutos || DIST.sitios[a].km - DIST.sitios[b].km);
  const MAX = 110, X = (km) => (km / MAX * 100).toFixed(2);
  const fecha = new Date(DIST.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
  const filas = ids.map((id) => {
    const s = DIST.sitios[id], rodeo = s.km / s.recta_km;
    return `        <li class="rodeo__fila" data-sitio="${id}" data-min="${s.minutos}">
          <button type="button" class="rodeo__btn" aria-pressed="false"><span class="rodeo__min cifra">${tiempoTxt(s.minutos)}</span><span class="rodeo__nombre"><b>${esc(s.nombre)}</b><small>${esc(s.tipo)}</small></span><span class="rodeo__km cifra">${kmTxt(s.recta_km)} km en línea recta, ${kmTxt(s.km)} por carretera</span><span class="rodeo__pista" aria-hidden="true"><svg class="rodeo__graf" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true" focusable="false"><line class="rd-rodeo" x1="${X(s.recta_km)}" x2="${X(s.km)}" y1="5" y2="5"/></svg><span class="rodeo__p rodeo__p--recta" style="--x:${X(s.recta_km)}%"></span><span class="rodeo__p rodeo__p--carretera" style="--x:${X(s.km)}%"></span>${rodeo >= 2.5 ? `<span class="rodeo__x cifra" style="--x:${X(s.km)}%">×${coma(rodeo)}</span>` : ''}</span></button>
        </li>`;
  }).join('\n');
  const tabla = ids.map((id) => { const s = DIST.sitios[id]; return `<tr><th scope="row">${esc(s.nombre)}<small>${esc(s.tipo)}</small></th><td class="cifra">${tiempoTxt(s.minutos)}</td><td class="cifra">${kmTxt(s.km)} km</td><td class="cifra">${kmTxt(s.recta_km)} km</td><td>${esc(s.carreteras.slice(0, 3).join(', ') || 'Pista y caminos del concejo')}</td></tr>`; }).join('');
  return `<section class="seccion" id="alrededor" aria-labelledby="t-alrededor">
    <div class="env">
      <h2 class="sec-tit" id="t-alrededor">A cuánto queda cada sitio</h2>
      <p class="sec-sub">En la montaña, lo que está cerca a vuelo de pájaro puede quedar lejos por carretera: la ermita de la Magdalena está a ${kmTxt(DIST.sitios.magdalena.recta_km)} km en línea recta y a ${DIST.sitios.magdalena.minutos} minutos en coche.</p>
      <div class="rodeo" data-modulo="alrededor">
        <div class="rodeo__cab"><p class="rodeo__filtros" role="group" aria-label="Hasta cuánto quieres conducir" hidden><button type="button" data-hasta="30" aria-pressed="false">Media hora</button><button type="button" data-hasta="60" aria-pressed="false">Una hora</button><button type="button" data-hasta="999" aria-pressed="true">Todo</button></p>
          <p class="rodeo__leyenda" aria-hidden="true"><span><i class="rodeo__p rodeo__p--recta"></i>En línea recta</span><span><i class="rodeo__p rodeo__p--carretera"></i>Por carretera</span><span class="rodeo__escala cifra">0 a ${MAX} km</span></p></div>
        <ol class="rodeo__lista" aria-label="Sitios de alrededor, del más cercano al más lejano en coche">
${filas}
        </ol>
        <div class="rodeo__ficha" aria-live="polite" hidden></div>
        <div class="tabla-caja alrededor__tabla" role="group" aria-label="Tabla: a cuánto queda cada sitio">
          <table class="tabla"><caption class="vh">Minutos y kilómetros desde la casa</caption>
            <thead><tr><th scope="col">Sitio</th><th scope="col">En coche</th><th scope="col">Por carretera</th><th scope="col">En línea recta</th><th scope="col">Por</th></tr></thead>
            <tbody>${tabla}</tbody></table>
        </div>
      </div>
      <p class="fino">Rutas de OSRM sobre OpenStreetMap, calculadas el ${fecha} desde la casa: tiempos sin tráfico ni paradas, orientativos (en carreteras de montaña, cuenta con algo más). «×» es cuántas veces más largo es el camino por carretera que la línea recta.</p>
    </div>
  </section>`;
}

/* ---------- 3. lo que dicen ---------- */
function opiniones() {
  const [primera, ...resto] = D.opiniones;
  const firma = (o) => `<footer>${esc(o.firma)}${o.de ? `, ${esc(o.de)}` : ''}</footer>`;
  return `<section class="seccion seccion--alterna" id="opiniones" aria-labelledby="t-opiniones">
    <div class="env">
      <h2 class="sec-tit" id="t-opiniones">Lo que le escriben a Ángela</h2>
      <div class="dicen">
        <blockquote class="dicen__grande"><p>«${esc(primera.cita)}»</p>${firma(primera)}</blockquote>
        <div class="dicen__resto">
${resto.map((o) => `          <blockquote><p>«${esc(o.cita)}»</p>${firma(o)}</blockquote>`).join('\n')}
        </div>
      </div>
      <p class="fino">Frases de las cartas que sus huéspedes le escriben, tal como las publica su web, con su firma.</p>
    </div>
  </section>`;
}

/* ---------- 4. ver fechas (simulador marcado + su motor real) ---------- */
const fechas = () => `<section class="seccion" id="fechas" aria-labelledby="t-fechas">
    <div class="env">
      <h2 class="sec-tit" id="t-fechas">Ver fechas</h2>
      <p class="demo" role="note">${ico('info', 22)}<span><b>Demostración:</b> así funcionaría su motor de reservas; no envía nada. Los días ocupados y los precios son de ejemplo.</span></p>
      <div class="sim" data-modulo="reserva">
        <div class="sim__respaldo">
          <p>Para reservar, cada apartamento tiene su ficha en la web de la casa, y Ángela atiende por teléfono, WhatsApp y correo.</p>
          <ul>
${D.apartamentos.map((a) => `            <li><a href="${a.url}" target="_blank" rel="noopener">Reservar ${esc(a.nombre)} de verdad${EXT}</a></li>`).join('\n')}
          </ul>
          <p>${TEL} · <a href="${WA('Hola, quería preguntar por los apartamentos.')}" target="_blank" rel="noopener">WhatsApp${EXT}</a> · ${CORREO}</p>
        </div>
      </div>
    </div>
  </section>`;

/* ---------- 5. cómo llegar ---------- */
function llegar() {
  const L = DIST.llegar;
  const ruta = (desde, s, texto) => `          <div><dt>Desde ${desde}</dt><dd><span class="t">${tiempoTxt(s.minutos)}</span><span class="km">${kmTxt(s.km)} km por carretera</span><p>${texto}</p></dd></div>`;
  const gps = `${CASA.lat.toFixed(6)}, ${CASA.lon.toFixed(6)}`;
  return `<section class="seccion seccion--alterna" id="llegar" aria-labelledby="t-llegar">
    <div class="env">
      <h2 class="sec-tit" id="t-llegar">Cómo llegar</h2>
      <p class="sec-sub">${esc(D.lugar.calle)}, ${esc(D.lugar.cp)} ${esc(D.lugar.municipio)} (${esc(D.lugar.provincia)}).</p>
      <div class="llegar">
        <dl class="rutas">
${ruta('Oviedo', L.oviedo, 'Por la A-63, la N-634 y la AS-15 hasta Cangas del Narcea; allí, la AS-213 valle del Naviego arriba.')}
${ruta('León, por Villablino', L.leon, 'Un kilómetro después de Villablino, la LE-497 hacia Cangas del Narcea y por el Puerto de Leitariegos.')}
${ruta('Galicia, por A Fonsagrada', L.fonsagrada, 'Por el Puerto del Palo. Con más kilómetros y mejor carretera, la autovía que llega a Ponferrada.')}
        </dl>
        <div>
          <div class="gps">
            <p class="gps__tit">Coordenadas para el GPS</p>
            <p class="gps__num cifra">${gps}</p>
            <button class="btn btn--linea btn--peq" type="button" id="gps-copiar" data-copiar="${gps}" hidden>${ico('copiar', 18)}<span>Copiar</span></button>
            <p class="fino">Las de la casa en el Catastro. Las de su web caen en la casa de al lado.</p>
          </div>
          <ul class="medios">
            <li>${ico('tel', 28)}${TEL}<small>Teléfono</small></li>
            <li>${ico('whatsapp', 28)}<a href="${WA('Hola, quería preguntar por los apartamentos.')}" target="_blank" rel="noopener">WhatsApp${EXT}</a><small>Al mismo número</small></li>
            <li>${ico('correo', 28)}${CORREO}<small>Correo</small></li>
          </ul>
          <div class="mapa" id="mapa" data-q="${esc(`${CASA.lat},${CASA.lon} (${D.nombre}, ${D.lugar.pueblo})`)}">
            <button class="mapa__btn" type="button" id="mapa-btn">${ico('mapa', 34)}<b>Ver el mapa</b><small>Se carga Google Maps, que puede poner sus cookies.</small></button>
          </div>
        </div>
      </div>
      <p class="fino">Tiempos y kilómetros de OSRM hasta la casa, sin tráfico ni paradas.</p>
    </div>
  </section>`;
}

/* ---------- pie: la vuelta cerrada (el objeto se completa) ---------- */
function pie() {
  const P = json('data/lugar-escena.json', SITIO).plano;
  return `<footer class="pie" id="pie">
  <div class="env">
    <figure class="pie__vuelta">
      <div class="pie__plano" data-pie-plano style="--ar:${(P.x1 - P.x0).toFixed(1)} / ${(P.z1 - P.z0).toFixed(1)}" role="img" aria-label="La vuelta por Villajur entera sobre la ortofoto del IGN, con el norte arriba: sale de la casa, sube por la orilla del Naviego hasta Villajur, cruza a Riegla y vuelve por el monte"></div>
      <figcaption><h2>De vuelta en casa</h2><p>La foto del principio era la puerta; la maqueta, el valle entero. ${coma(RUTA.largo_m / 1000)} km de puerta a puerta, por el molino y la iglesia.</p><p><a class="btn btn--marca" href="#fechas">Ver fechas</a></p></figcaption>
    </figure>
    <div class="pie__cols">
      <div><h2 class="pie__h">Dónde</h2><p>${esc(D.lugar.calle)}<br>${esc(D.lugar.cp)} ${esc(D.lugar.municipio)}, ${esc(D.lugar.provincia)}</p><p><a href="#llegar">Cómo llegar</a></p></div>
      <div><h2 class="pie__h">Reservas</h2><p>${TEL}<br><a href="${WA('')}" target="_blank" rel="noopener">WhatsApp${EXT}</a><br>${CORREO}</p></div>
      <div><h2 class="pie__h">La casa</h2><p><a href="#apartamentos">Los tres apartamentos</a><br><a href="#lugar">El lugar</a><br><a href="#fechas">Ver fechas</a></p><p>Dónde comer: el restaurante de la familia en Cangas, <a href="${D.restaurante.web}" target="_blank" rel="noopener">Casa del Río${EXT}</a> <span class="hueco-txt">(relación por confirmar)</span>.</p></div>
    </div>
    <p class="pie__creditos">Fotos: las de la web de la casa; las de dentro llevan un retoque de color común. Maqueta: relieve MDT05 y MDT25 y ortofoto PNOA © Instituto Geográfico Nacional (CC BY 4.0); casas © Dirección General del Catastro; caminos de la red del IGN (CC BY 4.0) y © colaboradores de OpenStreetMap (ODbL). La casa y su panera, modeladas a ojo desde sus fotos; los árboles, de la ortofoto con altura aproximada. El sol y la luna se calculan en tu navegador para Palacio de Naviego. Rutas en coche: OSRM sobre OpenStreetMap. Three.js (MIT). Iconos: Phosphor (MIT). Letras: Spline Sans y Spline Sans Mono (SIL OFL).</p>
    <div class="pie__legal">
      <nav aria-label="Legal"><a href="aviso-legal.html">Aviso legal</a><a href="privacidad.html">Privacidad</a><a href="cookies.html">Cookies</a><a href="accesibilidad.html">Accesibilidad</a><button type="button" id="abrir-cookies">Preferencias de cookies</button></nav>
      <p>© <span id="anno">${new Date().getFullYear()}</span> ${esc(D.nombre)} · Registro de turismo: <span class="hueco-txt">por confirmar</span></p>
    </div>
    <p class="pie__version">Esta es una de las versiones de la propuesta · <a href="../">Ver las demás</a></p>
  </div>
</footer>`;
}

/* ---------- cabecera ---------- */
const cabecera = () => `<header class="cab" id="cab">
  <div class="cab__in">
    <a class="marca" href="./" aria-label="Apartamentos Sierra: a la portada"><span class="marca__nombre">Apartamentos Sierra<span>Palacio de Naviego</span></span></a>
    <nav class="cab__nav" aria-label="Principal"><a href="#apartamentos">Apartamentos</a><a href="#lugar">El lugar</a><a href="#alrededor">Alrededor</a><a href="#llegar">Cómo llegar</a></nav>
    <a class="btn btn--marca cab__reservar" href="#fechas">Ver fechas</a>
    <button class="cab__menu" id="menu-btn" type="button" aria-expanded="false" aria-controls="menu-movil">Menú</button>
  </div>
  <div class="menu-movil" id="menu-movil" aria-hidden="true">
    <nav aria-label="Menú"><a href="#casa">La casa</a><a href="#apartamentos">Los tres apartamentos</a><a href="#lugar">El lugar</a><a href="#alrededor">Alrededor</a><a href="#opiniones">Lo que dicen</a><a href="#fechas">Ver fechas</a><a href="#llegar">Cómo llegar</a></nav>
    <p class="menu-movil__tel">${TEL}<a href="${WA('')}" target="_blank" rel="noopener">WhatsApp${EXT}</a>${CORREO}</p>
  </div>
</header>`;

/* ---------- los datos que leen los módulos ---------- */
function datos() {
  const j = (id, o) => `<script type="application/json" id="${id}">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
  const res = { contacto: { tel: C.telefono.tel, telTxt: C.telefono.texto, correo: C.correo, whatsapp: C.whatsapp }, simulador: D.simulador,
    apartamentos: D.apartamentos.map((a) => ({ id: a.id, nombre: a.nombre, plazas: a.plazas, porConfirmar: a.porConfirmar, m2: a.m2, url: a.url })) };
  const visor = {};
  for (const [id, filas] of Object.entries(GALERIA)) visor[id] = filas.flat().map((n) => { const F = FOTOS.get(n); return { n, w: F.ancho, h: F.alto, anchos: F.anchos, alt: F.alt }; });
  const dist = { casa: { lat: CASA.lat, lon: CASA.lon }, sitios: Object.fromEntries(DIST.orden.map((id) => { const s = DIST.sitios[id]; return [id, { nombre: s.nombre, tipo: s.tipo, lat: s.lat, lon: s.lon, km: s.km, recta: s.recta_km, minutos: s.minutos, carreteras: s.carreteras }]; })) };
  return [j('datos-reserva', res), j('datos-visor', visor), j('datos-alrededor', dist)].join('\n');
}

/* ---------- montar ---------- */
const partes = (html) => html.replace(/<!--parte:([^\s>]+)\s*-->/g, (m, r) => leer(r).trim());
let html = partes(leer('index.src.html'));
const rep = (marca, fn) => { if (!html.includes(marca)) throw new Error('Falta ' + marca); html = html.split(marca).join(fn()); };
html = html.replace('/*FOTOS-PORTADA*/{}', fotosCabeza());
rep('<!--cabecera-->', cabecera);
rep('<!--recorrido-->', recorrido);
rep('<!--alrededor-->', alrededor);
rep('<!--opiniones-->', opiniones);
rep('<!--fechas-->', fechas);
rep('<!--llegar-->', llegar);
rep('<!--pie-->', pie);
rep('<!--datos-->', datos);
fs.writeFileSync(path.join(RAIZ, 'index.html'), html);
console.log(`index.src.html → index.html (${(html.length / 1024).toFixed(0)} KB)`);

/* ---------- las legales: el texto de las de la raíz, con lo propio de esta versión ---------- */
const CAMBIOS = [
  [/ El nombre de piedra de la portada no es una foto:[^<]*/, ' La maqueta en 3D está hecha con el relieve y la ortofoto del Instituto Geográfico Nacional (CC BY 4.0) y las casas del Catastro; la casa y su panera, modeladas a ojo desde sus fotos.'],
  [/ La física de la portada usa Matter\.js \(licencia MIT\)\./, ' La maqueta usa Three.js (licencia MIT); los caminos, la red de transporte del IGN (CC BY 4.0).'],
  [/Las letras Anybody y Onest/, 'Las letras Spline Sans y Spline Sans Mono'],
  [/<h2>Las letras, el muro y el 3D<\/h2>/, '<h2>Las letras y la maqueta</h2>'],
  [/<p>Las letras, el muro de lajas de la portada \(y su física\), la hilada de distancias, el calendario y la escena en 3D se sirven[^<]*<\/p>/, '<p>Las letras, la maqueta en 3D (con su relieve, su ortofoto y sus casas), el plano, las distancias y el calendario se sirven desde esta misma web y se dibujan en tu navegador: no ponen cookies.</p>'],
  [/<p class="aviso">PENDIENTE: si la escena en 3D[^<]*<\/p>/, ''],
  [/el muro de la portada con dos botones[^,]*\),/, 'un botón para saltar el recorrido de la maqueta,'],
  [/, la hilada de distancias con flechas,/, ', las distancias en una lista de botones,'],
  [/ \(entonces el muro sale ya montado y quieto\)\. El muro, la hilada y el 3D son un apoyo/, ' (entonces la maqueta se queda en un plano quieto). La maqueta y el plano son un apoyo'],
  [/sierra-cookies/g, 'sierra-a-cookies'],
];
const LEGALES = { 'aviso-legal': 'Aviso legal', privacidad: 'Política de privacidad', cookies: 'Política de cookies', accesibilidad: 'Declaración de accesibilidad' };
for (const [f, titulo] of Object.entries(LEGALES)) {
  const src = leer(f + '.src.html', SITIO);
  let cuerpo = src.slice(src.indexOf('<h1>'), src.lastIndexOf('</div>\n</main>'));
  for (const [a, b] of CAMBIOS) cuerpo = cuerpo.replace(a, b);
  if (/Anybody|Onest|laja|Matter|muro|hilada/i.test(cuerpo)) throw new Error(f + ': queda texto de la otra versión');
  const pag = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex, nofollow">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titulo} · Apartamentos Sierra</title>
<link rel="stylesheet" href="css/fuentes.css">
<link rel="stylesheet" href="css/base.css">
<link rel="stylesheet" href="css/web.css">
<link rel="icon" href="img/favicon.svg" type="image/svg+xml">
</head>
<body class="legal-pag">
<header class="cab"><div class="cab__in"><a class="marca" href="./" aria-label="Apartamentos Sierra: a la portada"><span class="marca__nombre">Apartamentos Sierra<span>Palacio de Naviego</span></span></a><a class="btn btn--linea btn--peq" href="./" style="margin-left:auto">Volver a la portada</a></div></header>
<main class="legal"><div class="env">
${cuerpo.trim()}
</div></main>
<footer class="pie"><div class="env pie__legal"><nav aria-label="Legal"><a href="aviso-legal.html">Aviso legal</a><a href="privacidad.html">Privacidad</a><a href="cookies.html">Cookies</a><a href="accesibilidad.html">Accesibilidad</a></nav></div></footer>
</body>
</html>
`;
  fs.writeFileSync(path.join(RAIZ, f + '.html'), pag);
}
console.log('4 legales');
fs.writeFileSync(path.join(RAIZ, 'manifest.json'), JSON.stringify({ name: 'Apartamentos Sierra · Palacio de Naviego', short_name: 'Apartamentos Sierra', lang: 'es', start_url: './', display: 'browser', background_color: '#0E1518', theme_color: '#0E1518',
  icons: [{ src: 'img/icono-512.png', sizes: '512x512', type: 'image/png' }, { src: 'img/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }] }, null, 1));

/* ---------- prueba de la portada a pantalla completa (no se publica) ---------- */
if (PRUEBA) {
  const dir = path.join(RAIZ, 'ref/portada-grande');
  if (!fs.existsSync(path.join(dir, 'casa-dia-1920.jpg'))) throw new Error('Falta ref/portada-grande/casa-dia-1920.jpg: python -I -X utf8 scripts/fotos.py --prueba-portada');
  const f = FOTOS.get('casa-dia'), g = { ...f, ancho: 1920, alto: Math.round(f.alto * 1920 / f.ancho) };
  const viejo = fotoPortada('dia');
  FOTOS.set('casa-dia', { ...g, anchos: [1920] });
  let nuevo = fotoPortada('dia').replace(/img\/fotos\/casa-dia-1920\.(webp|jpg)/g, 'ref/portada-grande/casa-dia-1920.jpg').replace('<source type="image/webp"', '<source type="image/jpeg"');
  let p = html.replace(viejo, nuevo).replace('<head>', '<head>\n<base href="../../">').replace(/"dia":\{"comp":"lado"/, '"dia":{"comp":"completa"');
  if (p === html) throw new Error('no se pudo cambiar la portada');
  fs.writeFileSync(path.join(dir, 'index.html'), p);
  FOTOS.set('casa-dia', f);
  console.log('prueba → ref/portada-grande/index.html (portada de 1920 px, composición «completa»)');
}
execFileSync(process.execPath, [path.join(RAIZ, 'versionar.mjs')], { stdio: 'inherit' });
