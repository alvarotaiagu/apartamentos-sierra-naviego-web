// Iconos: Phosphor Icons, peso «light» (licencia MIT). Un solo peso y una sola familia. Sprite en línea → partes/iconos.html
//   node scripts/iconos.mjs   (desde versiones/c; lee primero la caché de la raíz, ../../ref/raw/phosphor, sin tocarla)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const C = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CACHE_RAIZ = path.join(C, '../../ref/raw/phosphor');
const CACHE = path.join(C, 'ref/phosphor');
fs.mkdirSync(CACHE, { recursive: true });
fs.mkdirSync(path.join(C, 'partes'), { recursive: true });
const ICONOS = {
  panera: ['barn'], jardin: ['tree'], infantil: ['baby-carriage'], coche: ['car-simple'], lavadora: ['washing-machine'],
  cocina: ['cooking-pot'], calefaccion: ['thermometer-simple'], wifi: ['wifi-high'], tele: ['television'], ropero: ['coat-hanger'], aseo: ['hand-soap'],
  tel: ['phone'], whatsapp: ['whatsapp-logo'], correo: ['envelope-simple'], mapa: ['map-trifold'], fuera: ['arrow-up-right'],
  izquierda: ['caret-left'], derecha: ['caret-right'], cerrar: ['x'], copiar: ['copy'], info: ['info'],
};
const UA = 'maqueta-web-local/1.0 (prueba de maqueta sin publicar)';
async function svg(n) {
  for (const dir of [CACHE_RAIZ, CACHE]) { const f = path.join(dir, n + '-light.svg'); if (fs.existsSync(f)) return fs.readFileSync(f, 'utf8'); }
  const r = await fetch(`https://unpkg.com/@phosphor-icons/core@2.1.1/assets/light/${n}-light.svg`, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
  if (!r.ok) return null;
  const t = await r.text();
  if (!t.includes('<svg')) return null;
  fs.writeFileSync(path.join(CACHE, n + '-light.svg'), t);
  return t;
}
let sprite = '<!-- Iconos: Phosphor Icons «light» (MIT, phosphoricons.com). Generado por scripts/iconos.mjs: no editar a mano. -->\n<svg class="sprite" width="0" height="0" aria-hidden="true" focusable="false">\n';
let n = 0;
for (const [nombre, candidatos] of Object.entries(ICONOS)) {
  let hecho = false;
  for (const c of candidatos) {
    const t = await svg(c);
    if (!t) continue;
    const dentro = t.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<rect width="256" height="256" fill="none"\/>/g, '').trim();
    sprite += `<symbol id="i-${nombre}" viewBox="0 0 256 256">${dentro}</symbol>\n`;
    hecho = true; n++; break;
  }
  if (!hecho) console.warn('  SIN ICONO:', nombre, candidatos);
}
sprite += '</svg>\n';
fs.writeFileSync(path.join(C, 'partes/iconos.html'), sprite);
console.log(n + ' iconos → partes/iconos.html', (sprite.length / 1024).toFixed(1) + ' KB');
