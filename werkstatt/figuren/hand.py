"""Eine Hand mit weichen Übergängen; Finger nach +z, Handrücken nach +y, Daumen bei +x (die andere Hand wird im Spiel gespiegelt)."""
from form import *
AB = 0.85      # Abspreizwinkel des Daumens im Modell, gleich in sammelfigur.js
def hand(finger, glied, daumen, dicke, ballen=(3.6, 1.75, 4.1), ziel=3600, k=1.0, gelenk=2.35, kralle=None):
    """finger: vier Einträge [x, Dicke, Länge] oder None. Knochen: 0 Hand, dann je Finger drei, dann Daumen drei. Ein fünfter Wert je Finger
    sind Versätze: mehrere Stränge verschmelzen zu einem breiten Finger. daumen None: keiner. kralle: (Länge, Dicke)."""
    f = Feld((-8, -5, -6), (9, 5, 17), 0.17)
    f.ell((0, 0, 3.0), ballen, 0); f.strang([(0, -0.1, -5.2), (0, -0.1, -1.5), (0, 0, 2)], [gelenk, gelenk * 1.04, gelenk * 1.15], 1.6, n=6)
    if daumen: f.ell((2.3, -0.55, 1.9), (1.9, 1.5, 2.7), 1.4)
    kn = [(None, v(0, 0, 0), v(0, 0, 5))]
    for q in finger:
        x, r, l = q[:3] if q else (0, 0, 1); vs = q[3] if q and len(q) > 3 else [0]; a = v(x, 0.1, 5.7); L = [g * l for g in glied]; p = [a]
        for g in L: p.append(p[-1] + v(0, 0, g))
        for d in vs if q else []:
            e = v(d, 0, -0.35 * abs(d)); f.strang([v(x * 0.8, 0.0, 3.4) + e, p[0] + e, p[1] + e, p[2] + e, p[3] + e], [r * 0.95, r * 1.08, r * 1.0, r * 0.97, r * 0.86], k, n=14)
            if kralle: f.strang([p[3] + e + v(0, 0.25 * r, r * 0.3), p[3] + e + v(0, 0.1 * r, r * 0.8 + kralle[0] * 0.5), p[3] + e + v(0, -0.6 * r, r * 0.7 + kralle[0])], [kralle[1], kralle[1] * 0.8, 0.12], 0.1, n=8)
        for i in range(3): kn.append((bool(q), p[i], p[i + 1]))
    x, y, z, r, L = daumen or (2, 0, 2, 0.01, [1, 1, 1]); p = [v(x, y, z)]
    dv = v(np.sin(AB), 0, np.cos(AB))                                    # der Daumen ist abgespreizt modelliert, sonst wüchse er am Zeigefinger fest
    for g in L: p.append(p[-1] + dv * g)
    if daumen: f.strang(p, [r * 1.12, r * 1.08, r * 1.02, r * 0.86], 1.1, n=12)
    for i in range(3): kn.append((bool(daumen), p[i], p[i + 1]))
    m = f.netz(ziel, 0.8); P = m['p']; W = np.zeros((len(P), len(kn)), F)
    # Gewichte: erst zum nächsten Finger, dann entlang des Fingers weich von Glied zu Glied
    ketten = [list(range(1 + 3 * i, 4 + 3 * i)) for i in range(5)]; dd = np.full((len(P), 5), 99, F)
    for i, c in enumerate(ketten):
        if kn[c[0]][0]: dd[:, i] = np.min([kegel(P, kn[b][1] + v(d, 0, 0), kn[b][2] + v(d, 0, 0), 0, 0) for b in c for d in (finger[i][3] if i < 4 and len(finger[i]) > 3 else [0])], 0)
    # auf Höhe der Handfläche gehört alles der Hand
    best = dd.argmin(1); zweit = np.sort(dd, 1)
    for i, c in enumerate(ketten):
        s = (best == i); z = P[:, 2] if i < 4 else (P - p[0]) @ dv; za = [kn[b][1][2] for b in c] if i < 4 else [0, L[0], L[0] + L[1]]; b0 = 0.9
        rein = stufe(za[0] - b0, za[0] + b0, z) if i < 4 else stufe(-0.7, 1.3, z) * stufe(r + 1.4, r + 0.4, dd[:, 4])
        w1 = stufe(za[1] - 0.6, za[1] + 0.6, z); w2 = stufe(za[2] - 0.5, za[2] + 0.5, z)
        W[s, 0] = (1 - rein)[s]; W[s, c[0]] = (rein * (1 - w1))[s]; W[s, c[1]] = (rein * w1 * (1 - w2))[s]; W[s, c[2]] = (rein * w1 * w2)[s]
    o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); m['si'] = o; m['sw'] = w / w.sum(1, keepdims=True); m['feld'] = f
    return m
