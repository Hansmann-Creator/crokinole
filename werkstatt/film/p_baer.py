"""Bruno: alter Mohairbär mit sichtbarer Naht, Ledernase und Cordlatzhose; das Halstuch trägt die Steinfarbe."""
from bau import *
FING, GLIED, DAUM = [[-2.55, .80, .74], [-.85, .81, .84], [.85, .81, .86], [2.55, .80, .78]], [3, 2.1, 1.7], [2.9, -.6, 1.9, 1.4, [2.5, 1.9, 1.4]]
rng = beginn('baer', SK=1.14, OFF=(0, .7, .6), A=(2.0, .8, 3.15, 1.12), KIPP=.30, NEIG=-.10, LO=.62, LU=.46, Z0=-12.5, gelenk=(0, -1.6, -.9), ohr=[[(s * 3.7, 3.3, -1.0), (s * 4.7, 4.8, -1.0), (s * 5.4, 5.9, -1.0)] for s in (-1, 1)], kast=((-5.4, 5.4), (-6.2, 5.0)), mund=dict(y=-2.55, z=2.6, auf=.92, ecke=.9, breit=1.05, lb=1.7, rinne=-1.5, dick=.09, zahnz=2.4), LS=17.6, HS=.56, FING=FING, GLIED=GLIED, DAUM=DAUM, schulter=(15.6, 26.6), kam=(74, -1.5, -5.2))
HONIG, DUNK, HELL, LEDER = [farbe(q) for q in ('#a9713a', '#7a4a22', '#d9b583', '#2a1a14')]; fm = haarmat('mohair', .38, .5, .3, .1); flm = haarmat('fussel', .6, .7)
cord = webstoff('cord', .16, .35, sheen=.6); GR = lambda uv: 1  # Rippen kommen aus der Form
def cordrippen(M, uv, n=2.6): k = np.abs(np.sin(uv[:, 0] * n)) ** .7; M['p'] = M['p'] + M['n'] * (.10 * (k - .5))[:, None].astype(F); return k
if TEIL == 'glieder':
    def arm(A, w):
        P = A['p']; mt = mat('grund', Roughness=.9); nach_farbe(mt); c = misch(np.tile(HONIG, (len(P), 1)), DUNK, .5 * stufe(-.2, .8, rausch(P, .5, 1))); objekt('arm', P, A['t'], mt, c * .75); d = np.ones(len(P)) * stufe(-19.5, -18.6, P[:, 1]); fell('armfell', A, fm, int(150000 * DI), .62, np.column_stack([rausch(P, .9, 5) * .5, -1 + 0 * P[:, 0], rausch(P, .9, 6) * .5]), c, d, .019, .5, 8, .55, .45, .05, .25, 4, .16)
        naht(A, [(0, -1.5, 2.6), (0, -8, 2.6), (0, -16.8, 2.2)], mat('faden', Base_Color='#4d2f18', Roughness=.8), .55, .3, .045, .5)
    def hand(M, P0, q, kn):
        pol = tastballen(P0, M['n'], FING, DAUM, 2.0); hm = webstoff('filzpfote', .09, .4); c = misch(np.tile(HONIG, (len(q), 1)) * (1 + .12 * rausch(P0, .9, 3))[:, None], farbe('#c59a72'), pol) * (.5 + .5 * stufe(.35, .95, M['ao']))[:, None]; mit_uv(objekt('hand', q, M['t'], hm, misch(c * .75, c, pol)), P0[:, [0, 2]] * .5); fell('handfell', M, fm, int(120000 * DI), .36, np.tile(v(0, 0, 1), (len(q), 1)), c, 1 - .98 * pol, .016, .35, 6, .45, .35, .03, .2, 9, .1)
        fd = mat('faden', Base_Color='#3a2214', Roughness=.8)
        for x, _, l in FING: loft('kralle', [(x * .56, .1 * .56, (5.7 + 6.8 * l) * .56), (x * .56, -.02, (5.7 + 6.8 * l) * .56 + .32)], [.17, .03], fd, 12, 12)
    gliedmassen(arm, hand, 17.6, [3.0, 2.9, 2.85, 2.6, 2.35], .56, FING, GLIED, DAUM, (3.7, 2.2, 4.2), 2.9, .22, 0, .5, 0)
def formen(f):
    f.ell((0, .7, -.7), (5.2, 4.7, 4.6)); f.ell((0, 2.6, 1.6), (3.3, 2.0, 2.4), 1.6); f.ell((0, -1.35, 3.6), (2.75, 2.05, 2.9), 1.3); f.ell((0, -.55, 5.3), (1.7, 1.25, 1.5), 1.0)
    for s in (-1, 1):
        f.ell((s * 3.5, -1.3, .5), (2.4, 2.5, 2.7), 1.5); f.ell((s * 1.0, -1.85, 5.0), (1.25, .95, 1.4), .6); f.strang([(s * .8, 2.35 + BH + BN, 4.1), (s * 2.0, 2.65 + BH, 3.8), (s * 3.3, 2.1 + BH - BN * .7, 2.8)], [.35, .5, .3], .9, n=12)
        if ECK > .5: f.ell((s * 2.7, -.9, 3.4), (1.2, .9, 1.1), .9)
        f.ell((s * 4.75, 4.9, -1.0), (1.75, 1.75, .85), .5, R=dreh(0, 0, -s * .3)); f.ell((s * 4.75, 4.85, -.05), (1.15, 1.15, .55), .3, R=dreh(0, 0, -s * .3), minus=True)
    f.strang([(0, -2, -1), (0, -7, -1.4)], [3.2, 3.2], 1.4, n=8)
    if AUF: m = E['mund']; f.ell((0, m['y'] - .2 - AUF * .6, 3.9), (BR + .55, 1.15, 2.1), .9)
K, q = kopfnetz(formen, (-8.4, -8, -6.5), (8.4, 8, 8.6)); P, N = K['p'], K['n']; x, y, z, ax = q['x'], q['y'], q['z'], q['ax']; r1, r2 = q['r1'], q['r2']
schn = stufe(2.9, 2.2, np.linalg.norm((P - v(0, -1.6, 5.2)) * (1, 1.15, .75), axis=1)); C = np.tile(HONIG, (len(P), 1)); C = misch(C, DUNK, .55 * stufe(-.2, .9, r1) * stufe(-1, 4, y)); C = misch(C, HELL, .9 * schn); ohr = stufe(3.3, 4.4, y) * stufe(3.0, 3.8, ax); innen_o = ohr * stufe(1.25, .95, np.hypot(ax - 4.75, y - 4.85)) * (N[:, 2] > -.2) * (z > -1.2); C = misch(C, farbe('#d8b48c'), innen_o)
na = np.linalg.norm((P - v(0, -.45, 6.6)) / (1.35, .95, 1.), axis=1); saum = stufe(.16, .06, ax) * stufe(-.2, .3, y) * (z > 0) * (na > 1)
L = .50 + .16 * r1 + .12 * r2 + .12 * stufe(2.5, 4, ax) * stufe(1, -2, y); L = L * (1 - .45 * schn) * (1 - .6 * innen_o); L = np.where(q['aug'] < 2.1, np.minimum(L, .15 + .32 * np.clip(q['aug'] - 1.2, 0, 1)), L); L = np.where(q['offen'] > -1, np.minimum(L, .13 + .3 * np.maximum(-q['offen'], 0)), L); L += .45 * stufe(1.5, 0, np.hypot(ax, y - 5.0)) * (z > -2)
D = q['frei'] * stufe(.95, 1.15, na) * stufe(-7.4, -6.6, y) * stufe(.08, .18, q['mu']) * (1 - .85 * innen_o) * (1 - .75 * saum) * (1 + .6 * schn)
KM = np.column_stack([x * .25 + .6 * rausch(P, 1.0, 11), .15 + .25 * y + .6 * rausch(P, 1., 12), -.6 + .6 * rausch(P, 1., 13)]); KM[z > 3.2] = (KM + np.column_stack([x * .5, -.5 + 0 * x, -1.2 + 0 * x]))[z > 3.2]
lage(np.eye(3) * E['SK'], E['OFF']); hm = webstoff('grund', .10, .5); haut = misch(C * .72, LEDER, np.maximum(np.maximum(q['lid'], stufe(.14, .04, q['mu'])), np.maximum(q['lippe'], q['schluss']))); haut = misch(haut, farbe('#5a2320'), q['innen']); haut = misch(haut, C * .95, innen_o); mit_uv(objekt('kopf', P, K['t'], hm, haut), np.column_stack([x, y - z * .3]))
fell('deck', K, fm, int(170000 * DI), L * 1.15, KM, C, D, .021, .52, 9, .55, .42, .05, .28, 1, .19); fell('unter', K, fm, int(110000 * DI), L * .6, KM, C * .85, D, .016, .5, 6, .3, .3, .03, .3, 2, .15); fell('wild', K, fm, int(4000 * DI), L * 1.4 + .15, KM, C * 1.1, D * (y > -4) * (q['offen'] < -.5) * (1 - schn), .014, .6, 8, 0, .4, .05, .35, 5, .16)
fd = mat('faden', Base_Color='#4d2f18', Roughness=.8); naht(K, [(0, .7, 6), (0, 2.2, 5), (0, 4.0, 3), (0, 5.3, .8)], fd, .42, .3, .05, .5)
n = Feld((-2, -2, 5), (2, 1, 8.4), .03); n.ell((0, -.35, 6.75), (1.2, .72, .62)); n.ell((0, -.75, 6.75), (.6, .6, .5), .5)
for s in (-1, 1): n.ell((s * .55, -.55, 7.2), (.22, .15, .35), .1, R=dreh(0, s * .5, s * .5), minus=True)
n = n.netz(50000, 1); nm = mat('nase', Base_Color='#2a1712', Roughness=.42, Coat_Weight=.35, Coat_Roughness=.25); relief(nm, .5, 110, 3, .004, 'voronoi'); objekt('nase', n['p'], n['t'], nm)
maulinnen(zaehne=0); augen(('#a9713c', '#54290f', '#7a4218'), weit=.98, pup=.5); lage()
# ---------- Latzhose, Fellbrust, Halstuch ----------
f = Feld((-13, -27, -10), (13, -2, 10), .10 if FEIN and not NAHDRAN else .16); f.ell((0, -12.2, -1.8), (7.4, 7.4, 5.2)); f.ell((0, -19.0, -1.2), (8.4, 8, 6.6), 3)
for s in (-1, 1): f.ell((s * 6.0, -7.9, -1.8), (3.4, 3.1, 3.2), 2)
B0 = f; T = f.netz(240000 if FEIN and not NAHDRAN else 90000, 1); p = T['p']; c = misch(np.tile(HONIG, (len(p), 1)), DUNK, .45 * stufe(-.2, .8, rausch(p, .5, 1))); gm = mat('grund2', Roughness=.9); nach_farbe(gm); objekt('koerper', p, T['t'], gm, c * .7); latz = lambda p: np.minimum(np.where(p[:, 2] > -1.0, -9.9 - .02 * p[:, 0] ** 2 - p[:, 1], -13.5 - p[:, 1]), np.where(p[:, 1] > -15.2, 4.3 - np.abs(p[:, 0]), 9))
frei = stufe(.15, -.15, latz(p)); fell('koerperfell', T, fm, int(130000 * DI * (.4 if NAHDRAN else 1)), .62, np.column_stack([p[:, 0] * .1 + .5 * rausch(p, .9, 5), -1 + 0 * p[:, 0], .5 * rausch(p, .9, 6)]), c, frei * (p[:, 1] > -22), .020, .5, 8, .55, .45, .05, .25, 3, .17)
f = Feld((-13, -27, -10), (13, -2, 10), .10 if FEIN and not NAHDRAN else .16); f.d = B0.d.copy() if B0.d.shape == f.d.shape else f.d; f.d -= .28; G_ = f.punkte((slice(None),) * 3); f.d = np.maximum(f.d, -latz(G_).reshape(f.d.shape) * .8); LZ = f.netz(260000 if FEIN and not NAHDRAN else 90000, .8); u = np.column_stack([np.arctan2(LZ['p'][:, 0], LZ['p'][:, 2] + 6) * 9, LZ['p'][:, 1]]); k = cordrippen(LZ, u, 4.2); SE = farbe('#7d5226'); tuch(LZ, np.tile(SE, (len(k), 1)) * (.62 + .5 * k)[:, None], u, cord, flm, 30000, .2, 'latz')
st = mat('steppgarn', Base_Color='#d8a860', Roughness=.7); naht(LZ, [(-3.9, -10.7, 5), (0, -10.4, 5), (3.9, -10.7, 5)], st, .4, .28, .045); naht(LZ, [(-2.6, -13.4, 6), (-2.7, -16.2, 6), (0, -16.7, 6), (2.7, -16.2, 6), (2.6, -13.4, 6)], st, .38, .27, .04); naht(LZ, [(-2.6, -13.4, 6), (0, -13.2, 6), (2.6, -13.4, 6)], st, .38, .27, .04)
le = mat('traegerstoff', Base_Color='#6c4520', Roughness=.8); me = mat('messing', Base_Color='#c89243', Metallic=1., Roughness=.3)
for s in (-1, 1):
    o, nn = auf_flaeche(T, [(s * 3.4, -11.2, 5), (s * 3.9, -9.2, 4.5), (s * 4.5, -7, 3), (s * 4.8, -5, 0), (s * 4.6, -6, -4)], .55); loft('traeger', o, [.62] * 5, le, 60, 20, .22); kugel('knopf', o[0] + nn[0] * .30 + v(0, .1, 0), (.62, .62, .2), me, 28)
tb = webstoff('tuchstoff', .11, .5, sheen=.2); BL = farbe('#1d5fae'); f = Feld((-9, -13, -10), (9, -3, 10), .08 if FEIN and not NAHDRAN else .13); f.strang([(5.3 * math.sin(a), -5.7 - .9 * math.cos(a), -1.3 + 5.0 * math.cos(a)) for a in np.linspace(0, 2 * np.pi, 26)], [1.0 + .12 * math.sin(i * 1.7) for i in range(26)], .35, n=70)
f.ell((0, -6.8, 4.5), (1.0, .85, .8), .25); [f.strang([(s * .4, -7.0, 4.5), (s * 1.7, -8.1, 5.1), (s * 2.9 - .3, -9.7, 5.5)], [.55, .95, .22], .15, n=20) for s in (-1, 1)]; HT = f.netz(120000, 1); pp = HT['p']; HT['p'] = pp + HT['n'] * (.10 * np.sin(np.arctan2(pp[:, 0], pp[:, 2]) * 9 + pp[:, 1] * 2.2 + rausch(pp, .6, 4)))[:, None].astype(F); uv = zyl(HT['p']); g_ = np.stack([(uv[:, 0] / 1.15) % 1 - .5, (uv[:, 1] / 1.15) % 1 - .5], 1); pu = stufe(.20, .14, np.hypot(*g_.T)); tuch(HT, misch(np.tile(BL, (len(pu), 1)), farbe('#e9e4d6'), pu * .92), uv, tb, flm, 9000, .2, 'halstuch')
fertig(('kopf', 'deck', 'unter', 'wild', 'nase', 'stich', 'zunge'), {'mantel': ('koerper', 'koerperfell', 'latz', 'latzfl', 'traeger', 'knopf'), 'schal': ('halstuch', 'halstuchfl')})
