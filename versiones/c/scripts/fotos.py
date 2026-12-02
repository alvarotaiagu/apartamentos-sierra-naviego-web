# Fotos de la versión C → img/fotos/<nombre>-<ancho>.{webp,jpg} + data/fotos.json (UN solo fichero de datos). NUNCA amplía.
#   python -I -X utf8 scripts/fotos.py                      (desde versiones/c)
#   python -I -X utf8 scripts/fotos.py --entrada <carpeta>  (busca primero ahí los ficheros de «fuente»)
#   python -I -X utf8 scripts/fotos.py --prueba-grande      (solo pruebas: ref/prueba/, una portada de 2400 px que NO se publica)
#
# data/fotos.json es a la vez el catálogo y el resultado:
# - lo que se edita a mano: "portada" (qué foto manda en la portada) y, de cada foto, "fuente" (el fichero original),
#   "alt", "pie", "apartamento" y "estancia";
# - lo que escribe este script (no tocar): "ancho", "alto", "anchos", "ficheros", "nitidez".
# Si data/fotos.json no existe, se crea con el catálogo de SEMILLA (abajo), comprobado mirando cada foto el 2026-12-02.
#
# Reglas (ref/VERSIONES-COMUN.md):
# - Solo fotos de su web: ref/origen/wp-rec/ y ref/origen/wp/ de la raíz (los nombres con tilde están en NFD; en wp/,
#   los que tienen tilde o eñe son páginas de error y sus copias buenas están en wp-rec/).
# - NUNCA: foto-familia, historia-la-era, foto-parreiro, foto-pradín*, capturas, Fonrín, viñedos, madreñas, basílica,
#   cerámica, ruta-de-montaña. Las de paisaje de su web no van (autoría sin comprobar).
# - Nunca se amplía: los anchos servidos son ≤ el ancho real. La nitidez (detalle fino a tamaño real frente a la mitad;
#   ≲ 0,5 = ampliada, blanda) se mide y se guarda: construir.mjs no deja las blandas en huecos grandes.
# - Interiores: gradación suave y común a toda la versión, solo color (25 % hacia el gris medio de la foto, saturación
#   ×0,92, sombras un punto arriba). Sin recortes ni fondos nuevos.
import json, sys, unicodedata
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

C = Path(__file__).resolve().parent.parent          # versiones/c
RAIZ = C.parent.parent                              # la web de la raíz (solo lectura)
DATOS = C / 'data/fotos.json'
SAL = C / 'img/fotos'
PROHIBIDAS = ('foto-familia', 'historia-la-era', 'foto-parreiro', 'foto-pradín', 'captura-de-pantalla', 'fonrín', 'viñ',
              'madreñas', 'basílica', 'cerámica', 'ruta-de-montaña')
CAMBIOS = (('a´', 'á'), ('e´', 'é'), ('i´', 'í'), ('o´', 'ó'), ('u´', 'ú'), ('n~', 'ñ'))
ANCHOS = (360, 560, 800, 1200, 1600, 1920, 2400)

args = sys.argv[1:]
ENTRADA = Path(args[args.index('--entrada') + 1]).resolve() if '--entrada' in args else None
PRUEBA = '--prueba-grande' in args

SEMILLA = {
  'portada': 'fachada',
  'fotos': [
    # ---- exteriores (de la casa) ----
    ['fachada', 'at-sierra-exteriores-10.jpg', None, 'exteriores', 'La casa de frente, de día: la fachada de piedra de pizarra bajo el tejado de losa a dos aguas, la puerta de madera y un banco, el césped con un caminito de lajas, dos tumbonas y los montes verdes detrás', 'La casa desde el jardín'],
    ['casa-valle', 'at-sierra-exteriores-3.jpg', None, 'exteriores', 'La casa y su jardín en cuesta con el valle de Naviego detrás: el tejado de losa, la terraza enlosada con mesas y sillas y el césped', 'La casa y el valle de Naviego'],
    ['esquina', 'at-sierra-exteriores-1.jpg', None, 'exteriores', 'La entrada: la cancela de madera, el muro de piedra con geranios y el patio enlosado de pizarra, con la casa al fondo bajo un cielo azul', 'La entrada, con el patio de pizarra'],
    ['hastial', 'home-3.jpg', None, 'exteriores', 'El hastial de piedra de la casa, con su alero de madera, las placas de turismo junto a la ventana y el patio de lajas', 'Piedra de pizarra y alero de madera'],
    ['puerta', 'entorno-sierra.jpg', None, 'exteriores', 'La puerta de la casa: dos hojas de madera oscura en el muro de lajas, entre dos faroles, con una ventana con flores a la derecha', 'La puerta, en el muro de lajas'],
    ['panera', 'Panera-de-Casa-Sierra.jpg', None, 'exteriores', 'La panera de madera, con su corredor y su tejado de losa, sobre pegollos de piedra, con la escalera de piedra y el patio enlosado, vista desde el porche', 'La panera, sobre sus pegollos'],
    ['panera-patio', 'at-sierra-exteriores-17.jpg', None, 'exteriores', 'La panera desde el patio de pizarra, con su escalera de piedra, un banco y los montes detrás', 'La panera desde el patio'],
    ['panera-frente', 'home-2.jpg', None, 'exteriores', 'La panera de frente: el corredor de madera con calabazas, los pegollos de piedra y la escalera, con el valle detrás', 'El corredor de la panera'],
    ['prado', 'home-sillas.jpg', None, 'exteriores', 'El prado de la casa: dos sillas de madera entre frutales, con el valle al fondo bajo las nubes', 'El prado, con el valle al fondo'],
    ['mesa', 'home-x.jpg', None, 'exteriores', 'Una mesa de madera con mantel en el prado, entre manzanos sin hojas, con el valle detrás', 'Una mesa en el prado'],
    ['noche', '966416_625169030881210_1009555922_o-e1615478374211.jpg', None, 'exteriores', 'La casa de noche: la fachada de piedra iluminada, la puerta de madera entre dos faroles, el jardín y los árboles', 'La casa de noche'],
    ['senal', 'señal-de-apartamentos-sierra-palacio-de-naviego.jpg', None, 'exteriores', 'El cartel de madera de Apartamentos Sierra, con letras verdes, cubierto de nieve', 'El cartel, un día de nieve'],
    # ---- La Era (cama de 180 bajo las vigas y los velux) ----
    ['era-cama', 'La-Era-principal.png', 'era', 'dormitorio', 'La Era: la cama de 180 con colcha verde y blanca bajo las vigas de castaño, un velux en el techo abuhardillado y una ventana pequeña con un cojín rojo', 'Cama de 180 bajo los velux'],
    ['era-dormitorio', 'at-sierra-la-era-4.jpg', 'era', 'dormitorio', 'La Era: la cama con manta naranja bajo las vigas, un arcón a los pies, la ventana con un cojín rojo en el poyete, la televisión y un sillón de mimbre', 'El estudio bajo las vigas'],
    ['era-arcon', 'La-Era-2.png', 'era', 'dormitorio', 'La Era: la cama con manta naranja y un arcón a los pies, bajo las vigas, con la puerta de madera y el baño al fondo', 'La puerta del baño'],
    ['era-velux', 'apartamento-sierra-la-era.jpg', 'era', 'sala', 'La Era: el rincón de lectura bajo un velux, con un sillón de mimbre, las vigas del techo y la televisión sobre un mueble de madera', 'El rincón de lectura'],
    ['era-cocina', 'la-era-apartamentos-sierra.jpg', 'era', 'sala', 'La Era: la cocina de madera bajo las vigas, con microondas, y una mesa plegable con dos taburetes', 'La cocina'],
    ['era-estudio', 'La-Era-3.png', 'era', 'sala', 'La Era: el estudio, con la cocina al fondo bajo un velux, una mesa alta, un sillón de mimbre y la televisión', 'Cocina y estar'],
    ['era-bano', 'Baño-de-la-Era.png', 'era', 'bano', 'La Era: la bañera de patas, gris por fuera, junto a una pared de lajas de piedra y bajo una viga de castaño, con el lavabo al lado', 'La bañera de patas'],
    # ---- El Parreiro (cabecero de forja y cama de 135) ----
    ['parreiro-cama', 'El-Parreiro.png', 'parreiro', 'dormitorio', 'El Parreiro: la cama de 135 con cabecero de forja, dos sillones estampados, una mesita y la cocina al fondo junto a la ventana', 'Cama de 135 y cabecero de forja'],
    ['parreiro-forja', 'parreiro.jpg', 'parreiro', 'dormitorio', 'El Parreiro: la cama de 135 con cabecero de forja y una manta de punto, una mesa de madera y tres cuadros pequeños', 'El cabecero de forja'],
    ['parreiro-armario', 'at-sierra-el-parreiro-3.jpg', 'parreiro', 'dormitorio', 'El Parreiro: la cama con colcha de cuadros, una mesilla y el armario de madera con puertas de cuarterones', 'La cama y el armario'],
    ['parreiro-sala', 'apartamento-parreiro.jpg', 'parreiro', 'sala', 'El Parreiro: el rincón de estar con dos sillones estampados, una mesita y un aparador de madera ante una pared naranja', 'El rincón de estar'],
    ['parreiro-ventana', 'El-parreiro-4.png', 'parreiro', 'sala', 'El Parreiro: la ventana abierta al jardín verde, entre dos sillones, con la cocina de madera a la derecha', 'La ventana al jardín'],
    ['parreiro-aparador', 'El-Parreiro-3.png', 'parreiro', 'sala', 'El Parreiro: la cama y, enfrente, el aparador de madera con la televisión, la pared naranja y un sillón', 'El aparador'],
    ['parreiro-bano', 'baño-parreiro.jpg', 'parreiro', 'bano', 'El Parreiro: el baño con ducha de plato, azulejo oscuro y blanco, toallero y un lavabo sobre encimera de madera', 'El baño, con ducha'],
    # ---- El Pradín (dos camas de 90 y pared de piedra) ----
    ['pradin-habitacion', 'El-Pradín.png', 'pradin', 'dormitorio', 'El Pradín: la habitación con dos camas de 90 juntas, una pared de lajas de piedra con ventana y una lámpara de cristal', 'Dos camas de 90, juntas'],
    ['pradin-camas', 'at-sierra-el-pradc3adn-2.jpg', 'pradin', 'dormitorio', 'El Pradín: las dos camas juntas con colcha gris, dos mesillas, un radiador y la ventana con geranios en la pared de piedra', 'La ventana con geranios'],
    ['pradin-sala', 'El-Pradín-apartamentos-sierra.png', 'pradin', 'sala', 'El Pradín: la sala con la cocina de madera a la izquierda, un sofá, una alfombra roja redonda y una pared de piedra con ventana', 'La sala, con la pared de piedra'],
    ['pradin-cocina', 'El-pradín-4.png', 'pradin', 'sala', 'El Pradín: la cocina de madera con microondas y campana, y el sofá con una manta junto a la pared de piedra', 'La cocina y el sofá'],
    ['pradin-ventana', 'El-pradín-apartamentos-S.png', 'pradin', 'sala', 'El Pradín: una ventana de madera abierta en el muro de piedra, con geranios rojos, y una mesita con una revista', 'Una ventana en el muro'],
    ['pradin-bano', 'baño-pradin.jpg', 'pradin', 'bano', 'El Pradín: el lavabo blanco sobre encimera de madera con un espejo grande, toallero y secador', 'El lavabo'],
  ],
}
INTERIORES = {'dormitorio', 'sala', 'bano'}


def normal(n):
    n = unicodedata.normalize('NFC', n).lower()
    for a, b in CAMBIOS: n = n.replace(a, b)
    return n


def buscar(nombre):
    """Primero en --entrada; luego las fotos de su web (copias buenas antes que las de wp/)."""
    clave = normal(nombre)
    carpetas = ([ENTRADA] if ENTRADA else []) + [RAIZ / 'ref/origen/wp-rec', RAIZ / 'ref/origen/wp']
    for carpeta in carpetas:
        if not carpeta.is_dir(): continue
        for p in carpeta.iterdir():
            if normal(p.name) == clave and not p.read_bytes()[:20].lstrip().lower().startswith((b'<!doctype', b'<html')):
                return p
    raise FileNotFoundError(nombre)


def nitidez(im):
    g = np.asarray(im.convert('L'), dtype=np.float32)
    lap = lambda a: np.abs(a[1:-1, 2:] + a[1:-1, :-2] + a[2:, 1:-1] + a[:-2, 1:-1] - 4 * a[1:-1, 1:-1]).mean()
    h = Image.fromarray(g.astype(np.uint8)).resize((g.shape[1] // 2, g.shape[0] // 2), Image.LANCZOS)
    return float(lap(g) / max(1e-6, lap(np.asarray(h, dtype=np.float32))))


def gradar(im):
    a = np.asarray(im.convert('RGB'), dtype=np.float32) / 255
    medio = a.reshape(-1, 3).mean(0); gris = medio.mean()
    a = a * (1 + 0.25 * (gris / np.maximum(medio, 1e-3) - 1))         # 25 % hacia el gris medio (paredes naranjas)
    lum = (a @ np.array([0.2126, 0.7152, 0.0722]))[..., None]
    a = lum + (a - lum) * 0.92                                         # saturación ×0,92
    a = a + 0.035 * (1 - a) * (1 - np.clip(lum * 2, 0, 1))             # sombras, un punto arriba
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))


def anchos_de(w0):
    return sorted(set([w for w in ANCHOS if w < w0 * 0.92] + [w0]))


def hacer(f, im, salida, rel, interior):
    w0, h0 = im.size
    n = nitidez(im)
    if interior: im = gradar(im)
    hechos = anchos_de(w0)
    for w in hechos:
        r = im if w == w0 else im.resize((w, round(h0 * w / w0)), Image.LANCZOS)
        r.save(salida / f'{f["nombre"]}-{w}.webp', 'WEBP', quality=82, method=6)
        r.save(salida / f'{f["nombre"]}-{w}.jpg', 'JPEG', quality=84, optimize=True, progressive=True)
    f.update({'ancho': w0, 'alto': h0, 'anchos': hechos, 'nitidez': round(n, 2),
              'ficheros': {e: [f'{rel}{f["nombre"]}-{w}.{e}' for w in hechos] for e in ('webp', 'jpg')}})
    return f


def catalogo():
    if DATOS.exists():
        return json.loads(DATOS.read_text(encoding='utf-8'))
    claves = ('nombre', 'fuente', 'apartamento', 'estancia', 'alt', 'pie')
    return {'portada': SEMILLA['portada'], 'fotos': [dict(zip(claves, x)) for x in SEMILLA['fotos']]}


def og(cat):
    """img/og.jpg (1200×630): el papel, el nombre en Ibarra y la portada a su tamaño real (sin ampliar)."""
    por = {f['nombre']: f for f in cat['fotos']}
    lead = por[cat['portada']]
    foto = Image.open(C / lead['ficheros']['jpg'][-1]).convert('RGB')
    if foto.width > 600: foto = foto.resize((600, round(foto.height * 600 / foto.width)), Image.LANCZOS)
    lienzo = Image.new('RGB', (1200, 630), (0xF5, 0xF4, 0xF1))
    lienzo.paste(foto, (1200 - 60 - foto.width, (630 - foto.height) // 2))
    d = ImageDraw.Draw(lienzo)
    ttf = C / 'ref/fuentes/IbarraRealNova.ttf'
    grande = ImageFont.truetype(str(ttf), 92); peq = ImageFont.truetype(str(ttf), 30)
    try: grande.set_variation_by_axes([500]); peq.set_variation_by_axes([400])
    except Exception: pass
    d.text((60, 170), 'Apartamentos', font=ImageFont.truetype(str(ttf), 54), fill=(0x1E, 0x1F, 0x21))
    d.text((56, 225), 'Sierra', font=grande, fill=(0x6D, 0x2A, 0x13))
    d.text((60, 360), 'Palacio de Naviego', font=peq, fill=(0x1E, 0x1F, 0x21))
    d.text((60, 400), 'Cangas del Narcea, Asturias', font=peq, fill=(0x54, 0x56, 0x5A))
    lienzo.save(C / 'img/og.jpg', 'JPEG', quality=86, optimize=True)


if PRUEBA:
    # Fichero de PRUEBA del hueco elástico de portada: la casa de noche ampliada a 2400 px. Solo para verificar.mjs; vive en
    # ref/ (git lo ignora) y no se publica nunca: una foto ampliada no puede ir a la web.
    sal = C / 'ref/prueba/fotos'; sal.mkdir(parents=True, exist_ok=True)
    cat = catalogo()
    noche = next(f for f in cat['fotos'] if f['nombre'] == 'noche')
    im = Image.open(buscar(noche['fuente'])).convert('RGB')
    im = im.resize((2400, round(im.height * 2400 / im.width)), Image.LANCZOS)
    f = hacer({'nombre': 'portada-prueba', 'fuente': '(prueba: la casa de noche ampliada; NO se publica)', 'apartamento': None,
               'estancia': 'exteriores', 'alt': 'Prueba de la portada grande', 'pie': 'Prueba de la portada grande'}, im, sal, 'ref/prueba/fotos/', False)
    cat['fotos'].append(f); cat['portada'] = 'portada-prueba'
    (C / 'ref/prueba/fotos.json').write_text(json.dumps(cat, ensure_ascii=False, indent=1), encoding='utf-8')
    print('→ ref/prueba/fotos.json (portada de prueba de', f['ancho'], 'px)')
    sys.exit(0)

SAL.mkdir(parents=True, exist_ok=True)
cat = catalogo()
nombres = [f['nombre'] for f in cat['fotos']]
assert len(set(nombres)) == len(nombres), 'nombres repetidos en data/fotos.json'
assert cat['portada'] in nombres, 'la portada no está en la lista'
for f in cat['fotos']:
    assert not any(x in normal(f['fuente']) for x in PROHIBIDAS), 'foto prohibida: ' + f['fuente']
    im = Image.open(buscar(f['fuente'])).convert('RGB')
    hacer(f, im, SAL, 'img/fotos/', f['estancia'] in INTERIORES)
    f['fuente'] = unicodedata.normalize('NFC', f['fuente'])
    print(f['nombre'].ljust(18), f['fuente'][:52].ljust(52), f['ancho'], 'x', f['alto'], 'nitidez', f['nitidez'], '(gradada)' if f['estancia'] in INTERIORES else '')
orden = ('nombre', 'fuente', 'apartamento', 'estancia', 'alt', 'pie', 'ancho', 'alto', 'anchos', 'nitidez', 'ficheros')
cat = {'nota': 'Catálogo y resultado de scripts/fotos.py. A mano: «portada» y, de cada foto, fuente, alt, pie, apartamento y estancia. El resto lo escribe el script.',
       'portada': cat['portada'], 'fotos': [{k: f[k] for k in orden} for f in cat['fotos']]}
DATOS.parent.mkdir(exist_ok=True)
DATOS.write_text(json.dumps(cat, ensure_ascii=False, indent=1), encoding='utf-8')
vivos = {Path(x).name for f in cat['fotos'] for e in ('webp', 'jpg') for x in f['ficheros'][e]}
for p in SAL.iterdir():
    if p.name not in vivos: p.unlink(); print('  fuera', p.name)
og(cat)
print(f'→ data/fotos.json ({len(cat["fotos"])} fotos), img/fotos/, img/og.jpg')
