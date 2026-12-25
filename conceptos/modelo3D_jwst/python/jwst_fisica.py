"""JWST - 3D Engineering Lab: referencia en Python (solo numpy).

Recalcula de forma independiente lo mismo que js/fisica.js y compara.
  python3 jwst_fisica.py            -> imprime la tabla comparativa
Si existe resultados_js.json (lo genera `node python/exportar_js.js`), coteja
cada valor. Ejes: V1 hacia el cielo, V2 lateral, V3 arriba. Unidades SI.
"""
import json
import os
import re

import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
ARCSEC = np.pi / 648000
SIGMA = 5.670374419e-8


def leer_pupila():
    """La geometria oficial (STPSF) vive una sola vez: dentro de fisica.js."""
    texto = open(os.path.join(AQUI, "..", "js", "fisica.js"), encoding="utf8").read()
    bloque = re.search(r"const PUPILA = (\{.*?\]\}\]?\]?\});", texto, re.S).group(1)
    d = json.loads(bloque)
    segs = [np.array(s["v"]) for s in d["segmentos"]]
    centros = np.array([s["c"] for s in d["segmentos"]])
    return segs, centros, [np.array(s["v"]) for s in d["soportes"]]


SEGS, CENTROS, SOPORTES = leer_pupila()


# ---------------------------------------------------------------- geometria
def dentro(x, y, v):
    r = np.zeros(np.shape(x), bool)
    for (x1, y1), (x2, y2) in zip(v, np.roll(v, 1, axis=0)):
        if y1 == y2:
            continue
        r ^= ((y1 > y) != (y2 > y)) & (x < (x2 - x1) * (y - y1) / (y2 - y1) + x1)
    return r


def area(v):
    x, y = v.T
    return abs(np.dot(x, np.roll(y, 1)) - np.dot(y, np.roll(x, 1))) / 2


def transmision(x, y, soportes=True):
    m = np.any([dentro(x, y, v) for v in SEGS], axis=0)
    if soportes:
        m &= ~np.any([dentro(x, y, v) for v in SOPORTES], axis=0)
    return m


# ------------------------------------------------- 1. trazado exacto de rayos
ESPEJOS = [(15.8797, -0.9967, 0.0), (1.7789, -1.6598, 7.169), (3.0162, -0.6595, -0.7963)]
Z_FSM = 1.04748


def trazar(v2, v3, paso=0.22):
    g = np.arange(-3.3, 3.3001, paso)
    x, y = [a.ravel() for a in np.meshgrid(g, g)]
    ok = transmision(x, y)
    x, y = x[ok], y[ok]
    d = np.array([-np.tan(v2 * ARCSEC), -np.tan(v3 * ARCSEC), -1.0])
    d = np.tile(d / np.linalg.norm(d), (x.size, 1))
    t0 = (9.5 - (x**2 + y**2) / (2 * ESPEJOS[0][0])) / -d[:, 2]
    p = np.c_[x - d[:, 0] * t0, y - d[:, 1] * t0, np.full(x.size, 9.5)]
    L = np.sum(p * d, axis=1)
    for R, k, z0 in ESPEJOS:
        c, q = 1 / R, 1 + k
        w = np.array([1, 1, q])
        o = p - [0, 0, z0]
        A = c * np.sum(w * d * d, 1)
        B = 2 * (c * np.sum(w * o * d, 1) - d[:, 2])
        C = c * np.sum(w * o * o, 1) - 2 * o[:, 2]
        disc = np.sqrt(B * B - 4 * A * C)
        with np.errstate(divide="ignore", invalid="ignore"):
            ts = np.array([(-B - disc) / (2 * A), (-B + disc) / (2 * A)])
        zs = np.abs(o[:, 2] + ts * d[:, 2])
        t = np.where(zs[0] < zs[1], ts[0], ts[1])
        p = p + t[:, None] * d
        L += t
        n = c * w * (p - [0, 0, z0]) - [0, 0, 1]
        n /= np.linalg.norm(n, axis=1)[:, None]
        d = d - 2 * np.sum(d * n, 1)[:, None] * n
    t = (Z_FSM - p[:, 2]) / d[:, 2]
    p = p + t[:, None] * d
    L += t
    d = d * [1, 1, -1]
    # foco de minimo RMS (minimos cuadrados)
    m = d[:, :2] / d[:, 2:]
    b = p[:, :2] - m * p[:, 2:]
    mm, bb = m - m.mean(0), b - b.mean(0)
    zf = -np.sum(mm * bb) / np.sum(mm**2)
    q = b + m * zf
    rms = np.sqrt(np.mean(np.sum((q - q.mean(0)) ** 2, 1)))
    P = np.r_[q.mean(0), zf]
    opl = L + np.sum((P - p) * d, axis=1)
    return dict(z_foco=zf, rms=rms, wfe=opl.std(), b=b, m=m, n=x.size)


def focal_efectiva():
    z = trazar(0, 0, 0.4)["z_foco"]
    h = [(r["b"] + r["m"] * z)[:, 1].mean() for r in (trazar(0, 1, 0.4), trazar(0, -1, 0.4))]
    return abs(h[0] - h[1]) / (2 * ARCSEC)


# ---------------------------------------------------- 2. difraccion por FFT
def pupila(n=256, lado=6.7, sub=4, soportes=True, circular=0.0):
    dx = lado / (n * sub)
    g = (np.arange(n * sub) + 0.5) * dx - lado / 2
    x, y = np.meshgrid(g, g)
    a = (np.hypot(x, y) <= circular / 2) if circular else transmision(x, y, soportes)
    return a.reshape(n, sub, n, sub).mean((1, 3)), lado / n


def psf(lam, n=256, m=1024, opd=None, **k):
    a, dx = pupila(n, **k)
    campo = a.astype(complex)
    if opd is not None:
        g = (np.arange(n) + 0.5) * dx - 3.35
        campo *= np.exp(2j * np.pi * opd(*np.meshgrid(g, g)) / lam)
    f = np.fft.fftshift(np.fft.fft2(campo, (m, m)))
    I = np.abs(f) ** 2 / a.sum() ** 2
    return I, lam / (m * dx) / ARCSEC, a.sum() * dx * dx


def fwhm(I, escala):
    j, i = np.unravel_index(I.argmax(), I.shape)
    s = 0
    for a in np.arange(72) * np.pi / 36:
        r = np.arange(0, 60, 0.02)
        x, y = i + r * np.cos(a), j + r * np.sin(a)
        x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
        u, v = x - x0, y - y0
        c = ((1 - u) * (1 - v) * I[y0, x0] + u * (1 - v) * I[y0, x0 + 1]
             + (1 - u) * v * I[y0 + 1, x0] + u * v * I[y0 + 1, x0 + 1])
        s += r[np.argmax(c <= I.max() / 2)]
    return 2 * s / 72 * escala


def opd_un_segmento(i, piston=0.0, tip=0.0, tilt=0.0):
    """Factor 2 por reflexion. Pistón en m de superficie; giros en arcsec."""
    def f(x, y):
        cerca = np.argmin([(c[0] - x) ** 2 + (c[1] - y) ** 2 for c in CENTROS], axis=0)
        cx, cy = CENTROS[i]
        return np.where(cerca == i, 2 * (piston + tip * ARCSEC * (y - cy) + tilt * ARCSEC * (x - cx)), 0)
    return f


# ----------------------------------------------------- 3. escudo de 5 capas
def escudo(alfa=0.47, eps_sol=0.72, eps_al=0.04, fuga=0.5, S=1361 / 1.01**2, angulo=0.0):
    G, e = (1 - fuga) / (2 / eps_al - 1), eps_al * fuga
    M = np.zeros((5, 5))
    for i in range(4):                       # cuatro huecos
        M[i, i] += G + e
        M[i + 1, i + 1] += G + e
        M[i, i + 1] -= G
        M[i + 1, i] -= G
    M[0, 0] += eps_sol
    M[4, 4] += eps_al
    b = np.array([alfa * S * np.cos(np.radians(angulo)), 0, 0, 0, 0])
    return (np.linalg.solve(M, b) / SIGMA) ** 0.25


# ---------------------------------------------- 4. tres cuerpos restringido
GMS, GME, GML = 1.32712440018e20, 3.986004418e14, 4.9028e12
UA = 1.495978707e11
MU = (GME + GML) / (GMS + GME + GML)
TU = np.sqrt(UA**3 / (GMS + GME + GML))


def der(s):
    x, y, z, vx, vy, vz = s
    r1, r2 = np.sqrt((x + MU) ** 2 + y * y + z * z), np.sqrt((x - 1 + MU) ** 2 + y * y + z * z)
    A, B = (1 - MU) / r1**3, MU / r2**3
    return np.array([vx, vy, vz, 2 * vy + x - A * (x + MU) - B * (x - 1 + MU),
                     -2 * vx + y - (A + B) * y, -(A + B) * z])


def rk4(s, h):
    a = der(s); b = der(s + h / 2 * a); c = der(s + h / 2 * b); d = der(s + h * c)
    return s + h / 6 * (a + 2 * b + 2 * c + d)


def jacobi(s):
    x, y, z, vx, vy, vz = s
    r1, r2 = np.sqrt((x + MU) ** 2 + y * y + z * z), np.sqrt((x - 1 + MU) ** 2 + y * y + z * z)
    return x * x + y * y + 2 * (1 - MU) / r1 + 2 * MU / r2 - vx * vx - vy * vy - vz * vz


def L2():
    # polinomio de quinto grado exacto para la distancia gamma Tierra-L2
    g = np.roots([1, 3 - MU, 3 - 2 * MU, -MU, -2 * MU, -MU])
    return 1 - MU + g[(abs(g.imag) < 1e-12) & (g.real > 0)].real[0]


def halo(z0, x0=1.008, vy0=0.012, h=0.001):      # paso a la mitad del de JS
    def cruce(a, v):
        s = np.array([a, 0, z0, 0, v, 0.0]); t = 0
        for i in range(40000):
            q = rk4(s, h)
            if i > 5 and s[1] * q[1] <= 0:
                for _ in range(8):
                    dt = -s[1] / s[4]; s = rk4(s, dt); t += dt
                return s, t
            s = q; t += h
    for _ in range(40):
        s, t = cruce(x0, vy0)
        f = s[[3, 5]]
        if np.hypot(*f) < 1e-12:
            break
        e = 1e-7
        J = np.c_[(cruce(x0 + e, vy0)[0] - cruce(x0 - e, vy0)[0])[[3, 5]],
                  (cruce(x0, vy0 + e)[0] - cruce(x0, vy0 - e)[0])[[3, 5]]] / (2 * e)
        d = -np.linalg.solve(J, f)
        d *= min(1, 5e-4 / np.abs(d).max())
        x0 += d[0]; vy0 += d[1]
    return np.array([x0, 0, z0, 0, vy0, 0.0]), 2 * t


def resultados():
    r = {}
    r["segmentos"] = len(SEGS)
    r["area_segmentos_m2"] = sum(area(v) for v in SEGS)
    r["focal_efectiva_m"] = focal_efectiva()
    t = trazar(-0.327629, -492.965889)
    r["nircam_z_foco_m"], r["nircam_rms_um"], r["nircam_wfe_nm"] = t["z_foco"], t["rms"] * 1e6, t["wfe"] * 1e9
    I, esc, a = psf(1.99e-6)
    r["area_libre_m2"], r["fwhm_f200w_arcsec"] = a, fwhm(I, esc)
    Ic, e2, _ = psf(1.99e-6, circular=6.5)
    r["fwhm_circular_arcsec"] = fwhm(Ic, e2)
    r["strehl_A1_piston_250nm"] = psf(1.99e-6, opd=opd_un_segmento(0, piston=250e-9))[0].max()
    r["strehl_B2_tip_0p1as"] = psf(1.99e-6, opd=opd_un_segmento(7, tip=0.1))[0].max()
    for i, T in enumerate(escudo()):
        r[f"T_capa{i+1}_K"] = T
    r["L2_km"] = (L2() - 1 + MU) * UA / 1e3
    s0, P = halo(0.002)
    n = 4000; s = s0.copy(); C0 = jacobi(s0); tray = [s0]; dj = 0
    for _ in range(n):
        s = rk4(s, P / n); tray.append(s); dj = max(dj, abs(jacobi(s) - C0))
    tray = np.array(tray)
    r["halo_x0"], r["halo_vy0"], r["halo_periodo_dias"] = s0[0], s0[4], P * TU / 86400
    r["halo_Ay_km"], r["halo_Az_km"] = np.abs(tray[:, 1]).max() * UA / 1e3, np.abs(tray[:, 2]).max() * UA / 1e3
    return {k: float(v) for k, v in r.items()}, dj


if __name__ == "__main__":
    py, dj = resultados()
    ruta = os.path.join(AQUI, "resultados_js.json")
    js = json.load(open(ruta)) if os.path.exists(ruta) else {}
    print(f"{'magnitud':28}{'Python':>18}{'JavaScript':>18}{'dif. rel.':>12}")
    peor = 0
    for k, v in py.items():
        if k in js:
            d = abs(js[k] - v) / max(abs(v), 1e-300); peor = max(peor, d)
            print(f"{k:28}{v:18.9g}{js[k]:18.9g}{d:12.1e}")
        else:
            print(f"{k:28}{v:18.9g}")
    print(f"deriva de Jacobi en un periodo: {dj:.1e} | mayor diferencia relativa: {peor:.1e}")
    if js and peor > 1e-3:
        raise SystemExit("Python y JavaScript no coinciden")
