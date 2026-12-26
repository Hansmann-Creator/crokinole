"""Die Katze vom Sofa, wie sie sich mitten aufs Brett setzt: rotgetigert mit weissem Latz. Masse in cm wie im Spiel, sitzend, Blick nach +z.
Jedes Teil liegt in seinem eigenen Raum (Ursprung = Gelenk); zusammengesetzt und bewegt wird es in brettkatze.js."""
from form import *
C = farbe; R1, R2, H, RO = C('#e08336'), C('#a9500f'), C('#fff8ec'), C('#f0a09a'); q0 = np.hypot; teile = {}
def tiger(q): return stufe(0.25, 0.75, np.sin(q))
def mach(name, f, fein, grob, male, kamm, laenge, glatt=0.8, hell=0.55):
    def g(m):
        P = m['p']; m['c'] = np.clip(male(P, rausch(P, 2.2, 3)), 0, 1).astype(F); m['fell'] = np.clip(laenge(P) if callable(laenge) else np.full(len(P), laenge), 0.03, 1).astype(F); m['ao'] = np.maximum(m['ao'], hell); kaemme(m, kamm(P).astype(F))
    zweimal(teile, name, f, fein, grob, glatt, g)
runter = lambda P: np.stack([P[:, 0] * 0.15, np.full(len(P), -1.0), P[:, 2] * 0.05], 1)

def leib():
    f = Feld((-6, -0.6, -7), (6, 12, 5), 0.12)
    f.ell((0, 2.9, -1.5), (3.7, 3.0, 3.3)); f.strang([(0, 3, -1.7), (0, 6.2, -0.4), (0, 8.6, 0.6), (0, 10, 0.9)], [3.3, 2.75, 2.1, 1.7], 1.2, n=16)
    f.ell((0, 6.6, 1.3), (1.9, 2.5, 1.5), 1.2)
    for t in (-1, 1): f.ell((t * 1.5, 6.0, 0.7), (1.3, 1.9, 1.5), 1.0)
    def male(P, n):
        x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]; c = misch(R1[None], C('#f0a455'), stufe(3, 0.5, y) * 0.5 + 0.2 * n)
        st = tiger((y * 0.75 - z * 0.75) * 2.6 + 0.5 * np.sin(x * 1.2) + n) * stufe(1.6, 0.2, z) * stufe(0.6, 1.4, x); st = np.maximum(st, stufe(0.75, 0.35, x + 0.15 * n) * stufe(-1.4, -2.2, z)); c = misch(c, R2, st * 0.85)
        w = stufe(1.5, 1.0, q0(x / 1.75, (y - 5.6) / 3.6) + n * 0.12) * stufe(0.6, 1.3, z); return misch(c, H, np.maximum(w, stufe(0.8, 0.2, y)))
    mach('leib', f, 5200, 2400, male, runter, lambda P: 0.55 + 0.4 * stufe(0.8, 2.2, P[:, 2]) * stufe(4, 6.5, P[:, 1]))

def kopf():
    f = Feld((-5.5, -4.6, -4.6), (5.5, 4.6, 5.2), 0.1)
    f.ell((0, 0.35, -0.3), (3.55, 3.0, 3.0)); f.ell((0, -0.9, 0.2), (3.2, 2.0, 2.6), 1.2)
    for t in (-1, 1):
        f.ell((t * 2.2, -1.0, 0.6), (1.6, 1.4, 1.6), 1.0)
        f.strang([(t * 2.7, -0.9, 0.4), (t * 3.9, -1.3, 0.0), (t * 4.6, -1.7, -0.5)], [1.0, 0.6, 0.12], 0.8, n=9); f.strang([(t * 2.4, -1.5, 0.4), (t * 3.3, -2.4, 0.1), (t * 3.8, -3.0, -0.3)], [0.9, 0.55, 0.12], 0.8, n=9)
    for t in (-1, 1): f.ell((t * 1.5, 0.35, 3.15), (1.0, 1.06, 0.9), 0.5, minus=True)
    f.strang([(0, 1.0, 2.3), (0, 0.1, 2.75), (0, -0.75, 3.1)], [0.6, 0.55, 0.5], 0.5, n=8)
    for t in (-1, 1): f.ell((t * 0.62, -1.42, 2.75), (0.86, 0.68, 0.8), 0.4)
    f.ell((0, -2.05, 2.35), (0.75, 0.55, 0.75), 0.4)
    def male(P, n):
        x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]; c = misch(R1[None], C('#ef9d4c'), stufe(1, -2, y) * 0.6)
        m = np.maximum(stufe(0.3, 0.75, np.cos(P[:, 0] * 4.4)) * stufe(1.7, 2.2, y - 0.12 * x) * stufe(1.9, 1.5, x) * stufe(-2.6, -1.4, z), tiger(y * 4.6 + x * 0.7 + 0.4) * stufe(2.7, 3.2, x) * stufe(2.0, 1.0, z)); m = np.maximum(m, tiger(z * 3.2 + 1) * stufe(0.4, -0.6, z) * stufe(0, 1, y)); c = misch(c, R2, m * 0.9)
        w = np.maximum(stufe(-0.75, -1.15, y - 0.18 * x + 0.12 * n) * stufe(-1.2, 0.2, z), stufe(0.52, 0.22, x + np.maximum(y, 0) * 0.17 + 0.05 * n) * stufe(2.6, 1.6, y) * stufe(1.2, 1.9, z)); c = misch(c, H, w)
        return misch(c, C('#5a2a10'), 0.55 * stufe(1.13, 0.98, q0(x - 1.5, (y - 0.35) / 1.04)) * stufe(1.4, 1.9, z))
    au = lambda P: q0(np.abs(P[:, 0]) - 1.5, P[:, 1] - 0.35) + stufe(1.8, 1.0, P[:, 2]) * 5
    mach('kopf', f, 7000, 3000, male, lambda P: np.stack([P[:, 0] * 0.35, np.where(P[:, 1] > 0.6, 0.4, -0.5), np.full(len(P), -0.9)], 1), lambda P: (0.5 + 0.45 * stufe(2.6, 3.8, np.abs(P[:, 0]))) * stufe(1.0, 1.7, au(P)) * (1 - 0.86 * stufe(1.9, 2.7, P[:, 2]) * stufe(2.0, 1.2, np.abs(P[:, 0])) * stufe(0.8, 0, P[:, 1])), 0.7, 0.78)

def ohr():
    f = Feld((-2.5, -1.6, -2), (3, 5, 2), 0.075); f.strang([(0, -0.6, 0), (0.15, 0.9, 0), (0.45, 2.3, 0), (0.8, 3.5, 0.05)], [1.5, 1.42, 0.85, 0.12], 0, n=18); P = f.punkte((slice(None),) * 3)
    d = np.maximum(np.maximum(f.d.ravel(), P[:, 2] - 0.34), -0.55 - P[:, 2]); f.d = d.reshape(f.d.shape).astype(F); f.strang([(0.05, -0.2, 0.95), (0.15, 0.9, 0.9), (0.42, 2.0, 0.75), (0.62, 2.7, 0.62)], [1.12, 1.05, 0.7, 0.3], 0.2, n=14, minus=True)
    def male(P, n): inn = stufe(1.05, 0.8, np.abs(P[:, 0] - 0.12 * P[:, 1]) / np.interp(P[:, 1], [-1, 0.9, 2.3, 3.3], [1.15, 1.1, 0.66, 0.1])) * stufe(-0.28, -0.12, P[:, 2]); return misch(misch(R1[None], R2, stufe(1.5, 3.4, P[:, 1]) * 0.8), RO, inn)
    mach('ohr', f, 1500, 700, male, lambda P: np.tile(v(0.1, 1, 0), (len(P), 1)), 0.3, 0.6)

def bein():      # Ursprung an der Schulter, die Pfote steht bei y = -6
    f = Feld((-2, -6.6, -2), (2, 1.8, 3.4), 0.085); f.strang([(0, 0.2, 0), (0, -2, 0.35), (0, -4.2, 0.6), (0, -5.3, 0.8)], [1.15, 0.92, 0.76, 0.74], 0, n=14); f.ell((0, -5.4, 1.25), (0.98, 0.62, 1.15), 0.5)
    for x, z in ((-0.55, 1.95), (0, 2.12), (0.55, 1.95)): f.ell((x, -5.5, z), (0.36, 0.44, 0.44), 0.16)
    male = lambda P, n: misch(misch(R1[None], R2, tiger(P[:, 1] * 3.6 + 0.3 * n) * stufe(1.0, 0.2, P[:, 2] - 0.3) * 0.8), H, stufe(-3.7, -4.2, P[:, 1] + 0.2 * n))
    mach('bein', f, 1900, 900, male, runter, lambda P: 0.38 * stufe(-5.6, -4.0, P[:, 1]) + 0.1, 0.6)

def fuss():      # Ursprung an der Hüfte (3.0 über dem Brett): Schenkel und Hinterpfote
    f = Feld((-2.6, -3.5, -3.2), (2.6, 2.6, 4.2), 0.09); f.ell((0, -0.5, 0), (1.5, 2.2, 2.4)); f.ell((0.1, -2.4, 1.3), (0.92, 0.6, 1.9), 0.7)
    for x, z in ((-0.45, 2.95), (0.1, 3.1), (0.65, 2.95)): f.ell((x, -2.48, z), (0.36, 0.44, 0.44), 0.16)
    male = lambda P, n: misch(misch(R1[None], R2, tiger(q0(P[:, 1] + 0.6, P[:, 2]) * 4.2 + 0.4 * n) * stufe(-1.9, -1.2, P[:, 1]) * 0.8), H, stufe(1.2, 1.8, P[:, 2] + 0.2 * n) * stufe(-1.2, -1.8, P[:, 1]))
    mach('fuss', f, 2000, 900, male, lambda P: np.stack([0 * P[:, 0], -np.ones(len(P)), -0.4 * np.ones(len(P))], 1), lambda P: 0.1 + 0.42 * stufe(-2.2, -1.2, P[:, 1]), 0.6)

def schwanz():      # gerade nach oben, 11 cm; die Kurve machen die Knochen
    f = Feld((-1.6, -1.2, -1.6), (1.6, 12.4, 1.6), 0.09); f.strang([(0, -0.4, 0), (0, 3, 0), (0, 7, 0), (0, 10.6, 0)], [0.72, 0.74, 0.8, 0.62], 0, n=16)
    male = lambda P, n: misch(misch(R1[None], R2, tiger(P[:, 1] * 3.3) * 0.85), H, stufe(9.0, 9.6, P[:, 1] + 0.2 * n))
    mach('schwanz', f, 1700, 900, male, lambda P: np.tile(v(0, 1, 0), (len(P), 1)), 0.7, 0.6)
if __name__ == '__main__': leib(); kopf(); ohr(); bein(); fuss(); schwanz(); schreibe('../../modell-brettkatze.js', teile, {})
