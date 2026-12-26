"""Hanni: ein altes, liebevoll genähtes Häschen aus Wollfilz mit Blümchenstoff in den Ohren, gestickter Nase und Sonntagskleid; die Samtschleife trägt die Steinfarbe."""
from bau import *
FING, GLIED, DAUM = [[-2.3, 0.73, 0.72], [-0.77, 0.735, 0.84], [0.77, 0.735, 0.86], [2.3, 0.73, 0.76]], [3, 2.1, 1.7], [2.7, -.6, 1.9, 1.2, [2.4, 1.8, 1.3]]
OHRL = lambda s: [(s * 1.7, 3.6, -1.0), (s * 2.3, 7.4, -1.5), (s * 2.9, 11.2, -1.6), (s * 3.0, 14.4, -1.2)] if s < 0 else [(1.7, 3.6, -1.0), (2.7, 7.4, -1.4), (4.6, 10.4, -1.0), (7.2, 10.6, .2)]
rng = beginn('hase', SK=.98, OFF=(0, -5.2, .3), A=(2.35, .55, 2.55, 1.28), KIPP=.42, NEIG=-.20, LO=.66, LU=.52, Z0=-11.5, gelenk=(0, -7.0, -.6), ohr=[[OHRL(s)[0], OHRL(s)[1], OHRL(s)[2]] for s in (-1, 1)], kast=((-5.2, 5.2), (-5.6, 4.8)), mund=dict(y=-2.35, z=2.2, auf=.80, ecke=.75, breit=.86, lb=1.25, rinne=-1.55, dick=.07, zahnz=2.35), LS=12.0, HS=.38, FING=FING, GLIED=GLIED, DAUM=DAUM, schulter=(7.0, 12.6), kam=(66, -1.5, -5.0))
CREME, ROSA, BRAUN, GRAUB = [farbe(q) for q in ('#e3d3b8', '#d98a86', '#5a3a2a', '#bda888')]; wf = haarmat('wollfilz', .6, .7); fs = webstoff('filz', .07, .22, sheen=.6); BL = farbe('#1d5fae'); fg = lambda f, q=.8: mat('faden', Base_Color=f, Roughness=q)
def bluemchen(uv, grund='#e9c9bd', per=1.0):
    """Streublümchen auf Baumwolle"""
    c = np.tile(farbe(grund), (len(uv), 1)); q = uv / per; z = np.floor(q[:, 1]); q = np.column_stack([q[:, 0] + .5 * (z % 2), q[:, 1]]); i = np.floor(q); d = q - i - .5; h = np.sin(i[:, 0] * 12.9 + i[:, 1] * 78.2) * 43758.5; h = h - np.floor(h); d = d + np.column_stack([.12 * np.sin(h * 40), .12 * np.cos(h * 53)]); r = np.hypot(*d.T); a = np.arctan2(d[:, 1], d[:, 0]) + h * 6; bl = stufe(.03, -.03, r - .19 * (1 + .32 * np.cos(5 * a))); far = np.where((h > .5)[:, None], farbe('#a8404a'), farbe('#5a7a94')); c = misch(c, far, bl); c = misch(c, farbe('#e8b84a'), stufe(.075, .05, r)); g = np.abs(d[:, 0] - .28) + np.abs(d[:, 1] + .30) * .4; return misch(c, farbe('#6f8a56'), .8 * stufe(.10, .05, g))
if TEIL == 'glieder':
    def arm(A, w):
        P = A['p']; uv = np.column_stack([w * 1.6, P[:, 1]]); c = bluemchen(uv, per=1.15); k = P[:, 1] > -10.6; c = np.where(k[:, None], c, farbe('#efe6d2')); tuch(A, c, uv, webstoff('baumwolle', .09, .35, sheen=.15), haarmat('fu', .6, .7), 12000, .12, 'arm', 1.1, .05); naht(A, [(1.4 * math.sin(a), -10.3, 1.4 * math.cos(a)) for a in np.linspace(0, 2 * np.pi, 9)], fg('#a8404a'), .4, .24, .04)
    def hand(M, P0, q, kn):
        pol = tastballen(P0, M['n'], FING, DAUM, 1.7); c = misch(np.tile(CREME, (len(q), 1)) * (1 + .07 * rausch(P0, .9, 3))[:, None], ROSA, .75 * pol) * (.55 + .45 * stufe(.35, .95, M['ao']))[:, None]; mit_uv(objekt('hand', q, M['t'], fs, c), P0[:, [0, 2]] * .38); filz('handfilz', M, wf, int(80000 * DI), .13, np.clip(c * 1.08, 0, 1), .004, .022); fd = fg('#c4756f')
        for x, _, l in FING[:-1]: naht(M, [((x + .77) * .38, 1, 3.0 * .38), ((x + .77) * .38, 1, 5.0 * .38)], fd, .28, .2, .035)
    gliedmassen(arm, hand, 12.0, [2.0, 1.95, 1.7, 1.45, 1.25], .38, FING, GLIED, DAUM, (3.2, 2.0, 4.0), 2.2, .2, 0, .6)
def formen(f):
    f.ell((0, .6, -.6), (4.3, 4.3, 4.2)); f.ell((0, 2.2, 1.0), (2.8, 2.0, 2.4), 1.5); f.ell((0, -1.3, 3.2), (2.0, 1.7, 2.2), 1.3); f.strang([(0, 1.5, 3.4), (0, -.6, 4.9)], [.9, .8], 1.2, n=8)
    for s in (-1, 1):
        f.ell((s * .95, -1.75, 4.1), (1.15, .95, 1.25), .45); f.ell((s * 2.9, -1.6, 1.1), (2.0, 1.9, 2.1), 1.2); f.strang([(s * 1.0, 2.3 + BH + BN, 3.6), (s * 2.3, 2.6 + BH, 3.2), (s * 3.5, 2.0 + BH - BN * .7, 2.2)], [.2, .32, .2], .9, n=12)
        if ECK > .5: f.ell((s * 2.3, -1.3, 2.9), (1.2, .9, 1.1), .9)
        o = OHRL(s); f.strang(o, [1.1, 1.55, 1.45, .45], .7, n=26); i_ = [(a, b, c + .95) for a, b, c in o]; f.strang([tuple(np.array(i_[0]) * .7 + np.array(i_[1]) * .3), i_[1], i_[2], tuple(np.array(i_[2]) * .3 + np.array(i_[3]) * .7)], [.5, .98, .9, .3], .25, n=24, minus=True); f.strang([(a, b, c - 1.6) for a, b, c in o], [.6, 1.0, .95, .3], .5, n=22, minus=True)
    f.strang([(0, -2, -1), (0, -7.6, -1.0)], [2.3, 2.0], 1.2, n=8)
    if AUF: m = E['mund']; f.ell((0, m['y'] - .15 - AUF * .5, 3.0), (BR * .86 + .5, 1.0, 1.7), .8)
K, q = kopfnetz(formen, (-7.5, -8.5, -6.5), (9.5, 16.5, 8)); P, N = K['p'], K['n']; x, y, z, ax = q['x'], q['y'], q['z'], q['ax']; r1, r2 = q['r1'], q['r2']
ob = np.minimum(*[cKDTree(kurve([(a, b, c + .4) for a, b, c in OHRL(s)], 80)).query(P)[0] for s in (-1, 1)]); iy = stufe(1.12, .98, ob) * (N[:, 2] > -.15) * (y > 4.6) * stufe(4.6, 5.6, y)
C = np.tile(CREME, (len(P), 1)) * (1 + .05 * r1 + .04 * r2)[:, None]; C = misch(C, GRAUB, .55 * stufe(1.0, 4.5, y + r1) * (1 - iy)); C = misch(C, farbe('#f3e9d8'), .8 * stufe(2.6, 1.9, np.linalg.norm((P - v(0, -1.9, 4.2)) * (1, 1, .7), axis=1))); C = misch(C, ROSA, .50 * np.exp(-(np.hypot(ax - 3.1, y + 1.5) / 1.15) ** 2) * (z > .5)); bu = bluemchen(np.column_stack([x, y]) * 1.0, per=1.05); C = misch(C, bu, iy)
lage(np.eye(3) * E['SK'], E['OFF']); haut = misch(C * .93, BRAUN, np.maximum(np.maximum(q['lid'], q['schluss']), .85 * q['lippe'])); haut = misch(haut, farbe('#7c2f30'), q['innen']); haut = misch(haut, farbe('#a8565a'), stufe(.10, .03, q['mu'])); mit_uv(objekt('kopf', P, K['t'], fs, haut), np.column_stack([x, y - .3 * z]))
D = q['frei'] * (1 - .97 * iy) * stufe(.06, .14, q['mu']) * stufe(-7.6, -7, y); filz('filz', K, wf, int(230000 * DI), .30, np.clip(misch(C, C * 1.1, stufe(-.5, .5, r1)), 0, 1),   .0065, .055, D); fell('schopf', K, haarmat('schopf', .5, .6), int(5000 * DI), 1.5, np.column_stack([x * .4 - .5, 1.2 + 0 * x, .7 + 0 * x]), np.clip(C * 1.02, 0, 1), stufe(1.3, .4, np.hypot(ax, y - 4.7)) * (z > -1.8) + 1e-9, .02, .6, 8, .6, .5, .1, .2, 3, .2)
rs = fg('#c4756f'); naht(K, [(0, 5.0, 2.4), (0, 3.6, 3.8), (0, 1.6, 4.6), (0, .1, 5.2)], rs, .45, .3, .04, .34)
for s in (-1, 1): naht(K, [(s * 3.6, 3.4, 2.0), (s * 4.3, 1.2, 1.6), (s * 4.6, -1.0, 1.4), (s * 3.8, -3.0, 1.6)], rs, .5, .3, .04, 0); naht(K, [(s * 1.2, 2.55 + BH + BN, 4), (s * 2.3, 3.0 + BH, 3.6), (s * 3.4, 2.5 + BH - BN * .7, 2.8)], fg('#6b4632'), .16, .3, .055, .26, winkel=.7 * s)
nd = max(0., float(P[(ax < .5) & (np.abs(y + .7) < .4), 2].max()) - 5.42); print('Nase vor um', nd); f = Feld((-1.4, -1.8, 4), (1.4, .4, 6.4), .03); f.strang([(-.55, -.62, 5.05), (0, -.72, 5.35), (.55, -.62, 5.05)], [.30, .42, .30], .2, n=12); f.ell((0, -1.05, 5.25), (.32, .42, .3), .3); n = f.netz(40000, 1); n['p'] = n['p'] + np.array([0, 0, nd], 'f4'); nm = mat('sticknase', Base_Color='#cf6f74', Roughness=.45, Sheen_Weight=.4); objekt('nase', n['p'], n['t'], nm)
for i in range(13): a = (i - 6) / 6; loft('stich', [(a * .72, -.42 - .04 * a * a, nd + 5.32 - .22 * a * a), (a * .55, -.72, nd + 5.62 - .30 * a * a), (a * .16, -1.36 + .25 * a * a, nd + 5.48 - .1 * a * a)], [.05, .075, .04], nm, 14, 8)
f = Feld((-1.6, -5.2, 2.4), (1.6, -1.6, 6.6), .035); zy = E['mund']['y']; zz = float(P[(ax < .3) & (np.abs(y - zy) < .25), 2].max()) - .62
for s in (-1, 1): f.tu(lambda R_, s=s: np.max(np.abs(R_ - v(s * .235, zy - .30, zz)) - v(.19, .36, .05), axis=1) - .06, (s * .235 - .4, zy - 1, zz - .3), (s * .235 + .4, zy + .2, zz + .3), .02)
if AUF > .3: n = f.netz(12000, .6); objekt('zahn', n['p'], n['t'], fs, np.tile(farbe('#f4ecda'), (len(n['p']), 1)))
maulinnen('#c25a5a'); augen(('#9a6238', '#3f1e0e', '#6a3a1c'), weit=1.02, pup=.52)
B_ = []
for s in (-1, 1):
    for i in range(6): a = v(s * rng.uniform(1.0, 1.5), rng.uniform(-2.0, -1.2), 4.9); d = v(s * rng.uniform(1.6, 2.6), rng.uniform(-.4, .5), rng.uniform(-1.0, -.2)) * 1.3; u = np.linspace(0, 1, 7)[:, None]; B_.append(a + d * u + v(0, -.6, -.2) * u ** 2)
straehnen('schnurr', np.array(B_), haarmat('sch', .2, .3), np.tile(farbe('#8a6a50'), (len(B_), 1)), .02, .3); lage()
# ---------- Kleid, Spitzenkragen, Schleife ----------
NG = not (FEIN and not NAHDRAN); f = Feld((-9, -27, -8), (9, -9, 8), .15 if NG else .08); f.ell((0, -15.4, -1.2), (3.9, 3.6, 3.2)); f.ell((0, -21, -1.0), (6.6, 6, 5.6), 2.5)
for s in (-1, 1): f.ell((s * 3.2, -13.4, -1.2), (1.9, 1.8, 1.9), 1.2)
T = f.netz(90000 if NG else 220000, 1); p = T['p']; a = np.arctan2(p[:, 0], p[:, 2] + 1.2); fk = stufe(-15.8, -19, p[:, 1]); T['p'] = p + T['n'] * (.30 * fk * np.sin(a * 17 + .8 * np.sin(p[:, 1] * .7)) + .04 * rausch(p, .9, 4))[:, None].astype(F); uv = np.column_stack([a * 5.2, T['p'][:, 1]]); tuch(T, bluemchen(uv, per=1.15), uv, webstoff('baumwolle', .09, .35, sheen=.15), haarmat('fu', .6, .7), 16000, .12, 'kleid', 1.1, .05)
def spitze(u, w):
    a = 2 * np.pi * u; r = 2.2 + 3.3 * w; bog = .30 * np.abs(np.sin(a * 9)) * w ** 3; y_ = -10.6 - 1.5 * w ** 1.6 - bog + .18 * np.sin(a * 9 + 1) * w; return np.stack([r * 1.06 * np.sin(a), y_ - .3 * np.cos(a) * w, r * .92 * np.cos(a) - .9], -1)
nu, nw = 260, 26; U, W_ = np.meshgrid(np.linspace(0, 1, nu, endpoint=False), np.linspace(0, 1, nw), indexing='ij'); V = spitze(U.ravel(), W_.ravel()); sm = webstoff('spitze', .16, .9, sheen=.2); o = objekt('kragen2', V.reshape(nu, nw, 3).transpose(1, 0, 2).reshape(-1, 3), gitter(nw, nu, True), sm, np.tile(farbe('#f1e8d6'), (len(V), 1))); mit_uv(o, np.column_stack([np.tile(np.linspace(0, 26, nu), nw), np.repeat(np.linspace(0, 3, nw), nu)])); mo = o.modifiers.new('d', 'SOLIDIFY'); mo.thickness = .012
for w_ in (.62, .97): loft('kante', spitze(np.linspace(0, 1, 200), np.full(200, w_)) + [0, .04, 0], [.06] * 9 if False else np.full(200, .06), fg('#fbf3e2'), 400, 8)
sa = webstoff('samt', .05, .15, sheen=.5); f = Feld((-6, -17, 0), (6, -9, 7), .13 if NG else .06); zb = 3.2
for s in (-1, 1):
    f.strang([(s * .3, -12.0, zb + .2), (s * 1.8, -11.0, zb + .7), (s * 3.3, -10.9, zb + .4), (s * 3.5, -12.6, zb + .3), (s * 1.9, -12.9, zb + .7), (s * .3, -12.2, zb + .3)], [.42, .62, .75, .72, .6, .42], .25, n=30); f.strang([(s * .3, -12.4, zb + .1), (s * 1.1, -13.8, zb + .7), (s * 1.8, -15.6, zb + .9)], [.4, .62, .7], .2, n=16)
f.ell((0, -12.1, zb + .6), (.72, .78, .62), .15); HT = f.netz(120000, 1); pp = HT['p']; HT['p'] = pp + HT['n'] * (.05 * np.sin(pp[:, 1] * 5 + 2 * np.sin(pp[:, 0] * 1.5)) + .04 * rausch(pp, 1.5, 4))[:, None].astype(F); tuch(HT, BL, pp[:, :2], sa, haarmat('fussel', .6, .7), 14000, .10, 'schleife', 1.2, .05)
fertig(('kopf', 'filz', 'schopf', 'nase', 'stich', 'zunge', 'zahn'), {'mantel': ('kleid', 'kleidfl', 'kragen2', 'kante'), 'schal': ('schleife', 'schleifefl')})
