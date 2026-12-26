"""Packt eine Puppe (p_*.py) fürs Spiel: ein Netz, ein Bild. Aufruf: packen.py baer|santa|frida|oskar|hase|katze|rentier zielordner
Eingang: /tmp/fg_<w>/ (angaben.pkl, voll, arm, hand, Gesichter m_*, huelle). Ausgang: film-<w>.js und film-<w>.webp. Der Seebär (Fips) nutzt weiter verpacken.py."""
import sys, os, pickle, json, base64, math, numpy as np, fast_simplification as fs
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt as edt
from PIL import Image
from spielfilm_teile import *
w, ziel = sys.argv[1], sys.argv[2]; Q = os.environ.get('QUELLE', f'/tmp/fg_{w}'); E = pickle.load(open(Q + '/angaben.pkl', 'rb')); bär = fox = True; F = 2.17; rng = np.random.default_rng(2); NAME = w; from angaben import FIG; A_ = FIG[w]
Z0, SK, OFF, (AX, AY, AZ, AR) = E['Z0'], E['SK'], np.array(E['OFF'], float), E['A']; MU = E['mund']; KOPFGR = ('kopf', 'muetze', 'geweih', 'brille', 'haar', 'band'); TEAM = A_.get('team', ('schal', 'muetze', 'band')); DICHTE = ('brille', 'geweih', 'band')
fig = lambda p: np.asarray(p, float) * F + [0, 19.4 * F, Z0]; lad = lambda n: pickle.load(open(f'{Q}/{n}/akte.pkl', 'rb')); VOLL, ARM, HAND = lad('voll'), lad('arm'), lad('hand'); KAM = {**VOLL['kameras'], **ARM['kameras'], **HAND['kameras']}; ORD = {**{g: 'voll' for g in VOLL['kameras']}, 'arm': 'arm', 'hand': 'hand'}
MIENEN = ['zielt', 'jubelt', 'autsch', 'staunt', 'weint', 'mault', 'zu']
LS = E['LS']; L1 = LS * F * .49; L2 = LS * F - L1; HS = E['HS']
WIRBEL = [[x, y, Z0 + z] for x, y, z in A_['wirbel']]; HALS = [[x, y, Z0 + z] for x, y, z in A_['hals']]; KOPF = fig(E['gelenk']).round(2).tolist(); SCHULTER = [E['schulter'][0], E['schulter'][1], Z0 - 3.4]; BAHN = E.get('bahn', []); OHR = E['ohr']; from form import kurve
# Knochen: Wirbel, Hals, Kopf, Ohren (je 2), Schwanz (6), Arme (je 2), Hände (je 16)
nW, nH = len(WIRBEL), len(HALS); iK = nW + nH; iO = iK + 1; iS = iO + (4 if OHR else 0); nS = 6 if BAHN else 0; iA = iS + nS; iHd = iA + 4
ZL = dict(nase=700, kopf=8000, koerper=3600, schwanz=2200, hemd=5200, schal=3000, ende=700, traeger=360, leiste=240, knopf=120, kragen=300, muetze=4200, arm=1100, manschette=520, hand=2700, nagel=70, kr=60)
ZL.update(A_['zl'])
ST = dict(deck=(1500, .06), koerperfell=(700, .08), schwanzfell=(800, .09), bart=(1500, .075), schnurrbart=(520, .06), haar=(260, .06), bommel=(520, .09), fransen=(150, .11), schnurr=(99, .022), armfell=(300, .07), handfell=(200, .045))
FN = dict(kopf=('deck', 'bart', 'schnurrbart', 'haar'), schwanz=('schwanzfell',), arm=('armfell',), hand=('handfell',), mantel=('koerperfell',)); GR_ = {**A_['gr'], 'arm': ('arm', 'stulpe'), 'hand': ('hand', 'nagel', 'kralle')}; LOFT = ('knopf', 'traeger', 'brille', 'glocke', 'seil', 'locke', 'nagel', 'kralle', 'kante', 'glocke'); FLACH = ('halstuch', 'kragen2', 'kragen', 'haarband') if w in ('katze', 'hase', 'oskar', 'frida') else ()
def hub(A, g, V):
    h = np.zeros(len(V)); n = np.zeros((len(V), 3))
    for f in A['akte']:
        if f['art'] == 'fell' and f['name'] in FN.get(g, ()): j = cKDTree(f['p']).query(V)[1]; h = np.maximum(h, np.minimum(f['laenge'], 2.2)[j] * np.clip(f['dichte'], 0, 1)[j] * (.40 if g != 'hand' else .3) * ((.7 if g == 'kopf' else .25) if bär else 1)); n = f['n'][j]
    return V + n * h[:, None]
teile = {}; sk = lambda i, W: (i, W)
def rand(V, N, T, g):      # Blickgewichte und Bildorte je Punkt
    uv, gew = [], []
    for i, k in enumerate(KAM[g]):
        q, tiefe = bild(k, V); G = 360; r = rng.random((14, 2)); r[r.sum(1) > 1] = 1 - r[r.sum(1) > 1]; P = np.concatenate([V[T[:, 0]] + (V[T[:, 1]] - V[T[:, 0]]) * a + (V[T[:, 2]] - V[T[:, 0]]) * b for a, b in r] + [V]); qp, tp = bild(k, P); lo, hi = map(np.array, k['rahmen']); no = lambda u: np.clip(((u - lo) / (hi - lo) * G).astype(int), 0, G - 1); z = np.full((G, G), 1e9); ix = no(qp); np.minimum.at(z, (ix[:, 1], ix[:, 0]), tp); jx = no(q); frei = tiefe < z[jx[:, 1], jx[:, 0]] + (.04 if g == 'kopf' else .10)
        bl = k['ort'] - B(V); bl /= np.linalg.norm(bl, axis=1, keepdims=True); c = (B(N) * 10 * bl).sum(1); gew.append(np.clip(c + .08, 0, 1) ** 1.6 * frei * (5.0 if i == 0 and g not in ('arm', 'hand') else 1.)); uv.append(q)
    gew = np.stack(gew, 1); return np.stack(uv, 1), gew / np.maximum(gew.max(1, keepdims=True), .05)
for g in KAM:
    A = dict(arm=ARM, hand=HAND).get(g, VOLL); 
    namen = GR_[g]; gestrickt = {a['name'] for a in A['akte'] if a['art'] == 'strick'}; VV, TT = [], []; n0 = 0
    for a in A['akte']:
        if a['name'] not in namen or a['name'] in ('zahn', 'zunge'): continue
        if g == 'kopf' and a['name'] not in ('kopf', 'nase'): continue
        if a['art'] == 'netz':
            if a['name'] in gestrickt: continue
            if a['name'] == 'kopf': H = pickle.load(open(Q + '/huelle.pkl', 'rb')); V0, t0 = H['p'] * SK + OFF, H['t']
            else: V0, t0 = np.asarray(a['V'], float), tri(a['T'])
            if a['name'] in ('kopf', 'koerper', 'schwanz', 'arm', 'hand') and True: V0 = hub(A, g, V0)
            V, t = klein(V0, t0, ZL.get(a['name'], 500))
        elif a['art'] == 'strick':
            V = np.asarray(a['V'], float) + a['N'] * .1; b = a['b']; i, j = [q.ravel() for q in np.meshgrid(np.arange(a['a'] - 1), np.arange(b - 1), indexing='ij')]; t = tri(np.stack([i * b + j, (i + 1) * b + j, (i + 1) * b + j + 1, i * b + j + 1], 1)); f = np.cross(V[t[:, 1]] - V[t[:, 0]], V[t[:, 2]] - V[t[:, 0]]); t = t[:, ::-1] if (f * a['N'][t[:, 0]]).sum() < 0 else t; V, t = klein(V, t, dict(pulli=3600, rolli=1100, kappe=2600, bund=1100, arm=1500).get(a['name'], 1500))
        else: continue
        N = norm(V, t)
        if a['name'] in LOFT: vol = (V[t[:, 0]] * np.cross(V[t[:, 1]], V[t[:, 2]])).sum(); t = t[:, ::-1] if vol < 0 else t
        elif a['name'] in FLACH and a['art'] == 'netz': m = V - [0, V[:, 1].mean() - 2, -1.4]; t = t[:, ::-1] if (N * m).sum() < 0 else t
        VV.append(V); TT.append(t + n0); n0 += len(V)
    if w == 'katze' and g == 'mantel':      # der Bauch bleibt unter der Weste, sonst blitzen einzelne helle Punkte durch
        nm = [a['name'] for a in A['akte'] if a['name'] in namen and a['name'] in ('koerper', 'weste', 'seil', 'knopf') and a['art'] == 'netz' and a['name'] not in gestrickt]; ik, iw = nm.index('koerper'), nm.index('weste'); Nw = norm(VV[iw], TT[iw] - TT[iw].min()); d_, j_ = cKDTree(VV[iw]).query(VV[ik]); s_ = ((VV[ik] - VV[iw][j_]) * Nw[j_]).sum(1); VV[ik] = VV[ik] + Nw[j_] * (np.minimum(0, -.28 - s_) * (np.abs(s_) < 1.2) * stufe(1.1, .6, d_))[:, None]
    V, T = np.concatenate(VV), np.concatenate(TT); N = norm(V, T); uv, gew = rand(V, N, T, g)
    if A_.get('ruecken') and g == 'kopf': y0_, bx_, z0_ = A_['ruecken']; p_ = (V - OFF) / SK; r_ = stufe(y0_, y0_ + .5, p_[:, 1]) * stufe(bx_, bx_ * .65, np.abs(p_[:, 0])) * stufe(z0_, z0_ + 1.2, p_[:, 2]); gew = gew * (1 - r_[:, None]) + r_[:, None] * np.stack([.05 + 0 * r_] + [stufe(-.9, .9, p_[:, 0] * np.sign(k['ort'][0])) for k in KAM[g][1:]], 1)      # Nasenrücken
    if False:      # der Strick rollt oben und unten nach innen, sonst sähe man eine papierdünne Kante
        E_ = np.sort(np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); u_, z_ = np.unique(E_, axis=0, return_counts=True); ra = u_[z_ == 1]; rp = np.unique(ra); alt = rp
        for tief, weg in ((.10, .45), (-.28, .95)):
            q = V[rp]; m = np.array([0, 0, -1.4]) - q; m[:, 1] = 0; m /= np.linalg.norm(m, axis=1, keepdims=True); oben = np.where(q[:, 1] > -6.6, 1, -1)[:, None]; neu_v = q + m * weg + [0, 1, 0] * oben * tief; wo = np.full(len(V) + len(rp), -1); wo[alt] = np.arange(len(V), len(V) + len(rp)); T = np.vstack([T, np.column_stack([ra[:, 0], ra[:, 1], wo[ra[:, 1]]]), np.column_stack([ra[:, 0], wo[ra[:, 1]], wo[ra[:, 0]]])]); ra = wo[ra]; alt = rp = wo[alt]; k_ = len(uv); V = np.vstack([V, neu_v]); src = rp - len(rp); src = np.unique(u_[z_ == 1]); uv = np.concatenate([uv, uv[src]]); gew = np.vstack([gew, gew[src]])
    nb = cKDTree(V); wurzel = V.copy()
    for a in A['akte']:
        if a['art'] != 'haar' or a['name'] != 'schnurr' or a['name'] not in ST or a['name'] not in namen + (('schnurr',) if g == 'kopf' else ()) + FN.get(g, ()): continue
        P = a['P'].astype(float); anz, br = ST[a['name']]; L = np.linalg.norm(P[:, -1] - P[:, 0], axis=1); kd = np.flatnonzero(L > (.35 if a['name'] in ('deck', 'koerperfell') else .1)); kd = rng.choice(kd, min(anz, len(kd)), replace=False); q = P[kd][:, np.linspace(0, P.shape[1] - 1, 3).round().astype(int)]; tg = np.gradient(q, axis=1); si = np.cross(tg, [0, 0, 1.]) + np.cross(tg, rng.normal(size=(len(q), 1, 3))) * .6; si /= np.maximum(np.linalg.norm(si, axis=2, keepdims=True), 1e-6); u = np.array([.9, .95, 0]) * br
        V2 = np.stack([q - si * u[None, :, None], q + si * u[None, :, None]], 2).reshape(-1, 6, 3)[:, :5].reshape(-1, 3); b = np.arange(len(q)) * 5; t2 = np.vstack([np.stack([b, b + 1, b + 3], 1), np.stack([b, b + 3, b + 2], 1), np.stack([b + 2, b + 3, b + 4], 1)]); wz = nb.query(q[:, 0])[1]; ort = np.repeat(q[:, :1] * .45 + q * .55 if a['name'] != 'schnurr' else q, 2, 1)[:, :5].reshape(-1, 3)
        T = np.vstack([T, t2 + len(V)]); V = np.vstack([V, V2]); gew = np.vstack([gew, np.repeat(gew[wz], 5, 0)]); wurzel = np.vstack([wurzel, np.repeat(q[:, 0], 5, 0)]); uv = np.concatenate([uv, np.stack([bild(k, ort)[0] for k in KAM[g]], 1)])
    teile[g] = dict(V=V, T=T, uv=uv, gew=gew, haar=np.ones(len(V)) if g in ('arm', 'hand') else (np.arange(len(V)) >= len(nb.data)) * 1., wurzel=wurzel); print(g, len(T))
# ---------- Knochengewichte ----------
def kette(P, orte, weich=.36):
    P = np.asarray(P, float); V = np.array(orte, float); m = len(V); W = np.zeros((len(P), m)); rest = np.ones(len(P))
    for i in range(m):
        k = np.zeros(len(P))
        if i + 1 < m: a, b = V[i], V[i + 1]; c = V[min(m - 1, i + 2)]; d = (c - a) / np.linalg.norm(c - a); br = weich * min(np.linalg.norm(b - a), np.linalg.norm(c - b) if i + 2 < m else 1e9); u = np.clip((P - b) @ d / br * .5 + .5, 0, 1); k = u * u * (3 - 2 * u)
        W[:, i] = rest * (1 - k); rest = rest * k
    return W
KART = []; KQ = A_['kq']; KQ_alt = dict(kopf=[('deck', 2100, .62, 0), ('wild', 420, .30, 1)], mantel=[('mantelfl', 420, .42, 2), ('kragen2fl', 160, .42, 2)], schal=[('flusen', 300, .5, 2)], arm=[('armfl', 260, .42, 2)], hand=[('handfell', 420, .34, 0)]) if bär else {}      # Haarbüschel: Quelle, Anzahl, Breite, Art
gesamt = []; nK = iHd + 32
def fuege(V, T, uv, gew, haar, W, sonder): gesamt.append((V, T, uv, gew, haar, W, sonder))
for g, t in teile.items():
    V, n = t['V'], len(t['V']); W = np.zeros((n, nK)); S = np.zeros((n, 4))
    if g in KOPFGR:
        W[:, iK] = 1; p = (V - OFF) / SK; r = (t['wurzel'] - OFF) / SK
        if OHR and g == 'kopf':
            ob, oh = A_['ohrab']
            for s in (0, 1):
                a, b, c = [np.array(q) for q in OHR[s]]; m = (r[:, 0] * (1 if s else -1) > ob) & (r[:, 1] > oh); d = (c - a) / np.linalg.norm(c - a); l = (r - a) @ d; k0 = stufe(*A_.get('ohrrampe', (-.6, 1.6)), l) * m; k1 = stufe(-1.6, 1.6, (r - b) @ d) * m; W[:, iK] -= k0; W[:, iO + s * 2] += k0 * (1 - k1); W[:, iO + s * 2 + 1] += k0 * k1
        if g == 'kopf':
            ax = np.abs(p[:, 0]); y, z = p[:, 1], p[:, 2]; ky, mz = MU['y'] - .05, MU['z']; (_, kx), (ku_, ko_) = E['kast']
            S[:, 0] = stufe(kx - .3, kx - 1.1, ax) * stufe(ku_ + .3, ku_ + 1.3, y) * stufe(ko_ - .4, ko_ - 1.1, y) * stufe(-.5, 1.0, z)
            if A_.get('nase'): m_, r_n = A_['nase']; S[:, 0] *= stufe(r_n, r_n + .4, np.linalg.norm(p - m_, axis=1))
            S[:, 0] *= stufe(.10, .45, t['gew'][:, 0])
            if A_.get('ruecken'): y0_, bx_, z0_ = A_['ruecken']; S[:, 0] *= 1 - stufe(y0_ - .3, y0_ + .2, y) * stufe(bx_, bx_ * .7, ax) * stufe(z0_ - .4, z0_ + 1.0, z)
            S[:, 1] = stufe(ky + .1, ky - .5, y) * stufe(mz - .6, mz + .8, z) * stufe(3.8, 2.4, ax) * stufe(-9.5, -7.0, y)
            S[:, 0] *= np.where(y < ky - .3, stufe(.15, .6, S[:, 1]) * 1., 1.) if E['kast'] else 1      # unter dem Kinn läge sonst ein zweites Mal der offene Mund
            if A_.get('halsvorn') is not None: S[:, 0] *= np.where(y < ky + .2, stufe(A_['halsvorn'], A_['halsvorn'] + .9, z), 1.); S[:, 1] *= stufe(A_['halsvorn'] - .6, A_['halsvorn'] + .6, z)      # langer Hals: er liegt hinter dem Maul und bekommt nichts davon ab
            if E['name'] in ('santa', 'oskar', 'frida'): m = stufe(4.0, 1.5, ax) * stufe(MU['y'] + .5, MU['y'] - .1, y) * stufe(MU['y'] - 2.6, MU['y'] - 1.8, y) * (z > 2.5); t['gew'] = t['gew'] * (1 - m[:, None]) + m[:, None] * [1, 0, 0]
        S[:, 2] = g in TEAM
        if g == 'kopf': y_ = (t['wurzel'][:, 1] - OFF[1]) / SK; h0, h1 = E['hals_y']; k = stufe(h0, h1, y_); W *= 1 - k[:, None]; W[:, iK - 1] += k * .6; W[:, iK - 2] += k * .4; V = V.copy(); m_ = stufe(h0 - .5, h1 + .2, y_) * A_.get('halsschmal', .16); V[:, 0] *= 1 - m_; V[:, 2] = -1.4 + (V[:, 2] + 1.4) * (1 - m_); V[:, 1] -= stufe(h0 - 1.2, h1 + .1, y_) * A_.get('halslang', 0)      # der Hals bleibt im Schal, wenn er sich weit vorbeugt
        fuege(fig(V), t['T'], (g, t['uv']), t['gew'], t['haar'], W, S)
    elif g in ('arm', 'hand'):
        for s in (0, 1):      # s 0 links (x < 0), 1 rechts; gespiegelt
            sp = np.array([1 if s else -1, 1, 1]); W = np.zeros((n, nK))
            if g == 'arm': P = V * [F, -F, -F]; k = stufe(L1 - .26 * L1, L1 + .26 * L1, P[:, 1]); W[:, iA + s * 2] = 1 - k; W[:, iA + s * 2 + 1] = k; P = P * sp
            else: P = V / HS; hg = pickle.load(open(Q + '/handgewicht.pkl', 'rb')); W[:, iHd + s * 16:iHd + s * 16 + 16] = hg['w'][cKDTree(hg['p']).query(t['wurzel'])[1]]; P = P * -sp * [1, -1, -1]      # am rechten Arm zeigt der Daumen nach innen (-x)
            S[:, 2] = g in TEAM; fuege(P, t['T'] if s else t['T'][:, ::-1], (g, t['uv']), t['gew'], t['haar'], W, S)
    elif g == 'schwanz':
        P = fig(V); from form import kurve; b = fig(kurve(BAHN, nS + 1)); j = cKDTree(fig(kurve(BAHN, 200))).query(fig(t['wurzel']))[1] / 199 * nS
        for i in range(nS): W[:, iS + i] = np.clip(1 - np.abs(j - i - .5) if 0 < i < nS - 1 else (np.minimum(1, 1.5 - j) if i == 0 else np.minimum(1, j - nS + 1.5)), 0, 1)
        W /= W.sum(1, keepdims=True); fuege(P, t['T'], (g, t['uv']), t['gew'], t['haar'], W, S)
    else:
        P = fig(V); W[:, :nW + nH] = kette(fig(t['wurzel']), WIRBEL + HALS); S[:, 2] = g in TEAM
        if g == 'schal' and w in ('baer', 'katze'): k = .30 * stufe(-9.0, -6.0, t['wurzel'][:, 1]); W *= 1 - k[:, None]; W[:, iK] += k
        fuege(P, t['T'], (g, t['uv']), t['gew'], t['haar'], W, S)
# ---------- Haarbüschel am Umriss: Leithaar mit drei Orten, dazu Normale, Breite und Art; Farbe und Knochen vom nächsten Netzpunkt ----------
def karten(g, f, W, nf):
    t = teile[g]; A = dict(arm=ARM, hand=HAND).get(g, VOLL); R = np.random.default_rng(len(KART)); m = t['haar'] == 0 if g not in ('arm', 'hand') else np.ones(len(t['V']), bool); nb = cKDTree(t['V'][m]); idx = np.flatnonzero(m)
    for name, anz, br, art in KQ.get(g, ()):
        P = np.concatenate([a['P'] for a in A['akte'] if a['art'] == 'haar' and a['name'] == name]).astype(float);  P = P[np.isfinite(P).all((1, 2))]; L = np.linalg.norm(P[:, -1] - P[:, 0], axis=1); kd = np.flatnonzero(L > np.quantile(L, .25)); kd = R.choice(kd, 12000 if len(kd) > 12000 else len(kd), replace=False)
        if g == 'mantel': kd = kd[P[kd, 0, 1] > -20]
        kd = kd[nb.query(P[kd, 0])[0] < (1.7 if name == 'bommel' else 1.2)]      # gleichmäßig verteilen: immer das Büschel, das am weitesten von allen gewählten weg ist
        q0 = P[kd, 0]; wahl = [0]; dmin = np.linalg.norm(q0 - q0[0], axis=1)
        for _ in range(min(anz, len(kd)) - 1): i = int(dmin.argmax()); wahl.append(i); dmin = np.minimum(dmin, np.linalg.norm(q0 - q0[i], axis=1))
        kd = kd[np.array(wahl)]; q = P[kd][:, np.linspace(0, P.shape[1] - 1, 3).round().astype(int)]; l = L[kd]
        if art == 2: n_ = NORM[g][nb.query(q[:, 0])[1]]; tg = q[:, 2] - q[:, 0]; tg = tg * .35 / np.maximum(np.linalg.norm(tg, axis=1, keepdims=True), 1e-6) + n_ * .5; tg *= (.34 if g != 'schal' else .42) / np.linalg.norm(tg, axis=1, keepdims=True); q = np.stack([q[:, 0] - n_ * .05, q[:, 0] + tg * .5, q[:, 0] + tg * .95 - [0, .05, 0]], 1)
        j = nb.query(q[:, 0])[1]; n_ = NORM[g][j]; j = idx[j]
        if art < 2: h_ = (l * (.20 if g == 'kopf' else .25))[:, None]; q = q + np.stack([0 * n_, n_ * h_ * .55, n_ * h_], 1)
        ort = q[:, 0] * .6 + q[:, 1] * .4; uv = np.stack([bild(k, ort)[0] for k in KAM[g]], 1); b = br * R.uniform(.75, 1.25, len(q)) * (np.clip(l / .9, .45, 1.5) if art == 0 and g == 'kopf' else 1)
        KART.append(dict(p=f(q.reshape(-1, 3)).reshape(-1, 3, 3), n=nf(n_), b=b * F, art=np.full(len(q), art), W=W[j], g=g, uv=uv, gew=t['gew'][j]))
from spielfilm_teile import norm as _n
NORM = {g: _n(t['V'], t['T'])[t['haar'] == 0 if g not in ('arm', 'hand') else slice(None)] for g, t in teile.items()}
eins = lambda n: n
for V_, t_, (g, _), ge_, ha_, W_, S_x in ([q for q in gesamt] if bär else []):
    if g in ('arm', 'hand'):
        s = 1 if W_[:, [iA + 2, iA + 3] if g == 'arm' else list(range(iHd + 16, iHd + 32))].sum() > 1 else 0; sp = np.array([1 if s else -1, 1, 1]); m_ = sp * [1, -1, -1] if g == 'arm' else -sp * [1, -1, -1]; karten(g, (lambda q, m_=m_, k=F if g == 'arm' else 1 / HS: q * k * m_), W_, lambda n, m_=m_: n * m_)
    else: karten(g, fig, W_, eins)
# ---------- Bild: alles auf eine Tafel ----------
TAFEL = 2048; crops = {}
MASS = dict(kopf=(1.15, .95), mantel=(.66, .55), schal=(.90, .75), arm=(.62, .62), hand=(.74, .74), muetze=(.80, .62), haar=(.85, .66), band=(.7, .5), brille=(.8, .6), geweih=(.75, .55), schwanz=(.62, .5))
def kinn(a, ruhig=False):      # der Hals liegt im Schalschatten fast schwarz: dort das Fell vom Kinn weiterführen, sonst blitzt unter dem offenen Maul ein dunkler Rand
    from scipy.ndimage import label, gaussian_filter
    f = a[..., :3].astype(float); hell = gaussian_filter(f.max(-1), 2.5); du = (hell < 62) & (a[..., 3] > 100); L, _ = label(du); ys, xs = np.where(a[..., 3] > 100); unten = L[int(ys.max() - .04 * np.ptp(ys))]; L_ = np.unique(unten[unten > 0]); m = np.isin(L, L_)
    if ruhig: g_ = np.bincount(L.ravel()); yq = np.bincount(L.ravel(), np.repeat(np.arange(L.shape[0]), L.shape[1])) / np.maximum(g_, 1); m |= np.isin(L, np.flatnonzero((yq > ys.max() - .36 * np.ptp(ys)) & (np.arange(len(g_)) > 0))) 
    kh = A_.get('kinnhell', 0); ii = edt(m, return_distances=False, return_indices=True); d = edt(m); q = np.stack([gaussian_filter(f[..., c][ii[0], ii[1]], 2) for c in range(3)], -1); a = a.copy(); a[m, :3] = np.clip(q * (.45 + kh * .4 + (.4 - kh * .3) * np.exp(-d / 40))[..., None], 0, 255)[m].astype('u1'); return a
k0_y = lambda h: (1 - bild(KAM['kopf'][0], np.array([[0, MU['y'] - 1.9, 4.]]) * SK + OFF)[0][0, 1]) * h
def holen(pfad, ganz=False, hals=False, ruhig=False):
    im = Image.open(pfad); a = np.asarray(im).copy(); al = a[..., 3]; ys, xs = np.where(al > 8); voll = al > 200
    if voll.any(): ii = edt(~voll, return_distances=False, return_indices=True); a[~voll, :3] = a[ii[0], ii[1]][~voll][:, :3]
    from scipy.ndimage import label as _lab      # nadelfeine Löcher im Deckbild ließen beim Bewegen einzelne helle Punkte aufblitzen
    L0, n0_ = _lab(al < 200); gr0 = np.bincount(L0.ravel(), minlength=n0_ + 1); a[(gr0[L0] < 160) & (L0 > 0), 3] = 255; al = a[..., 3]; voll = al > 200
    if hals and not A_.get('kinnhell'): a = kinn(a, ruhig)
    if hals and A_.get('kinnhell'):      # verdeckter Bart unter dem Kragen: die Strähnen von weiter oben fortsetzen
        from scipy.ndimage import gaussian_filter, binary_dilation, label
        ys_, _ = np.where(a[..., 3] > 100); y0_, y1_ = ys_.min(), ys_.max(); yb = int(k0_y(im.size[1])); f = gaussian_filter(np.where(voll, a[..., :3].max(-1), 0).astype(float), 3.); ref = np.median(a[yb:yb + (y1_ - yb) // 4, im.size[0] // 2 - 40:im.size[0] // 2 + 40, :3].max(-1)); k_ = (f < ref * .70); k_[:yb] = False; k_ = binary_dilation(k_, iterations=max(3, im.size[1] // 160)); k_[:yb] = False; h_ = max(8, (y1_ - y0_) // 14)
        gut = ~k_ & voll; b_ = a.copy(); yy, xx = np.nonzero(k_)
        for n_ in range(1, 14):
            if not len(yy): break
            q_ = np.maximum(yy - n_ * h_, 0); xm = im.size[0] // 2; xq = np.clip((xx - xm) * (1 - .02 * n_) + xm, 0, im.size[0] - 1).astype(int); ok = gut[q_, xq] & (q_ >= yb - h_); a[yy[ok], xx[ok], :3] = b_[q_[ok], xq[ok], :3] * (1 - .015 * n_); yy, xx = yy[~ok], xx[~ok]
    elif os.path.basename(pfad)[:4] in ('mant', 'scha', 'muet', 'haar', 'band') or ruhig:      # was beim Rechnen von einem anderen Teil verdeckt war, ist schwarz: von nebenan weiterführen
        from scipy.ndimage import gaussian_filter, binary_dilation, binary_opening
        k_ = binary_dilation(binary_opening(gaussian_filter(a[..., :3].max(-1).astype(float), 1.) < 15, iterations=2), iterations=5)
        if A_.get('kragenhell') and 'mantel' in pfad: ys_ = np.where(voll)[0]; o_ = np.zeros_like(k_); o_[:int(ys_.min() + A_['kragenhell'][0] * np.ptp(ys_))] = True; k_ |= binary_dilation(o_ & voll & (gaussian_filter(a[..., :3].max(-1).astype(float), 1.) < A_['kragenhell'][1]), iterations=max(3, a.shape[0] // 250))

        if k_.any() and not k_.all(): ii = edt(k_, return_distances=False, return_indices=True); f = a[..., :3].astype(float); q = np.stack([gaussian_filter(f[..., c][ii[0], ii[1]], 3) for c in range(3)], -1); a[k_, :3] = np.clip(q * A_.get('kragenhell', (0, 0, .74))[2], 0, 255)[k_].astype('u1')
    return a, (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1), im.size
def toene(a, g):
    if g == 'hand' and 'handton' in A_: a = a.copy(); a[..., :3] = np.round(a[..., :3] * A_['handton']); return a
    if not fox and g == 'hand': a = a.copy(); a[..., :3] = np.round(a[..., :3] * [.98, .89, .83]); return a
    if not fox or bär or g not in ('koerper', 'arm', 'schwanz'): return a
    import colorsys; from matplotlib.colors import rgb_to_hsv, hsv_to_rgb
    h = rgb_to_hsv(a[..., :3] / 255.); or_ = stufe(.40, .62, h[..., 1]) * stufe(.18, .35, h[..., 2]) * stufe(.16, .13, h[..., 0]); grau = stufe(.35, .2, h[..., 1])
    h[..., 0] = h[..., 0] * (1 - or_) + (.064 + .4 * (h[..., 0] - .085)) * or_; h[..., 1] = np.clip(h[..., 1] * (1 - .07 * or_), 0, 1); h[..., 2] = np.clip(h[..., 2] * (1 + dict(koerper=.26, arm=.12, schwanz=.34)[g] * or_), 0, .97); c = hsv_to_rgb(h); w_ = (grau * (.75 if g == 'koerper' else .25))[..., None]; c = c * (1 - w_) + np.clip(c * [1.24, 1.17, 1.05], 0, .98) * w_
    return np.dstack([np.round(c * 255).astype('u1'), a[..., 3]])
for g in KAM:
    for i, k in enumerate(KAM[g]): a, (x0, y0, x1, y1), (bw, bh) = holen(f'{Q}/{ORD[g]}/{g}_{i}.png', hals=g == 'kopf', ruhig=g == 'kopf'); a = toene(a, g); a = a.copy() if g in DICHTE else a; a[..., 3] = 255 if g in DICHTE else a[..., 3]; crops[g, i] = (a[y0:y1, x0:x1], (x0 / bw, 1 - y1 / bh, x1 / bw, 1 - y0 / bh), MASS[g][min(i, 1)])
gk = pickle.load(open(f'{Q}/m_jubelt/akte.pkl', 'rb'))['kameras']['gesicht'][0]; k0 = KAM['kopf'][0]; assert np.allclose(gk['M'], k0['M']) and abs(gk['f'] - k0['f']) < 1e-6
KAST = E['kast']; KAST = (KAST[0], (KAST[1][0] - 1.7, KAST[1][1]))      # unten Luft: der Kiefer zieht das Bild nach
eck, _ = bild(k0, np.array([[KAST[0][0], KAST[1][0], 4.], [KAST[0][1], KAST[1][1], 4.]]) * SK + OFF); GR = (eck[0, 0], eck[0, 1], eck[1, 0], eck[1, 1])
for m in MIENEN:
    a, _, (bw, bh) = holen(f'{Q}/m_{m}/gesicht_0.png', hals=True); x0, x1, y0, y1 = int(GR[0] * bw), int(GR[2] * bw), int((1 - GR[3]) * bh), int((1 - GR[1]) * bh); 
    if m == 'zu' or m == MIENEN[0]: rk = (x0 / bw, 1 - y1 / bh, x1 / bw, 1 - y0 / bh)
    crops['m', m] = (a[y0:y1, x0:x1], rk, .92)
au = next(a for a in VOLL['akte'] if a['name'] == 'auge1'); iris = np.round(au['farben'].reshape(260, 360, 3)[:172] * 255).astype('u1'); iris = np.dstack([iris, np.full(iris.shape[:2], 255, 'u1')]); crops['iris', 0] = (iris, (0, 0, 1, 1), 1.)
def packe(mass):
    gr = {k: (max(4, int(c[0].shape[1] * c[2] * (mass if k[0] != 'iris' else 1))) + 6, max(4, int(c[0].shape[0] * c[2] * (mass if k[0] != 'iris' else 1))) + 6) for k, c in crops.items()}; frei = [(0, 0, TAFEL, TAFEL)]; ort = {}
    for k in sorted(gr, key=lambda k: -max(gr[k])):
        b, h = gr[k]; best = min(((min(fw - b, fh - h), fx, fy) for fx, fy, fw, fh in frei if fw >= b and fh >= h), default=None)
        if best is None: return None
        _, x, y = best; ort[k] = (x + 3, y + 3, b - 6, h - 6); neu = []
        for fx, fy, fw, fh in frei:
            if x >= fx + fw or x + b <= fx or y >= fy + fh or y + h <= fy: neu.append((fx, fy, fw, fh)); continue
            if x > fx: neu.append((fx, fy, x - fx, fh))
            if x + b < fx + fw: neu.append((x + b, fy, fx + fw - x - b, fh))
            if y > fy: neu.append((fx, fy, fw, y - fy))
            if y + h < fy + fh: neu.append((fx, y + h, fw, fy + fh - y - h))
        frei = [a for i, a in enumerate(neu) if not any(j != i and a[0] >= c[0] and a[1] >= c[1] and a[0] + a[2] <= c[0] + c[2] and a[1] + a[3] <= c[1] + c[3] and (a != c or j < i) for j, c in enumerate(neu))]
    return ort
lo_, hi_ = .2, 1.6
for _ in range(12):
    mi = (lo_ + hi_) / 2
    if packe(mi): lo_ = mi
    else: hi_ = mi
ORT = packe(lo_); print('Maßstab', round(lo_, 3)); tafel = np.zeros((TAFEL, TAFEL, 4), 'u1')
for k, (x, y, b, h) in ORT.items(): im = np.asarray(Image.fromarray(crops[k][0]).resize((b, h), Image.LANCZOS)); im = np.pad(im, ((3, 3), (3, 3), (0, 0)), 'edge'); tafel[y - 3:y + h + 3, x - 3:x + b + 3] = im
Image.fromarray(tafel).save(f'{ziel}/film-{NAME}.webp', quality=82, method=5, exact=True)
def auf_tafel(k, uv):      # Bildort (0..1, von unten) -> Tafel (0..1, von oben)
    r = crops[k][1]; x, y, b, h = ORT[k]; return np.stack([(x + (uv[:, 0] - r[0]) / (r[2] - r[0]) * b) / TAFEL, (y + (r[3] - uv[:, 1]) / (r[3] - r[1]) * h) / TAFEL], 1)
# ---------- Augen und Lider als Teil desselben Netzes ----------
def leer(n): return np.zeros((n, 3)), np.zeros(n)
for s in (-1, 1):
    c = np.array([s * AX, AY, AZ]); a = next(a for a in VOLL['akte'] if a['name'] == 'auge%d' % s); V = (a['V'] - OFF) / SK; V = V.reshape(260, 360, 3); idx = np.r_[0:165:15, 169, 172:230:14]; V = V[idx][:, ::12]; V = np.concatenate([V, V[:, :1]], 1); gg, b = V.shape[:2]; i, j = [q.ravel() for q in np.meshgrid(np.arange(gg - 1), np.arange(b - 1), indexing='ij')]; t = tri(np.stack([i * b + j, i * b + j + 1, (i + 1) * b + j + 1, (i + 1) * b + j], 1)); v_ = V.reshape(-1, 3)
    u = np.stack([np.tile(np.linspace(.002, .998, b), gg), 1 - np.repeat(np.minimum(idx / 171, .995), b)], 1); at = auf_tafel(('iris', 0), u); W = np.zeros((len(v_), nK)); W[:, iK] = 1; S = np.zeros((len(v_), 4)); S[:, 3] = 1.; S[:, 0] = s > 0; fuege(fig(v_ * SK + OFF), t, at, *leer(len(v_)), W, S)
    U, Wk = np.meshgrid(np.linspace(-1.3, 1.3, 15), np.linspace(-1.1, 1.1, 13), indexing='ij'); U, Wk = U.ravel(), Wk.ravel(); al = E['KIPP'] * s; nei = E['NEIG']; el = Wk + nei * U; R_ = AR + (.10 if bär else .17 if fox else .13); x = np.sin(U * s) * np.cos(el) * R_; z = np.cos(U) * np.cos(el) * R_; P = np.stack([x * math.cos(al) + z * math.sin(al), np.sin(el) * R_, -x * math.sin(al) + z * math.cos(al)], 1) + c
    i, j = [q.ravel() for q in np.meshgrid(np.arange(14), np.arange(12), indexing='ij')]; t = tri(np.stack([i * 13 + j, (i + 1) * 13 + j, (i + 1) * 13 + j + 1, i * 13 + j + 1], 1)); W = np.zeros((len(P), nK)); W[:, iK] = 1; S = np.zeros((len(P), 4)); S[:, 3] = .5; S[:, 0] = s > 0; fuege(fig(P * SK + OFF), t, np.stack([U / 3 + .5, Wk / 3 + .5], 1), *leer(len(P)), W, S)
# ---------- zusammenlegen ----------
P, T, U0, U1, U2, G_, S_, SI, SW = [[] for _ in range(9)]; n0 = 0
for V, t, uv, gew, haar, W, S in gesamt:
    P.append(V); T.append(t + n0); n0 += len(V)
    if isinstance(uv, tuple): g, uv = uv; a = [auf_tafel((g, i), uv[:, i]) for i in range(3)]
    else: a = [uv, uv, uv]
    U0.append(a[0]); U1.append(a[1]); U2.append(a[2]); G_.append(np.column_stack([gew, haar])); S_.append(S); o = np.argsort(-W, 1)[:, :4]; x = np.take_along_axis(W, o, 1); x /= x.sum(1, keepdims=True); q = np.round(x * 255).astype(int); q[:, 0] += 255 - q.sum(1); SI.append(o); SW.append(q)
P, T = np.concatenate(P), np.concatenate(T); lo, hi = P.min(0), P.max(0); q16 = lambda a: np.round(np.clip(a, 0, 1) * 65535).astype('<u2'); q8 = lambda a: np.round(np.clip(a, 0, 1) * 255).astype('u1'); e = lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode(); assert len(P) < 65536, len(P)
# Klein machen: benachbarte Punkte hintereinander, dann nur die Unterschiede speichern, hohe und niedrige Bytes getrennt
S_a, G_a = q8(np.concatenate(S_)), q8(np.concatenate(G_)); U_a = [q16(np.concatenate(U)) for U in (U0, U1, U2)]; PQ = q16((P - lo) / (hi - lo)); SIa, SWa = np.concatenate(SI), np.concatenate(SW)
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components, reverse_cuthill_mckee
A_ = coo_matrix((np.ones(len(T) * 3), (T[:, [0, 1, 2]].ravel(), T[:, [1, 2, 0]].ravel())), shape=(len(P),) * 2).tocsr(); A_ = A_ + A_.T; ord_ = np.asarray(reverse_cuthill_mckee(A_, symmetric_mode=True)); c_ = connected_components(A_)[1]; mitte = np.array([P[c_ == k].mean(0) for k in range(c_.max() + 1)]) if c_.max() < 60 else None
if mitte is None:
    n_ = np.bincount(c_); m_ = np.stack([np.bincount(c_, P[:, k]) / n_ for k in range(3)], 1); z_ = np.clip((m_ - lo) / (hi - lo) * 63, 0, 63).astype(int); mo = sum((((z_[:, a] >> b) & 1) << (3 * b + a)) for a in range(3) for b in range(6)); rang = np.lexsort((mo, n_ < 6)); wo = np.empty_like(rang); wo[rang] = np.arange(len(rang)); ord_ = ord_[np.argsort(wo[c_[ord_]], kind='stable')]
neu_ = np.empty(len(P), int); neu_[ord_] = np.arange(len(P)); T = neu_[T]; k_ = T.argmin(1); T = np.take_along_axis(T, (k_[:, None] + np.arange(3)) % 3, 1); T = T[np.lexsort((T[:, 1], T[:, 0]))]
def eng(a):      # u16 oder u8, je Spalte Unterschiede
    a = np.asarray(a).astype('i8'); a = a[:, None] if a.ndim == 1 else a; d_ = np.diff(a, axis=0, prepend=0); d_ = ((d_ + 32768) & 65535) - 32768; d_ = ((d_ << 1) ^ (d_ >> 63)).T.ravel() & 0xffff; return d_
e16 = lambda a: e(np.concatenate([(eng(a) >> 8).astype('u1'), (eng(a) & 255).astype('u1')])); e8 = lambda a: e((np.diff(np.asarray(a).astype(int), axis=0, prepend=0) & 255).astype('u1').T.ravel())
TT_ = np.stack([T[:, 0], T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]], 1); T_e = np.stack([TT_[:, 0], TT_[:, 1], TT_[:, 2]], 1)
# vom Kopfbild zu einem Mienenbild ist es nur Schieben und Strecken
def abb(m): a = np.array([[.3, .3], [.6, .6]]); A, B_ = auf_tafel(('kopf', 0), a), auf_tafel(('m', m), a); f = (B_[1] - B_[0]) / (A[1] - A[0]); return [*f, *(B_[0] - A[0] * f)]
pp = np.array([[0, 0, AZ + 1.6], [1, 1, AZ + 1.6]]) * SK + OFF; pq = auf_tafel(('m', 'zu'), bild(k0, pp)[0]); zu = [*(pq[1] - pq[0]), *pq[0]]      # Kopf x, y -> Bild mit geschlossenen Augen
rr = lambda k: [q / TAFEL for q in ORT[k]]; Hh = teile['kopf']['V'][teile['kopf']['haar'] == 0] * F; Hh = Hh + [0, 19.4 * F, Z0] - KOPF; gx, gy = np.linspace(-14, 14, 29), np.linspace(-16, 20, 37); tr = cKDTree(Hh[Hh[:, 2] > 0][:, :2]); hoehe = [[float(np.round(Hh[Hh[:, 2] > 0][tr.query_ball_point((x, y), 1.4) or [tr.query((x, y))[1]], 2].max(), 1)) for x in gx] for y in gy]
b7 = fig(kurve(BAHN, nS + 1)).round(2).tolist() if BAHN else []
d = dict(n=len(P), lo=lo.round(4).tolist(), hi=hi.round(4).tolist(), nt=len(T), p=e16(PQ[ord_]), t=e16(T_e), u0=e16(U_a[0][ord_]), u1=e16(U_a[1][ord_]), u2=e16(U_a[2][ord_]), g=e8(G_a[ord_]), s=e8(S_a[ord_]), si=e8(SIa[ord_]), sw=e8(SWa[ord_]),
    bau=dict(wirbel=WIRBEL, hals=HALS, kopf=KOPF, schulter=SCHULTER, L=[round(L1, 2), round(L2, 2)], hand=round(HS * F, 4), ohr=[[fig(np.array(q) * SK + OFF).round(2).tolist() for q in o[:2]] for o in OHR], schwanz=b7[:-1], finger=E['FING'], glied=E['GLIED'], daumen=E['DAUM']),
    kiefer={m: round(a * .86 * MU['auf'], 2) for m, a in dict(zielt=0, jubelt=2.0, autsch=.7, staunt=1.7, weint=.85, mault=0).items()}, mund=[round(((MU['y'] - a) * SK + OFF[1] - E['gelenk'][1]) * F, 2) for a in (.30, 1.1)],
    auge=dict(m=[fig(np.array([s * AX, AY, AZ]) * SK + OFF).round(3).tolist() for s in (-1, 1)], r=AR * SK * F, auf=[E['LO']] * 2, ab=E['LU'], breit=E['BREIT'], kipp=E['KIPP'], neig=E['NEIG'], k=[AX, AY, AZ, AR]),
    miene={m: [round(q, 6) for q in abb(m)] for m in MIENEN[:-1]}, zu=[*map(float, zu)], zukopf=[round(q, 6) for q in abb('zu')], fk=[F * SK, *(fig(OFF)).round(4).tolist()], ku=float((auf_tafel(('kopf', 0), bild(k0, np.array([[0, 0, 5.], [0, 1, 5.]]) * SK + OFF)[0]) @ [0, 1] @ [-1, 1])), hoehe=hoehe, scheitel=round(float(hi[1]), 1))
if KART:      # gemischt, damit ein vorderer Teil der Liste ein gleichmäßig dünneres Fell ergibt
    k = {q: np.concatenate([a[q] for a in KART]) for q in ('p', 'n', 'b', 'art', 'W', 'gew')}; m = len(k['b']); mi = np.random.default_rng(5).permutation(m); o = np.argsort(-k['W'], 1)[:, :4]; x = np.take_along_axis(k['W'], o, 1); x /= x.sum(1, keepdims=True); q = np.round(x * 255).astype(int); q[:, 0] += 255 - q.sum(1); uv = [np.concatenate([auf_tafel((a['g'], i), a['uv'][:, i]) for a in KART]) for i in range(3)]; kl, kh = k['p'].reshape(-1, 3).min(0), k['p'].reshape(-1, 3).max(0); n_ = k['n'] / np.maximum(np.linalg.norm(k['n'], axis=1, keepdims=True), 1e-6)
    roh = lambda a: e(np.asarray(a)[mi].T.copy()); d['karten'] = dict(n=m, lo=kl.round(4).tolist(), hi=kh.round(4).tolist(), p=roh(q16((k['p'] - kl) / (kh - kl)).reshape(m, 9)), nor=roh(q8(n_ * .5 + .5)), b=roh(q8(k['b'][:, None] / 4)), art=roh(k['art'][:, None].astype('u1')), u=roh(q16(np.concatenate(uv, 1))), g=roh(q8(k['gew'])), si=roh(o.astype('u1')), sw=roh(q.astype('u1'))); print('Büschel', m)
open(f'{ziel}/film-{NAME}.js', 'w').write('/* Von werkstatt/film erzeugt, nicht von Hand ändern. */\nexport default ' + json.dumps(d, separators=(',', ':')) + ';\n'); print(w, len(P), 'Punkte', len(T), 'Dreiecke', os.path.getsize(f'{ziel}/film-{NAME}.js') // 1024, 'kB Netz', os.path.getsize(f'{ziel}/film-{NAME}.webp') // 1024, 'kB Bild')
