/* Verificación de la versión C «Cuaderno de Naviego» (Playwright: UN navegador, ventanas pequeñas, escala 1).
   Uso (desde versiones/c o con la ruta):  node verificar.mjs        (puerto 8985, o PUERTO=…)
                                           node verificar.mjs 4 5     (solo esos bloques)
   ANTES de lanzarlo, el candado común (ref/VERSIONES-COMUN.md): ningún chrome-headless-shell en marcha y
   mkdir ../.candado-playwright; al acabar, rmdir. Sin capturas: mide comportamiento, no aspecto. Movimiento reducido
   salvo en el bloque 14 (una vez, al final). Google Maps se sirve falso; cualquier otra petición a terceros se corta y se
   apunta. El bloque 3 construye la portada GRANDE con un fichero de prueba de 2400 px (ref/prueba/, no se publica). */
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const require = createRequire('C:/Users/alvar/Desktop/WEBS NEGOCIOS/alvarotaiagu.github.io/');
const { chromium } = require('playwright');

const C = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.join(C, '..', '..');
const PUERTO = +process.env.PUERTO || 8985;
const SOLO = process.argv.slice(2).map(Number).filter(Boolean);
const toca = (n) => !SOLO.length || SOLO.includes(n);
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const servidor = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const f = path.join(C, p);
  if (!f.startsWith(C) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('no'); return; }
  res.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
servidor.on('error', (e) => { console.error(`El puerto ${PUERTO} está ocupado: ${e.message}. Prueba PUERTO=8995 node verificar.mjs`); process.exit(2); });
await new Promise((r) => servidor.listen(PUERTO, r));
const BASE = `http://localhost:${PUERTO}/`;
const PAG = BASE + 'index.html?fecha=2026-12-02';

const fallos = [];
let nOk = 0;
const comprobar = (cond, m, detalle) => { if (cond) { nOk++; console.log('  ok     ' + m); } else { fallos.push(m); console.log('  FALLO  ' + m + (detalle !== undefined ? ' → ' + JSON.stringify(detalle).slice(0, 900) : '')); } };
const nota = (m) => console.log('  ·      ' + m);
const LLAVE = 'sierra-c-cookies';
const sinCookies = `try { localStorage.setItem('${LLAVE}', 'si'); } catch (e) {}`;
const existe = (f) => fs.existsSync(path.join(C, f));
const leer = (f) => fs.readFileSync(path.join(C, f), 'utf8');
const json = (f) => JSON.parse(leer(f));
const textoDe = (h) => h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const D = JSON.parse(fs.readFileSync(path.join(RAIZ, 'data/sierra.json'), 'utf8'));
const DIST = JSON.parse(fs.readFileSync(path.join(RAIZ, 'data/distancias.json'), 'utf8'));
const CASA = JSON.parse(fs.readFileSync(path.join(RAIZ, 'data/lugar-casa.json'), 'utf8'));
const FOT = json('data/fotos.json');
const FM = Object.fromEntries(FOT.fotos.map((f) => [f.nombre, f]));

/* ================= 1. archivos (sin navegador) ================= */
if (toca(1)) {
  console.log('\n1. Archivos, datos, fotos y la receta del mando');
  const htmls = ['index.html', 'aviso-legal.html', 'privacidad.html', 'cookies.html', 'accesibilidad.html'];
  comprobar(htmls.every(existe), 'están la página y las cuatro legales (sin 404 propia: Pages usa la de la raíz)');
  for (const f of htmls) {
    const s = leer(f);
    comprobar(/^<!DOCTYPE html>\s*<html lang="es">\s*<head>\s*<meta charset="utf-8">\s*<meta name="robots" content="noindex, nofollow">/.test(s), `${f}: charset, noindex, nofollow y lang="es"`);
    const ids = [...s.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    const rep = ids.filter((x, i) => ids.indexOf(x) !== i);
    comprobar(rep.length === 0, `${f}: sin ids repetidos`, [...new Set(rep)]);
    const rutas = new Set();
    for (const m of s.matchAll(/(src|srcset|href)="([^"]+)"/g)) for (const parte of (/srcset/.test(m[1]) ? m[2].split(',') : [m[2]])) {
      const r = parte.trim().split(/\s+/)[0].split('?')[0];
      if (r && r !== './' && r !== '../' && !/^(https?:|mailto:|tel:|#|data:)/.test(r)) rutas.add(r);
    }
    const faltan = [...rutas].filter((r) => !existe(r));
    comprobar(faltan.length === 0, `${f}: existen los ${rutas.size} archivos que enlaza`, faltan);
    comprobar(!/[—–]/.test(textoDe(s)), `${f}: ni una raya larga en el texto`);
  }
  const fu = leer('css/fuentes.css');
  comprobar(/"Ibarra Real Nova"/.test(fu) && /"Albert Sans"/.test(fu) && !/Anybody|Onest/.test(fu + leer('css/estilos.css')) && !/fonts\.(googleapis|gstatic)/.test(fu + leer('index.html')), 'letras autoalojadas (Ibarra Real Nova con remate y Albert Sans, SIL OFL), sin Anybody ni Onest ni Google Fonts');
  // fotos: un solo fichero de datos, todo existe, nunca más ancho que el original
  const malF = [];
  for (const f of FOT.fotos) {
    if (!f.ficheros || f.anchos.at(-1) !== f.ancho || f.anchos.some((w) => w > f.ancho)) malF.push(f.nombre + ': anchos');
    for (const e of ['webp', 'jpg']) for (const x of f.ficheros[e]) if (!existe(x)) malF.push(x);
    if (!f.alt || !f.pie || !f.estancia || !('apartamento' in f) || typeof f.nitidez !== 'number') malF.push(f.nombre + ': faltan campos');
    if (/foto-familia|historia-la-era|foto-parreiro|foto-prad|captura|fonr|viñ|madreñ|basílica|cerámica|ruta-de-monta/i.test(f.fuente)) malF.push(f.nombre + ': PROHIBIDA ' + f.fuente);
  }
  comprobar(malF.length === 0, `data/fotos.json: ${FOT.fotos.length} fotos, todos sus ficheros existen, ningún ancho servido pasa del original y ninguna está en la lista prohibida`, malF);
  const html = leer('index.html');
  const usadas = [...html.matchAll(/<img[^>]*\bwidth="(\d+)" height="(\d+)"[^>]*data-foto="([^"]+)"/g)];
  comprobar(usadas.length > 30 && usadas.every((m) => FM[m[3]] && +m[1] === FM[m[3]].ancho && +m[2] === FM[m[3]].alto), `las ${usadas.length} fotos del HTML salen de data/fotos.json (width y height = los píxeles reales)`);
  comprobar(!/img\/fotos\//.test(leer('css/estilos.css')), 'el CSS no lleva rutas de fotos escritas a mano');
  // por apartamento: cama de 180 en La Era, forja y 135 en El Parreiro, dos de 90 en El Pradín (comprobado mirándolas; el pie lo dice)
  comprobar(FM['era-cama'].apartamento === 'era' && /180/.test(FM['era-cama'].alt) && FM['parreiro-cama'].apartamento === 'parreiro' && /forja/.test(FM['parreiro-cama'].alt) && FM['pradin-habitacion'].apartamento === 'pradin' && /90/.test(FM['pradin-habitacion'].alt), 'cada interior con su apartamento (180 y velux / forja y 135 / dos de 90 y piedra)');
  // datos: una sola fuente
  const t = textoDe(html);
  comprobar(D.apartamentos.every((a) => t.includes(a.nombre) && html.includes(a.url) && t.includes(a.origen)) && D.opiniones.every((o) => t.includes(o.cita) && t.includes(o.firma)), 'los tres apartamentos (nombre, de dónde viene, su ficha real) y las cinco citas literales con su firma, de ../../data/sierra.json');
  comprobar(t.includes(D.lema) && html.includes('wa.me/' + D.contacto.whatsapp) && html.includes('tel:' + D.contacto.telefono.tel) && html.includes('mailto:' + D.contacto.correo), 'el lema literal, WhatsApp, teléfono y correo');
  comprobar(t.includes('Demostración: así funcionaría su motor de reservas; no envía nada'), 'el simulador lleva el rótulo de demostración');
  comprobar(!/wp-json|mphb/.test(html + leer('js/main.js') + leer('js/reserva.js')), 'no se llama a la API de su MotoPress ni a su web');
  comprobar(html.includes(`${CASA.lat.toFixed(6)}, ${CASA.lon.toFixed(6)}`) && html.includes(`origin=${CASA.lat},${CASA.lon}`), 'GPS y rutas desde la casa del Catastro (../../data/lugar-casa.json)');
  comprobar(/Esta es una de las versiones de la propuesta\. <a href="\.\.\/">Ver las demás<\/a>/.test(html), 'en el pie, «Esta es una de las versiones de la propuesta. Ver las demás» → ../');
  comprobar(!/aggregateRating|reseñas en Google|★/.test(html), 'sin nota ni recuento de opiniones');
  // MANDO DE MAQUETA: la receta de borrado del README, sobre copias en memoria
  const quitar = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); return i < 0 || j < 0 ? null : s.slice(0, i) + s.slice(j + b.length); };
  let cons = quitar(leer('construir.mjs'), '    // MANDO DE MAQUETA', '    // fin del MANDO DE MAQUETA');
  cons = cons && quitar(cons, '<!-- MANDO DE MAQUETA', '<!-- fin del MANDO DE MAQUETA -->');
  const mjs = quitar(leer('js/main.js'), '/* ============ 12. MANDO DE MAQUETA', '/* fin del MANDO DE MAQUETA */');
  const ce = quitar(leer('css/estilos.css'), '/* MANDO DE MAQUETA', '/* fin del MANDO DE MAQUETA */');
  const sinCom = (x) => x && x.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  comprobar(cons && mjs && ce && !/revision|id="mando"|densidad-sobria/.test(sinCom(cons)) && !/mando/.test(sinCom(mjs).replace(/verMando/g, '')) && !/\.mando\b/.test(ce), 'la receta de borrado del mando (README) deja construir.mjs, main.js y estilos.css sin rastro del mando', { cons: !!cons, mjs: !!mjs, ce: !!ce });
  try { new vm.Script(mjs); new vm.Script(leer('js/reserva.js')); comprobar(true, 'y main.js sin el mando sigue siendo JavaScript válido'); } catch (e) { comprobar(false, 'main.js sin el mando sigue siendo JavaScript válido', e.message); }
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
  page.on('response', (r) => { if (r.status() === 404) errores.push('404 ' + r.url()); });
  page.errores = errores;
  return { ctx: ctxN, page };
}
const ir = async (page, url, conJs = true) => { await page.goto(url, { waitUntil: 'load' }); if (conJs) await page.waitForFunction(() => window.Sierra && window.Sierra.web); };
const cargarTodas = (page) => page.evaluate(async () => {
  const imgs = [...document.querySelectorAll('main img, footer img')];
  imgs.forEach((i) => { i.loading = 'eager'; });
  await Promise.all(imgs.map((i) => (i.complete && i.naturalWidth ? null : new Promise((r) => { i.addEventListener('load', r, { once: true }); i.addEventListener('error', r, { once: true }); setTimeout(r, 8000); }))));
  return imgs.length;
});
const desborde = (page) => page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: document.documentElement.clientWidth }));

if (necesitaNav) {
  browser = await chromium.launch({ args: ['--disable-3d-apis', '--disable-gpu', '--disable-webgl'] });
  try {

/* ================= 2. portada compuesta, a cinco tamaños ================= */
if (toca(2)) {
  console.log('\n2. Portada: la casa nítida en la primera pantalla (cinco tamaños, movimiento reducido)');
  for (const [w, hh] of [[360, 640], [390, 844], [768, 1024], [1280, 800], [1440, 900]]) {
    const { ctx: c, page } = await nueva({ viewport: { width: w, height: hh }, movil: w < 700, touch: w < 700 });
    await ir(page, PAG);
    await page.waitForFunction(() => document.querySelector('.portada__img').complete);
    const m = await page.evaluate(() => {
      const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height) }; };
      const img = document.querySelector('.portada__img');
      return { cab: r('#cab'), h1: r('h1'), img: r('.portada__img'), btn: r('.portada__acc .btn--marca'), lema: r('.portada__lema'), ih: innerHeight, nat: +((img.currentSrc.match(/-(\d+)\.(webp|jpg)$/) || [])[1] || 0), src: img.currentSrc.split('/').pop(), clase: document.querySelector('.portada').className, h1t: document.querySelector('h1').textContent.replace(/\s+/g, ' ').trim() };
    });
    comprobar(/portada--compuesta/.test(m.clase) && m.h1t === 'Apartamentos Sierra', `${w}×${hh}: composición de revista (la foto de portada tiene ${FM[FOT.portada].ancho} px) y el h1 dice «Apartamentos Sierra»`, m);
    comprobar(m.img.t >= m.cab.b - 1 && m.img.b <= m.ih && m.img.w <= Math.min(m.nat, FM[FOT.portada].ancho) + 0.5, `${w}×${hh}: la casa entera a la vista en la primera pantalla, a ${m.img.w}×${m.img.h} px (como mucho su tamaño real; fichero ${m.src})`, m);
    comprobar(m.btn.b <= m.ih && m.lema.b <= m.ih && m.h1.t >= m.cab.b - 1, `${w}×${hh}: el nombre, el lema y «Ver fechas» también a la vista`, m);
    const d = await desborde(page);
    comprobar(d.sw <= d.w, `${w}×${hh}: sin desborde horizontal`, d);
    comprobar(page.errores.length === 0, `${w}×${hh}: sin errores`, page.errores);
    await c.close();
  }
}

/* ================= 3. el hueco elástico: portada GRANDE con un fichero de prueba de 2400 px ================= */
if (toca(3)) {
  console.log('\n3. Hueco elástico: con una foto de 1920 px o más, la portada pasa sola a pantalla completa');
  execFileSync('python', ['-I', '-X', 'utf8', path.join(C, 'scripts/fotos.py'), '--prueba-grande'], { stdio: 'pipe' });
  execFileSync(process.execPath, [path.join(C, 'construir.mjs'), '--fotos', 'ref/prueba/fotos.json', '--salida', 'ref/prueba-portada.html', '--base', '../'], { stdio: 'pipe' });
  for (const [w, hh] of [[1440, 900], [1280, 800], [390, 844]]) {
    const { ctx: c, page } = await nueva({ viewport: { width: w, height: hh }, movil: w < 700 });
    await ir(page, BASE + 'ref/prueba-portada.html');
    await page.waitForFunction(() => document.querySelector('.portada__img').complete);
    const m = await page.evaluate(() => {
      const img = document.querySelector('.portada__img'), b = img.getBoundingClientRect(), cab = document.querySelector('#cab').getBoundingClientRect();
      return { clase: document.querySelector('.portada').className, w: Math.round(b.width), t: Math.round(b.top), l: Math.round(b.left), iw: document.documentElement.clientWidth, ih: innerHeight, nat: +((img.currentSrc.match(/-(\d+)\.(webp|jpg)$/) || [])[1] || 0), cab: Math.round(cab.bottom), btn: Math.round(document.querySelector('.portada__acc .btn--marca').getBoundingClientRect().bottom), sw: document.documentElement.scrollWidth };
    });
    comprobar(/portada--grande/.test(m.clase) && m.w >= m.iw - 1 && m.l <= 1 && m.w <= m.nat + 0.5 && m.t >= m.cab - 1 && m.t < m.ih * 0.6 && m.btn <= m.ih && m.sw <= m.iw, `${w}×${hh}: foto a todo el ancho (${m.w} px de ${m.nat}), bajo la cabecera y con «Ver fechas» a la vista`, m);
    comprobar(page.errores.length === 0, `${w}×${hh}: sin errores en la página de prueba`, page.errores);
    await c.close();
  }
  nota('la página y el fichero de prueba se quedan en ref/ (git lo ignora; no se publican)');
}

/* ================= 4. ninguna foto más grande que sus píxeles; filas a la misma altura; blandas en pequeño ================= */
if (toca(4)) {
  console.log('\n4. Fotos: ninguna ampliada (1280×800, 1440×900, 390×844), filas a la misma altura y las blandas en huecos pequeños');
  for (const [w, hh] of [[1280, 800], [1440, 900], [390, 844]]) {
    const { ctx: c, page } = await nueva({ viewport: { width: w, height: hh }, movil: w < 700, touch: w < 700 });
    await ir(page, PAG);
    const n = await cargarTodas(page);
    const r = await page.evaluate((FM) => {
      const malas = [], blandas = [], filas = [];
      let mayor = 0;
      for (const i of document.querySelectorAll('main img[data-foto]')) {
        const b = i.getBoundingClientRect(), f = FM[i.dataset.foto];
        if (!b.width) continue;
        // el ancho del FICHERO que eligió el navegador (naturalWidth con srcset es el del hueco de «sizes», no el del fichero)
        const fichero = +((i.currentSrc.match(/-(\d+)\.(webp|jpg)$/) || [])[1] || 0);
        const escala = b.width / f.ancho; mayor = Math.max(mayor, escala);
        if (!fichero || b.width > Math.min(fichero, f.ancho) + 0.5 || b.height > f.alto + 0.5) malas.push([i.dataset.foto, Math.round(b.width), fichero, f.ancho, i.closest('section').id]);
        if (f.nitidez < 0.6 && b.width > f.ancho * 0.55 + 0.5) blandas.push([i.dataset.foto, Math.round(b.width), f.ancho]);
      }
      if (innerWidth >= 700) for (const fila of document.querySelectorAll('.fila')) {
        const hs = [...fila.querySelectorAll('img')].map((i) => i.getBoundingClientRect().height);
        if (Math.max(...hs) - Math.min(...hs) > 1.01) filas.push(hs.map(Math.round));
      } else for (const fila of document.querySelectorAll('.fila--desliza')) {
        const hs = [...fila.querySelectorAll('img')].map((i) => i.getBoundingClientRect().height);
        if (Math.max(...hs) - Math.min(...hs) > 1.01) filas.push(hs.map(Math.round));
      }
      return { malas, blandas, filas, mayor: +mayor.toFixed(3), total: document.querySelectorAll('main img[data-foto]').length };
    }, FM);
    comprobar(r.malas.length === 0, `${w}×${hh}: ninguna de las ${r.total} fotos se pinta más grande que sus píxeles (la que más, al ${Math.round(r.mayor * 100)} % de su tamaño; ${n} cargadas)`, r.malas);
    comprobar(r.blandas.length === 0, `${w}×${hh}: las blandas (nitidez < 0,6) nunca pasan de la mitad de su tamaño (+5 %)`, r.blandas);
    comprobar(r.filas.length === 0, `${w}×${hh}: en cada fila, todas las fotos a la misma altura`, r.filas);
    comprobar(page.errores.length === 0, `${w}×${hh}: sin errores`, page.errores);
    await c.close();
  }
}

/* ================= 5. los tres capítulos: botones, teclado, rueda, dedo; sin JS, uno debajo de otro ================= */
if (toca(5)) {
  console.log('\n5. Los tres capítulos de lado');
  const { ctx: c, page } = await nueva({ viewport: { width: 1280, height: 800 } });
  await ir(page, PAG);
  await page.evaluate(() => document.querySelector('#apartamentos .capitulos').scrollIntoView({ block: 'start' }));
  const est = () => page.evaluate(() => { const p = document.querySelector('.capitulos__pista'); return { actual: +document.querySelector('[data-capitulos]').dataset.actual, sl: Math.round(p.scrollLeft), cur: [...document.querySelectorAll('[data-ir]')].findIndex((b) => b.hasAttribute('aria-current')), ant: document.querySelector('[data-paso="-1"]').disabled, sig: document.querySelector('[data-paso="1"]').disabled, dest: [...document.querySelectorAll('.capitulo')].map((h) => h.offsetLeft - p.firstElementChild.offsetLeft) }; });
  const espera = (i) => page.waitForFunction((i) => { const p = document.querySelector('.capitulos__pista'); const h = document.querySelectorAll('.capitulo')[i]; return Math.abs(p.scrollLeft - (h.offsetLeft - p.firstElementChild.offsetLeft)) < 2 && document.querySelector('[data-capitulos]').dataset.actual === String(i); }, i, { timeout: 4000 }).then(() => true).catch(() => false);
  let e = await est();
  const lay = await page.evaluate(() => { const p = document.querySelector('.capitulos__pista'), hs = [...document.querySelectorAll('.capitulo')]; return { hz: getComputedStyle(p).display, sw: p.scrollWidth, cw: p.clientWidth, tops: hs.map((h) => Math.round(h.getBoundingClientRect().top)), barra: !document.querySelector('.capitulos__barra').hidden, alturas: hs.map((h) => Math.round(h.getBoundingClientRect().height)), ih: innerHeight }; });
  comprobar(lay.hz === 'flex' && lay.sw > lay.cw * 2.5 && new Set(lay.tops).size === 1 && lay.barra && e.cur === 0 && e.ant && !e.sig, 'con JS, los tres de lado (scroll-snap), con índice y flechas; empieza en La Era y «anterior» desactivado', { lay, e });
  nota(`alto de cada hoja en 1280×800: ${lay.alturas.join(', ')} px (pantalla ${lay.ih})`);
  await page.click('[data-paso="1"]');
  comprobar(await espera(1), 'el botón «siguiente» pasa a El Parreiro y el índice lo marca', await est());
  await page.click('[data-ir="2"]');
  comprobar(await espera(2) && (await est()).sig, 'el índice lleva a El Pradín; «siguiente» se desactiva en el último', await est());
  await page.focus('.capitulos__pista');
  await page.keyboard.press('ArrowLeft');
  comprobar(await espera(1), 'flecha izquierda del teclado: vuelve a El Parreiro', await est());
  await page.keyboard.press('Home');
  comprobar(await espera(0), 'Inicio: a La Era', await est());
  await page.keyboard.press('End');
  comprobar(await espera(2), 'Fin: a El Pradín', await est());
  await page.keyboard.press('Home'); await espera(0);
  // desde un enlace dentro del capítulo, la flecha también pasa (y el foco vuelve a la pista)
  await page.focus('#apto-era .cap__acc .btn--linea');
  await page.keyboard.press('ArrowRight');
  comprobar(await espera(1) && await page.evaluate(() => document.activeElement.classList.contains('capitulos__pista')), 'desde un enlace del capítulo, la flecha pasa de capítulo y el foco queda en la pista', await est());
  await page.keyboard.press('Home'); await espera(0);
  // rueda: en horizontal (trackpad o Mayús+rueda) pasa; en vertical baja la página sin tocar los capítulos
  const caja = await page.evaluate(() => { const b = document.querySelector('.capitulos__pista').getBoundingClientRect(); return { x: b.left + b.width / 2, y: Math.max(b.top + 200, 300) }; });
  await page.mouse.move(caja.x, caja.y);
  await page.evaluate(() => { window.__w = []; document.querySelector('.capitulos__pista').addEventListener('wheel', (e) => window.__w.push([Math.round(performance.now()), e.deltaX, e.deltaY, document.querySelector('[data-capitulos]').dataset.actual]), { capture: true }); });
  await page.mouse.wheel(420, 0);
  comprobar(await espera(1), 'la rueda o el trackpad en horizontal pasan de capítulo (y el índice lo sigue)', { e: await est(), w: await page.evaluate(() => window.__w), caja });
  const y0 = await page.evaluate(() => scrollY), sl0 = (await est()).sl;
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(400);
  const y1 = await page.evaluate(() => scrollY), sl1 = (await est()).sl;
  comprobar(y1 > y0 + 200 && Math.abs(sl1 - sl0) < 2, `la rueda en vertical baja la página (${y0} → ${y1}) sin secuestrarla ni mover los capítulos`);
  comprobar(page.errores.length === 0, 'sin errores', page.errores);
  await c.close();

  // el dedo (móvil, toques reales por CDP)
  const mv = await nueva({ viewport: { width: 390, height: 844 }, movil: true, touch: true });
  await ir(mv.page, PAG);
  await mv.page.evaluate(() => document.querySelector('.capitulos__pista').scrollIntoView({ block: 'start' }));
  await mv.page.evaluate(() => scrollBy(0, -120));
  await mv.page.waitForTimeout(200);
  const cdp = await mv.ctx.newCDPSession(mv.page);
  const toque = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const yB = await mv.page.evaluate(() => { const b = document.querySelector('.capitulo .cap__nombre').getBoundingClientRect(); return Math.round(b.top + 20); });
  await toque('touchStart', 330, yB); for (let i = 1; i <= 10; i++) { await toque('touchMove', 330 - i * 28, yB); await mv.page.waitForTimeout(16); } await toque('touchEnd');
  const okDedo = await mv.page.waitForFunction(() => document.querySelector('[data-capitulos]').dataset.actual === '1' && Math.abs(document.querySelector('.capitulos__pista').scrollLeft - (document.querySelectorAll('.capitulo')[1].offsetLeft - document.querySelectorAll('.capitulo')[0].offsetLeft)) < 2, null, { timeout: 4000 }).then(() => true).catch(() => false);
  comprobar(okDedo, 'con el dedo: deslizar de lado pasa a El Parreiro (y se asienta en su sitio)');
  const yA = await mv.page.evaluate(() => scrollY);
  await toque('touchStart', 200, 640); for (let i = 1; i <= 10; i++) { await toque('touchMove', 200, 640 - i * 30); await mv.page.waitForTimeout(16); } await toque('touchEnd');
  await mv.page.waitForTimeout(500);
  const yZ = await mv.page.evaluate(() => scrollY);
  comprobar(yZ > yA + 80 && await mv.page.evaluate(() => document.querySelector('[data-capitulos]').dataset.actual === '1'), `y deslizar en vertical sobre los capítulos baja la página (${yA} → ${yZ}) sin cambiar de capítulo`);
  // la barra del navegador del móvil: cambiar solo el alto no rehace nada
  const antes = await mv.page.evaluate(() => { window.__rs = 0; document.addEventListener('sierra:resize', () => window.__rs++); return document.querySelector('.capitulos__pista').scrollLeft; });
  for (const h of [900, 844, 780, 844]) { await mv.page.setViewportSize({ width: 390, height: h }); await mv.page.waitForTimeout(260); }
  const tras = await mv.page.evaluate(() => ({ rs: window.__rs, sl: document.querySelector('.capitulos__pista').scrollLeft }));
  comprobar(tras.rs === 0 && Math.abs(tras.sl - antes) < 2, 'la barra del navegador del móvil (solo cambia el alto) no rehace nada ni mueve los capítulos', tras);
  comprobar(mv.page.errores.length === 0, 'sin errores en el móvil', mv.page.errores);
  await mv.ctx.close();

  // sin JS: uno debajo de otro
  const sj = await nueva({ viewport: { width: 1280, height: 800 }, sinJs: true });
  await ir(sj.page, PAG, false);
  const s = await sj.page.evaluate(() => { const hs = [...document.querySelectorAll('.capitulo')].map((h) => h.getBoundingClientRect()); return { tops: hs.map((b) => Math.round(b.top + scrollY)), lefts: hs.map((b) => Math.round(b.left)), barra: getComputedStyle(document.querySelector('.capitulos__barra')).display, sw: document.documentElement.scrollWidth, w: document.documentElement.clientWidth }; });
  comprobar(s.tops[0] < s.tops[1] && s.tops[1] < s.tops[2] && new Set(s.lefts).size === 1 && s.barra === 'none' && s.sw <= s.w, 'sin JS, los tres capítulos se leen uno debajo de otro (sin barra de paso)', s);
  await sj.ctx.close();
}

/* ================= 6. galería por estancias y visor por nombre ================= */
if (toca(6)) {
  console.log('\n6. Galería por estancias y visor (por nombre)');
  const { ctx: c, page } = await nueva({ viewport: { width: 1280, height: 800 } });
  await ir(page, PAG);
  for (const est of ['dormitorio', 'sala', 'bano', 'exteriores']) {
    await page.evaluate((e) => { const s = document.querySelector('#est-' + e); scrollTo(0, s.getBoundingClientRect().top + scrollY - innerHeight * 0.3); }, est);
    const ok = await page.waitForFunction((e) => { const a = document.querySelector('[data-est][aria-current]'); return a && a.dataset.est === e; }, est, { timeout: 3000 }).then(() => true).catch(() => false);
    comprobar(ok, `el índice fijo marca «${est}» al verla`);
  }
  const ind = await page.evaluate(() => { const b = document.querySelector('.galeria__indice').getBoundingClientRect(); return { t: Math.round(b.top), pos: getComputedStyle(document.querySelector('.galeria__indice')).position }; });
  comprobar(ind.pos === 'sticky' && ind.t >= 60 && ind.t < 120, 'el índice de estancias se queda fijo al bajar', ind);
  const pies = await page.evaluate(() => [...document.querySelectorAll('#galeria .foto')].filter((f) => f.querySelector('img').dataset.foto && !/^(fachada|casa|esquina|hastial|puerta|panera|prado|mesa|noche|senal)/.test(f.querySelector('img').dataset.foto)).every((f) => /^(La Era|El Parreiro|El Pradín)/.test(f.querySelector('figcaption').textContent)));
  comprobar(pies, 'cada foto de dentro dice al pie de qué apartamento es');
  const nombres = await page.evaluate(() => [...document.querySelectorAll('#galeria [data-visor]')].map((b) => b.dataset.visor));
  const mal = [];
  for (const n of nombres) {
    await page.evaluate((n) => document.querySelector(`#galeria [data-visor="${n}"]`).scrollIntoView({ block: 'center' }), n);
    await page.click(`#galeria [data-visor="${n}"]`);
    const v = await page.evaluate(() => ({ open: document.querySelector('#visor').open, n: document.querySelector('#visor-img').dataset.nombre }));
    if (!v.open || v.n !== n) mal.push([n, v]);
    await page.keyboard.press('Escape');
  }
  comprobar(nombres.length === FOT.fotos.length && mal.length === 0, `las ${nombres.length} fotos de la galería abren el visor con SU foto (por nombre)`, mal);
  await page.evaluate(() => document.querySelector('#apto-era [data-visor="era-bano"]').scrollIntoView({ block: 'center' }));
  await page.click('#apto-era [data-visor="era-bano"]');
  const v1 = await page.evaluate(() => document.querySelector('#visor-img').dataset.nombre);
  await page.keyboard.press('ArrowRight');
  const v2 = await page.evaluate(() => document.querySelector('#visor-img').dataset.nombre);
  const nat = await page.evaluate(() => new Promise((r) => { const i = document.querySelector('#visor-img'); const f = () => { const b = i.getBoundingClientRect(); r({ w: Math.round(b.width), nat: i.naturalWidth }); }; if (i.complete && i.naturalWidth) f(); else i.onload = f; }));
  await page.keyboard.press('Escape');
  const foco = await page.evaluate(() => document.activeElement && document.activeElement.dataset.visor);
  comprobar(v1 === 'era-bano' && v2 === nombres[nombres.indexOf('era-bano') + 1] && nat.w <= nat.nat + 0.5 && foco === 'era-bano', `desde un capítulo también abre por nombre; la flecha pasa a la siguiente (${v2}); en el visor tampoco se amplía (${nat.w} de ${nat.nat} px); Esc devuelve el foco`, { v1, v2, nat, foco });
  comprobar(page.errores.length === 0, 'sin errores', page.errores);
  await c.close();
}

/* ================= 7. simulador ================= */
if (toca(7)) {
  console.log('\n7. Ver fechas: el simulador marcado y su motor real');
  const { ctx: c, page } = await nueva({ viewport: { width: 1280, height: 800 } });
  await ir(page, PAG);
  await page.evaluate(() => document.querySelector('#apartamentos').scrollIntoView());
  await page.click('[data-paso="1"]');
  await page.waitForTimeout(300);
  await page.click('#apto-parreiro [data-reservar="parreiro"]');
  await page.waitForFunction(() => document.querySelector('[data-modulo="reserva"].es-vivo'));
  const ap = await page.evaluate(() => document.querySelector('input[name="sim-apto"]:checked').value);
  comprobar(ap === 'parreiro', '«Ver fechas» de El Parreiro abre el calendario de El Parreiro');
  const fechas = await page.evaluate(() => {
    const dias = [...document.querySelectorAll('.dia:not([aria-disabled])')].map((b) => +b.dataset.t);
    for (const t of dias) { const s = t + 3 * 86400000; if (dias.includes(s) && dias.includes(t + 86400000) && dias.includes(t + 2 * 86400000)) return [t, s]; }
    return null;
  });
  await page.click(`.dia[data-t="${fechas[0]}"]`);
  await page.click(`.dia[data-t="${fechas[1]}"]`);
  const r = await page.evaluate(() => ({ total: document.querySelector('.resumen__total') && document.querySelector('.resumen__total').textContent, real: document.querySelector('.resumen__acc a').href, wa: document.querySelector('.resumen__otros a[href*="wa.me"]').href, mail: document.querySelector('.resumen__otros a[href^="mailto"]').href, sello: document.querySelector('.resumen__sello').textContent, sup: document.querySelector('.resumen__supuestos').textContent }));
  comprobar(/€/.test(r.total || '') && r.real === D.apartamentos[1].url && /wa\.me\/34671808260\?text=.*El%20Parreiro.*noches/.test(r.wa) && /^mailto:info@apartamentossierra\.com\?subject=/.test(r.mail) && r.sello === 'Demostración' && /Supuestos de la demostración/.test(r.sup), 'tres noches: total de ejemplo, «Reservar de verdad» a su ficha real, WhatsApp y correo con las fechas escritas; sello y supuestos a la vista', r);
  comprobar(page.errores.length === 0, 'sin errores', page.errores);
  await c.close();
}

/* ================= 8. excursiones ================= */
if (toca(8)) {
  console.log('\n8. Excursiones: el sumario interactivo (sin JS, la tabla)');
  const { ctx: c, page } = await nueva({ viewport: { width: 1280, height: 800 } });
  await ir(page, PAG);
  const vis = () => page.evaluate(() => [...document.querySelectorAll('.sumario__lista li')].filter((l) => !l.hidden && l.offsetHeight > 0).map((l) => +l.dataset.min));
  const t0 = await page.evaluate(() => getComputedStyle(document.querySelector('.sumario__tabla')).display);
  let v = await vis();
  comprobar(v.length === DIST.orden.length && t0 === 'none' && v.every((x, i) => i === 0 || x >= v[i - 1]), `con JS, el sumario: ${v.length} sitios del más cerca al más lejos (la tabla se esconde)`, { v, t0 });
  await page.click('[data-max="25"]');
  v = await vis();
  const esperado = Object.values(DIST.sitios).filter((s) => s.minutos <= 25).length;
  comprobar(v.length === esperado && v.every((x) => x <= 25) && await page.evaluate(() => document.querySelector('[data-max="25"]').getAttribute('aria-pressed') === 'true'), `«Hasta 25 min» deja ${v.length} sitios`, v);
  await page.click('[data-max="999"]');
  await page.click('.sumario__lista li:first-child summary');
  const det = await page.evaluate(() => { const d = document.querySelector('.sumario__lista li:first-child details'); return { open: d.open, href: d.querySelector('a').href }; });
  comprobar(det.open && det.href.startsWith(`https://www.google.com/maps/dir/?api=1&origin=${CASA.lat},${CASA.lon}`), 'cada sitio se abre con su ruta en Google Maps desde la casa (enlace, nada se carga)', det);
  await c.close();
  const sj = await nueva({ viewport: { width: 1280, height: 800 }, sinJs: true });
  await ir(sj.page, PAG, false);
  const s = await sj.page.evaluate(() => ({ tabla: getComputedStyle(document.querySelector('.sumario__tabla')).display, filas: document.querySelectorAll('.sumario__tabla tbody tr').length, lista: getComputedStyle(document.querySelector('.sumario__lista')).display }));
  comprobar(s.tabla !== 'none' && s.filas === DIST.orden.length && s.lista === 'none', 'sin JS, la tabla con los minutos y los kilómetros', s);
  await sj.ctx.close();
}

/* ================= 9. cookies y mapa ================= */
if (toca(9)) {
  console.log('\n9. Aviso de cookies y mapa a petición');
  const { ctx: c, page } = await nueva({ viewport: { width: 1280, height: 800 }, cookies: true });
  await ir(page, PAG);
  const v0 = await page.evaluate(() => { const k = document.querySelector('#cookies'); return !k.hidden && getComputedStyle(k).display === 'flex'; });
  await page.click('#ck-si');
  const v1 = await page.evaluate((L) => ({ oculto: getComputedStyle(document.querySelector('#cookies')).display === 'none', llave: localStorage.getItem(L) }), LLAVE);
  await page.reload({ waitUntil: 'load' });
  const v2 = await page.evaluate(() => getComputedStyle(document.querySelector('#cookies')).display === 'none');
  comprobar(v0 && v1.oculto && v1.llave === 'si' && v2, 'el aviso sale la primera vez, «Entendido» lo cierra de verdad, se recuerda y no vuelve al recargar', { v0, v1, v2 });
  const antes = await page.evaluate(() => document.querySelectorAll('#mapa iframe').length);
  await page.evaluate(() => document.querySelector('#mapa').scrollIntoView({ block: 'center' }));
  await page.click('#mapa-btn');
  const src = await page.evaluate(() => { const f = document.querySelector('#mapa iframe'); return f && f.src; });
  comprobar(antes === 0 && /^https:\/\/www\.google\.com\/maps\?q=.*output=embed/.test(src || ''), 'el mapa de Google no existe hasta pulsar «Ver el mapa» (sin clave de API)', src);
  await c.close();
}

/* ================= 10. móvil: sumario (menú), anchos ================= */
if (toca(10)) {
  console.log('\n10. Móvil: el menú «Sumario» y los anchos');
  for (const [w, hh] of [[360, 640], [390, 844]]) {
    const { ctx: c, page } = await nueva({ viewport: { width: w, height: hh }, movil: true, touch: true });
    await ir(page, PAG);
    await cargarTodas(page);
    const d = await page.evaluate(() => { const ww = document.documentElement.clientWidth; const fuera = [...document.querySelectorAll('main *, footer *, header *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > ww + 1 || r.left < -1) && !e.closest('.fila--desliza, .capitulos__pista, .capitulos__indice, .galeria__indice ol, .tabla-caja, svg, .menu-movil') && getComputedStyle(e).position !== 'fixed' && !e.classList.contains('vh'); }).slice(0, 5).map((e) => e.tagName + '.' + e.className); return { sw: document.documentElement.scrollWidth, ww, fuera }; });
    comprobar(d.sw <= d.ww && d.fuera.length === 0, `${w}×${hh}: nada se sale de la pantalla`, d);
    await page.tap('#menu-btn');
    const m = await page.evaluate(() => ({ abierto: !document.querySelector('#menu-movil').hidden, aria: document.querySelector('#menu-btn').getAttribute('aria-expanded'), alto: Math.round(document.querySelector('#menu-movil').getBoundingClientRect().height), ih: innerHeight }));
    comprobar(m.abierto && m.aria === 'true' && m.alto > m.ih * 0.6, `${w}×${hh}: «Sumario» abre el menú (aria-expanded)`, m);
    await page.tap('#menu-movil a[href="#galeria"]');
    await page.waitForTimeout(400);
    const m2 = await page.evaluate(() => ({ cerrado: document.querySelector('#menu-movil').hidden, aria: document.querySelector('#menu-btn').getAttribute('aria-expanded'), top: Math.round(document.querySelector('#galeria').getBoundingClientRect().top) }));
    comprobar(m2.cerrado && m2.aria === 'false' && Math.abs(m2.top) < 4, `${w}×${hh}: un enlace del sumario cierra el menú y lleva a su sección`, m2);
    comprobar(page.errores.length === 0, `${w}×${hh}: sin errores`, page.errores);
    await c.close();
  }
}

/* ================= 11. foco, textos sin opacidad y legales ================= */
if (toca(11)) {
  console.log('\n11. Foco con marcas de corte, textos sin opacidad y legales');
  const { ctx: c, page } = await nueva({ viewport: { width: 1280, height: 800 } });
  await ir(page, PAG);
  const formas = [];
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    await page.waitForTimeout(30);
    formas.push(await page.evaluate(() => { const a = document.activeElement, m = document.querySelector('#foco-marcas'); const r = a.getBoundingClientRect(), q = m.getBoundingClientRect(); return { el: a.tagName + (a.className ? '.' + String(a.className).split(' ')[0] : ''), visible: m.classList.contains('es-visible') && getComputedStyle(m).display === 'block', rodea: q.left <= r.left && q.top <= r.top && q.right >= r.right && q.bottom >= r.bottom, outline: getComputedStyle(a).outlineColor }; }));
  }
  comprobar(formas.every((f) => f.visible && f.rodea), 'con Tab, las marcas de corte rodean cada elemento enfocado (enlace del salto, cabecera, botones)', formas);
  await cargarTodas(page);
  const op = await page.evaluate(() => {
    const malos = [];
    for (const e of document.querySelectorAll('main p, main h1, main h2, main h3, main li, main figcaption, main blockquote, main dt, main dd, footer p')) {
      if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') continue;
      for (let x = e; x && x !== document.body; x = x.parentElement) if (+getComputedStyle(x).opacity < 1) { malos.push(e.tagName + '.' + e.className); break; }
    }
    return malos.slice(0, 6);
  });
  comprobar(op.length === 0, 'ningún texto se apaga con opacidad (se apaga con color)', op);
  await c.close();
  const lg = await nueva({ viewport: { width: 1280, height: 800 } });
  for (const f of ['aviso-legal', 'privacidad', 'cookies', 'accesibilidad']) {
    await lg.page.goto(BASE + f + '.html', { waitUntil: 'load' });
    const r = await lg.page.evaluate(() => ({ h1: document.querySelector('h1').textContent, volver: !!document.querySelector('a.volver[href="./"]'), sw: document.documentElement.scrollWidth <= document.documentElement.clientWidth }));
    comprobar(r.h1 && r.volver && r.sw, `${f}.html: con su aspecto, título y vuelta a la portada`, r);
  }
  comprobar(lg.page.errores.length === 0, 'legales sin errores', lg.page.errores);
  await lg.ctx.close();
}

/* ================= 12. mando de maqueta (solo con ?revision) ================= */
if (toca(12)) {
  console.log('\n12. Mando de maqueta: dos densidades, solo con ?revision');
  const { ctx: c, page } = await nueva({ viewport: { width: 1280, height: 800 } });
  await ir(page, PAG);
  comprobar(await page.evaluate(() => { const m = document.querySelector('#mando'); return m.hidden && getComputedStyle(m).display === 'none'; }), 'sin ?revision, el mando no existe a la vista');
  await ir(page, BASE + 'index.html?revision');
  const v = await page.evaluate(() => ({ vis: getComputedStyle(document.querySelector('#mando')).display, vistazo: getComputedStyle(document.querySelector('#vistazo')).display }));
  await page.click('#mando [data-densidad="sobria"]');
  const s = await page.evaluate(() => ({ sobria: document.documentElement.classList.contains('densidad-sobria'), vistazo: getComputedStyle(document.querySelector('#vistazo')).display, tabla: getComputedStyle(document.querySelector('.sumario__tabla')).display, cap: getComputedStyle(document.querySelector('.capitular'), '::first-letter').float, url: location.search, sw: document.documentElement.scrollWidth <= document.documentElement.clientWidth }));
  comprobar(v.vis === 'flex' && v.vistazo === 'none' && s.sobria && s.vistazo === 'block' && s.tabla !== 'none' && s.cap === 'none' && /densidad=sobria/.test(s.url) && s.sw, '«Sobria»: sin capitulares ni paso de página; AÑADE la tabla de los tres y la de distancias; la URL lo recuerda', { v, s });
  await page.click('#mando [data-densidad="cuaderno"]');
  comprobar(await page.evaluate(() => !document.documentElement.classList.contains('densidad-sobria') && getComputedStyle(document.querySelector('#vistazo')).display === 'none'), 'y se vuelve a «Cuaderno»');
  await ir(page, BASE + 'index.html?revision&densidad=sobria');
  comprobar(await page.evaluate(() => document.documentElement.classList.contains('densidad-sobria') && document.querySelector('#mando [data-densidad="sobria"]').getAttribute('aria-pressed') === 'true'), '?revision&densidad=sobria abre ya en la Sobria (sin salto: lo pone el script del head)');
  comprobar(page.errores.length === 0, 'sin errores', page.errores);
  await c.close();
}

/* ================= 13. rendimiento: LCP en móvil de gama media ================= */
if (toca(13)) {
  console.log('\n13. Rendimiento: LCP en móvil (412×915, escala 1, CPU ×4, 4G lenta, con movimiento)');
  const pf = await nueva({ viewport: { width: 412, height: 915 }, movil: true, touch: true, movimiento: true });
  const cdp = await pf.ctx.newCDPSession(pf.page);
  await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await pf.page.addInitScript(() => { window.__lcp = 0; window.__lt = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__lcp = e.startTime; window.__lcpEl = (e.element && (e.element.tagName + '.' + e.element.className + (e.element.dataset && e.element.dataset.foto ? '[' + e.element.dataset.foto + ']' : ''))) || ''; } }).observe({ type: 'largest-contentful-paint', buffered: true }); new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push(Math.round(e.duration)); }).observe({ type: 'longtask', buffered: true }); });
  await pf.page.goto(PAG, { waitUntil: 'load' });
  await pf.page.waitForTimeout(2500);
  const r = await pf.page.evaluate(() => ({ lcp: Math.round(window.__lcp), el: window.__lcpEl, lt: window.__lt, cls: +performance.getEntriesByType('layout-shift').reduce((s, e) => s + (e.hadRecentInput ? 0 : e.value), 0).toFixed(3), peso: Math.round(performance.getEntriesByType('resource').reduce((s, e) => s + (e.transferSize || 0), 0) / 1024) }));
  comprobar(r.lcp > 0 && r.lcp < 2500 && !/CANVAS/.test(r.el), `LCP ${(r.lcp / 1000).toFixed(2)} s y es ${r.el}; tareas largas al cargar: ${r.lt.join(', ') || 'ninguna'} ms; ${r.peso} KB al cargar`, r);
  comprobar(r.cls < 0.1, `CLS ${r.cls}`);
  await pf.ctx.close();
}

/* ================= 14. con movimiento (una sola pasada, al final) ================= */
if (toca(14)) {
  console.log('\n14. Con movimiento: entradas, paso de página y la esquina');
  const { ctx: c, page } = await nueva({ viewport: { width: 1280, height: 800 }, movimiento: true });
  await ir(page, PAG);
  const sop = await page.evaluate(() => ({ vt: CSS.supports('animation-timeline: view()'), mov: document.documentElement.classList.contains('mov-listo') }));
  const antes = await page.evaluate(() => document.querySelectorAll('.aparece.visto').length);
  await page.evaluate(() => document.querySelector('#casa').scrollIntoView());
  await page.waitForTimeout(1200);
  const despues = await page.evaluate(() => ({ vistos: document.querySelectorAll('#casa .aparece.visto').length, total: document.querySelectorAll('#casa .aparece').length }));
  comprobar(sop.mov && despues.vistos > 0 && despues.vistos <= despues.total, `las fotos y los textos de «La casa» entran al verlos (${despues.vistos} de ${despues.total}; antes ${antes})`, { sop, despues });
  await page.evaluate(() => document.querySelector('#apartamentos .capitulos').scrollIntoView({ block: 'start' }));
  const anim = await page.evaluate(() => { const a = document.querySelector('#apto-parreiro .cap__fotos').getAnimations(); return a.length ? { n: a.length, tl: a[0].timeline && a[0].timeline.constructor.name } : null; });
  comprobar(!sop.vt || (anim && /ViewTimeline/.test(anim.tl)), `paso de página: las fotos del capítulo siguen el desplazamiento de lado (${sop.vt ? 'ViewTimeline' : 'el navegador no lo admite: sin efecto, todo quieto'})`, anim);
  await page.click('[data-paso="1"]');
  const ok = await page.waitForFunction(() => document.querySelector('[data-capitulos]').dataset.actual === '1' && Math.abs(document.querySelector('.capitulos__pista').scrollLeft - (document.querySelectorAll('.capitulo')[1].offsetLeft - document.querySelectorAll('.capitulo')[0].offsetLeft)) < 2, null, { timeout: 4000 }).then(() => true).catch(() => false);
  const reposo = await page.evaluate(() => { const f = document.querySelector('#apto-parreiro .cap__fotos'); return { t: getComputedStyle(f).transform, velo: getComputedStyle(document.querySelector('#apto-parreiro .cap__hoja'), '::after').opacity }; });
  comprobar(ok && (reposo.t === 'none' || /matrix\(1, 0, 0, 1, (-?0(\.\d+)?|-?[0-1]\.\d+), 0\)/.test(reposo.t)) && (+reposo.velo < 0.05 || isNaN(+reposo.velo)), 'con movimiento, «siguiente» pasa la página con suavidad y la hoja queda quieta y limpia al llegar', reposo);
  await page.evaluate(() => window.Sierra.asomar && window.Sierra.asomar());
  comprobar(await page.evaluate(() => document.querySelector('.capitulo.es-actual').classList.contains('asoma')), 'la esquina de la hoja asoma (lo hace sola tras 16 s quieto con los capítulos a la vista)');
  comprobar(page.errores.length === 0, 'sin errores con movimiento', page.errores);
  await c.close();
}

  } finally { await browser.close(); }
}
servidor.close();
const terceros = [...new Set(externas.map((u) => new URL(u).hostname))];
if (necesitaNav) comprobar(terceros.length === 0, 'la página no pide nada a terceros por su cuenta (letras, iconos y datos van con la web)', terceros);
console.log(`\n${nOk} bien, ${fallos.length} mal`);
if (fallos.length) { console.log('\nFALLAN:'); fallos.forEach((f) => console.log('  - ' + f)); }
process.exitCode = fallos.length ? 1 : 0;
