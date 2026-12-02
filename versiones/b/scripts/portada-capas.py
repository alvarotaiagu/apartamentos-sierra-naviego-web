# Portada «La casa a esta hora»: recorta el CIELO de la foto de portada (queda transparente: detrás va el cielo dibujado
# de la hora y el nombre gigante) y dibuja la capa de LUCES de noche (ventanas y faroles con su halo).
#   python -I -X utf8 scripts/portada-capas.py          → img/portada/ y img/portada/portada.json
#   python -I -X utf8 scripts/portada-capas.py --ver    → además, ref/portada-ver.png (el recorte sobre magenta, las
#                                                         ventanas y los faroles marcados, y la casa de noche) para mirarlo
#   python -I -X utf8 scripts/portada-capas.py --prueba-grande   → prueba de la composición grande (NO se publica):
#        amplía la foto a 1920 px SOLO para probar la maqueta y deja las capas en ref/prueba-grande/
# Lee la foto de entrada igual que scripts/fotos.py (entrada/portada.* si existe; si no, la de su web) y la geometría de
# data/portada-capas.json (polígonos en coordenadas relativas, 0-1). Cambiar la foto = sustituir el fichero y relanzar
# este script y construir.mjs; si cambia el encuadre, retocar los números del JSON mirando la prueba.
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # con -I no se añade la carpeta del script
import numpy as np
from PIL import Image, ImageOps, ImageDraw, ImageFilter
from scipy import ndimage
from comun import B, fuente, leer_json, escribir_json

G = leer_json(B / 'data/portada-capas.json')
FOTOS = {f['nombre']: f for f in leer_json(B / 'data/fotos.json')}
F = FOTOS[G['foto']]
PRUEBA = '--prueba-grande' in sys.argv
ruta, origen = fuente(F['nombre'], F['fichero'])
src = ImageOps.exif_transpose(Image.open(ruta)).convert('RGB')
if PRUEBA:  # SOLO para probar la composición grande: nunca se publica (ref/ no va a git)
    src = src.resize((1920, round(src.height * 1920 / src.width)), Image.LANCZOS)
    SAL = B / 'ref/prueba-grande'
else:
    SAL = B / 'img/portada'
SAL.mkdir(parents=True, exist_ok=True)
W, H = src.size
a = np.asarray(src).astype(np.float32)
R, Gc, Bc = a[..., 0], a[..., 1], a[..., 2]


def poligono(p, w=W, h=H):
    m = Image.new('L', (w, h), 0)
    ImageDraw.Draw(m).polygon([(x * w, y * h) for x, y in p], fill=255)
    return np.asarray(m) > 127


# ---------- 1. el cielo ----------
C = G['cielo']
zona = poligono(C['zona'])
mn = a.min(-1)
azul = (Bc >= C['azulMin']) & (Bc - R >= C['azulSobreRojo']) & (Bc >= Gc - 2)
nube = (mn >= C['nubeMin']) & (Bc >= R - 6) & (a.max(-1) - mn <= 40)
cand = (azul | nube) & zona
# poco ruido de JPEG: se cierra el cielo con un filtro de mediana pequeño (no borra la antena ni las hojas)
cand = ndimage.median_filter(cand.astype(np.uint8), size=3).astype(bool) & zona
etq, n = ndimage.label(cand)
arriba = set(np.unique(etq[0, :])) - {0}
grandes = {i + 1 for i, s in enumerate(ndimage.sum(cand, etq, range(1, n + 1))) if s > W * H * 0.004}
cielo = np.isin(etq, list(arriba | grandes))
# agujeros diminutos dentro del cielo (motas de JPEG) → cielo
huecos, nh = ndimage.label(~cielo & zona)
if nh:
    tam = ndimage.sum(~cielo & zona, huecos, range(1, nh + 1))
    for i, s in enumerate(tam):
        if s < 12:
            sl = huecos == i + 1
            borde = ndimage.binary_dilation(sl) & ~sl
            if cielo[borde].mean() > 0.95: cielo |= sl
fr_cielo = cielo.mean()
print(f'cielo: {fr_cielo * 100:.1f} % de la foto')

# borde suave (medio píxel) y sin halo azul: en la franja junto al cielo, el azul no pasa del rojo/verde + 10
alfa = Image.fromarray(((~cielo) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
franja = ndimage.binary_dilation(cielo, iterations=3) & ~cielo
limpio = a.copy()
tope = np.maximum(R, Gc) + 10
limpio[..., 2] = np.where(franja, np.minimum(Bc, tope), Bc)
casa = Image.fromarray(np.clip(limpio, 0, 255).astype(np.uint8)); casa.putalpha(alfa)

# la línea del cielo: para cada 1 % del ancho, dónde empieza lo que no es cielo (alto relativo)
horizonte = []
for i in range(101):
    x = min(W - 1, round(i / 100 * (W - 1)))
    col = np.where(~cielo[:, x])[0]
    horizonte.append(round(float(col[0] / H) if len(col) else 1.0, 4))

# ---------- 2. las luces de noche ----------
L = (a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32))
luz = np.zeros((H, W, 3), np.float32)
CALIDA = np.array([255, 196, 120], np.float32)   # la luz de las ventanas de la foto de noche, medida a ojo sobre ella
FAROL = np.array([255, 220, 160], np.float32)
k = W / 567
for v in G['ventanas']:
    m = poligono(v['poligono'])
    if not m.any(): continue
    dentro = L[m]
    # el cristal es lo oscuro de dentro del hueco; el marco (más claro de día) queda en penumbra
    lo, hi = np.percentile(dentro, 15), np.percentile(dentro, 85)
    w = np.clip((hi - L) / max(8.0, hi - lo), 0.25, 1.0) * m
    fuerza = 0.55 if v.get('tenue') else 1.0
    luz += (w * fuerza)[..., None] * CALIDA
    # el halo sobre la piedra alrededor del hueco
    halo = ndimage.gaussian_filter(m.astype(np.float32), 7 * k) * (0.35 if v.get('tenue') else 0.55)
    luz += halo[..., None] * CALIDA
yy, xx = np.mgrid[0:H, 0:W]
for f in G['faroles']:
    d = np.hypot(xx - f['x'] * W, yy - f['y'] * H)
    luz += (np.exp(-(d / (2.2 * k)) ** 2) * 1.0)[..., None] * FAROL
    luz += (np.exp(-(d / (16 * k)) ** 2) * 0.42)[..., None] * FAROL
    # la luz del farol cae sobre el muro y el patio, hacia abajo
    caida = np.exp(-(((xx - f['x'] * W) / (20 * k)) ** 2 + ((yy - (f['y'] * H + 22 * k)) / (30 * k)) ** 2)) * 0.22
    luz += caida[..., None] * FAROL
luces = Image.fromarray(np.clip(luz, 0, 255).astype(np.uint8))

# ---------- 3. guardar en los anchos servidos (nunca más que la foto) ----------
servidos = sorted(set(min(x, W) for x in F['anchos']))
ficheros = []
for w in servidos:
    h = round(H * w / W)
    c = casa if w == W else casa.resize((w, h), Image.LANCZOS)
    lz = luces if w == W else luces.resize((w, h), Image.LANCZOS)
    c.save(SAL / f'casa-{w}.webp', 'WEBP', quality=86, alpha_quality=92, method=6)
    c.save(SAL / f'casa-{w}.png', 'PNG', optimize=True)
    lz.save(SAL / f'luces-{w}.webp', 'WEBP', quality=80, method=6)
    lz.save(SAL / f'luces-{w}.jpg', 'JPEG', quality=82, optimize=True)
    ficheros += [f'casa-{w}.webp', f'casa-{w}.png', f'luces-{w}.webp', f'luces-{w}.jpg']
    print(f'  {w}×{h}: casa {os.path.getsize(SAL / f"casa-{w}.webp") // 1024} KB (webp), {os.path.getsize(SAL / f"casa-{w}.png") // 1024} KB (png); luces {os.path.getsize(SAL / f"luces-{w}.webp") // 1024} KB')
escribir_json(SAL / 'portada.json', {'foto': F['nombre'], 'fuente': origen, 'ancho': W, 'alto': H, 'servidos': servidos, 'ficheros': ficheros,
                                     'cielo': round(float(fr_cielo), 4), 'horizonte': horizonte, 'prueba': PRUEBA})
if not PRUEBA:
    for p in SAL.iterdir():
        if p.suffix in ('.webp', '.png', '.jpg') and p.name not in ficheros: p.unlink(); print('  fuera', p.name)
print('→', SAL.relative_to(B))

# ---------- 4. la prueba para mirar ----------
if '--ver' in sys.argv:
    k2 = 2
    fondo = Image.new('RGB', (W, H), (255, 0, 255)); fondo.paste(casa, (0, 0), casa)
    marcas = fondo.resize((W * k2, H * k2), Image.NEAREST); d = ImageDraw.Draw(marcas)
    for v in G['ventanas']: d.polygon([(x * W * k2, y * H * k2) for x, y in v['poligono']], outline=(255, 255, 0))
    for f in G['faroles']: d.ellipse([f['x'] * W * k2 - 5, f['y'] * H * k2 - 5, f['x'] * W * k2 + 5, f['y'] * H * k2 + 5], outline=(0, 255, 0))
    d.line([(i / 100 * W * k2, horizonte[i] * H * k2) for i in range(101)], fill=(0, 255, 255), width=1)
    zb = G['nombre']['base']; d.line([(0, zb * H * k2), (W * k2, zb * H * k2)], fill=(255, 80, 0), width=1)
    # de noche: la foto oscurecida y azulada + las luces (como en la web: filtro y mezcla «screen»)
    oscura = np.asarray(src).astype(np.float32) * np.array([0.20, 0.24, 0.36])
    noche = 255 - (255 - oscura) * (255 - np.asarray(luces).astype(np.float32)) / 255
    cielo_n = np.zeros_like(oscura); cielo_n[:] = (16, 24, 44)
    noche = np.where(cielo[..., None], cielo_n, noche)
    noche = Image.fromarray(np.clip(noche, 0, 255).astype(np.uint8)).resize((W * k2, H * k2), Image.LANCZOS)
    ver = Image.new('RGB', (W * k2, H * k2 * 2)); ver.paste(marcas, (0, 0)); ver.paste(noche, (0, H * k2))
    (B / 'ref').mkdir(exist_ok=True)
    ver.save(B / 'ref/portada-ver.png')
    print('→ ref/portada-ver.png')
