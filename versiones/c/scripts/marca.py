# Favicon e iconos de la versión C: una «S» de Ibarra Real Nova en papel sobre el granate de su web (#6D2A13).
# No es su logo (no se redibuja): es la inicial con la letra de la versión.   python -I -X utf8 scripts/marca.py
import json
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from PIL import Image, ImageDraw, ImageFont

C = Path(__file__).resolve().parent.parent
TTF = C / 'ref/fuentes/IbarraRealNova.ttf'
GRANATE, PAPEL = '#6D2A13', '#F5F4F1'
(C / 'marca').mkdir(exist_ok=True)
f = TTFont(TTF)
gs = f.getGlyphSet(location={'wght': 500})
nombre = f.getBestCmap()[ord('S')]
upm = f['head'].unitsPerEm
from fontTools.pens.boundsPen import BoundsPen
bp = BoundsPen(gs); gs[nombre].draw(bp); x0, y0, x1, y1 = bp.bounds
esc = 44 / (y1 - y0)
pen = SVGPathPen(gs)
tx = (64 - (x1 - x0) * esc) / 2 - x0 * esc
ty = (64 + (y1 - y0) * esc) / 2 + y0 * esc
gs[nombre].draw(TransformPen(pen, (esc, 0, 0, -esc, tx, ty)))
d = pen.getCommands()
(C / 'marca/favicon.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="{GRANATE}"/><path fill="{PAPEL}" d="{d}"/></svg>\n', encoding='utf-8')
for lado, fich in ((32, 'favicon-32.png'), (180, 'apple-touch-icon.png'), (512, 'icono-512.png')):
    im = Image.new('RGB', (lado, lado), GRANATE)
    fu = ImageFont.truetype(str(TTF), round(lado * 0.78))
    try: fu.set_variation_by_axes([500])
    except Exception: pass
    dr = ImageDraw.Draw(im)
    bb = dr.textbbox((0, 0), 'S', font=fu)
    dr.text(((lado - (bb[2] - bb[0])) / 2 - bb[0], (lado - (bb[3] - bb[1])) / 2 - bb[1]), 'S', font=fu, fill=PAPEL)
    im.save(C / 'marca' / fich)
(C / 'manifest.json').write_text(json.dumps({'name': 'Apartamentos Sierra', 'short_name': 'Sierra', 'lang': 'es', 'start_url': './', 'display': 'standalone',
    'background_color': PAPEL, 'theme_color': GRANATE, 'icons': [{'src': 'marca/icono-512.png', 'sizes': '512x512', 'type': 'image/png'}, {'src': 'marca/apple-touch-icon.png', 'sizes': '180x180', 'type': 'image/png'}]},
    ensure_ascii=False, indent=1), encoding='utf-8')
print('→ marca/favicon.svg, favicon-32.png, apple-touch-icon.png, icono-512.png, manifest.json')
