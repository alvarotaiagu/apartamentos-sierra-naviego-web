// Contraste de las parejas de color de css/estilos.css (:root): WCAG 2 para el mínimo y APCA para el texto corrido y el
// granate (como texto y como fondo de botón). Receta de ../../scripts/paleta.mjs.   node scripts/paleta.mjs → sale con 1 si algo no llega
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const C = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const css = fs.readFileSync(path.join(C, 'css/estilos.css'), 'utf8');
const i = css.indexOf(':root {');
const R = {};
for (const m of css.slice(i, css.indexOf('}', i)).matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})/g)) R[m[1]] = m[2];
const canal = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255);
const lum = (hex) => { const c = canal(hex).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
export const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
export function apca(texto, fondo) {
  const Y = (hex) => { const [r, g, b] = canal(hex).map((x) => x ** 2.4); let y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b; return y < 0.022 ? y + (0.022 - y) ** 1.414 : y; };
  const t = Y(texto), f = Y(fondo);
  if (Math.abs(f - t) < 0.0005) return 0;
  const lc = f > t ? (f ** 0.56 - t ** 0.57) * 1.14 : (f ** 0.65 - t ** 0.62) * 1.14;
  return Math.abs(lc) < 0.1 ? 0 : (lc > 0 ? lc - 0.027 : lc + 0.027) * 100;
}
const filas = [];
const par = (a, b, min, que, apcaMin = 0) => filas.push([a, b, R[a] || a, R[b] || b, min, que, apcaMin]);
for (const f of ['papel', 'papel-2', 'hoja']) {
  par('tinta', f, 7, 'texto (APCA Lc 75: texto corrido)', 75);
  par('tinta-2', f, 4.5, 'texto secundario y pies de foto', 60);
  par('marca', f, 4.5, 'el granate como texto, enlaces y cifras', 75);
  par('foco', f, 3, 'marcas del foco');
  par('linea-fuerte', f, 3, 'bordes de campos y puntos del sumario (no texto)');
}
par('sobre-marca', 'marca', 4.5, 'botón principal: texto claro sobre el granate', 75);
par('sobre-marca', 'marca-fuerte', 4.5, 'botón al pasar', 75);
par('papel', 'tinta', 7, 'filtro pulsado y botón de línea al pasar', 75);
par('#1E1F21', '#EBD8CF', 7, 'día del rango elegido');
par('#55575B', '#D9D6D0', 4.5, 'día ocupado (sobre la trama, el tono más oscuro)');
par('#5F6164', '#ECEAE5', 4.5, 'día pasado (sobre el fondo de la sección)');
par('noche-texto', 'noche', 7, 'aviso de cookies, mando y visor', 75);
par('noche-suave', 'noche', 4.5, 'secundario en lo oscuro', 60);
par('noche-marca', 'noche', 4.5, 'enlace y foco en lo oscuro');
par('noche', 'noche-marca', 4.5, 'botón del aviso de cookies');
let mal = 0;
for (const [a, b, ca, cb, min, que, apcaMin] of filas) {
  if (!/^#/.test(ca) || !/^#/.test(cb)) { console.log(`  falta --${a} o --${b}`); mal++; continue; }
  const c = contraste(ca, cb), lc = Math.abs(apca(ca, cb)), ok = c >= min && lc >= apcaMin; if (!ok) mal++;
  console.log(`  ${ok ? 'ok ' : 'MAL'} ${c.toFixed(2).padStart(6)} ≥ ${String(min).padEnd(3)} ${ca} sobre ${cb}  (${que})  APCA Lc ${lc.toFixed(0)}${apcaMin ? ' ≥ ' + apcaMin : ''}`);
}
console.log(`\nEl granate de su web (${R.marca}) como texto sobre el papel (${R.papel}): WCAG ${contraste(R.marca, R.papel).toFixed(2)}, APCA Lc ${Math.abs(apca(R.marca, R.papel)).toFixed(0)}; como fondo de botón con ${R['sobre-marca']}: WCAG ${contraste(R['sobre-marca'], R.marca).toFixed(2)}, APCA Lc ${Math.abs(apca(R['sobre-marca'], R.marca)).toFixed(0)}.`);
console.log(mal ? `\n${mal} parejas por debajo` : `\nTodas las parejas llegan a su mínimo (${filas.length})`);
process.exitCode = mal ? 1 : 0;
