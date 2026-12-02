# Letras AUTOALOJADAS de la versión B (SIL OFL): baja de Google Fonts los woff2 latin y latin-ext y escribe
# css/fuentes.css. Comprueba €, ñ, tildes, ¡ ¿ « ». Mide el ancho de «SIERRA» en la display (construir.mjs lo usa para
# que el nombre mida lo que pide data/portada-capas.json) y deja un TTF en ref/ para la imagen og.
#   python -I -X utf8 scripts/fuentes.py
# - Big Shoulders Display (SIL OFL, Patric King): display PESADA y estrecha (800-900) para el nombre que va detrás del
#   tejado: letras altas, así el monte y el tejado tapan su parte de abajo y se siguen leyendo. Y los titulares.
# - Rethink Sans (SIL OFL): el texto y las cifras (números tabulares).
# Ninguna es Anybody ni Onest (las de la versión actual). Big Shoulders sale en 2 webs de la cartera y Rethink Sans en 1
# (recuento del 2026-12-02 sobre los fuentes.css y las cabezas de WEBS NEGOCIOS).
import re, time, json, io, urllib.request, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import B

DEST = B / 'fuentes'; DEST.mkdir(exist_ok=True)
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'
FAMILIAS = [
    ('Big Shoulders Display', 'family=Big+Shoulders+Display:wght@700..900', 'bigshoulders'),
    ('Rethink Sans', 'family=Rethink+Sans:wght@400..700', 'rethink'),
]


def pedir(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60) as r:
        return r.read()


css = ['/* Letras autoalojadas (scripts/fuentes.py). SIL Open Font License 1.1: Big Shoulders Display y Rethink Sans.\n   Subconjuntos latin y latin-ext de Google Fonts. */']
for nombre, consulta, corto in FAMILIAS:
    hoja = pedir('https://fonts.googleapis.com/css2?' + consulta + '&display=swap').decode('utf-8')
    for sub, bloque in re.findall(r'/\* ([a-z-]+) \*/\s*(@font-face \{.*?\})', hoja, re.S):
        if sub not in ('latin', 'latin-ext'): continue
        url = re.search(r'url\((https://[^)]+\.woff2)\)', bloque).group(1)
        peso = re.search(r'font-weight: ([\d ]+)', bloque).group(1).strip()
        rango = re.search(r'unicode-range: ([^;]+);', bloque).group(1)
        f = f'{corto}-{sub}.woff2'
        if not (DEST / f).exists():
            (DEST / f).write_bytes(pedir(url)); time.sleep(0.4)
        css.append(f'@font-face {{ font-family: "{nombre}"; font-style: normal; font-weight: {peso}; font-display: swap; src: url(../fuentes/{f}) format("woff2"); unicode-range: {rango}; }}')
# reservas con proporciones parecidas, para que no salte al cargar
css.append('@font-face { font-family: "Big Shoulders reserva"; src: local("Arial Narrow Bold"), local("Impact"), local("Arial"); size-adjust: 92%; ascent-override: 96%; descent-override: 24%; line-gap-override: 0%; }')
css.append('@font-face { font-family: "Rethink reserva"; src: local("Arial"); size-adjust: 100%; ascent-override: 98%; descent-override: 26%; line-gap-override: 0%; }')
(B / 'css').mkdir(exist_ok=True)
(B / 'css/fuentes.css').write_text('\n'.join(css) + '\n', encoding='utf-8')

from fontTools.ttLib import TTFont
NECESARIOS = '€ñÑáéíóúüÁÉÍÓÚ¡¿«»·ª'
for f in sorted(DEST.glob('*-latin.woff2')):
    cmap = TTFont(f).getBestCmap()
    faltan = [c for c in NECESARIOS if ord(c) not in cmap]
    print(' ', f.name, f.stat().st_size // 1024, 'KB', 'FALTAN: ' + ' '.join(faltan) if faltan else 'glifos bien (€ ñ tildes ¡ ¿ « »)')

# el ancho de «SIERRA» en la display, a peso 900, en em (con la instancia del peso de verdad)
from fontTools.varLib import instancer
fuente = TTFont(DEST / 'bigshoulders-latin.woff2')
if 'fvar' in fuente:
    fuente = instancer.instantiateVariableFont(fuente, {'wght': 900})
upm = fuente['head'].unitsPerEm
cmap, hmtx = fuente.getBestCmap(), fuente['hmtx']
ancho = sum(hmtx[cmap[ord(c)]][0] for c in 'SIERRA') / upm
os2 = fuente['OS/2']
# el rótulo de la portada se sirve como TRAZADO SVG (una letra por trazado, para que suban de una en una desde detrás
# del tejado): medidas exactas de la línea de base y nada que esperar de la letra web. Coordenadas en milésimas de em,
# con y hacia abajo y la línea de base en y = alto.
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
glifos = fuente.getGlyphSet()
alto = round(os2.sCapHeight / upm * 1000) + 6
x, letras = 0, []
for c in 'SIERRA':
    nombre = cmap[ord(c)]
    pen = SVGPathPen(glifos, lambda v: ('%.1f' % v).rstrip('0').rstrip('.'))
    glifos[nombre].draw(TransformPen(pen, (1000 / upm, 0, 0, -1000 / upm, x, alto)))
    letras.append({'letra': c, 'x': round(x, 1), 'ancho': round(hmtx[nombre][0] * 1000 / upm, 1), 'd': pen.getCommands()})
    x += hmtx[nombre][0] * 1000 / upm
medidas = {'texto': 'SIERRA', 'ancho_em': round(ancho, 4), 'mayus_em': round(os2.sCapHeight / upm, 4), 'peso': 900,
           'viewBox': [0, 0, round(x, 1), alto], 'letras': letras}
(B / 'fuentes/medidas.json').write_text(json.dumps(medidas, indent=1), encoding='utf-8')
print('  SIERRA a 900:', medidas)
(B / 'ref').mkdir(exist_ok=True)
fuente.flavor = None
fuente.save(B / 'ref/bigshoulders-900.ttf')
print('→ css/fuentes.css, fuentes/*.woff2, fuentes/medidas.json (y ref/bigshoulders-900.ttf para la og)')
