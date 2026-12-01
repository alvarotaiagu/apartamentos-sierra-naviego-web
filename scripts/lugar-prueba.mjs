/* Comprobación del módulo lugar de Apartamentos Sierra (agente Lugar 3D). NO pinta el 3D.
   1. Node: las funciones puras de js/lugar.js (sol, estación, interpolación, hitos, sombra del relieve, cargador).
   2. Datos: data/lugar-casa.json y data/lugar-ruta.json (los contratos del ENCARGO), data/lugar-escena.json,
      img/lugar/ y pesos.
   3. Plan B en Chromium sin WebGL (--disable-3d-apis + navigator.webdriver): monta, el plano con la vuelta y sus
      hitos, el deslizador, el perfil, el cielo y la estación, sin scroll horizontal, sin texto apagado con
      opacidad, destruir().
   4. La escena 3D con Three.js de verdad y un WebGLRenderer FALSO que no pinta: monta, sin NaN, la cámara a ras de
      suelo y fuera de las casas, lo andado y el hito, las paradas (molino e iglesia), los rótulos, la sombra del
      relieve (día, atardecer, noche), los árboles con la estación, pausa fuera de pantalla, «Ver el plano»,
      destruir(), el móvil (botón) y ?ligera.
   5. Three.js de verdad contra un contexto WebGL de pega: recorre la escena sin errores y deja el texto final de cada
      shader en ref/raw/lugar-cache/shaders/ (sin compilar).
   Uso: node scripts/lugar-prueba.mjs                 (puerto 8982; un solo Chromium, 1280×800 y 390×844, escala 1)
        node scripts/lugar-prueba.mjs --sin-navegador (solo 1 y 2)
   Antes de lanzarlo, mira que no haya otra prueba en marcha (CLAUDE.md de WEBS NEGOCIOS); si la hay, el script se
   niega (salvo --aunque-haya-otra). Sale de la prueba de Valles del Narcea. */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUERTO = +(process.env.PUERTO || 8982);
let fallos = 0, bien = 0;
const ok = (c, txt) => { if (c) { bien++; console.log('  ok  ', txt); } else { fallos++; console.log('  MAL ', txt); } };
const lee = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const json = (f) => JSON.parse(lee(f));
const coma = (v, d = 1) => v.toFixed(d).replace('.', ',');
const miles = (v) => { const t = String(Math.round(v)); return t.length > 3 ? t.slice(0, -3) + '.' + t.slice(-3) : t; };
const hav = (a, b) => { const R = Math.PI / 180, p1 = a[1] * R, p2 = b[1] * R, x = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin((b[0] - a[0]) * R / 2) ** 2; return 2 * 6371008.8 * Math.asin(Math.sqrt(x)); };

function cargaLugar() {
  const c = { URL, URLSearchParams, Intl, Math, Date, console, document: { currentScript: null }, location: { href: 'http://localhost/', search: '' } };
  c.window = c; vm.createContext(c);
  vm.runInContext(lee('js/lugar.js'), c, { filename: 'lugar.js' });
  return c.Sierra.lugar;
}

/* ---------- 1. funciones puras ---------- */
console.log('1. funciones puras de js/lugar.js');
const L = cargaLugar();
const CASA = json('data/lugar-casa.json'), RUTA = json('data/lugar-ruta.json'), ESC = json('data/lugar-escena.json');
ok(typeof L.montar === 'function' && typeof L.sol === 'function' && typeof L.estacionDe === 'function', 'Sierra.lugar expone montar(), sol() y estacionDe()');
const pj = L.sol(new Date('2026-06-21T12:27:00Z'), CASA.lat, CASA.lon);
ok(pj.altura > 70.0 && pj.altura < 70.8 && pj.azimut > 170 && pj.azimut < 190, `sol el 21-jun a mediodía solar: ${pj.altura.toFixed(2)}° al ${pj.azimut.toFixed(0)}° (90 − 43,07 + 23,44 = 70,37)`);
const pn = L.sol(new Date('2026-12-21T00:30:00Z'), CASA.lat, CASA.lon);
ok(pn.altura < -60, `de madrugada en diciembre el sol está a ${pn.altura.toFixed(0)}°`);
{
  // el 1-dic a las 9:10 de Madrid el sol ya ha salido (~3°) pero, para la casa, está detrás del monte del sureste
  const f = new Date('2026-12-01T08:10:00Z'), s = L.sol(f, CASA.lat, CASA.lon), monte = CASA.horizonte.grados[Math.round(s.azimut) % 360];
  const fr = L.fraseCielo(f, CASA.lat, CASA.lon, true, CASA.horizonte.grados), fr2 = L.fraseCielo(new Date('2026-12-01T12:00:00Z'), CASA.lat, CASA.lon, true, CASA.horizonte.grados);
  ok(s.altura > 0.5 && s.altura < monte && /detrás del monte/.test(fr) && !/detrás del monte/.test(fr2) && /de noche/.test(L.fraseCielo(new Date('2026-12-01T22:00:00Z'), CASA.lat, CASA.lon, true)),
    `frase del cielo con el horizonte de la casa: «${fr}» (sol a ${s.altura.toFixed(1)}°, monte a ${monte}°) / «${fr2}»`);
}
{
  const e1 = L.estacionDe(new Date('2026-12-01T11:00:00Z')), e2 = L.estacionDe(new Date('2026-07-15T11:00:00Z')), e3 = L.estacionDe(new Date('2026-01-20T11:00:00Z')), e4 = L.estacionDe(new Date('2026-10-10T11:00:00Z')), e5 = L.estacionDe(new Date('2026-04-02T11:00:00Z'));
  ok(e1.nombre === 'otoño' && e1.hojas[0] === '#6f6152' && e1.hojas[2] < 1 && e2.nombre === 'verano' && e2.hojas[1] === 0 && e3.nombre === 'invierno' && e3.hojas[1] > 0.7 && e4.nombre === 'otoño' && e4.hojas[0] === '#a8742e' && e5.nombre === 'primavera' && e5.hojas[2] < 1,
    `la estación y los árboles: 1-dic ${e1.nombre} (ramaje, copa ×${e1.hojas[2].toFixed(2)}) · 10-oct ${e4.nombre} (ocre ${e4.hojas[1].toFixed(2)}) · 15-jul ${e2.nombre} · 20-ene ${e3.nombre} · 2-abr ${e5.nombre} · «${L.fraseEstacion(e1)}»`);
}
const mono = L.monotona([0, 1, 2, 3], [0, 10, 10, 30]);
ok(mono(0.5) > 0 && mono(0.5) < 10 && Math.abs(mono(1.5) - 10) < 1e-9 && mono(2.5) > 10 && mono(2.5) < 30, 'la interpolación del paseo no se pasa de sus claves');
const H_ = RUTA.hitos;
{
  const mMol = H_.find((h) => h.nombre === 'Molino de Villajur').m, a = L.hitoEn(H_, mMol + 10), b = L.hitoEn(H_, 0), c = L.hitoEn(H_, RUTA.largo_m);
  ok(a.actual.nombre === 'Molino de Villajur' && a.siguiente.nombre === 'Puente de Villajur' && b.actual.tipo === 'casa' && c.actual.tipo === 'llegada' && c.siguiente === null, 'hitoEn: pasado el molino, el siguiente es el puente de Villajur; en 0, la casa; al final, la llegada');
}
{
  const muro = (x) => (x > 400 && x < 500 ? 300 : 0), caja = { x0: -1000, z0: -1000, x1: 1000, z1: 1000 }, o = new Uint8Array(20 * 20 * 4);
  L.sombraRelieve(muro, caja, 20, 20, 90, 20, o, 0, 20, 330);
  const en = (x, z) => o[(Math.floor((z + 1000) / 100) * 20 + Math.floor((x + 1000) / 100)) * 4];
  const a = en(-200, 0), b = en(250, 0), c = en(700, 0);
  L.sombraRelieve(muro, caja, 20, 20, 90, 80, o, 0, 20, 330); const d = en(250, 0);
  L.sombraRelieve(muro, caja, 20, 20, 270, 20, o, 0, 20, 330); const e = en(250, 0), f = en(700, 0);
  ok(a === 0 && b === 0 && c === 255 && d === 255 && e === 255 && f === 0, `sombra del relieve (muro de 300 m): sol bajo al este → sombra al oeste (${a}, ${b}) y luz al este (${c}); sol alto → luz (${d}); al oeste → al revés (${e}, ${f})`);
}
ok(/^<svg class="lv__lajas"/.test(L.lajasSvg()) && (L.lajasSvg().match(/<path/g) || []).length === 5, 'el cargador: cinco lajas que se apilan (SVG)');

/* ---------- 2. datos ---------- */
console.log('2. datos');
const WEB = [-6.546838, 43.068502];
ok(['lat', 'lon', 'cota'].every((k) => typeof CASA[k] === 'number') && ['fuente', 'catastro'].every((k) => typeof CASA[k] === 'string' && CASA[k].length > 5),
  `lugar-casa.json cumple el contrato { lat, lon, cota, fuente, catastro }: ${CASA.lat}, ${CASA.lon}, ${CASA.cota} m, ${CASA.catastro}`);
ok(CASA.catastro === 'Q20401000PH97B' && /PALACIU 12/.test(CASA.web.catastroBajo) && Math.abs(hav([CASA.lon, CASA.lat], WEB) - 35) < 3 && CASA.pueblo.aMetros < 40 && CASA.cota > 570 && CASA.cota < 585 && CASA.horizonte.grados.length === 360,
  `la casa es Palacio de Naviego 10 del Catastro; las coordenadas de su web caen en la de al lado (${CASA.web.catastroBajo.split(' CANGAS')[0]}), a ${hav([CASA.lon, CASA.lat], WEB).toFixed(0)} m; el nodo del pueblo en OSM, a ${CASA.pueblo.aMetros} m; cota ${CASA.cota} m`);
const R_ = RUTA.ruta;
const formaRuta = Array.isArray(R_) && R_.every((p) => p.length === 4 && p.every(Number.isFinite)) && R_.every((p, i) => !i || p[3] > R_[i - 1][3]);
const formaHitos = H_.every((h) => typeof h.nombre === 'string' && ['m', 'lat', 'lon', 'cota'].every((k) => Number.isFinite(h[k])) && typeof h.tipo === 'string');
ok(formaRuta && formaHitos && Number.isFinite(RUTA.largo_m) && Number.isFinite(RUTA.desnivel_m) && R_[0][3] === 0 && Math.abs(R_[R_.length - 1][3] - RUTA.largo_m) < 1,
  `lugar-ruta.json cumple el contrato { ruta: [[lon, lat, cota, m]…], hitos: [{ nombre, m, lat, lon, cota, tipo }], largo_m, desnivel_m }: ${R_.length} puntos, ${H_.length} hitos, ${RUTA.largo_m} m, ${RUTA.desnivel_m} m de desnivel`);
{
  let suma = 0, gap = 0; for (let i = 1; i < R_.length; i++) { const d = hav(R_[i - 1], R_[i]); suma += d; gap = Math.max(gap, d); }
  const ini = hav(R_[0], [CASA.lon, CASA.lat]), fin = hav(R_[R_.length - 1], [CASA.lon, CASA.lat]);
  ok(Math.abs(suma - RUTA.largo_m) / RUTA.largo_m < 0.01 && gap < 9 && ini < 25 && fin < 40, `la vuelta: la suma de los tramos da ${suma.toFixed(0)} m (${RUTA.largo_m} declarados); ningún hueco de más de ${gap.toFixed(1)} m; sale a ${ini.toFixed(0)} m de la casa y vuelve a ${fin.toFixed(0)} m (su aparcamiento)`);
}
{
  const orden = ['casa', 'Puente sobre el Naviego', 'Villajur', 'Molino de Villajur', 'Puente de Villajur', 'iglesia', 'monte', 'llegada'];
  const pos = orden.map((k) => H_.findIndex((h) => h.tipo === k || h.nombre === k));
  const inventados = H_.filter((h) => /camino real|paseo de villajur/i.test(h.nombre));
  ok(pos.every((p, i) => p >= 0 && (!i || p > pos[i - 1])) && inventados.length === 0 && RUTA.tramos.some((t) => t.fuente === 'ign') && RUTA.tramos.some((t) => t.fuente === 'osm+ign'),
    'los hitos en su orden: ' + H_.map((h) => `${h.nombre} (${Math.round(h.m)} m)`).join(' → ') + '; ningún tramo rotulado «Camino Real» ni «Paseo de Villajur»; tramos de OSM+IGN y solo del IGN');
  const cotas = R_.map((p) => p[2]);
  ok(Math.abs(Math.min(...cotas) - RUTA.cotaMin) <= 1 && Math.abs(Math.max(...cotas) - RUTA.cotaMax) <= 1 && RUTA.minutos >= 20 && RUTA.minutos <= 40 && RUTA.subida_m === RUTA.desnivel_m,
    `cotas ${RUTA.cotaMin}–${RUTA.cotaMax} m, ${RUTA.subida_m} m de subida y ${RUTA.bajada_m} de bajada, unos ${RUTA.minutos} min a pie (estimado)`);
}
// la escena
const hay = new Set(fs.readdirSync(path.join(RAIZ, 'img/lugar')));
const R3 = ESC.rasters, O3 = ESC.orto;
const pngDim = (a) => { const b = fs.readFileSync(path.join(RAIZ, 'img/lugar', a)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
ok(Object.values(R3).every((r) => hay.has(r.archivo) && pngDim(r.archivo)[0] === r.w && pngDim(r.archivo)[1] === r.h), 'alturas: ' + Object.entries(R3).map(([k, r]) => `${k} ${r.w}×${r.h} a ${r.paso} m`).join(' · '));
const ortos = [O3.valle.archivos.alta, O3.valle.archivos.baja, O3.lejos.archivo, O3.cerca.archivos.alta, O3.cerca.archivos.baja, ...O3.cerca.bloques.filter((b) => b.archivos).flatMap((b) => [b.archivos.alta, b.archivos.baja]), ESC.plano.archivos.alta, ESC.plano.archivos.baja];
ok(ortos.every((a) => hay.has(a)) && O3.cerca.bloques.filter((b) => b.archivos).length >= 10, `ortofotos: ${ortos.length} ficheros, ${O3.cerca.bloques.filter((b) => b.archivos).length} bloques de 250 m junto al camino`);
{
  const P = ESC.paseo; let mono2 = true, mNo = true;
  for (let i = 1; i < P.length; i++) { if (!(P[i].p > P[i - 1].p)) mono2 = false; if (P[i].m < P[i - 1].m - 0.01) mNo = false; }
  ok(mono2 && mNo && P[0].p === 0 && P[P.length - 1].p === 1 && P[P.length - 1].m >= RUTA.largo_m - 1 && ESC.tramos.paradas.length === 4, `el paseo: ${P.length} fotogramas clave de p = 0 a 1; lo andado nunca retrocede; paradas en ${ESC.tramos.paradas.map((x) => Math.round(x.m) + ' m').join(', ')}`);
}
ok(ESC.arboles.n > 5000 && ESC.arboles.datos.length === ESC.arboles.n * ESC.arboles.campos.length && ESC.edificios.length > 100 && ESC.edificios.some((e) => e.tipo === 'iglesia') && ESC.edificios.some((e) => e.tipo === 'molino'),
  `${ESC.arboles.n} árboles de la ortofoto, ${ESC.edificios.length} edificios del Catastro (con la iglesia y el molino), la casa en ${Object.keys(ESC.casa.bloques).length} bloques y la panera`);
const kb = (l) => l.reduce((s, a) => s + fs.statSync(path.join(RAIZ, a)).size, 0) / 1048576;
const comun = ['data/lugar-ruta.json', 'data/lugar-escena.json', 'data/lugar-casa.json', 'vendor/three-0.160.0.module.min.js', 'img/lugar/' + R3.lejos.archivo, 'img/lugar/' + O3.lejos.archivo];
const de = (cal, rc, rv) => comun.concat(['img/lugar/' + rc, 'img/lugar/' + rv, 'img/lugar/' + O3.valle.archivos[cal], 'img/lugar/' + O3.cerca.archivos[cal]], O3.cerca.bloques.filter((b) => b.archivos).map((b) => 'img/lugar/' + b.archivos[cal]));
const pAlta = kb(de('alta', R3.cerca.archivo, R3.valle.archivo)), pBaja = kb(de('baja', R3.cerca4.archivo, R3.valle40.archivo)), pB = kb(['data/lugar-ruta.json', 'data/lugar-escena.json', 'data/lugar-casa.json', 'img/lugar/' + ESC.plano.archivos.alta]);
ok(pAlta < 7.5 && pBaja < 4 && pB < 1.8, `pesos: 3D escritorio ${pAlta.toFixed(2)} MB en total (bloques según avanza), 3D móvil y ?ligera ${pBaja.toFixed(2)} MB, plan B ${pB.toFixed(2)} MB (con la escena; el plan B la necesita para el plano) · img/lugar ${kb([...hay].map((a) => 'img/lugar/' + a)).toFixed(2)} MB`);

if (process.argv.includes('--sin-navegador')) { console.log(`\n${bien} bien, ${fallos} mal (sin navegador)`); process.exit(fallos ? 1 : 0); }

/* ---------- 3. plan B en el navegador, sin WebGL ---------- */
console.log('3. plan B en Chromium sin WebGL');
if (process.platform === 'win32' && !process.argv.includes('--aunque-haya-otra')) {
  const t = execSync('tasklist /FI "IMAGENAME eq chrome-headless-shell.exe" /NH', { encoding: 'utf8' });
  if (/chrome-headless-shell/i.test(t)) { console.log('  Hay otra prueba de Playwright en marcha (chrome-headless-shell.exe). Espera a que acabe y vuelve a lanzar.'); process.exit(2); }
}
const require = createRequire('C:/Users/alvar/Desktop/WEBS NEGOCIOS/alvarotaiagu.github.io/');
const { chromium } = require('playwright');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const srv = http.createServer((req, res) => {
  const ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname), f = path.join(RAIZ, ruta);
  if (ruta === '/js/ahora.js' && !fs.existsSync(f)) { res.writeHead(200, { 'content-type': 'text/javascript' }); res.end('/* sin ahora.js de Web */'); return; }
  if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
await new Promise((z, f) => { srv.once('error', f); srv.listen(PUERTO, z); });
const URLP = `http://localhost:${PUERTO}/scripts/lugar-prueba.html`;
const browser = await chromium.launch({ args: ['--disable-3d-apis', '--disable-webgl', '--disable-gpu'] });
const errDe = (page, lista) => {
  page.on('pageerror', (e) => lista.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && /Lugar/.test(m.text()))) lista.push(m.text()); });
  page.on('requestfailed', (q) => lista.push('falla ' + q.url()));
};
const HB = H_.filter((h) => h.tipo !== 'llegada');
try {
  for (const [w, h] of [[1280, 800], [390, 844]]) {
    const ctxB = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const page = await ctxB.newPage();
    const errores = []; errDe(page, errores);
    let pidioThree = false; page.on('request', (q) => { if (/three-0\.160/.test(q.url())) pidioThree = true; });
    await page.goto(URLP + '?hora=10:30&fecha=2026-12-01');
    await page.waitForFunction(() => document.querySelector('[data-modulo="lugar"]').dataset.montado === '1');
    await page.locator('#lugar').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelectorAll('.lv__p-hito').length > 5 && document.querySelector('[data-l="lectura"]').textContent.length > 5 && document.querySelector('.lv__plano-img').complete, null, { timeout: 10000 });
    const r = await page.evaluate(() => {
      const el = document.querySelector('[data-modulo="lugar"]'), img = el.querySelector('.lv__plano-img');
      return {
        modo: el.dataset.modo, pista: getComputedStyle(el.querySelector('.lv__pista')).display !== 'none', lienzo: !!el.querySelector('canvas.lv__lienzo'),
        img: img.naturalWidth, camino: el.querySelector('.lv__p-camino').getTotalLength(), rio: el.querySelector('.lv__p-rio').getTotalLength(),
        hitos: [...el.querySelectorAll('.lv__p-hito text')].map((t) => t.textContent), lista: [...el.querySelectorAll('.lv__lista li b')].map((x) => x.textContent),
        cifras: [...el.querySelectorAll('.lv__cifras p')].map((p) => p.textContent), lectura: el.querySelector('[data-l="lectura"]').textContent,
        cielo: el.querySelector('[data-l="cielo2d"]').textContent, estacion: el.querySelector('[data-l="estacion2d"]').textContent, pie: el.querySelector('[data-l="planoPie"]').textContent,
        perfil: el.querySelector('.lv__perfil-linea').getTotalLength(), boton: !el.querySelector('[data-l="a3d"]').hidden,
        anchoDoc: document.documentElement.scrollWidth, anchoVista: innerWidth, fuente: el.querySelector('.lv__fuente').textContent,
        planoAncho: el.querySelector('.lv__plano-marco').getBoundingClientRect().width,
        opacos: [...el.querySelectorAll('.lv__planob *')].filter((n) => n.childElementCount === 0 && n.textContent.trim() && n.closest('svg') === null && parseFloat(getComputedStyle(n).opacity) < 1).length,
      };
    });
    console.log(`   ${w}×${h}`);
    ok(r.modo === 'plano' && !r.pista && !r.lienzo && !pidioThree, 'plan B, sin pista, sin lienzo y sin pedir Three.js (no se pinta WebGL)');
    ok(r.img > 700 && r.camino > 1000 && r.rio > 200 && r.hitos.length === HB.length && r.hitos[0] === '⌂' && r.lista.length === HB.length && r.lista.every((n, i) => n === HB[i].nombre) && r.perfil > 400,
      `el plano: la ortofoto (${r.img} px), el camino, el río, ${r.hitos.length} hitos numerados (${r.hitos.join(' ')}), la lista en su orden y el perfil`);
    ok(r.cifras[0].startsWith(coma(RUTA.largo_m / 1000)) && r.cifras[1].startsWith(RUTA.minutos + ' min') && r.cifras[2].startsWith(miles(RUTA.subida_m)) && r.cifras[3].includes(miles(RUTA.cotaMin)), 'cifras: ' + r.cifras.join(' | '));
    ok(/^0 m de /.test(r.lectura) && /Apartamentos Sierra/.test(r.lectura) && /no en OpenStreetMap/.test(r.pie), `lectura inicial: «${r.lectura}»; pie: «${r.pie.slice(0, 80)}…»`);
    ok(/^A las 10:30: el sol está al (sureste|sur)/.test(r.cielo) && /^Hoy es otoño: .* \(aproximado; no es una foto de hoy\)\./.test(r.estacion), 'el cielo y la estación de ?fecha=2026-12-01&hora=10:30: ' + r.cielo.slice(0, 80) + ' · ' + r.estacion.slice(0, 90));
    ok(/Instituto Geográfico Nacional \(CC BY 4\.0\)/.test(r.fuente) && /OpenStreetMap \(ODbL\)/.test(r.fuente) && /Catastro/.test(r.fuente) && /altura aproximada/.test(r.fuente), 'créditos a la vista: IGN (CC BY 4.0), OSM (ODbL), Catastro; árboles con altura aproximada');
    ok(!r.boton, 'sin botón 3D (navegador automatizado y movimiento reducido)');
    ok(r.opacos === 0, 'ningún texto del plan B se apaga con opacidad');
    ok(r.anchoDoc <= r.anchoVista && r.planoAncho <= r.anchoVista, `sin scroll horizontal (${r.anchoDoc} ≤ ${r.anchoVista}); el plano mide ${Math.round(r.planoAncho)} px`);
    const mMol = H_.find((x) => x.nombre === 'Molino de Villajur').m, mIgl = H_.find((x) => x.tipo === 'iglesia').m;
    const r2 = await page.evaluate(([mMol, mIgl]) => {
      const rg = document.querySelector('[data-l="regla"]'), lee2 = () => document.querySelector('[data-l="lectura"]').textContent;
      rg.value = String(Math.round(mMol / 5) * 5); rg.dispatchEvent(new Event('input', { bubbles: true })); const a = lee2(), act = document.querySelector('.lv__lista li.es-actual b').textContent;
      rg.value = rg.max; rg.dispatchEvent(new Event('input', { bubbles: true })); const b = lee2();
      const yo = document.querySelector('[data-l="pyo"]'); const yo1 = [yo.getAttribute('cx'), yo.getAttribute('cy')];
      [...document.querySelectorAll('.lv__lista li button')].find((x) => /Iglesia/.test(x.textContent)).click();
      return { a, act, b, c: lee2(), valor: rg.value, yo1, max: rg.max };
    }, [mMol, mIgl]);
    ok(/Molino de Villajur/.test(r2.a) && r2.act === 'Molino de Villajur' && /de vuelta en casa/.test(r2.b) && /Iglesia de San Vicente/.test(r2.c) && Math.abs(+r2.valor - mIgl) <= 5 && +r2.max === Math.round(RUTA.largo_m),
      `el deslizador: «${r2.a}» · al final «${r2.b}» · la lista lleva a «${r2.c}»`);
    if (w === 1280) {
      const rep = await page.evaluate(() => { window.__lugar.destruir(); const el = document.querySelector('[data-modulo="lugar"]'); return { resp: !!el.querySelector('.respaldo'), clase: el.classList.contains('lv'), modo: el.dataset.modo }; });
      ok(rep.resp && !rep.clase && rep.modo === undefined, 'destruir() repone el HTML de respaldo');
    }
    ok(errores.length === 0, 'sin errores en consola' + (errores.length ? ': ' + errores.join(' | ') : ''));
    await ctxB.close();
  }

  /* ---------- 4. la escena 3D se construye y se recorre, SIN WebGL ---------- */
  console.log('4. escena 3D con renderizador falso (no pinta)');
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
      for (const k of ['position', 'normal', 'uv', 'color']) { const pa = g.attributes[k] && g.attributes[k].array; if (pa && !window.__nan) { for (let i = 0; i < pa.length; i += 53) if (!Number.isFinite(pa[i])) { window.__nan = (o.name || o.type) + ' ' + k + ' ' + i; break; } } }
      if (g.index && !window.__nan) { const ia = g.index.array, np = g.attributes.position.count; for (let i = 0; i < ia.length; i += 31) if (!(ia[i] < np)) { window.__nan = (o.name || o.type) + ' índice fuera ' + i; break; } }
      if (o.isInstancedMesh && !window.__nan) { const a = o.instanceMatrix.array; for (let i = 0; i < o.count * 16; i += 13) if (!Number.isFinite(a[i])) { window.__nan = 'instancias ' + o.name + ' ' + i; break; } } } });
    this.info.render.triangles = tri; this.info.render.calls = calls;
    if (![cam.position.x, cam.position.y, cam.position.z, cam.quaternion.x, cam.quaternion.w].every(Number.isFinite)) throw new Error('cámara con NaN');
    window.__cam = [cam.position.x, cam.position.y, cam.position.z, cam.near, cam.fov];
    window.__escena = esc;
  }
  dispose() {} forceContextLoss() {}
}`;
  const fuerza3d = async (ctxB) => {
    await ctxB.route((u) => u.pathname.endsWith('/vendor/three-0.160.0.module.min.js') && !u.search.includes('real'),
      (q) => q.fulfill({ status: 200, contentType: 'text/javascript', body: ENVOLTORIO }));
  };
  const ctx3 = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  await fuerza3d(ctx3);
  const page = await ctx3.newPage();
  const errores = []; errDe(page, errores);
  await page.goto(URLP + '?lugar=3d&hora=13:30&fecha=2026-06-21');
  await page.locator('#lugar').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => window.__lugar && window.__lugar.estado().t3 && window.__pintadas > 0 && window.__lugar.estado().cargado, null, { timeout: 90000 });
  const irP = async (pp) => {
    await page.evaluate((pp) => { const pista = document.querySelector('.lv__pista'), e = document.querySelector('.lv__escenario'); const y0 = pista.getBoundingClientRect().top + scrollY; scrollTo(0, y0 + pp * (pista.offsetHeight - e.offsetHeight)); }, pp);
    await page.waitForFunction((pp) => { const t = window.__lugar.estado().t3; return t && Math.abs(t.pVis - pp) < 0.0012; }, pp, { timeout: 30000 });
    await page.waitForTimeout(100);
  };
  const hud = () => page.evaluate(() => ({ andado: document.querySelector('[data-l="andado"]').textContent + ' ' + document.querySelector('[data-l="andadoU"]').textContent, de: document.querySelector('[data-l="andadoDe"]').textContent,
    hito: document.querySelector('[data-l="hito"]').textContent, sig: document.querySelector('[data-l="sig"]').textContent, t: window.__lugar.estado().t3, cam: window.__cam,
    rot: [...document.querySelectorAll('.lv__rotulo.es-visible:not(.lv__rotulo--cumbre) b')].map((b) => b.textContent), cum: [...document.querySelectorAll('.lv__rotulo--cumbre.es-visible b')].map((b) => b.textContent) }));
  // ¿la cámara está dentro de alguna casa? (los rectángulos de la escena, sin margen)
  const dentroDeCasa = (c) => {
    const rects = ESC.edificios.map((e) => [e.rect, e.sueloMax + Math.max(1, e.pisos) * 2.75]).concat(Object.values(ESC.casa.bloques).map((r) => [r, ESC.casa.sueloMax + 6]));
    return rects.some(([r, top]) => { const ca = Math.cos(r.ang), sa = Math.sin(r.ang), dx = c[0] - r.cx, dz = c[2] - r.cz, u = dx * ca + dz * sa, v = -dx * sa + dz * ca; return Math.abs(u) < r.lu / 2 && Math.abs(v) < r.lv / 2 && c[1] < top; });
  };
  await irP(0);
  const e0 = await page.evaluate(() => ({ est: window.__lugar.estado(), modo: document.querySelector('[data-modulo="lugar"]').dataset.modo, nan: window.__nan || null,
    listo: document.querySelector('.lv__escenario').classList.contains('lv--listo'), cielo: document.querySelector('[data-l="cielo3d"]').textContent,
    sticky: getComputedStyle(document.querySelector('.lv__escenario')).position, pista: document.querySelector('.lv__pista').offsetHeight / innerHeight, mini: document.querySelectorAll('.lv__mini-hitos button').length,
    lajas: !!document.querySelector('.lv__espera .lv__lajas') }));
  const h0_ = await hud();
  ok(e0.modo === '3d' && e0.listo && e0.sticky === 'sticky' && e0.pista > 5 && e0.lajas, `modo 3D montado; el escenario se queda pegado en una pista de ${e0.pista.toFixed(1)} pantallas; mientras carga, las lajas se apilan`);
  ok(!e0.nan, 'ninguna geometría, índice ni instancia con NaN o fuera de rango' + (e0.nan ? ': ' + e0.nan : ''));
  const t0 = e0.est.t3;
  console.log('       triángulos', Math.round(t0.triangulos), '· llamadas', t0.llamadas, '· piezas de la casa', t0.piezasCasa, '· ventanas con luz', t0.ventanasConLuz, '· faroles', t0.faroles, '· vecinos', t0.vecinos, '· árboles', t0.arboles);
  ok(t0.triangulos > 200000 && t0.triangulos < 2200000 && t0.llamadas < 150, 'triángulos y llamadas de dibujo en un rango razonable');
  ok(t0.piezasCasa > 250 && t0.ventanasConLuz >= 15 && t0.faroles === 2 && t0.vecinos > 100 && t0.arboles > 5000, 'la casa lleva sus piezas (muros, aleros con vigas, ventanas, puertas, faroles, panera con pegollos y corredor) y los vecinos y los árboles están');
  ok(h0_.andado === '0 m' && h0_.hito === 'Apartamentos Sierra' && h0_.rot.includes('Apartamentos Sierra') && e0.mini === HB.length, `p = 0: «${h0_.hito}» · ${h0_.andado} ${h0_.de} · rótulos: ${h0_.rot.join(' · ')}; el plano pequeño lleva ${e0.mini} hitos`);
  ok(t0.hCam > 1.2 && t0.hCam < 6 && !dentroDeCasa(h0_.cam), `al empezar, la cámara está en el césped mirando la casa y la panera, a ${t0.hCam.toFixed(1)} m del suelo y fuera de las casas`);
  ok(/^A las 13:30: el sol está al (sureste|sur), a (6|7)\d°/.test(e0.cielo) && t0.sombras >= 1 && t0.estacion && t0.estacion.nombre === 'verano', `21-jun 13:30: ${e0.cielo}`);
  const sh = await page.evaluate(() => window.__lugar._t3().shaders().map((s) => {
    const cuenta = (t, a, b) => t.split(a).length - t.split(b).length;
    return { clave: s.clave, uniformes: s.uniformes, inc: /#include/.test(s.v + s.f), llaves: cuenta(s.v, '{', '}') + cuenta(s.f, '{', '}'), parentesis: cuenta(s.v, '(', ')') + cuenta(s.f, '(', ')'),
      vMundoV: /varying vec3 vMundo;/.test(s.v) && /vMundo = \( modelMatrix \* mw_ \)\.xyz;/.test(s.v) && /instanceMatrix \* mw_/.test(s.v), relieve: /float factorRelieve = texture2D\( sRelieve, uvRelieve \)\.r;/.test(s.f) && /directLight\.color \*= factorRelieve;/.test(s.f),
      dup: (s.f.match(/uniform sampler2D sRelieve;/g) || []).length, estacion: /uniform float estNieve;/.test(s.f) && /diffuseColor\.rgb = mix\( diffuseColor\.rgb, vec3\( lumE \), estGris \) \* estTinte;/.test(s.f) };
  }));
  ok(sh.every((s) => !s.inc && s.llaves === 0 && s.parentesis === 0 && s.vMundoV && s.relieve && s.dup === 1) && sh[0].estacion && !sh[1].estacion && !sh[2].estacion && sh.every((s) => s.uniformes.includes('sRelieve')),
    `shaders parcheados (${sh.map((s) => s.clave).join(', ')}): la sombra del relieve entra en la luz direccional; el suelo lleva la estación; llaves y paréntesis cuadran (SIN compilar)`);
  const cin = await page.evaluate(async () => {
    const t = window.__lugar._t3(), m = await (await fetch('../data/lugar-escena.json')).json(); let peor = 0;
    for (let i = 0; i < m.cinta.length; i += 3) { const c = m.cinta[i]; peor = Math.max(peor, Math.abs(t.alturaMalla(c[0], c[1]) - t.altura(c[0], c[1]))); }
    return { peor };
  });
  ok(cin.peor < 0.6, `bajo el camino la malla sigue al MDT (peor diferencia ${cin.peor.toFixed(2)} m: malla de 2 m)`);
  // el paseo: lo andado, el hito y la cámara a ras de suelo
  const pDe = (m) => { const P = ESC.paseo; for (const k of P) if (k.m >= m - 0.5 && k.p >= ESC.tramos.entrada) return k.p; return 1; };
  let hMin = 1e9, hMaxV = 0, andadoAnt = -1, creceAndado = true, dentro = 0; const rotVistos = new Set(), cumVistas = new Set();
  const mMol = H_.find((x) => x.nombre === 'Molino de Villajur').m, mIgl = H_.find((x) => x.tipo === 'iglesia').m;
  for (const [m, hito] of [[165, 'Molino Dionisiu'], [400, 'Puente sobre el Naviego'], [mMol + 1, 'Molino de Villajur'], [mIgl + 1, 'Iglesia de San Vicente de Naviego'], [1100, 'Reguero de Vallelmonte'], [1400, 'Por el monte']]) {
    await irP(pDe(m));
    const q = await hud();
    hMin = Math.min(hMin, q.t.hCam); hMaxV = Math.max(hMaxV, q.t.hCam); if (q.t.andado < andadoAnt) creceAndado = false; andadoAnt = q.t.andado;
    if (dentroDeCasa(q.cam)) dentro++;
    q.rot.forEach((c) => rotVistos.add(c)); q.cum.forEach((c) => cumVistas.add(c));
    const dMarca = Math.min(...ESC.cinta.filter((c) => Math.abs(c[2] - q.t.m) < 3).map((c) => Math.hypot(c[0] - q.t.marca[0], c[1] - q.t.marca[2])));
    ok(Math.abs(q.t.m - m) < 6 && q.hito === hito && dMarca < 3, `m ${Math.round(m)}: «${q.hito}» · ${q.andado} ${q.de} · ${q.sig} · rótulos: ${q.rot.join(' · ') || '(ninguno)'} · cámara a ${q.t.hCam.toFixed(1)} m del suelo`);
  }
  // en las paradas la cámara se gira hacia el molino y la iglesia
  const gira = async (mm, clave) => {
    const P = ESC.paseo.filter((k) => Math.abs(k.m - mm) < 0.6 && k.p > ESC.tramos.entrada), pm = P[Math.floor(P.length / 2)].p;
    await irP(pm);
    return page.evaluate((clave) => {
      const e = window.__escena, cam = window.__cam, t = window.__lugar._t3(); let c = null;
      return fetch('../data/lugar-escena.json').then((r) => r.json()).then((m) => {
        const ed = m.edificios.find((x) => x.tipo === clave); const cx = ed.anillo.reduce((s, p) => s + p[0], 0) / ed.anillo.length, cz = ed.anillo.reduce((s, p) => s + p[1], 0) / ed.anillo.length;
        const est = window.__lugar.estado().t3, rot = [...document.querySelectorAll('.lv__rotulo.es-visible b')].map((b) => b.textContent);
        return { cam, cx, cz, rot, hito: document.querySelector('[data-l="hito"]').textContent };
      });
    }, clave);
  };
  const gm = await gira(mMol, 'molino'), gi = await gira(mIgl, 'iglesia');
  ok(gm.rot.includes('Molino de Villajur') && gi.rot.includes('Iglesia de San Vicente de Naviego') && gm.hito === 'Molino de Villajur' && gi.hito === 'Iglesia de San Vicente de Naviego',
    `paradas: en el molino (rótulos ${gm.rot.join(', ')}) y en la iglesia (${gi.rot.join(', ')}) la cámara los mira y los rotula`);
  await irP(1);
  const fin = await hud();
  ok(/De vuelta en casa/.test(fin.sig) && fin.t.m >= RUTA.largo_m - 1 && fin.rot.includes('Apartamentos Sierra') && !dentroDeCasa(fin.cam), `p = 1: ${fin.andado} · «${fin.hito}» · ${fin.sig} · la cámara sube sobre el aparcamiento (${fin.t.hCam.toFixed(0)} m) y rotula la casa; ${fin.t.bloques} bloques de ortofoto cargados por el camino`);
  ok(creceAndado && hMin > 1.2 && hMaxV < 12 && dentro === 0 && fin.t.bloques >= 8, `lo andado crece; en el paseo la cámara va entre ${hMin.toFixed(1)} y ${hMaxV.toFixed(1)} m sobre el suelo (a ras de suelo, no vuela) y nunca dentro de una casa`);
  ok(rotVistos.has('río Naviego') && [...rotVistos].length >= 5, `en el paseo se rotulan el río y los hitos: ${[...rotVistos].join(', ')}` + (cumVistas.size ? ` · cumbres del IGN: ${[...cumVistas].join(', ')}` : ' · (ninguna cumbre a la vista: valle cerrado)'));
  // la cámara del paseo entero: a ras de suelo y fuera de las casas (todos los fotogramas clave)
  const camAll = await page.evaluate(() => { const t = window.__lugar._t3(); return fetch('../data/lugar-escena.json').then((r) => r.json()).then((m) => m.paseo.map((k) => [k.p, k.pos[1] - t.altura(k.pos[0], k.pos[2]), k.pos[0], k.pos[1], k.pos[2]])); });
  const andando = camAll.filter((k) => k[0] > ESC.tramos.entrada && k[0] < ESC.tramos.llegada), bajo = andando.filter((k) => k[1] < 1.2), alto = andando.filter((k) => k[1] > 12), enCasa = camAll.filter((k) => dentroDeCasa([k[2], k[3], k[4]]));
  ok(bajo.length === 0 && alto.length === 0 && enCasa.length === 0, `los ${camAll.length} fotogramas clave: andando, la cámara va de ${Math.min(...andando.map((k) => k[1])).toFixed(1)} a ${Math.max(...andando.map((k) => k[1])).toFixed(1)} m sobre la malla; ninguno dentro de una casa` + (enCasa.length ? ` (MAL: ${enCasa.length}, p ${enCasa.slice(0, 4).map((k) => k[0]).join(', ')})` : ''));
  // la luz y la estación
  const luz = async (iso) => page.evaluate(async (iso) => {
    const t = window.__lugar._t3(), antes = window.__lugar.estado().t3.sombras; t.luces(new Date(iso));
    await new Promise((z) => { const f = () => (window.__lugar.estado().t3.sombras > antes ? z() : setTimeout(f, 50)); setTimeout(f, 30); setTimeout(z, 8000); });
    const e = window.__escena, copas = e.getObjectByName('copas'), c = copas.instanceColor.array; let r = 0, g = 0; for (let i = 0; i < c.length; i += 3) { r += c[i]; g += c[i + 1]; }
    const est = window.__lugar.estado().t3; return { sol: est.sol, noche: est.noche, estacion: est.estacion, rg: r / g };
  }, iso);
  const verano = await luz('2026-07-15T10:00:00Z'), dic = await luz('2026-12-01T10:00:00Z'), nocheL = await luz('2026-12-01T22:30:00Z');
  ok(verano.estacion.nombre === 'verano' && dic.estacion.nombre === 'otoño' && dic.rg > verano.rg * 1.15, `los árboles cambian con la estación: rojo/verde de las copas ${verano.rg.toFixed(2)} el 15-jul y ${dic.rg.toFixed(2)} el 1-dic (ramaje pardo)`);
  ok(nocheL.noche === 1 && nocheL.sol.altura < -20, `1-dic 23:30: noche (${nocheL.noche}); las ventanas y los faroles de la casa, encendidos`);
  await irP(0.3);
  const salto = await page.evaluate(() => { const b = document.querySelector('[data-l="saltar"]'); b.focus(); const enfocable = document.activeElement === b; b.click(); const r = document.querySelector('.lv__pista').getBoundingClientRect(); return { enfocable, abajo: r.bottom, vh: innerHeight, foco: document.activeElement.className }; });
  ok(salto.enfocable && salto.abajo < salto.vh * 0.3 && /lv__fuente/.test(salto.foco), `«Saltar la vuelta» (con teclado) deja el final de la pista a ${Math.round(salto.abajo)} px del borde de arriba y lleva el foco a lo que sigue`);
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(500);
  const fuera = await page.evaluate(() => { const a = window.__pintadas; return new Promise((z) => setTimeout(() => z(window.__pintadas - a), 700)); });
  ok(fuera === 0, `fuera de pantalla no pinta (${fuera} fotogramas en 0,7 s)`);
  await page.evaluate(() => document.querySelector('[data-l="aplano"]').click());
  const pl = await page.evaluate(() => ({ modo: document.querySelector('[data-modulo="lugar"]').dataset.modo, boton: !document.querySelector('[data-l="a3d"]').hidden, hitos: document.querySelectorAll('.lv__p-hito').length }));
  ok(pl.modo === 'plano' && pl.boton && pl.hitos === HB.length, '«Ver el plano» vuelve al plan B y ofrece volver al 3D');
  const rep = await page.evaluate(() => { window.__lugar.destruir(); return !!document.querySelector('[data-modulo="lugar"] .respaldo') && !document.querySelector('canvas.lv__lienzo'); });
  ok(rep, 'destruir() con el 3D montado repone el respaldo y quita el lienzo');
  ok(errores.length === 0, 'sin errores en consola' + (errores.length ? ': ' + errores.join(' | ') : ''));
  await ctx3.close();

  // el móvil: plan B con botón; al pulsar, el 3D ligero
  const ctxM = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, reducedMotion: 'no-preference' });
  await fuerza3d(ctxM);
  let pidioThree = false; const pedidas = [];
  const pm = await ctxM.newPage();
  pm.on('request', (q) => { if (/three-0\.160/.test(q.url())) pidioThree = true; if (/img\/lugar\/(alturas|orto)/.test(q.url())) pedidas.push(q.url().split('/').pop().split('?')[0]); });
  const erroresM = []; errDe(pm, erroresM);
  await pm.goto(URLP + '?lugar=3d');
  await pm.locator('#lugar').scrollIntoViewIfNeeded();
  await pm.waitForFunction(() => window.__lugar && document.querySelector('[data-modulo="lugar"]').dataset.montado === '1' && document.querySelectorAll('.lv__lista li').length > 5);
  await pm.waitForTimeout(300);
  const m0 = await pm.evaluate(() => ({ modo: document.querySelector('[data-modulo="lugar"]').dataset.modo, boton: !document.querySelector('[data-l="a3d"]').hidden, texto: document.querySelector('[data-l="a3d"]').textContent, t3: !!window.__lugar.estado().t3, ancho: document.documentElement.scrollWidth }));
  ok(m0.modo === 'plano' && m0.boton && m0.texto === 'Ver la vuelta en 3D' && !m0.t3 && !pidioThree && pedidas.length === 0 && m0.ancho <= 390, 'móvil: plan B con el botón «Ver la vuelta en 3D», sin pedir Three.js ni el relieve, sin scroll horizontal');
  await pm.evaluate(() => document.querySelector('[data-l="a3d"]').click());
  await pm.waitForFunction(() => window.__lugar.estado().t3 && window.__pintadas > 0 && window.__lugar.estado().cargado, null, { timeout: 90000 });
  const m1 = await pm.evaluate(() => ({ modo: document.querySelector('[data-modulo="lugar"]').dataset.modo, est: window.__lugar.estado(), ancho: document.documentElement.scrollWidth, nan: window.__nan || null }));
  ok(m1.modo === '3d' && m1.ancho <= 390 && !m1.nan && m1.est.t3.triangulos < t0.triangulos * 0.5 && m1.est.t3.arboles < t0.arboles * 0.3, `al pulsar monta el 3D (móvil: ${Math.round(m1.est.t3.triangulos)} triángulos, ${m1.est.t3.arboles} árboles), sin scroll horizontal`);
  ok(pedidas.includes(R3.cerca4.archivo) && pedidas.includes(R3.valle40.archivo) && !pedidas.includes(R3.cerca.archivo) && !pedidas.some((a) => /orto-c\d\d-1024|valle-2048|-1m\.webp/.test(a)), 'el móvil pide el relieve a 4 y 40 m y las ortofotos pequeñas: ' + [...new Set(pedidas)].length + ' ficheros');
  ok(erroresM.length === 0, 'móvil sin errores' + (erroresM.length ? ': ' + erroresM.join(' | ') : ''));
  await ctxM.close();

  // ?ligera en escritorio: el 3D con la calidad del móvil
  const ctxL = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  await fuerza3d(ctxL);
  const pedL = []; const pl2 = await ctxL.newPage(); const errL = []; errDe(pl2, errL);
  pl2.on('request', (q) => { if (/img\/lugar\//.test(q.url())) pedL.push(q.url().split('/').pop().split('?')[0]); });
  await pl2.goto(URLP + '?ligera&lugar=3d');
  await pl2.locator('#lugar').scrollIntoViewIfNeeded();
  await pl2.waitForFunction(() => window.__lugar && window.__lugar.estado().t3 && window.__pintadas > 0 && window.__lugar.estado().cargado, null, { timeout: 90000 });
  const lg = await pl2.evaluate(() => ({ modo: document.querySelector('[data-modulo="lugar"]').dataset.modo, tri: window.__lugar.estado().t3.triangulos }));
  ok(lg.modo === '3d' && lg.tri < t0.triangulos * 0.5 && pedL.includes(R3.cerca4.archivo) && !pedL.includes(R3.cerca.archivo) && errL.length === 0,
    `?ligera: el 3D en escritorio con la calidad del móvil (${Math.round(lg.tri)} triángulos, relieve a 4 m, ortofotos pequeñas)` + (errL.length ? ': ' + errL.join(' | ') : ''));
  await pl2.evaluate(() => window.__lugar.destruir());
  await ctxL.close();

  /* ---------- 5. Three.js de verdad contra un contexto WebGL DE PEGA ---------- */
  console.log('5. Three.js real contra un contexto WebGL de pega (sin GPU, no pinta)');
  const ENVOLTORIO2 = `import * as T from '/vendor/three-0.160.0.module.min.js?real';
export * from '/vendor/three-0.160.0.module.min.js?real';
function pega(canvas) {
  if (typeof window.WebGL2RenderingContext === 'undefined') window.WebGL2RenderingContext = class WebGL2RenderingContext {};
  const C = window.WebGL2RenderingContext.prototype;
  window.__fuentes = []; window.__gl = { dibujos: 0, programas: 0, texturas: 0 };
  const num = { 34930: 16, 35660: 16, 35661: 32, 3379: 8192, 34076: 8192, 34921: 16, 36347: 4096, 36348: 30, 36349: 1024, 36183: 4, 34024: 8192, 32883: 2048, 35071: 2048, 34852: 8, 36063: 8 };
  const f = {
    getContextAttributes: () => ({ alpha: false, depth: true, stencil: false, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'default', failIfMajorPerformanceCaveat: false }),
    getParameter: (p) => p === 7938 ? 'WebGL 2.0 (de pega)' : p === 35724 ? 'WebGL GLSL ES 3.00 (de pega)' : (p === 3088 || p === 2978) ? new Int32Array([0, 0, 300, 150]) : p === 3386 ? new Int32Array([8192, 8192]) : (num[p] || 0),
    getExtension: () => null, getSupportedExtensions: () => [], getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }),
    createShader: (t) => ({ tipo: t }), shaderSource: (sh, src) => { sh.src = src; window.__fuentes.push({ tipo: sh.tipo === 35633 ? 'vert' : 'frag', src }); },
    createProgram: () => { window.__gl.programas++; return {}; }, createTexture: () => { window.__gl.texturas++; return {}; },
    getShaderParameter: () => true, getProgramParameter: (pr, p) => (p === 35714 || p === 35715 ? true : 0), getShaderInfoLog: () => '', getProgramInfoLog: () => '',
    getUniformLocation: () => null, getAttribLocation: () => -1, getActiveUniform: () => null, getActiveAttrib: () => null,
    checkFramebufferStatus: () => 36053, getError: () => 0, isContextLost: () => false,
    drawArrays: () => { window.__gl.dibujos++; }, drawElements: () => { window.__gl.dibujos++; }, drawArraysInstanced: () => { window.__gl.dibujos++; }, drawElementsInstanced: () => { window.__gl.dibujos++; },
  };
  const propios = { constructor: { name: 'WebGL2RenderingContext' }, canvas, drawingBufferWidth: 300, drawingBufferHeight: 150, drawingBufferColorSpace: 'srgb', unpackColorSpace: 'srgb' };
  return new Proxy(propios, {
    get(t, k) { if (Object.hasOwn(t, k)) return t[k]; if (Object.hasOwn(f, k)) return f[k]; if (typeof k === 'string' && typeof C[k] === 'number') return C[k];
      if (typeof k !== 'string') return undefined; return /^create/.test(k) ? () => ({}) : () => undefined; },
    set(t, k, v) { t[k] = v; return true; },
  });
}
export class WebGLRenderer extends T.WebGLRenderer {
  constructor(o) { super(Object.assign({}, o, { context: pega(o.canvas) })); window.__pintadas = 0; const r = this.render.bind(this); this.render = (e, c) => { window.__pintadas++; return r(e, c); }; }
  forceContextLoss() {}
}`;
  const ctx5 = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  await ctx5.route((u) => u.pathname.endsWith('/vendor/three-0.160.0.module.min.js') && !u.search.includes('real'), (q) => q.fulfill({ status: 200, contentType: 'text/javascript', body: ENVOLTORIO2 }));
  const p5 = await ctx5.newPage();
  const err5 = []; errDe(p5, err5);
  const avisos5 = []; p5.on('console', (m) => { if (/THREE\./.test(m.text())) avisos5.push(m.text().slice(0, 300)); });
  await p5.goto(URLP + '?lugar=3d&hora=11:00&fecha=2026-12-01');
  await p5.locator('#lugar').scrollIntoViewIfNeeded();
  await p5.waitForFunction(() => window.__lugar && window.__lugar.estado().t3 && window.__pintadas > 2 && window.__lugar.estado().cargado, null, { timeout: 90000 });
  await p5.evaluate(() => { const pista = document.querySelector('.lv__pista'), e = document.querySelector('.lv__escenario'); scrollTo(0, pista.getBoundingClientRect().top + scrollY + 0.5 * (pista.offsetHeight - e.offsetHeight)); });
  await p5.waitForFunction(() => Math.abs(window.__lugar.estado().t3.pVis - 0.5) < 0.002, null, { timeout: 30000 });
  const g5 = await p5.evaluate(() => ({ gl: window.__gl, fuentes: window.__fuentes, tri: window.__lugar.estado().t3.triangulos }));
  const dirSh = path.join(RAIZ, 'ref/raw/lugar-cache/shaders'); fs.rmSync(dirSh, { recursive: true, force: true }); fs.mkdirSync(dirSh, { recursive: true });
  const unicos = [...new Map(g5.fuentes.map((x) => [x.tipo + x.src, x])).values()];
  unicos.forEach((x, i) => fs.writeFileSync(path.join(dirSh, String(i).padStart(2, '0') + '-' + ((/#define SHADER_NAME (\w+)/.exec(x.src) || [])[1] || 'x') + '.' + x.tipo), x.src));
  ok(g5.gl.programas >= 5 && g5.gl.dibujos > 50 && unicos.length >= 8, `el WebGLRenderer de verdad recorre la escena sin errores: ${g5.gl.programas} programas, ${unicos.length} shaders distintos, ${g5.gl.dibujos} llamadas de dibujo (a la nada), ${Math.round(g5.tri)} triángulos a mitad de camino`);
  const mios = unicos.filter((x) => /sRelieve/.test(x.src));
  const lint = (src) => {
    const sinCom = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const c = (a, b) => sinCom.split(a).length - sinCom.split(b).length, mal = [];
    if (c('{', '}')) mal.push('llaves'); if (c('(', ')')) mal.push('paréntesis'); if (c('[', ']')) mal.push('corchetes');
    if (/#include/.test(sinCom)) mal.push('#include sin resolver');
    if (!/^#version 300 es/.test(src)) mal.push('sin #version 300 es');
    const ifs = (sinCom.match(/^\s*#\s*if(def|ndef)?\b/gm) || []).length, endifs = (sinCom.match(/^\s*#\s*endif\b/gm) || []).length; if (ifs !== endifs) mal.push('#if/#endif');
    return mal;
  };
  const malos = unicos.map((x) => lint(x.src)).filter((m) => m.length);
  const fragSuelo = mios.find((x) => x.tipo === 'frag' && /#define USE_MAP/.test(x.src) && /estNieve/.test(x.src));
  const vertInst = unicos.filter((x) => x.tipo === 'vert' && /vMundo = \( modelMatrix \* mw_ \)\.xyz;/.test(x.src) && /#define USE_INSTANCING/.test(x.src));
  const dosLuces = fragSuelo && fragSuelo.src.split('directLight.color *= factorRelieve;').length - 1;
  ok(malos.length === 0 && mios.length >= 3 && mios.every((x) => x.tipo === 'frag') && vertInst.length >= 1 && !!fragSuelo && dosLuces === 2,
    `texto final de los shaders: ${mios.length} de fragmentos llevan la sombra del relieve (en las ${dosLuces} luces direccionales: sol y luna); los árboles instanciados llevan su posición en la escena; el del suelo lleva la estación; #version 300 es, sin #include, llaves, paréntesis y #if cuadran` + (malos.length ? ' · MAL: ' + JSON.stringify(malos) : ''));
  ok(avisos5.length === 0 && err5.length === 0, 'Three.js no avisa de nada (texturas, materiales, uniformes)' + (avisos5.length + err5.length ? ': ' + avisos5.concat(err5).slice(0, 4).join(' | ') : ''));
  await p5.evaluate(() => window.__lugar.destruir());
  await ctx5.close();
} finally {
  await browser.close();
  srv.close();
}
console.log(`\n${bien} bien, ${fallos} mal`);
process.exit(fallos ? 1 : 0);
