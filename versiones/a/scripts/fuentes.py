# Letras AUTOALOJADAS de la versión A «Mundo» (SIL OFL). Baja de Google Fonts los woff2 latin y latin-ext y escribe
# css/fuentes.css.   python -I -X utf8 scripts/fuentes.py   (desde versiones/a/)
# - Spline Sans (SIL OFL): grotesca técnica sin remate, de dibujo algo cuadrado; titulares y texto.
# - Spline Sans Mono (SIL OFL): la mono de la misma familia, para las cifras, las cotas y las coordenadas.
# Ninguna estaba en la cartera el 2026-12-02 (ni Anybody ni Onest, que son de la web actual). Comprueba € ñ tildes ¡ ¿ « ».
import re, time, urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
DEST = RAIZ / 'fuentes'
DEST.mkdir(exist_ok=True)
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'
FAMILIAS = [
    ('Spline Sans', 'family=Spline+Sans:wght@300..700', 'spline'),
    ('Spline Sans Mono', 'family=Spline+Sans+Mono:wght@300..700', 'spline-mono'),
]


def pedir(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


css = ['/* Letras autoalojadas (scripts/fuentes.py). SIL Open Font License 1.1: Spline Sans y Spline Sans Mono.\n   Subconjuntos latin y latin-ext de Google Fonts. */']
for nombre, consulta, corto in FAMILIAS:
    hoja = pedir('https://fonts.googleapis.com/css2?' + consulta + '&display=swap').decode('utf-8')
    n = 0
    for sub, bloque in re.findall(r'/\* ([a-z-]+) \*/\s*(@font-face \{.*?\})', hoja, re.S):
        if sub not in ('latin', 'latin-ext'):
            continue
        url = re.search(r'url\((https://[^)]+\.woff2)\)', bloque).group(1)
        estilo = re.search(r'font-style: (\w+)', bloque).group(1)
        peso = re.search(r'font-weight: ([\d ]+)', bloque).group(1).strip()
        rango = re.search(r'unicode-range: ([^;]+);', bloque).group(1)
        f = f'{corto}-{sub}.woff2'
        if not (DEST / f).exists():
            (DEST / f).write_bytes(pedir(url)); time.sleep(0.4)
        css.append(f'@font-face {{ font-family: "{nombre}"; font-style: {estilo}; font-weight: {peso}; font-display: swap; src: url(../fuentes/{f}) format("woff2"); unicode-range: {rango}; }}')
        n += 1
    print(nombre, n, 'ficheros')
# reservas con proporciones parecidas (evitan el salto al cargar)
css.append('@font-face { font-family: "Spline reserva"; src: local("Arial"); size-adjust: 103%; ascent-override: 94%; descent-override: 24%; line-gap-override: 0%; }')
css.append('@font-face { font-family: "Spline Mono reserva"; src: local("Consolas"), local("Courier New"); size-adjust: 100%; ascent-override: 92%; descent-override: 24%; line-gap-override: 0%; }')
(RAIZ / 'css').mkdir(exist_ok=True)
(RAIZ / 'css/fuentes.css').write_text('\n'.join(css) + '\n', encoding='utf-8')

from fontTools.ttLib import TTFont
NECESARIOS = '€ñÑáéíóúüÁÉÍÓÚ¡¿«»º·×²'
for f in sorted(DEST.glob('*-latin.woff2')):
    try:
        cmap = TTFont(f).getBestCmap()
    except Exception as e:
        print(' ', f.name, 'no se puede abrir (¿falta brotli?):', e); continue
    faltan = [c for c in NECESARIOS if ord(c) not in cmap]
    print(' ', f.name, f.stat().st_size // 1024, 'KB', 'faltan: ' + ' '.join(faltan) if faltan else 'glifos bien')
print('→ css/fuentes.css, fuentes/*.woff2')
