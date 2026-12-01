# Fotos publicables → img/fotos/<nombre>-<ancho>.{webp,jpg} + img/fotos/fotos.json. NUNCA se amplía.
#   python -I -X utf8 scripts/fotos.py          (receta de ../valles-del-narcea-bimeda-web/scripts/fotos.py)
# Regla dura del encargo (ref/DATOS-SIERRA.md):
# - Solo las de su web (ref/origen/wp/ y ref/origen/wp-rec/: las de nombre con tilde o eñe, que la primera bajada había
#   guardado como la página de error y se volvieron a bajar el 2026-12-01).
# - NUNCA: foto-familia-home-sierra, historia-la-era (fotos familiares antiguas con niños), foto-parreiro (persona
#   trabajando), foto-pradín* (foto familiar antigua con dos personas; el DATOS la daba por interior y no lo es),
#   la captura de pantalla, la de Fonrín (es de Camín de Muniellos), las de viñedos, madreñas, basílica y cerámica.
# - Todas son pequeñas (567-800 px; la de noche, 1200): se sirven a su tamaño real o menos. La nitidez se mide antes
#   (detalle fino a escala completa frente a la mitad; ≲ 0,5 = ampliada) y se imprime: las blandas, en huecos pequeños.
# - Interiores: gradación SUAVE Y COMÚN para que parezcan de la misma casa (balance a medias hacia neutro, saturación
#   ×0,9, sombras un punto arriba, tono común algo frío como la pizarra). Solo color: sin recortes ni fondos nuevos.
# - Cada interior va con su apartamento según el nombre del archivo, comprobado mirando cada foto (cama de 180 bajo
#   las vigas y los velux en La Era; cama de 135 con cabecero de forja en El Parreiro; dos camas de 90 juntas y pared
#   de piedra en El Pradín).
# También img/og.jpg (1200×630): el muro asentado sobre la cal y, debajo, la casa de noche.
import json, unicodedata
from pathlib import Path
import numpy as np
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
SAL = RAIZ / 'img/fotos'; SAL.mkdir(parents=True, exist_ok=True)
PROHIBIDAS = ('foto-familia', 'historia-la-era', 'foto-parreiro', 'foto-pradín', 'captura-de-pantalla', 'fonrín', 'viñ', 'madreñas', 'basílica', 'cerámica')
CAMBIOS = (('a´', 'á'), ('e´', 'é'), ('i´', 'í'), ('o´', 'ó'), ('u´', 'ú'), ('n~', 'ñ'))


def buscar(nombre):
    """Los nombres con tilde están descompuestos en disco: se busca por la forma normalizada."""
    clave = unicodedata.normalize('NFC', nombre).lower()
    for carpeta in ('ref/origen/wp-rec', 'ref/origen/wp'):
        for p in (RAIZ / carpeta).iterdir():
            n = unicodedata.normalize('NFC', p.name).lower()
            for a, b in CAMBIOS: n = n.replace(a, b)
            if n == clave and not p.read_bytes()[:20].lstrip().lower().startswith((b'<!doctype', b'<html')):
                return p
    raise FileNotFoundError(nombre)


#   nombre: (archivo, anchos, apartamento o None, interior?)
FOTOS = {
    # fuera
    'noche': ('966416_625169030881210_1009555922_o-e1615478374211.jpg', [640, 960, 1200], None, False),
    'puerta': ('entorno-sierra.jpg', [480, 800], None, False),
    'panera': ('Panera-de-Casa-Sierra.jpg', [480, 800], None, False),
    'jardin': ('at-sierra-exteriores-10.jpg', [567], None, False),
    'esquina': ('home-3.jpg', [567], None, False),
    'prado': ('home-sillas.jpg', [567], None, False),
    'senal': ('señal-de-apartamentos-sierra-palacio-de-naviego.jpg', [480, 800], None, False),
    # La Era
    'era-cama': ('La-Era-principal.png', [480, 800], 'era', True),
    'era-velux': ('apartamento-sierra-la-era.jpg', [400, 533], 'era', True),
    'era-banera': ('bañera.jpg', [425], 'era', True),
    'era-cocina': ('la-era-apartamentos-sierra.jpg', [480, 800], 'era', True),
    'era-estudio': ('La-Era-3.png', [480, 800], 'era', True),
    'era-arcon': ('La-Era-2.png', [480, 800], 'era', True),
    # El Parreiro
    'parreiro-cama': ('El-Parreiro.png', [480, 800], 'parreiro', True),
    'parreiro-sala': ('apartamento-parreiro.jpg', [480, 800], 'parreiro', True),
    'parreiro-ventana': ('El-parreiro-4.png', [480, 800], 'parreiro', True),
    'parreiro-forja': ('parreiro.jpg', [480, 800], 'parreiro', True),
    'parreiro-aparador': ('El-Parreiro-3.png', [480, 800], 'parreiro', True),
    'parreiro-bano': ('baño-parreiro.jpg', [400, 533], 'parreiro', True),
    # El Pradín
    'pradin-habitacion': ('El-Pradín.png', [480, 800], 'pradin', True),
    'pradin-sala': ('El-Pradín-apartamentos-sierra.png', [480, 800], 'pradin', True),
    'pradin-cocina': ('El-pradín-4.png', [480, 800], 'pradin', True),
    'pradin-ventana': ('El-pradín-apartamentos-S.png', [400, 554], 'pradin', True),
    'pradin-bano': ('baño-pradin.jpg', [480, 800], 'pradin', True),
    'pradin-camas': ('at-sierra-el-pradc3adn-2.jpg', [567], 'pradin', True),
}


def nitidez(im):
    g = np.asarray(im.convert('L'), dtype=np.float32)
    lap = lambda a: np.abs(a[1:-1, 2:] + a[1:-1, :-2] + a[2:, 1:-1] + a[:-2, 1:-1] - 4 * a[1:-1, 1:-1]).mean()
    h = Image.fromarray(g.astype(np.uint8)).resize((g.shape[1] // 2, g.shape[0] // 2), Image.LANCZOS)
    return float(lap(g) / max(1e-6, lap(np.asarray(h, dtype=np.float32))))


def gradar(im):
    a = np.asarray(im.convert('RGB'), dtype=np.float32) / 255
    medio = a.reshape(-1, 3).mean(0); gris = medio.mean()
    a = a * (1 + 0.30 * (gris / np.maximum(medio, 1e-3) - 1))          # 30 % hacia el gris medio (las paredes naranjas)
    lum = (a @ np.array([0.2126, 0.7152, 0.0722]))[..., None]
    a = lum + (a - lum) * 0.9                                            # saturación ×0,9
    a = a + 0.04 * (1 - a) * (1 - np.clip(lum * 2, 0, 1))                # sombras, un punto arriba
    a = a * np.array([0.992, 1.0, 1.012])                               # tono común, algo frío (la pizarra)
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))


lista = []
for nombre, (f, anchos, apto, interior) in FOTOS.items():
    assert not any(x in unicodedata.normalize('NFC', f).lower() for x in PROHIBIDAS), f
    im = Image.open(buscar(f)).convert('RGB')
    w0, h0 = im.size
    n = nitidez(im)
    if interior: im = gradar(im)
    hechos = []
    for w in sorted(set(min(a, w0) for a in anchos)):
        r = im if w == w0 else im.resize((w, round(h0 * w / w0)), Image.LANCZOS)
        r.save(SAL / f'{nombre}-{w}.webp', 'WEBP', quality=82, method=6)
        r.save(SAL / f'{nombre}-{w}.jpg', 'JPEG', quality=84, optimize=True, progressive=True)
        hechos.append(w)
    lista.append({'nombre': nombre, 'ancho': max(hechos), 'alto': round(h0 * max(hechos) / w0), 'anchos': hechos, 'apartamento': apto,
                  'fuente': unicodedata.normalize('NFC', f), 'interior': interior, 'nitidez': round(n, 2)})
    print(nombre.ljust(18), unicodedata.normalize('NFC', f).ljust(56), max(hechos), 'x', round(h0 * max(hechos) / w0), 'nitidez', round(n, 2), '(gradada)' if interior else '')
(SAL / 'fotos.json').write_text(json.dumps(lista, ensure_ascii=False, indent=1), encoding='utf-8')
vivos = {f'{d["nombre"]}-{w}.{e}' for d in lista for w in d['anchos'] for e in ('webp', 'jpg')} | {'fotos.json'}
for p in SAL.iterdir():
    if p.name not in vivos:
        p.unlink(); print('  fuera', p.name)
# og:image: el muro asentado sobre la cal y la casa de noche debajo
og = Image.new('RGB', (1200, 630), (0xEE, 0xF0, 0xED))
muro = Image.open(RAIZ / 'img/muro/muro-ancho-1440.webp').convert('RGBA')
mw = 1120; muro = muro.resize((mw, round(muro.height * mw / muro.width)), Image.LANCZOS)
og.paste(muro, ((1200 - mw) // 2, 48), muro)
noche = Image.open(buscar(FOTOS['noche'][0])).convert('RGB')
y0 = 48 + muro.height + 28
alto = 630 - y0 - 40
hc = round(alto * noche.width / 1080)
c = noche.crop((0, (noche.height - hc) // 2, noche.width, (noche.height + hc) // 2)).resize((1080, alto), Image.LANCZOS)
og.paste(c, (60, y0))
og.save(RAIZ / 'img/og.jpg', 'JPEG', quality=86, optimize=True)
print('→ img/fotos/fotos.json, img/og.jpg')
