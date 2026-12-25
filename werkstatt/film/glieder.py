"""Arm und Hand der Spielfiguren, gestreckt modelliert, damit Gelenke sie später biegen. Der Arm hängt von der Schulter (0,0,0) nach unten; die Hand liegt wie im Spiel: Finger nach +z, Rücken nach +y, Daumen bei +x."""
from studio import *
AB = .85
def handfeld(finger, glied, daumen, ballen, gelenk, k, h=.07, knoechel=0):
    f = Feld((-7, -4, -6), (12, 4, 16), h); f.ell((0, 0, 3.0), ballen); f.strang([(0, -.1, -5.6), (0, -.1, -1.5), (0, 0, 2)], [gelenk, gelenk * 1.02, gelenk * 1.12], 1.6, n=8); f.ell((2.3, -.55, 1.9), (1.9, 1.5, 2.7), 1.4)
    f.ell((-1.9, -.5, 1.6), (1.5, 1.3, 2.4), 1.2); kn = [(True, v(0, 0, 0), v(0, 0, 5))]
    for q in finger:
        x, r, l = q or (0, 0, 1); a = v(x, .1, 5.7); L = [g * l for g in glied]; p = [a]
        for g in L: p.append(p[-1] + v(0, 0, g))
        if q:
            f.strang([v(x * .8, 0, 3.4), p[0], (p[0] + p[1]) / 2, p[1], (p[1] + p[2]) / 2, p[2], p[3]], [r * .95, r * 1.08, r * .96, r * 1.05, r * .92, r * .98, r * .80], k, n=26)
            if knoechel: f.ell(p[0] + v(0, r * .55, -.2), (r * .75, r * .55, r * .9), .5); f.ell(p[1] + v(0, r * .55, 0), (r * .62, r * .42, r * .6), .35)
            f.ell(p[3] + v(0, -.22 * r, -.1), (r * .84, r * .74, r * .95), .3)
        for i in range(3): kn.append((bool(q), p[i], p[i + 1]))
    x, y, z, r, L = daumen; p = [v(x, y, z)]; dv = v(math.sin(AB), 0, math.cos(AB))
    for g in L: p.append(p[-1] + dv * g)
    f.strang(p, [r * 1.12, r * 1.08, r * 1.0, r * .82], 1.1, n=16); f.ell(p[3] - dv * .2, (r * .88, r * .8, r * .95), .3)
    for i in range(3): kn.append((True, p[i], p[i + 1]))
    return f, kn, dv
def handgewicht(P, kn, dv, r):
    W = np.zeros((len(P), 16)); dd = np.full((len(P), 5), 99.)
    for i in range(5):
        c = [1 + 3 * i, 2 + 3 * i, 3 + 3 * i]
        if kn[c[0]][0]: dd[:, i] = np.min([kegel(P, kn[b][1], kn[b][2], 0, 0) for b in c], 0)
    best = dd.argmin(1)
    for i in range(5):
        c = [1 + 3 * i, 2 + 3 * i, 3 + 3 * i]; s = best == i; z = P[:, 2] if i < 4 else (P - kn[13][1]) @ dv; za = [kn[b][1][2] for b in c] if i < 4 else [0, np.linalg.norm(kn[13][2] - kn[13][1]), np.linalg.norm(kn[14][2] - kn[13][1])]
        rein = stufe(za[0] - .9, za[0] + .9, z) if i < 4 else stufe(-.7, 1.3, z) * stufe(r + 1.4, r + .4, dd[:, 4]); w1 = stufe(za[1] - .6, za[1] + .6, z); w2 = stufe(za[2] - .5, za[2] + .5, z)
        W[s, 0] = (1 - rein)[s]; W[s, c[0]] = (rein * (1 - w1))[s]; W[s, c[1]] = (rein * w1 * (1 - w2))[s]; W[s, c[2]] = (rein * w1 * w2)[s]
    return W / W.sum(1, keepdims=True)
