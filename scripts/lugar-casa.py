# «¿Dónde está la casa?» · fija Palacio de Naviego 10 con el Catastro y la ortofoto PNOA y escribe data/lugar-casa.json
# (contrato del ENCARGO: { lat, lon, cota, fuente, catastro }; Web lo usa para las distancias de OSRM y el mapa).
#
#   1. Catastro, callejero: «LG PALACIU 10» (Cangas del Narcea) → referencia catastral, uso, superficies y año.
#      (En el Catastro el pueblo se llama PALACIU; no hay ninguna vía «PALACIO DE NAVIEGO».)
#   2. Catastro, coordenadas: qué hay bajo las coordenadas de su web (43.068502, −6.546838) y el centro de la parcela.
#   3. Catastro INSPIRE (wfsBU): la planta del edificio y sus partes (BuildingPart, con plantas) → el punto de la casa.
#   4. OpenStreetMap: el nodo del pueblo, el río Naviego y el camino de delante.
#   5. MDT05 del IGN: la cota del centro.
#   6. Ortofoto PNOA (WMTS, z19 ≈ 0,22 m/px): lámina con la planta, las partes y las coordenadas de su web encima, para
#      mirarla (ref/raw/lugar-casa-orto.png; no viaja a la web).
#   7. Horizonte desde el patio (360 rumbos, MDT05/MDT25): para saber en el 3D si el sol está detrás del monte.
#
# Uso: python -I -X utf8 scripts/lugar-casa.py
import json, math, re, runpy, time, pathlib, urllib.parse
import numpy as np
from PIL import Image, ImageDraw

C = runpy.run_path(str(pathlib.Path(__file__).with_name('lugar-comun.py')))
R, CACHE, DATA, bajar, altura_geo, haversine = C['R'], C['CACHE'], C['DATA'], C['bajar'], C['altura_geo'], C['haversine']
OVC = 'https://ovc.catastro.meh.es/ovcservweb/OVCSWLocalizacionRC/'
MUN = urllib.parse.quote('CANGAS DEL NARCEA')
WEB = C['WEB_SIERRA']


def txt(xml, etiqueta):
    return re.findall(rf'<{etiqueta}>([^<]*)</{etiqueta}>', xml)


# ------------------------------------------------------------------ 1. «LG PALACIU 10» en el callejero
x = bajar(OVC + f'OVCCallejero.asmx/Consulta_DNPLOC?Provincia=ASTURIAS&Municipio={MUN}&Sigla=LG&Calle=PALACIU&Numero=10'
          '&Bloque=&Escalera=&Planta=&Puerta=', CACHE / 'dnploc-10.xml', minimo=300).decode('utf-8')
RC = txt(x, 'pc1')[0] + txt(x, 'pc2')[0]
DIR = txt(x, 'ldt')[0].strip()
USO, M2, ANIO = txt(x, 'luso')[0], int(txt(x, 'sfc')[0]), int(txt(x, 'ant')[0])
PLANTAS = list(zip(txt(x, 'pt')[1:], txt(x, 'lcd'), map(int, txt(x, 'stl'))))
print(f'Palaciu 10: {RC} · «{DIR}» · {USO} · {M2} m² · {ANIO} · {PLANTAS}')
assert RC == 'Q20401000PH97B', 'Palaciu 10 ya no es la parcela Q20401000PH97B'
assert '33818' in DIR

x = bajar(OVC + f'OVCCoordenadas.asmx/Consulta_CPMRC?Provincia=&Municipio=&SRS=EPSG:4326&RC={RC}', CACHE / f'cpmrc-{RC}.xml', minimo=200).decode('utf-8')
CENTRO_PARCELA = (float(txt(x, 'ycen')[0]), float(txt(x, 'xcen')[0]))

# ------------------------------------------------------------------ 2. ¿qué hay bajo las coordenadas de su web?
x = bajar(OVC + f'OVCCoordenadas.asmx/Consulta_RCCOOR_Distancia?SRS=EPSG:4326&Coordenada_X={WEB[1]}&Coordenada_Y={WEB[0]}',
          CACHE / 'rccoor-web.xml', minimo=200).decode('utf-8')
cerca = [(l.strip(), float(d)) for l, d in zip(txt(x, 'ldt'), txt(x, 'dis'))]
BAJO_WEB = cerca[0][0]
BAJO_WEB_CORTO = re.sub(r'^LG (\w+) (\d+).*$', lambda m: m.group(1).title() + ' ' + m.group(2), BAJO_WEB)
D_10_DESDE_WEB = next((d for l, d in cerca if 'PALACIU 10 ' in l), None)
print(f'las coordenadas de su web caen en «{BAJO_WEB}»; Palaciu 10 está a {D_10_DESDE_WEB} m (distancia del Catastro a la parcela)')

# ------------------------------------------------------------------ 3. la planta del edificio y sus partes (INSPIRE)
la0, lo0 = CENTRO_PARCELA
S_, O_, N_, E_ = round(la0 - 0.0025, 5), round(lo0 - 0.0035, 5), round(la0 + 0.0025, 5), round(lo0 + 0.0035, 5)
todos = C['poligonos'](C['wfs_bu']('BU:Building', S_, O_, N_, E_, 'bu-palacio.xml'))
casa = [p for p in todos if p['id'] == RC]
assert len(casa) == 1 and len(casa[0]['anillos']) == 1, 'la casa ya no es un solo edificio de un anillo'
anillo = casa[0]['anillos'][0]
lat_c, lon_c, AREA = C['centroide_geo'](anillo)
CASA = (lat_c, lon_c)
kx = 111320 * math.cos(math.radians(lat_c)); kz = 110950
loc = lambda la, lo: (round((lo - lon_c) * kx, 2), round((lat_c - la) * kz, 2))      # x al este, z al sur (m)

xml = C['wfs_bu']('BU:BuildingPart', round(la0 - 0.0012, 5), round(lo0 - 0.0016, 5), round(la0 + 0.0012, 5), round(lo0 + 0.0016, 5), 'bp-palacio.xml')
partes = []
for f in re.findall(r'<(?:gml:featureMember|wfs:member|member)>(.*?)</(?:gml:featureMember|wfs:member|member)>', xml, re.S):
    lid = re.search(r'localId>([^<]+)', f).group(1)
    if not lid.startswith(RC): continue
    nf = re.search(r'numberOfFloorsAboveGround>(\d+)', f); nb = re.search(r'numberOfFloorsBelowGround>(\d+)', f)
    v = list(map(float, re.findall(r'<gml:posList[^>]*>([^<]+)', f)[0].split()))
    an = [(v[i], v[i + 1]) for i in range(0, len(v), 2)]
    a = C['centroide_geo'](an)[2]
    partes.append({'id': lid.split('_')[-1], 'plantas': int(nf.group(1)) if nf else 1, 'bajo': int(nb.group(1)) if nb else 0,
                   'm2': round(a, 1), 'planta': [loc(la, lo) for la, lo in an[:-1]]})
partes.sort(key=lambda p: -p['m2'])
print(f'casa (centro de la planta): {lat_c:.6f}, {lon_c:.6f} · {AREA:.1f} m² · partes: ' +
      ', '.join(f"{p['id']} {p['m2']} m² {p['plantas']} pl." for p in partes))
d_parcela = float(haversine(*CENTRO_PARCELA, *CASA)); d_web = float(haversine(*WEB, *CASA))
print(f'  a {d_parcela:.1f} m del centro de la parcela · a {d_web:.0f} m de las coordenadas de su web')

# lado largo y rumbo del edificio (rectángulo mínimo de toda la planta)
Pm = [loc(la, lo) for la, lo in anillo[:-1]]
rect = C['rect_orientado'](Pm)
rumbo_largo = (90 + math.degrees(rect['ang'])) % 180      # rumbo geográfico del lado largo (0 = N)
print(f"  rectángulo mínimo: {rect['lu']} × {rect['lv']} m, lado largo a {rumbo_largo:.0f}°")

# ------------------------------------------------------------------ 4. OpenStreetMap alrededor
Q = f'''[out:json][timeout:60];(
 way["highway"](around:300,{lat_c},{lon_c});
 way["waterway"](around:400,{lat_c},{lon_c});
 node["place"](around:800,{lat_c},{lon_c});
);out geom tags;'''
j = C['overpass'](Q, 'osm-casa.json')
assert j, 'Overpass no responde en ningún espejo'
pueblo = next(e for e in j['elements'] if e['type'] == 'node' and e.get('tags', {}).get('name:es') == 'Palacio de Naviego')
d_pueblo = float(haversine(pueblo['lat'], pueblo['lon'], *CASA))


def mas_cerca(pred):
    best = None
    for e in j['elements']:
        t = e.get('tags', {})
        if e['type'] != 'way' or not pred(t): continue
        Qm = np.array([loc(g['lat'], g['lon']) for g in e['geometry']])
        a_, b_ = Qm[:-1], Qm[1:]; ab = b_ - a_
        tt = np.clip(((-a_[:, 0]) * ab[:, 0] + (-a_[:, 1]) * ab[:, 1]) / np.maximum((ab ** 2).sum(1), 1e-9), 0, 1)
        px, pz = a_[:, 0] + ab[:, 0] * tt, a_[:, 1] + ab[:, 1] * tt
        d = np.hypot(px, pz); i = int(d.argmin())
        if best is None or d[i] < best['aMetros']:
            best = dict(osm='way/' + str(e['id']), nombre=t.get('name:es', t.get('name', '')), tipo=t.get('highway', t.get('waterway')),
                        aMetros=round(float(d[i]), 1), haciaRumbo=round(math.degrees(math.atan2(px[i], -pz[i])) % 360))
    return best


rio = mas_cerca(lambda t: t.get('waterway') == 'river')
calle = mas_cerca(lambda t: 'highway' in t)
print(f"río «{rio['nombre']}» ({rio['osm']}): a {rio['aMetros']} m, hacia el {rio['haciaRumbo']}° · "
      f"camino más cercano {calle['osm']} ({calle['tipo']}) a {calle['aMetros']} m · nodo del pueblo a {d_pueblo:.0f} m")

# ------------------------------------------------------------------ 5. cota (MDT05)
h_casa = float(altura_geo([lat_c], [lon_c])[0])
h_web = float(altura_geo([WEB[0]], [WEB[1]])[0])
print(f'cota MDT05: centro de la casa {h_casa:.1f} m (en las coordenadas de su web, {h_web:.1f} m)')

# ------------------------------------------------------------------ 6. lámina de la ortofoto (para mirarla)
z = 19


def tes(lat, lon):
    n = 2 ** z
    return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n


xt, yt = tes(*CASA); x0, y0 = int(xt) - 2, int(yt) - 2
im = Image.new('RGB', (256 * 5, 256 * 5))
for i in range(5):
    for k in range(5):
        url = ('https://www.ign.es/wmts/pnoa-ma?service=WMTS&request=GetTile&version=1.0.0&layer=OI.OrthoimageCoverage&style=default'
               f'&format=image/jpeg&tilematrixset=GoogleMapsCompatible&tilematrix={z}&tilerow={y0 + k}&tilecol={x0 + i}')
        bajar(url, CACHE / f'pnoa-z{z}-{x0 + i}-{y0 + k}.jpg', minimo=1500)
        im.paste(Image.open(CACHE / f'pnoa-z{z}-{x0 + i}-{y0 + k}.jpg'), (256 * i, 256 * k))
px_ = lambda la, lo: ((tes(la, lo)[0] - x0) * 256, (tes(la, lo)[1] - y0) * 256)
d = ImageDraw.Draw(im)
for p in todos:
    for an in p['anillos']:
        d.line([px_(la, lo) for la, lo in an], fill=(255, 230, 0) if p['id'] == RC else (0, 220, 255), width=1)
for e in j['elements']:
    t = e.get('tags', {})
    if e['type'] == 'way':
        d.line([px_(g['lat'], g['lon']) for g in e['geometry']], fill=(0, 120, 255) if t.get('waterway') else (255, 60, 60), width=1)
for (la, lo), col in ((WEB, (255, 0, 0)), (CASA, (255, 230, 0))):
    cx_, cy_ = px_(la, lo); d.ellipse([cx_ - 4, cy_ - 4, cx_ + 4, cy_ + 4], outline=col, width=2)
cx_, cy_ = px_(*CASA)
im.crop((int(cx_) - 200, int(cy_) - 200, int(cx_) + 200, int(cy_) + 200)).resize((800, 800), Image.LANCZOS).save(R / 'ref' / 'raw' / 'lugar-casa-orto.png')
print('lámina: ref/raw/lugar-casa-orto.png (amarillo: la casa y su centro; azul claro: vecinos; rojo: caminos y el punto de su web)')

# ------------------------------------------------------------------ 7. el horizonte desde el patio
# Ángulo (°) del relieve sobre la horizontal en cada rumbo (0..359), visto a 1,6 m sobre el suelo junto a la casa.
# MDT05 hasta donde llega su caja y MDT25 más allá, hasta 25 km; con curvatura y refracción normal (k = 0,13).
h_ojo = h_casa + 1.6
dist = np.concatenate([np.arange(25, 2000, 10), np.arange(2000, 25000, 40)]).astype(float)
R_EF = C['R_TIERRA'] / (1 - 0.13)
horiz = []
for az in range(360):
    a = math.radians(az)
    la_ = lat_c + dist * math.cos(a) / kz; lo_ = lon_c + dist * math.sin(a) / kx
    hh = altura_geo(la_, lo_) - dist ** 2 / (2 * R_EF)
    horiz.append(round(float(np.degrees(np.nanmax(np.arctan2(hh - h_ojo, dist)))), 1))
print(f'horizonte desde la casa: mín {min(horiz)}° (al {horiz.index(min(horiz))}°) · máx {max(horiz)}° (al {horiz.index(max(horiz))}°) · '
      f'este {horiz[90]}° · sur {horiz[180]}° · oeste {horiz[270]}° · norte {horiz[0]}°')

# ------------------------------------------------------------------ salida
salida = {
    'lat': round(lat_c, 6), 'lon': round(lon_c, 6), 'cota': round(h_casa),
    'fuente': ('Catastro (callejero «LG PALACIU 10», 33818 Cangas del Narcea, y planta INSPIRE del edificio; centro de la planta) · '
               'cota del MDT05 del IGN (CC BY 4.0) · comprobado sobre la ortofoto PNOA (IGN, CC BY 4.0) y con OpenStreetMap (ODbL)'),
    'catastro': RC,
    'direccion': 'Palacio de Naviego, 10 · 33818 Cangas del Narcea (Asturias)',
    'web': {
        'lat': WEB[0], 'lon': WEB[1], 'aMetros': round(d_web), 'catastroBajo': BAJO_WEB,
        'nota': (f'Las coordenadas de su página Ubicación caen en «{BAJO_WEB_CORTO}» del Catastro (la casa de al lado), a {d_web:.0f} m del centro '
                 'de su casa. Para el GPS y las rutas, mejor las de este fichero.'),
    },
    'edificio': {
        'm2Planta': round(AREA, 1), 'largo': rect['lu'], 'fondo': rect['lv'], 'rumboLargo': round(rumbo_largo),
        'catastro': {'uso': USO, 'm2': M2, 'anio': ANIO, 'construcciones': [{'planta': p, 'uso': u, 'm2': s} for p, u, s in PLANTAS]},
        'partes': partes,
        'nota': ('Coordenadas de «partes» en metros desde el centro de la planta (x al este, z al sur). Las plantas sobre rasante son las '
                 'del Catastro (BuildingPart). El Catastro registra una sola parcela urbana de 343 m² (la planta del edificio): el jardín, '
                 'el patio y la panera quedan fuera de ella. El año (1920) es el del Catastro; su web habla de más de 250 años.'),
    },
    'pueblo': {'osm': 'node/' + str(pueblo['id']), 'nombre': pueblo['tags'].get('name:es'), 'nombreAst': pueblo['tags'].get('name'),
               'lat': pueblo['lat'], 'lon': pueblo['lon'], 'aMetros': round(d_pueblo)},
    'rio': {k: rio[k] for k in ('osm', 'nombre', 'aMetros', 'haciaRumbo')},
    'camino': {k: calle[k] for k in ('osm', 'tipo', 'aMetros', 'haciaRumbo')},
    'horizonte': {
        'grados': horiz,
        'nota': ('horizonte.grados[r] = ángulo en grados sobre la horizontal del monte en el rumbo r (0 = norte, horario, de 1 en 1), visto '
                 'a 1,6 m del suelo en la casa. El sol se ve si su altura supera horizonte.grados[round(acimut) % 360]. MDT05/MDT25 del IGN, '
                 'con curvatura y refracción; sin árboles ni casas.'),
    },
    'nota': (f'«LG PALACIU 10» (33818) en el Catastro es la parcela {RC}: residencial, {M2} m² construidos (vivienda {PLANTAS[0][2]} m² en '
             f'planta baja, almacén en semisótano y almacén en la primera), año {ANIO}. Planta del edificio de {AREA:.0f} m² en forma de L, '
             f'en el lado oeste del Ríu Naviegu (a {rio["aMetros"]:.0f} m). En la ortofoto, tejados de pizarra que cuadran con la planta, el '
             'aparcamiento al suroeste, un césped cercado al sureste y una construcción de tejado a cuatro aguas al este, fuera de la parcela '
             '(¿la panera?). El nodo «Palaciu de Naviegu» de OSM está a ' f'{d_pueblo:.0f} m.'),
    'fecha': time.strftime('%Y-%m-%d'),
}
(DATA / 'lugar-casa.json').write_text(json.dumps(salida, ensure_ascii=False, indent=1), encoding='utf-8')
print('escrito data/lugar-casa.json')
