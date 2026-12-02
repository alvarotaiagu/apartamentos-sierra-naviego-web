# Letras AUTOALOJADAS (encargo común: SIL OFL, en fuentes/). Baja de Google Fonts los woff2 de los subconjuntos
# latin y latin-ext y escribe css/fuentes.css.   python -I -X utf8 scripts/fuentes.py   (desde versiones/c)
# - Ibarra Real Nova (SIL OFL): la letra de Joaquín Ibarra, el impresor de Zaragoza del siglo XVIII (la del Quijote
#   de la Real Academia, 1780), revivida por Octavio Pardo y José María Ribagorda. Letra CON REMATE para titulares,
#   entradillas, citas y cifras grandes: una romana española de la época en la que ya estaba en pie la casa.
# - Albert Sans (SIL OFL): grotesca de dibujo sereno para el texto, los pies de foto, los datos y el calendario
#   (números tabulares).
# Ninguna de las dos estaba en la cartera (2026-12-02). Comprueba €, ñ, tildes, ¡ ¿ y « ».
import re, time, urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
DEST = RAIZ / 'fuentes'; DEST.mkdir(exist_ok=True)
RAW = RAIZ / 'ref/fuentes'; RAW.mkdir(parents=True, exist_ok=True)
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'
FAMILIAS = [
    ('Ibarra Real Nova', 'family=Ibarra+Real+Nova:ital,wght@0,400..700;1,400..700', 'ibarra'),
    ('Albert Sans', 'family=Albert+Sans:ital,wght@0,400..700;1,400..600', 'albert'),
]
TTF = {'IbarraRealNova.ttf': 'https://raw.githubusercontent.com/google/fonts/main/ofl/ibarrarealnova/IbarraRealNova%5Bwght%5D.ttf'}


def pedir(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


css = ['/* Letras autoalojadas (scripts/fuentes.py). SIL Open Font License 1.1: Ibarra Real Nova y Albert Sans.\n   Subconjuntos latin y latin-ext de Google Fonts. */']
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
        f = f'{corto}-{"cursiva-" if estilo == "italic" else ""}{sub}.woff2'
        if not (DEST / f).exists():
            (DEST / f).write_bytes(pedir(url)); time.sleep(0.4)
        css.append(f'@font-face {{ font-family: "{nombre}"; font-style: {estilo}; font-weight: {peso}; font-display: swap; src: url(../fuentes/{f}) format("woff2"); unicode-range: {rango}; }}')
        n += 1
    print(nombre, n, 'ficheros')
# letras de reserva con proporciones parecidas (menos salto al cargar)
css.append('@font-face { font-family: "Ibarra reserva"; src: local("Georgia"), local("Times New Roman"); size-adjust: 96%; ascent-override: 92%; descent-override: 26%; line-gap-override: 0%; }')
css.append('@font-face { font-family: "Albert reserva"; src: local("Arial"); size-adjust: 100%; ascent-override: 96%; descent-override: 25%; line-gap-override: 0%; }')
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
print('→ css/fuentes.css, fuentes/*.woff2')
