"""Die Katze vom Sofa, wie sie aufs Brett kommt: rotgetigert mit weissem Latz. EIN Netz mit EINEM Skelett (Knochen in KN), im Stand modelliert,
Blick nach +z, Masse in cm wie im Spiel. Sitzen, Liegen, Gehen macht katzenkoerper.js mit den Knochen; dort hängt auch alles Harte dran (Augen, Nase, Halsband), und dort entstehen die Tigerstreifen,
je Bildpunkt gerechnet, damit sie auch auf dem groben Fellnetz scharf sind.
Rumpf und Kopf werden getrennt vernetzt (der Kopf feiner, mit einem echten Maulspalt) und dann zusammengelegt; die Naht liegt unter dem Halsband."""
from form import *
C = farbe; R1, R2, R3, H, RO, DU = C('#dd8138'), C('#a04a10'), C('#f3b06a'), C('#fff8ee'), C('#ef9d98'), C('#5c1512'); q0 = np.hypot
G = 0.86; KM = v(0, 9.15, 4.75)                                       # Kopf: Größe und Mitte
def paar(name, p): return [(name + 'L', (-p[0], p[1], p[2])), (name + 'R', p)]
KN = [('huefte', None, (0, 5.5, -3.0)), ('lende', 'huefte', (0, 5.75, -1.0)), ('brust', 'lende', (0, 5.8, 1.3)), ('hals', 'brust', (0, 6.8, 2.9)), ('kopf', 'hals', (0, 8.0, 3.9)), ('kiefer', 'kopf', (0, 7.9, 5.3))]
for n, e, p in (('ohr', 'kopf', (1.72, 10.75, 4.55)), ('schulter', 'brust', (1.45, 5.5, 2.1)), ('ellbogen', 'schulter', (1.5, 3.3, 1.45)), ('hand', 'ellbogen', (1.5, 1.05, 2.0)), ('schenkel', 'huefte', (1.5, 5.2, -3.1)), ('knie', 'schenkel', (1.9, 3.35, -1.7)), ('ferse', 'knie', (1.8, 2.1, -4.0)), ('ballen', 'ferse', (1.8, 0.6, -3.1))):
    for (a, q), s in zip(paar(n, p), 'LR'): KN.append((a, e + s if e not in ('kopf', 'brust', 'huefte') else e, q))
NS = 8; ZS = [-4.6 - 1.38 * i for i in range(NS)]                     # Schwanz: gerade nach hinten, die Kurve machen die Knochen
KN += [('schwanz%d' % i, 'schwanz%d' % (i - 1) if i else 'huefte', (0, 6.1, z)) for i, z in enumerate(ZS)]
NR = {n: i for i, (n, _, _) in enumerate(KN)}; ORT = {n: v(*p) for n, _, p in KN}
def zu(P, a, b): d = b - a; return (P - a) @ d / (d @ d)                # 0 bei a, 1 bei b
def kette(P, namen, weich=0.55):
    """Gewichte entlang einer Knochenkette: an jedem Gelenk weicher Übergang, die Ebene halbiert den Winkel."""
    W = np.zeros((len(P), len(KN)), F); rest = np.ones(len(P), F)
    for i, n in enumerate(namen):
        k = 0
        if i + 1 < len(namen):
            g = ORT[namen[i + 1]]; a = g - ORT[n]; a = a / np.linalg.norm(a); b = (ORT[namen[i + 2]] - g) if i + 2 < len(namen) else a; b = b / np.linalg.norm(b); d = a + b; d = d / np.linalg.norm(d); k = stufe(-weich, weich, (P - g) @ d)
        W[:, NR[n]] += rest * (1 - k); rest = rest * k
    return W
TEILE = {}
def fuer(name, namen, weich): TEILE[name] = (namen, weich)
def bau_rumpf():
    lo, hi = (-4.2, -0.4, -16.4), (4.2, 10.6, 6.6); f = Feld(lo, hi, 0.1); einzel = {}
    def nur(name, tun, k): g = Feld(lo, hi, 0.1); tun(g, 0.6); einzel[name] = g; tun(f, k)
    def rumpf(g, k):
        g.strang([(0, 5.35, -3.9), (0, 5.35, -2.4), (0, 5.45, -0.4), (0, 5.4, 1.4), (0, 5.95, 2.7), (0, 7.3, 3.5), (0, 8.4, 4.0)], [1.75, 2.2, 2.1, 2.3, 2.05, 1.75, 1.6], k, n=26)
        g.ell((0, 4.35, -0.8), (1.75, 1.3, 2.6), 1.0); g.ell((0, 4.9, 2.7), (1.6, 1.9, 1.3), 1.0)
    nur('rumpf', rumpf, 0.8)
    for s, n in ((-1, 'L'), (1, 'R')):
        def vor(g, k, s=s):
            g.strang([(s * 1.4, 5.7, 2.0), (s * 1.5, 3.4, 1.5), (s * 1.5, 1.9, 1.8), (s * 1.5, 0.9, 2.05)], [1.2, 0.92, 0.72, 0.7], k, n=14); g.ell((s * 1.5, 0.62, 2.5), (0.92, 0.62, 1.1), 0.45)
            for x, z in ((-0.52, 3.15), (0, 3.36), (0.52, 3.15)): g.ell((s * 1.5 + x, 0.52, z), (0.35, 0.44, 0.44), 0.15)
        def hint(g, k, s=s):
            g.ell((s * 1.55, 4.55, -2.6), (1.25, 2.0, 1.95), k, dreh(0.55)); g.strang([(s * 1.75, 4.2, -2.2), (s * 1.88, 3.2, -1.9), (s * 1.85, 2.7, -2.9), (s * 1.8, 2.05, -3.85), (s * 1.8, 1.2, -3.55), (s * 1.8, 0.7, -3.1)], [1.35, 1.15, 0.95, 0.66, 0.6, 0.62], min(k, 0.6), n=18); g.ell((s * 1.8, 0.6, -2.75), (0.88, 0.58, 1.05), 0.4)
            for x, z in ((-0.48, -2.1), (0.02, -1.9), (0.52, -2.1)): g.ell((s * 1.8 + x, 0.5, z), (0.34, 0.42, 0.43), 0.15)
        nur('vor' + n, vor, 0.7); nur('hint' + n, hint, 0.7)
    nur('schwanz', lambda g, k: g.strang([(0, 5.9, -4.0), (0, 6.1, -5.2), (0, 6.1, -9), (0, 6.1, -13), (0, 6.1, -15.2)], [0.95, 0.72, 0.72, 0.76, 0.6], k, n=18), 0.5)
    namen = {'rumpf': ['huefte', 'lende', 'brust', 'hals', 'kopf'], 'schwanz': ['schwanz%d' % i for i in range(NS)]}
    for s in 'LR': namen['vor' + s] = ['schulter' + s, 'ellbogen' + s, 'hand' + s]; namen['hint' + s] = ['schenkel' + s, 'knie' + s, 'ferse' + s, 'ballen' + s]
    def haengen(P):
        D = {n: g.ecke(P) for n, g in einzel.items()}; W = 0; summe = 0
        for n, d in D.items():
            tief = d + (0.25 if n == 'rumpf' else 0); a = np.exp(-np.clip(tief + 0.6, 0, 9) / (0.32 if n != 'schwanz' else 0.22)) ; W = W + kette(P, namen[n], 0.95 if n == 'rumpf' else 0.5 if n != 'schwanz' else 0.6) * a[:, None]; summe = summe + a
        return W / summe[:, None]
    def male(P, n):
        x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]; c = misch(R1[None], R3, stufe(4.9, 3.2, y) * 0.75 + 0.15 * n); schw = stufe(-4.7, -5.2, z)
        c = misch(c, H, stufe(-13.2, -13.9, z + 0.25 * n))
        latz = stufe(1.35, 0.85, x / (1 + 0.12 * (y - 5)) + 0.13 * n) * stufe(1.9, 2.9, z) * stufe(8.6, 7.8, y); bauch = stufe(1.15, 0.7, x + 0.15 * n) * stufe(3.75, 3.35, y) * stufe(-3.4, -2.6, z) * stufe(2.9, 2.2, z)
        socke = stufe(1.75, 1.35, y + 0.22 * n) * (1 - schw); c = misch(c, H, np.maximum(np.maximum(latz, bauch), socke)); return c
    def kamm(P):
        z = P[:, 2]; bein = stufe(3.6, 2.6, P[:, 1]); k = np.stack([P[:, 0] * 0.08, -0.35 - 0.65 * bein, -0.95 * (1 - bein)], 1); k[z < -4.6] = (0, 0, -1); return k.astype(F)
    laenge = lambda P: np.where(P[:, 2] < -4.6, 0.85, 0.34 + 0.24 * stufe(2.4, 4.2, P[:, 1]) + 0.36 * stufe(1.6, 3.0, P[:, 2]) * stufe(3.4, 5, P[:, 1]) * stufe(2.4, 1.2, np.abs(P[:, 0]))) * stufe(0.25, 1.0, P[:, 1])
    return f, male, kamm, laenge, haengen
def bau_kopf():
    f = Feld((-4.6, 5.3, 1.0), (4.6, 14.4, 9.2), 0.068); M = lambda x, y, z: tuple(KM + G * v(x, y, z)); E = lambda c, r, k=0, **a: f.ell(M(*c), tuple(G * i for i in r), k, **a)
    def S(p, r, k, n, **a): f.strang([M(*q) for q in p], [G * i for i in r], k, n=n, **a)
    E((0, 0.4, -0.35), (3.4, 2.95, 3.0)); E((0, -0.95, 0.1), (2.9, 1.9, 2.5), 1.2)
    for t in (-1, 1):
        E((t * 2.05, -0.95, 0.75), (1.45, 1.3, 1.45), 1.0); S([(t * 2.5, -0.7, 0.2), (t * 3.35, -1.15, -0.2), (t * 3.85, -1.65, -0.6)], [0.95, 0.6, 0.15], 0.9, 9); E((t * 1.45, 1.35, 1.9), (0.95, 0.5, 0.7), 0.7)
    for t in (-1, 1): E((t * 1.45, 0.35, 3.0), (0.86, 0.82, 0.62), 0.35, minus=True)
    S([(0, 1.3, 2.2), (0, 0.2, 2.75), (0, -0.7, 3.2)], [0.62, 0.55, 0.5], 0.5, 9)
    for t in (-1, 1): E((t * 0.6, -1.3, 2.85), (0.84, 0.66, 0.85), 0.35)
    E((0, -1.95, 2.35), (0.82, 0.55, 0.95), 0.35)
    # Ohren: Schale mit Muschel
    for t in (-1, 1):
        a = lambda x, y, z: (t * (1.75 + x * 1.0 + y * 0.12), 2.05 + y, -0.15 + z); S([a(-0.1, -0.5, 0), a(0.1, 0.9, 0), a(0.35, 2.1, 0), a(0.62, 3.15, 0.05)], [1.35, 1.2, 0.72, 0.12], 0.35, 14); S([a(0, 0.15, 1.02), a(0.12, 1.0, 0.92), a(0.36, 1.9, 0.72), a(0.52, 2.5, 0.55)], [1.0, 0.92, 0.55, 0.25], 0.2, 12, minus=True)
        o = f.punkte((slice(None),) * 3); q = (o - KM) / G; hinten = np.where((q[:, 1] > 2.75) & (q[:, 0] * t > 0), -0.95 - q[:, 2], -9) * G; f.d = np.maximum(f.d.ravel(), hinten).reshape(f.d.shape).astype(F)
    # Maulspalt: eine dünne Fuge entlang der Lippe, dahinter die Höhle
    lippe = lambda x: -1.5 - 0.22 * np.clip(np.abs(x) / 0.45, 0, 1) + 0.34 * np.clip(np.abs(x) - 0.5, 0, 1) ** 1.3
    def spalt(P): q = (P - KM) / G; return G * np.maximum(np.maximum(np.abs(q[:, 1] - lippe(q[:, 0])) - 0.075, np.abs(q[:, 0]) - 1.2), 1.55 - q[:, 2])
    f.tu(spalt, M(-1.3, -2, 1.4), M(1.3, -1, 4.4), 0, minus=True)
    U = lambda P: (P - KM) / G; imMaul = lambda q: stufe(0.16, 0.09, np.abs(q[:, 1] - lippe(q[:, 0]))) * stufe(1.3, 1.12, np.abs(q[:, 0])) * stufe(1.4, 1.6, q[:, 2])
    ohr = lambda q: stufe(2.15, 2.75, q[:, 1]) * stufe(0.6, 1.0, np.abs(q[:, 0])); au = lambda q: q0(np.abs(q[:, 0]) - 1.45, q[:, 1] - 0.35) + stufe(1.7, 0.9, q[:, 2]) * 5
    def haengen(P):
        q = U(P); W = np.zeros((len(P), len(KN)), F); o = ohr(q); W[:, NR['ohrL']] = o * (q[:, 0] < 0); W[:, NR['ohrR']] = o * (q[:, 0] >= 0)
        k = (q[:, 1] < lippe(q[:, 0])) * stufe(0.7, 1.75, q[:, 2]) * stufe(1.25, 0.35, np.abs(q[:, 0])); W[:, NR['kiefer']] = k * (1 - o); W[:, NR['kopf']] = 1 - W.sum(1); return W
    def male(P, n):
        q = U(P); x, y, z = np.abs(q[:, 0]), q[:, 1], q[:, 2]; c = misch(R1[None], R3, stufe(1.2, -1.8, y) * 0.55 + 0.1 * n)
        w = np.maximum(stufe(-0.7, -1.1, y - 0.16 * x + 0.12 * n) * stufe(-0.6, 0.6, z), stufe(0.46, 0.18, x + np.maximum(y, 0) * 0.15 + 0.05 * n) * stufe(2.0, 1.0, y) * stufe(1.2, 1.9, z)); c = misch(c, H, w)
        c = misch(c, H, 0.75 * stufe(1.5, 1.15, q0((x - 1.45) / 1.02, y - 0.35)) * stufe(1.2, 1.7, z)); c = misch(c, C('#3a1a0c'), 0.35 * stufe(0.95, 0.84, q0(x - 1.45, (y - 0.35) * 1.05)) * stufe(1.5, 1.9, z))
        o = ohr(q); mitte = 1.75 + 0.12 * (y - 2.05) + np.interp(y - 2.05, [-0.5, 0.9, 2.1, 3.15], [-0.1, 0.1, 0.35, 0.62]); inn = stufe(1.0, 0.78, np.abs(x - mitte) / np.interp(y - 2.05, [-0.5, 0.9, 2.1, 3.1], [1.15, 1.02, 0.6, 0.1])) * stufe(-0.32, -0.1, z) * o
        c = misch(misch(c, R2, o * stufe(3.4, 5.0, y) * 0.75), RO, inn); tupf = stufe(0.09, 0.05, q0(((x * 1 - 0.75) % 0.3) - 0.15, ((y + 1.32) % 0.26) - 0.13)) * stufe(0.62, 0.72, x) * stufe(1.25, 1.1, x) * stufe(-1.5, -1.42, y) * stufe(-0.95, -1.02, y) * stufe(2.5, 2.8, z)
        return misch(misch(c, C('#8a5a3c'), tupf * 0.8), DU, imMaul(q))
    def kamm(P): q = U(P); o = ohr(q); return np.stack([q[:, 0] * 0.32, np.where(q[:, 1] > 0.6, 0.35, -0.45) * (1 - o) + o, -0.9 * (1 - o)], 1).astype(F)
    def laenge(P):
        q = U(P); x, y, z = np.abs(q[:, 0]), q[:, 1], q[:, 2]; l = 0.36 + 0.42 * stufe(2.5, 3.5, x) * stufe(1.5, 0.2, y); l = l * (1 - 0.72 * stufe(1.7, 2.6, z) * stufe(2.0, 1.2, x) * stufe(1.4, 0.4, y)); l = np.where(ohr(q) > 0.5, 0.2, l)
        return l * stufe(0.98, 1.4, au(q)) * (1 - stufe(0.3, 0.17, np.abs(y - lippe(q[:, 0]))) * stufe(1.45, 1.25, x) * stufe(1.5, 1.7, z)) * (1 - stufe(0.75, 0.55, q0(x, (y + 0.72) * 1.3)) * stufe(2.4, 2.8, z))
    return f, male, kamm, laenge, haengen, imMaul, U
def fertig(m, male, kamm, laenge, haengen, hell):
    P = m['p']; m['c'] = np.clip(male(P, rausch(P, 1.9, 3)), 0, 1).astype(F); m['fell'] = np.clip(laenge(P), 0, 1).astype(F); m['ao'] = np.maximum(np.maximum(m['ao'], hell), 0.9 * stufe(1.0, 0.5, P[:, 1])); kaemme(m, kamm(P))
    W = haengen(P); o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w = w / w.sum(1, keepdims=True); m['si'] = o; m['sw'] = w; return m
def lege(a, b):
    r = {k: np.concatenate([a[k], b[k]]) for k in a if k != 't'}; r['t'] = np.concatenate([a['t'], b['t'] + len(a['p'])]); return r
if __name__ == '__main__':
    r, k = bau_rumpf(), bau_kopf(); teile = {}
    for name, nr, nk in (('haut', 6200, 6400), ('fell', 3000, 2400)):
        a = fertig(r[0].netz(nr, 0.8), *r[1:5], 0.5); b = fertig(k[0].netz(nk, 0.45), *k[1:5], 0.84)
        teile[name] = lege(a, b)
    schreibe('../../modell-brettkatze.js', teile, dict(knochen=[[n, NR[e] if e else -1, [round(float(x), 3) for x in p]] for n, e, p in KN], kopf=[round(float(x), 3) for x in KM], mass=G))
