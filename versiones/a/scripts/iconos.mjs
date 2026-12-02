// Iconos de la versión A: Phosphor Icons (MIT). Los de contenido (servicios, cifras, lugares) en «duotone», con su
// capa de relleno suave: es el detalle que pide el encargo para las fichas. Los de interfaz (flechas, cerrar), en
// «regular». Una sola familia. Se bajan de unpkg una vez a ref/phosphor/ (ignorado por git) y se montan en un sprite
// en línea (partes/iconos.html).   node scripts/iconos.mjs   (desde versiones/a/)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = path.join(RAIZ, 'ref/phosphor');
fs.mkdirSync(CACHE, { recursive: true });
const DUO = {
  cocina: 'cooking-pot', ropero: 'coat-hanger', tele: 'television', aseo: 'hand-soap', calefaccion: 'thermometer-simple',
  wifi: 'wifi-high', jardin: 'tree', infantil: 'baby-carriage', coche: 'car-simple', lavadora: 'washing-machine',
  panera: 'barn', cama: 'bed', banera: 'bathtub', ducha: 'shower', personas: 'users', superficie: 'ruler',
  velux: 'sun-horizon', avellano: 'tree-evergreen', puerta: 'door', valle: 'mountains', molino: 'fish', iglesia: 'church',
  ruta: 'path', reloj: 'clock', subida: 'trend-up', altura: 'arrows-vertical', tel: 'phone', whatsapp: 'whatsapp-logo',
  correo: 'envelope-simple', mapa: 'map-trifold', pin: 'map-pin', info: 'info', cubo: 'cube', coche2: 'steering-wheel',
};
const REG = { fuera: 'arrow-up-right', cerrar: 'x', izquierda: 'caret-left', derecha: 'caret-right', copiar: 'copy', abajo: 'arrow-down', flecha: 'arrow-right' };
const UA = 'maqueta-web-local/1.0 (prueba de maqueta sin publicar)';
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
async function svg(n, peso) {
  const f = path.join(CACHE, `${n}-${peso}.svg`);
  if (fs.existsSync(f)) return fs.readFileSync(f, 'utf8');
  const nombre = peso === 'regular' ? n : `${n}-${peso}`;
  const r = await fetch(`https://unpkg.com/@phosphor-icons/core@2.1.1/assets/${peso}/${nombre}.svg`, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
  await dormir(120);
  if (!r.ok) return null;
  const t = await r.text();
  if (!t.includes('<svg')) return null;
  fs.writeFileSync(f, t);
  return t;
}
let sprite = '<!-- Iconos: Phosphor Icons «duotone» y «regular» (MIT, phosphoricons.com). Sprite generado por scripts/iconos.mjs: no editar a mano. -->\n<svg class="sprite" width="0" height="0" aria-hidden="true" focusable="false">\n';
let n = 0;
for (const [lista, peso] of [[DUO, 'duotone'], [REG, 'regular']]) {
  for (const [nombre, ph] of Object.entries(lista)) {
    const t = await svg(ph, peso);
    if (!t) { console.warn('  SIN ICONO:', nombre, ph, peso); continue; }
    const dentro = t.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<rect width="256" height="256" fill="none"\/>/g, '')
      .replace(/opacity="0\.2"/g, 'class="ico-capa"').trim();
    sprite += `<symbol id="i-${nombre}" viewBox="0 0 256 256">${dentro}</symbol>\n`;
    n++;
  }
}
sprite += '</svg>\n';
fs.writeFileSync(path.join(RAIZ, 'partes/iconos.html'), sprite);
console.log(n + ' iconos → partes/iconos.html', (sprite.length / 1024).toFixed(0) + ' KB');
