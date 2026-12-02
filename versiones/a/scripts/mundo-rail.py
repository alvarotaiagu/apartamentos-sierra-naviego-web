# El raíl de la cámara de la versión A «Mundo» → data/mundo-paradas.json.
#   python -I -X utf8 scripts/mundo-rail.py        (desde versiones/a/)
# Lee (solo lectura) lo del módulo Lugar de la raíz: ../../data/lugar-escena.json (la casa, la panera, los hitos, los
# edificios del Catastro) y el relieve ../../img/lugar/alturas-*.png (MDT05/MDT25 del IGN). Coordenadas locales en metros
# desde el centro de la casa: x hacia el este, z hacia el SUR, y = cota.
# Cada parada: dónde está la cámara (pos), a qué mira (mira), el campo vertical (fov), a qué lado de la pantalla queda lo
# mirado (lado: la ficha va al otro), cuánto de la vuelta se ha andado (andado, m) y cuánto se eleva el vuelo al ir a la
# siguiente (arco, m). Comprueba que ninguna cámara queda bajo el suelo ni dentro de una casa del Catastro.
# Los puntos de vista de las dos fotos de portada son a ojo (la foto de día, el de Lugar: «desde el césped del sureste, a
# la altura de los ojos»; la de noche, desde el corredor de la panera, por la baranda de madera del primer plano). Si
# cambia la foto de portada, se cambia aquí su punto de vista.
# Las tres paradas de los apartamentos NO dicen qué parte de la casa es cada uno (no consta): son tres vistas de la casa.
import json, math
from pathlib import Path
import numpy as np
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
SITIO = RAIZ.parent.parent
E = json.loads((SITIO / 'data/lugar-escena.json').read_text(encoding='utf-8'))


def raster(clave):
    r = E['rasters'][clave]
    a = np.asarray(Image.open(SITIO / 'img/lugar' / r['archivo']).convert('RGB'), dtype=np.float32)
    return r, (a[..., 0] * 256 + a[..., 1]) / 10 - 100


RC, HC = raster('cerca'); RV, HV = raster('valle')


def muestra(r, h, x, z):
    fx = min(max((x - r['x0']) / (r['x1'] - r['x0']) * (r['w'] - 1), 0), r['w'] - 1.0001)
    fz = min(max((z - r['z0']) / (r['z1'] - r['z0']) * (r['h'] - 1), 0), r['h'] - 1.0001)
    i, j = int(fx), int(fz); u, v = fx - i, fz - j
    return (h[j, i] * (1 - u) + h[j, i + 1] * u) * (1 - v) + (h[j + 1, i] * (1 - u) + h[j + 1, i + 1] * u) * v


def suelo(x, z):
    if RC['x0'] < x < RC['x1'] and RC['z0'] < z < RC['z1']: return muestra(RC, HC, x, z)
    return muestra(RV, HV, x, z)


def dentro(p, anillo):
    x, z = p; c = False
    for i in range(len(anillo)):
        a, b = anillo[i], anillo[i - 1]
        if (a[1] > z) != (b[1] > z) and x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]: c = not c
    return c


CA = E['casa']; BA = CA['bloques']['ala']; BP = CA['bloques']['principal']; PN = CA['panera']
H = {h['tipo'] + ('' if h['tipo'] != 'molino' else ('-v' if 'Villajur' in h['nombre'] else '-d')): h for h in E['hitos']}
MOL, IGL = H['molino-v'], H['iglesia']
r3 = lambda v: [round(float(c), 2) for c in v]

# el hastial del ala de piedra con la puerta de dos hojas: el extremo del ala más lejos del bloque grande (como en Lugar)
u = (math.cos(BA['ang']), math.sin(BA['ang']))
ext = [(BA['cx'] + s * BA['lu'] / 2 * u[0], BA['cz'] + s * BA['lu'] / 2 * u[1], s) for s in (1, -1)]
hx, hz, hs = max(ext, key=lambda e: math.hypot(e[0] - BP['cx'], e[1] - BP['cz']))
n = (u[0] * hs, u[1] * hs)                  # hacia fuera del hastial
hast = (hx, hz)
g = lambda x, z, alto: suelo(x, z) + alto

# las dos fotos de portada
dia = E['paseo'][0]
pan_a_hast = np.array([hx - PN['x'], hz - PN['z']]); pan_a_hast /= np.linalg.norm(pan_a_hast)
yPan = suelo(PN['x'], PN['z']) + 1.75 + 0.14 + 0.26 + 1.55
cn = (PN['x'] + pan_a_hast[0] * 4.4, PN['z'] + pan_a_hast[1] * 4.4)
FOTOS = {
    'casa-dia': {'pos': r3(dia['pos']), 'mira': r3(dia['mira']), 'fov': 42, 'nota': 'el primer fotograma del paseo de Lugar: desde el césped del sureste, a la altura de los ojos'},
    'casa-noche': {'pos': r3([cn[0], yPan, cn[1]]), 'mira': r3([hx + 7, suelo(hx, hz) + 0.6, hz + 3]), 'fov': 44, 'nota': 'a ojo: desde el corredor de la panera, mirando el hastial de la puerta y el césped'},
}

# las paradas (la ficha va al lado contrario de «lado»)
mol = (MOL['x'], MOL['z']); igl = (IGL['x'], IGL['z'])
dir_mol = np.array(mol) / np.linalg.norm(mol)
rio = (math.sin(math.radians(76)), -math.cos(math.radians(76)))        # el río, al ENE de la casa
ruta = E['cinta']; xs = [p[0] for p in ruta]; zs = [p[1] for p in ruta]
cx, cz = (min(xs) + max(xs)) / 2, (min(zs) + max(zs)) / 2
P = [
    {'id': 'casa', 'pos': [42, g(42, 38, 15), 38], 'mira': [5, suelo(5, 4) + 3, 4], 'fov': 40, 'lado': 'der', 'arco': 0},
    {'id': 'era', 'pos': [hx + n[0] * 13, g(hx + n[0] * 13, hz + n[1] * 13, 1.7), hz + n[1] * 13], 'mira': [hx, suelo(hx, hz) + 2.4, hz], 'fov': 46, 'lado': 'izq', 'arco': 3},
    {'id': 'parreiro', 'pos': [PN['x'] + 13, g(PN['x'] + 13, PN['z'] - 8, 4.5), PN['z'] - 8], 'mira': [PN['x'] - 6, suelo(PN['x'], PN['z']) + 2.6, PN['z'] + 4], 'fov': 48, 'lado': 'der', 'arco': 6},
    {'id': 'pradin', 'pos': [-24, g(-24, 8, 10), 8], 'mira': [rio[0] * 140, 563, rio[1] * 140], 'fov': 46, 'lado': 'izq', 'arco': 10},
    {'id': 'tejado', 'pos': [16, suelo(0, 0) + 40, 30], 'mira': [1, suelo(0, 0) + 1, -1], 'fov': 44, 'lado': 'der', 'arco': 6},
    {'id': 'molino', 'pos': [mol[0] + 36, g(mol[0] + 36, mol[1] + 30, 16), mol[1] + 30], 'mira': [mol[0], MOL['y'] + 2.5, mol[1]], 'fov': 44, 'lado': 'izq', 'arco': 140, 'andado': 686},
    {'id': 'iglesia', 'pos': [igl[0] + 44, g(igl[0] + 44, igl[1] + 26, 18), igl[1] + 26], 'mira': [igl[0], IGL['y'] + 4, igl[1]], 'fov': 44, 'lado': 'der', 'arco': 60, 'andado': 942},
    {'id': 'vuelta', 'pos': [cx + 40, suelo(0, 0) + 520, cz + 640], 'mira': [cx, 560, cz - 40], 'fov': 40, 'lado': 'der', 'arco': 80, 'andado': 1590},
]
for p in P:
    p.setdefault('andado', 0)
    p['pos'] = r3(p['pos']); p['mira'] = r3(p['mira'])

# comprobaciones: sobre el suelo y fuera de las casas
casas = [e['anillo'] for e in E['edificios']] + [pt['anillo'] for pt in CA['partes']]
mal = 0
for nombre, c in list(FOTOS.items()) + [(p['id'], p) for p in P]:
    x, y, z = c['pos']; s = suelo(x, z); casa = y - s < 14 and any(dentro((x, z), a) for a in casas)   # por encima de 14 m, las casas quedan debajo
    ok = y - s > 1.2 and not casa
    mal += not ok
    print(f"  {'ok ' if ok else 'MAL'} {nombre:10s} cámara a {y - s:6.1f} m del suelo{' DENTRO DE UNA CASA' if casa else ''}, a {math.hypot(x - c['mira'][0], z - c['mira'][2]):6.0f} m de lo que mira")

# el plan B (2D, norte arriba): centro y metros que caben a lo ancho del hueco libre
PLANO = E['plano']
B = {
    'foto': {'cx': 6, 'cz': 6, 'ancho': 90}, 'casa': {'cx': 6, 'cz': 4, 'ancho': 70},
    'era': {'cx': hx, 'cz': hz, 'ancho': 46}, 'parreiro': {'cx': PN['x'] - 2, 'cz': PN['z'] + 2, 'ancho': 46}, 'pradin': {'cx': 20, 'cz': -12, 'ancho': 110},
    'tejado': {'cx': 4, 'cz': 2, 'ancho': 64}, 'molino': {'cx': mol[0], 'cz': mol[1], 'ancho': 150}, 'iglesia': {'cx': igl[0], 'cz': igl[1], 'ancho': 170},
    'vuelta': {'cx': (PLANO['x0'] + PLANO['x1']) / 2, 'cz': (PLANO['z0'] + PLANO['z1']) / 2, 'ancho': PLANO['x1'] - PLANO['x0']},
}
# lo que dibuja el plan B (y el plano del pie), en las mismas coordenadas: la lámina del IGN y los trazos encima
CASAJ = json.loads((SITIO / 'data/lugar-casa.json').read_text(encoding='utf-8'))
X0, Z0, X1, Z1 = PLANO['x0'], PLANO['z0'], PLANO['x1'], PLANO['z1']
def dentroCaja(x, z, m=60): return X0 - m < x < X1 + m and Z0 - m < z < Z1 + m
def linea(L, paso=1):
    return [[round(float(x), 1), round(float(z), 1)] for i, (x, z) in enumerate(L) if dentroCaja(x, z) and (i % paso == 0 or i == len(L) - 1)]
def rect(r):
    c, s_ = math.cos(r['ang']), math.sin(r['ang']); hu, hv = r['lu'] / 2, r['lv'] / 2
    return [[round(r['cx'] + e[0] * hu * c - e[1] * hv * s_, 2), round(r['cz'] + e[0] * hu * s_ + e[1] * hv * c, 2)] for e in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
bloques = [b for b in E['orto']['cerca']['bloques'] if b.get('archivos') and b['x0'] in (-250, 0) and b['z0'] in (-250, 0)]
edif = []
for e in E['edificios']:
    cx_ = sum(q[0] for q in e['anillo']) / len(e['anillo']); cz_ = sum(q[1] for q in e['anillo']) / len(e['anillo'])
    if dentroCaja(cx_, cz_, 0): edif.append({'tipo': e.get('tipo') or '', 'anillo': [[round(q[0], 1), round(q[1], 1)] for q in e['anillo']]})
PLANOB = {
    'x0': X0, 'z0': Z0, 'x1': X1, 'z1': Z1, 'archivos': PLANO['archivos'],
    'detalle': {'x0': -250, 'z0': -250, 'x1': 250, 'z1': 250, 'bloques': [{'x0': b['x0'], 'z0': b['z0'], 'x1': b['x1'], 'z1': b['z1'], 'archivos': b['archivos']} for b in bloques]},
    'cinta': [[round(p_[0], 1), round(p_[1], 1), round(p_[2])] for i, p_ in enumerate(E['cinta']) if i % 2 == 0 or i == len(E['cinta']) - 1],
    'largo': E['largo'],
    'rio': [linea(L, 2) for L in E['rio']], 'arroyos': [linea(a_['linea'], 2) for a_ in E.get('arroyos', [])],
    'casa': [[[round(q[0], 2), round(q[1], 2)] for q in pt['anillo']] for pt in CA['partes']],
    'panera': rect({'cx': PN['x'], 'cz': PN['z'], 'lu': PN['largo'], 'lv': PN['fondo'], 'ang': PN['ang']}),
    'edificios': edif,
    'hitos': [{'nombre': h['nombre'], 'tipo': h['tipo'], 'x': h['x'], 'z': h['z'], 'm': h['m'], 'cota': h['cota']} for h in E['hitos']],
    'pueblos': [{'nombre': p_['nombre'], 'x': p_['x'], 'z': p_['z']} for p_ in E.get('pueblos', [])],
}
out = {
    'nota': 'Generado por scripts/mundo-rail.py desde ../../data/lugar-escena.json y el relieve del IGN. Metros desde el centro de la casa: x al este, z al SUR, y = cota.',
    'fotos': FOTOS, 'paradas': P, 'planob': {k: {kk: round(float(vv), 1) for kk, vv in v.items()} for k, v in B.items()},
    'hastial': r3([hx, suelo(hx, hz), hz]), 'normalHastial': r3(n),
    'plano': PLANOB, 'lat': E['lat'], 'lon': E['lon'], 'horizonte': CASAJ['horizonte']['grados'],
    'ruta': {'cx': round(float(cx), 1), 'cz': round(float(cz), 1)},
}
(RAIZ / 'data').mkdir(exist_ok=True)
(RAIZ / 'data/mundo-paradas.json').write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8')
print(('TODO BIEN' if not mal else f'{mal} CÁMARAS MAL') + ' → data/mundo-paradas.json')
raise SystemExit(1 if mal else 0)
