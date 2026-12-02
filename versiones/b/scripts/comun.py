# Lo común de los scripts de fotos de la versión B («La casa a esta hora»).
# - B = la carpeta de la versión (versiones/b); RAIZ = la web de la raíz (solo lectura).
# - fuente(nombre, fichero): busca la foto de entrada. Si existe entrada/<nombre>.<jpg|jpeg|png|webp> (la foto nueva que
#   ponga Álvaro, la original de Ángela o una retocada), manda esa; si no, la de su web en ref/origen/wp-rec y wp (los
#   nombres con tilde están en Unicode descompuesto y algunos de wp/ son páginas de error: se descartan).
# - nitidez(im): detalle fino a tamaño real frente a la mitad (≲ 0,5 = ampliada, blanda). La misma medida que la raíz.
import json, unicodedata
from pathlib import Path
import numpy as np
from PIL import Image

B = Path(__file__).resolve().parent.parent
RAIZ = B.parent.parent
ENTRADA = B / 'entrada'
CAMBIOS = (('a´', 'á'), ('e´', 'é'), ('i´', 'í'), ('o´', 'ó'), ('u´', 'ú'), ('n~', 'ñ'))
PROHIBIDAS = ('foto-familia', 'historia-la-era', 'foto-parreiro', 'foto-pradín', 'captura-de-pantalla', 'fonrín', 'viñ',
              'madreñas', 'basílica', 'cerámica', 'ruta-de-montaña')


def normal(n):
    n = unicodedata.normalize('NFC', n).lower()
    for a, b in CAMBIOS: n = n.replace(a, b)
    return n


def fuente(nombre, fichero):
    """La foto de entrada: entrada/<nombre>.* si existe; si no, la de su web."""
    for ext in ('jpg', 'jpeg', 'png', 'webp', 'tif', 'tiff'):
        p = ENTRADA / f'{nombre}.{ext}'
        if p.exists(): return p, 'entrada/' + p.name
    assert not any(x in normal(fichero) for x in PROHIBIDAS), 'foto prohibida: ' + fichero
    clave = normal(fichero)
    for carpeta in ('ref/origen/wp-rec', 'ref/origen/wp'):
        for p in (RAIZ / carpeta).iterdir():
            if normal(p.name) == clave and not p.read_bytes()[:20].lstrip().lower().startswith((b'<!doctype', b'<html')):
                return p, 'su web: ' + unicodedata.normalize('NFC', fichero)
    raise FileNotFoundError(fichero)


def nitidez(im):
    g = np.asarray(im.convert('L'), dtype=np.float32)
    lap = lambda a: np.abs(a[1:-1, 2:] + a[1:-1, :-2] + a[2:, 1:-1] + a[:-2, 1:-1] - 4 * a[1:-1, 1:-1]).mean()
    h = Image.fromarray(g.astype(np.uint8)).resize((g.shape[1] // 2, g.shape[0] // 2), Image.LANCZOS)
    return float(lap(g) / max(1e-6, lap(np.asarray(h, dtype=np.float32))))


def leer_json(p):
    return json.loads(Path(p).read_text(encoding='utf-8'))


def escribir_json(p, o):
    Path(p).write_text(json.dumps(o, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
