# «Laja a laja»: el nombre de piedra. Rellena las letras de SIERRA con hiladas de lajas de pizarra, como un muro de
# piedra seca, y saca todo lo que usa la web:
#   data/lajas.json           dos juegos («ancho»: SIERRA en una línea; «alto»: SIE / RRA para el móvil), cada laja con
#                             su polígono convexo (relativo a su centro), su centro, su hilada, su grueso y su semilla;
#                             y el contorno de las letras (trazado SVG) para el hueco oscuro y la ventana a la casa.
#   img/muro/muro-<juego>-<ancho>.webp (+ .png del mediano): el muro YA ASENTADO, con alfa. Es la imagen del h1 (el
#                             respaldo sin JS, sin lienzo y con movimiento reducido, y el LCP) y la del pie.
#   data/adornos.json         la hilada corta de los separadores, las tres lajas del menú y la laja del sello.
#   python -I -X utf8 scripts/lajas.py            (unos 40 s)
#   python -I -X utf8 scripts/lajas.py --medir    (solo vuelve a medir la paleta en sus fotos)
# La letra es Anybody (SIL OFL) con el ancho y el peso al tope: solo da la FORMA; la piedra la pone el script. El
# material es procedural (scripts/comun_lajas.py, la misma receta que js/muro.js): nítido a cualquier tamaño.
import json, math, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.basePen import BasePen
sys.path.insert(0, str(Path(__file__).resolve().parent))
from comun_lajas import mulberry32, pizarra, NUCLEO

RAIZ = Path(__file__).resolve().parent.parent
WP = RAIZ / 'ref/origen/wp'

if '--medir' in sys.argv:
    import colorsys
    hexs = lambda c: '#%02X%02X%02X' % tuple(int(round(x)) for x in c)
    for f, caja in [('entorno-sierra.jpg', (0, 0, 800, 420)), ('at-sierra-exteriores-10.jpg', (60, 40, 500, 300)), ('home-3.jpg', (60, 30, 500, 260))]:
        a = np.asarray(Image.open(WP / f).convert('RGB').crop(caja), dtype=np.float32).reshape(-1, 3)[::7]
        hsv = np.array([colorsys.rgb_to_hsv(*(q / 255)) for q in a])
        piz = a[(hsv[:, 1] < 0.22) & (hsv[:, 2] > 0.18) & (hsv[:, 2] < 0.75)]
        ox = a[(hsv[:, 0] > 0.04) & (hsv[:, 0] < 0.13) & (hsv[:, 1] > 0.25) & (hsv[:, 2] > 0.25) & (hsv[:, 2] < 0.8)]
        print(f, 'pizarra p20/p50/p80', *[hexs(np.percentile(piz, q, axis=0)) for q in (20, 50, 80)], '| óxido p30/p50/p70', *[hexs(np.percentile(ox, q, axis=0)) for q in (30, 50, 70)])
    sys.exit(0)


class Aplana(BasePen):
    """Contornos de un glifo como polilíneas (curvas en 8 tramos)."""
    def __init__(self, gs):
        super().__init__(gs); self.cs = []; self.c = None
    def _moveTo(self, p): self.c = [p]; self.cs.append(self.c)
    def _lineTo(self, p): self.c.append(p)
    def _curveToOne(self, a, b, c):
        p0 = self.c[-1]
        for i in range(1, 9):
            t = i / 8; m = 1 - t
            self.c.append((m**3 * p0[0] + 3 * m * m * t * a[0] + 3 * m * t * t * b[0] + t**3 * c[0], m**3 * p0[1] + 3 * m * m * t * a[1] + 3 * m * t * t * b[1] + t**3 * c[1]))
    def _qCurveToOne(self, a, b):
        p0 = self.c[-1]
        for i in range(1, 9):
            t = i / 8; m = 1 - t
            self.c.append((m * m * p0[0] + 2 * m * t * a[0] + t * t * b[0], m * m * p0[1] + 2 * m * t * a[1] + t * t * b[1]))
    def _closePath(self): pass
    def _endPath(self): pass


def letras(lineas, wdth, tracking, interlinea):
    """Contornos de las letras, en unidades de la fuente con y hacia ABAJO (0 = altura de mayúsculas de la 1.ª línea)."""
    f = instancer.instantiateVariableFont(TTFont(RAIZ / 'ref/raw/fuentes/Anybody.ttf'), {'wdth': wdth, 'wght': 900})
    gs = f.getGlyphSet(); cmap = f.getBestCmap(); hmtx = f['hmtx']
    cap = f['OS/2'].sCapHeight
    out = []
    for li, texto in enumerate(lineas):
        x = 0; y0 = li * cap * (1 + interlinea)
        for ci, ch in enumerate(texto):
            g = cmap[ord(ch)]
            pen = Aplana(gs); gs[g].draw(pen)
            lsb = min(p[0] for c in pen.cs for p in c)
            cs = [[(x + px - lsb, y0 + cap - py) for px, py in c] for c in pen.cs]
            ancho = max(p[0] for c in cs for p in c) - x
            out.append({'linea': li, 'letra': ch, 'contornos': cs})
            x += ancho + tracking * cap
    # cada línea centrada respecto a la más ancha
    anchos = [max(p[0] for L in out if L['linea'] == li for c in L['contornos'] for p in c) for li in range(len(lineas))]
    for L in out:
        dx = (max(anchos) - anchos[L['linea']]) / 2
        L['contornos'] = [[(px + dx, py) for px, py in c] for c in L['contornos']]
    return out, cap


def mascara(contornos, esc, W, H, pad):
    """Máscara par-impar (los huecos de la R y la A quedan fuera)."""
    m = np.zeros((H, W), bool)
    for c in contornos:
        im = Image.new('1', (W, H), 0)
        ImageDraw.Draw(im).polygon([((x + pad) * esc, (y + pad) * esc) for x, y in c], fill=1)
        m ^= np.asarray(im, bool)
    return m


def tramos(fila):
    d = np.diff(np.concatenate([[0], fila.astype(np.int8), [0]]))
    return list(zip(np.where(d == 1)[0], np.where(d == -1)[0]))


def casco(pts):
    pts = sorted(set((round(x, 2), round(y, 2)) for x, y in pts))
    if len(pts) < 3: return pts
    cruz = lambda o, a, b: (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo, hi = [], []
    for p in pts:
        while len(lo) >= 2 and cruz(lo[-2], lo[-1], p) <= 0: lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(hi) >= 2 and cruz(hi[-2], hi[-1], p) <= 0: hi.pop()
        hi.append(p)
    return lo[:-1] + hi[:-1]


def irregular(xl_b, xr_b, xl_t, xr_t, yb, yt, h, r):
    """Una laja: el trapecio de su hueco con las esquinas desconchadas y los cantos algo combados (convexa)."""
    j = lambda a: (r() - 0.5) * 2 * a * h
    bl = (xl_b + j(0.05), yb + j(0.05)); br = (xr_b + j(0.05), yb + j(0.05))
    tr = (xr_t + j(0.05), yt + j(0.05)); tl = (xl_t + j(0.05), yt + j(0.05))
    esquinas = [bl, br, tr, tl]
    pts = []
    obligada = int(r() * 4)                                  # al menos una esquina desconchada
    for i, c in enumerate(esquinas):
        prev, nxt = esquinas[i - 1], esquinas[(i + 1) % 4]
        if r() < 0.82 or i == obligada:
            a, b = 0.07 + 0.24 * r(), 0.07 + 0.24 * r()
            def hacia(p, q, d):
                L = math.hypot(q[0] - p[0], q[1] - p[1]) or 1
                d = min(d * h, L * 0.4)
                return (p[0] + (q[0] - p[0]) * d / L, p[1] + (q[1] - p[1]) * d / L)
            pts += [hacia(c, prev, a), hacia(c, nxt, b)]
        else:
            pts.append(c)
    # cantos largos algo combados hacia fuera (arriba y abajo)
    for (p, q, s) in ((bl, br, 1), (tl, tr, -1)):
        for t in (0.3 + 0.1 * r(), 0.6 + 0.12 * r()):
            if r() < 0.7:
                pts.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + s * (0.005 + 0.045 * r()) * h))
    return casco(pts)


def generar(nombre, lineas, wdth, hilada_rel, semilla, tracking=0.075, interlinea=0.16):
    L, cap = letras(lineas, wdth, tracking, interlinea)
    xs = [p[0] for l in L for c in l['contornos'] for p in c]; ys = [p[1] for l in L for c in l['contornos'] for p in c]
    x0, y0, x1, y1 = min(xs), min(ys), max(xs), max(ys)
    for l in L: l['contornos'] = [[(x - x0, y - y0) for x, y in c] for c in l['contornos']]
    W, H = x1 - x0, y1 - y0
    esc = 0.5; pad = 4
    MW, MH = int((W + 2 * pad) * esc) + 2, int((H + 2 * pad) * esc) + 2
    r = mulberry32(semilla)
    lajas = []
    h0 = cap * hilada_rel
    gv, gh = cap * 0.0105, cap * 0.0135                     # juntas: entre hiladas y entre lajas
    hilada_global = 0
    for li in range(len(lineas)):
        letras_l = [l for l in L if l['linea'] == li]
        m = mascara([c for l in letras_l for c in l['contornos']], esc, MW, MH, pad)
        ly = [p[1] for l in letras_l for c in l['contornos'] for p in c]
        ybot, ytop = max(ly), min(ly)
        y = ybot
        juntas_abajo = []
        while y - ytop > h0 * 0.45:
            h = h0 * (0.78 + 0.5 * r())
            if r() < 0.08: h *= 1.45
            if y - h < ytop + h0 * 0.4: h = y - ytop               # la última hilada llega a la cabeza de la letra
            yb, yt = y, y - h
            fila = lambda yy: m[min(MH - 1, max(0, int(round((yy + pad) * esc))))]
            tb = tramos(fila(yb - 0.08 * h)); tt = tramos(fila(yt + 0.08 * h)); tm = tramos(fila((yb + yt) / 2))
            juntas = []
            for (a, b) in tm:
                xa, xb = a / esc - pad, b / esc - pad
                if xb - xa < 0.5 * h: continue
                # cada extremo sigue el contorno de la letra por separado, arriba y abajo (las patas de la R y la A)
                def extremo(ts, x, lado):
                    mejor, dmejor = x, 1e9
                    for p, q in ts:
                        p, q = p / esc - pad, q / esc - pad
                        borde = p if lado < 0 else q
                        dentro = p - 0.1 * h <= x <= q + 0.1 * h
                        dd = abs(borde - x) if dentro else abs(borde - x) + h
                        if dd < dmejor: mejor, dmejor = borde, dd
                    return mejor if abs(mejor - x) < 2.2 * h else x
                xlb, xlt = extremo(tb, xa, -1), extremo(tt, xa, -1)
                xrb, xrt = extremo(tb, xb, 1), extremo(tt, xb, 1)
                # cortes de las juntas, cruzadas con las de abajo (como un cantero: nunca junta sobre junta)
                cortes = []
                pos = xa
                while True:
                    lon = h * (2.3 + 3.2 * r())
                    if pos + lon > xb - 1.3 * h:
                        break
                    c = pos + lon
                    for k in range(6):
                        if all(abs(c - j) > 0.55 * h for j in juntas_abajo): break
                        c += 0.4 * h
                    if c > xb - 1.3 * h: break
                    cortes.append(c); pos = c
                bordes = [None] + cortes + [None]
                for k in range(len(bordes) - 1):
                    sl = (r() - 0.5) * 0.3 * h
                    if bordes[k] is None:
                        lb, lt = xlb, xlt
                    else:
                        lb, lt = bordes[k] - sl + gh / 2, bordes[k] + sl + gh / 2
                    sr = (r() - 0.5) * 0.3 * h
                    if bordes[k + 1] is None:
                        rb, rt = xrb, xrt
                    else:
                        rb, rt = bordes[k + 1] - sr - gh / 2, bordes[k + 1] + sr - gh / 2
                    if min(rb - lb, rt - lt) < 0.35 * h: continue
                    poli = irregular(lb, rb, lt, rt, yb - gv / 2, yt + gv / 2, h - gv, r)
                    cx = sum(p[0] for p in poli) / len(poli); cy = sum(p[1] for p in poli) / len(poli)
                    # relativo al centro y redondeado; el redondeo puede dejar un vértice casi alineado algo hacia dentro: casco otra vez
                    rel = casco([(round(px - cx), round(py - cy)) for px, py in poli])
                    lajas.append({'x': round(cx), 'y': round(cy), 'h': round(h - gv), 'hilada': hilada_global, 'linea': li,
                                  's': int(r() * 2**31), 'p': [[int(px), int(py)] for px, py in rel]})
                juntas += cortes
            juntas_abajo = juntas
            hilada_global += 1
            y -= h
    # contorno de las letras como trazado SVG (para el hueco oscuro y la ventana a la casa)
    d = ' '.join('M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in c) + ' Z' for l in L for c in l['contornos'])
    # la línea de suelo de cada línea de letras (el pie del muro)
    suelos = [round(max(p[1] for l in L if l['linea'] == li for c in l['contornos'] for p in c), 1) for li in range(len(lineas))]
    print(f'{nombre}: {"/".join(lineas)} · {len(lajas)} lajas en {hilada_global} hiladas · {W:.0f} × {H:.0f} u (relación {W / H:.2f}) · cap {cap}')
    return {'w': round(W, 1), 'h': round(H, 1), 'cap': cap, 'lineas': lineas, 'suelos': suelos, 'hiladas': hilada_global, 'letras': d, 'lajas': lajas}, L


def pintar(juego, L, ancho, sombra=True):
    """El muro asentado como imagen RGBA de `ancho` píxeles: el hueco oscuro de las letras, la sombra y cada laja."""
    esc = ancho / juego['w']
    margen = int(round(0.04 * juego['cap'] * esc)) + 2
    Wp, Hp = ancho + 2 * margen, int(math.ceil(juego['h'] * esc)) + 2 * margen
    img = np.zeros((Hp, Wp, 4), np.float32)
    # 1. el hueco: la hondura oscura del muro dentro de cada letra
    nuc = Image.new('L', (Wp * 2, Hp * 2), 0)
    m = np.zeros((Hp * 2, Wp * 2), bool)
    for l in L:
        for c in l['contornos']:
            im = Image.new('1', (Wp * 2, Hp * 2), 0)
            ImageDraw.Draw(im).polygon([((x * esc + margen) * 2, (y * esc + margen) * 2) for x, y in c], fill=1)
            m ^= np.asarray(im, bool)
    nuc = Image.fromarray((m * 255).astype(np.uint8)).resize((Wp, Hp), Image.LANCZOS)
    na = np.asarray(nuc, np.float32) / 255
    # 2. sombra de las lajas, desplazada abajo a la derecha y difuminada
    if sombra:
        sm = Image.new('L', (Wp, Hp), 0); ds = ImageDraw.Draw(sm)
        for lj in juego['lajas']:
            ds.polygon([((lj['x'] + px) * esc + margen + 0.05 * lj['h'] * esc, (lj['y'] + py) * esc + margen + 0.11 * lj['h'] * esc) for px, py in lj['p']], fill=255)
        sm = sm.filter(ImageFilter.GaussianBlur(max(1, 0.06 * juego['cap'] * esc * 0.18)))
        sa = np.asarray(sm, np.float32) / 255 * 0.42
    else:
        sa = np.zeros((Hp, Wp), np.float32)
    # composición: sombra (negro azulado) bajo el hueco
    img[..., :3] = np.array([0.10, 0.11, 0.12], np.float32)
    img[..., 3] = sa
    a = na
    img[..., :3] = img[..., :3] * (1 - a[..., None]) * img[..., 3:4] / np.maximum(1e-6, img[..., 3:4] * (1 - a[..., None]) + a[..., None]) + NUCLEO * a[..., None] / np.maximum(1e-6, img[..., 3:4] * (1 - a[..., None]) + a[..., None])
    img[..., 3] = img[..., 3] * (1 - a) + a
    # 3. cada laja con su pizarra
    for lj in juego['lajas']:
        P = np.array(lj['p'], np.float64)
        bx0 = int(math.floor((lj['x'] + P[:, 0].min()) * esc + margen)) - 1; bx1 = int(math.ceil((lj['x'] + P[:, 0].max()) * esc + margen)) + 1
        by0 = int(math.floor((lj['y'] + P[:, 1].min()) * esc + margen)) - 1; by1 = int(math.ceil((lj['y'] + P[:, 1].max()) * esc + margen)) + 1
        gx, gy = np.meshgrid(np.arange(bx0, bx1) + 0.5, np.arange(by0, by1) + 0.5)
        px = (gx - margen) / esc - lj['x']; py = (gy - margen) / esc - lj['y']
        col, al = pizarra(px, py, lj['p'], lj['h'], lj['s'], esc)
        al = al.astype(np.float32)
        zona = img[by0:by1, bx0:bx1]
        ao = zona[..., 3]
        an = al + ao * (1 - al)
        zona[..., :3] = (col * al[..., None] + zona[..., :3] * (ao * (1 - al))[..., None]) / np.maximum(1e-6, an[..., None])
        zona[..., 3] = an
    out = (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8)
    return Image.fromarray(out, 'RGBA'), margen


def adornos():
    """La hilada corta (separador), las tres lajas apiladas (menú) y la laja del sello, en SVG con colores de pizarra."""
    r = mulberry32(20261201)
    def laja(x, y, w, h):
        return irregular(x, x + w, x, x + w, y + h, y, h, r)
    d = lambda poli: 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in poli) + ' Z'
    hilada = []
    x = 0
    for w in (46, 30, 58, 24, 40):
        hilada.append(d(laja(x, 0, w, 13))); x += w + 4
    menu = [d(laja(2, 3, 40, 9)), d(laja(6, 16, 34, 9)), d(laja(0, 29, 44, 9))]
    sello = d(laja(0, 0, 200, 64))
    return {'hilada': {'w': x - 4, 'h': 13, 'lajas': hilada}, 'menu': {'w': 44, 'h': 38, 'lajas': menu}, 'sello': {'w': 200, 'h': 64, 'laja': sello}}


if __name__ == '__main__':
    datos = {'nota': 'scripts/lajas.py: el muro de SIERRA. Unidades de la fuente (Anybody, 2000 por em), y hacia abajo. Cada laja: centro (x, y), grueso h, hilada (de abajo arriba), semilla s y polígono convexo p relativo al centro.'}
    ancho, La = generar('ancho', ['SIERRA'], 100, 1 / 13, 1201, tracking=0.06)
    alto, Lb = generar('alto', ['SIE', 'RRA'], 120, 1 / 10.5, 1202)
    datos['ancho'] = ancho; datos['alto'] = alto
    (RAIZ / 'data').mkdir(exist_ok=True)
    (RAIZ / 'data/lajas.json').write_text(json.dumps(datos, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    (RAIZ / 'data/adornos.json').write_text(json.dumps(adornos(), ensure_ascii=False), encoding='utf-8')
    print('→ data/lajas.json', (RAIZ / 'data/lajas.json').stat().st_size // 1024, 'KB; data/adornos.json')
    sal = RAIZ / 'img/muro'; sal.mkdir(parents=True, exist_ok=True)
    info = {}
    for nombre, juego, L, anchos in (('ancho', ancho, La, [960, 1440, 1920, 2560]), ('alto', alto, Lb, [480, 720, 960, 1200])):
        if '--rapido' in sys.argv: anchos = anchos[:2]
        grande, margen = pintar(juego, L, anchos[-1])
        info[nombre] = {'anchos': anchos, 'margen_rel': round(margen / anchos[-1], 5), 'w': grande.width, 'h': grande.height}
        for w in anchos:
            im = grande if w == anchos[-1] else grande.resize((round(grande.width * w / anchos[-1]), round(grande.height * w / anchos[-1])), Image.LANCZOS)
            im.save(sal / f'muro-{nombre}-{w}.webp', 'WEBP', quality=86, method=6)
            if w == anchos[1]: im.save(sal / f'muro-{nombre}-{w}.png', optimize=True)
            print(f'  img/muro/muro-{nombre}-{w}.webp', im.size, (sal / f'muro-{nombre}-{w}.webp').stat().st_size // 1024, 'KB')
    (sal / 'muro.json').write_text(json.dumps(info), encoding='utf-8')
    print('→ img/muro/')
