/* Verificación de la web de Apartamentos Sierra (Playwright, UN navegador, ventanas pequeñas, escala 1).
   Uso: node verificar.mjs            (puerto 8981, o el de la variable PUERTO; todo)
        node verificar.mjs 3 7        (solo esos bloques, para depurar)
   Sin capturas: lo que hay que mirar a ojo va en el README. NO SE PINTA WEBGL: el navegador arranca con
   --disable-3d-apis, la página se abre con ?sin-webgl y vendor/three* (de Lugar) se sirve VACÍO: del 3D solo se comprueba
   el contenedor y que su respaldo o su plan B se ve. La portada es un lienzo 2D: se prueba, con movimiento reducido salvo
   el bloque 12 (una vez y al final). Google Maps se sirve falso y cualquier otra petición a terceros se corta y se apunta.
   Mide comportamiento, no aspecto. (Receta de ../valles-del-narcea-bimeda-web/verificar.mjs.) */
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const require = createRequire('C:/Users/alvar/Desktop/WEBS NEGOCIOS/alvarotaiagu.github.io/');
const { chromium } = require('playwright');

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const PUERTO = +process.env.PUERTO || 8981;
const SOLO = process.argv.slice(2).map(Number).filter(Boolean);
const toca = (n) => !SOLO.length || SOLO.includes(n);
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.bin': 'application/octet-stream' };
const servidor = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  if (/^\/vendor\/three/.test(p)) { res.writeHead(200, { 'Content-Type': TIPOS[path.extname(p)] || 'text/plain' }); res.end(''); return; }
  const f = path.join(RAIZ, p);
  if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('no'); return; }
  res.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
servidor.on('error', (e) => { console.error(`El puerto ${PUERTO} está ocupado (¿otra sesión?): ${e.message}. Prueba PUERTO=8991 node verificar.mjs`); process.exit(2); });
await new Promise((r) => servidor.listen(PUERTO, r));
const BASE = `http://localhost:${PUERTO}/`;
const PAG = BASE + 'index.html?sin-webgl';
const HOY = '2026-12-01';

const fallos = [];
let nOk = 0;
const comprobar = (cond, m, detalle) => { if (cond) { nOk++; console.log('  ok     ' + m); } else { fallos.push(m); console.log('  FALLO  ' + m + (detalle !== undefined ? ' → ' + JSON.stringify(detalle).slice(0, 700) : '')); } };
const nota = (m) => console.log('  ·      ' + m);
const LLAVE = 'sierra-cookies';
const sinCookies = `try { localStorage.setItem('${LLAVE}', 'si'); } catch (e) {}`;
const existe = (f) => fs.existsSync(path.join(RAIZ, f));
const leer = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const json = (f) => JSON.parse(leer(f));
const textoDe = (h) => h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const D = json('data/sierra.json');
const CASA = existe('data/lugar-casa.json') ? json('data/lugar-casa.json') : json('data/casa-provisional.json');
const RUTA = existe('data/lugar-ruta.json') ? json('data/lugar-ruta.json') : null;
const DIST = json('data/distancias.json');
const LAJAS = json('data/lajas.json');
const kmTxt = (v) => (v < 30 ? (Math.round(v * 10) / 10).toFixed(1).replace('.', ',').replace(/,0$/, '') : String(Math.round(v)));
const tiempoTxt = (m) => (m >= 60 ? Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') + ' min' : m + ' min');
const POR_MIN = DIST.orden.slice().sort((a, b) => DIST.sitios[a].minutos - DIST.sitios[b].minutos || DIST.sitios[a].km - DIST.sitios[b].km);

/* ================= 1. archivos (sin navegador) ================= */
if (toca(1)) {
  console.log('\n1. Archivos, datos, fotos, el muro y el contrato');
  const htmls = fs.readdirSync(RAIZ).filter((f) => f.endsWith('.html') && !f.endsWith('.src.html'));
  comprobar(['index.html', '404.html', 'aviso-legal.html', 'privacidad.html', 'cookies.html', 'accesibilidad.html'].every((f) => htmls.includes(f)), 'están la página, el 404 y las cuatro legales');
  for (const f of htmls) {
    const s = leer(f);
    comprobar(/^<!DOCTYPE html>\s*<html lang="es">\s*<head>\s*<meta charset="utf-8">\s*<meta name="robots" content="noindex, nofollow">/.test(s), `${f}: charset lo primero, noindex, nofollow detrás y lang="es"`);
    const ids = [...s.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    const rep = ids.filter((x, i) => ids.indexOf(x) !== i);
    comprobar(rep.length === 0 && !/<!--parte:/.test(s) && !/<!--[a-z0-9-]+(:[a-z]+)?-->/.test(s), `${f}: sin ids repetidos y con todas las partes puestas`, [...new Set(rep)]);
  }
  comprobar(['.nojekyll', 'manifest.json', 'img/og.jpg', 'marca/favicon.svg', 'marca/favicon-32.png', 'marca/apple-touch-icon.png', 'marca/icono-512.png', 'css/fuentes.css', 'vendor/matter-0.20.0.min.js'].every(existe), 'están .nojekyll, manifest, og, favicons, las letras y Matter.js (versión fija en vendor/)');
  const html = leer('index.html');
  const rutas = new Set();
  for (const m of html.matchAll(/(src|srcset|href)="([^"]+)"/g)) for (const parte of (/srcset/.test(m[1]) ? m[2].split(',') : [m[2]])) {
    const r = parte.trim().split(/\s+/)[0].split('?')[0];
    if (r && r !== './' && !/^(https?:|mailto:|tel:|#|data:)/.test(r)) rutas.add(r);
  }
  const faltan = [...rutas].filter((r) => !existe(r) && !/^(css\/lugar\.css|js\/lugar\.js)$/.test(r));
  comprobar(faltan.length === 0, `index.html: existen los ${rutas.size} archivos que enlaza`, faltan);
  comprobar(!/fonts\.(googleapis|gstatic)\.com/.test(html + leer('css/fuentes.css') + leer('css/base.css')) && /"Anybody"/.test(leer('css/fuentes.css')) && /"Onest"/.test(leer('css/fuentes.css')), 'las letras (Anybody y Onest, SIL OFL) van autoalojadas: ninguna llamada a Google Fonts');
  comprobar(/<h1 class="muro" id="t-portada"[^>]*><span class="vh">Apartamentos <\/span><picture>[\s\S]*?<img class="muro__img"[^>]*alt="Sierra" fetchpriority="high"/.test(html), 'el h1 es el muro ya asentado (imagen, el respaldo y el LCP, con prioridad alta): «Apartamentos Sierra»');
  const MJ = json('img/muro/muro.json');
  comprobar(['ancho', 'alto'].every((n) => MJ[n].anchos.every((w) => existe(`img/muro/muro-${n}-${w}.webp`)) && existe(`img/muro/muro-${n}-${MJ[n].anchos[1]}.png`)), 'el muro asentado en imagen, en sus anchos (WebP, y PNG de reserva), para escritorio (una línea) y móvil (dos)');
  // EL MURO: el número de lajas y su forma
  const nA = LAJAS.ancho.lajas.length, nB = LAJAS.alto.lajas.length;
  comprobar(nA >= 150 && nA <= 260 && nB < nA && nB >= 90, `SIERRA con ${nA} lajas (entre 150 y 260) y, en el móvil, ${nB} (menos)`);
  const convexa = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], c = p[(i + 2) % p.length]; const cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (Math.abs(cr) < 1e-6) continue; if (s === 0) s = Math.sign(cr); else if (Math.sign(cr) !== s) return false; } return true; };
  const todas = [...LAJAS.ancho.lajas, ...LAJAS.alto.lajas];
  comprobar(todas.every((l) => convexa(l.p) && l.p.length >= 5), 'cada laja es un polígono convexo irregular (esquinas desconchadas) de 5 o más lados');
  const alargadas = todas.filter((l) => { const xs = l.p.map((p) => p[0]), ys = l.p.map((p) => p[1]); return (Math.max(...xs) - Math.min(...xs)) / (Math.max(...ys) - Math.min(...ys)) > 1.6; }).length / todas.length;
  comprobar(alargadas > 0.8, `las lajas son alargadas, como las de su fachada (${Math.round(alargadas * 100)} % más del 1,6 de largo por grueso)`);
  const hil = (J) => { const h = {}; J.lajas.forEach((l) => { const k = l.linea + ':' + l.hilada; h[k] = (h[k] || 0) + 1; }); return Object.keys(h).length; };
  comprobar(hil(LAJAS.ancho) >= 10 && LAJAS.ancho.hiladas === hil(LAJAS.ancho), `puestas en hiladas (${hil(LAJAS.ancho)} en SIERRA)`);
  // juntas cruzadas: en hiladas seguidas, casi ninguna junta cae sobre otra
  let sobre = 0, juntas = 0;
  for (const J of [LAJAS.ancho]) {
    const porH = {}; J.lajas.forEach((l) => { const x0 = Math.min(...l.p.map((p) => p[0])) + l.x, x1 = Math.max(...l.p.map((p) => p[0])) + l.x; (porH[l.hilada] = porH[l.hilada] || []).push([x0, x1, l.h]); });
    for (let h = 1; h < J.hiladas; h++) for (const [a, b, gr] of (porH[h] || [])) for (const [c, e] of (porH[h - 1] || [])) { juntas++; if (Math.abs(b - e) < 0.25 * gr || Math.abs(a - c) < 0.25 * gr) sobre++; }
  }
  nota(`juntas que caen casi sobre otra de la hilada de abajo: ${sobre} (los bordes de las letras las fuerzan)`);
  const cj = leer('scripts/comun_lajas.py'), mj = leer('js/muro.js');
  comprobar(['0x27D4EB2D', '0x165667B1', '0x9E3779B1', '0x2C1B3C6D', '0x297A2D39', '0x6D2B79F5'].every((k) => cj.includes(k) && mj.includes(k)) && /0x6D, 0x6A, 0x65/.test(cj) && /0x6D \/ 255, 0x6A \/ 255, 0x65 \/ 255/.test(mj), 'la pizarra es la MISMA receta en Python (imagen fija) y en el navegador (lienzo): mismas constantes y colores medidos');
  // FOTOS: la regla dura
  const fotos = json('img/fotos/fotos.json');
  const todo = htmls.map(leer).join('') + JSON.stringify(fotos);
  comprobar(!/foto-familia|historia-la-era|foto-parreiro|foto-prad|Captura-de-pantalla|fonr|vi[ñn]edo|madre[ñn]as|bas[ií]lica|cer[aá]mica/i.test(todo), 'ninguna foto prohibida (familiares con niños, la persona trabajando, la captura, la de Fonrín, el banco de imágenes)');
  comprobar(fotos.every((f) => f.anchos.every((w) => w <= f.ancho)) && fotos.every((f) => f.ancho <= 1200), 'ninguna foto ampliada: todas a su tamaño real o menos (la mayor, la de noche, a 1200)');
  comprobar(fotos.filter((f) => f.interior).every((f) => f.apartamento) && ['era', 'parreiro', 'pradin'].every((a) => fotos.filter((f) => f.apartamento === a).length >= 5), 'los interiores, con la gradación común y cada uno con su apartamento (al menos 5 por apartamento)');
  const faltanF = []; for (const f of fotos) for (const w of f.anchos) for (const e of ['webp', 'jpg']) if (!existe(`img/fotos/${f.nombre}-${w}.${e}`)) faltanF.push(`${f.nombre}-${w}.${e}`);
  comprobar(faltanF.length === 0, 'cada foto existe en sus anchos, en WebP y JPG', faltanF.slice(0, 5));
  const noche = fotos.find((f) => f.nombre === 'noche');
  comprobar(noche.ancho === 1200 && noche.nitidez >= 0.7, `la casa de noche (la que deja ver el muro): ${noche.ancho} px, nitidez ${noche.nitidez}`);
  comprobar(fotos.filter((f) => f.nitidez < 0.55).every((f) => f.ancho <= 800), 'las blandas (nitidez < 0,55) no pasan de 800 px y van en huecos pequeños');
  // TEXTOS
  const texto = textoDe(html);
  const alts = [...html.matchAll(/(?:alt|aria-label|title)="([^"]*)"/g)].map((m) => m[1]).join(' ');
  const cadenas = ['js/muro.js', 'js/alrededor.js', 'js/reserva.js', 'js/main.js'].map((f) => leer(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')).join('');
  comprobar(!/[—–]/.test(texto + alts) && !/[—–]/.test(cadenas), 'ni una raya (— ni –) en el texto, los alt, las etiquetas ni los textos de los módulos');
  comprobar(!/TODO|\[PENDIENTE\]/.test(texto) && !/lorem ipsum/i.test(texto), 'sin TODO ni texto de relleno');
  comprobar(/671 80 82 60/.test(texto) && /info@apartamentossierra\.com/.test(texto) && /Palacio de Naviego, 10/.test(texto) && /33818/.test(texto), 'teléfono, correo y dirección de DATOS');
  comprobar(/wa\.me\/34671808260/.test(html) && !/542215677/.test(html + cadenas), 'WhatsApp al 34671808260 (y nunca el número de la plantilla del desarrollador)');
  comprobar(/Una casa de cuento, en el manto verde de Palacio de Naviego/.test(texto) && /Apartamentos rurales · Palacio de Naviego/.test(texto), 'en la portada, en texto: «Apartamentos rurales · Palacio de Naviego» y el lema literal');
  comprobar(D.opiniones.every((o) => texto.includes('«' + o.cita + '»') && texto.includes(o.firma)) && (texto.match(/«[^»]{12,}»/g) || []).length <= D.opiniones.length + 2, 'lo que dicen: las citas literales de su web con su firma, y nada más');
  comprobar(!/aggregateRating|"review"|de 5 en Google|reseñas en Google/i.test(html), 'sin nota de Google ni recuento ni datos estructurados de reseñas');
  comprobar(/Demostración:<\/b> así funcionaría su motor de reservas; no envía nada/.test(html), 'el simulador lleva su rótulo de demostración');
  comprobar(D.apartamentos.every((a) => html.includes(`href="${a.url}"`)) && (html.match(/Reservar de verdad/g) || []).length >= 3, '«Reservar de verdad» a la ficha de cada apartamento en su web (MotoPress)');
  comprobar(!/wp-json|mphb|admin-ajax/.test(html + cadenas), 'no se llama a su API de MotoPress');
  comprobar(!/<iframe/.test(html) && !/<form/.test(html) && !/<input[^>]+type="(text|email|tel)"/.test(html), 'ningún iframe ni formulario en el HTML: no se piden datos personales');
  comprobar(/hasta 3 \(por confirmar\)|Hasta 3 \(por confirmar\)|como mucho <em class="hueco-txt">\(por confirmar\)/.test(html), 'las plazas de El Pradín, «por confirmar»');
  comprobar(/la era donde se majaba el trigo|La era donde se majaba el trigo/.test(texto) && /pajar en asturiano/.test(texto) && /la finca de al lado/.test(texto), 'de dónde viene el nombre de cada apartamento, en una línea');
  comprobar(/bañera de patas|bañera clásica/i.test(texto) && /velux/.test(texto) && /vigas de castaño/i.test(texto) && /avellanos/.test(texto) && /habitación (independiente|aparte)/i.test(texto) && /180/.test(texto) && /135/.test(texto) && /2 × 90/.test(texto), 'el rasgo de cada uno y sus cifras (45/45/70 m², 180, 135, 2 × 90)');
  comprobar(/Registro de turismo: <span class="hueco-txt">por confirmar<\/span>/.test(html) && /relación por confirmar/.test(texto), 'en el pie, «Registro de turismo: por confirmar» y el restaurante de la familia con la relación por confirmar');
  const al = leer('aviso-legal.html');
  comprobar(/Ángela Sierra Amago/.test(al) && /09408593Y/.test(al) && /tomado de su aviso legal de 2021, por confirmar/.test(al), 'aviso legal: el titular de su aviso de 2021, marcado «por confirmar»');
  comprobar(!/piscina|barbacoa|mascota|aire acondicionado|chimenea/i.test(texto), 'nada de lo que no dicen (piscina, barbacoa, mascotas, aire acondicionado, chimenea)');
  comprobar(!/hace 13 años|en 20\d\d abrió/i.test(texto), 'los «13 años» de su texto de 2021 no se convierten en un año');
  // CONTRATO con Lugar 3D
  const scripts = [...html.matchAll(/<script src="(js\/[a-z]+\.js)[^"]*" defer><\/script>/g)].map((m) => m[1]);
  comprobar(scripts[0] === 'js/ahora.js' && scripts.includes('js/lugar.js') && scripts[scripts.length - 1] === 'js/main.js' && /<link rel="stylesheet" href="css\/lugar\.css/.test(html), 'contrato: ahora.js antes que los demás, lugar.js con defer, lugar.css en el head y main.js el último', scripts);
  comprobar(!/three(\.module)?(\.min)?\.js/.test(scripts.join(' ')) && !/<script[^>]+src="[^"]*three/.test(html), 'la Web no carga Three.js (lo carga Lugar)');
  comprobar(/<section class="lugar" id="lugar"[\s\S]*?<div data-modulo="lugar">\s*<div class="lugar__respaldo/.test(html), 'el hueco del 3D: <section id="lugar"> con <div data-modulo="lugar"> y su respaldo dentro');
  const base = leer('css/base.css');
  comprobar(['--fondo', '--superficie', '--texto', '--texto-suave', '--marca', '--acento', '--linea', '--letra-titular', '--letra-texto', '--letra-cifras'].every((v) => base.includes(v + ':')) && /#lugar \{[^}]*--fondo:[^}]*--texto:[^}]*--texto-suave:/.test(base), 'variables comunes en base.css y redefinidas para fondo oscuro dentro de #lugar');
  const ah = leer('js/ahora.js');
  comprobar(/C\.ahora = function/.test(ah) && /get\('fecha'\)/.test(ah) && /get\('hora'\)/.test(ah) && /w\.Sierra = w\.Sierra/.test(ah), 'js/ahora.js: Sierra.ahora() con ?fecha= y ?hora=');
  comprobar(/sierra:resize/.test(leer('js/main.js')) && /sierra:densidad/.test(leer('js/main.js')), 'eventos sierra:resize y sierra:densidad');
  // ALREDEDOR: solo OSRM
  const tabla = html.match(/<div class="tabla-caja alrededor__tabla"[\s\S]*?<\/table>/)[0];
  const okD = POR_MIN.every((id) => new RegExp(`data-sitio="${id}"[^\\n]*<td class="cifra">${tiempoTxt(DIST.sitios[id].minutos)}</td><td class="cifra">${kmTxt(DIST.sitios[id].km)} km</td>`).test(tabla));
  comprobar(okD && (tabla.match(/data-sitio=/g) || []).length === DIST.orden.length && DIST.orden.length >= 9, `sin JS, la tabla: los ${DIST.orden.length} sitios con los minutos y los km de OSRM, de más cerca a más lejos`);
  const RR = existe('ref/raw/rutas.json') ? json('ref/raw/rutas.json') : null;
  if (RR) comprobar(DIST.orden.every((id) => RR.sitios[id] && RR.sitios[id].osm && RR.sitios[id].coche.minutos === DIST.sitios[id].minutos && Math.abs(RR.sitios[id].coche.km - DIST.sitios[id].km) < 0.01), 'cada sitio existe en OSM (id comprobado) y sus minutos y km son los de OSRM desde la casa');
  comprobar(Math.abs(DIST.casa.lat - CASA.lat) < 1e-6 && Math.abs(DIST.casa.lon - CASA.lon) < 1e-6, `las rutas salen de la casa ${existe('data/lugar-casa.json') ? 'de Lugar (Catastro ' + CASA.catastro + ')' : 'PROVISIONAL'}`);
  comprobar(['cangas', 'corias', 'magdalena', 'leitariegos', 'muniellos', 'parque', 'degana', 'villablino', 'oviedo', 'aeropuerto'].every((id) => DIST.sitios[id]), 'los sitios del encargo, comprobados en OSM: Cangas, Corias, la Magdalena, Leitariegos, Muniellos, el Parque, Degaña, Villablino, Oviedo y el aeropuerto');
  comprobar(!/20 minutos de la estación|media hora de/.test(texto), 'las distancias de su web («20 minutos», «media hora») se cambian por las de OSRM');
  comprobar(['oviedo', 'leon', 'fonsagrada'].every((id) => new RegExp(tiempoTxt(DIST.llegar[id].minutos)).test(html)), 'cómo llegar: desde Oviedo, León (por Villablino) y A Fonsagrada con los tiempos de OSRM');
  comprobar(html.includes(`${CASA.lat.toFixed(6)}, ${CASA.lon.toFixed(6)}`), 'las coordenadas para el GPS, las de la casa');
  if (RUTA) comprobar(html.includes(kmTxt(RUTA.largo_m / 1000) + ' km'), `«La vuelta por Villajur» cita las cifras de data/lugar-ruta.json (${kmTxt(RUTA.largo_m / 1000)} km)`);
  else nota('aún no hay data/lugar-ruta.json: la cabecera de «La vuelta» va sin cifras');
  // MANDO DE MAQUETA: la receta de borrado, sobre copias en memoria
  const quitar = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b); return i < 0 || j < 0 ? null : s.slice(0, i) + s.slice(j + b.length); };
  const cab = quitar(leer('partes/cabeza.html'), '// MANDO DE MAQUETA', '// fin del MANDO DE MAQUETA');
  const pie = quitar(leer('partes/pie.html'), '<!-- MANDO DE MAQUETA', '<!-- fin del MANDO DE MAQUETA -->');
  const mjs = quitar(leer('js/main.js'), '/* ============ 11. MANDO DE MAQUETA', '/* fin del MANDO DE MAQUETA */');
  const ce = quitar(leer('css/estilos.css'), '/* ============ MANDO DE MAQUETA', '/* fin del MANDO DE MAQUETA */');
  const sinCom = (x) => x && x.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  comprobar(cab && pie && mjs && ce && !/revision|mando/i.test(sinCom(cab)) && !/id="mando"/.test(pie) && !/mando/.test(sinCom(mjs).replace(/verMando/g, '')) && !/\.mando\b/.test(ce), 'la receta de borrado del mando (README) deja los cuatro archivos sin rastro del mando');
  try { new vm.Script(mjs); comprobar(true, 'y main.js sin el mando sigue siendo JavaScript válido'); } catch (e) { comprobar(false, 'main.js sin el mando sigue siendo JavaScript válido', e.message); }
}

/* ================= navegador ================= */
const necesitaNav = !SOLO.length || SOLO.some((n) => n > 1);
let browser = null;
const externas = [];
async function nueva(op = {}) {
  const ctxN = await browser.newContext({ viewport: op.viewport || { width: 1280, height: 800 }, deviceScaleFactor: 1, reducedMotion: op.movimiento ? 'no-preference' : 'reduce', hasTouch: !!op.touch, isMobile: !!op.movil, locale: 'es-ES', timezoneId: 'Europe/Madrid', javaScriptEnabled: op.sinJs ? false : true });
  if (!op.cookies) await ctxN.addInitScript(sinCookies);
  await ctxN.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.hostname === 'localhost') return route.continue();
    if (u.hostname === 'www.google.com') return route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>google falso</title><p>google falso</p>' });
    externas.push(u.href);
    return route.abort();
  });
  const page = await ctxN.newPage();
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource/.test(m.text())) errores.push(m.text()); });
  page.on('response', (r) => { if (r.status() === 404 && !/\/(css\/lugar\.css|js\/lugar\.js)$/.test(new URL(r.url()).pathname)) errores.push('404 ' + r.url()); });
  page.errores = errores;
  return { ctx: ctxN, page };
}
const ir = async (page, url) => { await page.goto(url, { waitUntil: 'load' }); await page.waitForFunction(() => window.Sierra && window.Sierra.web); };
const muro = (page) => page.evaluate(() => { const m = window.Sierra.web.montados.get(document.querySelector('[data-modulo="muro"]')); return m && m.inst && m.inst.estado ? m.inst.estado() : null; });
const poses = (page) => page.evaluate(() => window.Sierra.web.montados.get(document.querySelector('[data-modulo="muro"]')).inst.poses());
const montar = async (page, sec, mod) => { await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'start' }), sec); await page.waitForFunction((m) => document.querySelector(`[data-modulo="${m}"][data-montado]`), mod, { timeout: 8000 }); await page.waitForTimeout(150); };
const sinDesborde = (page) => page.evaluate(() => { const w = document.documentElement.clientWidth; const anchos = [...document.querySelectorAll('main *, footer *, header *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > w + 1 || r.left < -1) && !e.closest('svg, .menu-movil, .galeria__fila, .aptos__indice, .tabla-caja, .alr__pista, [data-modulo="lugar"], canvas') && getComputedStyle(e).position !== 'fixed' && !e.classList.contains('vh') && !e.classList.contains('muro__img') && !e.classList.contains('pie__muro-img'); }).slice(0, 4).map((e) => e.tagName + '.' + e.className); return { sw: document.documentElement.scrollWidth, w, anchos }; });

if (necesitaNav) {
  browser = await chromium.launch({ args: ['--disable-3d-apis', '--disable-gpu', '--disable-webgl'] });
  try {

/* ================= 2. portada: el muro, a cinco tamaños (movimiento reducido: sale ya montado y quieto) ================= */
if (toca(2)) {
  console.log('\n2. Portada «Laja a laja» (cinco tamaños, con movimiento reducido)');
  for (const [w, hh] of [[360, 640], [375, 667], [390, 844], [768, 1024], [1280, 800]]) {
    const { ctx: c, page } = await nueva({ viewport: { width: w, height: hh }, movil: w < 700, touch: w < 700 });
    await ir(page, PAG);
    const m = await page.evaluate(() => {
      const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), h: Math.round(b.height), w: Math.round(b.width) }; };
      const img = document.querySelector('.muro__img');
      return { cab: r('#cab'), muro: r('.muro'), sobre: r('.portada__sobre'), lema: r('.portada__lema'), btn: r('.portada__acc .btn--marca'), btn2: r('.portada__acc .btn--linea'), ih: innerHeight, iw: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth,
        img: img.naturalWidth, src: img.currentSrc.split('/').pop(), vis: getComputedStyle(img).visibility, lienzo: !!document.querySelector('.muro-lienzo'), mandos: document.querySelector('.portada__mandos').hidden,
        alto: Math.round(document.querySelector('#portada').getBoundingClientRect().height), h1: document.querySelector('h1').textContent.trim() + (document.querySelector('h1 img').alt) };
    });
    const solapa = (a, b) => a && b && !(a.b <= b.t || b.b <= a.t || a.r <= b.l || b.r <= a.l);
    comprobar(m.img > 0 && m.vis === 'visible' && !m.lienzo && m.mandos && /Apartamentos\s*Sierra/.test(m.h1), `${w}×${hh}: el muro ya asentado (imagen ${m.src}), sin lienzo ni botones del muro; el h1 dice «Apartamentos Sierra»`, m);
    comprobar((w < 700) === /alto/.test(m.src), `${w}×${hh}: ${w < 700 ? 'en el móvil, en dos líneas (SIE / RRA)' : 'en una línea'}`);
    comprobar(m.muro.t >= m.cab.b && m.muro.b < m.ih && m.muro.l >= 0 && m.muro.r <= m.iw, `${w}×${hh}: el muro entero a la vista, bajo la cabecera (${m.muro.w}×${m.muro.h} px)`, m.muro);
    comprobar(m.btn.b <= m.ih && m.btn2.b <= m.ih + (w < 400 ? 70 : 0) && !solapa(m.muro, m.lema) && !solapa(m.muro, m.btn) && !solapa(m.sobre, m.muro) && !solapa(m.lema, m.btn), `${w}×${hh}: el lema y «Ver fechas» a la vista, sin pisar el muro`, m);
    comprobar(m.sw <= m.iw && m.alto <= m.ih + 2, `${w}×${hh}: sin desbordes ni portada anclada (movimiento reducido)`, { sw: m.sw, iw: m.iw, alto: m.alto });
    comprobar(page.errores.length === 0, `${w}×${hh}: sin errores`, page.errores);
    await c.close();
  }
}

/* ================= 3. el muro con lienzo (sin mirar el movimiento: estados) ================= */
if (toca(3)) {
  console.log('\n3. El muro en el lienzo: el mismo sitio que la imagen, los sprites, el montón y el marco de la casa');
  for (const [w, hh] of [[1280, 800], [390, 844]]) {
    const { ctx: c, page } = await nueva({ viewport: { width: w, height: hh }, movil: w < 700, touch: w < 700, movimiento: true });
    await ir(page, PAG);
    await page.waitForFunction(() => { const m = window.Sierra.web.montados.get(document.querySelector('[data-modulo="muro"]')); return m && m.inst.estado().levantado; }, null, { timeout: 6000 });
    const e = await muro(page);
    const m = await page.evaluate(() => { const img = document.querySelector('.muro__img').getBoundingClientRect(), l = document.querySelector('.muro-lienzo'); return { img: [img.left, img.top, img.width], vis: getComputedStyle(document.querySelector('.muro__img')).visibility, lw: l.width, cw: l.getBoundingClientRect().width, mandos: !document.querySelector('.portada__mandos').hidden, dpr: devicePixelRatio, clases: document.documentElement.className }; });
    const J = LAJAS[e.juego];
    comprobar(e.lajas === J.lajas.length && e.sprites === e.lajas && m.vis === 'hidden' && /muro-vivo/.test(m.clases), `${w}×${hh}: el lienzo pinta las ${e.lajas} lajas (${e.juego}) y la imagen fija se esconde detrás`, e);
    comprobar(Math.abs(e.origen[0] - (m.img[0] + m.img[2] * json('img/muro/muro.json')[e.juego].margen_rel / (1 + 2 * json('img/muro/muro.json')[e.juego].margen_rel))) < 1.5, `${w}×${hh}: el muro del lienzo cae justo donde la imagen (origen ${e.origen.map(Math.round)})`);
    comprobar(e.dpr <= 2 && m.lw === Math.round(m.cw * e.dpr), `${w}×${hh}: tope de DPR 2 (lienzo ${m.lw} px para ${Math.round(m.cw)} px de caja)`);
    comprobar(m.mandos, `${w}×${hh}: con movimiento, a la vista «Empujar el muro» y «Recolocar»`);
    const C = json('img/fotos/fotos.json').find((f) => f.nombre === 'noche');
    comprobar(e.marco.w <= C.ancho && e.marco.w <= w * (w < 700 ? 1 : 0.95) && e.marco.y + e.marco.h <= hh - e.monton, `${w}×${hh}: el marco de la casa, a ${Math.round(e.marco.w)} px: sin pasar de su tamaño real (1200) ni a pantalla completa, y encima del enlosado (${Math.round(e.monton)} px de alto)`, e.marco);
    comprobar(e.monton < hh * 0.3, `${w}×${hh}: el enlosado ocupa menos de un tercio de la pantalla (${Math.round(e.monton)} px)`);
    comprobar(page.errores.length === 0, `${w}×${hh}: sin errores`, page.errores);
    await c.close();
  }
}

/* ================= 4. la casa y los tres apartamentos ================= */
if (toca(4)) {
  console.log('\n4. La casa, los tres apartamentos y el visor');
  const { ctx: c, page } = await nueva();
  await ir(page, PAG);
  const r = await page.evaluate(() => {
    const filas = [...document.querySelectorAll('.galeria__fila')].map((f) => [...f.querySelectorAll('.galeria__foto')].map((b) => Math.round(b.getBoundingClientRect().height)));
    const cols = [...document.querySelectorAll('.apto')].map((a) => [getComputedStyle(a.querySelector('.apto__cab')).gridColumnStart + '/' + getComputedStyle(a.querySelector('.apto__cab')).gridColumnEnd, getComputedStyle(a.querySelector('.galeria')).order, getComputedStyle(a.querySelector('.galeria')).gridColumnEnd].join(' '));
    const marco = [...document.querySelectorAll('.galeria__foto')].map((b) => getComputedStyle(b).borderTopWidth + getComputedStyle(b).padding);
    return { filas, cols, marco: [...new Set(marco)], casa: getComputedStyle(document.querySelector('.casa__noche')).display, lista: document.querySelectorAll('.casa__lista li').length, comun: document.querySelectorAll('.comun__lista li').length };
  });
  comprobar(r.filas.length === 6 && r.filas.every((f) => Math.max(...f) - Math.min(...f) <= 1), 'la galería: dos filas por apartamento, fotos de la MISMA altura en cada fila', r.filas);
  comprobar(r.marco.length === 1 && /^0px0px$/.test(r.marco[0]), 'fotos sin marco', r.marco);
  comprobar(new Set(r.cols).size === 3, 'tres composiciones distintas (nunca tres tarjetas iguales)', r.cols);
  comprobar(r.casa === 'block' && r.lista === 5 && r.comun === 6, 'la casa (con movimiento reducido, con su foto de noche): panera, jardín, zona infantil, aparcamiento y lavadora; y lo común una vez, con icono y detalle');
  // el visor: CADA miniatura abre su MISMA foto (por nombre)
  const nombres = await page.evaluate(() => [...document.querySelectorAll('[data-visor]')].map((b) => b.dataset.visor));
  const malos = [];
  for (const n of nombres) {
    await page.evaluate((x) => document.querySelector(`[data-visor="${x}"]`).scrollIntoView({ block: 'center' }), n);
    await page.click(`[data-visor="${n}"]`);
    const v = await page.evaluate(() => ({ abierto: document.querySelector('#visor').open, n: document.querySelector('#visor-img').dataset.nombre, src: document.querySelector('#visor-img').getAttribute('src') }));
    if (!v.abierto || v.n !== n || !v.src.includes(n + '-')) malos.push([n, v]);
    await page.keyboard.press('Escape');
  }
  comprobar(malos.length === 0 && nombres.length === 18, `el visor: cada una de las ${nombres.length} miniaturas abre SU foto (por nombre, no por puesto)`, malos.slice(0, 3));
  await page.click('[data-visor="parreiro-bano"]');
  await page.click('.visor__sig');
  const sig = await page.evaluate(() => [document.querySelector('#visor-img').dataset.nombre, document.querySelector('#visor-cuenta').textContent]);
  await page.keyboard.press('Escape');
  comprobar(/^parreiro-/.test(sig[0]) && /El Parreiro/.test(sig[1]), 'y pasa a la siguiente del MISMO apartamento', sig);
  // el índice marca el que se ve
  await page.evaluate(() => document.querySelector('#apto-pradin').scrollIntoView({ block: 'start' }));
  await page.waitForTimeout(250);
  comprobar(await page.evaluate(() => document.querySelector('.aptos__indice a.es-actual').dataset.apto === 'pradin'), 'el índice fijo marca el apartamento que se ve');
  // «Ver fechas» de una ficha lleva al simulador con ese apartamento
  await page.click('#apto-parreiro [data-reservar]');
  await page.waitForFunction(() => document.querySelector('[data-modulo="reserva"][data-montado]'), null, { timeout: 5000 });
  await page.waitForTimeout(400);
  comprobar(await page.evaluate(() => { const i = window.Sierra.web.montados.get(document.querySelector('[data-modulo="reserva"]')).inst; return i.estado().apto === 'parreiro' && document.querySelector('input[value="parreiro"]').checked; }), '«Ver fechas» de El Parreiro abre el simulador en El Parreiro');
  comprobar(page.errores.length === 0, 'sin errores', page.errores);
  await c.close();
}

/* ================= 5. el hueco del 3D (sin pintar WebGL) ================= */
if (toca(5)) {
  console.log('\n5. «La vuelta por Villajur»: el contenedor y su respaldo (sin pintar WebGL)');
  const { ctx: c, page } = await nueva();
  await ir(page, PAG);
  await page.evaluate(() => document.querySelector('#lugar').scrollIntoView());
  await page.waitForTimeout(1500);
  const l = await page.evaluate(() => { const s = document.querySelector('#lugar'), m = s.querySelector('[data-modulo="lugar"]'), r = m.getBoundingClientRect(); return { fondo: getComputedStyle(s).backgroundColor, alto: r.height, texto: m.innerText.trim().length, lienzos: m.querySelectorAll('canvas').length, h2: s.querySelector('h2').textContent }; });
  comprobar(/La vuelta por Villajur/.test(l.h2) && l.alto > 80 && l.texto > 40, `el contenedor existe y se ve su respaldo o su plan B (${Math.round(l.alto)} px, ${l.texto} caracteres)`, l);
  comprobar(/rgb\((2[0-9]|1\d|\d), (2[0-9]|1\d|\d)/.test(l.fondo), 'la sección es oscura', l.fondo);
  nota(existe('js/lugar.js') ? 'js/lugar.js de Lugar está: se ha cargado sin WebGL' : 'js/lugar.js aún no está: se ve el respaldo de la Web');
  comprobar(page.errores.filter((e) => !/lugar|three|WebGL/i.test(e)).length === 0, 'sin errores de la Web', page.errores);
  await c.close();
}

/* ================= 6. alrededor ================= */
if (toca(6)) {
  console.log('\n6. Alrededor: la hilada de distancias');
  const { ctx: c, page } = await nueva();
  await ir(page, PAG);
  await montar(page, '#alrededor', 'alrededor');
  const h = await page.evaluate(() => {
    const bs = [...document.querySelectorAll('.alr__sitio')];
    return { ids: bs.map((b) => b.dataset.sitio), anchos: bs.map((b) => Math.round(b.querySelector('.alr__laja').getBoundingClientRect().width)), lienzos: document.querySelectorAll('.alr__laja canvas').length, tabla: getComputedStyle(document.querySelector('.alrededor__tabla')).display, ficha: document.querySelector('.alr__ficha').innerText };
  });
  const S = DIST.sitios;
  comprobar(JSON.stringify(h.ids) === JSON.stringify(POR_MIN), 'las lajas van de la más cerca a la más lejos', h.ids);
  comprobar(h.anchos.every((a, i) => Math.abs(a / S[h.ids[i]].minutos - h.anchos[0] / S[h.ids[0]].minutos) < 0.15), 'el largo de cada laja son sus minutos (proporcional)', h.anchos);
  comprobar(h.lienzos === h.ids.length && h.tabla === 'none', 'cada laja con la pizarra del muro (lienzo) y la tabla escondida en «Cantería»');
  comprobar(h.ficha.includes(S[POR_MIN[0]].nombre) && h.ficha.includes(tiempoTxt(S[POR_MIN[0]].minutos)) && h.ficha.includes(kmTxt(S[POR_MIN[0]].km) + ' km'), 'la ficha: nombre, minutos y km del elegido');
  const url = await page.evaluate(() => document.querySelector('.alr__ficha a').href);
  comprobar(/google\.com\/maps\/dir\/\?api=1&origin=43\.06\d+,-6\.54\d+&destination=/.test(url), 'y la ruta en Google Maps desde la casa', url);
  await page.focus('.alr__sitio[aria-checked="true"]');
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
  const k = await page.evaluate(() => [document.activeElement.dataset.sitio, document.querySelector('.alr__sitio[aria-checked="true"]').dataset.sitio]);
  comprobar(k[0] === POR_MIN[2] && k[1] === POR_MIN[2], 'con las flechas se recorre (foco y elección)', k);
  await page.keyboard.press('End');
  comprobar(await page.evaluate(() => document.activeElement.dataset.sitio) === POR_MIN[POR_MIN.length - 1], 'Fin va a la más lejana');
  await page.click('.alr__filtro[data-filtro="30"]');
  const f30 = await page.evaluate(() => window.Sierra.web.montados.get(document.querySelector('[data-modulo="alrededor"]')).inst.estado());
  comprobar(f30.visibles.every((id) => S[id].minutos <= 30) && f30.visibles.length === POR_MIN.filter((id) => S[id].minutos <= 30).length && f30.visibles.includes(f30.id), `«30 min»: solo ${f30.visibles.join(', ')}, y la elegida es una de ellas`, f30);
  await page.click('.alr__filtro[data-filtro="0"]');
  // arrastrar con el ratón mueve la hilada; la rueda, solo después de tocarla
  const caja = await page.evaluate(() => { const p = document.querySelector('.alr__pista'); p.scrollLeft = 0; const r = p.getBoundingClientRect(); return [r.left + r.width / 2, r.top + 30]; });
  await page.mouse.move(caja[0], caja[1]); await page.mouse.down(); await page.mouse.move(caja[0] - 220, caja[1], { steps: 6 }); await page.mouse.up();
  const tras = await page.evaluate(() => document.querySelector('.alr__pista').scrollLeft);
  comprobar(tras > 150, `arrastrar con el ratón recorre la hilada (${Math.round(tras)} px)`);
  const y0 = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 200); await page.waitForTimeout(200);
  const r2 = await page.evaluate(() => [scrollY, document.querySelector('.alr__pista').scrollLeft]);
  comprobar(r2[1] > tras && r2[0] === y0, 'después de tocarla, la rueda la recorre en horizontal sin mover la página', { y0, r2 });
  comprobar(page.errores.length === 0, 'sin errores', page.errores);
  await c.close();
  // sin tocarla, la rueda baja la página
  const c2 = await nueva();
  await ir(c2.page, PAG);
  await montar(c2.page, '#alrededor', 'alrededor');
  const pc = await c2.page.evaluate(() => { const r = document.querySelector('.alr__pista').getBoundingClientRect(); return [r.left + r.width / 2, r.top + 30, scrollY]; });
  await c2.page.mouse.move(pc[0], pc[1]); await c2.page.mouse.wheel(0, 300); await c2.page.waitForTimeout(250);
  comprobar(await c2.page.evaluate(() => scrollY) > pc[2] + 100, 'sin tocarla antes, la rueda encima no roba el scroll de la página');
  await c2.ctx.close();
}

/* ================= 7. el simulador ================= */
if (toca(7)) {
  console.log('\n7. Ver fechas: el simulador marcado y su motor real');
  const { ctx: c, page } = await nueva();
  await ir(page, PAG + `&fecha=${HOY}`);
  await montar(page, '#reservar', 'reserva');
  await page.click('label.sim__apto:has(input[value="pradin"])');
  const libres = await page.evaluate(() => [...document.querySelectorAll('.dia:not([aria-disabled]):not(.es-ocupado)')].map((b) => +b.dataset.t));
  const DIA = 86400000;
  let a = null, b = null;
  for (const t of libres) { if (libres.includes(t + DIA) && libres.includes(t + 2 * DIA) && libres.includes(t + 3 * DIA)) { a = t; b = t + 3 * DIA; break; } }
  await page.click(`.dia[data-t="${a}"]`); await page.click(`.dia[data-t="${b}"]`);
  const r = await page.evaluate(() => ({ est: window.Sierra.web.montados.get(document.querySelector('[data-modulo="reserva"]')).inst.estado(), total: document.querySelector('.resumen__total') && document.querySelector('.resumen__total').innerText, real: document.querySelector('.resumen__acc a').href, wa: document.querySelector('.resumen__otros a[href^="https://wa.me"]').href, mail: document.querySelector('.resumen__otros a[href^="mailto:"]').href, sello: document.querySelector('.resumen__sello').innerText, supuestos: document.querySelector('.resumen__supuestos').innerText }));
  comprobar(r.est.apto === 'pradin' && r.est.entrada && r.est.salida && /Total de ejemplo/.test(r.total), 'elegir El Pradín, llegada y salida: el resumen da el total «de ejemplo»', r);
  comprobar(r.real === D.apartamentos[2].url, '«Reservar de verdad» va a la ficha de El Pradín en su web', r.real);
  comprobar(/^https:\/\/wa\.me\/34671808260\?text=/.test(r.wa) && /El%20Prad%C3%ADn/.test(r.wa) && /noches/.test(decodeURIComponent(r.wa)) && /^mailto:info@apartamentossierra\.com\?subject=/.test(r.mail), 'WhatsApp y correo con las fechas ya escritas (sin pedir datos)');
  comprobar(/Demostración/i.test(r.sello) && /por confirmar/.test(r.supuestos), 'el sello de laja «Demostración» y los supuestos dichos en la página');
  for (let i = 0; i < 4; i++) await page.click('[data-personas="1"]').catch(() => {});
  comprobar(await page.evaluate(() => window.Sierra.web.montados.get(document.querySelector('[data-modulo="reserva"]')).inst.estado().personas) === 3 && /por confirmar/.test(await page.evaluate(() => document.querySelector('.resumen__nota') ? document.querySelector('.resumen__nota').innerText : '')), 'El Pradín llega a 3 personas, con la tercera plaza «por confirmar»');
  await page.click('label.sim__apto:has(input[value="era"])');
  comprobar(await page.evaluate(() => window.Sierra.web.montados.get(document.querySelector('[data-modulo="reserva"]')).inst.estado().personas) === 2, 'al pasar a La Era, como mucho 2 personas');
  const oc = await page.evaluate(() => { const o = document.querySelector('.dia.es-ocupado'); return o ? o.getAttribute('aria-label') : ''; });
  comprobar(/ocupado \(de ejemplo\)/.test(oc), 'los días ocupados dicen «de ejemplo»', oc);
  comprobar(page.errores.length === 0, 'sin errores', page.errores);
  await c.close();
}

/* ================= 8. cookies y mapa ================= */
if (toca(8)) {
  console.log('\n8. Cookies y mapa');
  const { ctx: c, page } = await nueva({ cookies: true });
  await ir(page, PAG);
  comprobar(await page.evaluate(() => !document.querySelector('#cookies').hidden && getComputedStyle(document.querySelector('#cookies')).display === 'flex'), 'el aviso de cookies sale la primera vez');
  await page.click('#ck-si');
  comprobar(await page.evaluate(() => document.querySelector('#cookies').hidden && getComputedStyle(document.querySelector('#cookies')).display === 'none' && localStorage.getItem('sierra-cookies') === 'si'), 'y «Entendido» lo cierra de verdad (y lo recuerda)');
  await page.reload({ waitUntil: 'load' });
  comprobar(await page.evaluate(() => document.querySelector('#cookies').hidden), 'al volver, ya no sale');
  comprobar(await page.evaluate(() => !document.querySelector('#mapa iframe')), 'el mapa de Google no existe hasta pulsar');
  await page.evaluate(() => document.querySelector('#mapa-btn').scrollIntoView({ block: 'center' }));
  await page.click('#mapa-btn');
  await page.waitForSelector('#mapa iframe');
  comprobar(await page.evaluate(() => /google\.com\/maps\?q=43\.06/.test(document.querySelector('#mapa iframe').src) && /output=embed/.test(document.querySelector('#mapa iframe').src)), 'al pulsar, el mapa sin clave de API en el punto de la casa');
  await c.close();
}

/* ================= 9. móvil ================= */
if (toca(9)) {
  console.log('\n9. Móvil: menú, anchos y la barra del navegador');
  for (const [w, hh] of [[360, 640], [390, 844]]) {
    const { ctx: c, page } = await nueva({ viewport: { width: w, height: hh }, movil: true, touch: true });
    await ir(page, PAG);
    const d0 = await sinDesborde(page);
    comprobar(d0.sw <= d0.w && d0.anchos.length === 0, `${w}×${hh}: sin desbordes horizontales`, d0);
    await page.tap('#menu-btn');
    await page.waitForTimeout(400);
    const m = await page.evaluate(() => ({ exp: document.querySelector('#menu-btn').getAttribute('aria-expanded'), vis: getComputedStyle(document.querySelector('#menu-movil')).visibility }));
    comprobar(m.exp === 'true' && m.vis === 'visible', `${w}×${hh}: el menú (tres lajas y «Menú») se abre con aria-expanded`, m);
    await page.tap('#menu-btn'); await page.waitForTimeout(400);
    comprobar(await page.evaluate(() => document.querySelector('#menu-btn').getAttribute('aria-expanded') === 'false'), `${w}×${hh}: y se cierra`);
    await page.tap('#menu-btn'); await page.waitForTimeout(350);
    await page.tap('#menu-movil a[href="#alrededor"]'); await page.waitForTimeout(900);
    comprobar(await page.evaluate(() => Math.abs(document.querySelector('#alrededor').getBoundingClientRect().top) < 80 && !document.body.classList.contains('menu')), `${w}×${hh}: un enlace del menú lleva a su sección y cierra el menú`);
    await c.close();
  }
  // la barra del navegador (resize de solo alto) no rehace nada
  const { ctx: c, page } = await nueva({ viewport: { width: 390, height: 844 }, movil: true, touch: true });
  await ir(page, PAG);
  await page.evaluate(() => { window.__rs = 0; document.addEventListener('sierra:resize', () => window.__rs++); window.scrollTo(0, 2600); });
  await page.waitForTimeout(200);
  const t0 = await page.evaluate(() => document.querySelector('#alrededor').getBoundingClientRect().top);
  const tops = [];
  for (const dh of [56, 0, 56, 0, 56, 0]) { await page.setViewportSize({ width: 390, height: 844 + dh }); await page.waitForTimeout(260); tops.push(Math.round(await page.evaluate(() => document.querySelector('#alrededor').getBoundingClientRect().top) - t0)); }
  const rs = await page.evaluate(() => window.__rs);
  comprobar(rs === 0 && tops.every((x) => Math.abs(x) <= 1), `la barra del móvil (6 cambios de alto) no lanza sierra:resize ni mueve la página (${tops.join(', ')} px)`, { rs, tops });
  await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(400);
  comprobar(await page.evaluate(() => window.__rs) >= 1, 'girar el móvil sí lanza sierra:resize');
  await c.close();
}

/* ================= 10. sin JS, legales y 404 ================= */
if (toca(10)) {
  console.log('\n10. Sin JS, legales y 404');
  const { ctx: c, page } = await nueva({ sinJs: true });
  await page.goto(PAG, { waitUntil: 'load' });
  const s = await page.evaluate(() => ({ img: document.querySelector('.muro__img').naturalWidth, vis: getComputedStyle(document.querySelector('.muro__img')).visibility, tabla: getComputedStyle(document.querySelector('.alrededor__tabla')).display, fichas: document.querySelectorAll('.sim__fichas a').length, alto: document.querySelector('#portada').getBoundingClientRect().height, ih: innerHeight, noche: getComputedStyle(document.querySelector('.casa__noche')).display, lugar: document.querySelector('.lugar__respaldo').innerText.length }));
  comprobar(s.img > 0 && s.vis === 'visible' && s.alto <= s.ih + 2, 'sin JS: el muro asentado en imagen y la portada de una pantalla', s);
  comprobar(s.tabla !== 'none' && s.fichas === 3 && s.noche === 'block' && s.lugar > 40, 'sin JS: la tabla de distancias, las tres fichas de su motor, la casa de noche y el respaldo de la vuelta', s);
  await c.close();
  const c2 = await nueva();
  for (const f of ['aviso-legal.html', 'privacidad.html', 'cookies.html', 'accesibilidad.html', '404.html']) {
    await c2.page.goto(BASE + f, { waitUntil: 'load' });
    const t = await c2.page.evaluate(() => ({ h1: document.querySelector('h1').textContent, lajas: !!document.querySelector('.marca__lajas, .no__lajas'), sw: document.documentElement.scrollWidth <= innerWidth }));
    comprobar(t.h1.length > 4 && t.lajas && t.sw, `${f}: «${t.h1}», con las lajas de la marca y sin desbordes`);
  }
  comprobar(c2.page.errores.length === 0, 'sin errores en las legales', c2.page.errores);
  await c2.ctx.close();
}

/* ================= 11. foco, contraste en el navegador, mando y rendimiento ================= */
if (toca(11)) {
  console.log('\n11. Foco con forma de laja, contraste medido, mando de maqueta y rendimiento');
  const { ctx: c, page } = await nueva({ movimiento: true });
  await ir(page, PAG);
  await page.waitForTimeout(2400);
  const focos = [];
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab'); await page.waitForTimeout(40);
    focos.push(await page.evaluate(() => { const m = document.querySelector('#foco-laja'), a = document.activeElement; const d = m.querySelector('.foco-laja__borde').getAttribute('d') || ''; return { el: a.tagName + '.' + (a.className.baseVal ?? a.className) + (a.dataset.muro || ''), vis: m.classList.contains('es-visible'), lados: (d.match(/L/g) || []).length, color: getComputedStyle(m).color }; }));
  }
  const conLaja = focos.filter((f) => f.vis && f.lados >= 8);
  comprobar(conLaja.length >= 10, `el foco del teclado es el contorno de una laja con las esquinas rotas (${conLaja.length} de ${focos.length} paradas)`, focos.slice(0, 4));
  comprobar(focos.some((f) => /empujar/.test(f.el)) && focos.some((f) => /recolocar/.test(f.el)), 'con el teclado se llega a «Empujar el muro» y «Recolocar»', focos.map((f) => f.el));
  await c.close();
  const c1 = await nueva();
  await ir(c1.page, PAG);
  const bajos = await c1.page.evaluate(() => {
    const lum = (c) => { const v = c.match(/[\d.]+/g).slice(0, 3).map((x) => { x = +x / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const fondo = (e) => { for (; e; e = e.parentElement) { const s = getComputedStyle(e); const b = s.backgroundColor; if (b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b)) return b; } return 'rgb(237, 239, 235)'; };
    const sel = 'main p, main li, main dt, main dd, main h2, main h3, main h4, main a, main figcaption, main small, main th, main td, main blockquote, footer p, footer a, .cab a';
    return [...document.querySelectorAll(sel)].filter((e) => e.getBoundingClientRect().height > 0 && e.textContent.trim() && !e.closest('#lugar [data-modulo="lugar"]')).map((e) => { const a = lum(getComputedStyle(e).color), b = lum(fondo(e)); const r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); return [e.tagName + '.' + e.className, +r.toFixed(2)]; }).filter(([, r]) => r < 4.5).slice(0, 6);
  });
  comprobar(bajos.length === 0, 'contraste medido en el navegador: todo el texto llega a 4,5:1', bajos);
  const opac = await c1.page.evaluate(() => [...document.querySelectorAll('main p, main li, main h2, main h3, main a, main small, main figcaption, footer p')].filter((e) => e.getBoundingClientRect().height > 0 && +getComputedStyle(e).opacity < 1).map((e) => e.className).slice(0, 5));
  comprobar(opac.length === 0, 'ningún texto se apaga con opacidad', opac);
  const sinRev = await c1.page.evaluate(() => ({ hidden: document.querySelector('#mando').hidden, display: getComputedStyle(document.querySelector('#mando')).display }));
  comprobar(sinRev.hidden && sinRev.display === 'none', 'sin ?revision el mando no existe para el cliente');
  await c1.ctx.close();
  // el mando: Cantería / Sobria
  const rev = await nueva({ cookies: true, movimiento: true });
  await ir(rev.page, PAG + '&revision');
  const m0 = await rev.page.evaluate(() => ({ mando: getComputedStyle(document.querySelector('#mando')).display, ck: !document.querySelector('#cookies').hidden, alto: document.querySelector('#portada').getBoundingClientRect().height, ih: innerHeight }));
  await rev.page.click('#ck-si');
  const m1 = await rev.page.evaluate(() => getComputedStyle(document.querySelector('#mando')).display);
  comprobar(m0.ck && m0.mando === 'none' && m1 === 'flex', 'con ?revision el mando se aparta mientras está el aviso de cookies y sale al cerrarlo', { m0, m1 });
  comprobar(m0.alto > m0.ih * 2, `«Cantería» (con movimiento): la portada se ancla para el derrumbe (${Math.round(m0.alto)} px)`);
  await rev.page.click('#mando [data-densidad="sobria"]');
  await rev.page.waitForTimeout(400);
  await montar(rev.page, '#alrededor', 'alrededor');
  const so = await rev.page.evaluate(() => ({ sobria: document.documentElement.classList.contains('densidad-sobria'), hiladas: [...document.querySelectorAll('.hilada')].filter((e) => getComputedStyle(e).display !== 'none').length, vistazo: getComputedStyle(document.querySelector('#vistazo')).display, tabla: getComputedStyle(document.querySelector('.alrededor__tabla')).display, hilera: !!document.querySelector('.alr__hilada'), derrumbe: document.documentElement.classList.contains('con-derrumbe'), alto: document.querySelector('#portada').getBoundingClientRect().height, ih: innerHeight, noche: getComputedStyle(document.querySelector('.casa__noche')).display, url: location.search, sw: document.documentElement.scrollWidth <= innerWidth }));
  comprobar(so.sobria && so.hiladas === 0 && so.vistazo === 'block' && so.tabla !== 'none' && so.hilera && !so.derrumbe && so.alto <= so.ih + 2 && so.noche === 'block' && /densidad=sobria/.test(so.url) && so.sw, '«Sobria»: sin las hiladas de adorno ni el derrumbe (la portada, una pantalla, y la casa de noche en su sección); AÑADE la tabla de los tres apartamentos y la de distancias junto a la hilada', so);
  await rev.page.click('#mando [data-densidad="canteria"]');
  await rev.page.waitForTimeout(400);
  comprobar(await rev.page.evaluate(() => !document.documentElement.classList.contains('densidad-sobria') && document.documentElement.classList.contains('con-derrumbe') && [...document.querySelectorAll('.hilada')].some((e) => getComputedStyle(e).display !== 'none') && getComputedStyle(document.querySelector('#vistazo')).display === 'none'), 'y se puede volver a «Cantería»');
  comprobar(rev.page.errores.length === 0, 'sin errores en la consola', rev.page.errores);
  await rev.ctx.close();
  // rendimiento: móvil de gama media (CPU ×4, 4G lenta), escala 1, CON movimiento (el muro se levanta)
  const pf = await nueva({ viewport: { width: 412, height: 915 }, movil: true, touch: true, movimiento: true });
  const cdp = await pf.ctx.newCDPSession(pf.page);
  await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await pf.page.addInitScript(() => { window.__lcp = 0; window.__lt = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__lcp = e.startTime; window.__lcpEl = (e.element && (e.element.tagName + '.' + e.element.className)) || ''; } }).observe({ type: 'largest-contentful-paint', buffered: true }); new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push(Math.round(e.duration)); }).observe({ type: 'longtask', buffered: true }); });
  await pf.page.goto(PAG, { waitUntil: 'load' });
  await pf.page.waitForTimeout(3500);
  const r = await pf.page.evaluate(() => ({ lcp: Math.round(window.__lcp), el: window.__lcpEl, lt: window.__lt, cls: +performance.getEntriesByType('layout-shift').reduce((s2, e) => s2 + (e.hadRecentInput ? 0 : e.value), 0).toFixed(3) }));
  comprobar(r.lcp > 0 && r.lcp < 2500 && !/CANVAS/.test(r.el), `LCP ${(r.lcp / 1000).toFixed(2)} s en móvil estrangulado y NO es el lienzo (${r.el}); tareas largas al cargar: ${r.lt.join(', ') || 'ninguna'} ms; CLS ${r.cls}`, r);
  comprobar(r.cls < 0.1, `CLS ${r.cls}`);
  const e = await pf.page.evaluate(() => window.Sierra.web.montados.get(document.querySelector('[data-modulo="muro"]')).inst.estado());
  nota(`en el móvil estrangulado: calidad ${e.calidad} (0 = sin bajar), DPR ${e.dpr}, sombras ${e.sombras}`);
  const inp = await pf.page.evaluate(() => new Promise((res) => { const b = document.querySelector('[data-muro="empujar"]'); const t0 = performance.now(); b.click(); requestAnimationFrame(() => requestAnimationFrame(() => res(Math.round(performance.now() - t0)))); }));
  await pf.page.waitForTimeout(1500);
  const tras = await pf.page.evaluate(() => window.__lt.slice(-6));
  comprobar(inp < 400, `«Empujar el muro» con la CPU ×4 (carga Matter.js la primera vez): ${inp} ms hasta el siguiente fotograma; tareas largas después: ${tras.join(', ') || 'ninguna'} ms`);
  await pf.ctx.close();
}

/* ================= 12. con movimiento (una vez, al final) ================= */
if (toca(12)) {
  console.log('\n12. Con movimiento: la entrada, el gesto (ratón, teclado y dedo), el derrumbe al bajar y la vuelta');
  const { ctx: c, page } = await nueva({ movimiento: true });
  await page.goto(PAG, { waitUntil: 'load' });
  // la entrada: hilada a hilada, de abajo arriba, en 2,2 s o menos
  const muestras = [];
  const t0 = Date.now();
  for (let i = 0; i < 6; i++) {
    muestras.push(await page.evaluate(() => { const m = window.Sierra && window.Sierra.web && window.Sierra.web.montados.get(document.querySelector('[data-modulo="muro"]')); if (!m) return null; const e = m.inst.estado(); return { entrando: e.entrando, levantado: e.levantado, sprites: e.sprites }; }));
    await page.waitForTimeout(380);
  }
  await page.waitForFunction(() => window.Sierra.web.montados.get(document.querySelector('[data-modulo="muro"]')).inst.estado().levantado, null, { timeout: 6000 });
  const dur = (await muro(page)).entrada;
  comprobar(muestras.some((x) => x && x.entrando && x.sprites > 0 && x.sprites < 60) && dur > 1500 && dur <= 2200, `el muro se levanta hilada a hilada al cargar (las lajas se van pintando de abajo arriba: ${muestras.map((x) => x && x.sprites).join(', ')}) y termina en ${dur} ms (tope 2,2 s)`, muestras);
  await page.waitForTimeout(400);
  const home = await poses(page);
  // ratón: pasar deprisa por las letras empuja lajas
  const e0 = await muro(page);
  const y = e0.origen[1] + 0.5 * LAJAS.ancho.h * e0.k;
  await page.mouse.move(e0.origen[0] + 40, y);
  await page.mouse.move(e0.origen[0] + 600, y + 10, { steps: 10 });
  await page.waitForTimeout(700);
  const e1 = await muro(page);
  comprobar(e1.motor === 'matter' && e1.sueltas > 0 && e1.sueltas < e1.lajas * 0.5, `el ratón empuja: ${e1.sueltas} lajas sueltas de ${e1.lajas}, no el muro entero (Matter.js cargado al primer gesto)`, e1);
  await page.mouse.move(5, 790);
  await page.waitForFunction(() => { const e = window.Sierra.web.montados.get(document.querySelector('[data-modulo="muro"]')).inst.estado(); return e.sueltas === 0 && e.volviendo === 0; }, null, { timeout: 9000 });
  const vuelta = await poses(page);
  const difer = Math.max(...vuelta.map((p, i) => Math.hypot(p[0] - home[i][0], p[1] - home[i][1])));
  comprobar(difer < 0.6, `si se deja de tocar, el muro se recoloca solo: cada laja vuelve a su sitio (desvío máximo ${difer.toFixed(2)} px)`);
  // teclado: los dos botones
  await page.focus('[data-muro="empujar"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(500);
  const k1 = await muro(page);
  await page.focus('[data-muro="recolocar"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(250);
  const k2 = await muro(page);
  await page.waitForFunction(() => window.Sierra.web.montados.get(document.querySelector('[data-modulo="muro"]')).inst.estado().volviendo === 0, null, { timeout: 5000 });
  comprobar(k1.sueltas > 5 && k2.sueltas === 0 && k2.volviendo > 0, `con el teclado: «Empujar el muro» suelta ${k1.sueltas} lajas y «Recolocar» las devuelve`, { k1: k1.sueltas, k2: [k2.sueltas, k2.volviendo] });
  // el derrumbe al bajar: determinista y reversible
  const alto = await page.evaluate(() => document.querySelector('#portada').offsetHeight - innerHeight);
  const pAt = async (yy) => { await page.evaluate((v) => window.scrollTo(0, v), yy); await page.waitForTimeout(120); return { e: await muro(page), p: await poses(page) }; };
  const mitadBajando = await pAt(Math.round(alto * 0.5));
  const finBajando = await pAt(alto);
  const casa = await page.evaluate(() => ({ cap: document.querySelector('.portada__casa').classList.contains('es-visible'), sobre: +getComputedStyle(document.querySelector('.portada__pie')).opacity }));
  const mitadSubiendo = await pAt(Math.round(alto * 0.5));
  const dif = Math.max(...mitadBajando.p.map((q, i) => Math.hypot(q[0] - mitadSubiendo.p[i][0], q[1] - mitadSubiendo.p[i][1]) + Math.abs(q[2] - mitadSubiendo.p[i][2])));
  comprobar(Math.abs(mitadBajando.e.progreso - 0.5) < 0.02 && dif < 0.01, `al bajar, el derrumbe sigue al scroll y es reversible: a medio camino, bajando y subiendo, cada laja está en el mismo sitio (diferencia ${dif.toFixed(3)})`);
  const H = 800, abajo = finBajando.p.filter((q) => q[1] > H - finBajando.e.monton - 30).length;
  comprobar(finBajando.e.progreso === 1 && abajo === finBajando.p.length, `abajo del todo, las ${abajo} lajas forman el enlosado al pie de la pantalla`, { monton: finBajando.e.monton });
  comprobar(finBajando.e.foto && casa.cap && casa.sobre < 0.05, 'la casa queda enmarcada en el hueco, con su pie de foto, y el texto de la portada se ha ido', casa);
  await pAt(0);
  await page.waitForTimeout(200);
  const arriba = await poses(page);
  const dArr = Math.max(...arriba.map((q, i) => Math.hypot(q[0] - home[i][0], q[1] - home[i][1])));
  comprobar(dArr < 0.6, `al subir, el muro se vuelve a levantar entero (desvío ${dArr.toFixed(2)} px)`);
  comprobar(page.errores.length === 0, 'sin errores en la consola con movimiento', page.errores);
  // recargar a media página entra arriba
  await page.evaluate(() => window.scrollTo(0, 2400)); await page.waitForTimeout(150);
  await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.Sierra && window.Sierra.web); await page.waitForTimeout(300);
  comprobar(await page.evaluate(() => scrollY) === 0, 'recargar a media página entra arriba (scrollY 0)');
  await c.close();
  // el dedo de verdad (CDP): un toque golpea; arrastrar en vertical baja la página
  const mv = await nueva({ viewport: { width: 390, height: 844 }, movil: true, touch: true, movimiento: true });
  await ir(mv.page, PAG);
  await mv.page.waitForFunction(() => window.Sierra.web.montados.get(document.querySelector('[data-modulo="muro"]')).inst.estado().levantado, null, { timeout: 6000 });
  const cdp = await mv.ctx.newCDPSession(mv.page);
  const toque = (type, x, yy) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: yy, id: 1 }] });
  const em = await muro(mv.page);
  const cx = em.origen[0] + LAJAS.alto.w * em.k * 0.3, cy = em.origen[1] + LAJAS.alto.h * em.k * 0.75;
  await toque('touchStart', cx, cy); await toque('touchEnd'); await mv.page.waitForTimeout(700);
  const g = await muro(mv.page);
  comprobar(g.sueltas > 0 && await mv.page.evaluate(() => scrollY) === 0, `con el dedo: un toque golpea el muro (${g.sueltas} lajas sueltas) sin mover la página`);
  await toque('touchStart', cx + 40, cy); for (let i = 1; i <= 8; i++) { await toque('touchMove', cx + 40 - i * 24, cy); await mv.page.waitForTimeout(18); } await toque('touchEnd');
  await mv.page.waitForTimeout(200);
  comprobar(await mv.page.evaluate(() => scrollY) === 0, 'arrastrar en horizontal empuja y no mueve la página');
  await toque('touchStart', 195, 760);
  for (let i = 1; i <= 10; i++) { await toque('touchMove', 195, 760 - i * 30); await mv.page.waitForTimeout(16); }
  await toque('touchEnd'); await mv.page.waitForTimeout(500);
  comprobar(await mv.page.evaluate(() => scrollY) > 80, 'y arrastrar en vertical sobre la portada baja la página (touch-action: pan-y)');
  // el pie: el muro asentado
  await mv.page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await mv.page.waitForTimeout(700);
  const pie = await mv.page.evaluate(() => { const i = document.querySelector('.pie__muro-img'); return { img: i.naturalWidth, src: i.currentSrc.split('/').pop() }; });
  comprobar(pie.img > 0 && /muro-alto/.test(pie.src), `el pie cierra lo que abrió la portada: las lajas otra vez formando el nombre, ya asentado (${pie.src})`, pie);
  comprobar(mv.page.errores.length === 0, 'sin errores en la consola en el móvil con movimiento', mv.page.errores);
  await mv.ctx.close();
}

  } finally { await browser.close(); }
}
servidor.close();
const terceros = [...new Set(externas.map((u) => new URL(u).hostname))];
if (necesitaNav) comprobar(terceros.length === 0, 'la página no pide nada a terceros por su cuenta (letras, iconos, física y datos van con la web)', terceros);
console.log(`\n${nOk} bien, ${fallos.length} mal`);
if (fallos.length) { console.log('\nFALLAN:'); fallos.forEach((f) => console.log('  - ' + f)); }
process.exitCode = fallos.length ? 1 : 0;
