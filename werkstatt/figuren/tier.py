"""Werkzeuge für die Tierfiguren: Kopf mit Fell und Augenhöhlen, Ohren, Pfoten, Hals und Leib."""
from hand import *
C = farbe; q0 = lambda *a: np.hypot(*a)
class Tier:
    def __init__(s, name, auge, **k): s.name, s.auge, s.teile, s.extra = name, dict(zip(('x', 'y', 'r'), auge)), {}, k
    def feld(s, h=0.3): return Feld((-22, -19, -17), (22, 22, 24), h)
    def spiegel(s, f, pts, rad, k=1.3, n=11):
        for t in (-1, 1): f.strang([(t * p[0], *p[1:]) for p in pts], rad, k, n=n)
    def paar(s, f, c, r, k): [f.ell((t * c[0], *c[1:]), r, k) for t in (-1, 1)]
    def augen(s, f, z, r=1.13, t=2.6): [f.ell((q * s.auge['x'], s.auge['y'], z), (s.auge['r'] * r, s.auge['r'] * r, t), 2.0, minus=True) for q in (-1, 1)]
    def kopf(s, f, male, laenge, mund, schnauze, fein=7500, grob=3500):
        """male(x, y, z, n) -> Farbe; laenge: Fellwert; mund: (y, Radius), dort ist das Fell kurz; schnauze: (z0, z1), davor auch"""
        X, Y, R = s.auge['x'], s.auge['y'], s.auge['r']
        def g(m):
            P = m['p']; x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]; au = q0(x - X, y - Y); m['c'] = misch(male(P, x, y, z, m), C('#2a1610'), 0.45 * stufe(R + 0.7, R + 0.4, q0((x - X - 0.3) / 1.1, y - Y)) * stufe(5, 7, z))
            m['ao'] = np.maximum(m['ao'], 0.8 * stufe(R + 4.2, R + 1.2, au) * stufe(2, 5, z))
            m['fell'] = np.clip(laenge(P, x, y, z) * (1 - 0.9 * stufe(*schnauze, z)) * (1 - 0.95 * stufe(mund[1] + 1, mund[1], q0(x, (y - mund[0]) * 1.35)) * stufe(6, 8, z)) * stufe(R + 0.4, R + 2.1, au + stufe(6, 3, z) * 9), 0.04, 1)
            kaemme(m, np.stack([P[:, 0] * 0.09, np.where(y > 2, 0.35, -0.55), np.full(len(P), -0.9)], 1))
        zweimal(s.teile, 'kopf', f, fein, grob, 0.8, g); a = np.linspace(-14, 14, 57); s.hoehe = hoehen(f, a, a)
    def ohr(s, name, ach, rad, mulde, mrad, aussen, innen, tuft=(), dick=(1.9, 2.6), mz=3.2, spitze=None, L=0.4, streif=None):
        f = Feld((-9, -6, -7), (17, 24, 9), 0.27); f.strang(ach, rad, 0, n=18); P = f.punkte((slice(None),) * 3); mitte = kurve(ach, 40); zz = np.interp(P[:, 1], np.maximum.accumulate(mitte[:, 1]), mitte[:, 2]) if len(ach) < 5 else 0 * P[:, 1]
        if len(ach) >= 5: D = np.concatenate([((P[i:i + 200000, None] - mitte[None]) ** 2).sum(2).argmin(1) for i in range(0, len(P), 200000)]); zz = mitte[D, 2]
        d = f.d.ravel(); d = np.maximum(d, P[:, 2] - zz - dick[0]); d = np.maximum(d, zz - P[:, 2] - dick[1]); f.d = d.reshape(f.d.shape).astype(F); f.strang([(a, b, c + mz) for a, b, c in mulde], mrad, 0.8, n=16, minus=True)
        for p, r in tuft: f.strang(p, [r, r * 0.8, 0.2], 0.5, n=9)
        def g(m):
            P, N = m['p'], m['n']; j = ((P[:, None] - kurve(mulde, 30)[None]) ** 2).sum(2); i = j.argmin(1); w = kurve(mrad, 30)[i]; mz_ = kurve(mulde, 30)[i, 2]; inn = stufe(w + 0.2, w - 0.5, np.sqrt(((P - kurve(mulde, 30)[i])[:, :2] ** 2).sum(1))) * stufe(-1.3, -0.8, P[:, 2] - mz_) * stufe(0.0, 0.3, N[:, 2])
            c = misch(aussen[0][None], aussen[1], stufe(0, 10, P[:, 1])); 
            if spitze: c = misch(c, spitze[0], stufe(spitze[1], spitze[1] + 1.6, P[:, 1] + rausch(P, 1.3, 5) * 0.8))
            c = misch(c, innen[0], inn); c = misch(c, innen[1], inn * stufe(innen[2] + 1.5, innen[2], P[:, 1])); m['c'] = c; m['fell'] = np.where(inn > 0.4, 0.14, L).astype(F); kaemme(m, np.tile(v(0.1, 1, 0), (len(P), 1)))
        zweimal(s.teile, name, f, 2000, 800, 0.7, g)
    def pfote(s, oben, unten, ballen):
        FI = [[-2.85, 1.1, 0.86], None, [0.0, 1.2, 1.0], [2.85, 1.16, 0.96]]; GL = [3.0, 2.1, 1.7]; DA = [3.0, -0.6, 2.0, 1.38, [2.9, 2.2, 1.5]]
        m = hand(FI, GL, DA, 1, k=0.4, ballen=(3.9, 2.0, 4.2)); P, N = m['p'], m['n']; m.pop('feld'); b = stufe(1, 0.8, q0(P[:, 0] / 2.5, (P[:, 2] - 3.1) / 2.0))
        for x, _, l in [q for q in FI if q]: b = np.maximum(b, stufe(1, 0.75, q0((P[:, 0] - x) / 0.95, (P[:, 2] - 5.7 - 5.1 * l - 0.9) / 1.25)))
        b *= stufe(-0.45, -0.8, N[:, 1]); P += N * (0.28 * b)[:, None]; m['c'] = misch(misch(C(oben)[None], C(unten), stufe(3, -5, P[:, 2]) * 0.8), C(ballen), b); m['fell'] = 0.16 * (1 - b); kaemme(m, np.tile(v(0, 0, 1), (len(P), 1))); s.teile['hand'] = m; s.extra.update(finger=FI, glied=GL, daumen=DA)
    def fertig(s): print('---', s.name); schreibe(f'../../modell-{s.name}.js', s.teile, dict(hoehe=np.round(s.hoehe, 2).ravel().tolist(), auge=s.auge, **s.extra))
def tasthaar(f, y, z, r, c=(0, -7.6, 8.8), cr=(2.4, 1.8, 2.8)):      # zwei runde Backen neben der Nase und ein Kinn
    for t in (-1, 1): f.ell((t * 2.1, y, z), r, 1.6)
    f.ell(c, cr, 1.4)
def leib(s, name, f, male, L=0.5, fein=3000, grob=1200, kamm=(0, -1, 0.1), glatt=0.8):
    """Fell am Körper (Hals, Bauch, Rumpf), im Raum der Figur. male(P, n1) -> Farbe; L: Fellwert oder Funktion von P"""
    def g(m):
        P = m['p']; m['c'] = male(P, rausch(P, 0.5, 4)).astype(F); m['fell'] = (np.full(len(P), L, F) if np.isscalar(L) else L(P)).astype(F); m['ao'] = np.maximum(m['ao'], 0.5); kaemme(m, np.stack([P[:, 0] * 0.03 + kamm[0], np.full(len(P), kamm[1]), np.full(len(P), kamm[2])], 1))
    zweimal(s.teile, name, f, fein, grob, glatt, g)
def tatze(s, FI, GL, DA, male, ballen=(3.9, 2.0, 4.2), k=0.4, L=0.2, **o):
    """Pfote mit eigener Zahl von Zehen. male(P, N, sohle) -> Farbe"""
    m = hand(FI, GL, DA, 1, k=k, ballen=ballen, **o); P, N = m['p'], m['n']; m.pop('feld'); b = stufe(1, 0.8, q0(P[:, 0] / (ballen[0] * 0.62), (P[:, 2] - 3.1) / (ballen[2] * 0.46)))
    for q in FI:
        if q:
            for d in (q[3] if len(q) > 3 else [0]): b = np.maximum(b, stufe(1, 0.75, q0((P[:, 0] - q[0] - d) / (q[1] * 0.8), (P[:, 2] - 5.7 - sum(GL) * q[2] + 0.2 + 0.35 * abs(d)) / (q[1] * 1.05))))
    b *= stufe(-0.45, -0.8, N[:, 1]); P += N * (0.28 * b)[:, None]; kr = np.zeros(len(P), F)
    if o.get('kralle'):
        for q in FI:
            if q: kr = np.maximum(kr, stufe(5.7 + sum(GL) * q[2] + q[1] * 0.75, 5.7 + sum(GL) * q[2] + q[1] * 0.98, P[:, 2]) * stufe(q[1], q[1] * 0.8, np.abs(P[:, 0] - q[0])))
    m['c'] = misch(male(P, N, b), C('#2b1a14'), kr).astype(F); m['fell'] = (L * (1 - b) * (1 - kr)).astype(F); kaemme(m, np.tile(v(0, 0, 1), (len(P), 1))); s.teile['hand'] = m; s.extra.update(finger=FI, glied=GL, daumen=DA or [2, 0, 2, 0.01, [1, 1, 1]])
