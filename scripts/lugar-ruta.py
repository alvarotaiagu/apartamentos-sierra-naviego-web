# «La vuelta por Villajur» · la ruta circular a pie que propone su web (página Entorno), armada con los caminos que
# existen de verdad. Salida: data/lugar-ruta.json (contrato del ENCARGO: { ruta: [[lon, lat, cota, m], …], hitos: [{ nombre,
# m, lat, lon, cota, tipo }], largo_m, desnivel_m } y más campos).
#
# Lo que dice su web (literal): «la ruta circular, que va desde los apartamentos hacia el Camino Real, cogiendo el Paseo
# de Villajur. Por el camino te vas a encontrar con una iglesia parroquial […]. En ese mismo recorrido hay un centro de
# alevinaje […] el molino de maquila de Villajur […]. Desde allí, se atraviesa el monte para regresar».
#
# Lo que hay en los mapas (comprobado al hacer este script, 2026-12-01):
#   - «Camino Real» y «Paseo de Villajur» NO están en OpenStreetMap ni en el Nomenclátor del IGN (NGBE) en esta zona:
#     no se rotula ningún tramo con esos nombres.
#   - OpenStreetMap tiene la casa (Palaciu de Naviegu), los dos puentes sobre el Ríu Naviegu, el Molino de Villajur
#     (way/1448079465, man_made=watermill), la Iglesia de San Vicente de Naviego (node/13286251983 y su edificio) y
#     Riegla de Naviegu, pero NINGÚN camino que vuelva de Riegla a Palacio por la orilla oeste (solo uno de 10 km).
#   - La red de transporte del IGN (Información Geográfica de Referencia · Redes de Transporte, WFS INSPIRE tn-ro:RoadLink)
#     sí tiene caminos de Riegla a Palacio: uno por los prados y otro que atraviesa el monte (el bosque al oeste) y
#     entra en Palacio junto a la casa. Con ese se cierra la vuelta, como dice su web.
#   El trazado es el camino más corto por la red del IGN que pasa, en este orden, por: la casa → el puente de Palacio
#   → el Molino de Villajur → el puente de Villajur → la iglesia → el monte → la casa. Cada tramo lleva su fuente
#   (en OSM y en el IGN, o solo en el IGN).
#
#   cotas  MDT05 del IGN, suavizado ±10 m a lo largo del camino
#   hitos  de OSM (nombre, name:es) y del Nomenclátor Geográfico Básico del IGN (NGBE, api-features.ign.es)
#   rio    el Ríu Naviegu y el Regueiro de Aḷḷemonte de OSM, para dibujarlos
#
# Uso: python -I -X utf8 scripts/lugar-ruta.py
import json, math, re, runpy, time, heapq, pathlib, xml.etree.ElementTree as ET
import numpy as np

C = runpy.run_path(str(pathlib.Path(__file__).with_name('lugar-comun.py')))
CACHE, DATA, bajar, altura_geo, haversine, dp = C['CACHE'], C['DATA'], C['bajar'], C['altura_geo'], C['haversine'], C['dp']
CASA = json.loads((DATA / 'lugar-casa.json').read_text(encoding='utf-8'))
CLAT, CLON = CASA['lat'], CASA['lon']
kx = 111320 * math.cos(math.radians(CLAT)); kz = 110950
xy = lambda la, lo: np.stack([(np.asarray(lo) - CLON) * kx, (CLAT - np.asarray(la)) * kz], -1)      # x al este, z al sur

# ------------------------------------------------------------------ 1. red de caminos del IGN (IGR-RT, INSPIRE)
S, N, O, E = 43.058, 43.082, -6.562, -6.535
url = ('https://servicios.idee.es/wfs-inspire/transportes?service=WFS&version=2.0.0&request=GetFeature&typenames=tn-ro:RoadLink'
       f'&srsName=EPSG:4258&bbox={S},{O},{N},{E},urn:ogc:def:crs:EPSG::4258&count=5000')
x = bajar(url, CACHE / 'ign-roadlink.xml', minimo=5000).decode('utf-8')
LINKS = []
for m in re.finditer(r'<tn-ro:RoadLink[^>]*gml:id="([^"]+)".*?<gml:posList>([^<]+)</gml:posList>', x, re.S):
    v = list(map(float, m.group(2).split()))
    LINKS.append({'id': m.group(1).replace('TN-RO_ROADLINK_', ''), 'p': [(round(v[i + 1], 6), round(v[i], 6)) for i in range(0, len(v), 3)]})
print('IGN:', len(LINKS), 'tramos de la red de transporte')
G, ARISTA = {}, {}
for L in LINKS:
    for a, b in zip(L['p'], L['p'][1:]):
        if a == b: continue
        d = float(haversine(a[0], a[1], b[0], b[1]))
        G.setdefault(a, []).append((b, d)); G.setdefault(b, []).append((a, d))
        ARISTA[(a, b)] = ARISTA[(b, a)] = L['id']
VERT = list(G); VXY = xy([v[0] for v in VERT], [v[1] for v in VERT])


def vertice(la, lo, maximo=25):
    p = xy(la, lo); d = np.hypot(*(VXY - p).T); i = int(d.argmin())
    assert d[i] < maximo, f'ningún camino del IGN a menos de {maximo} m de {la:.6f}, {lo:.6f} (el más cercano, a {d[i]:.0f} m)'
    return VERT[i], float(d[i])


def dijkstra(s, t, penal=None):
    D = {s: 0.0}; P = {}; h = [(0.0, s)]
    while h:
        d, u = heapq.heappop(h)
        if u == t: break
        if d > D[u]: continue
        for v, w in G[u]:
            c = w * (penal(u, v) if penal else 1)
            if d + c < D.get(v, 1e18): D[v] = d + c; P[v] = u; heapq.heappush(h, (d + c, v))
    assert t in D, 'sin camino'
    camino = [t]
    while camino[-1] != s: camino.append(P[camino[-1]])
    return camino[::-1]


# ------------------------------------------------------------------ 2. OSM (API 0.6 /map: dos peticiones) y NGBE
root_n, root_s = (ET.fromstring(bajar(f'https://api.openstreetmap.org/api/0.6/map?bbox={b}', CACHE / f, minimo=5000))
                  for b, f in (('-6.566,43.058,-6.530,43.082', 'osm-map-vuelta.xml'), ('-6.575,43.044,-6.530,43.058', 'osm-map-sur.xml')))
NOD, WAYS, NTAG = {}, {}, {}
tags = lambda e: {t.get('k'): t.get('v') for t in e.findall('tag')}
for r_ in (root_n, root_s):
    for n in r_.iter('node'):
        NOD[n.get('id')] = (float(n.get('lat')), float(n.get('lon')))
        if n.find('tag') is not None: NTAG[n.get('id')] = tags(n)
    for w in r_.findall('way'):
        WAYS[w.get('id')] = (tags(w), [nd.get('ref') for nd in w.findall('nd')])
wgeo = lambda wid: [NOD[n] for n in WAYS[wid][1] if n in NOD]


def centro(wid):
    P_ = np.array(wgeo(wid)); return float(P_[:, 0].mean()), float(P_[:, 1].mean())


def exige(wid, **kv):
    t = WAYS[wid][0]
    for k, v in kv.items():
        assert t.get(k) == v, f'OSM way/{wid} ya no tiene {k}={v} (tiene {t.get(k)})'
    return t


t_mol = exige('1448079465', man_made='watermill', name='Molino de Villajur')
t_igl = exige('1448079462', building='church')
exige('83053795', bridge='yes'); exige('83053785', bridge='yes')
n_igl = NTAG['13286251983']; assert n_igl.get('name') == 'Iglesia de San Vicente de Naviego'
MOLINO = centro('1448079465'); IGLESIA = centro('1448079462'); PUENTE_P = centro('83053795'); PUENTE_V = centro('83053785')
pueblo = lambda nombre: next((NOD[i], t) for i, t in NTAG.items() if t.get('place') and t.get('name') == nombre)
VILLAJUR, t_vj = pueblo('Viḷḷaxur'); RIEGLA, t_rg = pueblo('Riegla de Naviegu'); PALACIO, t_pl = pueblo('Palaciu de Naviegu')

ngbe = json.loads(bajar('https://api-features.ign.es/collections/namedplace/items?f=json&bbox=-6.565,43.058,-6.530,43.082&limit=1000',
                        CACHE / 'ngbe-vuelta.json', minimo=1000))
NGBE = {f['properties']['etiqueta']: (f['geometry']['coordinates'][1], f['geometry']['coordinates'][0], f['properties'])
        for f in ngbe['features'] if f['geometry']['type'] == 'Point'}
for nombre in ('Camino Real', 'Paseo de Villajur', 'Camín Real'):
    print(f'¿«{nombre}» en el NGBE de la zona?', nombre in NGBE)
osm_nombres = {t.get('name', '') for t, _ in WAYS.values()} | {t.get('name', '') for t in NTAG.values()}
print('¿«Camino Real» o «Paseo de Villajur» en OSM de la zona?', [n for n in osm_nombres if re.search(r'camino real|cam[íi]n real|paseo', n, re.I)])
MOL_IGN = NGBE['Molino Vichaxur'][:2]; MOL_DIO = NGBE['Molino Dionisiu'][:2]
print(f"Molino de Villajur: OSM {MOLINO[0]:.5f}, {MOLINO[1]:.5f} · IGN «Molino Vichaxur» a {float(haversine(*MOLINO, *MOL_IGN)):.0f} m")

# ------------------------------------------------------------------ 3. el monte: el camino del IGN por el bosque de vuelta a la casa
# En la red del IGN, el camino que sale de Riegla hacia el sur se mete en el bosque (el monte, al oeste de Palacio) y
# acaba sin salida a unos 30 m de la casa, en su aparcamiento (al suroeste de la planta del Catastro; en la ortofoto se
# ven los coches). Ese final es la llegada de la vuelta. La salida es el vértice de la red más cercano a la casa, en la
# calle de Palacio (otro tramo). Entre los dos solo está la casa: no se dibuja nada inventado para unirlos.
GRADO = {v: len(G[v]) for v in G}
d_casa = np.hypot(*VXY.T)
fines = [i for i in np.argsort(d_casa)[:40] if GRADO[VERT[i]] == 1 and d_casa[i] < 60]
assert fines, 'ya no hay un camino del IGN que acabe junto a la casa'
LLEGADA = VERT[fines[0]]
link_llegada = {ARISTA[(LLEGADA, v)] for v, _ in G[LLEGADA]}
SALIDA = next(VERT[i] for i in np.argsort(d_casa) if VERT[i] != LLEGADA and not ({ARISTA[(VERT[i], v)] for v, _ in G[VERT[i]]} & link_llegada))
print(f'salida: {d_casa[VERT.index(SALIDA)]:.0f} m de la casa (calle de Palacio) · llegada: final del camino del monte a {d_casa[fines[0]]:.0f} m de la casa '
      f'(tramo {", ".join(sorted(link_llegada))})')

# ------------------------------------------------------------------ 4. la vuelta
PASOS = [('la salida', SALIDA), ('el puente de Palacio', PUENTE_P), ('el Molino de Villajur', MOLINO), ('el puente de Villajur', PUENTE_V),
         ('la iglesia', IGLESIA), ('la llegada por el monte', LLEGADA)]
vs = []
for nombre, (la, lo) in PASOS:
    v, d = vertice(la, lo, 40)
    vs.append(v); print(f'  paso por {nombre}: vértice del IGN a {d:.0f} m')
usadas = set()
tray = [vs[0]]
for a, b in zip(vs, vs[1:]):
    # sin repetir lo andado si hay otra forma (penaliza las aristas ya usadas)
    c = dijkstra(a, b, lambda u, v: 6 if (u, v) in usadas or (v, u) in usadas else 1)
    for u, v in zip(c, c[1:]): usadas.add((u, v))
    tray += c[1:]
P = np.array(tray)                              # (lat, lon)
Q = xy(P[:, 0], P[:, 1])
seg = np.hypot(*(Q[1:] - Q[:-1]).T)
largo = float(seg.sum())
print(f'vuelta: {len(P)} vértices · {largo:.0f} m')

# ¿qué tramos están también en OSM? (cada metro, a menos de 8 m de una vía de OSM con highway)
osm_seg = []
for t, nds in WAYS.values():
    if 'highway' not in t: continue
    g = [NOD[n] for n in nds if n in NOD]
    if len(g) > 1: osm_seg.append(xy([p[0] for p in g], [p[1] for p in g]))
A_ = np.concatenate([s[:-1] for s in osm_seg]); B_ = np.concatenate([s[1:] for s in osm_seg])


def dist_osm(p):
    ab = B_ - A_; t = np.clip(((p - A_) * ab).sum(1) / np.maximum((ab ** 2).sum(1), 1e-9), 0, 1)
    return float(np.hypot(*(A_ + ab * t[:, None] - p).T).min())


# ------------------------------------------------------------------ 5. muestreo cada 2 m, cotas y adelgazado
M = np.concatenate([[0], np.cumsum(seg)])
md = np.arange(0, largo, 2.0); md = np.append(md, largo)
dx = np.interp(md, M, Q[:, 0]); dz = np.interp(md, M, Q[:, 1])
dla = CLAT - dz / kz; dlo = CLON + dx / kx
dh = altura_geo(dla, dlo)
k_ = np.ones(11) / 11
dhs = np.convolve(np.pad(dh, 5, mode='edge'), k_, mode='valid')
en_osm = np.array([dist_osm(np.array([a, b])) < 8 for a, b in zip(dx, dz)])
fuente = np.where(en_osm, 'osm+ign', 'ign')
# tramos por fuente
tramos = []
for i in range(len(md)):
    if not tramos or tramos[-1]['fuente'] != fuente[i]: tramos.append({'fuente': str(fuente[i]), 'desde': float(md[i]), 'hasta': float(md[i])})
    tramos[-1]['hasta'] = float(md[i])
tramos = [t for t in tramos if t['hasta'] - t['desde'] > 12]
for t in tramos: t['desde'] = round(t['desde']); t['hasta'] = round(t['hasta'])
print('tramos:', ', '.join(f"{t['desde']}–{t['hasta']} m {t['fuente']}" for t in tramos))
# adelgazado (DP a 0,6 m) + ningún hueco de más de 8 m (la cámara va a ras de suelo)
keep = dp(np.stack([dx, dz], 1), 0.6)
idx = np.flatnonzero(keep); extra = []
for a, b in zip(idx, idx[1:]):
    n = int((md[b] - md[a]) // 8)
    extra += [a + (b - a) * k // (n + 1) for k in range(1, n + 1)]
idx = np.unique(np.concatenate([idx, extra]).astype(int))
ruta = [[round(float(dlo[i]), 6), round(float(dla[i]), 6), round(float(dhs[i]), 1), round(float(md[i]), 1)] for i in idx]
print(f'ruta adelgazada: {len(ruta)} puntos')

sub = np.clip(np.diff(dhs), 0, None).sum(); baj = np.clip(-np.diff(dhs), 0, None).sum()
cmin, cmax = float(dhs.min()), float(dhs.max())
# tiempo a pie (función de Tobler, que da ~5 km/h en llano), redondeado; es una estimación, no una medida
m20 = np.append(np.arange(0, largo, 20.0), largo); h20 = np.interp(m20, md, dhs)      # a pasos de 20 m (sin el ruido del MDT)
pend = np.diff(h20) / np.diff(m20)
vel = 6 * np.exp(-3.5 * np.abs(pend + 0.05)) * 1000 / 60            # m/min
minutos = float((np.diff(m20) / vel).sum())
print(f'largo {largo:.0f} m · sube {sub:.0f} m · baja {baj:.0f} m · cotas {cmin:.0f}–{cmax:.0f} m · ~{minutos:.0f} min a pie (Tobler)')

# ------------------------------------------------------------------ 6. hitos


def en_ruta(la, lo, desde=0.0, hasta=None):
    p = xy(la, lo); d = np.hypot(dx - p[0], dz - p[1]); msk = (md >= desde) & (md <= (hasta if hasta is not None else largo))
    d = np.where(msk, d, 1e9); i = int(d.argmin()); return i, float(d[i])


hitos = []


def hito(nombre, tipo, la, lo, detalle='', fuente_='', desde=0.0, hasta=None, maximo=60, sobre=False):
    i, d = en_ruta(la, lo, desde, hasta)
    assert d < maximo, f'{nombre}: a {d:.0f} m del camino'
    h = {'nombre': nombre, 'm': round(float(md[i]), 1), 'lat': round(float(dla[i]) if sobre else la, 6), 'lon': round(float(dlo[i]) if sobre else lo, 6),
         'cota': round(float(dhs[i])), 'tipo': tipo, 'aMetros': round(d), 'fuente': fuente_}
    if detalle: h['detalle'] = detalle
    hitos.append(h); print(f"  hito {h['m']:>6.0f} m · {nombre} ({tipo}) a {d:.0f} m del camino · {h['cota']} m")
    return h


hito('Apartamentos Sierra', 'casa', CLAT, CLON, 'Palacio de Naviego, 10', 'Catastro', 0, 10, maximo=40)
h1 = hito('Puente sobre el Naviego', 'puente', *PUENTE_P, 'el río Naviego (Ríu Naviegu) pasa bajo el camino', 'OSM way/83053795 (bridge=yes)', 0, largo * 0.4, maximo=12, sobre=True)
if float(haversine(*MOL_DIO, *PUENTE_P)) < 120:
    hito('Molino Dionisiu', 'molino', *MOL_DIO, 'molino de la orilla del Naviego; nombre del IGN', 'IGN, Nomenclátor (BTN25)', 0, largo * 0.4, maximo=80)
hv = hito('Villajur', 'pueblo', *VILLAJUR, 'Viḷḷaxur en OpenStreetMap; Vil.laxur en el IGN', f"OSM node (place={t_vj.get('place')})", h1['m'], largo * 0.6, maximo=90)
hm = hito('Molino de Villajur', 'molino', *MOLINO, 'el antiguo molino de maquila; hoy, según su web, centro de alevinaje de trucha de la Asociación de pescadores de Cangas',
          'OSM way/1448079465 (man_made=watermill) · IGN «Molino Vichaxur»', h1['m'], largo * 0.6, maximo=40)
h2 = hito('Puente de Villajur', 'puente', *PUENTE_V, 'vuelve a cruzar el Naviego', 'OSM way/83053785 (bridge=yes)', hm['m'] - 5, largo * 0.7, maximo=12, sobre=True)
hi = hito('Iglesia de San Vicente de Naviego', 'iglesia', *IGLESIA, 'la iglesia parroquial que cita su web', 'OSM node/13286251983 y su edificio (building=church)', h2['m'], largo * 0.8, maximo=40)
hito('Riegla de Naviegu', 'pueblo', *RIEGLA, '', f"OSM node (place={t_rg.get('place')}) · IGN «Riegla de Naviegu»", h2['m'], largo * 0.85, maximo=140)
# el monte: dónde entra el camino en el bosque (el primer tramo «solo IGN» tras la iglesia) y dónde sale (Palacio)
tr_monte = next(t for t in tramos if t['fuente'] == 'ign' and t['desde'] > hi['m'])
i0 = int(np.searchsorted(md, tr_monte['desde']))
hito('Por el monte', 'monte', float(dla[i0]), float(dlo[i0]), '«Desde allí, se atraviesa el monte para regresar» (su web). Camino de la red del IGN; no está en OpenStreetMap',
     'IGN, red de transporte (IGR-RT)', tr_monte['desde'] - 1, tr_monte['desde'] + 1, maximo=3, sobre=True)
hito('Apartamentos Sierra', 'llegada', CLAT, CLON, 'de vuelta en casa: el camino del monte acaba en su aparcamiento', 'Catastro · IGN', largo - 40, largo, maximo=40)
hitos.sort(key=lambda h: h['m'])

# ------------------------------------------------------------------ 7. el río y el arroyo (OSM), recortados a la zona


def linea(wids, S_, N_, O_, E_):
    out = []
    for w in wids:
        g = [p for p in wgeo(w) if S_ <= p[0] <= N_ and O_ <= p[1] <= E_]
        if out and g and float(haversine(*out[-1][-1][::-1], *g[0])) > 40: pass
        out.append([[round(p[1], 6), round(p[0], 6)] for p in g])
    return [l for l in out if len(l) > 1]


caja = (43.0610, 43.0800, -6.5600, -6.5380)
rio = linea(['83048072', '217555365'], *caja)
arroyo_w = [w for w, (t, _) in WAYS.items() if t.get('waterway') in ('stream', 'river') and t.get('name') and t.get('name') != 'Ríu Naviegu']
arroyos = [{'nombre': WAYS[w][0]['name'], 'osm': 'way/' + w, 'linea': l} for w in arroyo_w for l in linea([w], *caja)]
# el arroyo: el camino lo cruza por el puente de OSM way/1448079459 (bridge=yes, noname=yes), al sur de la iglesia.
# Nombre: «Reguero de Vallelmonte» en el Nomenclátor del IGN; «Regueiro de Aḷḷemonte» en OSM.
exige('1448079459', bridge='yes')
PUENTE_A = centro('1448079459')
i_a, d_a = en_ruta(*PUENTE_A, hi['m'], largo)
d_arroyo = min(float(np.hypot(*(xy(np.array(l)[:, 1], np.array(l)[:, 0]) - xy(*PUENTE_A)).T).min()) for a_ in arroyos for l in [a_['linea']])
print(f'  puente del arroyo: a {d_a:.0f} m del camino (m {md[i_a]:.0f}); la línea del arroyo de OSM pasa a {d_arroyo:.0f} m del puente')
if d_a < 12 and 'Reguero de Vallelmonte' in NGBE:
    hitos.append({'nombre': 'Reguero de Vallelmonte', 'm': round(float(md[i_a]), 1), 'lat': round(float(dla[i_a]), 6), 'lon': round(float(dlo[i_a]), 6),
                  'cota': round(float(dhs[i_a])), 'tipo': 'arroyo', 'aMetros': round(d_a), 'fuente': 'OSM way/1448079459 (puente) · IGN, Nomenclátor (BTN25)',
                  'detalle': 'el camino lo cruza por un puente; «Regueiro de Aḷḷemonte» en OpenStreetMap'})
hitos.sort(key=lambda h: h['m'])

# ------------------------------------------------------------------ salida
salida = {
    'nombre': 'La vuelta por Villajur',
    'ruta': ruta,
    'hitos': hitos,
    'largo_m': round(largo),
    'desnivel_m': round(float(sub)), 'subida_m': round(float(sub)), 'bajada_m': round(float(baj)),
    'cotaMin': round(cmin), 'cotaMax': round(cmax),
    'minutos': int(round(minutos / 5) * 5),
    'tramos': tramos,
    'casa': {'lat': CLAT, 'lon': CLON, 'cota': CASA['cota']},
    'rio': {'nombre': 'río Naviego', 'nombreAst': 'Ríu Naviegu', 'osm': ['way/83048072', 'way/217555365'], 'lineas': rio},
    'arroyos': arroyos,
    'edificios': {
        'molino': {'osm': 'way/1448079465', 'nombre': 'Molino de Villajur', 'planta': [[round(p[1], 7), round(p[0], 7)] for p in wgeo('1448079465')]},
        'iglesia': {'osm': 'way/1448079462', 'nombre': 'Iglesia de San Vicente de Naviego', 'planta': [[round(p[1], 7), round(p[0], 7)] for p in wgeo('1448079462')]},
    },
    'nota': ('La ruta circular que propone su web (página Entorno): de la casa al puente de Palacio sobre el Naviego, por la orilla '
             'este hasta Villajur y su molino (centro de alevinaje), por el puente de Villajur a la iglesia de San Vicente, en Riegla, '
             'y de vuelta a Palacio atravesando el monte. Trazado: el camino más corto por la red de transporte del IGN que pasa por '
             'esos puntos en ese orden; los tramos marcados «ign» no están en OpenStreetMap. «Camino Real» y «Paseo de Villajur», los '
             'nombres de su web, no figuran en OSM ni en el Nomenclátor del IGN: no se ponen sobre ningún tramo. Cotas del MDT05 del '
             'IGN suavizadas ±10 m. Los minutos son una estimación a pie (función de Tobler), no una medida.'),
    'fuentes': ('Caminos: Información Geográfica de Referencia · Redes de Transporte (IGN/CNIG, CC BY 4.0) y © colaboradores de '
                'OpenStreetMap (ODbL). Nombres: OSM y Nomenclátor Geográfico Básico de España (IGN, CC BY 4.0). Relieve: MDT05 del IGN '
                '(CC BY 4.0). Casa: Catastro.'),
    'fecha': time.strftime('%Y-%m-%d'),
}
(DATA / 'lugar-ruta.json').write_text(json.dumps(salida, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(f"escrito data/lugar-ruta.json · {len(ruta)} puntos · {len(hitos)} hitos · {(DATA / 'lugar-ruta.json').stat().st_size // 1024} KB")
