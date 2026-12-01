// «Alrededor»: rutas REALES desde la casa con OSRM (servidor público, perfil coche). Datos de © colaboradores de
// OpenStreetMap (ODbL). Nada a ojo y nada de las distancias de su web («5 km», «20 minutos», «media hora»).
//   node scripts/distancias-rutas.mjs   → data/distancias.json  (km, minutos, carreteras) y ref/raw/rutas.json (con geometría)
// Los sitios se buscaron en OSM por nombre (Overpass, 2026-12-01) y se fijan aquí por su id; el script vuelve a pedir a
// OSM sus coordenadas y su nombre. La casa: data/lugar-casa.json (Lugar 3D, comprobada sobre el Catastro); si aún no
// existe, data/casa-provisional.json (las coordenadas de su web, sin comprobar). Receta de
// ../valles-del-narcea-bimeda-web/scripts/distancias-rutas.mjs (mismos ids de OSM para los sitios que comparten).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { overpass, ruta, dormir, hav } from './distancias-util.mjs';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const leer = (f) => JSON.parse(fs.readFileSync(path.join(RAIZ, f), 'utf8'));
const L = fs.existsSync(path.join(RAIZ, 'data/lugar-casa.json')) ? leer('data/lugar-casa.json') : null;
const CASA = L ? { lat: L.lat, lon: L.lon, fuente: 'data/lugar-casa.json (Lugar 3D, Catastro ' + L.catastro + ')', provisional: false }
  : { lat: leer('data/casa-provisional.json').lat, lon: leer('data/casa-provisional.json').lon, fuente: 'data/casa-provisional.json (PROVISIONAL: las coordenadas de su web, sin comprobar)', provisional: true };

// grupo: cerca (lo de al lado), concejo, puerto (Leitariegos y Laciana), lejos (para llegar y salir); llegar: solo «Cómo llegar».
const SITIOS = [
  { id: 'magdalena', nombre: 'Ermita de la Magdalena', tipo: 'En Trasmonte de Arriba, en monte abierto', grupo: 'cerca', osm: 'node/13421427367' },
  { id: 'cangas', nombre: 'Cangas del Narcea', tipo: 'La villa: tiendas, médico, gasolinera', grupo: 'concejo', osm: 'node/1996612913' },
  { id: 'corias', nombre: 'Monasterio de Corias', tipo: 'Monasterio de San Juan Bautista, hoy Parador', grupo: 'concejo', osm: 'node/2682093491' },
  { id: 'parque', nombre: 'Parque Natural de las Fuentes del Narcea', tipo: 'La Casa del Parque, en Corias', grupo: 'concejo', osm: 'way/445590859' },
  { id: 'muniellos', nombre: 'Reserva de Muniellos', tipo: 'Centro de recepción, en Tablizas: la entrada', grupo: 'concejo', osm: 'way/412929021' },
  { id: 'leitariegos', nombre: 'Puerto de Leitariegos', tipo: 'El puerto y su estación de esquí', grupo: 'puerto', osm: 'node/705312051' },
  { id: 'degana', nombre: 'Degaña', tipo: 'Pueblo, cabeza del concejo vecino', grupo: 'puerto', osm: 'node/945416619' },
  { id: 'villablino', nombre: 'Villablino', tipo: 'Villa de Laciana, ya en León', grupo: 'puerto', osm: 'node/255433504' },
  { id: 'oviedo', nombre: 'Oviedo', tipo: 'Ciudad', grupo: 'lejos', osm: 'node/493395619' },
  { id: 'aeropuerto', nombre: 'Aeropuerto de Asturias', tipo: 'Aeropuerto', grupo: 'lejos', osm: 'way/35951935' },
  { id: 'leon', nombre: 'León', tipo: 'Ciudad', grupo: 'llegar', osm: 'node/31432063' },
  { id: 'fonsagrada', nombre: 'A Fonsagrada', tipo: 'Villa de Lugo, camino de Galicia', grupo: 'llegar', osm: 'node/828410655' },
];

const ids = { node: new Set(), way: new Set(), relation: new Set() };
for (const s of SITIOS) { const [t, i] = s.osm.split('/'); ids[t].add(i); }
const q = '[out:json][timeout:90];(' + Object.entries(ids).filter(([, v]) => v.size).map(([t, v]) => `${t}(id:${[...v].join(',')});`).join('') + ');out center tags;';
const J = await overpass(q);
const porId = new Map(J.elements.map((e) => [`${e.type}/${e.id}`, e]));
const punto = (e) => (Number.isFinite(e.lat) ? { lat: e.lat, lon: e.lon } : { lat: e.center.lat, lon: e.center.lon });
const nombreOsm = (e) => e.tags && (e.tags['name:es'] || e.tags.name);
const r5 = (v) => Math.round(v * 1e5) / 1e5;
function resumen(j) {
  const r = j.routes[0];
  const carreteras = [];
  for (const leg of r.legs) for (const s of leg.steps) { const ref = (s.ref || '').split(';')[0].trim(); if (ref && s.distance > 400 && !carreteras.includes(ref)) carreteras.push(ref); }
  return { km: +(r.distance / 1000).toFixed(2), minutos: Math.max(1, Math.round(r.duration / 60)), carreteras,
    snap_origen_m: Math.round(j.waypoints[0].distance), snap_destino_m: Math.round(j.waypoints[1].distance),
    geometria: r.geometry.coordinates.map(([lo, la]) => [r5(lo), r5(la)]) };
}
const crudo = { fuente: 'OSRM: router.project-osrm.org (coche); datos de © colaboradores de OpenStreetMap, ODbL', fecha: new Date().toISOString().slice(0, 10), casa: CASA, sitios: {} };
const salida = {
  fuente: crudo.fuente, fecha: crudo.fecha,
  nota: 'Tiempos de OSRM con velocidades teóricas, sin tráfico ni paradas: orientativos.',
  casa: CASA, orden: [], sitios: {}, llegar: {},
};
for (const s of SITIOS) {
  const d = { nombre: s.nombre, tipo: s.tipo, grupo: s.grupo };
  try {
    const e = porId.get(s.osm);
    if (!e) throw new Error('no está en OSM: ' + s.osm);
    const pt = punto(e);
    Object.assign(d, { osm: `${e.type}/${e.id}`, osm_nombre: nombreOsm(e), lat: r5(pt.lat), lon: r5(pt.lon) });
    d.recta_km = +(hav(CASA, d) / 1000).toFixed(2);
    const c = resumen(await ruta(CASA, pt, 'coche'));
    crudo.sitios[s.id] = { ...d, coche: c };
    Object.assign(d, { km: c.km, minutos: c.minutos, carreteras: c.carreteras });
    await dormir(1300);
  } catch (er) { d.error = er.message; }
  if (!d.error) {
    if (s.grupo === 'llegar') salida.llegar[s.id] = d;
    else { salida.sitios[s.id] = d; salida.orden.push(s.id); }
    if (s.id === 'oviedo') salida.llegar.oviedo = d;
  }
  console.log(s.id.padEnd(11), (d.osm || '').padEnd(20), (d.osm_nombre || '').padEnd(40), '|', d.km ?? '-', 'km', d.minutos ?? '-', 'min', (d.carreteras || []).join('>'), d.error || '');
}
fs.mkdirSync(path.join(RAIZ, 'ref/raw'), { recursive: true });
fs.writeFileSync(path.join(RAIZ, 'ref/raw/rutas.json'), JSON.stringify(crudo));
fs.writeFileSync(path.join(RAIZ, 'data/distancias.json'), JSON.stringify(salida, null, 1));
console.log('→ data/distancias.json y ref/raw/rutas.json · casa:', CASA.fuente);
