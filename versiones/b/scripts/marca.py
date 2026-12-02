# Iconos de la versión B (no es el logo de Ángela, que no se redibuja): un sello pequeño con el hastial de la casa, el
# sol y el monte, en el granate de su web. Y la imagen og (1200×630): el cielo de día, «SIERRA» detrás del tejado y la
# casa recortada A SU TAMAÑO (nunca ampliada), con las mismas capas que la portada.
#   python -I -X utf8 scripts/marca.py      (después de scripts/fuentes.py y scripts/portada-capas.py)
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageFont
from comun import B, leer_json

M = B / 'marca'; M.mkdir(exist_ok=True)
GRANATE, SOL, MONTE = (0x6D, 0x2A, 0x13), (0xF3, 0xC5, 0x8F), (0x2D, 0x4B, 0x3A)
(M / 'favicon.svg').write_text('''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#EEF3F7"/><path d="M4 28V15L16 5l12 10v13z" fill="#6D2A13"/><circle cx="16" cy="18.5" r="4.8" fill="#F3C58F"/><path d="M4 28h24v-3.8c-3-1.5-6.1-2.2-12-2.2S7 22.7 4 24.2z" fill="#2D4B3A"/></svg>
''', encoding='utf-8')


def sello(n):
    k = n / 32
    im = Image.new('RGB', (n, n), (0xEE, 0xF3, 0xF7)); d = ImageDraw.Draw(im)
    d.polygon([(4 * k, 28 * k), (4 * k, 15 * k), (16 * k, 5 * k), (28 * k, 15 * k), (28 * k, 28 * k)], fill=GRANATE)
    d.ellipse([(16 - 4.8) * k, (18.5 - 4.8) * k, (16 + 4.8) * k, (18.5 + 4.8) * k], fill=SOL)
    d.pieslice([2 * k, 22 * k, 30 * k, 34 * k], 180, 360, fill=MONTE); d.rectangle([4 * k, 28 * k, 28 * k, 32 * k], fill=(0xEE, 0xF3, 0xF7))
    d.rectangle([4 * k, 25 * k, 28 * k, 28 * k], fill=MONTE)
    return im


for nombre, n in (('favicon-32.png', 32), ('apple-touch-icon.png', 180), ('icono-512.png', 512)):
    (sello(n * 4).resize((n, n), Image.LANCZOS)).save(M / nombre)
(B / 'manifest.json').write_text(json.dumps({'name': 'Apartamentos Sierra · Palacio de Naviego', 'short_name': 'Apartamentos Sierra', 'lang': 'es', 'start_url': './',
    'display': 'browser', 'background_color': '#EEF3F7', 'theme_color': '#6D2A13',
    'icons': [{'src': 'marca/icono-512.png', 'sizes': '512x512', 'type': 'image/png'}, {'src': 'marca/apple-touch-icon.png', 'sizes': '180x180', 'type': 'image/png'}]},
    ensure_ascii=False, indent=1) + '\n', encoding='utf-8')

# og: cielo de día (los colores de js/arranque.js a 14°), el nombre detrás y la casa delante, a su tamaño
P = leer_json(B / 'img/portada/portada.json'); G = leer_json(B / 'data/portada-capas.json')
W, H = 1200, 630
og = Image.new('RGB', (W, H)); d = ImageDraw.Draw(og)
arriba, medio, abajo = (0x9c, 0xc3, 0xe8), (0xcd, 0xe0, 0xf1), (0xea, 0xf0, 0xef)
for y in range(H):
    t = y / H
    c = [a + (b - a) * (t / .5) for a, b in zip(arriba, medio)] if t < .5 else [a + (b - a) * ((t - .5) / .5) for a, b in zip(medio, abajo)]
    d.line([(0, y), (W, y)], fill=tuple(round(v) for v in c))
casa = Image.open(B / f'img/portada/casa-{P["servidos"][-1]}.png').convert('RGBA')
if casa.width > 700: casa = casa.resize((700, round(casa.height * 700 / casa.width)), Image.LANCZOS)
import numpy as np
a = np.asarray(casa).astype(np.float32)
xs, ys = np.linspace(0, 1, casa.width), np.linspace(0, 1, casa.height)
fx = np.clip(np.minimum(xs / .13, (1 - xs) / .13), 0, 1); fy = np.clip(np.minimum(ys / .07, (1 - ys) / .2), 0, 1)
a[..., 3] *= fy[:, None] * fx[None, :]   # el mismo fundido de los bordes que la portada (css: .escena__foto)
casa = Image.fromarray(a.astype(np.uint8), 'RGBA')
cx, cy = (W - casa.width) // 2, H - casa.height
base = cy + G['nombre']['base'] * casa.height
f = ImageFont.truetype(str(B / 'ref/bigshoulders-900.ttf'), 380)
caja = d.textbbox((0, 0), 'SIERRA', font=f, anchor='ls')
ancho = caja[2] - caja[0]
d.text(((W - ancho) / 2, base), 'SIERRA', font=f, fill=GRANATE, anchor='ls')
og.paste(casa, (cx, cy), casa)
og.save(B / 'img/og.jpg', 'JPEG', quality=86, optimize=True)
print('→ marca/ (favicon, iconos), manifest.json, img/og.jpg', og.size, 'casa a', casa.size)
