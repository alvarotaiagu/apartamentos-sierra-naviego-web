// Contraste de la versión B, en las CUATRO paletas de la hora (amanecer, día, atardecer, noche) y en el cielo de la
// portada a TODAS las alturas del sol (de −20° a 70°, cada cuarto de grado, con la misma regla que js/arranque.js para
// elegir texto claro u oscuro). WCAG 2 para el mínimo y APCA para el granate como texto y como fondo de botón.
//   node scripts/paleta.mjs   → sale con 1 si algo no llega
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const B = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const css = fs.readFileSync(path.join(B, 'css/estilos.css'), 'utf8');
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

const filas = [];
const par = (V, a, b, min, que, donde, apcaMin = 0) => filas.push([donde, V[a], V[b], min, que + ` (--${a} / --${b})`, apcaMin]);
const lit = (a, b, min, que, donde, apcaMin = 0) => filas.push([donde, a, b, min, que, apcaMin]);
const PALETAS = { dia: bloque(':root, [data-franja="dia"]'), amanecer: bloque('[data-franja="amanecer"]'), atardecer: bloque('[data-franja="atardecer"]'), noche: bloque('[data-franja="noche"]') };
for (const [n, V] of Object.entries(PALETAS)) {
  for (const f of ['fondo', 'fondo-2', 'superficie']) {
    par(V, 'texto', f, 7, 'texto', n, 75); par(V, 'texto-suave', f, 4.5, 'texto secundario', n, 60);
    par(V, 'acento-texto', f, 4.5, 'el granate (o su derivado claro) como texto y enlaces', n, 60); par(V, 'foco', f, 3, 'foco', n);
    par(V, 'acento', f, 3, 'el botón se distingue del fondo', n); par(V, 'linea-fuerte', f, 3, 'bordes de botones y campos', n);
  }
  par(V, 'texto-suave', 'tenue', 4.5, 'texto sobre lo tenue (día ocupado)', n);
  par(V, 'sobre-acento', 'acento', 4.5, 'botón principal (texto en negrita)', n, n === 'noche' ? 60 : 75); par(V, 'sobre-acento', 'acento-fuerte', 4.5, 'botón al pasar', n, 60);
}
// fijos (pie, aviso de cookies, visor, mando): siempre de noche
for (const [t, f, min, q] of [['#E7ECF4', '#0D1322', 7, 'pie: texto'], ['#D8DEE9', '#0D1322', 7, 'pie: párrafos'], ['#A9B4C8', '#0D1322', 4.5, 'pie: secundario'], ['#EFB39A', '#0D1322', 4.5, 'pie: enlaces'],
  ['#E7ECF4', '#18223A', 7, 'cookies y mando'], ['#EFB39A', '#18223A', 4.5, 'cookies: enlace'], ['#2A1007', '#EFB39A', 4.5, 'cookies: botón'], ['#A9B4C8', '#18223A', 4.5, 'mando: etiqueta'],
  ['#D5D9D6', '#090C14', 4.5, 'visor: pie de foto'], ['#F5F7FB', '#10202C', 7, 'mando de la hora: botón pulsado (cielo claro)'], ['#121D27', '#F5F7FB', 7, 'mando de la hora: botón pulsado (cielo oscuro)']])
  lit(t, f, min, q, 'fijo');

// el cielo de la portada, a todas las alturas del sol
const ventana = { documentElement: { classList: { add() {} }, setAttribute() {}, style: { setProperty() {} } } };
const ctx = { window: {}, document: ventana, location: { search: '', hash: '#x' }, history: {}, URLSearchParams, Intl, Date, Math, String, parseInt };
ctx.window = ctx; ctx.globalThis = ctx;
vm.runInNewContext(fs.readFileSync(path.join(B, 'js/arranque.js'), 'utf8'), ctx);
const L = ctx.Sierra.luz;
const SOBRE = { claro: ['#10202C', '#2C3D4C'], oscuro: ['#F5F7FB', '#E8EDF5'] };
let peor = { c: 99 }, peor2 = { c: 99 }, cambios = 0, antes = null;
for (let alt = -20; alt <= 70; alt += 0.25) {
  const c = L.cielo(alt), osc = L.sobreOscuro(c), [t1, t2] = osc ? SOBRE.oscuro : SOBRE.claro;
  if (antes !== null && antes !== osc) cambios++;
  antes = osc;
  for (const f of L.zonaTexto(c)) {
    const k1 = contraste(t1, f), k2 = contraste(t2, f);
    if (k1 < peor.c) peor = { c: k1, alt, f, t: t1 };
    if (k2 < peor2.c) peor2 = { c: k2, alt, f, t: t2 };
  }
}
let mal = 0;
for (const [donde, a, b, min, que, apcaMin] of filas) {
  if (!a || !b) { console.log('  falta un color:', donde, que); mal++; continue; }
  const k = contraste(a, b), lc = Math.abs(apca(a, b)), ok = k >= min && lc >= apcaMin; if (!ok) mal++;
  console.log(`  ${ok ? 'ok ' : 'MAL'} ${k.toFixed(2).padStart(6)} ≥ ${String(min).padEnd(3)} ${donde.padEnd(9)} ${a} sobre ${b}  ${que}  APCA Lc ${lc.toFixed(0)}${apcaMin ? ' ≥ ' + apcaMin : ''}`);
}
const okC = peor.c >= 4.5, okC2 = peor2.c >= 4.5;
if (!okC) mal++; if (!okC2) mal++;
console.log(`\n  ${okC ? 'ok ' : 'MAL'} cielo de la portada, texto principal: el peor contraste entre −20° y 70° de sol es ${peor.c.toFixed(2)} (${peor.t} sobre ${peor.f}, sol a ${peor.alt}°)`);
console.log(`  ${okC2 ? 'ok ' : 'MAL'} cielo de la portada, texto secundario: el peor es ${peor2.c.toFixed(2)} (${peor2.t} sobre ${peor2.f}, sol a ${peor2.alt}°); el texto cambia de claro a oscuro ${cambios} veces en ese recorrido`);
const D = PALETAS.dia;
console.log(`\nEl granate de su web (${D.acento}) como texto sobre el fondo de día (${D.fondo}): WCAG ${contraste(D.acento, D.fondo).toFixed(2)}, APCA Lc ${Math.abs(apca(D.acento, D.fondo)).toFixed(0)}; como fondo de botón con ${D['sobre-acento']}: WCAG ${contraste(D['sobre-acento'], D.acento).toFixed(2)}, APCA Lc ${Math.abs(apca(D['sobre-acento'], D.acento)).toFixed(0)}.`);
console.log(mal ? `\n${mal} parejas por debajo` : '\nTodas las parejas llegan a su mínimo, en las cuatro horas');
process.exitCode = mal ? 1 : 0;
