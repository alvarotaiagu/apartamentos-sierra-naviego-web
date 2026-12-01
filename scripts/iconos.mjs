// Iconos (copia del de ../valles-del-narcea-bimeda-web): Phosphor Icons, peso «light» (licencia MIT), bajados de unpkg una vez a ref/raw/phosphor/ y montados en un
// sprite en línea (partes/iconos.html). Un solo peso y una sola familia en toda la web.
//   node scripts/iconos.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = path.join(RAIZ, 'ref/raw/phosphor');
fs.mkdirSync(CACHE, { recursive: true });
// nombre en la web → nombre en Phosphor (con alternativas por si alguno no existe en esta versión)
const ICONOS = {
  cocina: ['cooking-pot'], ropero: ['coat-hanger'], tele: ['television'], aseo: ['hand-soap'], calefaccion: ['thermometer-simple'],
  wifi: ['wifi-high'], jardin: ['tree'], infantil: ['baby-carriage', 'smiley'], coche: ['car-simple'], lavadora: ['washing-machine'],
  panera: ['barn', 'warehouse'], cama: ['bed'], banera: ['bathtub'], ducha: ['shower'], personas: ['users'], superficie: ['ruler'],
  tel: ['phone'], whatsapp: ['whatsapp-logo'], correo: ['envelope-simple'], mapa: ['map-trifold'], pin: ['map-pin'], flecha: ['arrow-right'],
  fuera: ['arrow-up-right'], info: ['info'], calendario: ['calendar-blank'], reloj: ['clock'], ok: ['check'], cerrar: ['x'], ampliar: ['arrows-out-simple'],
  ruta: ['path'], copiar: ['copy'], brujula: ['compass'], izquierda: ['caret-left'], derecha: ['caret-right'],
};
const UA = 'maqueta-web-local/1.0 (prueba de maqueta sin publicar)';
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
async function svg(n) {
  const f = path.join(CACHE, n + '-light.svg');
  if (fs.existsSync(f)) return fs.readFileSync(f, 'utf8');
  const r = await fetch(`https://unpkg.com/@phosphor-icons/core@2.1.1/assets/light/${n}-light.svg`, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
  await dormir(150);
  if (!r.ok) return null;
  const t = await r.text();
  if (!t.includes('<svg')) return null;
  fs.writeFileSync(f, t);
  return t;
}
let sprite = '<!-- Iconos: Phosphor Icons «light» (MIT, phosphoricons.com). Sprite generado por scripts/iconos.mjs: no editar a mano. -->\n<svg class="sprite" width="0" height="0" aria-hidden="true" focusable="false">\n';
const usados = {};
for (const [nombre, candidatos] of Object.entries(ICONOS)) {
  let hecho = false;
  for (const c of candidatos) {
    const t = await svg(c);
    if (!t) continue;
    const dentro = t.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<rect width="256" height="256" fill="none"\/>/g, '').replace(/\s+fill="none"/g, ' fill="none"').trim();
    sprite += `<symbol id="i-${nombre}" viewBox="0 0 256 256">${dentro}</symbol>\n`;
    usados[nombre] = c; hecho = true; break;
  }
  if (!hecho) console.warn('  SIN ICONO:', nombre, candidatos);
}
sprite += '</svg>\n';
fs.writeFileSync(path.join(RAIZ, 'partes/iconos.html'), sprite);
console.log(Object.keys(usados).length + ' iconos → partes/iconos.html', (sprite.length / 1024).toFixed(0) + ' KB');
