// Contraste de las parejas de color de la versión A (css/base.css y las fijas de web.css y mundo.css): WCAG 2 para el
// mínimo y APCA para el texto corrido y el granate aclarado (encargo). Receta de ../../scripts/paleta.mjs.
//   node scripts/paleta.mjs   (desde versiones/a/) → sale con 1 si algo no llega
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const css = fs.readFileSync(path.join(RAIZ, 'css/base.css'), 'utf8');
const i = css.indexOf(':root {');
const R = {};
for (const m of css.slice(css.indexOf('{', i) + 1, css.indexOf('}', i)).matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})/g)) R[m[1]] = m[2];
const canal = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255);
const lum = (hex) => { const c = canal(hex).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
function apca(texto, fondo) {
  const Y = (hex) => { const [r, g, b] = canal(hex).map((x) => x ** 2.4); const y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b; return y < 0.022 ? y + (0.022 - y) ** 1.414 : y; };
  const t = Y(texto), f = Y(fondo);
  if (Math.abs(f - t) < 0.0005) return 0;
  const lc = f > t ? (f ** 0.56 - t ** 0.57) * 1.14 : (f ** 0.65 - t ** 0.62) * 1.14;
  return Math.abs(lc) < 0.1 ? 0 : (lc > 0 ? lc - 0.027 : lc + 0.027) * 100;
}
const filas = [];
const par = (a, b, min, que, apcaMin = 0) => filas.push([R[a] || a, R[b] || b, min, que, apcaMin, a, b]);
for (const f of ['fondo', 'fondo-2', 'superficie', 'superficie-2']) {
  par('texto', f, 7, `texto sobre --${f} (APCA Lc 75: texto corrido)`, 75);
  par('texto-suave', f, 4.5, `secundario sobre --${f}`, 60);
  par('acento-texto', f, 4.5, `el granate aclarado como texto y enlace sobre --${f}`, 60);
  par('foco', f, 3, `foco sobre --${f}`);
  par('linea-fuerte', f, 3, `bordes de botones sobre --${f} (no texto)`);
}
par('sobre-acento', 'acento', 7, 'botón principal: pizarra sobre el granate aclarado (16 px, peso 500: APCA Lc 60)', 60);
par('sobre-acento', 'acento-fuerte', 7, 'botón al pasar', 60);
par('acento', 'fondo', 3, 'el botón se distingue del fondo');
par('sobre-marca', 'marca', 7, 'el sello «Demostración» y el aviso: cal sobre el granate de su web', 75);
par('prado', 'superficie', 3, 'la raya verde de los días libres (no texto)');
par('#75828A', 'fondo', 4.5, 'día pasado del calendario');
par('#8E9BA1', '#222B30', 4.5, 'día ocupado (sobre la trama)');
par('#6B777D', 'fondo', 3, 'botón desactivado (no texto)');
par('texto', '#4A3029', 7, 'día del rango elegido');
par('#C9D0D2', '#080C0E', 4.5, 'pie de foto del visor');
par('texto', '#4c82c4', 1, '(referencia) texto claro sobre el cielo de día SIN velo: por eso el velo y la cabecera sólida');
par('fondo', '#F4EDE9', 7, 'rótulos del plan B: cal sobre pizarra (al revés)');
let mal = 0;
for (const [ca, cb, min, que, apcaMin] of filas) {
  const c = contraste(ca, cb), lc = Math.abs(apca(ca, cb)), ok = c >= min && lc >= apcaMin;
  if (!ok) mal++;
  console.log(`  ${ok ? 'ok ' : 'MAL'} ${c.toFixed(2).padStart(6)} ≥ ${String(min).padEnd(3)} ${ca} sobre ${cb}  APCA Lc ${lc.toFixed(0)}${apcaMin ? ' ≥ ' + apcaMin : ''}  (${que})`);
}
console.log(`\nEl granate de su web (${R.marca}) como texto sobre la pizarra (${R.fondo}): WCAG ${contraste(R.marca, R.fondo).toFixed(2)}, APCA Lc ${Math.abs(apca(R.marca, R.fondo)).toFixed(0)}: no se lee, por eso el derivado.`);
console.log(`El derivado (${R.acento}, mismo matiz en OKLCH) como texto sobre la pizarra: WCAG ${contraste(R.acento, R.fondo).toFixed(2)}, APCA Lc ${Math.abs(apca(R.acento, R.fondo)).toFixed(0)}; como botón con ${R['sobre-acento']}: WCAG ${contraste(R['sobre-acento'], R.acento).toFixed(2)}, APCA Lc ${Math.abs(apca(R['sobre-acento'], R.acento)).toFixed(0)}.`);
console.log(mal ? `\n${mal} parejas por debajo` : '\nTodas las parejas llegan a su mínimo');
process.exitCode = mal ? 1 : 0;
