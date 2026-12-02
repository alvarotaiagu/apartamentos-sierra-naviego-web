# Fotos de la versión A «Mundo» → img/fotos/<nombre>-<ancho>.{webp,jpg} + data/fotos.json (EL ÚNICO fichero de fotos:
# construir.mjs saca de aquí rutas, tamaños, anchos y textos alternativos; nada va escrito a mano en el HTML ni en el CSS).
#   python -I -X utf8 scripts/fotos.py                        (desde versiones/a/; busca en ../../ref/origen/wp-rec y wp)
#   python -I -X utf8 scripts/fotos.py --entrada <carpeta>    (busca PRIMERO en esa carpeta: las originales, retocadas…)
#   python -I -X utf8 scripts/fotos.py --prueba-portada       (además: una copia de 1920 px de la portada de día en
#                                                              ref/portada-grande/, SOLO para probar la portada a
#                                                              pantalla completa; ref/ no se publica)
# Reglas (encargo común, ref/VERSIONES-COMUN.md):
# - NUNCA se amplía: cada ancho servido es ≤ el ancho real del fichero.
# - La nitidez se mide (detalle fino a tamaño real frente a la mitad; ≲ 0,5 = ampliada, blanda) y se guarda.
# - Interiores: gradación suave y común (la de ../../scripts/fotos.py: 30 % hacia el gris medio, saturación ×0,9, sombras
#   un punto arriba, tono algo frío). Solo color: sin recortes ni fondos nuevos.
# - Qué foto es de qué apartamento: lo comprobado mirándolas en ../../scripts/fotos.py (cama de 180 bajo vigas y velux en
#   La Era; cabecero de forja y 135 en El Parreiro; dos camas de 90 y pared de piedra en El Pradín).
# - Prohibidas: familiares con niños, foto-parreiro, foto-pradín*, la captura, la de Fonrín y el banco de imágenes.
import json, sys, unicodedata
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

RAIZ = Path(__file__).resolve().parent.parent            # versiones/a
SITIO = RAIZ.parent.parent                                # la raíz del proyecto (solo lectura)
SAL = RAIZ / 'img/fotos'; SAL.mkdir(parents=True, exist_ok=True)
PROHIBIDAS = ('foto-familia', 'historia-la-era', 'foto-parreiro', 'foto-pradín', 'captura-de-pantalla', 'fonrín', 'viñ', 'madreñas', 'basílica', 'cerámica')
CAMBIOS = (('a´', 'á'), ('e´', 'é'), ('i´', 'í'), ('o´', 'ó'), ('u´', 'ú'), ('n~', 'ñ'))
args = sys.argv[1:]
ENTRADA = Path(args[args.index('--entrada') + 1]).resolve() if '--entrada' in args else None
CARPETAS = ([ENTRADA] if ENTRADA else []) + [SITIO / 'ref/origen/wp-rec', SITIO / 'ref/origen/wp']


def norm(s):
    n = unicodedata.normalize('NFC', s).lower()
    for a, b in CAMBIOS: n = n.replace(a, b)
    return n


def buscar(nombre):
    """Los nombres con tilde pueden estar descompuestos (NFD) en disco: se busca por la forma normalizada. En wp/ los de
    tilde son páginas de error: se saltan los ficheros que empiezan por HTML."""
    clave = norm(nombre)
    for carpeta in CARPETAS:
        if not carpeta.exists(): continue
        for p in carpeta.iterdir():
            if norm(p.name) == clave and not p.read_bytes()[:20].lstrip().lower().startswith((b'<!doctype', b'<html')):
                return p
    raise FileNotFoundError(nombre)


# nombre: (archivo, anchos que se quieren, apartamento, estancia, interior, alt)
FOTOS = {
    # la portada: de día (punto de vista del 3D: el césped del sureste a la altura de los ojos) y de noche (desde arriba)
    'casa-dia': ('home-3.jpg', [567, 960, 1440, 1920, 2560], None, 'portada', False,
                 'La casa de piedra de pizarra de día: el hastial con la puerta de madera entre dos faroles, el tejado de losa sobre vigas de castaño, el césped con un caminito de lajas y el monte detrás'),
    'casa-noche': ('966416_625169030881210_1009555922_o-e1615478374211.jpg', [640, 960, 1200, 1920, 2560], None, 'portada', False,
                   'La casa de noche, vista desde arriba: el muro de lajas iluminado, la puerta de dos hojas entre dos faroles, una mesita con flores y el césped delante'),
    # la casa
    'esquina': ('at-sierra-exteriores-1.jpg', [567], None, 'exterior', False,
                'El patio enlosado de pizarra entre el jardín y la casa, con la cancilla de madera y el muro de piedra con geranios'),
    'puerta': ('entorno-sierra.jpg', [480, 800], None, 'exterior', False,
               'La puerta de la casa: dos hojas de madera oscura en el muro de lajas, entre dos faroles, con una ventana de madera y flores'),
    'panera': ('Panera-de-Casa-Sierra.jpg', [480, 800], None, 'exterior', False,
               'La panera de la casa: de madera, con su corredor y su tejado de losa, sobre pegollos de piedra, con la escalera de piedra y el patio enlosado'),
    'jardin': ('at-sierra-exteriores-10.jpg', [567], None, 'exterior', False,
               'La casa desde el jardín: el muro de piedra, el tejado de losa, el césped con un caminito de lajas y dos tumbonas de madera'),
    'senal': ('señal-de-apartamentos-sierra-palacio-de-naviego.jpg', [480, 800], None, 'exterior', False,
              'El cartel de madera de Apartamentos Sierra, con letras verdes, cubierto de nieve'),
    # La Era
    'era-cama': ('La-Era-principal.png', [480, 800], 'era', 'dormitorio', True, 'La Era: la cama de 180 con colcha verde y blanca bajo las vigas de castaño, un velux en el techo abuhardillado y una ventana pequeña con un asiento rojo'),
    'era-velux': ('apartamento-sierra-la-era.jpg', [400, 533], 'era', 'estar', True, 'La Era: el rincón de lectura bajo un velux, con un sillón de mimbre, las vigas del techo y la televisión sobre un mueble de madera'),
    'era-banera': ('bañera.jpg', [425], 'era', 'baño', True, 'La Era: la bañera de patas, gris por fuera, junto a una pared de lajas de piedra y bajo una viga de castaño'),
    'era-cocina': ('la-era-apartamentos-sierra.jpg', [480, 800], 'era', 'cocina', True, 'La Era: la cocina de madera bajo las vigas, con microondas y una mesa plegable con dos taburetes'),
    'era-estudio': ('La-Era-3.png', [480, 800], 'era', 'estar', True, 'La Era: el estudio, con la cocina al fondo bajo un velux, una mesa alta, un sillón de mimbre y la televisión'),
    'era-arcon': ('La-Era-2.png', [480, 800], 'era', 'dormitorio', True, 'La Era: la cama con manta naranja y un arcón a los pies, bajo las vigas, con la puerta y el baño al fondo'),
    # El Parreiro
    'parreiro-cama': ('El-Parreiro.png', [480, 800], 'parreiro', 'dormitorio', True, 'El Parreiro: la cama de 135 con cabecero de forja, dos sillones, una mesita y la cocina al fondo junto a la ventana'),
    'parreiro-sala': ('apartamento-parreiro.jpg', [480, 800], 'parreiro', 'estar', True, 'El Parreiro: el rincón de estar con dos sillones estampados, una mesita y un aparador de madera ante una pared naranja'),
    'parreiro-ventana': ('El-parreiro-4.png', [480, 800], 'parreiro', 'estar', True, 'El Parreiro: la ventana abierta al jardín verde, entre dos sillones, con la cocina de madera a la derecha'),
    'parreiro-forja': ('parreiro.jpg', [480, 800], 'parreiro', 'dormitorio', True, 'El Parreiro: la cama de 135 con cabecero de forja y una manta de punto, una mesa de madera y cuadros pequeños'),
    'parreiro-aparador': ('El-Parreiro-3.png', [480, 800], 'parreiro', 'dormitorio', True, 'El Parreiro: la cama y, enfrente, el aparador de madera con la televisión, la pared naranja y un sillón'),
    'parreiro-bano': ('baño-parreiro.jpg', [400, 533], 'parreiro', 'baño', True, 'El Parreiro: el baño con ducha de plato, azulejo oscuro y blanco, toallero y un lavabo sobre encimera de madera'),
    # El Pradín
    'pradin-habitacion': ('El-Pradín.png', [480, 800], 'pradin', 'dormitorio', True, 'El Pradín: la habitación con dos camas de 90 juntas, una pared de lajas de piedra con ventana y una lámpara de cristal'),
    'pradin-sala': ('El-Pradín-apartamentos-sierra.png', [480, 800], 'pradin', 'estar', True, 'El Pradín: la sala con la cocina de madera a la izquierda, un sofá, una alfombra roja redonda y una pared de piedra con ventana'),
    'pradin-cocina': ('El-pradín-4.png', [480, 800], 'pradin', 'cocina', True, 'El Pradín: la cocina de madera con microondas y campana, y el sofá con una manta junto a la pared de piedra'),
    'pradin-ventana': ('El-pradín-apartamentos-S.png', [400, 554], 'pradin', 'estar', True, 'El Pradín: una ventana de madera abierta en el muro de piedra, con geranios rojos, y una mesita con una revista'),
    'pradin-bano': ('baño-pradin.jpg', [480, 800], 'pradin', 'baño', True, 'El Pradín: el lavabo blanco sobre encimera de madera con un espejo grande, toallero y secador'),
    'pradin-camas': ('at-sierra-el-pradc3adn-2.jpg', [567], 'pradin', 'dormitorio', True, 'El Pradín: las dos camas juntas con colcha gris, dos mesillas, un radiador y la ventana con geranios en la pared de piedra'),
}


def nitidez(im):
    g = np.asarray(im.convert('L'), dtype=np.float32)
    lap = lambda a: np.abs(a[1:-1, 2:] + a[1:-1, :-2] + a[2:, 1:-1] + a[:-2, 1:-1] - 4 * a[1:-1, 1:-1]).mean()
    h = Image.fromarray(g.astype(np.uint8)).resize((g.shape[1] // 2, g.shape[0] // 2), Image.LANCZOS)
    return float(lap(g) / max(1e-6, lap(np.asarray(h, dtype=np.float32))))


def gradar(im):
    a = np.asarray(im.convert('RGB'), dtype=np.float32) / 255
    medio = a.reshape(-1, 3).mean(0); gris = medio.mean()
    a = a * (1 + 0.30 * (gris / np.maximum(medio, 1e-3) - 1))
    lum = (a @ np.array([0.2126, 0.7152, 0.0722]))[..., None]
    a = lum + (a - lum) * 0.9
    a = a + 0.04 * (1 - a) * (1 - np.clip(lum * 2, 0, 1))
    a = a * np.array([0.992, 1.0, 1.012])
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))


lista = []
for nombre, (f, anchos, apto, estancia, interior, alt) in FOTOS.items():
    assert not any(x in norm(f) for x in PROHIBIDAS), f
    origen = buscar(f)
    im = Image.open(origen).convert('RGB')
    w0, h0 = im.size
    n = nitidez(im)
    if interior: im = gradar(im)
    hechos = []
    for w in sorted(set(min(a, w0) for a in anchos)):          # nunca más ancho que el original
        r = im if w == w0 else im.resize((w, round(h0 * w / w0)), Image.LANCZOS)
        r.save(SAL / f'{nombre}-{w}.webp', 'WEBP', quality=82, method=6)
        r.save(SAL / f'{nombre}-{w}.jpg', 'JPEG', quality=84, optimize=True, progressive=True)
        hechos.append(w)
    lista.append({'nombre': nombre, 'ficheros': [f'{nombre}-{w}.{e}' for w in hechos for e in ('webp', 'jpg')], 'ancho': w0, 'alto': h0,
                  'anchos': hechos, 'alt': alt, 'apartamento': apto, 'estancia': estancia, 'interior': interior,
                  'nitidez': round(n, 2), 'fuente': unicodedata.normalize('NFC', f),
                  'origen': 'entrada' if ENTRADA and origen.parent == ENTRADA else 'su web (ref/origen)'})
    print(nombre.ljust(18), unicodedata.normalize('NFC', f)[:50].ljust(52), w0, 'x', h0, 'nitidez', round(n, 2), '(gradada)' if interior else '')
(RAIZ / 'data').mkdir(exist_ok=True)
(RAIZ / 'data/fotos.json').write_text(json.dumps({'nota': 'Generado por scripts/fotos.py: no editar a mano. ancho y alto = los del fichero; anchos = los que se sirven (nunca más que el ancho).', 'fotos': lista}, ensure_ascii=False, indent=1), encoding='utf-8')
vivos = {x for d in lista for x in d['ficheros']}
for p in SAL.iterdir():
    if p.name not in vivos:
        p.unlink(); print('  fuera', p.name)

# og:image (1200×630): la casa de noche sobre la pizarra
og = Image.new('RGB', (1200, 630), (0x0E, 0x15, 0x18))
noche = Image.open(buscar(FOTOS['casa-noche'][0])).convert('RGB')
esc = min(1200 / noche.width, 630 / noche.height)
nn = noche.resize((round(noche.width * esc), round(noche.height * esc)), Image.LANCZOS) if esc < 1 else noche
og.paste(nn, ((1200 - nn.width) // 2, (630 - nn.height) // 2))
(RAIZ / 'img').mkdir(exist_ok=True)
og.save(RAIZ / 'img/og.jpg', 'JPEG', quality=86, optimize=True)

# favicon: el hastial de la casa (un pentágono) en el granate aclarado sobre la pizarra
HASTIAL = [(0.2, 0.86), (0.2, 0.46), (0.5, 0.16), (0.8, 0.46), (0.8, 0.86)]
for lado, fich in ((32, 'favicon-32.png'), (180, 'apple-touch-icon.png'), (512, 'icono-512.png')):
    k = 4; L = lado * k
    ic = Image.new('RGB', (L, L), (0x0E, 0x15, 0x18))
    ImageDraw.Draw(ic).polygon([(x * L, y * L) for x, y in HASTIAL], fill=(0xF2, 0xB3, 0x9E))
    ic.resize((lado, lado), Image.LANCZOS).save(RAIZ / 'img' / fich)
(RAIZ / 'img/favicon.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#0E1518"/><path d="M20 86V46L50 16L80 46V86Z" fill="#F2B39E"/></svg>\n', encoding='utf-8')

# solo para probar la portada a pantalla completa (no se publica: ref/ está fuera de git)
if '--prueba-portada' in args:
    d = RAIZ / 'ref/portada-grande'; d.mkdir(parents=True, exist_ok=True)
    im = Image.open(buscar(FOTOS['casa-dia'][0])).convert('RGB')
    im.resize((1920, round(im.height * 1920 / im.width)), Image.LANCZOS).save(d / 'casa-dia-1920.jpg', 'JPEG', quality=80)
    print('  prueba: ref/portada-grande/casa-dia-1920.jpg (ampliada a propósito, solo para la prueba)')
print('→ data/fotos.json, img/fotos/, img/og.jpg, img/favicon*')
