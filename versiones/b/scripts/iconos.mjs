// Iconos de la versión B: Phosphor Icons (licencia MIT), peso «duotone» (dos tonos: el trazo y un relleno suave, para
// que los iconos de la ficha tengan detalle). Se bajan de unpkg UNA vez a ref/raw/phosphor-duotone/ y se montan en un
// sprite en línea (partes/iconos.html). Un solo peso y una sola familia en toda la versión.
//   node scripts/iconos.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const B = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = path.join(B, 'ref/raw/phosphor-duotone');
fs.mkdirSync(CACHE, { recursive: true });
const ICONOS = {
  cocina: ['cooking-pot'], ropero: ['coat-hanger'], tele: ['television'], aseo: ['hand-soap'], calefaccion: ['thermometer-simple'],
  wifi: ['wifi-high'], jardin: ['tree'], infantil: ['baby-carriage'], coche: ['car-simple'], lavadora: ['washing-machine'],
  panera: ['barn'], cama: ['bed'], banera: ['bathtub'], ducha: ['shower'], personas: ['users'], superficie: ['ruler'],
  tel: ['phone'], whatsapp: ['whatsapp-logo'], correo: ['envelope-simple'], mapa: ['map-trifold'], pin: ['map-pin'],
  fuera: ['arrow-up-right'], info: ['info'], cerrar: ['x'], izquierda: ['caret-left'], derecha: ['caret-right'],
  copiar: ['copy'], sol: ['sun'], luna: ['moon-stars'], amanecer: ['sun-horizon'], reloj: ['clock'], ruta: ['path'], monte: ['mountains'],
};
const UA = 'maqueta-web-local/1.0 (prueba de maqueta sin publicar)';
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
async function svg(n) {
  const f = path.join(CACHE, n + '-duotone.svg');
  if (fs.existsSync(f)) return fs.readFileSync(f, 'utf8');
  const r = await fetch(`https://unpkg.com/@phosphor-icons/core@2.1.1/assets/duotone/${n}-duotone.svg`, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
  await dormir(150);
  if (!r.ok) return null;
  const t = await r.text();
  if (!t.includes('<svg')) return null;
  fs.writeFileSync(f, t);
  return t;
}
let sprite = '<!-- Iconos: Phosphor Icons «duotone» (MIT, phosphoricons.com). Sprite generado por scripts/iconos.mjs: no editar a mano. -->\n<svg class="sprite" width="0" height="0" aria-hidden="true" focusable="false">\n';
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
fs.writeFileSync(path.join(B, 'partes/iconos.html'), sprite);
console.log(n + ' iconos → partes/iconos.html', (sprite.length / 1024).toFixed(0) + ' KB');
