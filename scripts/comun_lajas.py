# Lo común de las lajas: el azar con semilla y el material de pizarra PROCEDURAL. Es la MISMA receta que js/muro.js
# (funciones azar(), ruido2() y pizarra()): Python la usa para la imagen fija del muro (el respaldo y el LCP) y para el
# pie; el navegador, para pintar cada laja a la resolución de la pantalla. Si se cambia aquí, se cambia allí.
# Colores medidos con PIL en sus fachadas (scripts/lajas.py --medir): la pizarra de la casa es un gris neutro algo cálido
# (#6D6A65 de mediana en entorno-sierra, #707469 en at-sierra-exteriores-10, #6A655F en home-3) con lajas más azuladas y
# vetas de óxido pardo-ocre (#6F583C a #8A7153).
import numpy as np

U32 = np.uint32
PIZARRA = np.array([0x6D, 0x6A, 0x65], np.float32) / 255
AZULADA = np.array([0x5B, 0x64, 0x6A], np.float32) / 255
CALIDA = np.array([0x78, 0x6E, 0x63], np.float32) / 255
OXIDO = np.array([0x7E, 0x62, 0x42], np.float32) / 255
NUCLEO = np.array([0x24, 0x23, 0x22], np.float32) / 255     # lo oscuro entre lajas: la hondura del muro
LUZ = (-0.36, -0.93)                                        # de arriba a la izquierda (y hacia abajo)


def mulberry32(a):
    """El mismo generador que js/muro.js (azar(semilla)). Devuelve una función que da [0, 1)."""
    st = [a & 0xFFFFFFFF]

    def r():
        st[0] = (st[0] + 0x6D2B79F5) & 0xFFFFFFFF
        a = st[0]
        t = ((a ^ (a >> 15)) * (1 | a)) & 0xFFFFFFFF
        t = ((t + (((t ^ (t >> 7)) * (61 | t)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296
    return r


def _u(x):
    return (np.asarray(x).astype(np.int64) & 0xFFFFFFFF).astype(U32)


def hash2(ix, iy, s):
    with np.errstate(over='ignore'):
        h = (_u(ix) * U32(0x27D4EB2D)) ^ (_u(iy) * U32(0x165667B1)) ^ (U32(s & 0xFFFFFFFF) * U32(0x9E3779B1))
        h = (h ^ (h >> U32(15))) * U32(0x2C1B3C6D)
        h = (h ^ (h >> U32(12))) * U32(0x297A2D39)
        h = h ^ (h >> U32(15))
    return h.astype(np.float64) / 4294967296.0


def ruido2(x, y, s):
    x0 = np.floor(x); y0 = np.floor(y)
    fx = x - x0; fy = y - y0
    sx = fx * fx * (3 - 2 * fx); sy = fy * fy * (3 - 2 * fy)
    a = hash2(x0, y0, s); b = hash2(x0 + 1, y0, s); c = hash2(x0, y0 + 1, s); d = hash2(x0 + 1, y0 + 1, s)
    return (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy


def suave(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def parametros(semilla, h):
    """Los rasgos de una laja, sacados de su semilla en el MISMO orden que js/muro.js."""
    r = mulberry32(semilla)
    p = {}
    p['lum'] = 0.84 + 0.30 * r()
    p['tinte'] = r() * 2 - 1
    p['pendiente'] = (r() - 0.5) * 0.08
    nb = 3 + int(r() * 4)
    cortes = sorted(0.12 + 0.76 * r() for _ in range(nb))
    p['bandas'] = [(c * h, (r() - 0.5) * 0.2, (0.10 + 0.22 * r()) if r() < 0.55 else 0.0, (0.022 + 0.03 * r()) * h) for c in cortes]
    p['base'] = (r() - 0.5) * 0.12
    p['oxido'] = (0.35 + 0.45 * r()) if r() < 0.42 else 0.0
    p['ox'] = (r() * 97, r() * 89)
    p['n'] = int(r() * 100000)
    return p


def pizarra(px, py, poli, h, semilla, escala):
    """Color (RGB 0-1) y alfa de la laja en los puntos (px, py), en unidades del rótulo y relativos a su centro.
    poli: vértices (convexo, sentido cualquiera); h: grueso de la laja; escala: píxeles por unidad (para el borde)."""
    p = parametros(semilla, h)
    P = np.asarray(poli, np.float64)
    cx, cy = P[:, 0].mean(), P[:, 1].mean()
    top = P[:, 1].min(); izq = P[:, 0].min()
    u = px - izq; v = py - top
    # distancia con signo al borde (positiva dentro) y la normal del lado más cercano
    dmin = np.full(px.shape, 1e9); nx = np.zeros(px.shape); ny = np.zeros(px.shape)
    for i in range(len(P)):
        ax, ay = P[i]; bx, by = P[(i + 1) % len(P)]
        ex, ey = bx - ax, by - ay
        L = np.hypot(ex, ey) or 1e-9
        onx, ony = ey / L, -ex / L
        if ((ax + bx) / 2 - cx) * onx + ((ay + by) / 2 - cy) * ony < 0:   # que mire hacia fuera
            onx, ony = -onx, -ony
        d = -((px - ax) * onx + (py - ay) * ony)         # dentro → positiva
        m = d < dmin
        dmin = np.where(m, d, dmin); nx = np.where(m, onx, nx); ny = np.where(m, ony, ny)
    alfa = np.clip(dmin * escala + 0.5, 0, 1)
    # vetas: láminas de la pizarra a lo largo de la laja, algo onduladas
    vv = v + p['pendiente'] * u + 0.035 * h * (ruido2(u / (1.7 * h) + p['n'] % 1000, 0.5, p['n']) - 0.5)
    lam = np.full(px.shape, p['base'])
    oscuro = np.ones(px.shape)
    for (b, delta, grieta, ancho) in p['bandas']:
        lam = lam + delta * suave(b - 0.012 * h, b + 0.012 * h, vv) - delta * 0.5
        if grieta:
            oscuro = oscuro * (1 - grieta * np.exp(-((vv - b) / ancho) ** 2))
    grano = (ruido2(u / (0.8 * h), vv / (0.11 * h), p['n'] + 1) - 0.5) * 0.11 + (ruido2(u / (0.23 * h), vv / (0.05 * h), p['n'] + 2) - 0.5) * 0.06
    t = p['tinte']
    base = PIZARRA + ((AZULADA if t < 0 else CALIDA) - PIZARRA) * abs(t) * 0.75
    k = (1 + lam + grano) * oscuro * p['lum'] * (1 + 0.06 * (0.5 - v / h))
    col = base[None, :] * k.reshape(-1)[:, None]
    if p['oxido']:
        m = suave(0.5, 0.8, ruido2(u / (1.3 * h) + p['ox'][0], v / (0.7 * h) + p['ox'][1], p['n'] + 3)) * p['oxido']
        m = m.reshape(-1)[:, None]
        col = col + (OXIDO[None, :] * (0.92 + grano.reshape(-1)[:, None]) - col) * m
    # el canto: luz arriba a la izquierda, sombra abajo
    borde = np.clip(1 - dmin / (0.10 * h), 0, 1)
    cara = nx * LUZ[0] + ny * LUZ[1]                    # >0: el lado mira a la luz
    k2 = 1 + 0.26 * borde * np.clip(cara, 0, 1) - 0.34 * borde * np.clip(-cara, 0, 1)
    col = col * k2.reshape(-1)[:, None]
    return np.clip(col, 0, 1).reshape(px.shape + (3,)), alfa
