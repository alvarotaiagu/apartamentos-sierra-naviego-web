# «La vuelta por Villajur» · datos del 3D de Apartamentos Sierra (Palacio de Naviego). Utillaje de Valles del Narcea,
# La Portiella y Camín de Muniellos (alturas en PNG, ortofotos por bloques, Catastro en volúmenes); lo propio: la
# cámara que camina a ras de suelo, los árboles sacados de la ortofoto y la casa con su panera.
# Antes: python -I -X utf8 scripts/lugar-casa.py y scripts/lugar-ruta.py (data/lugar-casa.json y data/lugar-ruta.json).
# Salida: img/lugar/ (alturas en PNG, ortofotos en WebP, el plano del plan B) y data/lugar-escena.json (la escena).
#
# Coordenadas locales en metros desde el centro de la planta de la casa (data/lugar-casa.json): x al este, z al sur,
# y = altura del MDT sobre el nivel del mar, A ESCALA REAL. Alturas en PNG RGB: (R*256 + G) / 10 − 100 = metros.
#
# Uso: python -I -X utf8 scripts/lugar-datos.py
import json, math, runpy, time, pathlib
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

C = runpy.run_path(str(pathlib.Path(__file__).with_name('lugar-comun.py')))
R, CACHE, DATA, bajar, altura_geo = C['R'], C['CACHE'], C['DATA'], C['bajar'], C['altura_geo']
OUT = R / 'img' / 'lugar'; OUT.mkdir(parents=True, exist_ok=True)
RUTA_J = json.loads((DATA / 'lugar-ruta.json').read_text(encoding='utf-8'))
CASA_J = json.loads((DATA / 'lugar-casa.json').read_text(encoding='utf-8'))
CASA = (CASA_J['lat'], CASA_J['lon'])
RC_CASA = CASA_J['catastro']
KX = 111320 * math.cos(math.radians(CASA[0])); KZ = 110950
def loc(lat, lon): return ((np.asarray(lon, np.float64) - CASA[1]) * KX, (CASA[0] - np.asarray(lat, np.float64)) * KZ)
def geo(x, z): return (CASA[0] - np.asarray(z, np.float64) / KZ, CASA[1] + np.asarray(x, np.float64) / KX)
rng = np.random.default_rng(7)


def alt_xz(x, z):
    x = np.asarray(x, np.float64); z = np.asarray(z, np.float64)
    la, lo = geo(x, z)
    return altura_geo(la, lo).reshape(x.shape)


def png_alturas(h, nombre, paso=0.1):
    h = np.round(h / paso) * paso
    v = np.clip(np.round((h + 100.0) * 10), 0, 65535).astype(np.uint16)
    rgb = np.stack([(v >> 8).astype(np.uint8), (v & 255).astype(np.uint8), np.zeros_like(v, np.uint8)], -1)
    Image.fromarray(rgb, 'RGB').save(OUT / nombre, optimize=True)


def rejilla(x0, x1, z0, z1, paso):
    xs = np.linspace(x0, x1, int(round((x1 - x0) / paso)) + 1); zs = np.linspace(z0, z1, int(round((z1 - z0) / paso)) + 1)
    return np.meshgrid(xs, zs)


# ------------------------------------------------------------------ la vuelta en metros locales y las cajas
RU = np.array(RUTA_J['ruta'])                                   # lon, lat, cota, m
rx, rz = loc(RU[:, 1], RU[:, 0]); rm = RU[:, 3]; LARGO = float(rm[-1])
paso500 = lambda v, f: float(f(v / 500.0) * 500.0)
CX0, CX1 = paso500(rx.min() - 300, math.floor), paso500(rx.max() + 300, math.ceil)
CZ0, CZ1 = paso500(rz.min() - 300, math.floor), paso500(rz.max() + 300, math.ceil)
VX0, VX1, VZ0, VZ1 = CX0 - 3000, CX1 + 3000, CZ0 - 3000, CZ1 + 3000          # el valle: 3 km más por cada lado (múltiplos de 500)
LX0, LX1, LZ0, LZ1 = VX0 - 16000, VX1 + 16000, VZ0 - 16000, VZ1 + 16000      # lejos: las sierras del fondo (MDT25)
print(f'vuelta: {LARGO:.0f} m · cerca {CX1 - CX0:.0f} × {CZ1 - CZ0:.0f} m · valle {VX1 - VX0:.0f} × {VZ1 - VZ0:.0f} m')
(N_, O_), (S_, E_) = geo(VX0, VZ0), geo(VX1, VZ1)
assert C['CAJA']['S'] < float(S_) and float(N_) < C['CAJA']['N'] and C['CAJA']['O'] < float(O_) and float(E_) < C['CAJA']['E'], 'el valle se sale de la caja del MDT05'

# ------------------------------------------------------------------ alturas
rasters = {}


def raster(nombre, x0, x1, z0, z1, paso, prec=0.1, suav=0):
    Xg, Zg = rejilla(x0, x1, z0, z1, paso)
    h = alt_xz(Xg, Zg)
    if suav: h = ndimage.gaussian_filter(h, suav)
    assert not np.isnan(h).any(), 'huecos en el MDT de ' + nombre
    archivo = f'alturas-{nombre}.png'
    png_alturas(h, archivo, prec)
    rasters[nombre] = {'x0': x0, 'z0': z0, 'x1': x1, 'z1': z1, 'w': Xg.shape[1], 'h': Xg.shape[0], 'archivo': archivo, 'paso': paso}
    print(f'alturas {nombre}: {Xg.shape[1]} × {Xg.shape[0]} a {paso} m · {h.min():.0f}–{h.max():.0f} m · {(OUT / archivo).stat().st_size // 1024} KB')
    return h


HC = raster('cerca', CX0, CX1, CZ0, CZ1, 2.0)
raster('cerca4', CX0, CX1, CZ0, CZ1, 4.0, suav=0.3)
raster('valle', VX0, VX1, VZ0, VZ1, 20.0)
raster('valle40', VX0, VX1, VZ0, VZ1, 40.0, suav=0.4)
raster('lejos', LX0, LX1, LZ0, LZ1, 250.0, 0.5, suav=0.6)
a = int(math.floor((VX0 - LX0) / 250)) + 1; b = int(math.ceil((VX1 - LX0) / 250)) - 1
c = int(math.floor((VZ0 - LZ0) / 250)) + 1; d = int(math.ceil((VZ1 - LZ0) / 250)) - 1
rasters['lejos']['hueco'] = [a, c, b, d]

# la altura como la verá el navegador (bilineal en la rejilla de 2 m de 'cerca'; fuera, la del MDT)
hc_f = lambda x, z: ndimage.map_coordinates(HC, [(np.asarray(z) - CZ0) / 2.0, (np.asarray(x) - CX0) / 2.0], order=1, mode='nearest')


def H(x, z):
    escalar = np.ndim(x) == 0
    x = np.atleast_1d(np.asarray(x, np.float64)); z = np.atleast_1d(np.asarray(z, np.float64))
    dentro = (x > CX0) & (x < CX1) & (z > CZ0) & (z < CZ1)
    out = np.empty(x.shape)
    if dentro.any(): out[dentro] = hc_f(x[dentro], z[dentro])
    if (~dentro).any(): out[~dentro] = alt_xz(x[~dentro], z[~dentro])
    return float(out[0]) if escalar else out


# ------------------------------------------------------------------ ortofotos (WMTS del PNOA, teselas en caché)
def tesela(zoom, cc, rr):
    f = CACHE / f'wmts{zoom}' / f'{cc}-{rr}.jpg'
    if f.exists() and f.stat().st_size > 300:
        return f
    f.parent.mkdir(exist_ok=True)
    url = ('https://www.ign.es/wmts/pnoa-ma?layer=OI.OrthoimageCoverage&style=default&tilematrixset=GoogleMapsCompatible'
           f'&Service=WMTS&Request=GetTile&Version=1.0.0&Format=image/jpeg&TileMatrix={zoom}&TileCol={cc}&TileRow={rr}')
    bajar(url, f, minimo=300, espera=1)
    return f


def wmts_caja(x0, x1, z0, z1, zoom, W, Hh, nombre):
    f = CACHE / (nombre + '.png')
    if f.exists():
        return Image.open(f).convert('RGB')
    (N, O), (S, E) = geo(x0, z0), geo(x1, z1)
    n = 2 ** zoom
    tx = lambda lon: (np.asarray(lon, np.float64) + 180) / 360 * n
    ty = lambda lat: (1 - np.arcsinh(np.tan(np.radians(np.asarray(lat, np.float64)))) / np.pi) / 2 * n
    tx0, tx1, ty0, ty1 = float(tx(O)), float(tx(E)), float(ty(N)), float(ty(S))
    cols = range(int(tx0), int(tx1) + 1); filas = range(int(ty0), int(ty1) + 1)
    pares = [(cc, rr) for cc in cols for rr in filas]
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(lambda p: tesela(zoom, *p), pares))
    lienzo = Image.new('RGB', (len(cols) * 256, len(filas) * 256))
    for i, cc in enumerate(cols):
        for j, rr in enumerate(filas):
            lienzo.paste(Image.open(tesela(zoom, cc, rr)).convert('RGB'), (i * 256, j * 256))
    A = np.asarray(lienzo, np.float32)
    W2, H2 = W * 2, Hh * 2
    lat = float(N) - (np.arange(H2) + 0.5) / H2 * (float(N) - float(S)); lon = float(O) + (np.arange(W2) + 0.5) / W2 * (float(E) - float(O))
    py = (ty(lat) - int(ty0)) * 256 - 0.5; px = (tx(lon) - int(tx0)) * 256 - 0.5
    PY, PX = np.meshgrid(py, px, indexing='ij')
    out = np.stack([ndimage.map_coordinates(A[..., k], [PY, PX], order=1, mode='nearest') for k in range(3)], -1)
    im = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).resize((W, Hh), Image.LANCZOS)
    im.save(f); print('ortofoto', nombre, im.size, len(pares), 'teselas z' + str(zoom)); return im


def webp(im, nombre, q):
    im.save(OUT / nombre, quality=q, method=6)
    return (OUT / nombre).stat().st_size


orto = {}
base = wmts_caja(VX0, VX1, VZ0, VZ1, 15, 2048, int(round(2048 * (VZ1 - VZ0) / (VX1 - VX0))), 'pnoa-valle-z15')
webp(base, 'orto-valle-2048.webp', 64); webp(base.resize((1024, base.height // 2), Image.LANCZOS), 'orto-valle-1024.webp', 66)
orto['valle'] = {'x0': VX0, 'z0': VZ0, 'x1': VX1, 'z1': VZ1, 'archivos': {'alta': 'orto-valle-2048.webp', 'baja': 'orto-valle-1024.webp'}}
lej = wmts_caja(LX0, LX1, LZ0, LZ1, 11, 768, int(round(768 * (LZ1 - LZ0) / (LX1 - LX0))), 'pnoa-lejos-z11')
la_ = np.asarray(lej, np.float32); ba_ = np.asarray(base, np.float32)
la_ = (la_ - la_.reshape(-1, 3).mean(0)) / (la_.reshape(-1, 3).std(0) + 1e-3) * ba_.reshape(-1, 3).std(0) + ba_.reshape(-1, 3).mean(0)
g_ = la_.mean(-1, keepdims=True); la_ = g_ + (la_ - g_) * 0.8
webp(Image.fromarray(np.clip(la_, 0, 255).astype(np.uint8)), 'orto-lejos.webp', 64)
orto['lejos'] = {'x0': LX0, 'z0': LZ0, 'x1': LX1, 'z1': LZ1, 'archivo': 'orto-lejos.webp'}

# la ortofoto de cerca: toda la caja «cerca» a z19 (≈ 0,25 m/px), en memoria; luego se trocea en bloques de 250 m
CW_PX = 4                                                       # píxeles por metro del mosaico de trabajo
mos = wmts_caja(CX0, CX1, CZ0, CZ1, 19, int((CX1 - CX0) * CW_PX), int((CZ1 - CZ0) * CW_PX), 'pnoa-cerca-z19')
MOS = np.asarray(mos, np.float32)
a_px = lambda x, z: ((np.asarray(x) - CX0) * CW_PX, (np.asarray(z) - CZ0) * CW_PX)


# ------------------------------------------------------------------ Catastro: los edificios de la caja «cerca»
def volumenes(bp, excluir):
    out = []
    for bq in bp:
        if not bq['anillos']: continue
        pts = [tuple(float(t) for t in loc(la, lo)) for la, lo in bq['anillos'][0]]
        if pts[0] == pts[-1]: pts = pts[:-1]
        cx, cz = np.mean(pts, 0)
        if not (CX0 + 5 < cx < CX1 - 5 and CZ0 + 5 < cz < CZ1 - 5) or bq['id'].startswith(excluir) or C['area'](pts) < 5: continue
        suelo = H(np.array([p[0] for p in pts]), np.array([p[1] for p in pts]))
        out.append({'id': bq['id'], 'pisos': bq['pisos'] or 1, 'anillo': [[round(x, 2), round(z, 2)] for x, z in pts],
                    'rect': {k: float(v) for k, v in C['rect_orientado'](pts).items()},
                    'suelo': round(float(suelo.min()), 2), 'sueloMax': round(float(suelo.max()), 2), 'area': round(C['area'](pts), 1)})
    return out


(Nb, Ob), (Sb, Eb) = geo(CX0, CZ0), geo(CX1, CZ1)
bp = C['poligonos'](C['wfs_bu']('BU:BuildingPart', round(float(Sb), 5), round(float(Ob), 5), round(float(Nb), 5), round(float(Eb), 5), 'bp-cerca.xml'))
edificios = volumenes(bp, RC_CASA)
print('Catastro: partes de edificio en la caja «cerca»:', len(edificios))


def color_tejado(pts):
    mk = Image.new('L', mos.size, 0)
    ImageDraw.Draw(mk).polygon([tuple(map(float, a_px(x, z - 0.8))) for x, z in pts], fill=255)
    mkA = ndimage.binary_erosion(np.asarray(mk) > 0, iterations=6)
    col = np.median(MOS[mkA], 0) if mkA.sum() > 60 else np.array([96, 97, 98], np.float32)
    return '#%02x%02x%02x' % tuple(int(v) for v in np.clip(col, 0, 255))


for e in edificios: e['tejado'] = color_tejado(e['anillo'])
# la iglesia y el molino: la parte del Catastro que cae en el edificio de OSM (para darles su material y su rótulo)
EDOSM = RUTA_J['edificios']
for clave in ('iglesia', 'molino'):
    pl = np.array(EDOSM[clave]['planta']); qx, qz = loc(pl[:, 1], pl[:, 0]); ocx, ocz = float(qx.mean()), float(qz.mean())
    cand = sorted(edificios, key=lambda e: math.hypot(np.mean([p[0] for p in e['anillo']]) - ocx, np.mean([p[1] for p in e['anillo']]) - ocz))
    e = cand[0]; dd = math.hypot(np.mean([p[0] for p in e['anillo']]) - ocx, np.mean([p[1] for p in e['anillo']]) - ocz)
    if dd < 6:
        e['tipo'] = clave; print(f'  {clave}: parte del Catastro {e["id"]} a {dd:.1f} m del edificio de OSM ({e["area"]} m², {e["pisos"]} pl.)')
    else:
        # no está en el Catastro: se usa la planta de OSM
        pts = list(zip(qx.tolist(), qz.tolist()))
        if pts[0] == pts[-1]: pts = pts[:-1]
        suelo = H(np.array([p[0] for p in pts]), np.array([p[1] for p in pts]))
        edificios.append({'id': EDOSM[clave]['osm'], 'pisos': 1, 'anillo': [[round(x, 2), round(z, 2)] for x, z in pts], 'rect': {k: float(v) for k, v in C['rect_orientado'](pts).items()},
                          'suelo': round(float(suelo.min()), 2), 'sueloMax': round(float(suelo.max()), 2), 'area': round(C['area'](pts), 1), 'tipo': clave, 'tejado': color_tejado(pts)})
        print(f'  {clave}: no hay parte del Catastro a menos de 6 m ({dd:.0f} m); se usa la planta de OSM')

# ------------------------------------------------------------------ la casa: partes del Catastro, bloques y panera
PARTES = CASA_J['edificio']['partes']
pt = {p['id']: p for p in PARTES}
p2 = [tuple(q) for q in pt['part2']['planta']]
# La planta (data/lugar-casa.json, partes del Catastro) es: un bloque grande de 19 × 13 m con la cumbrera NE–SO (part5 y
# casi todo part2: el tejado grande de la ortofoto), el ala del sureste de 11 × 5 m que sigue la línea de la fachada
# suroeste (el resto de part2: el tejado bajo) y una franja de 3 m adosada al suroeste (part1, part3 y part4).
#   principal: esquinas (−11,08, −0,36), (1,85, −14,57), (11,36, −5,91) y (−1,49, 8,29) de part2
#   ala:       (−1,49, 8,29), (6,73, 15,83), (10,14, 12,06) y (2,98, 5,52) de part2
esq = lambda *v: [q for q in p2 if any(abs(q[0] - w[0]) < 0.02 and abs(q[1] - w[1]) < 0.02 for w in v)]
v_main = esq((-11.08, -0.36), (1.85, -14.57), (11.36, -5.91), (-1.49, 8.29))
v_ala = esq((-1.49, 8.29), (6.73, 15.83), (10.14, 12.06), (2.98, 5.52))
assert len(v_main) == 4 and len(v_ala) == 4, 'la planta del Catastro ha cambiado: revisar los bloques de la casa'
v_alp = [tuple(q) for k in ('part1', 'part3', 'part4') for q in pt[k]['planta']]
BLOQUES = {'principal': C['rect_orientado'](v_main), 'ala': C['rect_orientado'](v_ala), 'alpendre': C['rect_orientado'](v_alp)}
for k, r in BLOQUES.items(): print(f"  casa, bloque {k}: {r['lu']:.1f} × {r['lv']:.1f} m, centro ({r['cx']:.1f}, {r['cz']:.1f}), ángulo {math.degrees(r['ang']):.0f}°")
casa_partes = []
for p in PARTES:
    pts = p['planta']; suelo = H(np.array([q[0] for q in pts]), np.array([q[1] for q in pts]))
    casa_partes.append({'id': p['id'], 'pisos': p['plantas'], 'anillo': pts, 'suelo': round(float(suelo.min()), 2), 'sueloMax': round(float(suelo.max()), 2), 'm2': p['m2']})
# la panera: construcción de tejado a cuatro aguas al este de la planta, fuera de la parcela del Catastro (ortofoto z19,
# medida a ojo en ref/raw/lugar-casa-orto.png); el cuerpo, alineado con la casa
PANERA = {'x': 16.4, 'z': 1.9, 'ang': BLOQUES['principal']['ang'], 'largo': 6.0, 'fondo': 4.6}
PANERA['suelo'] = round(float(H(PANERA['x'], PANERA['z'])), 2)
# el césped (ortofoto: rectángulo verde cercado al sureste, con algo redondo y blanco: ¿la zona infantil?)
CESPED = {'x': 24.8, 'z': 12.5}
suelo_casa = H(np.array([q[0] for p in PARTES for q in p['planta']]), np.array([q[1] for p in PARTES for q in p['planta']]))
casa = {'partes': casa_partes, 'bloques': {k: {kk: round(vv, 3) for kk, vv in r.items()} for k, r in BLOQUES.items()},
        'panera': PANERA, 'cesped': {**CESPED, 'y': round(float(H(CESPED['x'], CESPED['z'])), 2)},
        'suelo': round(float(suelo_casa.min()), 2), 'sueloMax': round(float(suelo_casa.max()), 2), 'catastro': RC_CASA}
print(f"  suelo bajo la casa: {casa['suelo']}–{casa['sueloMax']} m · panera en {PANERA['suelo']} m")

# ------------------------------------------------------------------ los árboles, de la ortofoto (copas oscuras y con textura)
# Ni el MDT ni la ortofoto dan la altura de los árboles: aquí salen las copas (dónde y de qué tamaño) y la altura es
# aproximada (≈ 2,4 veces el radio de la copa + 3 m). Se dibujan con el color de su copa en la foto de verano; el JS los
# tiñe según la estación de hoy.
lum = MOS.mean(-1); Rr, Gg, Bb = MOS[..., 0], MOS[..., 1], MOS[..., 2]
lum_s = ndimage.uniform_filter(lum, 5); var = ndimage.uniform_filter(lum ** 2, 5) - lum_s ** 2
verde = (Gg >= Rr * 0.98) & (Gg >= Bb * 1.02)
oscuro = ndimage.uniform_filter(lum, 9) < 92
textura = np.sqrt(np.maximum(var, 0)) > 11
copa = verde & (oscuro | (textura & (ndimage.uniform_filter(lum, 9) < 120)))
copa = ndimage.binary_opening(copa, iterations=2); copa = ndimage.binary_closing(copa, iterations=3)
# fuera: edificios (y un margen), el camino (3 m a cada lado) y el río no se tocan
quita = Image.new('L', mos.size, 0); dq = ImageDraw.Draw(quita)
for e in edificios + casa_partes:
    dq.polygon([tuple(map(float, a_px(x, z))) for x, z in e['anillo']], fill=255)
pr = [tuple(map(float, a_px(x, z))) for x, z in zip(rx, rz)]
dq.line(pr, fill=255, width=int(6 * CW_PX))
pan_px = a_px(PANERA['x'], PANERA['z']); dq.ellipse([pan_px[0] - 6 * CW_PX, pan_px[1] - 6 * CW_PX, pan_px[0] + 6 * CW_PX, pan_px[1] + 6 * CW_PX], fill=255)
quita = ndimage.binary_dilation(np.asarray(quita) > 0, iterations=2 * CW_PX)
copa &= ~quita
dt = ndimage.distance_transform_edt(copa) / CW_PX                       # metros al borde de la copa
# centros: una malla temblada de ~5 m dentro de la máscara (el bosque), y los máximos locales (árboles sueltos)
pasoA = 5.2
gx, gz = np.meshgrid(np.arange(CX0 + 2, CX1 - 2, pasoA), np.arange(CZ0 + 2, CZ1 - 2, pasoA))
gx = gx + rng.uniform(-1.8, 1.8, gx.shape); gz = gz + rng.uniform(-1.8, 1.8, gz.shape)
ix = np.clip(((gx - CX0) * CW_PX).astype(int), 0, copa.shape[1] - 1); iz = np.clip(((gz - CZ0) * CW_PX).astype(int), 0, copa.shape[0] - 1)
ok = copa[iz, ix] & (dt[iz, ix] > 1.2)
ax, az = gx[ok], gz[ok]
mx_ = (dt == ndimage.maximum_filter(dt, size=int(7 * CW_PX))) & (dt > 1.4) & (dt < 4.5)
sz, sx = np.nonzero(mx_)
sx = sx / CW_PX + CX0; sz = sz / CW_PX + CZ0
from scipy.spatial import cKDTree
if len(sx) and len(ax):
    d_, _ = cKDTree(np.stack([ax, az], 1)).query(np.stack([sx, sz], 1))
    ax = np.concatenate([ax, sx[d_ > 3.5]]); az = np.concatenate([az, sz[d_ > 3.5]])
RQ = np.stack([np.interp(np.arange(0, LARGO, 1.0), rm, rx), np.interp(np.arange(0, LARGO, 1.0), rm, rz)], 1)
dist_r, _ = cKDTree(RQ).query(np.stack([ax, az], 1))
radio = np.clip(dt[np.clip(((az - CZ0) * CW_PX).astype(int), 0, copa.shape[0] - 1), np.clip(((ax - CX0) * CW_PX).astype(int), 0, copa.shape[1] - 1)] * 0.9 + 1.2, 1.8, 4.6)
radio = radio * rng.uniform(0.85, 1.15, radio.shape)
alto = np.clip(radio * 2.4 + 3 + rng.uniform(-1, 1.5, radio.shape), 5, 19)
cols = []
for x, z, r_ in zip(ax, az, radio):
    i0, j0 = int((x - CX0) * CW_PX), int((z - CZ0) * CW_PX); rp = max(2, int(r_ * CW_PX * 0.6))
    parche = MOS[max(0, j0 - rp):j0 + rp, max(0, i0 - rp):i0 + rp].reshape(-1, 3)
    cols.append(np.median(parche, 0))
cols = np.array(cols)
yA = H(ax, az)
orden = np.argsort(dist_r)                                     # los más cercanos al camino, primero (el móvil coge los primeros)
arboles = []
MAX_ARB = 450.0                                                 # más lejos del camino, la ortofoto basta
orden = [k for k in orden if dist_r[k] < MAX_ARB]
for k in orden:
    c_ = cols[k]
    arboles += [round(float(ax[k]), 1), round(float(az[k]), 1), round(float(radio[k]), 1), round(float(alto[k]), 1),
                int(c_[0]) * 65536 + int(c_[1]) * 256 + int(c_[2]), int(round(float(dist_r[k])))]
print(f'árboles: {len(ax)} en la caja; se guardan {len(orden)} (a menos de {MAX_ARB:.0f} m del camino) (a menos de 60 m del camino: {(dist_r < 60).sum()}; de 60 a 200 m: {((dist_r >= 60) & (dist_r < 200)).sum()})')

# ------------------------------------------------------------------ bloques de ortofoto de cerca (sin tejados: van en 3D)
mascara = Image.new('L', mos.size, 0); dm = ImageDraw.Draw(mascara)
for e in edificios + casa_partes:
    for dz in (0.0, -0.8, -1.6):
        dm.polygon([tuple(map(float, a_px(x, z + dz))) for x, z in e['anillo']], fill=255)
pp = [a_px(PANERA['x'] + dx_, PANERA['z'] + dz_) for dx_, dz_ in ((-4.5, -4.5), (4.5, -4.5), (4.5, 4.5), (-4.5, 4.5))]
dm.polygon([tuple(map(float, p)) for p in pp], fill=255)
m = ndimage.binary_dilation(np.asarray(mascara) > 0, iterations=3)
a_ = MOS.copy(); peso = (~m).astype(np.float32)
for sigma in (4, 8, 16, 32):
    num = np.stack([ndimage.gaussian_filter(a_[..., k] * peso, sigma) for k in range(3)], -1)
    den = ndimage.gaussian_filter(peso, sigma)[..., None]
    hueco = m & (den[..., 0] > 0.15)
    a_[hueco] = (num / np.maximum(den, 1e-4))[hueco]; peso = np.maximum(peso, hueco.astype(np.float32)); m = m & ~hueco
SINTEJ = Image.fromarray(np.clip(a_, 0, 255).astype(np.uint8))
BL = 250.0
NBX, NBZ = int((CX1 - CX0) / BL), int((CZ1 - CZ0) / BL)
bloques = []; peso_alta = peso_baja = 0
for j in range(NBZ):
    for i in range(NBX):
        bx0, bz0 = CX0 + i * BL, CZ0 + j * BL
        dd = np.hypot(np.clip(rx, bx0, bx0 + BL) - rx, np.clip(rz, bz0, bz0 + BL) - rz).min()
        bq = {'i': i, 'j': j, 'x0': bx0, 'z0': bz0, 'x1': bx0 + BL, 'z1': bz0 + BL, 'dist': round(float(dd))}
        if dd < 220:
            crop = SINTEJ.crop((int(i * BL * CW_PX), int(j * BL * CW_PX), int((i + 1) * BL * CW_PX), int((j + 1) * BL * CW_PX)))
            peso_alta += webp(crop.resize((1024, 1024), Image.LANCZOS), f'orto-c{i}{j}-1024.webp', 70)
            peso_baja += webp(crop.resize((512, 512), Image.LANCZOS), f'orto-c{i}{j}-512.webp', 72)
            bq['archivos'] = {'alta': f'orto-c{i}{j}-1024.webp', 'baja': f'orto-c{i}{j}-512.webp'}
        bloques.append(bq)
# lo de la caja «cerca» que no lleva bloque propio: una sola imagen a 1 m/px
peso_alta += webp(SINTEJ.resize((int(CX1 - CX0), int(CZ1 - CZ0)), Image.LANCZOS), 'orto-cerca-1m.webp', 66)
peso_baja += webp(SINTEJ.resize((int((CX1 - CX0) / 2), int((CZ1 - CZ0) / 2)), Image.LANCZOS), 'orto-cerca-2m.webp', 68)
orto['cerca'] = {'x0': CX0, 'z0': CZ0, 'x1': CX1, 'z1': CZ1, 'archivos': {'alta': 'orto-cerca-1m.webp', 'baja': 'orto-cerca-2m.webp'}, 'bloques': bloques, 'nbx': NBX, 'nbz': NBZ}
print(f"ortofoto de cerca: {sum(1 for b in bloques if 'archivos' in b)} bloques de {BL:.0f} m de {len(bloques)} · {peso_alta // 1024} KB (alta) · {peso_baja // 1024} KB (baja)")

# ------------------------------------------------------------------ el plano del plan B (la vuelta desde arriba, ortofoto)
PX0, PX1 = float(rx.min() - 110), float(rx.max() + 110); PZ0, PZ1 = float(rz.min() - 90), float(rz.max() + 90)
pl_im = SINTEJ.crop((int((PX0 - CX0) * CW_PX), int((PZ0 - CZ0) * CW_PX), int((PX1 - CX0) * CW_PX), int((PZ1 - CZ0) * CW_PX)))
ancho = 1400; alto_ = int(round(ancho * (PZ1 - PZ0) / (PX1 - PX0)))
# el original (con tejados): en el plano se ven las casas
pl_im = mos.crop((int((PX0 - CX0) * CW_PX), int((PZ0 - CZ0) * CW_PX), int((PX1 - CX0) * CW_PX), int((PZ1 - CZ0) * CW_PX))).resize((ancho, alto_), Image.LANCZOS)
pa = np.asarray(pl_im, np.float32); g_ = pa.mean(-1, keepdims=True); pa = g_ + (pa - g_) * 0.72; pa = pa * 0.86 + 8
pl2 = Image.fromarray(np.clip(pa, 0, 255).astype(np.uint8))
webp(pl2, 'plano-1400.webp', 70); webp(pl2.resize((800, int(alto_ * 800 / ancho)), Image.LANCZOS), 'plano-800.webp', 72)
plano = {'x0': round(PX0, 1), 'z0': round(PZ0, 1), 'x1': round(PX1, 1), 'z1': round(PZ1, 1), 'w': ancho, 'h': alto_,
         'archivos': {'alta': 'plano-1400.webp', 'baja': 'plano-800.webp'}}
print(f'plano del plan B: {ancho} × {alto_} px, {PX1 - PX0:.0f} × {PZ1 - PZ0:.0f} m')

# ------------------------------------------------------------------ el río y el arroyo (OSM), cada 4 m
def linea_xz(L, paso=4.0):
    L = np.array(L); qx, qz = loc(L[:, 1], L[:, 0])
    d = np.concatenate([[0], np.cumsum(np.hypot(np.diff(qx), np.diff(qz)))])
    s = np.arange(0, d[-1], paso)
    return [[round(float(np.interp(v, d, qx)), 1), round(float(np.interp(v, d, qz)), 1)] for v in s]


rio = [linea_xz(L) for L in RUTA_J['rio']['lineas']]
rio = [[p for p in L if VX0 < p[0] < VX1 and VZ0 < p[1] < VZ1] for L in rio]
arroyos = [{'nombre': a_['nombre'], 'linea': linea_xz(a_['linea'], 3.0)} for a_ in RUTA_J['arroyos']]
print('río:', [len(L) for L in rio], 'puntos · arroyos:', [len(a_['linea']) for a_ in arroyos])

# ------------------------------------------------------------------ el camino (cada 2 m) y la cámara que camina
mm = np.arange(0, LARGO, 2.0); mm = np.append(mm, LARGO)
cx_ = np.interp(mm, rm, rx); cz_ = np.interp(mm, rm, rz)
cinta = [[round(float(x), 2), round(float(z), 2), round(float(m_), 1)] for x, z, m_ in zip(cx_, cz_, mm)]
# camino suavizado para la cámara (σ ≈ 6 m), sobre una rejilla de 1 m
m1 = np.arange(0, LARGO + 0.01, 1.0); x1 = np.interp(m1, rm, rx); z1 = np.interp(m1, rm, rz)
xs = ndimage.gaussian_filter1d(x1, 6, mode='nearest'); zs = ndimage.gaussian_filter1d(z1, 6, mode='nearest')
P_ = lambda m_: (float(np.interp(m_, m1, xs)), float(np.interp(m_, m1, zs)))
Pc = lambda m_: (float(np.interp(m_, m1, x1)), float(np.interp(m_, m1, z1)))
HITOS = RUTA_J['hitos']
hm = {h['tipo'] + (':' + h['nombre'] if h['tipo'] in ('molino', 'puente', 'pueblo') else ''): h for h in HITOS}
M_MOL = next(h['m'] for h in HITOS if h['nombre'] == 'Molino de Villajur')
M_IGL = next(h['m'] for h in HITOS if h['tipo'] == 'iglesia')
M_PU1 = next(h['m'] for h in HITOS if h['nombre'] == 'Puente sobre el Naviego')
M_MON = next(h['m'] for h in HITOS if h['tipo'] == 'monte')
centro_ed = lambda clave: next((float(np.mean([p[0] for p in e['anillo']])), float(np.mean([p[1] for p in e['anillo']]))) for e in edificios if e.get('tipo') == clave)
MOL_XZ, IGL_XZ = centro_ed('molino'), centro_ed('iglesia')

# reparto del scroll: entrada en la casa, el paseo (con paradas en el puente, el molino, la iglesia y la entrada del
# monte) y la llegada. p ∈ [0, 1].
P_ENTRADA, P_LLEGA = 0.075, 0.935
PARADAS = [(M_PU1, 0.012, None), (M_MOL, 0.04, MOL_XZ), (M_IGL, 0.04, IGL_XZ), (M_MON, 0.012, None)]
dur = P_LLEGA - P_ENTRADA - sum(d for _, d, _ in PARADAS)
tramos = []                                                    # (p0, p1, m0, m1, mira)
p = P_ENTRADA; m_ant = 0.0
for m_, d_, mira in PARADAS:
    p1 = p + dur * (m_ - m_ant) / LARGO; tramos.append((p, p1, m_ant, m_, None)); p = p1
    tramos.append((p, p + d_, m_, m_, mira)); p += d_; m_ant = m_
tramos.append((p, P_LLEGA, m_ant, LARGO, None))
ATRAS, OJO, DELANTE = 7.0, 2.3, 22.0


def cam_paseo(m_, mira_extra=None, t_par=0.0):
    bx, bz = P_(max(0.0, m_ - ATRAS)); fx, fz = P_(min(LARGO, m_ + DELANTE))
    if m_ - ATRAS < 0:                                          # al principio, prolonga hacia atrás la dirección de salida
        dx_, dz_ = np.subtract(P_(4.0), P_(0.0)); n_ = math.hypot(dx_, dz_) or 1
        bx, bz = P_(0.0)[0] - dx_ / n_ * (ATRAS - m_), P_(0.0)[1] - dz_ / n_ * (ATRAS - m_)
    if m_ + DELANTE > LARGO:
        dx_, dz_ = np.subtract(P_(LARGO), P_(LARGO - 4.0)); n_ = math.hypot(dx_, dz_) or 1
        fx, fz = P_(LARGO)[0] + dx_ / n_ * (m_ + DELANTE - LARGO), P_(LARGO)[1] + dz_ / n_ * (m_ + DELANTE - LARGO)
    by0 = float(H(bx, bz)); by = by0 + OJO; fy = float(H(fx, fz)) + 1.2
    # que el suelo no tape la mirada: si entre la cámara y el punto de mira el relieve asoma, se sube la cámara (como
    # mucho 2,5 m más) y, si no basta, se levanta el punto de mira (se mira por encima del cambio de rasante)
    for t in np.linspace(0.1, 0.9, 9):
        gx_, gz_ = bx + (fx - bx) * t, bz + (fz - bz) * t; yl = by + (fy - by) * t
        hh = float(H(gx_, gz_)) + 0.8
        if hh > yl: by = min(by + (hh - yl) / (1 - t), by0 + OJO + 2.5)
    for t in np.linspace(0.1, 0.9, 9):
        gx_, gz_ = bx + (fx - bx) * t, bz + (fz - bz) * t; yl = by + (fy - by) * t
        hh = float(H(gx_, gz_)) + 0.8
        if hh > yl: fy = by + (hh - by) / t
    mira = [fx, fy, fz]
    if mira_extra is not None:
        ex, ez = mira_extra; ey = float(H(ex, ez)) + 3.5
        w = math.sin(math.pi * min(1, max(0, t_par))) ** 2 * 0.85
        mira = [fx + (ex - fx) * w, fy + (ey - fy) * w, fz + (ez - fz) * w]
    return [bx, by, bz], mira


paseo = []
for pk in np.round(np.arange(0, 1.0001, 0.002), 4):
    if pk <= P_ENTRADA:
        # la entrada: desde el césped del sureste, mirando la casa y la panera; luego, a la salida del camino
        t = pk / P_ENTRADA; s = t * t * (3 - 2 * t)
        y_c = float(H(CESPED['x'], CESPED['z']))
        p0 = [CESPED['x'] + 2.5, y_c + 2.4, CESPED['z'] + 4.5]; mira0 = [7.0, casa['sueloMax'] + 2.5, 3.0]
        p1, mira1 = cam_paseo(0.0)
        mid = [34.0, max(p0[1], p1[1]) + 8.0, -8.0]
        pos = [(1 - s) ** 2 * p0[k] + 2 * (1 - s) * s * mid[k] + s * s * p1[k] for k in range(3)]
        mira = [mira0[k] + (mira1[k] - mira0[k]) * s for k in range(3)]
        m_ = 0.0
    elif pk >= P_LLEGA:
        # la llegada: la cámara se levanta sobre el aparcamiento y mira la casa, la panera y el valle hacia Villajur
        t = (pk - P_LLEGA) / (1 - P_LLEGA); s = t * t * (3 - 2 * t)
        p0, mira0 = cam_paseo(LARGO)
        ex, ez = Pc(LARGO)
        p1 = [ex - 14.0, float(H(ex, ez)) + 26.0, ez + 18.0]; mira1 = [8.0, casa['sueloMax'] + 2.0, -6.0]
        pos = [p0[k] + (p1[k] - p0[k]) * s for k in range(3)]; mira = [mira0[k] + (mira1[k] - mira0[k]) * s for k in range(3)]
        m_ = LARGO
    else:
        tr = next(t_ for t_ in tramos if t_[0] <= pk <= t_[1] + 1e-9)
        t = (pk - tr[0]) / max(1e-9, tr[1] - tr[0])
        m_ = tr[2] + (tr[3] - tr[2]) * t
        pos, mira = cam_paseo(m_, tr[4], t)
    paseo.append({'p': float(pk), 'pos': pos, 'mira': mira, 'm': round(float(m_), 1)})

# la cámara no se mete en las casas: los rectángulos de los edificios del Catastro, los bloques de la casa y la panera
# (con un margen) la empujan hacia fuera por el lado más cercano; luego se suaviza un poco y nunca va bajo el suelo
OBST = [(e['rect']['cx'], e['rect']['cz'], e['rect']['ang'], e['rect']['lu'] / 2 + 0.9, e['rect']['lv'] / 2 + 0.9,
         e['sueloMax'] + max(1, e['pisos']) * 2.75 + e['rect']['lv'] * 0.3 + 1.0) for e in edificios]
OBST += [(r['cx'], r['cz'], r['ang'], r['lu'] / 2 + 1.3, r['lv'] / 2 + 1.3, casa['sueloMax'] + (10.0 if k == 'principal' else 6.0)) for k, r in BLOQUES.items()]
OBST.append((PANERA['x'], PANERA['z'], PANERA['ang'], PANERA['largo'] / 2 + 2.0, PANERA['fondo'] / 2 + 2.0, PANERA['suelo'] + 6.8))


def aparta(pos):
    for _ in range(3):
        movido = False
        for cx, cz, ang, hu, hv, top in OBST:
            if pos[1] > top: continue
            c, s_ = math.cos(ang), math.sin(ang); dx_, dz_ = pos[0] - cx, pos[2] - cz
            u = dx_ * c + dz_ * s_; v = -dx_ * s_ + dz_ * c
            if abs(u) < hu and abs(v) < hv:
                if hu - abs(u) < hv - abs(v): u = math.copysign(hu, u)
                else: v = math.copysign(hv, v)
                pos[0] = cx + u * c - v * s_; pos[2] = cz + u * s_ + v * c; movido = True
        if not movido: break
    return pos


empujes = 0
for f_ in paseo:
    antes = list(f_['pos']); aparta(f_['pos'])
    if math.hypot(f_['pos'][0] - antes[0], f_['pos'][2] - antes[2]) > 0.01: empujes += 1
PP = np.array([f_['pos'] for f_ in paseo])
PP[1:-1] = ndimage.gaussian_filter1d(PP, 1.5, axis=0, mode='nearest')[1:-1]
for f_, q_ in zip(paseo, PP):
    q_ = aparta(list(q_))
    q_[1] = max(q_[1], float(H(q_[0], q_[2])) + 1.4)
    f_['pos'] = [round(float(v), 2) for v in q_]; f_['mira'] = [round(float(v), 2) for v in f_['mira']]
print(f'cámara: {empujes} fotogramas apartados de una casa')
print(f'paseo: {len(paseo)} fotogramas clave · paradas en m {[round(t_[2]) for t_ in tramos if t_[4] is not None or t_[2] == t_[3]]}')

# ------------------------------------------------------------------ hitos, pueblos y cumbres para los rótulos
hitos = []
for h in HITOS:
    x, z = (float(v) for v in loc(h['lat'], h['lon']))
    hitos.append({'nombre': h['nombre'], 'm': h['m'], 'tipo': h['tipo'], 'cota': h['cota'], 'x': round(x, 1), 'z': round(z, 1), 'y': round(float(H(x, z)), 1),
                  'detalle': h.get('detalle', '')})
ngbe = json.loads(bajar(f'https://api-features.ign.es/collections/namedplace/items?f=json&bbox={float(O_):.4f},{float(S_):.4f},{float(E_):.4f},{float(N_):.4f}&limit=5000',
                        CACHE / 'ngbe-valle.json', minimo=1000))
pueblos, cumbres = [], []
import xml.etree.ElementTree as ET
for n in ET.fromstring((CACHE / 'osm-map-vuelta.xml').read_bytes()).iter('node'):
    t = {e.get('k'): e.get('v') for e in n.findall('tag')}
    if t.get('place') not in ('hamlet', 'village') or not t.get('name'): continue
    x, z = (float(v) for v in loc(float(n.get('lat')), float(n.get('lon'))))
    if not (CX0 < x < CX1 and CZ0 < z < CZ1): continue
    if any(math.hypot(h['x'] - x, h['z'] - z) < 180 for h in hitos if h['tipo'] in ('pueblo', 'casa')): continue
    pueblos.append({'nombre': t.get('name:es') or t['name'], 'x': round(x, 1), 'z': round(z, 1), 'y': round(float(H(x, z)), 1), 'fuente': 'OSM node/' + n.get('id')})
for f in ngbe['features']:
    pr_ = f['properties']; g = f['geometry']
    if g['type'] != 'Point': continue
    x, z = (float(v) for v in loc(g['coordinates'][1], g['coordinates'][0]))
    tipo = pr_.get('tipo', '')
    if tipo in ('Montaña', 'Vértice Geodésico', 'Alineación montañosa'):
        y_ = float(H(x, z))
        if y_ > CASA_J['cota'] + 200:
            cumbres.append({'nombre': pr_['etiqueta'], 'tipo': tipo, 'x': round(x, 1), 'z': round(z, 1), 'y': round(y_, 1), 'fuente': 'IGN NGBE'})
cumbres.sort(key=lambda c_: -c_['y'])
cum2 = []
for c_ in cumbres:
    if len(cum2) >= 14: break
    if math.hypot(c_['x'], c_['z']) > 900 and all(math.hypot(c_['x'] - o['x'], c_['z'] - o['z']) > 600 for o in cum2): cum2.append(c_)
print('pueblos (OSM):', [p_['nombre'] for p_ in pueblos])
print('cumbres (IGN NGBE):', [(c_['nombre'], round(c_['y'])) for c_ in cum2], '· tipos vistos:', sorted({f['properties'].get('tipo') for f in ngbe['features']})[:30])
# el río: puntos para el rótulo (cerca del camino, en el lado del puente de Palacio y en el de Villajur)
rio_rot = []
for m_ in (M_PU1, next(h['m'] for h in HITOS if h['nombre'] == 'Puente de Villajur')):
    px_, pz_ = Pc(m_)
    L = np.array([p for Ls in rio for p in Ls]); k = int(np.hypot(L[:, 0] - px_, L[:, 1] - pz_).argmin())
    k2 = min(len(L) - 1, k + 6)
    rio_rot.append({'nombre': 'río Naviego', 'x': float(L[k2, 0]), 'z': float(L[k2, 1]), 'y': round(float(H(L[k2, 0], L[k2, 1])), 1), 'm': m_})

# ------------------------------------------------------------------ salida
escena = {
    'version': time.strftime('%Y%m%d'),
    'lat': CASA[0], 'lon': CASA[1], 'cota': CASA_J['cota'],
    'cajas': {'cerca': [CX0, CZ0, CX1, CZ1], 'valle': [VX0, VZ0, VX1, VZ1], 'lejos': [LX0, LZ0, LX1, LZ1]},
    'rasters': rasters, 'orto': orto, 'plano': plano,
    'casa': casa, 'edificios': edificios,
    'arboles': {'campos': ['x', 'z', 'radio', 'alto', 'color', 'distCamino'], 'n': len(orden), 'datos': arboles,
                'nota': 'copas sacadas de la ortofoto PNOA; altura aproximada (≈ 2,4 × radio + 3 m); ordenados del más cercano al camino al más lejano'},
    'rio': rio, 'arroyos': arroyos, 'rioRotulo': rio_rot,
    'cinta': cinta, 'largo': LARGO,
    'paseo': paseo, 'tramos': {'entrada': P_ENTRADA, 'llegada': P_LLEGA, 'paradas': [{'m': m_, 'dp': d_} for m_, d_, _ in PARADAS]},
    'hitos': hitos, 'pueblos': pueblos, 'cumbres': cum2,
    'fuentes': 'Relieve MDT05/MDT25 y ortofoto PNOA © IGN (CC BY 4.0) · edificios © Dirección General del Catastro · caminos IGN (IGR-RT, CC BY 4.0) y © OpenStreetMap (ODbL) · nombres OSM e IGN (NGBE)',
}
(DATA / 'lugar-escena.json').write_text(json.dumps(escena, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
tot = sum(f.stat().st_size for f in OUT.iterdir())
print(f"escrito data/lugar-escena.json ({(DATA / 'lugar-escena.json').stat().st_size // 1024} KB) · img/lugar: {len(list(OUT.iterdir()))} ficheros, {tot // 1024} KB")
