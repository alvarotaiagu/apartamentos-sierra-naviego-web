# Letras AUTOALOJADAS (encargo: «autoalojadas y con licencia SIL OFL»). Baja de Google Fonts los woff2 de los
# subconjuntos latin y latin-ext y escribe css/fuentes.css.   python -I -X utf8 scripts/fuentes.py
# (receta de ../valles-del-narcea-bimeda-web/scripts/fuentes.py)
# - Anybody (SIL OFL): grotesca de ancho y peso variables. Con el ancho al máximo y el peso al tope es la FORMA del
#   rótulo de lajas (scripts/lajas.py rellena cada letra con hiladas de piedra; usa su TTF); más estrecha, los
#   titulares y las cifras grandes. No se parece a la sans geométrica de su logo.
# - Onest (SIL OFL): el texto y las cifras pequeñas (números tabulares).
# Ninguna de las dos estaba en la cartera (2026-12-01). Comprueba €, ñ, tildes, ¡ ¿ y « ».
import re, time, urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
DEST = RAIZ / 'fuentes'
DEST.mkdir(exist_ok=True)
RAW = RAIZ / 'ref/raw/fuentes'
RAW.mkdir(parents=True, exist_ok=True)
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'
FAMILIAS = [
    ('Anybody', 'family=Anybody:wdth,wght@50..150,100..900', 'anybody'),
    ('Onest', 'family=Onest:wght@400..700', 'onest'),
]
TTF = {'Anybody.ttf': 'https://raw.githubusercontent.com/google/fonts/main/ofl/anybody/Anybody%5Bwdth%2Cwght%5D.ttf'}


def pedir(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


css = ['/* Letras autoalojadas (scripts/fuentes.py). SIL Open Font License 1.1: Anybody y Onest.\n   Subconjuntos latin y latin-ext de Google Fonts. */']
for nombre, consulta, corto in FAMILIAS:
    hoja = pedir('https://fonts.googleapis.com/css2?' + consulta + '&display=swap').decode('utf-8')
    n = 0
    for sub, bloque in re.findall(r'/\* ([a-z-]+) \*/\s*(@font-face \{.*?\})', hoja, re.S):
        if sub not in ('latin', 'latin-ext'):
            continue
        url = re.search(r'url\((https://[^)]+\.woff2)\)', bloque).group(1)
        estilo = re.search(r'font-style: (\w+)', bloque).group(1)
        peso = re.search(r'font-weight: ([\d ]+)', bloque).group(1).strip()
        ancho = re.search(r'font-stretch: ([\d% ]+)', bloque)
        rango = re.search(r'unicode-range: ([^;]+);', bloque).group(1)
        f = f'{corto}-{sub}.woff2'
        if not (DEST / f).exists():
            (DEST / f).write_bytes(pedir(url)); time.sleep(0.4)
        extra = f' font-stretch: {ancho.group(1).strip()};' if ancho else ''
        css.append(f'@font-face {{ font-family: "{nombre}"; font-style: {estilo}; font-weight: {peso};{extra} font-display: swap; src: url(../fuentes/{f}) format("woff2"); unicode-range: {rango}; }}')
        n += 1
    print(nombre, n, 'ficheros')
# letras de reserva con proporciones parecidas (evita el salto al cargar)
css.append('@font-face { font-family: "Anybody reserva"; src: local("Arial Black"), local("Arial"); size-adjust: 104%; ascent-override: 90%; descent-override: 24%; line-gap-override: 0%; }')
css.append('@font-face { font-family: "Onest reserva"; src: local("Arial"); size-adjust: 99%; ascent-override: 98%; descent-override: 26%; line-gap-override: 0%; }')
(RAIZ / 'css').mkdir(exist_ok=True)
(RAIZ / 'css/fuentes.css').write_text('\n'.join(css) + '\n', encoding='utf-8')
for f, url in TTF.items():
    if not (RAW / f).exists():
        (RAW / f).write_bytes(pedir(url))

from fontTools.ttLib import TTFont
NECESARIOS = '€ñÑáéíóúüÁÉÍÓÚ¡¿«»º·’ª'
for f in sorted(DEST.glob('*-latin.woff2')):
    try:
        cmap = TTFont(f).getBestCmap()
    except Exception as e:
        print(' ', f.name, 'no se puede abrir (¿falta brotli?):', e); continue
    faltan = [c for c in NECESARIOS if ord(c) not in cmap]
    print(' ', f.name, f.stat().st_size // 1024, 'KB', 'faltan: ' + ' '.join(faltan) if faltan else 'glifos bien')
cmap = TTFont(RAW / 'Anybody.ttf').getBestCmap()
print('  TTF Anybody', 'faltan: ' + ''.join(c for c in NECESARIOS if ord(c) not in cmap) if any(ord(c) not in cmap for c in NECESARIOS) else 'glifos bien')
print('→ css/fuentes.css, fuentes/*.woff2')
