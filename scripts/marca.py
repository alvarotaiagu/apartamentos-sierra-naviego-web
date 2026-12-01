# Marca pequeña para la pestaña y la pantalla de inicio: TRES LAJAS APILADAS (las del menú, data/adornos.json) en
# pizarra clara sobre el granate de su web. No se redibuja su logo (la casa en acuarela): ese es suyo.
#   python -I -X utf8 scripts/marca.py   → marca/favicon.svg, marca/*.png, manifest.json
import json, re
from pathlib import Path
from PIL import Image, ImageDraw

RAIZ = Path(__file__).resolve().parent.parent
(RAIZ / 'marca').mkdir(exist_ok=True)
GRANATE, LAJA = '#6D2A13', '#D9D6D0'
A = json.loads((RAIZ / 'data/adornos.json').read_text(encoding='utf-8'))['menu']
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-11 -11 68 62"><rect x="-11" y="-11" width="68" height="62" rx="9" fill="{GRANATE}"/>'
       f'<g fill="{LAJA}">' + ''.join(f'<path d="{d}"/>' for d in A['lajas']) + '</g></svg>\n')
(RAIZ / 'marca/favicon.svg').write_text(svg, encoding='utf-8')


def pinta(lado, margen):
    E = 4; Lp = lado * E
    im = Image.new('RGB', (Lp, Lp), GRANATE)
    d = ImageDraw.Draw(im)
    esc = Lp * (1 - 2 * margen) / 46
    ox = Lp * margen + esc * 1; oy = (Lp - 40 * esc) / 2
    for p in A['lajas']:
        n = [float(x) for x in re.findall(r'-?\d+(?:\.\d+)?', p)]
        d.polygon([(ox + n[i] * esc, oy + n[i + 1] * esc) for i in range(0, len(n) - 1, 2)], fill=LAJA)
    return im.resize((lado, lado), Image.LANCZOS)


pinta(32, 0.10).save(RAIZ / 'marca/favicon-32.png')
pinta(180, 0.20).save(RAIZ / 'marca/apple-touch-icon.png')
pinta(512, 0.22).save(RAIZ / 'marca/icono-512.png')
(RAIZ / 'manifest.json').write_text(json.dumps({'name': 'Apartamentos Sierra · Palacio de Naviego', 'short_name': 'Apartamentos Sierra', 'lang': 'es', 'start_url': './', 'display': 'browser', 'background_color': '#EDEFEB', 'theme_color': GRANATE,
    'icons': [{'src': 'marca/icono-512.png', 'sizes': '512x512', 'type': 'image/png'}, {'src': 'marca/apple-touch-icon.png', 'sizes': '180x180', 'type': 'image/png'}]}, ensure_ascii=False, indent=1), encoding='utf-8')
(RAIZ / '.nojekyll').write_text('', encoding='utf-8')
print('→ marca/favicon.svg, marca/*.png, manifest.json, .nojekyll')
