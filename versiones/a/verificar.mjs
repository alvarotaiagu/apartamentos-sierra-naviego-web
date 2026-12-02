/* Verificación de la versión A «Mundo» (Playwright, UN navegador, ventanas pequeñas, escala 1).
   Uso (desde versiones/a/):  node verificar.mjs          (puerto 8983, o PUERTO=…; todo)
                              node verificar.mjs 2 5      (solo esos bloques)
   EL PC ES COMPARTIDO: antes de lanzar el navegador mira si hay otro chrome-headless-shell.exe y coge el candado
   ../.candado-playwright (mkdir; lo suelta al acabar, también si falla). Sin capturas. NO SE PINTA WEBGL: Chromium con
   --disable-3d-apis --disable-webgl --disable-gpu y vendor/three* servido VACÍO, salvo en el bloque 5, donde Three.js de
   verdad recorre la escena con un WebGLRenderer FALSO que no pinta (como ../../scripts/lugar-prueba.mjs). Mide
   comportamiento, no aspecto. Sirve la raíz del proyecto (la página lee ../../img/lugar, ../../data y ../../vendor). */
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const require = createRequire('C:/Users/alvar/Desktop/WEBS NEGOCIOS/alvarotaiagu.github.io/');
const { chromium } = require('playwright');

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const SITIO = path.join(AQUI, '..', '..');
const PUERTO = +process.env.PUERTO || 8983;
const SOLO = process.argv.slice(2).map(Number).filter(Boolean);
const toca = (n) => !SOLO.length || SOLO.includes(n);
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const servidor = http.createServer((req, res) => {
  const [ruta, busca = ''] = req.url.split('?');
  let p = decodeURIComponent(ruta);
  if (p.endsWith('/')) p += 'index.html';
  if (/^\/vendor\/three/.test(p) && !busca.includes('real')) { res.writeHead(200, { 'Content-Type': 'text/javascript' }); res.end(''); return; }
  const f = path.join(SITIO, p);
  if (!f.startsWith(SITIO) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('no'); return; }
  res.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
servidor.on('error', (e) => { console.error(`El puerto ${PUERTO} está ocupado: ${e.message}. Prueba PUERTO=8993 node verificar.mjs`); process.exit(2); });
await new Promise((r) => servidor.listen(PUERTO, r));
const BASE = `http://localhost:${PUERTO}/versiones/a/`;
const PAG = BASE + 'index.html?sin-webgl';

const fallos = [];
let nOk = 0;
const comprobar = (cond, m, detalle) => { if (cond) { nOk++; console.log('  ok     ' + m); } else { fallos.push(m); console.log('  FALLO  ' + m + (detalle !== undefined ? ' → ' + JSON.stringify(detalle).slice(0, 900) : '')); } };
const nota = (m) => console.log('  ·      ' + m);
const LLAVE = 'sierra-a-cookies';
const sinCookies = `try { localStorage.setItem('${LLAVE}', 'si'); } catch (e) {}`;
const existe = (f) => fs.existsSync(path.join(AQUI, f));
const leer = (f) => fs.readFileSync(path.join(AQUI, f), 'utf8');
const json = (f) => JSON.parse(leer(f));
const textoDe = (h) => h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const D = JSON.parse(fs.readFileSync(path.join(SITIO, 'data/sierra.json'), 'utf8'));
const RUTA = JSON.parse(fs.readFileSync(path.join(SITIO, 'data/lugar-ruta.json'), 'utf8'));
const FOT = json('data/fotos.json').fotos;
const PD = json('data/mundo-paradas.json');
const ORDEN = ['foto'].concat(PD.paradas.map((p) => p.id));

/* ================= 1. archivos (sin navegador) ================= */
if (toca(1)) {
  console.log('\n1. Archivos, datos, fotos, textos y la receta del mando');
  const htmls = fs.readdirSync(AQUI).filter((f) => f.endsWith('.html') && !f.endsWith('.src.html'));
  comprobar(['index.html', 'aviso-legal.html', 'privacidad.html', 'cookies.html', 'accesibilidad.html'].every((f) => htmls.includes(f)) && !htmls.includes('404.html'), 'están la página y las cuatro legales (sin 404 propia: Pages usa la de la raíz)');
  for (const f of htmls) {
    const s = leer(f);
    comprobar(/^<!DOCTYPE html>\s*<html lang="es">\s*<head>\s*<meta charset="utf-8">\s*<meta name="robots" content="noindex, nofollow">/.test(s), `${f}: charset, noindex, nofollow y lang="es"`);
    const ids = [...s.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    const rep = ids.filter((x, i) => ids.indexOf(x) !== i);
    comprobar(rep.length === 0 && !/<!--parte:/.test(s) && !/<!--(cabecera|recorrido|alrededor|opiniones|fechas|llegar|pie|datos)-->/.test(s) && !s.includes('/*FOTOS-PORTADA*/{}'), `${f}: sin ids repetidos y con todas las partes puestas`, [...new Set(rep)]);
  }
  const html = leer('index.html');
  const rutas = new Set();
  for (const m of html.matchAll(/(src|srcset|href|imagesrcset)="([^"]+)"/g)) for (const parte of (/srcset/.test(m[1]) ? m[2].split(',') : [m[2]])) {
    const r = parte.trim().split(/\s+/)[0].split('?')[0];
    if (r && r !== './' && r !== '../' && !/^(https?:|mailto:|tel:|#|data:)/.test(r)) rutas.add(r);
  }
  const faltan = [...rutas].filter((r) => !existe(r));
  comprobar(faltan.length === 0, `index.html: existen los ${rutas.size} archivos que enlaza`, faltan);
  const lugarJs = leer('js/mundo.js');
  comprobar(/SITIO \+ 'img\/lugar\/'/.test(lugarJs) && /SITIO \+ 'data\/lugar-escena\.json'/.test(lugarJs) && /SITIO \+ 'vendor\/three-0\.160\.0\.module\.min\.js'/.test(lugarJs) && !existe('img/lugar') && !existe('vendor'),
    'el relieve, la ortofoto, los edificios y Three.js se leen de la raíz por ruta relativa (../../), sin duplicarlos');
  comprobar(['img/lugar/plano-1400.webp', 'img/lugar/plano-800.webp', 'data/lugar-escena.json', 'vendor/three-0.160.0.module.min.js'].every((f) => fs.existsSync(path.join(SITIO, f))) && PD.plano.detalle.bloques.every((b) => fs.existsSync(path.join(SITIO, 'img/lugar', b.archivos.alta)) && fs.existsSync(path.join(SITIO, 'img/lugar', b.archivos.baja))), 'existen en la raíz la lámina del plan B, sus 4 bloques de detalle, la escena y Three.js');
  comprobar(!/fonts\.(googleapis|gstatic)\.com/.test(html + leer('css/fuentes.css')) && /"Spline Sans"/.test(leer('css/fuentes.css')) && /"Spline Sans Mono"/.test(leer('css/fuentes.css')) && !/Anybody|Onest/.test(leer('css/fuentes.css') + leer('css/base.css')), 'letras autoalojadas (Spline Sans y Spline Sans Mono, SIL OFL); ni Anybody ni Onest');
  comprobar(!/<script[^>]+src="[^"]*three/.test(html) && /<script src="js\/ahora\.js[^"]*" defer>[\s\S]*js\/mundo\.js[\s\S]*js\/main\.js/.test(html), 'la página no carga Three.js (lo pide mundo.js con import() cuando hace falta); ahora.js va el primero y main.js el último');
  // FOTOS: un solo fichero de datos, nunca ampliadas
  const todo = htmls.map(leer).join('') + JSON.stringify(FOT);
  comprobar(!/foto-familia|historia-la-era|foto-parreiro|foto-prad|Captura-de-pantalla|fonr|vi[ñn]edo|madre[ñn]as|bas[ií]lica|cer[aá]mica/i.test(todo), 'ninguna foto prohibida');
  comprobar(FOT.every((f) => f.anchos.every((w) => w <= f.ancho)), 'ninguna foto ampliada: cada ancho servido ≤ el ancho real del fichero');
  comprobar(FOT.every((f) => f.nombre && f.ficheros.length && f.ancho && f.alto && f.anchos && f.alt && 'apartamento' in f && f.estancia && typeof f.nitidez === 'number' && f.fuente), 'data/fotos.json: nombre, ficheros, ancho y alto reales, anchos, alt, apartamento, estancia, nitidez y fuente de cada foto');
  const fuentesHtml = leer('index.src.html') + fs.readdirSync(path.join(AQUI, 'partes')).map((f) => leer('partes/' + f)).join('') + leer('css/web.css') + leer('css/mundo.css') + leer('css/base.css');
  comprobar(!/img\/fotos\/|(?<!\/og)\.(jpg|webp)"/.test(fuentesHtml), 'ninguna ruta ni tamaño de foto escrita a mano en el HTML fuente, las partes o el CSS: todo sale de data/fotos.json');
  const usadas = [...new Set([...html.matchAll(/img\/fotos\/([a-z-]+)-\d+\.(?:webp|jpg)/g)].map((m) => m[1]))];
  comprobar(usadas.every((n) => FOT.find((f) => f.nombre === n)) && FOT.filter((f) => f.interior).every((f) => f.apartamento), `las ${usadas.length} fotos de la página están en data/fotos.json; los interiores, cada uno con su apartamento`);
  const faltanF = FOT.flatMap((f) => f.ficheros.filter((x) => !existe('img/fotos/' + x)));
  comprobar(faltanF.length === 0, 'cada foto existe en sus anchos, en WebP y JPG', faltanF.slice(0, 5));
  const dia = FOT.find((f) => f.nombre === 'casa-dia'), noche = FOT.find((f) => f.nombre === 'casa-noche');
  comprobar(dia.nitidez >= 0.7 && noche.nitidez >= 0.7, `las dos de portada, nítidas: de día ${dia.ancho}×${dia.alto} (${dia.nitidez}), de noche ${noche.ancho}×${noche.alto} (${noche.nitidez})`);
  comprobar(FOT.filter((f) => f.nitidez < 0.55).every((f) => f.apartamento && !/mundo__foto/.test(html.split(f.nombre + '-')[0].slice(-400))), 'las blandas (nitidez < 0,55) solo en galerías, nunca en la portada');
  // la composición elástica de la portada: decidida por el ancho real
  const fc = /const comp = \(f\) => (\(f\.ancho >= 1920 \? 'completa' : f\.ancho \/ f\.alto >= 1\.8 \? 'apilada' : 'lado'\));/.exec(leer('construir.mjs'));
  const compF = fc && vm.runInNewContext('(f) => ' + fc[1]);
  comprobar(compF && compF({ ancho: 567, alto: 378 }) === 'lado' && compF({ ancho: 1200, alto: 552 }) === 'apilada' && compF({ ancho: 1920, alto: 1280 }) === 'completa' && compF({ ancho: 4000, alto: 2667 }) === 'completa', 'hueco elástico: con menos de 1920 px la foto va a su tamaño como mucho («lado» o «apilada»); con 1920 o más, a pantalla completa');
  comprobar(/data-comp="lado"[^>]*style="--fw:567;--fh:378"/.test(html) && /data-comp="apilada"[^>]*style="--fw:1200;--fh:552"/.test(html), 'las dos fotos de portada, con su composición y su tamaño real en el HTML generado');
  // TEXTOS
  const texto = textoDe(html);
  const alts = [...html.matchAll(/(?:alt|aria-label|title|data-vista)="([^"]*)"/g)].map((m) => m[1]).join(' ');
  const cadenas = ['js/mundo.js', 'js/alrededor.js', 'js/reserva.js', 'js/main.js'].map((f) => leer(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')).join('');
  comprobar(!/[—–]/.test(texto + alts) && !/[—–]/.test(cadenas) && !/[—–]/.test(JSON.stringify(FOT)), 'ni una raya (— ni –) en el texto, los alt, las etiquetas ni los textos de los módulos');
  comprobar(!/TODO|\[PENDIENTE\]/.test(texto) && !/lorem ipsum/i.test(texto), 'sin TODO ni texto de relleno');
  comprobar(/671 80 82 60/.test(texto) && /info@apartamentossierra\.com/.test(texto) && /Palacio de Naviego, 10/.test(texto) && /33818/.test(texto), 'teléfono, correo y dirección de los datos');
  comprobar(/wa\.me\/34671808260/.test(html) && !/542215677/.test(html + cadenas), 'WhatsApp al 34671808260');
  comprobar(/Una casa de cuento, en el manto verde de Palacio de Naviego/.test(texto) && /<h1 class="portada__titulo" id="t-portada">Apartamentos Sierra<\/h1>/.test(html), 'la portada: el h1 «Apartamentos Sierra» y el lema literal');
  comprobar(D.opiniones.every((o) => texto.includes('«' + o.cita + '»') && texto.includes(o.firma)), 'lo que dicen: las citas literales de su web con su firma');
  comprobar(!/aggregateRating|"review"|de 5 en Google|reseñas en Google/i.test(html), 'sin nota de Google ni recuento');
  comprobar(/Demostración:<\/b> así funcionaría su motor de reservas; no envía nada/.test(html), 'el simulador lleva su rótulo de demostración');
  comprobar(D.apartamentos.every((a) => html.includes(`href="${a.url}"`)) && (html.match(/Reservar de verdad/g) || []).length >= 3, '«Reservar de verdad» a la ficha de cada apartamento en su web');
  comprobar(!/wp-json|mphb|admin-ajax/.test(html + cadenas), 'no se llama a su API de MotoPress');
  comprobar(!/<iframe/.test(html) && !/<form/.test(html) && !/<input[^>]+type="(text|email|tel)"/.test(html), 'ningún iframe ni formulario: no se piden datos personales');
  comprobar(/como mucho <em class="hueco-txt">\(por confirmar\)/.test(html) && /Hasta 3 \(por confirmar\)/.test(html), 'las plazas de El Pradín, «por confirmar»');
  comprobar(/La era donde se majaba el trigo/.test(texto) && /pajar en asturiano/.test(texto) && /la finca de al lado/.test(texto) && /velux/.test(texto) && /avellanos/.test(texto) && /2 × 90/.test(texto) && /180/.test(texto) && /135/.test(texto), 'de dónde viene cada nombre, su rasgo y sus cifras');
  comprobar(/No marca qué parte de la casa es cada apartamento/.test(texto), 'la maqueta no dice qué parte de la casa es cada apartamento (y lo avisa)');
  comprobar(/Registro de turismo: <span class="hueco-txt">por confirmar<\/span>/.test(html) && /relación por confirmar/.test(texto), 'en el pie, registro de turismo y restaurante «por confirmar»');
  comprobar(/Esta es una de las versiones de la propuesta · <a href="\.\.\/">Ver las demás<\/a>/.test(html), 'en el pie, «Esta es una de las versiones de la propuesta · Ver las demás» a ../');
  const al = leer('aviso-legal.html');
  comprobar(/Ángela Sierra Amago/.test(al) && /09408593Y/.test(al) && /tomado de su aviso legal de 2021, por confirmar/.test(al) && !/Anybody|Onest|laja|Matter|muro/i.test(htmls.filter((f) => f !== 'index.html').map(leer).join('')), 'legales: el titular de 2021 «por confirmar» y nada de la otra versión');
  comprobar(/sierra-a-cookies/.test(leer('cookies.html') + leer('privacidad.html')) && /'sierra-a-cookies'/.test(leer('js/main.js')), 'la llave del aviso de cookies es propia (sierra-a-cookies) y la dicen las legales');
  comprobar(!/piscina|barbacoa|mascota|aire acondicionado|chimenea/i.test(texto) && !/hace 13 años/i.test(texto) && !/románic/i.test(texto), 'nada de lo que no dicen (piscina, mascotas…, «hace 13 años», iglesia «románica»)');
  const rotulos = PD.plano.hitos.map((h) => h.nombre).join(' ') + [...html.matchAll(/class="hitos"[\s\S]*?<\/ol>/g)].join('');
  comprobar(!/Camino Real|Paseo de Villajur/.test(rotulos) && !/Camino Real|Paseo de Villajur/.test(lugarJs.replace(/\/\*[\s\S]*?\*\//g, '')), '«Camino Real» y «Paseo de Villajur» no rotulan ningún tramo ni hito');
  const eyebrows = (html.match(/class="portada__sobre"/g) || []).length;
  comprobar(eyebrows === 1, 'una sola etiqueta pequeña sobre titular en toda la página (la de la portada)');
  // el raíl
  comprobar(PD.paradas.length === 8 && ORDEN.every((id) => new RegExp(`data-parada="${id}"`).test(html)) && PD.paradas.slice(1, 4).map((p) => p.id).join() === 'era,parreiro,pradin', 'el raíl: la foto, la casa, tres vistas para La Era, El Parreiro y El Pradín, el tejado, el molino, la iglesia y la vuelta; cada parada con su ficha', ORDEN);
  const mol = RUTA.hitos.find((h) => /Molino de Villajur/.test(h.nombre)), igl = RUTA.hitos.find((h) => h.tipo === 'iglesia');
  const pm = PD.paradas.find((p) => p.id === 'molino'), pi = PD.paradas.find((p) => p.id === 'iglesia'), pv = PD.paradas.find((p) => p.id === 'vuelta');
  comprobar(Math.hypot(pm.mira[0] - mol.lat * 0 - PD.plano.hitos.find((h) => /Villajur/.test(h.nombre) && h.tipo === 'molino').x, pm.mira[2] - PD.plano.hitos.find((h) => /Villajur/.test(h.nombre) && h.tipo === 'molino').z) < 1 && Math.hypot(pi.mira[0] - PD.plano.hitos.find((h) => h.tipo === 'iglesia').x, pi.mira[2] - PD.plano.hitos.find((h) => h.tipo === 'iglesia').z) < 1 && pm.andado === mol.m && pi.andado === igl.m, 'la parada del molino mira al molino de Villajur y la de la iglesia, a San Vicente (con lo andado de la vuelta)');
  comprobar(PD.paradas.every((p) => Math.hypot(p.pos[0], p.pos[2]) < 2500) && pv.mira[2] < pv.pos[2], 'la cámara se queda en Naviego (ninguna parada a más de 2,5 km de la casa) y la vista alta mira valle abajo, al norte: no sube a Leitariegos');
  // las funciones puras del raíl (vm, sin navegador)
  const ctx = { window: {}, console, URL, URLSearchParams, Intl, Math, Date, Promise, location: { href: 'http://localhost/versiones/a/index.html', search: '' } };
  ctx.window.Sierra = {};
  vm.createContext(ctx);
  vm.runInContext(lugarJs, ctx);
  const M = ctx.window.Sierra.mundo;
  const lista = [{ id: 'foto', ...PD.fotos['casa-dia'], lado: 'der', andado: 0, arco: 0 }].concat(PD.paradas);
  let salto = 0, nan = false, quieta = true;
  let ant = M.camaraEn(lista, 0);
  for (let s = 0.002; s <= lista.length - 1; s += 0.002) {
    const c = M.camaraEn(lista, s);
    if (![...c.pos, ...c.mira, c.fov].every(Number.isFinite)) nan = true;
    const d = Math.hypot(c.pos[0] - ant.pos[0], c.pos[1] - ant.pos[1], c.pos[2] - ant.pos[2]);
    salto = Math.max(salto, d / Math.max(1, Math.hypot(lista[c.k + 1].pos[0] - lista[c.k].pos[0], lista[c.k + 1].pos[2] - lista[c.k].pos[2]) + (lista[c.k + 1].arco || 0)));
    if (s < 0.34 && Math.hypot(c.pos[0] - lista[0].pos[0], c.pos[2] - lista[0].pos[2]) > 1e-6) quieta = false;
    ant = c;
  }
  comprobar(!nan && salto < 0.03, `el raíl es continuo y sin NaN (el mayor paso entre dos pasos de scroll, ${(salto * 100).toFixed(2)} % del tramo)`);
  comprobar(quieta && JSON.stringify(M.camaraEn(lista, 0).pos) === JSON.stringify(lista[0].pos) && JSON.stringify(M.camaraEn(lista, 2).pos) === JSON.stringify(lista[2].pos), 'en el primer tercio del primer tramo la cámara espera en el punto de vista de la foto (la foto se funde); en cada ficha, la cámara está en su parada');
  const an = [{ ini: -1e9, fin: 400 }, { ini: 1200, fin: 1800 }, { ini: 2600, fin: 2600 }];
  comprobar(M.sDe(0, an) === 0 && M.sDe(800, an) === 0.5 && M.sDe(1500, an) === 1 && M.sDe(2200, an) === 1.5 && M.sDe(9999, an) === 2, 'el scroll → s: cada ficha es una espera y entre fichas, el viaje');
  const s21 = M.sol(new Date(Date.UTC(2026, 5, 21, 12, 26)), PD.lat, PD.lon), sn = M.sol(new Date(Date.UTC(2026, 11, 1, 22, 0)), PD.lat, PD.lon);
  comprobar(s21.altura > 69 && s21.altura < 71 && sn.altura < -30, `el sol de la NOAA en Naviego: 21-jun a mediodía solar ${s21.altura.toFixed(1)}°, 1-dic a las 23:00 ${sn.altura.toFixed(1)}°`);
  // el script del head y el 3D deciden lo mismo (día o noche): misma regla, −4°
  const cab = leer('partes/cabeza.html');
  const altCab = (iso) => { const ms = Date.parse(iso); const R = Math.PI / 180, n = ms / 864e5 - 10957.5, g = (357.529 + 0.98560028 * n) * R, L = (280.459 + 0.98564736 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * R; const ep = (23.439 - 3.6e-7 * n) * R, ra = Math.atan2(Math.cos(ep) * Math.sin(L), Math.cos(L)), de = Math.asin(Math.sin(ep) * Math.sin(L)); const lst = ((18.697374558 + 24.06570982441908 * n) % 24) * 15 - 6.547, ha = lst * R - ra, la = 43.0688 * R; return Math.asin(Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(ha)) / R; };
  const difs = ['2026-12-01T08:00Z', '2026-06-21T05:00Z', '2026-03-20T18:40Z', '2026-09-01T12:00Z'].map((iso) => Math.abs(altCab(iso) - M.sol(new Date(iso), PD.lat, PD.lon).alturaGeometrica));
  comprobar(/var noche = alt < -4;/.test(cab) && Math.max(...difs) < 0.6, `la fórmula corta del head y la de la NOAA del 3D difieren como mucho ${Math.max(...difs).toFixed(2)}° (la foto de noche sale con el cielo de noche)`);
  // MANDO DE MAQUETA: la receta de borrado del README, aplicada sobre copias en memoria
  const borrar = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) return null; return s.slice(0, i) + s.slice(j + b.length); };
  const cabB = borrar(cab, '// MANDO DE MAQUETA', '// fin del MANDO DE MAQUETA');
  const pieB = borrar(leer('partes/pie.html'), '<!-- MANDO DE MAQUETA', '<!-- fin del MANDO DE MAQUETA -->');
  const mainB = borrar(leer('js/main.js'), '/* ============ 11. MANDO DE MAQUETA', '/* fin del MANDO DE MAQUETA */');
  const cssB = borrar(leer('css/web.css'), '/* ============ MANDO DE MAQUETA', '/* fin del MANDO DE MAQUETA */');
  let parsea = true; try { new vm.Script(mainB); new vm.Script(cabB.replace(/^[\s\S]*?<script>|<\/script>[\s\S]*$/g, '')); } catch (e) { parsea = false; }
  comprobar(cabB && pieB && mainB && cssB && parsea && !/revision|densidad|mando/i.test(pieB) && !/\.mando/.test(cssB) && !/#mando|data-densidad/.test(mainB), 'la receta de borrado del mando (cuatro bloques marcados) lo quita entero y el JS sigue siendo válido');
}

/* ================= navegador (uno, con candado) ================= */
const CANDADO = path.join(AQUI, '..', '.candado-playwright');
function otroChrome() { try { return +execSync(`powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter \\"Name='chrome-headless-shell.exe'\\" | Measure-Object).Count"`, { encoding: 'utf8' }).trim(); } catch (e) { return 0; } }
const conNavegador = [2, 3, 4, 5, 6, 7].some(toca);
let browser = null, cogido = false;
try {
  if (conNavegador) {
    for (let i = 0; ; i++) {
      const n = otroChrome();
      if (!n) { try { fs.mkdirSync(CANDADO); cogido = true; break; } catch (e) { const edad = (Date.now() - fs.statSync(CANDADO).mtimeMs) / 60000; if (edad > 25) { fs.rmdirSync(CANDADO); continue; } } }
      if (i > 30) throw new Error('otra prueba de Playwright lleva demasiado (chrome-headless-shell o candado): no lanzo la mía');
      console.log(`  (hay otra prueba en marcha: ${n} chrome-headless-shell o el candado; espero 20 s)`);
      await new Promise((r) => setTimeout(r, 20000));
    }
    browser = await chromium.launch({ args: ['--disable-3d-apis', '--disable-webgl', '--disable-gpu'] });
  }
  const nueva = async ({ viewport = { width: 1280, height: 800 }, movimiento = false, movil = false, touch = false, cookies = false } = {}) => {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, reducedMotion: movimiento ? 'no-preference' : 'reduce', isMobile: movil, hasTouch: touch });
    if (!cookies) await ctx.addInitScript(sinCookies);
    await ctx.route(/google\.com|googleapis|gstatic/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<p>mapa falso</p>' }));
    const page = await ctx.newPage();
    page.errores = []; page.fallidas = [];
    page.on('pageerror', (e) => page.errores.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') page.errores.push(m.text()); });
    page.on('response', (r) => { if (r.status() >= 400) page.fallidas.push(r.status() + ' ' + r.url()); });
    return { ctx, page };
  };
  const irParada = async (page, i) => {
    await page.evaluate((i) => { const t = document.querySelectorAll('[data-parada]')[i]; const f = i === 0 ? null : t.querySelector('.ficha'); scrollTo(0, i === 0 ? 0 : f.getBoundingClientRect().top + scrollY - innerHeight * 0.3); }, i);
    await page.waitForFunction((i) => { const m = window.Sierra.web.montados.get(document.querySelector('[data-modulo="mundo"]')); return m && m.inst && Math.abs(m.inst.estado().s - i) < 0.001; }, i, { timeout: 8000 }).catch(() => {});
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  };
  const mundo = (page) => page.evaluate(() => window.Sierra.web.montados.get(document.querySelector('[data-modulo="mundo"]')).inst.estado());

  /* ================= 2. portada y recorrido en escritorio (sin WebGL: el plan B) ================= */
  if (toca(2)) {
    console.log('\n2. La portada y el recorrido en escritorio (1280×800, movimiento reducido, sin WebGL)');
    const { ctx, page } = await nueva();
    await page.goto(PAG + '&hora=12:00&fecha=2026-12-01', { waitUntil: 'load' });
    await page.waitForFunction(() => { const m = window.Sierra.web && window.Sierra.web.montados.get(document.querySelector('[data-modulo="mundo"]')); return m && m.inst && m.inst.estado().anclas > 0 && m.inst.estado().planoListo; }, null, { timeout: 15000 });
    const p0 = await page.evaluate(() => {
      const f = document.querySelector('.mundo__foto--dia'), img = f.querySelector('img'), r = img.getBoundingClientRect(), t = document.querySelector('.portada__texto').getBoundingClientRect();
      const h1 = document.querySelector('h1').getBoundingClientRect(), acc = document.querySelector('.portada__acc').getBoundingClientRect();
      return { dia: document.documentElement.classList.contains('es-dia'), comp: document.documentElement.classList.contains('comp-lado'), visible: getComputedStyle(f).display, noche: getComputedStyle(document.querySelector('.mundo__foto--noche')).display,
        w: r.width, h: r.height, nat: img.naturalWidth, cargada: img.complete && img.naturalWidth > 0, actual: img.currentSrc.split('/').pop(), solapa: !(t.right <= r.left || t.left >= r.right || t.bottom <= r.top || t.top >= r.bottom),
        enPantalla: r.top >= 60 && r.bottom <= innerHeight, h1Vis: h1.bottom <= innerHeight && h1.top > 60, ctaVis: acc.bottom <= innerHeight, sw: document.documentElement.scrollWidth <= innerWidth,
        sticky: getComputedStyle(document.querySelector('.mundo')).position, sobreOp: getComputedStyle(document.querySelector('.portada__sobre')).opacity };
    });
    comprobar(p0.dia && p0.comp && p0.visible === 'block' && p0.noche === 'none' && p0.cargada, 'de día (?hora=12:00): la foto de día, en la composición «al lado», cargada', p0);
    comprobar(p0.w <= 567 && p0.w >= 400 && p0.enPantalla && !p0.solapa, `la foto, nítida en la primera pantalla y a su tamaño real como mucho (${Math.round(p0.w)}×${Math.round(p0.h)} CSS px de 567×378), sin pisar el texto`, p0);
    comprobar(p0.h1Vis && p0.ctaVis && p0.sw && p0.sticky === 'sticky', 'el h1 y los botones caben en la primera pantalla, sin scroll horizontal; el escenario va fijo (sticky)', p0);
    const e0 = await mundo(page);
    comprobar(e0.modo === 'plano' && !e0.t3 && e0.s === 0 && e0.anclas === 9 && e0.foto === 'casa-dia', 'el mundo montado en plan B (sin WebGL), con 9 anclas, en la foto', e0);
    const pb = await page.evaluate(() => ({ svg: !!document.querySelector('.planob__lamina svg'), canvas: document.querySelectorAll('.planob__lamina canvas').length, img: document.querySelectorAll('.planob img, .mundo img:not(.mundo__foto img)').length,
      lienzo3d: !!document.querySelector('.mundo__lienzo'), cielo: getComputedStyle(document.querySelector('.mundo')).getPropertyValue('--cz'), nota: document.querySelector('.mundo__nota').textContent,
      mandos: !document.querySelector('.mundo__mandos').hidden, a3d: document.querySelector('[data-mundo="a3d"]').hidden, saltar: getComputedStyle(document.querySelector('[data-mundo="saltar"]')).display }));
    comprobar(pb.svg && pb.canvas >= 1 && pb.img === 0 && !pb.lienzo3d, 'el plan B: la ortofoto en un <canvas> (ningún <img> que pueda ser el LCP) y la lámina en SVG; ningún lienzo 3D', pb);
    comprobar(/^#[0-9a-f]{6}$/i.test(pb.cielo.trim()) && /^A las 12:00: el sol está al sur/.test(pb.nota), `el cielo de ahora detrás de la foto y su frase: «${pb.nota}»`, pb);
    comprobar(pb.mandos && pb.a3d && pb.saltar !== 'none', 'los mandos: «Saltar el recorrido» visible; «Ver la maqueta en 3D» escondido (sin WebGL no se ofrece)', pb);
    // recorrer las paradas
    const vistos = [];
    for (let i = 0; i < 9; i++) {
      await irParada(page, i);
      vistos.push(await page.evaluate(() => { const m = window.Sierra.web.montados.get(document.querySelector('[data-modulo="mundo"]')).inst.estado(); const st = getComputedStyle(document.querySelector('.mundo'));
        return { s: +m.s.toFixed(3), parada: m.parada, vista: document.querySelector('.mundo__vista').textContent, foto: +st.getPropertyValue('--foto-op'), tr: document.querySelector('.planob__lamina').style.transform, cono: [...document.querySelectorAll('.pb-cono.es-actual')].map((c) => c.dataset.cono).join() }; }));
    }
    comprobar(vistos.every((v, i) => Math.abs(v.s - i) < 0.002) && vistos.slice(1).every((v, i) => v.parada === ORDEN[i + 1] && /^Vista: /.test(v.vista)), 'en cada ficha la cámara está en su parada y dice qué se ve', vistos.map((v) => [v.s, v.parada]));
    comprobar(vistos[0].foto === 1 && vistos.slice(1).every((v) => v.foto === 0), 'la foto se ve entera en la portada y se ha fundido al llegar a la primera ficha', vistos.map((v) => v.foto));
    comprobar(new Set(vistos.map((v) => v.tr)).size === 9, 'el plan B se encuadra distinto en cada parada');
    comprobar(vistos[2].cono === 'era' && vistos[3].cono === 'parreiro' && vistos[4].cono === 'pradin', 'en las tres fichas de los apartamentos, el plano marca desde dónde mira la cámara (un cono), sin marcar el apartamento', vistos.slice(2, 5).map((v) => v.cono));
    const est = await mundo(page);
    comprobar(est.detalle, 'al acercarse a la casa se pide el detalle de la ortofoto (los 4 bloques de 0,24 m/px)');
    // movimiento reducido: entre paradas el plano no se anima, salta
    const tr = await page.evaluate(async () => { const t = document.querySelectorAll('[data-parada]'); const a = t[5].querySelector('.ficha').getBoundingClientRect().bottom + scrollY, b = t[6].querySelector('.ficha').getBoundingClientRect().top + scrollY; scrollTo(0, (a + b) / 2 - innerHeight * 0.5 + 40); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return document.querySelector('.planob__lamina').style.transform; });
    comprobar(tr === vistos[5].tr || tr === vistos[6].tr, 'con movimiento reducido, a mitad de viaje el plano está en una parada (no se anima)');
    // fichas y galerías: el visor abre por nombre CADA miniatura
    const fichas = await page.evaluate(() => [...document.querySelectorAll('.tramo--ficha .ficha')].map((f) => ({ w: f.getBoundingClientRect().width, cifras: f.querySelectorAll('.cifras > div').length, fotos: f.querySelectorAll('.galeria__foto').length })));
    comprobar(fichas.length === 8 && fichas.slice(1, 4).every((f) => f.cifras === 4 && f.fotos === 6) && fichas.every((f) => f.w <= 560), 'ocho fichas; las de los apartamentos con 4 cifras y 6 fotos', fichas);
    const filas = await page.evaluate(() => [...document.querySelectorAll('.galeria__fila')].map((f) => { const hs = [...f.querySelectorAll('.galeria__foto')].map((b) => Math.round(b.getBoundingClientRect().height)); return Math.max(...hs) - Math.min(...hs); }));
    comprobar(filas.every((d) => d <= 1), 'galerías sin marcos y con la misma altura en cada fila', filas);
    const nombres = await page.$$eval('.galeria__foto', (bs) => bs.map((b) => b.dataset.visor));
    const malos = [];
    for (const n of nombres) {
      await page.evaluate((n) => { const b = document.querySelector(`.galeria__foto[data-visor="${n}"]`); b.scrollIntoView({ block: 'center' }); b.click(); }, n);
      const v = await page.evaluate(() => ({ abierto: document.querySelector('#visor').open, n: document.querySelector('#visor-img').dataset.nombre }));
      if (!v.abierto || v.n !== n) malos.push(n);
      await page.keyboard.press('Escape');
    }
    comprobar(malos.length === 0, `el visor abre por NOMBRE cada una de las ${nombres.length} miniaturas`, malos);
    const tamFotos = await page.evaluate(() => [...document.querySelectorAll('img')].filter((i) => i.complete && i.naturalWidth && i.getBoundingClientRect().width > 0 && !i.closest('dialog')).map((i) => ({ n: i.currentSrc.split('/').pop(), w: i.getBoundingClientRect().width, nat: +i.getAttribute('width') })).filter((x) => x.w > x.nat + 0.5));
    comprobar(tamFotos.length === 0, 'ninguna foto de la página se pinta más ancha que su fichero original', tamFotos);
    // saltar el recorrido con el teclado
    await page.evaluate(() => scrollTo(0, 0));
    await page.focus('[data-mundo="saltar"]');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(900);
    const tras = await page.evaluate(() => ({ top: document.querySelector('#alrededor').getBoundingClientRect().top, act: document.activeElement.id || document.activeElement.className }));
    comprobar(Math.abs(tras.top) < 120, '«Saltar el recorrido» con el teclado lleva a «A cuánto queda cada sitio»', tras);
    // el pie: la vuelta cerrada sobre la ortofoto (el objeto se completa)
    await page.evaluate(() => document.querySelector('#pie').scrollIntoView());
    await page.waitForFunction(() => document.querySelector('[data-pie-plano]').dataset.listo === '1', null, { timeout: 10000 }).catch(() => {});
    const pp = await page.evaluate(() => { const el = document.querySelector('[data-pie-plano]'), a = el.querySelector('[data-andado]'); return { listo: el.dataset.listo, canvas: !!el.querySelector('canvas'), dash: a && a.getAttribute('stroke-dasharray'), casa: !!el.querySelector('.pb-casa'), img: el.querySelectorAll('img').length }; });
    comprobar(pp.listo === '1' && pp.canvas && pp.dash === '1000 1000' && pp.casa && pp.img === 0, 'el pie cierra el objeto: la vuelta entera, ya andada, de vuelta en casa, sobre la ortofoto (en un lienzo)', pp);
    comprobar(page.errores.length === 0 && page.fallidas.length === 0, 'sin errores en la consola y sin peticiones fallidas', { e: page.errores, f: page.fallidas });
    // de noche: la foto de noche, apilada
    await page.goto(PAG + '&hora=23:30&fecha=2026-12-01', { waitUntil: 'load' });
    await page.waitForFunction(() => { const m = window.Sierra.web.montados.get(document.querySelector('[data-modulo="mundo"]')); return m && m.inst && m.inst.estado().anclas > 0; });
    const pn = await page.evaluate(() => { const f = document.querySelector('.mundo__foto--noche'), img = f.querySelector('img'), r = img.getBoundingClientRect(), t = document.querySelector('.portada__texto').getBoundingClientRect();
      return { noche: document.documentElement.classList.contains('es-noche'), comp: document.documentElement.classList.contains('comp-apilada'), d: getComputedStyle(f).display, w: r.width, top: r.top, bottom: r.bottom, tTop: t.top, tBot: t.bottom, ih: innerHeight, nota: document.querySelector('.mundo__nota').textContent, foto: window.Sierra.web.montados.get(document.querySelector('[data-modulo="mundo"]')).inst.estado().foto }; });
    comprobar(pn.noche && pn.comp && pn.d === 'block' && pn.foto === 'casa-noche' && pn.w <= 1200 && pn.bottom <= pn.tTop + 1 && pn.tBot <= pn.ih, `de noche (?hora=23:30): la foto de noche (${Math.round(pn.w)} px de 1200), arriba, y el texto debajo, en la primera pantalla; el 3D empieza en su punto de vista`, pn);
    comprobar(/es de noche en Palacio de Naviego/.test(pn.nota), `la frase del cielo de noche: «${pn.nota}»`);
    await ctx.close();
  }

  /* ================= 3. móvil, sin JS, Sobria, reservas, cookies, mapa ================= */
  if (toca(3)) {
    console.log('\n3. Móvil (390×844), la barra del navegador, sin JS, «Sobria», distancias, simulador, cookies y mapa');
    const { ctx, page } = await nueva({ viewport: { width: 390, height: 844 }, movil: true, touch: true });
    await page.goto(PAG + '&hora=12:00', { waitUntil: 'load' });
    await page.waitForFunction(() => { const m = window.Sierra.web.montados.get(document.querySelector('[data-modulo="mundo"]')); return m && m.inst && m.inst.estado().anclas > 0; });
    const m0 = await page.evaluate(() => { const r = document.querySelector('.mundo__foto--dia img').getBoundingClientRect(), t = document.querySelector('.portada__texto').getBoundingClientRect(), a = document.querySelector('.portada__acc').getBoundingClientRect();
      return { w: r.width, bottom: r.bottom, tTop: t.top, acc: a.bottom, ih: innerHeight, sw: document.documentElement.scrollWidth, iw: innerWidth }; });
    comprobar(m0.w <= 567 && m0.w >= 340 && m0.bottom <= m0.tTop && m0.acc <= m0.ih && m0.sw <= m0.iw, `móvil: la foto arriba (${Math.round(m0.w)} px), el texto y los botones debajo, en la primera pantalla; sin scroll horizontal`, m0);
    // la barra del navegador: cambiar solo el alto no mueve nada
    await irParada(page, 3);
    const antes = await page.evaluate(() => ({ y: scrollY, s: window.Sierra.web.montados.get(document.querySelector('[data-modulo="mundo"]')).inst.estado().s }));
    await page.setViewportSize({ width: 390, height: 900 }); await page.waitForTimeout(250); await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(250);
    const despues = await page.evaluate(() => ({ y: scrollY, s: window.Sierra.web.montados.get(document.querySelector('[data-modulo="mundo"]')).inst.estado().s }));
    comprobar(Math.abs(antes.y - despues.y) < 2 && Math.abs(antes.s - despues.s) < 0.02, 'la barra del navegador (solo cambia el alto) no hace saltar la página ni la cámara', { antes, despues });
    // menú
    await page.click('#menu-btn');
    const menu = await page.evaluate(() => ({ exp: document.querySelector('#menu-btn').getAttribute('aria-expanded'), d: getComputedStyle(document.querySelector('#menu-movil')).display }));
    await page.click('#menu-movil a[href="#fechas"]');
    await page.waitForTimeout(600);
    comprobar(menu.exp === 'true' && menu.d === 'block' && await page.evaluate(() => !document.body.classList.contains('menu') && Math.abs(document.querySelector('#fechas').getBoundingClientRect().top) < 120), 'el menú móvil se abre, lleva a «Ver fechas» y se cierra', menu);
    // distancias
    await page.locator('#alrededor').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.documentElement.classList.contains('alrededor-vivo'));
    const al = await page.evaluate(() => ({ filas: document.querySelectorAll('.rodeo__fila').length, ficha: document.querySelector('.rodeo__ficha').textContent, tabla: getComputedStyle(document.querySelector('.alrededor__tabla')).display, mins: [...document.querySelectorAll('.rodeo__fila')].map((f) => +f.dataset.min) }));
    comprobar(al.filas === 10 && al.mins.every((m, i, a) => !i || a[i - 1] <= m) && /^Cangas del Narcea/.test(al.ficha) && /Google Maps/.test(al.ficha) && al.tabla === 'none', 'distancias: diez sitios del más cercano al más lejano en coche, con la ficha del elegido (y la ruta en Google Maps); la tabla, solo sin JS', al);
    await page.click('.rodeo__filtros [data-hasta="30"]');
    const f30 = await page.evaluate(() => [...document.querySelectorAll('.rodeo__fila')].filter((f) => !f.hidden).map((f) => +f.dataset.min));
    await page.tap('.rodeo__fila[data-sitio="oviedo"] .rodeo__btn').catch(() => {});
    await page.click('.rodeo__filtros [data-hasta="999"]');
    await page.tap('.rodeo__fila[data-sitio="muniellos"] .rodeo__btn');
    const fm = await page.evaluate(() => ({ p: document.querySelector('.rodeo__fila[data-sitio="muniellos"] .rodeo__btn').getAttribute('aria-pressed'), t: document.querySelector('.rodeo__ficha').textContent }));
    comprobar(f30.length >= 4 && f30.every((m) => m <= 30) && fm.p === 'true' && /rodeo de 3,4 veces/.test(fm.t), '«Media hora» deja solo lo de menos de 30 min; al tocar Muniellos, su ficha dice el rodeo (3,4 veces la línea recta)', { f30, fm });
    // simulador
    await page.locator('#fechas').scrollIntoViewIfNeeded();
    await page.waitForSelector('.sim__in');
    const libres = await page.$$eval('.dia:not([aria-disabled]):not(.es-ocupado)', (ds) => ds.map((d) => +d.dataset.t));
    let par = null; for (let i = 0; i < libres.length - 3 && !par; i++) if (libres[i + 3] - libres[i] === 3 * 864e5) par = [libres[i], libres[i + 3]];
    await page.click(`.dia[data-t="${par[0]}"]`); await page.click(`.dia[data-t="${par[1]}"]`);
    const res = await page.evaluate(() => ({ total: document.querySelector('.resumen__total') && document.querySelector('.resumen__total').textContent, wa: document.querySelector('.resumen__otros a[href*="wa.me"]').href, real: document.querySelector('.resumen__acc a').href, sello: document.querySelector('.resumen__sello').textContent }));
    comprobar(/Total de ejemplo/.test(res.total) && /wa\.me\/34671808260\?text=.*noches/.test(res.wa) && /apartamentossierra\.com\/apartamentos\//.test(res.real) && res.sello === 'Demostración', 'el simulador: fechas, total de ejemplo, WhatsApp con las fechas escritas y «Reservar de verdad» a su web', res);
    await page.evaluate(() => scrollTo(0, 0));
    await page.click('#apto-pradin [data-reservar]').catch(async () => { await page.evaluate(() => document.querySelector('#apto-pradin [data-reservar]').click()); });
    await page.waitForTimeout(500);
    comprobar(await page.evaluate(() => document.querySelector('input[name="sim-apto"]:checked').value === 'pradin'), '«Ver fechas» de El Pradín abre el simulador con El Pradín');
    comprobar(page.errores.length === 0 && page.fallidas.length === 0, 'móvil: sin errores ni peticiones fallidas', { e: page.errores, f: page.fallidas });
    await ctx.close();
    // cookies y mapa (sin el aviso aceptado)
    const c = await nueva({ cookies: true });
    await c.page.goto(PAG, { waitUntil: 'load' });
    const ck0 = await c.page.evaluate(() => getComputedStyle(document.querySelector('#cookies')).display);
    await c.page.click('#ck-si');
    const ck1 = await c.page.evaluate((k) => ({ d: getComputedStyle(document.querySelector('#cookies')).display, v: localStorage.getItem(k) }), LLAVE);
    await c.page.reload({ waitUntil: 'load' });
    const ck2 = await c.page.evaluate(() => getComputedStyle(document.querySelector('#cookies')).display);
    comprobar(ck0 === 'flex' && ck1.d === 'none' && ck1.v === 'si' && ck2 === 'none', 'el aviso de cookies sale, «Entendido» lo cierra y no vuelve al recargar', { ck0, ck1, ck2 });
    const ifr0 = await c.page.evaluate(() => document.querySelectorAll('iframe').length);
    await c.page.locator('#mapa-btn').scrollIntoViewIfNeeded(); await c.page.click('#mapa-btn');
    const ifr1 = await c.page.evaluate(() => (document.querySelector('#mapa iframe') || {}).src || '');
    comprobar(ifr0 === 0 && /google\.com\/maps\?q=43\.068783/.test(ifr1) && /output=embed/.test(ifr1), 'Google Maps solo al pulsar, con las coordenadas del Catastro y sin clave de API');
    await c.ctx.close();
    // sin JS
    const nj = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, javaScriptEnabled: false, reducedMotion: 'reduce' });
    const pj = await nj.newPage();
    await pj.goto(BASE + 'index.html', { waitUntil: 'load' });
    const sj = await pj.evaluate(() => ({ foto: getComputedStyle(document.querySelector('.mundo__foto--dia')).display, img: document.querySelector('.mundo__foto--dia img').getBoundingClientRect().width, h1: document.querySelector('h1').textContent, sticky: getComputedStyle(document.querySelector('.mundo')).position,
      tabla: getComputedStyle(document.querySelector('.alrededor__tabla')).display, sim: !!document.querySelector('.sim__respaldo a[href*="apartamentossierra.com"]'), fichas: document.querySelectorAll('.ficha').length, sw: document.documentElement.scrollWidth <= innerWidth, gap: document.querySelector('#casa .ficha').getBoundingClientRect().top + scrollY }));
    comprobar(sj.foto === 'block' && sj.img > 300 && sj.h1 === 'Apartamentos Sierra' && sj.sticky !== 'sticky' && sj.tabla !== 'none' && sj.sim && sj.fichas === 8 && sj.sw && sj.gap < 1200, 'sin JS: la foto de día en la portada, las fichas seguidas (sin huecos ni escenario fijo), la tabla de distancias y el motor real', sj);
    await nj.close();
    // Sobria (con ?revision) y vuelta
    const rv = await nueva();
    await rv.page.goto(PAG + '&revision', { waitUntil: 'load' });
    await rv.page.waitForFunction(() => { const m = window.Sierra.web.montados.get(document.querySelector('[data-modulo="mundo"]')); return m && m.inst && m.inst.estado().anclas > 0; });
    const sinRev = await (async () => { const x = await nueva(); await x.page.goto(PAG, { waitUntil: 'load' }); const r = await x.page.evaluate(() => ({ h: document.querySelector('#mando').hidden, d: getComputedStyle(document.querySelector('#mando')).display })); await x.ctx.close(); return r; })();
    comprobar(sinRev.h && sinRev.d === 'none' && await rv.page.evaluate(() => !document.querySelector('#mando').hidden), 'el mando solo existe con ?revision', sinRev);
    await rv.page.click('#mando [data-densidad="sobria"]');
    await rv.page.waitForTimeout(400);
    const so = await rv.page.evaluate(() => ({ sobria: document.documentElement.classList.contains('densidad-sobria'), conMundo: document.documentElement.classList.contains('con-mundo'), sticky: getComputedStyle(document.querySelector('.mundo')).position,
      planob: !!document.querySelector('.planob') && getComputedStyle(document.querySelector('.planob')).opacity !== '0', vistazo: getComputedStyle(document.querySelector('#vistazo')).display, tabla: getComputedStyle(document.querySelector('.alrededor__tabla')).display, lista: getComputedStyle(document.querySelector('.rodeo__lista')).display,
      gap: document.querySelector('#casa .ficha').getBoundingClientRect().top + scrollY, url: location.search, sw: document.documentElement.scrollWidth <= innerWidth, mandos: document.querySelector('.mundo__mandos').hidden }));
    comprobar(so.sobria && !so.conMundo && so.sticky !== 'sticky' && !so.planob && so.vistazo === 'block' && so.tabla !== 'none' && so.lista === 'none' && so.gap < 1200 && /densidad=sobria/.test(so.url) && so.sw && so.mandos, '«Sobria»: la foto de portada quieta y las fichas seguidas (sin maqueta ni viaje); cambia el dibujo del rodeo por la tabla y AÑADE «Los tres, de un vistazo»', so);
    await rv.page.click('#mando [data-densidad="mundo"]');
    await rv.page.waitForTimeout(400);
    comprobar(await rv.page.evaluate(() => document.documentElement.classList.contains('con-mundo') && !!document.querySelector('.planob') && getComputedStyle(document.querySelector('.mundo')).position === 'sticky'), 'y se puede volver a «Mundo»');
    comprobar(rv.page.errores.length === 0, 'sin errores al cambiar de versión', rv.page.errores);
    await rv.ctx.close();
  }

  /* ================= 4. foco, contraste en el navegador, sin opacidad en el texto, legales ================= */
  if (toca(4)) {
    console.log('\n4. Foco con forma de marco de lámina, contraste medido en el navegador, texto sin opacidad, legales');
    const { ctx, page } = await nueva();
    await page.goto(PAG + '&hora=12:00', { waitUntil: 'load' });
    await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
    await page.waitForTimeout(80);
    const fo = await page.evaluate(() => { const m = document.querySelector('#marco-foco'); return { vis: m.classList.contains('es-visible'), d: m.querySelector('.marco-foco__esquinas').getAttribute('d'), color: getComputedStyle(m).color, el: document.activeElement.textContent.trim().slice(0, 30) }; });
    comprobar(fo.vis && /M2 /.test(fo.d) && fo.color === 'rgb(242, 179, 158)', `el foco del teclado es un marco de lámina con las esquinas marcadas, en el granate aclarado (en «${fo.el}»)`, fo);
    const lum = (r, g, b) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const malos = await page.evaluate(() => {
      const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
      const fondoDe = (el) => { for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length >= 3 && (c[3] === undefined || c[3] > 0.9)) return c; if (e.classList && e.classList.contains('tramo--portada')) return [14, 21, 24]; } return [14, 21, 24]; };
      const out = [];
      document.querySelectorAll('main p, main li, main dt, main dd, main h2, main h3, main a, main button, main small, main figcaption, footer p, footer a').forEach((el) => {
        if (!el.offsetParent || el.closest('.mundo, .visor, [hidden]') || !el.textContent.trim()) return;
        const cs = getComputedStyle(el);
        out.push({ t: el.textContent.trim().slice(0, 30), c: rgb(cs.color), f: fondoDe(el), op: cs.opacity, grande: parseFloat(cs.fontSize) >= 24 });
      });
      return out;
    });
    const bajos = malos.map((x) => { const a = lum(...x.c.slice(0, 3)), b = lum(...x.f.slice(0, 3)); const r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); return { ...x, r: +r.toFixed(2) }; }).filter((x) => x.r < (x.grande ? 3 : 4.5));
    comprobar(bajos.length === 0, `contraste medido en el navegador: ${malos.length} textos, ninguno por debajo de 4,5:1 (3:1 los grandes)`, bajos.slice(0, 6));
    comprobar(malos.every((x) => x.op === '1'), 'ningún texto se apaga con opacidad');
    const nota = await page.evaluate(() => { const n = document.querySelector('.mundo__nota'), v = document.querySelector('.mundo__vista'); return [getComputedStyle(n).backgroundColor, getComputedStyle(v).backgroundColor]; });
    comprobar(nota.every((c) => c === 'rgb(14, 21, 24)'), 'la frase del cielo y el rótulo de la vista llevan su fondo de pizarra (se leen sobre el cielo de día y sobre la maqueta)', nota);
    for (const f of ['aviso-legal', 'privacidad', 'cookies', 'accesibilidad']) {
      await page.goto(BASE + f + '.html', { waitUntil: 'load' });
      const l = await page.evaluate(() => ({ h1: (document.querySelector('h1') || {}).textContent, sw: document.documentElement.scrollWidth <= innerWidth, font: getComputedStyle(document.body).fontFamily }));
      comprobar(l.h1 && l.sw && /Spline Sans/.test(l.font), `${f}.html: con su aspecto, sin desbordes`, l);
    }
    comprobar(page.errores.length === 0 && page.fallidas.length === 0, 'sin errores ni peticiones fallidas', { e: page.errores, f: page.fallidas });
    await ctx.close();
  }

  /* ================= 5. la escena 3D con Three.js de verdad y un renderizador FALSO (no pinta) ================= */
  if (toca(5)) {
    console.log('\n5. El 3D con un renderizador falso (Three.js de verdad, sin pintar), el encaje con la foto y la vuelta al plan B');
    const ENVOLTORIO = `import * as T from '/vendor/three-0.160.0.module.min.js?real';
export * from '/vendor/three-0.160.0.module.min.js?real';
export class WebGLRenderer {
  constructor(o) { this.domElement = o.canvas; this.shadowMap = { enabled: false, type: 0, autoUpdate: true, needsUpdate: false };
    this.capabilities = { getMaxAnisotropy: () => 8 }; this.info = { render: { triangles: 0, calls: 0 } }; this._pr = 1; window.__pintadas = 0; }
  setPixelRatio(v) { this._pr = v; } getPixelRatio() { return this._pr; } setSize() {} compile() {}
  render(esc, cam) {
    window.__pintadas++; let tri = 0, calls = 0;
    esc.updateMatrixWorld();
    esc.traverse((o) => { if ((o.isMesh || o.isPoints || o.isSprite) && o.visible && o.geometry) { calls++; const g = o.geometry; let n = g.index ? g.index.count : g.attributes.position.count;
      if (g.drawRange && Number.isFinite(g.drawRange.count)) n = Math.min(n, g.drawRange.count); tri += n / 3 * (o.isInstancedMesh ? o.count : 1);
      const pa = g.attributes.position && g.attributes.position.array; if (pa && !window.__nan) { for (let i = 0; i < pa.length; i += 53) if (!Number.isFinite(pa[i])) { window.__nan = (o.name || o.type) + ' ' + i; break; } } } });
    this.info.render.triangles = tri; this.info.render.calls = calls;
    if (![cam.position.x, cam.position.y, cam.position.z, cam.quaternion.x, cam.quaternion.w, cam.fov].every(Number.isFinite)) throw new Error('cámara con NaN');
    const v = new T.Vector3(); window.__proy = (x, y, z) => { v.set(x, y, z).project(cam); return [v.x, v.y, v.z]; };
    window.__cam = [cam.position.x, cam.position.y, cam.position.z, cam.fov, cam.view ? [cam.view.fullWidth, cam.view.fullHeight, cam.view.offsetX, cam.view.offsetY] : null];
  }
  dispose() {} forceContextLoss() {}
}`;
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
    await ctx.addInitScript(sinCookies);
    await ctx.route((u) => u.pathname.endsWith('/vendor/three-0.160.0.module.min.js') && !u.search.includes('real'), (q) => q.fulfill({ status: 200, contentType: 'text/javascript', body: ENVOLTORIO }));
    const page = await ctx.newPage();
    const errores = []; page.on('pageerror', (e) => errores.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
    const pedidas = []; page.on('request', (q) => pedidas.push(q.url()));
    await page.goto(BASE + 'index.html?mundo=3d&hora=13:00&fecha=2026-12-01', { waitUntil: 'load' });
    const t0 = Date.now();
    await page.waitForFunction(() => { const m = window.Sierra.web.montados.get(document.querySelector('[data-modulo="mundo"]')); const e = m && m.inst.estado(); return e && e.t3 && e.cargado && window.__pintadas > 0; }, null, { timeout: 120000 });
    nota(`la escena se construyó en ${((Date.now() - t0) / 1000).toFixed(1)} s (sin GPU)`);
    // la foto y el 3D: el punto mirado cae en el centro de la foto
    const enc = await page.evaluate(() => { const r = document.querySelector('.mundo__foto--dia img').getBoundingClientRect(), m = window.Sierra.web.montados.get(document.querySelector('[data-modulo="mundo"]')).inst; const e = m.estado(), raw = m.rail(0);
      const p = window.__proy(raw.mira[0], raw.mira[1], raw.mira[2]); return { centroFoto: [r.left + r.width / 2, r.top + r.height / 2], mira: [(p[0] + 1) / 2 * innerWidth, (1 - p[1]) / 2 * innerHeight], cam: window.__cam, t3: e.t3, modo: e.modo, nan: window.__nan || null }; });
    comprobar(Math.hypot(enc.centroFoto[0] - enc.mira[0], enc.centroFoto[1] - enc.mira[1]) < 3 && enc.cam[4], `el encaje: el punto que mira la cámara cae en el centro de la foto (${enc.mira.map(Math.round)} frente a ${enc.centroFoto.map(Math.round)}), con el centro óptico desplazado`, enc);
    comprobar(enc.modo === '3d' && !enc.nan && enc.t3.piezasCasa > 400 && enc.t3.arboles > 1000 && enc.t3.vecinos > 100, `la escena: ${enc.t3.piezasCasa} piezas de la casa, ${enc.t3.vecinos} casas del Catastro, ${enc.t3.arboles} árboles, ${Math.round(enc.t3.triangulos / 1000)} k triángulos`, enc.t3);
    const est = [];
    for (let i = 0; i < 9; i++) {
      await page.evaluate((i) => { const t = document.querySelectorAll('[data-parada]')[i]; const f = i === 0 ? null : t.querySelector('.ficha'); scrollTo(0, i === 0 ? 0 : f.getBoundingClientRect().top + scrollY - innerHeight * 0.3); }, i);
      await page.waitForFunction((i) => { const e = window.Sierra.web.montados.get(document.querySelector('[data-modulo="mundo"]')).inst.estado(); return e.t3 && Math.abs(e.t3.sVis - i) < 0.002; }, i, { timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(60);
      est.push(await page.evaluate(() => { const e = window.Sierra.web.montados.get(document.querySelector('[data-modulo="mundo"]')).inst.estado(); return { s: +e.t3.sVis.toFixed(3), h: +e.t3.hCam.toFixed(1), cam: e.t3.cam.map((v) => Math.round(v)), rot: [...document.querySelectorAll('.mundo__rotulos .rotulo.es-visible b')].map((b) => b.textContent), andado: Math.round(e.t3.andado) }; }));
    }
    comprobar(est.every((e, i) => Math.abs(e.s - i) < 0.003) && est.every((e) => e.h >= 1.2), 'la cámara recorre las 9 paradas, siempre sobre el suelo', est.map((e) => [e.s, e.h]));
    comprobar(est[0].rot.length === 0 && est[6].rot.some((r) => /Molino de Villajur/.test(r)) && est[7].rot.some((r) => /San Vicente/.test(r)) && est[8].andado >= 1589, 'rótulos por tramo: nada sobre la foto; el molino en su parada, la iglesia en la suya; al final, la vuelta entera andada', est.map((e) => e.rot));
    comprobar(est[6].andado === 686 && est[7].andado === 942, 'lo andado de la vuelta sigue al raíl (686 m en el molino, 942 en la iglesia)');
    comprobar(!pedidas.some((u) => /\/versiones\/a\/(img\/lugar|vendor)/.test(u)) && pedidas.some((u) => /\/img\/lugar\/alturas-cerca\.png/.test(u)), 'el relieve y la ortofoto se piden de la raíz (../../img/lugar), sin copias');
    // fuera de pantalla no pinta; con la pestaña oculta tampoco
    await page.evaluate(() => document.querySelector('#llegar').scrollIntoView());
    await page.waitForTimeout(400);
    const p1 = await page.evaluate(() => window.__pintadas); await page.mouse.wheel(0, 300); await page.waitForTimeout(500);
    const p2 = await page.evaluate(() => window.__pintadas);
    comprobar(p1 === p2, 'fuera del recorrido, la maqueta no pinta');
    // el contexto perdido vuelve al plan B
    await page.evaluate(() => { scrollTo(0, 0); document.querySelector('.mundo__lienzo').dispatchEvent(new Event('webglcontextlost', { cancelable: true })); });
    await page.waitForTimeout(200);
    comprobar(await page.evaluate(() => { const e = window.Sierra.web.montados.get(document.querySelector('[data-modulo="mundo"]')).inst.estado(); return e.modo === 'plano' && e.error3d === 'contexto perdido' && document.querySelector('.mundo').classList.contains('mundo--planb'); }), 'si se pierde el contexto WebGL, vuelve solo al plan B');
    comprobar(errores.length === 0, 'sin errores en la consola', errores);
    await ctx.close();
    // si falla la carga (Three.js vacío), plan B
    const f = await nueva({ movimiento: true });
    await f.page.goto(BASE + 'index.html?mundo=3d', { waitUntil: 'load' });
    await f.page.waitForFunction(() => { const e = window.Sierra.web.montados.get(document.querySelector('[data-modulo="mundo"]')).inst.estado(); return e.error3d; }, null, { timeout: 20000 }).catch(() => {});
    const ef = await f.page.evaluate(() => window.Sierra.web.montados.get(document.querySelector('[data-modulo="mundo"]')).inst.estado());
    comprobar(ef.modo === 'plano' && ef.error3d, 'si Three.js no carga, se queda el plan B', ef.error3d);
    await f.ctx.close();
    // en el móvil: plan B y el botón; Three.js no se pide hasta pulsar
    const mv = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, reducedMotion: 'no-preference' });
    await mv.addInitScript(sinCookies);
    await mv.route((u) => u.pathname.endsWith('/vendor/three-0.160.0.module.min.js') && !u.search.includes('real'), (q) => q.fulfill({ status: 200, contentType: 'text/javascript', body: ENVOLTORIO }));
    const pm = await mv.newPage();
    const pedM = []; pm.on('request', (q) => pedM.push(q.url()));
    await pm.goto(BASE + 'index.html?mundo=3d', { waitUntil: 'load' });
    await pm.waitForTimeout(1200);
    const em = await pm.evaluate(() => ({ e: window.Sierra.web.montados.get(document.querySelector('[data-modulo="mundo"]')).inst.estado(), b: !document.querySelector('[data-mundo="a3d"]').hidden }));
    comprobar(em.e.modo === 'plano' && em.b && !pedM.some((u) => /three-0\.160|alturas-|lugar-escena/.test(u)), 'móvil: plan B con «Ver la maqueta en 3D»; ni Three.js ni el relieve se piden antes de pulsar', em);
    await pm.tap('[data-mundo="a3d"]');
    await pm.waitForFunction(() => { const e = window.Sierra.web.montados.get(document.querySelector('[data-modulo="mundo"]')).inst.estado(); return e.t3 && e.cargado; }, null, { timeout: 120000 });
    const em2 = await pm.evaluate(() => window.Sierra.web.montados.get(document.querySelector('[data-modulo="mundo"]')).inst.estado());
    comprobar(em2.modo === '3d' && pedM.some((u) => /alturas-cerca4\.png/.test(u)) && em2.t3.arboles < 5000, `al pulsarlo, el 3D ligero (relieve a 4 m, ${em2.t3.arboles} árboles)`, em2.t3 && em2.t3.arboles);
    await mv.close();
  }

  /* ================= 6. la portada a pantalla completa (con una foto de 1920 px; prueba que no se publica) ================= */
  if (toca(6)) {
    console.log('\n6. La portada con una foto de 1920 px (ref/portada-grande, no se publica)');
    if (!existe('ref/portada-grande/index.html')) { comprobar(false, 'falta ref/portada-grande/index.html: python -I -X utf8 scripts/fotos.py --prueba-portada && node construir.mjs --prueba-portada'); }
    else {
      const { ctx, page } = await nueva({ viewport: { width: 1280, height: 800 } });
      await page.goto(BASE + 'ref/portada-grande/index.html?sin-webgl&hora=12:00', { waitUntil: 'load' });
      const g = await page.evaluate(() => { const f = document.querySelector('.mundo__foto--dia'), img = f.querySelector('img'), r = img.getBoundingClientRect(), t = document.querySelector('.portada__titulo').getBoundingClientRect();
        return { comp: f.dataset.comp, html: document.documentElement.classList.contains('comp-completa'), w: r.width, h: r.height, nat: /casa-dia-1920\.jpg$/.test(img.currentSrc) ? 1920 : img.currentSrc, iw: innerWidth, ih: innerHeight, h1: t.bottom < innerHeight, velo: getComputedStyle(document.querySelector('.mundo__velo')).opacity }; });
      comprobar(g.comp === 'completa' && g.html && g.w >= g.iw - 1 && g.h >= g.ih - 1 && g.nat === 1920 && g.h1, `con 1920 px, la foto pasa sola a pantalla completa (${Math.round(g.w)}×${Math.round(g.h)}), con el titular encima y su velo`, g);
      await ctx.close();
    }
  }

  /* ================= 7. rendimiento: LCP en móvil de gama media (CPU ×4, 4G lenta), con movimiento ================= */
  if (toca(7)) {
    console.log('\n7. Rendimiento: LCP en móvil (412×915, escala 1, CPU ×4, 4G lenta, con movimiento)');
    for (const [nombre, q] of [['de día', '&hora=12:00'], ['de noche', '&hora=23:30']]) {
      const pf = await nueva({ viewport: { width: 412, height: 915 }, movil: true, touch: true, movimiento: true });
      const cdp = await pf.ctx.newCDPSession(pf.page);
      await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await pf.page.addInitScript(() => { window.__lcp = 0; window.__lt = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__lcp = e.startTime; window.__lcpEl = (e.element && (e.element.tagName + '.' + (e.element.className || '') + ' ' + ((e.element.currentSrc || '').split('/').pop()))) || ''; } }).observe({ type: 'largest-contentful-paint', buffered: true }); new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push(Math.round(e.duration)); }).observe({ type: 'longtask', buffered: true }); });
      await pf.page.goto(PAG + q, { waitUntil: 'load' });
      await pf.page.waitForTimeout(3500);
      const r = await pf.page.evaluate(() => ({ lcp: Math.round(window.__lcp), el: window.__lcpEl, lt: window.__lt, cls: +performance.getEntriesByType('layout-shift').reduce((s2, e) => s2 + (e.hadRecentInput ? 0 : e.value), 0).toFixed(3) }));
      comprobar(r.lcp > 0 && r.lcp < 2500 && /^IMG/.test(r.el) && !/CANVAS/.test(r.el), `${nombre}: LCP ${(r.lcp / 1000).toFixed(2)} s y es la foto (${r.el}), no un lienzo; tareas largas al cargar: ${r.lt.join(', ') || 'ninguna'} ms; CLS ${r.cls}`, r);
      comprobar(r.cls < 0.1, `${nombre}: CLS ${r.cls}`);
      await pf.ctx.close();
    }
  }
} finally {
  if (browser) await browser.close();
  if (cogido) try { fs.rmdirSync(CANDADO); } catch (e) { /* ya */ }
  servidor.close();
}
console.log(`\n${nOk} bien, ${fallos.length} mal`);
if (fallos.length) { console.log('Fallos:\n - ' + fallos.join('\n - ')); process.exitCode = 1; }
