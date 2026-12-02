/* Verificación de la versión B «La casa a esta hora» (Playwright, UN navegador, ventanas pequeñas, escala 1).
   Uso: node verificar.mjs          (puerto 8984, o PUERTO=…; todo)
        node verificar.mjs 3 7      (solo esos bloques)
   EL PC ES COMPARTIDO: antes de abrir el navegador mira si hay otro chrome-headless-shell.exe y coge el candado
   ../.candado-playwright (mkdir; si lo tiene otro, espera). Lo suelta siempre al acabar. Sin capturas, sin WebGL.
   Mide comportamiento, no aspecto. Google Maps se sirve falso; cualquier otra petición a terceros se corta y se apunta. */
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const require = createRequire('C:/Users/alvar/Desktop/WEBS NEGOCIOS/alvarotaiagu.github.io/');
const { chromium } = require('playwright');

const B = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.join(B, '..', '..');
const PUERTO = +process.env.PUERTO || 8984;
const SOLO = process.argv.slice(2).map(Number).filter(Boolean);
const toca = (n) => !SOLO.length || SOLO.includes(n);
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const servidor = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(RAIZ, p);
  if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('no'); return; }
  res.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
servidor.on('error', (e) => { console.error(`El puerto ${PUERTO} está ocupado: ${e.message}. Prueba PUERTO=8994 node verificar.mjs`); process.exit(2); });
await new Promise((r) => servidor.listen(PUERTO, r));
const BASE = `http://localhost:${PUERTO}/versiones/b/`;
const PAG = BASE + 'index.html';
const FECHA = '2026-12-02';

const fallos = [];
let nOk = 0;
const comprobar = (cond, m, detalle) => { if (cond) { nOk++; console.log('  ok     ' + m); } else { fallos.push(m); console.log('  FALLO  ' + m + (detalle !== undefined ? ' → ' + JSON.stringify(detalle).slice(0, 700) : '')); } };
const nota = (m) => console.log('  ·      ' + m);
const LLAVE = 'sierra-b-cookies';
const sinCookies = `try { localStorage.setItem('${LLAVE}', 'si'); } catch (e) {}`;
const existe = (f) => fs.existsSync(path.join(B, f));
const leer = (f) => fs.readFileSync(path.join(B, f), 'utf8');
const json = (f) => JSON.parse(leer(f));
const raiz = (f) => JSON.parse(fs.readFileSync(path.join(RAIZ, f), 'utf8'));
const textoDe = (h) => h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const D = raiz('data/sierra.json'), DIST = raiz('data/distancias.json'), CASA = raiz('data/lugar-casa.json');
const FOTOS = json('data/fotos.json'), CAPAS = json('data/portada-capas.json'), PORT = json('img/portada/portada.json');
const tiempoTxt = (m) => (m >= 60 ? Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') + ' min' : m + ' min');
const kmTxt = (v) => (v < 30 ? (Math.round(v * 10) / 10).toFixed(1).replace('.', ',').replace(/,0$/, '') : String(Math.round(v)));
// el sol, con el mismo fichero que el navegador, para saber qué tiene que decir la página
const ctxS = { Intl, Date, Math, String }; ctxS.globalThis = ctxS;
vm.runInNewContext(leer('js/sol.js'), ctxS);
const SOL = ctxS.Sierra.sol, hm = SOL.hm;
const CASA_SOL = { lat: CASA.lat, lon: CASA.lon, horizonte: CASA.horizonte.grados };
const HOY = SOL.dia(2026, 12, 2, CASA_SOL);

/* ================= 1. archivos (sin navegador) ================= */
if (toca(1)) {
  console.log('\n1. Archivos, datos, fotos, portada y contrato');
  const htmls = fs.readdirSync(B).filter((f) => f.endsWith('.html'));
  comprobar(['index.html', 'aviso-legal.html', 'privacidad.html', 'cookies.html', 'accesibilidad.html'].every((f) => htmls.includes(f)) && !htmls.includes('404.html'), 'están la página y las cuatro legales (sin 404 propia: Pages usa la de la raíz)', htmls);
  for (const f of htmls) {
    const s = leer(f);
    comprobar(/^<!DOCTYPE html>\s*<html lang="es"[^>]*>\s*<head>\s*<meta charset="utf-8">\s*<meta name="robots" content="noindex, nofollow">/.test(s), `${f}: charset lo primero, noindex, nofollow y lang="es"`);
    const ids = [...s.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    const rep = ids.filter((x, i) => ids.indexOf(x) !== i);
    comprobar(rep.length === 0, `${f}: sin ids repetidos`, [...new Set(rep)]);
  }
  const html = leer('index.html');
  const rutas = new Set();
  for (const m of html.matchAll(/(src|srcset|href)="([^"]+)"/g)) for (const parte of (/srcset/.test(m[1]) ? m[2].split(',') : [m[2]])) {
    const r = parte.trim().split(/\s+/)[0].split('?')[0];
    if (r && r !== './' && r !== '../' && !/^(https?:|mailto:|tel:|#|data:)/.test(r)) rutas.add(r);
  }
  for (const m of html.matchAll(/url\(([^)]+)\)/g)) rutas.add(m[1]);
  const faltan = [...rutas].filter((r) => !existe(r));
  comprobar(faltan.length === 0, `index.html: existen los ${rutas.size} archivos que enlaza`, faltan);
  comprobar(['.nojekyll', 'manifest.json', 'img/og.jpg', 'marca/favicon.svg', 'marca/favicon-32.png', 'marca/apple-touch-icon.png', 'marca/icono-512.png'].filter((f) => f !== '.nojekyll').every(existe), 'manifest, og (1200×630), favicons propios');
  const fcss = leer('css/fuentes.css');
  comprobar(!/fonts\.(googleapis|gstatic)\.com/.test(html + fcss) && /"Big Shoulders Display"/.test(fcss) && /"Rethink Sans"/.test(fcss) && !/Anybody|Onest/.test(fcss + leer('css/estilos.css')), 'letras autoalojadas (Big Shoulders Display y Rethink Sans, SIL OFL); ni Anybody ni Onest');
  // la portada
  const F = FOTOS.find((f) => f.nombre === CAPAS.foto);
  comprobar(F && F.fuente && F.nitidez >= 0.8, `la foto de portada: ${F.fuente} (${F.ancho}×${F.alto}, nitidez ${F.nitidez})`);
  comprobar(PORT.ancho === F.ancho && PORT.servidos.every((w) => w <= PORT.ancho) && PORT.servidos.every((w) => existe(`img/portada/casa-${w}.webp`) && existe(`img/portada/luces-${w}.webp`)), 'las capas de la portada (la casa sin cielo y las luces de noche) en sus anchos, ninguno mayor que la foto');
  comprobar(PORT.cielo > 0.12 && PORT.cielo < 0.5 && PORT.horizonte.length === 101, `el recorte: ${(PORT.cielo * 100).toFixed(1)} % de la foto es cielo (transparente)`);
  comprobar(/<img class="escena__casa"[^>]*fetchpriority="high"/.test(html) && /<h1 class="nombre" id="t-portada"><span class="vh">Apartamentos Sierra<\/span><svg class="nombre__svg"/.test(html), 'la casa es un <img> real con prioridad alta; el h1 «Apartamentos Sierra» y el rótulo en trazado SVG');
  comprobar(html.indexOf('class="nombre"') < html.indexOf('class="escena"'), 'el nombre va DETRÁS de la casa (antes en el orden de pintado)');
  // fotos: la regla dura
  const todo = htmls.map(leer).join('') + JSON.stringify(FOTOS);
  comprobar(!/foto-familia|historia-la-era|foto-parreiro|foto-prad|Captura-de-pantalla|fonr|vi[ñn]edo|madre[ñn]as|bas[ií]lica|cer[aá]mica/i.test(todo), 'ninguna foto prohibida');
  comprobar(FOTOS.every((f) => f.servidos.every((w) => w <= f.ancho)), 'ninguna foto ampliada: los anchos servidos, a su tamaño real o menos');
  const faltanF = FOTOS.flatMap((f) => f.ficheros).filter((x) => !existe('img/fotos/' + x));
  comprobar(faltanF.length === 0 && FOTOS.every((f) => f.alt && f.alt.length > 20), 'cada foto existe en sus anchos (WebP y JPG) y lleva su alt en data/fotos.json', faltanF.slice(0, 4));
  comprobar(!/img\/fotos\/[a-z-]+-\d+\.(jpg|webp)/.test(leer('css/estilos.css')) && (html.match(/img\/fotos\//g) || []).length > 20, 'ninguna ruta de foto escrita a mano en el CSS: el HTML sale de data/fotos.json');
  comprobar(FOTOS.filter((f) => f.interior).every((f) => ['era', 'parreiro', 'pradin'].includes(f.apartamento)) && ['era', 'parreiro', 'pradin'].every((a) => FOTOS.filter((f) => f.apartamento === a).length >= 6), 'los interiores, cada uno con su apartamento (6 por apartamento)');
  comprobar(FOTOS.filter((f) => f.nitidez < 0.55).every((f) => f.ancho <= 800), 'las blandas (nitidez < 0,55) no pasan de 800 px');
  // textos
  const texto = textoDe(html);
  const alts = [...html.matchAll(/(?:alt|aria-label|title)="([^"]*)"/g)].map((m) => m[1]).join(' ');
  const cadenas = ['js/hora.js', 'js/salir.js', 'js/reserva.js', 'js/main.js', 'js/arranque.js'].map((f) => leer(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')).join('');
  comprobar(!/[—–]/.test(texto + alts) && !/[—–]/.test(cadenas), 'ni una raya (— ni –) en el texto, los alt ni los textos de los módulos');
  comprobar(!/\bTODO\b|\[PENDIENTE\]/.test(texto) && !/lorem ipsum/i.test(texto), 'sin TODO ni texto de relleno');
  comprobar(/671 80 82 60/.test(texto) && /info@apartamentossierra\.com/.test(texto) && /Palacio de Naviego, 10/.test(texto) && /33818/.test(texto), 'teléfono, correo y dirección');
  comprobar(/wa\.me\/34671808260/.test(html) && !/542215677/.test(html + cadenas), 'WhatsApp al 34671808260');
  comprobar(texto.includes(D.lema) && /Apartamentos rurales · Palacio de Naviego/.test(texto), 'en la portada: «Apartamentos rurales · Palacio de Naviego» y el lema literal');
  comprobar(D.opiniones.every((o) => texto.includes('«' + o.cita + '»') && texto.includes(o.firma)), 'lo que dicen: las citas literales con su firma');
  comprobar(!/aggregateRating|de 5 en Google|reseñas en Google/i.test(html), 'sin nota ni recuento de reseñas');
  comprobar(/Demostración:<\/b> así funcionaría su motor de reservas; no envía nada/.test(html), 'el simulador lleva su rótulo de demostración');
  comprobar(D.apartamentos.every((a) => html.includes(`href="${a.url}"`)) && (html.match(/Reservar de verdad/g) || []).length >= 3, '«Reservar de verdad» a la ficha de cada apartamento en su web');
  comprobar(!/wp-json|mphb|admin-ajax/.test(html + cadenas), 'no se llama a su API de MotoPress');
  comprobar(!/<iframe/.test(html) && !/<form/.test(html) && !/<input[^>]+type="(text|email|tel)"/.test(html), 'ningún iframe ni formulario: no se piden datos personales');
  comprobar(/hasta 3 \(por confirmar\)|Hasta 3 \(por confirmar\)|como mucho <em class="hueco-txt">\(por confirmar\)/.test(html), 'las plazas de El Pradín, «por confirmar»');
  comprobar(/La era donde se majaba el trigo/.test(texto) && /pajar en asturiano/.test(texto) && /la finca de al lado/.test(texto), 'de dónde viene el nombre de cada apartamento');
  comprobar(/Registro de turismo: <span class="hueco-txt">por confirmar<\/span>/.test(html) && /relación por confirmar/.test(texto), 'en el pie, el registro de turismo y el restaurante, por confirmar');
  comprobar(/Esta es una de las versiones de la propuesta · <a href="\.\.\/">Ver las demás<\/a>/.test(html), 'en el pie: «Esta es una de las versiones de la propuesta · Ver las demás» → ../');
  comprobar(!/piscina|barbacoa|mascota|aire acondicionado|chimenea/i.test(texto) && !/hace 13 años/.test(texto), 'nada de lo que no dicen, y los 13 años sin convertir en un año');
  const al = leer('aviso-legal.html');
  comprobar(/Ángela Sierra Amago/.test(al) && /09408593Y/.test(al) && /tomado de su aviso legal de 2021, por confirmar/.test(al), 'aviso legal: el titular de 2021, marcado «por confirmar»');
  // datos de una sola fuente
  const tabla = html.match(/<div class="tabla-caja salir__tabla"[\s\S]*?<\/table>/)[0];
  const orden = DIST.orden.slice().sort((a, b) => DIST.sitios[a].minutos - DIST.sitios[b].minutos || DIST.sitios[a].km - DIST.sitios[b].km);
  comprobar(orden.every((id) => new RegExp(`data-sitio="${id}"[^\\n]*<td class="cifra">${tiempoTxt(DIST.sitios[id].minutos)}</td><td class="cifra">${kmTxt(DIST.sitios[id].km)} km</td>`).test(tabla)), `sin JS, la tabla de distancias: los ${orden.length} sitios con los minutos y km de OSRM (../../data/distancias.json)`);
  comprobar(['oviedo', 'leon', 'fonsagrada'].every((id) => html.includes(tiempoTxt(DIST.llegar[id].minutos))) && html.includes(`${CASA.lat.toFixed(6)}, ${CASA.lon.toFixed(6)}`), 'cómo llegar: Oviedo, León y A Fonsagrada (OSRM) y las coordenadas del Catastro');
  comprobar(/<script>[\s\S]*C\.ahora = function[\s\S]*Sierra\.sol =[\s\S]*Sierra\.casa =[\s\S]*S\.luz = /.test(html.split('</head>')[0]), 'en el <head>, en línea: ahora.js (?fecha= y ?hora=), el sol y la luz, para pintar ya con la luz de su hora');
  const hor = JSON.stringify(CASA.horizonte.grados);
  comprobar(html.includes(hor.slice(0, 60)), 'la casa con el perfil del monte de ../../data/lugar-casa.json (360 valores)');
  // el mando: receta de borrado sobre copias en memoria
  const quitar = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b); return i < 0 || j < 0 ? null : s.slice(0, i) + s.slice(j + b.length); };
  const c1 = quitar(leer('construir.mjs'), '<!-- MANDO DE MAQUETA', '<!-- fin del MANDO DE MAQUETA -->');
  const c2 = quitar(leer('js/arranque.js'), '// MANDO DE MAQUETA', '// fin del MANDO DE MAQUETA');
  const c3 = quitar(leer('js/main.js'), '/* ============ 11. MANDO DE MAQUETA', '/* fin del MANDO DE MAQUETA */');
  const c4 = quitar(leer('css/estilos.css'), '/* ============ MANDO DE MAQUETA', '/* fin del MANDO DE MAQUETA */');
  const sinCom = (x) => x && x.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  comprobar(c1 && c2 && c3 && c4 && !/id="mando"/.test(c1) && !/revision/.test(sinCom(c2)) && !/mando/.test(sinCom(c3).replace(/verMando/g, '')) && !/\.mando\b/.test(c4), 'la receta de borrado del mando (README) deja los cuatro ficheros sin rastro del mando');
  try { new vm.Script(c3); new vm.Script(c2); comprobar(true, 'y main.js y arranque.js sin el mando siguen siendo JavaScript válido'); } catch (e) { comprobar(false, 'main.js y arranque.js sin el mando siguen siendo JavaScript válido', e.message); }
}

/* ================= navegador (con candado: una prueba a la vez en todo el PC) ================= */
const necesitaNav = !SOLO.length || SOLO.some((n) => n > 1);
const CANDADO = path.join(B, '..', '.candado-playwright');
let browser = null, tengoCandado = false;
const externas = [];
async function nueva(op = {}) {
  const ctxN = await browser.newContext({ viewport: op.viewport || { width: 1280, height: 800 }, deviceScaleFactor: 1, reducedMotion: op.movimiento ? 'no-preference' : 'reduce', hasTouch: !!op.touch, isMobile: !!op.movil, locale: 'es-ES', timezoneId: 'Europe/Madrid', javaScriptEnabled: !op.sinJs });
  if (!op.cookies) await ctxN.addInitScript(sinCookies);
  await ctxN.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.hostname === 'localhost') return route.continue();
    if (u.hostname === 'www.google.com') return route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>google falso</title>' });
    externas.push(u.href); return route.abort();
  });
  const page = await ctxN.newPage();
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource/.test(m.text())) errores.push(m.text()); });
  page.on('response', (r) => { if (r.status() === 404) errores.push('404 ' + r.url()); });
  page.errores = errores;
  return { ctx: ctxN, page };
}
const ir = async (page, url) => { await page.goto(url, { waitUntil: 'load' }); await page.waitForFunction(() => window.Sierra && window.Sierra.web && window.Sierra.hora); };
const montar = async (page, sec, mod) => { await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'start' }), sec); await page.waitForFunction((m) => document.querySelector(`[data-modulo="${m}"][data-montado]`), mod, { timeout: 8000 }); };
const caja = (page, s) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return { t: b.top, b: b.bottom, l: b.left, r: b.right, w: b.width, h: b.height }; }, s);
const solapa = (a, b) => a && b && !(a.b <= b.t + 1 || b.b <= a.t + 1 || a.r <= b.l + 1 || b.r <= a.l + 1);
// el contraste del texto de la portada medido contra el color REAL del cielo a su altura (gradiente 0/58/88/100 %)
const CONTRASTE_PORTADA = () => {
  const hex = (c) => c.trim().match(/^#/) ? [1, 3, 5].map((i) => parseInt(c.trim().slice(i, i + 2), 16)) : c.match(/[\d.]+/g).slice(0, 3).map(Number);
  const lum = (v) => { const c = v.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const cs = getComputedStyle(document.documentElement);
  const fondo = cs.getPropertyValue('--fondo').trim() || getComputedStyle(document.body).backgroundColor;
  const stops = [[0, hex(cs.getPropertyValue('--c-cenit'))], [0.58, hex(cs.getPropertyValue('--c-medio'))], [0.88, hex(cs.getPropertyValue('--c-horizonte'))], [1, hex(fondo)]];
  const P = document.querySelector('#portada').getBoundingClientRect();
  const en = (y) => { const t = Math.max(0, Math.min(1, (y - P.top) / P.height)); for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) { const [a, ca] = stops[i - 1], [b, cb] = stops[i], k = (t - a) / (b - a); return ca.map((v, j) => v + (cb[j] - v) * k); } return stops[3][1]; };
  const sel = '.portada__sobre, .portada__lema, .portada .btn--linea, .hora__tit, .hora__frase, .hora__ejes span, .hora__botones button[aria-pressed="false"]';
  return [...document.querySelectorAll(sel)].filter((e) => e.getBoundingClientRect().height > 0).map((e) => {
    const r = e.getBoundingClientRect(), t = lum(hex(getComputedStyle(e).color));
    const peor = Math.min(...[r.top + 2, r.top + r.height / 2, r.bottom - 2].map((y) => { const f = lum(en(y)); return (Math.max(t, f) + 0.05) / (Math.min(t, f) + 0.05); }));
    return [e.className || e.tagName, +peor.toFixed(2)];
  });
};

try {
if (necesitaNav) {
  const otros = (() => { try { return execSync('powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter \\"Name=\'chrome-headless-shell.exe\'\\" | Measure-Object).Count"', { encoding: 'utf8' }).trim(); } catch (e) { return '?'; } })();
  if (otros !== '0') { console.error(`\nHay ${otros} chrome-headless-shell.exe en marcha (otra prueba): espera y vuelve a lanzar.`); process.exitCode = 3; throw new Error('ocupado'); }
  try { fs.mkdirSync(CANDADO); tengoCandado = true; } catch (e) { console.error('\nEl candado ../.candado-playwright lo tiene otro agente: espera un par de minutos y vuelve a lanzar.'); process.exitCode = 3; throw new Error('candado'); }
  browser = await chromium.launch({ args: ['--disable-3d-apis', '--disable-gpu', '--disable-webgl'] });

/* ================= 2. portada a cinco tamaños (movimiento reducido: de día, quieta y completa) ================= */
if (toca(2)) {
  console.log('\n2. Portada: la composición pequeña (foto de 567 px) a cinco tamaños, con movimiento reducido');
  for (const [w, hh] of [[360, 640], [375, 667], [390, 844], [768, 1024], [1280, 800]]) {
    const { ctx: c, page } = await nueva({ viewport: { width: w, height: hh }, movil: w < 700, touch: w < 700 });
    await ir(page, PAG + `?fecha=${FECHA}&hora=22:30`);
    const m = await page.evaluate(() => {
      const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; };
      const img = document.querySelector('.escena__casa');
      return { cab: r('#cab'), dice: r('.portada__dice'), hora: r('#hora'), nombre: r('.nombre__svg'), escena: r('.escena'), btn: r('.portada__acc .btn--marca'), img: img.naturalWidth, iw: document.documentElement.clientWidth, ih: innerHeight, sw: document.documentElement.scrollWidth,
        franja: document.documentElement.dataset.franja, frase: document.querySelector('#hora-frase').textContent, modo: document.querySelector('#portada').dataset.modo, cw: img.getBoundingClientRect().width };
    });
    const base = m.escena.t + CAPAS.nombre.base * m.escena.h;
    comprobar(m.img > 0 && m.franja === 'dia' && /^A las /.test(m.frase), `${w}×${hh}: con movimiento reducido arranca DE DÍA aunque sean las 22:30, con la casa entera («${m.frase.slice(0, 60)}…»)`, m);
    comprobar(m.modo === 'pequena' && m.cw <= PORT.ancho + 0.5, `${w}×${hh}: la casa a ${Math.round(m.cw)} px: nunca más que sus ${PORT.ancho} px reales`);
    comprobar(Math.abs(m.nombre.b - base) <= 3 && m.nombre.t < base, `${w}×${hh}: la línea de base del nombre cae donde dice data/portada-capas.json (detrás del monte y del tejado)`, { nombre: m.nombre, base });
    comprobar(!solapa(m.nombre, m.dice) && !solapa(m.nombre, m.hora) && m.nombre.t >= m.cab.b - 2, `${w}×${hh}: el nombre no pisa el texto ni el mando de la hora`, m);
    comprobar(m.btn.b <= m.ih || w < 380, `${w}×${hh}: «Ver fechas» a la vista sin bajar`, m.btn);
    comprobar(m.sw <= m.iw && m.escena.b <= Math.max(m.ih, m.escena.b) , `${w}×${hh}: sin desbordes en horizontal`, { sw: m.sw, iw: m.iw });
    if (w < PORT.ancho) comprobar(m.escena.l <= 0 && m.escena.r >= m.iw - 1, `${w}×${hh}: más estrecha que la foto: la foto a su tamaño, recortada de lado (encuadre ${CAPAS.encuadreEstrecho})`, m.escena);
    comprobar(page.errores.length === 0, `${w}×${hh}: sin errores`, page.errores);
    await c.close();
  }
}

/* ================= 3. la hora: cuatro horas de prueba (?hora=) cambian el cielo, la foto, las ventanas y la frase ================= */
if (toca(3)) {
  console.log(`\n3. La luz a cuatro horas del ${FECHA} (el sol sale a las ${hm(HOY.sale)}, da en la casa de ${HOY.tramos.map((t) => hm(t[0]) + ' a ' + hm(t[1])).join(' y ')} y se pone a las ${hm(HOY.pone)})`);
  const horas = [['08:53', 'amanecer', /el sol ya ha salido, pero no asoma por encima del monte hasta las/], ['12:20', 'dia', /el sol da en la casa hasta las/], ['17:40', 'atardecer', /el sol ya se escondió detrás del monte, a las .*y se pone a las/], ['22:30', 'noche', /es de noche\. Mañana amanece a las/]];
  const vistos = {};
  for (const vp of [{ width: 1280, height: 800 }, { width: 390, height: 844, movil: true }]) {
    for (const [hora, franja, frase] of horas) {
      const { ctx: c, page } = await nueva({ viewport: vp, movil: vp.movil, touch: vp.movil, movimiento: true });
      await ir(page, PAG + `?fecha=${FECHA}&hora=${hora}`);
      await page.waitForFunction(() => !document.documentElement.classList.contains('sin-transicion'));
      const v = await page.evaluate(() => { const cs = getComputedStyle(document.documentElement); return { franja: document.documentElement.dataset.franja, cielo: document.documentElement.dataset.cielo, cenit: cs.getPropertyValue('--c-cenit').trim(), horiz: cs.getPropertyValue('--c-horizonte').trim(), filtro: getComputedStyle(document.querySelector('.escena__casa')).filter, luces: +getComputedStyle(document.querySelector('.escena__luces')).opacity, estrellas: +getComputedStyle(document.querySelector('.cielo__estrellas')).opacity, fondo: getComputedStyle(document.body).backgroundColor, frase: document.querySelector('#hora-frase').textContent, pie: document.querySelector('#pie').dataset.franjaPie, pieFrase: document.querySelector('#pie-frase').textContent, mascaraLuces: getComputedStyle(document.querySelector('.escena__luces')).maskImage || getComputedStyle(document.querySelector('.escena__luces')).webkitMaskImage, dial: document.querySelector('#hora-dial').value }; });
      const cont = await page.evaluate(CONTRASTE_PORTADA);
      const bajos = cont.filter(([, k]) => k < 4.5);
      if (vp.width === 1280) {
        vistos[hora] = v;
        comprobar(v.franja === franja && frase.test(v.frase), `${hora}: franja «${v.franja}» y la frase: «${v.frase}»`, v);
        comprobar((franja === 'noche' ? v.luces > 0.95 && v.estrellas > 0.9 : v.luces < 0.05) && /url\(/.test(v.mascaraLuces), `${hora}: ventanas y faroles ${franja === 'noche' ? 'encendidos' : 'apagados'} (opacidad ${v.luces}, solo donde hay casa: con la máscara de la foto), estrellas ${v.estrellas}`);
        comprobar(franja === 'noche' || franja === 'atardecer' ? v.pie === 'dia' : v.pie === 'noche', `${hora}: el pie enseña la casa a la hora contraria (${v.pie}): «${v.pieFrase}»`);
        comprobar(Math.abs(+v.dial - (+hora.slice(0, 2) * 60 + +hora.slice(3))) <= 5, `${hora}: el deslizador marca la hora (${v.dial} min)`);
      }
      comprobar(bajos.length === 0, `${hora} a ${vp.width} px: el texto de la portada sobre el cielo de esa hora llega a 4,5:1 (peor ${Math.min(...cont.map(([, k]) => k)).toFixed(2)}, cielo ${v.cielo})`, bajos);
      comprobar(page.errores.length === 0, `${hora} a ${vp.width} px: sin errores`, page.errores);
      await c.close();
    }
  }
  const cen = new Set(Object.values(vistos).map((v) => v.cenit)), fil = new Set(Object.values(vistos).map((v) => v.filtro)), fon = new Set(Object.values(vistos).map((v) => v.fondo));
  comprobar(cen.size === 4 && fil.size === 4 && fon.size >= 3, `las cuatro horas dan cuatro cielos, cuatro gradaciones de la foto y la página teñida (${fon.size} fondos)`, { cen: [...cen], fil: [...fil] });
  const br = (f) => +((f.match(/brightness\(([\d.]+)\)/) || [])[1]);
  comprobar(br(vistos['22:30'].filtro) < 0.4 && br(vistos['12:20'].filtro) > 0.95, `de noche la foto se oscurece (brillo ${br(vistos['22:30'].filtro)}) y de día no (${br(vistos['12:20'].filtro)})`);
}

/* ================= 4. la composición GRANDE (foto de 1920 px o más; prueba que no se publica) ================= */
if (toca(4)) {
  console.log('\n4. La composición grande: con una foto de 1920 px, a pantalla completa (ref/prueba-grande.html)');
  if (!existe('ref/prueba-grande.html')) comprobar(false, 'falta ref/prueba-grande.html: python -I -X utf8 scripts/portada-capas.py --prueba-grande && node construir.mjs --prueba-grande');
  else for (const [w, hh] of [[1280, 800], [390, 844]]) {
    const { ctx: c, page } = await nueva({ viewport: { width: w, height: hh }, movil: w < 700, touch: w < 700 });
    await ir(page, BASE + `ref/prueba-grande.html?fecha=${FECHA}&hora=12:20`);
    const m = await page.evaluate(() => { const r = (s) => { const b = document.querySelector(s).getBoundingClientRect(); return { t: b.top, b: b.bottom, l: b.left, r: b.right, w: b.width, h: b.height }; }; const img = document.querySelector('.escena__casa'); return { modo: document.querySelector('#portada').dataset.modo, escena: r('.escena'), portada: r('#portada'), nombre: r('.nombre__svg'), btn: r('.portada__acc .btn--marca'), nat: img.naturalWidth, iw: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth }; });
    comprobar(m.modo === 'grande' && m.escena.w >= m.iw - 1 && m.escena.h >= m.portada.h - 1, `${w}×${hh}: la foto cubre toda la portada (${Math.round(m.escena.w)}×${Math.round(m.escena.h)})`, m);
    comprobar(m.nombre.t >= 0 && m.nombre.b <= m.portada.b && m.nombre.w > m.iw * 0.4, `${w}×${hh}: el nombre, entero en la pantalla y grande (${Math.round(m.nombre.w)} px)`, m.nombre);
    comprobar(m.btn.b <= hh && m.sw <= m.iw, `${w}×${hh}: «Ver fechas» a la vista y sin desbordes`);
    comprobar(page.errores.length === 0, `${w}×${hh}: sin errores`, page.errores);
    await c.close();
  }
}

/* ================= 5. la casa, los tres apartamentos y el visor ================= */
if (toca(5)) {
  console.log('\n5. La casa, los apartamentos, la galería y el visor');
  const { ctx: c, page } = await nueva();
  await ir(page, PAG + `?fecha=${FECHA}&hora=12:20`);
  const r = await page.evaluate(() => ({
    filas: [...document.querySelectorAll('.galeria__fila')].map((f) => [...f.querySelectorAll('.galeria__foto')].map((b) => Math.round(b.getBoundingClientRect().height))),
    marco: [...new Set([...document.querySelectorAll('.galeria__foto')].map((b) => getComputedStyle(b).borderTopWidth + getComputedStyle(b).padding))],
    areas: [...document.querySelectorAll('.apto')].map((a) => getComputedStyle(a).gridTemplateAreas),
    hoy: document.querySelector('#casa-hoy').hidden ? '' : document.querySelector('#casa-hoy').textContent,
    lista: document.querySelectorAll('.casa__lista li').length, comun: document.querySelectorAll('.comun__lista li').length, cifras: document.querySelectorAll('.apto__cifras .gorda').length,
  }));
  comprobar(r.filas.length === 8 && r.filas.every((f) => Math.max(...f) - Math.min(...f) <= 1), 'las galerías: fotos de la MISMA altura en cada fila', r.filas);
  comprobar(r.marco.length === 1 && /^0px0px$/.test(r.marco[0]), 'fotos sin marco', r.marco);
  comprobar(new Set(r.areas).size === 3, 'tres composiciones distintas para los tres apartamentos', r.areas);
  comprobar(r.lista === 5 && r.comun === 6 && r.cifras === 12, 'la casa (5 cosas con icono y detalle), lo común una vez (6) y 4 cifras grandes por apartamento');
  const esperado = `el sol da en la casa ${HOY.tramos.map((t) => 'de ' + hm(t[0]) + ' a ' + hm(t[1])).join(' y ')}`;
  comprobar(r.hoy.includes(esperado), `«Hoy, el sol en la casa»: ${r.hoy}`, esperado);
  const nombres = await page.evaluate(() => [...document.querySelectorAll('[data-visor]')].map((b) => b.dataset.visor));
  const malos = [];
  for (const n of nombres) {
    await page.evaluate((x) => document.querySelector(`[data-visor="${x}"]`).scrollIntoView({ block: 'center' }), n);
    await page.click(`[data-visor="${n}"]`);
    const v = await page.evaluate(() => ({ abierto: document.querySelector('#visor').open, n: document.querySelector('#visor-img').dataset.nombre, src: document.querySelector('#visor-img').getAttribute('src') }));
    if (!v.abierto || v.n !== n || !v.src.includes(n + '-')) malos.push([n, v]);
    await page.keyboard.press('Escape');
  }
  comprobar(malos.length === 0 && nombres.length === 23, `el visor: cada una de las ${nombres.length} miniaturas abre SU foto (por nombre)`, malos.slice(0, 3));
  await page.click('[data-visor="parreiro-bano"]'); await page.click('.visor__sig');
  const sig = await page.evaluate(() => [document.querySelector('#visor-img').dataset.nombre, document.querySelector('#visor-cuenta').textContent]);
  await page.keyboard.press('Escape');
  comprobar(/^parreiro-/.test(sig[0]) && /El Parreiro/.test(sig[1]), 'y pasa a la siguiente del MISMO apartamento', sig);
  await page.evaluate(() => document.querySelector('#apto-pradin').scrollIntoView({ block: 'start' }));
  await page.waitForTimeout(150);
  comprobar(await page.evaluate(() => document.querySelector('.aptos__indice a.es-actual') && document.querySelector('.aptos__indice a.es-actual').dataset.apto) === 'pradin', 'el índice marca el apartamento que se ve');
  comprobar(page.errores.length === 0, 'sin errores', page.errores);
  await c.close();
}

/* ================= 6. si sales ahora ================= */
if (toca(6)) {
  console.log('\n6. «Si sales ahora»: llegadas y luz que queda');
  const { ctx: c, page } = await nueva();
  await ir(page, PAG + `?fecha=${FECHA}&hora=16:00`);
  await page.evaluate(() => document.querySelector('.hora__botones [data-momento="ahora"]').click());
  await montar(page, '#alrededor', 'salir');
  const leiT = DIST.sitios.leitariegos, Dl = SOL.dia(2026, 12, 2, { lat: leiT.lat, lon: leiT.lon, horizonte: null });
  const fila = async (id) => page.evaluate((x) => { const f = document.querySelector(`.salir__fila[data-sitio="${x}"]`); return { llega: f.querySelector('.salir__llega b').textContent, luz: f.querySelector('.salir__llega span').textContent, href: f.href, d: f.dataset.luz }; }, id);
  const s = await page.evaluate(() => ({ filas: [...document.querySelectorAll('.salir__fila')].map((f) => f.dataset.sitio), tabla: getComputedStyle(document.querySelector('.salir__tabla')).display, salida: document.querySelector('#salir-txt').textContent }));
  const orden = DIST.orden.slice().sort((a, b) => DIST.sitios[a].minutos - DIST.sitios[b].minutos || DIST.sitios[a].km - DIST.sitios[b].km);
  comprobar(JSON.stringify(s.filas) === JSON.stringify(orden) && s.tabla === 'none' && s.salida === '16:00', `los ${s.filas.length} sitios, de más cerca a más lejos, saliendo a la hora de la portada (${s.salida}); la tabla queda de respaldo`, s);
  const l = await fila('leitariegos');
  const q = Dl.pone - (16 * 60 + leiT.minutos);
  comprobar(l.llega === 'Llegas a las ' + hm(16 * 60 + leiT.minutos) && l.luz.includes(hm(Dl.pone)) && l.luz.includes(`${Math.floor(q / 60)} h ${String(q % 60).padStart(2, '0')} min`) && l.d === 'sol', `Leitariegos saliendo a las 16:00: «${l.llega}», «${l.luz}» (puesta allí calculada: ${hm(Dl.pone)})`, l);
  comprobar(/maps\/dir\/\?api=1&origin=43\.068783,-6\.547027&destination=42\.99897,-6\.41854/.test(l.href), 'cada sitio abre su ruta en Google Maps desde la casa');
  await page.evaluate(() => { const r = document.querySelector('#salir-hora'); r.value = '1020'; r.dispatchEvent(new Event('input', { bubbles: true })); });
  const o = await fila('oviedo');
  comprobar(o.llega === 'Llegas a las ' + hm(17 * 60 + DIST.sitios.oviedo.minutos) && o.d !== 'sol', `moviendo la salida a las 17:00, a Oviedo: «${o.llega}», «${o.luz}»`, o);
  await page.click('[data-salir="ahora"]');
  comprobar(await page.evaluate(() => document.querySelector('#salir-txt').textContent) === '16:00', 'y «A la hora de arriba» vuelve a la de la portada');
  comprobar(page.errores.length === 0, 'sin errores', page.errores);
  await c.close();
}

/* ================= 7. el simulador ================= */
if (toca(7)) {
  console.log('\n7. Ver fechas: el simulador marcado y su motor real');
  const { ctx: c, page } = await nueva();
  await ir(page, PAG + `?fecha=${FECHA}`);
  await montar(page, '#reservar', 'reserva');
  await page.click('label.sim__apto:has(input[value="pradin"])');
  const libres = await page.evaluate(() => [...document.querySelectorAll('.dia:not([aria-disabled]):not(.es-ocupado)')].map((b) => +b.dataset.t));
  const DIA = 86400000; let a = null, b = null;
  for (const t of libres) { if ([1, 2, 3].every((k) => libres.includes(t + k * DIA))) { a = t; b = t + 3 * DIA; break; } }
  await page.click(`.dia[data-t="${a}"]`); await page.click(`.dia[data-t="${b}"]`);
  const est = () => page.evaluate(() => window.Sierra.web.montados.get(document.querySelector('[data-modulo="reserva"]')).inst.estado());
  const r = await page.evaluate(() => ({ total: document.querySelector('.resumen__total') && document.querySelector('.resumen__total').innerText, real: document.querySelector('.resumen__acc a').href, wa: document.querySelector('.resumen__otros a[href^="https://wa.me"]').href, mail: document.querySelector('.resumen__otros a[href^="mailto:"]').href, sello: document.querySelector('.resumen__sello').innerText, supuestos: document.querySelector('.resumen__supuestos').innerText }));
  const e = await est();
  comprobar(e.apto === 'pradin' && e.entrada && e.salida && /Total de ejemplo/i.test(r.total), 'El Pradín, llegada y salida: el resumen da el total «de ejemplo»', { e, r });
  comprobar(r.real === D.apartamentos[2].url, '«Reservar de verdad» va a la ficha de El Pradín en su web');
  comprobar(/^https:\/\/wa\.me\/34671808260\?text=/.test(r.wa) && /noches/.test(decodeURIComponent(r.wa)) && /^mailto:info@apartamentossierra\.com\?subject=/.test(r.mail), 'WhatsApp y correo con las fechas ya escritas (sin pedir datos)');
  comprobar(/Demostración/i.test(r.sello) && /por confirmar/.test(r.supuestos), 'el sello «Demostración» y los supuestos dichos en la página');
  for (let i = 0; i < 4; i++) await page.click('[data-personas="1"]').catch(() => {});
  comprobar((await est()).personas === 3 && /por confirmar/.test(await page.evaluate(() => (document.querySelector('.resumen__nota') || {}).innerText || '')), 'El Pradín llega a 3 personas, con la tercera «por confirmar»');
  await page.click('label.sim__apto:has(input[value="era"])');
  comprobar((await est()).personas === 2, 'al pasar a La Era, como mucho 2 personas');
  comprobar(/ocupado \(de ejemplo\)/.test(await page.evaluate(() => (document.querySelector('.dia.es-ocupado') || { getAttribute: () => '' }).getAttribute('aria-label'))), 'los días ocupados dicen «de ejemplo»');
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
  comprobar(await page.evaluate((k) => document.querySelector('#cookies').hidden && getComputedStyle(document.querySelector('#cookies')).display === 'none' && localStorage.getItem(k) === 'si', LLAVE), '«Entendido» lo cierra de verdad y lo recuerda');
  await page.reload({ waitUntil: 'load' });
  comprobar(await page.evaluate(() => document.querySelector('#cookies').hidden), 'al volver, ya no sale');
  comprobar(await page.evaluate(() => !document.querySelector('#mapa iframe')), 'el mapa de Google no existe hasta pulsar');
  await page.evaluate(() => document.querySelector('#mapa-btn').scrollIntoView({ block: 'center' }));
  await page.click('#mapa-btn'); await page.waitForSelector('#mapa iframe');
  comprobar(await page.evaluate(() => /google\.com\/maps\?q=43\.06/.test(document.querySelector('#mapa iframe').src) && /output=embed/.test(document.querySelector('#mapa iframe').src)), 'al pulsar, el mapa sin clave de API en el punto de la casa');
  await c.close();
}

/* ================= 9. móvil ================= */
if (toca(9)) {
  console.log('\n9. Móvil: menú, anchos, la barra del navegador y el mando de la hora con el dedo');
  for (const [w, hh] of [[360, 640], [390, 844]]) {
    const { ctx: c, page } = await nueva({ viewport: { width: w, height: hh }, movil: true, touch: true });
    await ir(page, PAG);
    const d0 = await page.evaluate(() => { const w2 = document.documentElement.clientWidth; return { sw: document.documentElement.scrollWidth, w: w2, anchos: [...document.querySelectorAll('main *, footer *, header *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > w2 + 1 || r.left < -1) && !e.closest('svg, .menu-movil, .galeria__fila, .tabla-caja, .escena, .portada__escenario, .pie__escena, .cielo') && getComputedStyle(e).position !== 'fixed' && !e.classList.contains('vh'); }).slice(0, 4).map((e) => e.tagName + '.' + e.className) }; });
    comprobar(d0.sw <= d0.w && d0.anchos.length === 0, `${w}×${hh}: sin desbordes horizontales`, d0);
    await page.tap('#menu-btn'); await page.waitForTimeout(350);
    comprobar(await page.evaluate(() => document.querySelector('#menu-btn').getAttribute('aria-expanded') === 'true' && getComputedStyle(document.querySelector('#menu-movil')).visibility === 'visible'), `${w}×${hh}: el menú se abre con aria-expanded`);
    await page.tap('#menu-movil a[href="#alrededor"]'); await page.waitForTimeout(700);
    comprobar(await page.evaluate(() => Math.abs(document.querySelector('#alrededor').getBoundingClientRect().top) < 80 && !document.body.classList.contains('menu')), `${w}×${hh}: un enlace del menú lleva a su sección y cierra el menú`);
    await page.evaluate(() => scrollTo(0, 0));
    await page.tap('.hora__botones [data-momento="noche"]');
    comprobar(await page.evaluate(() => document.documentElement.dataset.franja === 'noche' && document.querySelector('[data-momento="noche"]').getAttribute('aria-pressed') === 'true'), `${w}×${hh}: con el dedo, «Noche» pone la casa de noche`);
    await c.close();
  }
  const { ctx: c, page } = await nueva({ viewport: { width: 390, height: 844 }, movil: true, touch: true });
  await ir(page, PAG);
  await page.evaluate(() => { window.__rs = 0; document.addEventListener('sierra:resize', () => window.__rs++); window.scrollTo(0, 2600); });
  await page.waitForTimeout(200);
  const t0 = await page.evaluate(() => document.querySelector('#alrededor').getBoundingClientRect().top);
  const tops = [];
  for (const dh of [56, 0, 56, 0]) { await page.setViewportSize({ width: 390, height: 844 + dh }); await page.waitForTimeout(260); tops.push(Math.round(await page.evaluate(() => document.querySelector('#alrededor').getBoundingClientRect().top) - t0)); }
  comprobar(await page.evaluate(() => window.__rs) === 0, `la barra del móvil (4 cambios de alto) no lanza sierra:resize (desplazamiento de la página: ${tops.join(', ')} px; la portada mide en svh)`);
  await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(400);
  comprobar(await page.evaluate(() => window.__rs) >= 1, 'girar el móvil sí lanza sierra:resize');
  await c.close();
}

/* ================= 10. sin JS y legales ================= */
if (toca(10)) {
  console.log('\n10. Sin JS y legales');
  const { ctx: c, page } = await nueva({ sinJs: true });
  await page.goto(PAG, { waitUntil: 'load' });
  const s = await page.evaluate(() => ({ img: document.querySelector('.escena__casa').naturalWidth, vis: getComputedStyle(document.querySelector('.escena__casa')).visibility, franja: document.documentElement.dataset.franja, hora: getComputedStyle(document.querySelector('#hora')).display, tabla: getComputedStyle(document.querySelector('.salir__tabla')).display, fichas: document.querySelectorAll('.sim__fichas a').length, luces: getComputedStyle(document.querySelector('.escena__luces')).display, nombre: document.querySelector('.nombre__svg').getBoundingClientRect().width }));
  comprobar(s.img > 0 && s.vis === 'visible' && s.franja === 'dia' && s.luces === 'none' && s.nombre > 200, 'sin JS: la casa de día, quieta y completa, con el nombre detrás', s);
  comprobar(s.hora === 'none' && s.tabla !== 'none' && s.fichas === 3, 'sin JS: sin mando de la hora; la tabla de distancias y las fichas de su motor', s);
  await c.close();
  const c2 = await nueva();
  for (const f of ['aviso-legal.html', 'privacidad.html', 'cookies.html', 'accesibilidad.html']) {
    await c2.page.goto(BASE + f, { waitUntil: 'load' });
    const t = await c2.page.evaluate(() => ({ h1: document.querySelector('h1').textContent, sw: document.documentElement.scrollWidth <= innerWidth, volver: !!document.querySelector('a[href="../"]') }));
    comprobar(t.h1.length > 4 && t.sw && t.volver, `${f}: «${t.h1}», sin desbordes y con «Ver las demás versiones»`);
  }
  comprobar(c2.page.errores.length === 0, 'sin errores en las legales', c2.page.errores);
  await c2.ctx.close();
}

/* ================= 11. foco, contraste en el navegador (cuatro horas), mando y rendimiento ================= */
if (toca(11)) {
  console.log('\n11. Foco con tejadillo, contraste medido a cuatro horas, mando de maqueta y rendimiento');
  const { ctx: c, page } = await nueva();
  await ir(page, PAG);
  const focos = [];
  for (let i = 0; i < 10; i++) { await page.keyboard.press('Tab'); await page.waitForTimeout(30); focos.push(await page.evaluate(() => { const m = document.querySelector('#foco-hastial'); return { el: document.activeElement.tagName, vis: m.classList.contains('es-visible'), lados: ((m.querySelector('path').getAttribute('d') || '').match(/L/g) || []).length }; })); }
  comprobar(focos.filter((f) => f.vis && f.lados === 6).length >= 8, `el foco del teclado es un recuadro con el tejadillo del hastial (${focos.filter((f) => f.vis).length} de ${focos.length} paradas)`, focos.slice(0, 3));
  comprobar(focos.some((f) => f.el === 'INPUT'), 'con el teclado se llega al deslizador de la hora', focos.map((f) => f.el));
  await c.close();
  for (const hora of ['08:53', '12:20', '17:40', '22:30']) {
    const c1 = await nueva({ movimiento: true });
    await ir(c1.page, PAG + `?fecha=${FECHA}&hora=${hora}`);
    const bajos = await c1.page.evaluate(() => {
      const lum = (c) => { const v = c.match(/[\d.]+/g).slice(0, 3).map((x) => { x = +x / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
      const fondo = (e) => { for (; e; e = e.parentElement) { const b = getComputedStyle(e).backgroundColor; if (b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b)) return b; } return getComputedStyle(document.body).backgroundColor; };
      return [...document.querySelectorAll('main section:not(.portada) :is(p, li, dt, dd, h2, h3, a, small, th, td, figcaption, blockquote, b, span.ud, label), footer :is(p, a, h2)')].filter((e) => e.getBoundingClientRect().height > 0 && e.textContent.trim() && getComputedStyle(e).visibility !== 'hidden').map((e) => { const a = lum(getComputedStyle(e).color), b = lum(fondo(e)); return [e.tagName + '.' + e.className, +((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2)]; }).filter(([, r]) => r < 4.5).slice(0, 5);
    });
    comprobar(bajos.length === 0, `${hora} (franja ${await c1.page.evaluate(() => document.documentElement.dataset.franja)}): todo el texto de la página llega a 4,5:1`, bajos);
    if (hora === '12:20') {
      const opac = await c1.page.evaluate(() => [...document.querySelectorAll('main p, main li, main h2, main h3, main a, main small, footer p')].filter((e) => e.getBoundingClientRect().height > 0 && +getComputedStyle(e).opacity < 1).map((e) => e.className).slice(0, 5));
      comprobar(opac.length === 0, 'ningún texto se apaga con opacidad', opac);
      comprobar(await c1.page.evaluate(() => document.querySelector('#mando').hidden && getComputedStyle(document.querySelector('#mando')).display === 'none'), 'sin ?revision el mando no existe para el cliente');
    }
    await c1.ctx.close();
  }
  const rev = await nueva({ cookies: true });
  await ir(rev.page, PAG + `?revision&fecha=${FECHA}&hora=22:30`);
  const m0 = await rev.page.evaluate(() => ({ mando: getComputedStyle(document.querySelector('#mando')).display, ck: !document.querySelector('#cookies').hidden }));
  await rev.page.click('#ck-si');
  comprobar(m0.ck && m0.mando === 'none' && await rev.page.evaluate(() => getComputedStyle(document.querySelector('#mando')).display) === 'flex', 'con ?revision el mando se aparta mientras está el aviso de cookies y sale al cerrarlo', m0);
  await rev.page.click('.hora__botones [data-momento="noche"]');
  await rev.page.click('#mando [data-densidad="sobria"]');
  await montar(rev.page, '#alrededor', 'salir');
  const so = await rev.page.evaluate(() => ({ sobria: document.documentElement.classList.contains('densidad-sobria'), fondo: getComputedStyle(document.body).backgroundColor, franja: document.documentElement.dataset.franja, vistazo: getComputedStyle(document.querySelector('#vistazo')).display, anio: getComputedStyle(document.querySelector('#anio')).display, filasAnio: document.querySelectorAll('#anio tbody tr').length, tabla: getComputedStyle(document.querySelector('.salir__tabla')).display, url: location.search }));
  comprobar(so.sobria && so.franja === 'noche' && so.fondo === 'rgb(238, 243, 247)' && so.vistazo === 'block' && so.anio === 'block' && so.filasAnio === 12 && so.tabla !== 'none' && /densidad=sobria/.test(so.url), '«Sobria»: la página no se tiñe (la hora se queda en la portada) y AÑADE «Los tres, de un vistazo», «El sol en la casa, mes a mes» (12 filas) y la tabla de distancias', so);
  await rev.page.click('#mando [data-densidad="hora"]');
  comprobar(await rev.page.evaluate(() => !document.documentElement.classList.contains('densidad-sobria') && getComputedStyle(document.body).backgroundColor !== 'rgb(238, 243, 247)' && getComputedStyle(document.querySelector('#anio')).display === 'none'), 'y se puede volver a «A esta hora»');
  comprobar(rev.page.errores.length === 0, 'sin errores en la consola', rev.page.errores);
  await rev.ctx.close();
  // rendimiento: móvil de gama media (CPU ×4, 4G lenta), escala 1, con movimiento
  const pf = await nueva({ viewport: { width: 412, height: 915 }, movil: true, touch: true, movimiento: true });
  const cdp = await pf.ctx.newCDPSession(pf.page);
  await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await pf.page.addInitScript(() => { window.__lcp = 0; window.__lt = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__lcp = e.startTime; window.__lcpEl = (e.element && (e.element.tagName + '.' + (e.element.className.baseVal ?? e.element.className))) || ''; window.__lcpUrl = e.url; } }).observe({ type: 'largest-contentful-paint', buffered: true }); new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push(Math.round(e.duration)); }).observe({ type: 'longtask', buffered: true }); });
  await pf.page.goto(PAG, { waitUntil: 'load' });
  await pf.page.waitForTimeout(3000);
  const r = await pf.page.evaluate(() => ({ lcp: Math.round(window.__lcp), el: window.__lcpEl, url: (window.__lcpUrl || '').split('/').pop(), lt: window.__lt, cls: +performance.getEntriesByType('layout-shift').reduce((s2, e) => s2 + (e.hadRecentInput ? 0 : e.value), 0).toFixed(3) }));
  comprobar(r.lcp > 0 && r.lcp < 2500 && /escena__casa|nombre/.test(r.el) && !/CANVAS/.test(r.el), `LCP ${(r.lcp / 1000).toFixed(2)} s en móvil estrangulado; el elemento: ${r.el}${r.url ? ' (' + r.url + ')' : ''}; tareas largas: ${r.lt.join(', ') || 'ninguna'} ms; CLS ${r.cls}`, r);
  comprobar(r.cls < 0.1, `CLS ${r.cls}`);
  const inp = await pf.page.evaluate(() => new Promise((res) => { const b = document.querySelector('[data-momento="noche"]'); const t0 = performance.now(); b.click(); requestAnimationFrame(() => requestAnimationFrame(() => res(Math.round(performance.now() - t0)))); }));
  comprobar(inp < 200, `cambiar la hora («Noche») con la CPU ×4: ${inp} ms hasta el siguiente fotograma`);
  await pf.ctx.close();
}

/* ================= 12. con movimiento (una vez, al final) ================= */
if (toca(12)) {
  console.log('\n12. Con movimiento: las letras suben desde detrás del tejado, la luz cambia con transición y el cielo se arrastra');
  const { ctx: c, page } = await nueva({ movimiento: true });
  await page.goto(PAG + `?fecha=${FECHA}&hora=12:20`, { waitUntil: 'domcontentloaded' });
  const anim = await page.evaluate(() => [...document.querySelectorAll('.nombre__l')].map((p) => p.getAnimations().length));
  await page.waitForFunction(() => window.Sierra && window.Sierra.hora);
  comprobar(anim.length === 6 && anim.every((n) => n >= 1), `las seis letras suben una a una desde detrás del tejado (${anim.join(', ')})`);
  await page.waitForTimeout(1600);
  const antes = await page.evaluate(() => getComputedStyle(document.querySelector('.escena__casa')).filter);
  await page.click('.hora__botones [data-momento="noche"]');
  await page.waitForTimeout(500);
  const medio = await page.evaluate(() => getComputedStyle(document.querySelector('.escena__casa')).filter);
  await page.waitForTimeout(1500);
  const fin = await page.evaluate(() => getComputedStyle(document.querySelector('.escena__casa')).filter);
  comprobar(antes !== medio && medio !== fin, `de día a noche con transición suave (filtro: ${antes} → ${medio} → ${fin})`);
  await page.click('.hora__botones [data-momento="ahora"]');
  const p = await caja(page, '.cielo');
  const f0 = await page.evaluate(() => document.querySelector('#hora-dial').value);
  await page.mouse.move(p.l + 200, p.t + 300); await page.mouse.down(); await page.mouse.move(p.l + 600, p.t + 310, { steps: 8 }); await page.mouse.up();
  const f1 = await page.evaluate(() => ({ v: document.querySelector('#hora-dial').value, manual: window.Sierra.hora.manual(), ta: getComputedStyle(document.querySelector('#portada')).touchAction }));
  comprobar(f1.manual && Math.abs(+f1.v - +f0) >= 120 && f1.ta === 'pan-y', `arrastrar el cielo de lado mueve la hora (de ${f0} a ${f1.v} min); con el dedo, touch-action: pan-y deja bajar la página`, f1);
  await page.evaluate(() => scrollTo(0, 400)); await page.waitForTimeout(120);
  const des = await page.evaluate(() => getComputedStyle(document.querySelector('#portada')).getPropertyValue('--desliza'));
  comprobar(+des > 300, `al bajar, las capas se separan (--desliza ${des}): el nombre y el cielo se quedan atrás de la casa`);
  comprobar(page.errores.length === 0, 'sin errores', page.errores);
  await c.close();
}
}
} catch (e) {
  if (!/ocupado|candado/.test(e.message)) { console.error(e); fallos.push('el script se rompió: ' + e.message); }
} finally {
  if (browser) await browser.close();
  if (tengoCandado) { try { fs.rmdirSync(CANDADO); } catch (e) { /* nada */ } }
  servidor.close();
}
if (externas.length) nota('peticiones a terceros cortadas: ' + [...new Set(externas)].slice(0, 5).join(' · '));
console.log(`\n${nOk} bien, ${fallos.length} mal`);
if (fallos.length) { console.log(fallos.map((f) => '  · ' + f).join('\n')); process.exitCode = 1; }
