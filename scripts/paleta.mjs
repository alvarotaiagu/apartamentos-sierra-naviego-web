// Contraste de las parejas de color de css/base.css (y de las fijas de estilos.css): WCAG 2 para el mínimo y APCA para
// comprobar el granate como texto y como fondo de botón (encargo). Receta de Valles del Narcea.
//   node scripts/paleta.mjs  → sale con 1 si algo no llega
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const css = fs.readFileSync(path.join(RAIZ, 'css/base.css'), 'utf8');
function bloque(selector) {
  const i = css.indexOf(selector + ' {');
  if (i < 0) throw new Error('falta ' + selector);
  const v = {};
  for (const m of css.slice(css.indexOf('{', i) + 1, css.indexOf('}', i)).matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})/g)) v[m[1]] = m[2];
  return v;
}
const canal = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const lum = (hex) => { const c = canal(hex).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
export const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
export function apca(texto, fondo) {
  const Y = (hex) => { const [r, g, b] = canal(hex).map((x) => x ** 2.4); let y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b; return y < 0.022 ? y + (0.022 - y) ** 1.414 : y; };
  const t = Y(texto), f = Y(fondo);
  if (Math.abs(f - t) < 0.0005) return 0;
  const lc = f > t ? (f ** 0.56 - t ** 0.57) * 1.14 : (f ** 0.65 - t ** 0.62) * 1.14;
  return Math.abs(lc) < 0.1 ? 0 : (lc > 0 ? lc - 0.027 : lc + 0.027) * 100;
}

const R = bloque(':root'), L = { ...R, ...bloque('#lugar') };
const filas = [];
const par = (v, a, b, min, que, donde, apcaMin = 0) => filas.push([donde, a, b, v[a], v[b], min, que, apcaMin]);
const lit = (a, b, min, que, donde, apcaMin = 0) => filas.push([donde, a, b, a, b, min, que, apcaMin]);
for (const f of ['fondo', 'fondo-2', 'superficie']) {
  par(R, 'texto', f, 7, 'texto (APCA Lc 75: texto corrido)', 'claro', 75); par(R, 'texto-suave', f, 4.5, 'texto secundario', 'claro', 60);
  par(R, 'acento-texto', f, 4.5, 'el granate como texto y enlaces', 'claro', 75); par(R, 'foco', f, 3, 'foco', 'claro');
  par(R, 'acento', f, 3, 'el botón granate se distingue del fondo', 'claro');
  par(R, 'linea-fuerte', f, 3, 'bordes de botones y campos (no texto)', 'claro');
}
par(R, 'sobre-acento', 'acento', 4.5, 'botón principal: texto claro sobre el granate', 'claro', 75);
par(R, 'sobre-acento', 'acento-fuerte', 4.5, 'botón al pasar', 'claro', 75);
lit('#161B1E', '#E8D5CC', 7, 'día del rango elegido', 'claro');
lit('#555D59', '#E2E6E0', 4.5, 'día ocupado (sobre la trama)', 'claro');
lit('#5E6662', '#E2E6E0', 4.5, 'día pasado', 'claro');
lit('#7B827E', '#E2E6E0', 3, 'botón desactivado (no texto)', 'claro');
lit('#F5F3EF', '#6D6A65', 4.5, 'el sello «Demostración» sobre la laja', 'claro');
par(R, 'fondo', 'texto', 7, 'filtros pulsados', 'claro');
for (const f of ['fondo', 'superficie']) { par(L, 'texto', f, 7, 'texto', '#lugar'); par(L, 'texto-suave', f, 4.5, 'secundario', '#lugar'); par(L, 'acento-texto', f, 4.5, 'enlaces y foco', '#lugar'); }
par(L, 'sobre-acento', 'acento', 4.5, 'botón', '#lugar');
lit('#ECEEEA', '#1B2023', 7, 'aviso de cookies, mando y visor', 'oscuro'); lit('#E3A68D', '#1B2023', 4.5, 'enlace y foco en lo oscuro', 'oscuro');
lit('#1B2023', '#E3A68D', 4.5, 'botón del aviso de cookies', 'oscuro'); lit('#F2F3F0', '#3B3937', 7, 'botón del mapa', 'oscuro'); lit('#D9DCD8', '#3B3937', 4.5, 'aviso del mapa', 'oscuro');
lit('#D5D9D6', '#0E1011', 4.5, 'pie de foto del visor', 'oscuro');
let mal = 0;
for (const [donde, a, b, ca, cb, min, que, apcaMin] of filas) {
  if (!ca || !cb) { console.log(`  falta --${a} o --${b}`); mal++; continue; }
  const c = contraste(ca, cb), lc = Math.abs(apca(ca, cb)), ok = c >= min && lc >= apcaMin; if (!ok) mal++;
  console.log(`  ${ok ? 'ok ' : 'MAL'} ${c.toFixed(2).padStart(6)} ≥ ${String(min).padEnd(3)} ${donde.padEnd(8)} ${ca} sobre ${cb}  (${que})  APCA Lc ${lc.toFixed(0)}${apcaMin ? ' ≥ ' + apcaMin : ''}`);
}
console.log(`\nEl granate de su web (${R.marca}) como texto sobre la cal (${R.fondo}): WCAG ${contraste(R.marca, R.fondo).toFixed(2)}, APCA Lc ${Math.abs(apca(R.marca, R.fondo)).toFixed(0)}; como fondo de botón con ${R['sobre-acento']}: WCAG ${contraste(R['sobre-acento'], R.marca).toFixed(2)}, APCA Lc ${Math.abs(apca(R['sobre-acento'], R.marca)).toFixed(0)}.`);
console.log(mal ? `\n${mal} parejas por debajo` : '\nTodas las parejas llegan a su mínimo');
process.exitCode = mal ? 1 : 0;
