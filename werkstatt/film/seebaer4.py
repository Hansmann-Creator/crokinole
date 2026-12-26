"""Spielfassung des Seebären (Puppen-Fuchs im Dufflecoat). Aufruf wie fips4.py: Umgebung TEIL voll | gesicht | glieder, MIENE. Bausteine: puppe.py"""
from puppe import *; from glieder import *
W, H, PR = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]); AUS = sys.argv[4]; DI = float(sys.argv[5]) if len(sys.argv) > 5 else 1; FEIN = DI > .3
TEIL = os.environ.get('TEIL', 'voll'); MIENE = os.environ.get('MIENE', 'ruhig'); Z = '/tmp/fg_seebaer'; os.makedirs(Z, exist_ok=True)
#        auf   Winkel Brauen hoch, innen hoch, breit
MI = dict(ruhig=(0, .45, .12, .12, 0), zielt=(0, .1, -.25, -.30, 0), jubelt=(2.0, 1.15, .50, .25, 1.75), autsch=(.7, -.25, .15, .85, 1.45), staunt=(1.7, -.1, .95, .30, 1.10), weint=(.85, -.75, .20, .95, 1.30), mault=(0, -.95, -.35, -.40, 0), zu=(0, .45, .12, .12, 0), huelle=(0, 0, 0, 0, 0))[MIENE]
AUF, ECK, BH, BN, BR = MI; ZU = MIENE == 'zu'; KW = math.atan(AUF / 6.4)
neu(); rng = np.random.default_rng(3)
AX, AY, AZ, AR = 2.25, 1.75, 2.55, 1.30; KIPP, NEIG, BREIT, LO, LU = .40, .0, .98, (.0 if ZU else .50), (.0 if ZU else .40)
SK, OFF = 1.12, (0, .6, .3)
ROST, DUNK, CREME, GRAU, SCHW = [farbe(q) for q in ('#a4501f', '#6c3014', '#dccdb4', '#a59a8c', '#33251f')]; NAV = farbe('#1e2a3d')
fm = haarmat('fell', .42, .6, .3); flm = haarmat('fussel', .6, .7); ws = webstoff('woll', .15, .7, koeper=True)
def tuch(M, col, uv, mt, fl=30000, ln=.35, name='tuch'):
    c = np.tile(col, (len(M['p']), 1)) * (1 + .10 * rausch(M['p'], .5, 5) + .10 * rausch(M['p'], 5., 6))[:, None]; mit_uv(objekt(name, M['p'], M['t'], mt, np.clip(c, 0, 1)), uv); filz(name + 'fl', M, flm, int(fl * DI), ln, c * 1.35, .007, .06)
def licht():
    flaechenlicht('haupt', (-30, 30, 40), (0, -3, 2), 3.2, 600, '#ffe9cf'); flaechenlicht('fuell', (34, 6, 52), (0, -5, 2), 10, 420, '#efeae4'); flaechenlicht('fuell', (4, -8, 50), (0, -16, 0), 8, 130, '#ffe8cc'); flaechenlicht('kante', (26, 28, -24), (0, -2, 0), 2.6, 560, '#fff0dc'); flaechenlicht('kante2', (-34, 18, -28), (0, 0, 0), 2, 260, '#ffb070'); welt('#5d5a5a', .32)
    objekt('tisch', np.array([[-60, -19.4, 30], [60, -19.4, 30], [60, -19.4, 7], [-60, -19.4, 7]]), [[0, 1, 2, 3]], mat('holz', Base_Color='#8a5c34', Roughness=.5)); bpy.context.scene.view_settings.exposure = .15
def glieder():
    LA = 18.4; from fang import fangen, ARM, HAND
    f = Feld((-5, -22, -5), (5, 5, 5), .09); f.ell((0, -.2, 0), (2.25, 2.3, 2.25)); f.strang([(0, 0, 0), (0, -5, 0), (0, -9, 0), (0, -13, 0), (0, -LA + .3, 0)], [2.2, 2.0, 1.95, 1.8, 1.68], .5, n=24); f.strang([(0, -LA + 1.9, 0), (0, -LA + .3, 0)], [1.86, 1.95], .06, n=5); f.strang([(0, -LA + 1.2, 0), (0, -LA - 3, 0)], [1.45, 1.5], .1, n=6, minus=True)
    A = f.netz(220000, 1); p = A['p']; w = np.arctan2(p[:, 0], p[:, 2]); fa = .20 * np.exp(-((p[:, 1] + 9) / 3.0) ** 2) * np.sin(p[:, 1] * 2.3 + 1.2 * np.sin(w * 2 + 1) + rausch(p, .3, 3)) + .11 * np.exp(-((p[:, 1] + 14.5) / 2) ** 2) * np.sin(p[:, 1] * 3 + 1.1 * np.sin(w * 2)) + .07 * rausch(p, .5, 9); A['p'] = p + A['n'] * fa[:, None].astype(F); tuch(A, NAV, np.column_stack([w * 1.9, p[:, 1]]), ws, 70000, .4, 'arm')
    ga = mat('garn', Base_Color='#141c2a', Roughness=.8); wi = np.linspace(0, 2 * np.pi, 80); naht(A, [(2.1 * math.sin(a), -LA + 2.1, 2.1 * math.cos(a)) for a in wi[:-1:6]] + [(0, -LA + 2.1, 2.1)], ga, .5, .3, .04)
    FING, GLIED, DAUM = [[-2.65, .82, .92], [-.9, .86, 1.04], [.9, .87, 1.08], [2.65, .82, .98]], [3, 2.1, 1.7], [3, -.6, 2, 1.25, [2.7, 2.1, 1.5]]; s = .438
    f, kn, dv = handfeld(FING, GLIED, DAUM, (3.3, 1.8, 4.2), 2.3, .16, .06); M = f.netz(190000, 1); q = M['p'] * s; pickle.dump(dict(p=q, w=handgewicht(M['p'], kn, dv, DAUM[3])), open(Z + '/handgewicht.pkl', 'wb')); M['p'] = q; P0 = q / s
    unter = stufe(-.2, -.5, M['n'][:, 1]); pol = np.zeros(len(q))
    for o, r_ in [((0, -1.6, 3.0), 1.8)] + [((x, -.75, 5.7 + l * 5.9), .72) for x, _, l in FING] + [((3 + math.sin(AB) * 5.2, -1.3, 2 + math.cos(AB) * 5.2), .85)]: pol = np.maximum(pol, stufe(r_ + .35, r_ - .15, np.linalg.norm((P0 - v(*o)) * (1, .6, 1), axis=1)))
    pol *= unter; hm = mat('hh', Roughness=.65); nach_farbe(hm); c = misch(np.tile(SCHW * 1.32, (len(q), 1)) * (1 + .15 * rausch(P0, .9, 3))[:, None], farbe('#8a5f50'), pol) * (.42 + .58 * stufe(.35, .95, M['ao']))[:, None]; objekt('hand', q, M['t'], hm, misch(c * .7, c, pol)); fell('handfell', M, fm, int(150000 * DI), .27, np.tile(v(0, 0, 1), (len(q), 1)), c, 1 - .97 * pol, .012, .22, 5, .45, .3, .03, .13, 9)
    licht(); kamera((0, -1.5, 82), (0, -6, 6), 74, 1.1, (0, 1, 5)); B0 = [o for o in bpy.context.scene.objects if o.type in ('MESH', 'CURVES')]; hd = [o for o in B0 if o.name.startswith('hand')]; ar = [o for o in B0 if o.name.startswith(('arm', 'stich'))]
    for o in hd: o.hide_render = True
    fangen(Z + '/arm', W, H, PR, {'arm': dict(teile=('arm', 'armfl', 'stich'), stellungen=ARM((0, 3, 5)))}, 1.0)
    for o in hd: o.hide_render = False
    for o in ar: o.hide_render = True
    bpy.context.scene.camera.data.lens *= 1.5; fangen(Z + '/hand', W, H, PR, {'hand': dict(teile=('hand', 'handfell'), stellungen=HAND((0, -4, 8)))}, 1.0)
if TEIL == 'glieder': glieder(); sys.exit()
# ---------- Kopf ----------
def lidfeld(P, s, auf, ab, breit=BREIT, neig=NEIG):      # genau die Lidkante, die filmfigur.js zeichnet
    q = P - v(s * AX, AY, AZ); a = KIPP * s; x = q[:, 0] * math.cos(a) - q[:, 2] * math.sin(a); z = q[:, 0] * math.sin(a) + q[:, 2] * math.cos(a); u = np.arctan2(x, z) * s; w = np.arctan2(q[:, 1], np.hypot(x, z)) - neig * u; b = np.clip(1 - (np.abs(u - .02) / breit) ** 2.3, -.6, 1); return np.where(z > 0, np.minimum(auf * np.sign(b) * np.abs(b) ** .8 - w, w + ab * np.sign(b) * np.abs(b) ** .8), -1) * AR
kg = lambda y, z: (0, -1.6 + (y + 1.6) * math.cos(KW) - (z - 1.6) * math.sin(KW), 1.6 + (z - 1.6) * math.cos(KW) + (y + 1.6) * math.sin(KW))
MUND = [(2.25, -1.45 + ECK, 3.1), (1.8, -1.85 + ECK * .45, 4.5), (1.25, -1.95 + ECK * .1, 6.4), (.8, -1.9, 8.2), (.05, -1.62, 9.75)]
def maul(P):
    """> 0 im offenen Mund, von vorn gesehen ein Bogen unter der Schnauze"""
    x, y, z = P.T; q = np.clip(1 - (x / BR) ** 2, 0, 1); ob = -1.95 + (.10 + .30 * ECK) * (x / BR) ** 2; un = ob - (AUF * 1.05) * q ** .55; return np.minimum(np.minimum(ob - y, y - un), np.minimum(z - 1.8, (BR - np.abs(x)) * .8))
h = .07 if FEIN else .11
if TEIL == 'gesicht': h = .08
if MIENE == 'huelle': h = .09
f = Feld((-9, -9, -7), (9, 13, 12.5), h)
f.ell((0, 1.9, -1), (4.2, 3.7, 4.3)); f.ell((0, 3.0, 1.0), (2.9, 1.9, 2.4), 1.5); f.strang([(0, .7, 2.4), (0, -.2, 5.2), (0, -.75, 7.9), (0, -.95, 9.6)], [2.6, 1.62, 1.12, .86], 1.5, n=16)
for s in (-1, 1):
    f.ell((s * .52, -1.25, 8.2), (.75, .72, 1.5), .5); f.ell((s * 1.15, -1.05, 5.4), (1.1, .95, 2.1), .9); f.ell((s * 3.0, -.4, -.2), (2.3, 2.3, 2.6), 1.4); f.strang([(s * .7, 2.9 + BH + BN, 3.6), (s * 2.1, 3.35 + BH, 3.2), (s * 3.5, 2.7 + BH - BN * .7, 2.0)], [.35, .5, .3], .9, n=12)
    if ECK > .5: f.ell((s * 2.6, -.7, 3.0), (1.3, .9, 1.2), .9)
f.strang([kg(-1.7, 1.5), kg(-2.35, 5.2), kg(-2.35, 8.3)], [1.9, 1.0, .6], .5, n=12); f.strang([(0, -2, -1), (0, -6, -1.5), (0, -8, -1.6)], [3.0, 2.7, 2.8], 1.6, n=10)
if AUF: f.ell((0, -2.1 - AUF * .62, 3.4), (BR + .55, 1.25, 2.4), 1.0); f.tu(lambda P: -maul(P), (-3, -6, 1.8), (3, 0, 11), .12, True)
elif MIENE != 'huelle':
    for s in (-1, 1): f.strang([(s * a, b, c) for a, b, c in MUND], [.05, .11, .12, .1, .07], .12, n=20, minus=True)
OHR = lambda s: [(s * 2.5, 4.3, -1.2), (s * 3.5, 7.2, -1.5), (s * 4.35, 9.6 - .5 * (s < 0), -1.7), (s * 4.75, 11.3 - 1.3 * (s < 0), -1.9)]
for s in (-1, 1): f.strang(OHR(s), [2.0, 1.75, 1.0, .2], .9, n=20); f.strang([(s * 2.6, 4.9, .7), (s * 3.45, 7.2, .1), (s * 4.25, 9.4 - .5 * (s < 0), -.75)], [1.35, 1.35, .55], .3, n=18, minus=True)
f.ell((-5.55, 8.3, -1.4), (.75, .45, 1.6), .1, minus=True)
for s in (-1, 1): c = (s * AX, AY, AZ); f.ell(c, (AR + .24,) * 3, .5)
for s in (-1, 1): c = (s * AX, AY, AZ); f.ell(c, (AR + .02,) * 3, 0, minus=True); f.tu(lambda P, s=s: -lidfeld(P, s, LO, LU), np.asarray(c) - AR - .5, np.asarray(c) + AR + .8, .06, True)
if MIENE == 'huelle': K = f.netz(200000, .9); pickle.dump(K, open(Z + '/huelle.pkl', 'wb')); sys.exit()
K = f.netz(420000 if FEIN else 130000, .8); P, N = K['p'], K['n']; x, y, z = P.T; ax = np.abs(x); S = np.sign(x); Pm = np.column_stack([ax, y, z]); ma_ = lidfeld(Pm, 1, LO, LU); aug = np.linalg.norm(Pm - v(AX, AY, AZ), axis=1); ma_ = np.where(aug < AR + .8, ma_, -9.); r1 = rausch(P, .6, 1); r2 = rausch(P, 1.9, 2)
offen = maul(P) if AUF else np.full(len(P), -9.); lippe = stufe(-.14, -.04, offen); innen = stufe(-.03, .03, offen)
C = np.tile(ROST, (len(P), 1)); C = misch(C, DUNK, .6 * stufe(-.2, .9, r1) * stufe(1, 4, y)); C = misch(C, farbe('#c98a55'), stufe(3.6, 5.4, ax) * stufe(4, 1, y) * .5)
C = misch(C, CREME, stufe(.4, -.5, y - (-1.0 + .45 * np.clip(ax - 1, 0, 2.4) - .12 * np.clip(z - 4, 0, 6)) + .5 * r1) * stufe(-5, -1, z)); C = misch(C, GRAU, .75 * stufe(5.0, 8.5, z + r1)); C = misch(C, GRAU * 1.08, .72 * stufe(1.4, .3, np.hypot((ax - 2.1) / 1.5, (y - 3.5 - BH - BN * (2.1 - ax) * .7) / .7)) * (z > 0))
tr = stufe(1.0, .2, np.abs(ax - 1.0 - .13 * (6.5 - z)) / .42) * stufe(2.4, 4, z) * stufe(7.6, 6, z) * (y > -1.2); C = misch(C, SCHW, .34 * tr)
ohrh = stufe(4.6, 6.2, y - .1 * ax) * (ax > 1.3); vorn = stufe(.1, .6, N[:, 2]) * ohrh; C = misch(C, SCHW, stufe(7.6, 9.6, y + r1 * .8) * (1 - .8 * vorn) * .92); C = misch(C, farbe('#cbb79b'), vorn * .9)
lid = stufe(-.30, -.12, ma_) * (aug < AR + .6) * (z > 1.5); lid = lid * (0 if ZU else 1)
if ZU: C = misch(C, SCHW, stufe(-.10, -.03, ma_) * (aug < AR + .6) * (z > 1.5))
KM = np.column_stack([x * .30, .45 + .2 * y, -1.5 + 0 * x]); b1 = (stufe(2.4, 4.4, ax) * stufe(2.4, .4, y))[:, None]; KM = KM * (1 - b1) + b1 * np.column_stack([S * .9, -1.0 + 0 * x, -.5 + 0 * x]); hk = stufe(-2.6, -4.4, y)[:, None] * (z < 3)[:, None]; KM = KM * (1 - hk) + hk * np.column_stack([x * .16, -1 + 0 * x, .25 + 0 * x]); o_ = ohrh[:, None]; KM = KM * (1 - o_) + o_ * np.column_stack([S * (.4 - .9 * vorn), 1.2 + 0 * x, -.1 + 0 * x]); KM = KM + .35 * np.column_stack([rausch(P, 1.1, 11), rausch(P, 1.1, 12), rausch(P, 1.1, 13)])
nas = np.hypot(np.hypot(x / 1.1, (y + .55) / .8), (z - 9.9) / .9); mu = cKDTree(np.concatenate([kurve([(s * a, b, c) for a, b, c in MUND], 80) for s in (-1, 1)])).query(P)[0] if not AUF else np.full(len(P), 9.)
L = 1.05 + .4 * r1 + .3 * r2; L = L + (.24 - L) * stufe(2.6, 5, z); L = L + 1.6 * b1[:, 0] * stufe(1.8, -.8, y) + .5 * hk[:, 0]; L = L * (1 - ohrh) + ohrh * (.42 + 1.15 * vorn * stufe(9, 5, y)); L = np.where(aug < AR + 1.0, np.minimum(L, .16 + .4 * np.clip(aug - AR - .2, 0, 1)), L); L += 1.0 * stufe(1.6, 0, np.hypot(ax, y - 5.3)) * (z > -2); L += .55 * stufe(1.1, .3, np.hypot((ax - 2.3) / 1.4, (y - 3.55 - BH - BN * (2.1 - ax) * .7) / .55)) * (z > 0); L = np.where(offen > -1.2, np.minimum(L, .14 + .35 * np.maximum(-offen, 0)), L)
D = (np.ones(len(P)) if ZU else stufe(-.16, -.30, ma_ * (z > 1.5) - 9 * (z <= 1.5))) * stufe(1.0, 1.3, nas) * stufe(-7.9, -7, y) * stufe(.09, .2, mu) * stufe(-.05, -.14, offen) * (1 + 1.3 * stufe(3, 6, z)); D = np.where(aug < AR + .05, 0, D)
lage(np.eye(3) * SK, OFF); hm = mat('leder', Roughness=.5, Subsurface_Weight=.1, Subsurface_Scale=.02); nach_farbe(hm); haut = misch(C * .75, farbe('#2b1b17'), np.maximum(np.maximum(lid, stufe(.16, .05, mu)), lippe)); haut = misch(haut, farbe('#4a1a1a'), innen); objekt('kopf', P, K['t'], hm, haut)
fell('deck', K, fm, int(150000 * DI), L * 1.1, KM, C, D, .023, .34 + .12 * b1[:, 0], 7, 1.0, .5, .06, .17, 1, .06); fell('unter', K, fm, int(170000 * DI), L * .55, KM, C * .9, D, .013, .45, 5, .4, .3, .04, .22, 2, .08); fell('wild', K, fm, int(5000 * DI), L * 1.35 + .2, KM, C * 1.1, D * (1 - lid) * (1 - .9 * hk[:, 0]) * (offen < -.5), .016, .5, 7, 0, .4, .1, .3, 5, .08)
n = Feld((-1.8, -2, 8), (1.8, 1, 11.6), .03); n.ell((0, -.5, 10.15), (.92, .66, .66)); n.ell((0, -1.0, 10.1), (.42, .5, .45), .35)
for s in (-1, 1): n.ell((s * .45, -.62, 10.6), (.22, .15, .4), .1, R=dreh(0, s * .5, s * .5), minus=True)
n = n.netz(50000, 1); nm = mat('nase', Base_Color='#201615', Roughness=.38, Coat_Weight=.35, Coat_Roughness=.2); relief(nm, .55, 130, 3, .004, 'voronoi'); objekt('nase', n['p'], n['t'], nm)
if AUF:
    za = mat('zahn', Base_Color='#e9dcc0', Roughness=.35, Subsurface_Weight=.3, Subsurface_Scale=.01); f = Feld((-3, -7, 0), (3, 0, 9.5), .06); f.ell((-.26, -1.95 - AUF * .80, 4.4), (.72, .42, 1.9)); f.ell((.26, -1.95 - AUF * .80, 4.4), (.72, .42, 1.9), .25); q = f.netz(30000, 1); objekt('zunge', q['p'], q['t'], mat('zunge', Base_Color='#b9504c', Roughness=.45, Subsurface_Weight=.5, Subsurface_Scale=.03))
    if MIENE == 'jubelt':
        for s in (-1, 1): loft('zahn', [(s * .78, -1.75, 8.0), (s * .80, -1.95, 8.05), (s * .77, -2.12, 8.0)], [.13, .10, .03], za, 16, 14)
for s in (-1, 1): c = np.array([s * AX, AY, AZ]); auge(c, AR, v(0, 1.35, 62) - c, ('#c98a35', '#6a3510', '#94501a'), 'auge%d' % s, weit=.86, pup=.44, seed=s + 3)
B_ = []
for s in (-1, 1):
    for i in range(8): a = v(s * rng.uniform(.8, 1.15), rng.uniform(-1.5, -.9), rng.uniform(6.8, 8.8)); d = v(s * rng.uniform(1.4, 2.2), rng.uniform(-.5, .4), rng.uniform(-.9, .1)) * rng.uniform(1.2, 2); u = np.linspace(0, 1, 7)[:, None]; B_.append(a + d * u + v(0, -.9, -.2) * u ** 2)
straehnen('schnurr', np.array(B_), haarmat('sch', .2, .3), np.tile(farbe('#d8d0c4'), (len(B_), 1)), .016, .15); lage()
# ---------- Mantel ----------
G_ = TEIL == 'gesicht'
f = Feld((-10, -26, -9), (10, -4, 9), .09 if FEIN and not G_ else .15); f.ell((0, -13, -1.6), (4.9, 6, 3.9)); f.ell((0, -20, -1.6), (6.0, 7, 5), 2.5)
for s in (-1, 1): f.ell((s * 4.2, -9.9, -1.7), (2.4, 2.1, 2.4), 1.5)
T = f.netz(260000 if FEIN and not G_ else 90000, 1); p = T['p']; T['p'] = p + T['n'] * (.10 * np.sin(p[:, 1] * 1.4 + 1.6 * np.sin(p[:, 0] * .5)) * np.clip((-p[:, 1] - 9) / 6, 0, 1))[:, None].astype(F); T['p'] = T['p'] + T['n'] * (.24 * stufe(.75, .8, T['p'][:, 0]) * stufe(5.2, 3.0, T['p'][:, 0]) * (T['p'][:, 2] > 0))[:, None].astype(F); tuch(T, NAV, zyl(T['p']), ws, 60000, name='mantel')
naht(T, [(1.35, -8, 3), (1.4, -13, 4), (1.4, -19, 5)], mat('faden', Base_Color='#1c2632', Roughness=.8), .42, .28, .035)
f = Feld((-9, -14, -10), (9, -4, 8), .08 if FEIN and not G_ else .14); f.strang([(4.3 * math.sin(a), -8.3 - .9 * math.cos(a), -1.5 + 3.7 * math.cos(a)) for a in np.linspace(.42, 2 * np.pi - .42, 24)], [.85] * 24, .3, n=60); f.ell((0, -8.2, -6.2), (4.4, 1.9, 2.2), 1.2); KR = f.netz(120000, 1); tuch(KR, NAV * 1.06, zyl(KR['p']), ws, 26000, name='kragen2')
hol = mat('knebel', Base_Color='#b98d56', Roughness=.45, Coat_Weight=.2); relief(hol, .4, 30, 6, .01); kord = mat('kordel', Base_Color='#c9b48c', Roughness=.9); led = mat('leder2', Base_Color='#4a2c1a', Roughness=.55); relief(led, .4, 90, 4, .006, 'voronoi')
for yy in (-10.6, -13.7, -16.8):
    (a, b), nn = auf_flaeche(T, [(-1.0, yy, 5), (2.8, yy, 5)], .16); m_ = (a + b) / 2 + v(0, 0, .28); seil([a, a * .5 + m_ * .5 + v(0, .28, .15), m_ + v(.1, .1, .22), a * .5 + m_ * .5 + v(0, -.28, .15), a + v(0, -.15, 0)], .13, kord); seil([b, m_ + v(.5, 0, .1)], .13, kord, 50); loft('knebel', [m_ + v(-.05, -1.0, .1), m_ + v(0, -.5, .16), m_ + v(0, .5, .16), m_ + v(.05, 1.0, .1)], [.12, .30, .30, .12], hol, 40, 24)
    for q in (a, b): kugel('flicken', q - v(0, 0, .05), (.62, .55, .14), led, 24)
# ---------- Schal: senfgelb, zwei Streifen in der Steinfarbe (blau gerechnet, das Spiel färbt um) ----------
gm = garn(); SENF, BLAU = farbe('#b98a35'), farbe('#1d5fae'); streif = lambda u, w: np.where((np.abs(w - .40) < .115)[:, None], BLAU, SENF * (1 + .12 * np.sin(u * 60)[:, None])); alle = []
def ring(cy, R0, b, neig, ve):
    def fl(u, w): a = 2 * np.pi * u + ve; ph = (w - .5) * 2.6; rr = R0 + b * np.cos(ph) * .75 + .15 * np.sin(4 * a); return np.stack([rr * 1.05 * np.cos(a), cy + b * 1.2 * np.sin(ph) + neig * np.sin(a) + .3 * np.sin(3 * a + ve), rr * np.sin(a) - 1.4], -1), np.stack([np.cos(ph) * np.cos(a), np.sin(ph), np.cos(ph) * np.sin(a)], -1)
    return fl
for cy, R0, b, ne, ve in [(-6.8, 3.9, 1.4, -.35, 0), (-5.5, 3.5, 1.2, .4, 2)]:
    fl = ring(cy, R0, b, ne, ve); alle.append(maschen('schal', fl, 46, 9, gm, streif, True, .2, .22)); U, V_ = np.meshgrid(np.linspace(0, 1, 140, endpoint=False), np.linspace(0, 1, 20), indexing='ij'); o, nn = fl(U.ravel(), V_.ravel()); objekt('schalkern', (o - nn * .2).reshape(140, 20, 3).transpose(1, 0, 2).reshape(-1, 3), gitter(20, 140, True), mat('kern', Base_Color='#6e4f1e', Roughness=.95))
flusen('flusen', np.concatenate(alle), haarmat('flaum', .5, .6), int(26000 * DI), '#d3a552', .5, .006)
licht(); kamera((0, -1.5, 82), (0, -4.2, 0), 74, 1.1, (0, 1, 5))
if os.environ.get('PROBE'): EXP_ = 0; import studio; studio.EXP = None; NAH = os.environ['PROBE'] == 'nah'; bpy.context.scene.camera.data.lens *= 1.45 if NAH else 1; bpy.context.scene.camera.rotation_euler.x += .055 if NAH else 0; bild(AUS, W, H, PR, .15); sys.exit()
from fang import *
KOPF_, MANT = ('kopf', 'deck', 'unter', 'wild', 'nase', 'zahn', 'zunge'), ('mantel', 'mantelfl', 'kragen2', 'kragen2fl', 'stich', 'seil', 'knebel', 'flicken')
if TEIL == 'gesicht': fangen(f'{Z}/m_{MIENE}', W, H, PR, {'gesicht': dict(teile=KOPF_, stellungen=DREI[:1], kasten=((-6.2, 6.2), (-7.6, 7.4), (4., 4.)))}); sys.exit()
fangen(f'{Z}/voll', W, H, PR, {'kopf': dict(teile=KOPF_, stellungen=DREI), 'mantel': dict(teile=MANT, stellungen=DREI), 'schal': dict(teile=('schal', 'schalkern', 'flusen'), stellungen=DREI)}, .93, .8)
