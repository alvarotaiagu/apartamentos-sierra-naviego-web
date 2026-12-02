# Fotos de la versión B → img/fotos/<nombre>-<ancho>.{webp,jpg} y los datos medidos en data/fotos.json.
#   python -I -X utf8 scripts/fotos.py            (todas)
#   python -I -X utf8 scripts/fotos.py portada    (solo esa)
# data/fotos.json es el ÚNICO fichero de datos de las fotos: de él sale el HTML (construir.mjs). Cada entrada lleva lo
# que se escribe a mano (nombre, fichero de su web, anchos pedidos, alt, apartamento, estancia, interior) y lo que
# este script mide y escribe (fuente, ancho y alto reales, servidos, nitidez, ficheros).
# - NUNCA se amplía: los anchos pedidos por encima del real se quedan en el real.
# - Si existe entrada/<nombre>.jpg (o .png, .webp), manda esa: es como se cambia una foto (README, «Cambiar una foto»).
# - Interiores: gradación SUAVE Y COMÚN (la de la raíz: 30 % hacia el gris medio, saturación ×0,9, sombras un punto
#   arriba, tono algo frío). Solo color: sin recortes ni fondos nuevos. Los exteriores, tal cual.
# - Después de cambiar la de portada: python -I -X utf8 scripts/portada-capas.py y node construir.mjs.
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # con -I no se añade la carpeta del script
import numpy as np
from PIL import Image, ImageOps
from comun import B, fuente, nitidez, leer_json, escribir_json

SAL = B / 'img/fotos'; SAL.mkdir(parents=True, exist_ok=True)
DATOS = B / 'data/fotos.json'
lista = leer_json(DATOS)
solo = set(sys.argv[1:])


def gradar(im):
    a = np.asarray(im.convert('RGB'), dtype=np.float32) / 255
    medio = a.reshape(-1, 3).mean(0); gris = medio.mean()
    a = a * (1 + 0.30 * (gris / np.maximum(medio, 1e-3) - 1))
    lum = (a @ np.array([0.2126, 0.7152, 0.0722]))[..., None]
    a = lum + (a - lum) * 0.9
    a = a + 0.04 * (1 - a) * (1 - np.clip(lum * 2, 0, 1))
    a = a * np.array([0.992, 1.0, 1.012])
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))


for f in lista:
    if solo and f['nombre'] not in solo: continue
    ruta, origen = fuente(f['nombre'], f['fichero'])
    im = ImageOps.exif_transpose(Image.open(ruta)).convert('RGB')
    w0, h0 = im.size
    n = nitidez(im)
    if f.get('interior'): im = gradar(im)
    servidos = sorted(set(min(a, w0) for a in f['anchos']))
    ficheros = []
    for w in servidos:
        r = im if w == w0 else im.resize((w, round(h0 * w / w0)), Image.LANCZOS)
        for ext, op in (('webp', dict(quality=82, method=6)), ('jpg', dict(quality=84, optimize=True, progressive=True))):
            nombre = f"{f['nombre']}-{w}.{ext}"
            r.save(SAL / nombre, 'WEBP' if ext == 'webp' else 'JPEG', **op)
            ficheros.append(nombre)
    f.update({'fuente': origen, 'ancho': w0, 'alto': h0, 'servidos': servidos, 'nitidez': round(n, 2), 'ficheros': ficheros})
    print(f"{f['nombre']:<18} {origen:<64} {w0}×{h0}  nitidez {n:.2f}  → {servidos}{'  (gradada)' if f.get('interior') else ''}")

escribir_json(DATOS, lista)
vivos = {x for f in lista for x in f.get('ficheros', [])}
for p in SAL.iterdir():
    if p.name not in vivos:
        p.unlink(); print('  fuera', p.name)
print('→ img/fotos/, data/fotos.json')
