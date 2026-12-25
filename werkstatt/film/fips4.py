"""Spielfassung von Fips: aufrechte Haltung, Arme und Hände getrennt, sieben Gesichter (Umgebung MIENE), TEIL voll | gesicht | glieder. Fips, neu: ein langer, dünner Halbstarker von Fuchs. Riesenohren, eins mit Kerbe, ein schiefes Grinsen und Opas viel zu langer Schal."""
from studio import *
W, H, PR = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]); AUS = sys.argv[4]; DICHT = float(sys.argv[5]) if len(sys.argv) > 5 else 1; NUR = sys.argv[6] if len(sys.argv) > 6 else ''
TEIL = os.environ.get('TEIL', 'voll'); MIENE = os.environ.get('MIENE', 'ruhig')
#        auf  Winkel schief hinten spalt  Brauen hoch, innen hoch
MI = dict(ruhig=(0, 2.05, .16, 3.05, .20, 0, 0), zielt=(0, 1.0, .55, 3.4, .14, -.35, -.30), jubelt=(2.5, 2.3, .05, 2.9, .2, .45, .05), autsch=(.75, .15, 0, 3.0, .25, .15, .42), staunt=(2.1, .6, 0, 5.0, .3, .85, .08), weint=(1.1, -.9, 0, 3.6, .2, .1, .50), mault=(0, -1.5, .1, 3.5, .16, -.5, -.36), zu=(0, 2.05, .16, 3.05, .20, 0, 0), huelle=(0, 0, 0, 0, 0, 0, 0))[MIENE]
AUF, ECK, SCHIEF, HINT, SPALT, BH, BN = MI; BR = dict(staunt=1.55, jubelt=2.75, autsch=2.75, weint=2.3).get(MIENE, 2.5); ZU = MIENE == 'zu'; KW = math.atan(AUF / 5.2); LO, LR, LA = (0., 0., 0.) if ZU else (.60, .46, .40)
neu(); rng = np.random.default_rng(5)
AX, AY, AZ, AR = 2.42, 1.35, 2.5, 2.42                               # Augen
NETZ = 420000 if DICHT > .25 else 110000; HK = .075 if DICHT > .25 else .13
def lidfeld(P, s, auf, ab, breit=.98, neig=.12):
    q = P - v(s * AX, AY, AZ); a = .2 * s; x = q[:, 0] * math.cos(a) - q[:, 2] * math.sin(a); z = q[:, 0] * math.sin(a) + q[:, 2] * math.cos(a); u = np.arctan2(x, z) * s; w = np.arctan2(q[:, 1], np.hypot(x, z)) - neig * u
    b = np.clip(1 - (np.abs(u - .02) / breit) ** 2.3, -.6, 1); o = np.minimum(auf * np.sign(b) * np.abs(b) ** .8 - w, w + ab * np.sign(b) * np.abs(b) ** .8); return np.where(z > 0, o, -1) * AR
def maul(P):
    """> 0 im offenen Mund: hinten der Winkel, nach vorn weiter; rechts zieht das Grinsen höher"""
    x, y, z = P.T; zc = HINT - .5 * (x > 0) * np.clip(x, 0, 1) * (SCHIEF > .1); t = np.clip((z - zc) / 5.2, 0, 1.2); oben = -2.40 + (ECK + SCHIEF * x) * (1 - np.minimum(t, 1)) ** 2 + .16 * np.exp(-(x / .5) ** 2) * (t > .7); w = SPALT + .10 * np.sin(np.minimum(t, 1) * 3.1); sp = np.minimum(np.minimum(oben - y, y - oben + w), (z - zc) * .8)
    if AUF: q = np.clip(1 - (x / BR) ** 2, 0, 1); ob = -2.42 + (.30 + .33 * ECK) * (x / BR) ** 2; sp = np.maximum(sp, np.minimum(np.minimum(ob - y, y - ob + AUF * q ** .55), np.minimum(z - 1.6, (BR - np.abs(x)) * .8)))
    return sp
def kopffeld(h):
    f = Feld((-10, -8.5, -7), (10, 15, 12), h)
    f.ell((0, 1.5, -.7), (5.0, 4.7, 4.8)); f.ell((0, 3.0, .4), (4.1, 3.0, 3.9), 1.5)
    for s in (-1, 1):
        f.strang([(s * 2.6, -1.0, .9), (s * 4.9, -1.5, .2), (s * 7.3, -2.3, -1.2)], [2.7, 2.05, .35], 2.0, n=14); f.strang([(s * 3.0, -2.4, .8), (s * 4.5, -3.5, .1), (s * 6.0, -4.9, -.7)], [1.8, 1.25, .25], 1.4, n=12)       # Backenbart in zwei Spitzen
        f.strang([(s * .9, 3.75 + .25 * (s < 0) + BH + BN * .9, 3.7), (s * 2.3, 4.35 + .55 * (s < 0) + BH, 3.3), (s * 3.9, 3.7 + .55 * (s < 0) + BH - BN * .9, 1.9)], [.3, .5, .25], 1.6, n=14)       # Brauenwulst
        f.ell((s * 2.7, -1.05, 3.4), (1.6, 1.0, 1.2), 1.1)                                             # Lachbacke, schiebt das Unterlid hoch
    f.strang([(0, .35, 3.3), (0, -.55, 5.4), (0, -1.05, 7.4), (0, -1.0, 8.9)], [2.5, 1.7, 1.25, .8], 1.6, n=16)       # Fang mit kleiner Stupsnase
    for s in (-1, 1): f.ell((s * .78, -1.72, 7.5), (1.02, .86, 1.6), .7); f.ell((s * 1.55, -1.45, 5.2), (1.35, 1.1, 1.9), 1.2)
    kg = lambda y, z: (0, -2.5 + (y + 2.5) * math.cos(KW) - (z - 1.4) * math.sin(KW), 1.4 + (z - 1.4) * math.cos(KW) + (y + 2.5) * math.sin(KW)); f.strang([kg(-3.3, 1.8), kg(-3.42, 4.6), kg(-3.28, 6.7)], [2.0, 1.25, .80], 1.0, n=14); AUF and (f.ell((0, -2.6 - AUF * .8, 3.3), (BR + .75, 1.45, 2.7), 1.1), f.ell((0, -2.9 - AUF * .95, 4.6), (1.5, .9, 1.7), .9))                 # Unterkiefer
    f.strang([(0, -2.5, -.4), (0, -5, -1.5), (0, -9, -2.5)], [3.4, 3.0, 3.0], 2, n=10)
    if MIENE != 'huelle': f.tu(lambda P: -maul(P), (-4, -7, 2.0), (4, 0, 10), .16, True)
    for s in (-1, 1):       # Ohren: hohe Tüten; die linke Spitze knickt um
        a, b, c, d = (s * 3.0, 4.2, -.8), (s * 4.7, 8.2, -1.0), (s * 6.0, 11.2, -1.2), ((6.7, 13.9, -1.4) if s > 0 else (-8.0, 12.3, .6))
        f.strang([a, b, c, d], [2.5, 2.15, 1.25, .22], 1.0, n=24); f.strang([(s * 3.05, 4.6, 1.75), (s * 4.6, 8.2, 1.15), (s * 5.85, 11.0, .1), (d[0] * .985, d[1] - .4, d[2] + .75)], [1.8, 1.72, .8, .08], .4, n=24, minus=True)
    for s in (-1, 1): f.ell((s * AX, AY, AZ), (AR + .30,) * 3, .7)
    for s in (-1, 1): f.ell((s * AX, AY, AZ), (AR + .015,) * 3, 0, minus=True); f.tu(lambda P, s=s: -lidfeld(P, s, LO if s < 0 else LR, LA, 1.06, .08), (s * AX - 2.8, AY - 2.8, AZ - .2), (s * AX + 2.8, AY + 2.8, AZ + 3.4), .10, True)
    return f
t0 = time.time(); 
if TEIL == 'glieder': from spiel.fipsglieder import *; sys.exit()
if TEIL == 'gesicht': HK, NETZ = .085, 330000
if MIENE == 'huelle': K = kopffeld(.09).netz(200000, .9); pickle.dump(K, open('/tmp/fg_fips/huelle.pkl', 'wb')); sys.exit()
K = kopffeld(HK).netz(NETZ, .9); P, N = K['p'], K['n']; print('Kopf', len(P), round(time.time() - t0))
x, y, z = P.T; ax = np.abs(x); S = np.sign(x)
ORANGE, TIEF, CREME, SCHW = farbe('#e2661a'), farbe('#b5440f'), farbe('#fbeedb'), farbe('#2e1b17')
r1 = rausch(P, .5, 1) * .5; r2 = rausch(P, 1.6, 2) * .3; mu = maul(P); au = np.linalg.norm(np.column_stack([ax, y, z]) - v(AX, AY, AZ), axis=1); li = np.where(x < 0, lidfeld(P, -1, LO, LA, 1.06, .08), lidfeld(P, 1, LR, LA, 1.06, .08)); rand = np.where((au < AR + .75) & (z > AZ - .8), li, -9.) + .03 * r2
def male():
    c = np.tile(ORANGE, (len(P), 1)); c = misch(c, TIEF, .55 * stufe(2.5, 6, y - .2 * ax + r1)); c = misch(c, farbe('#f07f2a'), stufe(3.4, 5, z) * stufe(1.2, .2, ax))
    grenze = -1.35 + .20 * np.clip(z - 4, -3, 3) * -.4 + .62 * np.clip(ax - 1.0, 0, 2.6) - .95 * np.clip(ax - 3.9, 0, 4); c = misch(c, CREME, stufe(.35, -.35, y - grenze + r2 * .7) * stufe(-4, -1, z + ax * .3))
    br = stufe(.05, -.08, np.abs(y - (3.72 + .35 * (x < 0) + BH + BN * (2.5 - ax) * .75 + .75 * np.sin((ax - .9) * .95) - .30 * (ax - .9))) - .52 * np.sqrt(np.clip((4.4 - ax) / 3.2, 0, 1))) * stufe(.95, 1.35, ax) * (z > -.5); c = misch(c, farbe('#4a170a'), br * .97)
    c = misch(c, SCHW, stufe(-.19, -.09, rand + .10 * (y > AY)) * .95)
    o = stufe(10.0, 11.6, y + r1 * 1.0 + r2); c = misch(c, SCHW, o * .96); vorn = stufe(.2, .7, N[:, 2]) * stufe(4.9, 6.2, y) * (z > -2.5) * (ax > 2.4); c = misch(c, farbe('#f3d3b6'), vorn * stufe(11.8, 10.6, y) * .95)
    return c, vorn
C, OHR = male(); nase = np.hypot(np.hypot(x / 1.15, (y + .55) / .85), (z - 9.35) / 1.0)
kamm = np.column_stack([x * .34, y * .22 + .45, -np.ones(len(P)) * 1.6]); ba = (stufe(2.8, 4.6, ax) * stufe(2.2, .2, y) * stufe(-5, -2, z))[:, None]; kamm = kamm * (1 - ba) + ba * np.column_stack([S * 1.1, -.85 + 0 * x, -.55 + 0 * x]); hk = (stufe(-4.2, -5.6, y) * stufe(4.5, 3.5, ax))[:, None]; kamm = kamm * (1 - hk) + hk * np.column_stack([x * .1, -1 + 0 * x, .25 + 0 * x])
oh = stufe(4.6, 6.0, y - .1 * ax)[:, None] * (ax > 1.6)[:, None]; kamm = kamm * (1 - oh) + oh * np.column_stack([S * (.45 - .9 * OHR), 1.2 + 0 * x, -.2 + 0 * x])
L = np.full(len(P), .8); L = misch(L[:, None], np.full((len(P), 1), .22), stufe(3.4, 6.3, z))[:, 0]; L += 1.7 * ba[:, 0] * stufe(1.6, -1.2, y); L += 1.0 * hk[:, 0]; L = np.where(au < AR + 1.1, np.minimum(L, .17 + .45 * np.clip(au - AR - .3, 0, 1)), L); L = L * (1 - oh[:, 0]) + oh[:, 0] * (.36 + 1.7 * OHR * stufe(10, 5.6, y)); L += 1.9 * stufe(1.3, 0, np.hypot(ax * .8, y - 5.9)) * stufe(-1.5, .5, z)
D = stufe(-.06, -.16, rand) * stufe(AR + .02, AR + .10, au); D *= stufe(1.02, 1.3, nase); D *= stufe(-8.5, -7.5, y); D *= stufe(-.06, -.14, mu + .02 * r2); L = np.where(mu > -1.0, np.minimum(L, .12 + .4 * np.maximum(-mu, 0)), L); D = D * (1 + 1.5 * stufe(3.5, 6, z)); innen = stufe(-.03, .02, mu); lippe = stufe(-.13, -.04, mu)
kg_ = lambda y, z: (0, -2.5 + (y + 2.5) * math.cos(KW) - (z - 1.4) * math.sin(KW), 1.4 + (z - 1.4) * math.cos(KW) + (y + 2.5) * math.sin(KW))
def kopf():
    hm = mat('haut', Roughness=.42, Subsurface_Weight=.25, Subsurface_Scale=.03); nach_farbe(hm); haut = C * .7; haut = misch(haut, farbe('#241012'), lippe); haut = misch(haut, farbe('#2a0d0f'), innen); objekt('kopf', P, K['t'], hm, haut)
    fm = haarmat('fell', .30, .5); fell('deck', K, fm, int(360000 * DICHT), L, kamm, C, D, .016, .22 + .16 * ba[:, 0] + .25 * OHR, 6, .5, .42, .08, .055, 1); fell('unter', K, fm, int(190000 * DICHT), L * .5, kamm, C * .95, D, .013, .40, 5, .2, .3, .05, .10, 2)
    f = Feld((-1.8, -2.2, 7.2), (1.8, 1.0, 11), .03); f.ell((0, -.42, 9.35), (1.08, .74, .72)); f.ell((0, -.9, 9.35), (.52, .5, .5), .4)
    for s in (-1, 1): f.ell((s * .5, -.62, 9.75), (.24, .16, .4), .12, R=dreh(0, s * .5, s * .5), minus=True)
    n = f.netz(60000, 1); nm = mat('nase', Base_Color='#1d1214', Roughness=.24, Coat_Weight=.7, Coat_Roughness=.1); relief(nm, .35, 150, 3, .003, 'voronoi'); objekt('nase', n['p'], n['t'], nm)
    za = mat('zahn', Base_Color='#fff8ea', Roughness=.18, Subsurface_Weight=.4, Subsurface_Scale=.01, Coat_Weight=.6)
    for s in (1,) if AUF < .5 else (-1, 1):
        for q, l_, d_ in ((6.9, .62, .22),): xx = s * (1.02 + .30 * (7.4 - q)); oy = -2.40 + 1.95 * (1 - min(1, (q - 3.05) / 5.2)) ** 2; loft('zahn', [(xx, oy + .28, q), (xx * 1.01, oy - l_ * .45, q + .03), (xx, oy - l_, q)], [d_, d_ * .8, .03], za, 16, 16)
    if AUF > .5:
        f = Feld((-4, -8, 0), (4, 0, 9), .06); f.ell((-.42, -2.45 - AUF * .82, 4.0), (1.25, .75, 1.6)); f.ell((.42, -2.45 - AUF * .82, 4.0), (1.25, .75, 1.6), .25); q = f.netz(30000, 1); objekt('zunge', q['p'], q['t'], mat('zunge', Base_Color='#d8605e', Roughness=.3, Subsurface_Weight=.6, Subsurface_Scale=.03, Coat_Weight=.4))
        if MIENE in ('autsch', 'weint'):
            for i in (range(-6, 6) if MIENE == 'autsch' else range(-3, 3)): xx = (i + .5) * .42; kugel('zahn', (xx, -2.6 + .03 * xx * xx, 5.6 - .22 * xx * xx), (.25, .42, .2), za, 16); MIENE == 'autsch' and kugel('zahn', (xx, -3.22 + .03 * xx * xx, 5.3 - .22 * xx * xx), (.24, .36, .2), za, 16)
    ziel = v(0, 1.35, 62)
    for s in (-1, 1): c = v(s * AX, AY, AZ); auge(c, AR, ziel - c, ('#f7b04a', '#a34a10', '#d96a18'), 'auge%d' % s, weit=.74, pup=.56, seed=s + 3)
    W_ = []
    for s in (-1, 1):
        for i in range(9): a = v(s * rng.uniform(1.1, 1.6), rng.uniform(-1.7, -1.1), rng.uniform(6.6, 8.0)); d = v(s * rng.uniform(1.7, 2.4), rng.uniform(-.3, .6), rng.uniform(-.6, .3)) * rng.uniform(1.3, 2.1); u = np.linspace(0, 1, 6)[:, None]; W_.append(a + d * u + v(0, -.8, -.5) * u ** 2)
    straehnen('schnurr', np.array(W_), haarmat('schnurr', .2, .3), np.tile(farbe('#3a241c'), (len(W_), 1)), .018, .1)
KOPF = (np.eye(3), (0, .1, 0)); lage(*KOPF); kopf(); lage()
if os.environ.get('NAH'): from buehne import buehne; buehne(rng); kamera((-7, 1.5, 78), (0, 1.8, 0), 105, .95, (0, 0, 6.6)); bild(AUS, W, H, PR); sys.exit()

# ---------- Körper ----------
f = Feld((-17, -24, -9), (17, -4, 16), .13); f.strang([(0, -4, -1.5), (0, -9, -2.6)], [2.9, 3.2], 1, n=8); f.ell((0, -13.2, -2.2), (5.4, 5.6, 4.6), 2.5); f.ell((0, -20, -2.6), (6.6, 7, 5.4), 3)
for s in (-1, 1): f.ell((s * 5.0, -11.4, -2.4), (2.5, 2.5, 2.6), 2)

G = f.netz(260000, 1); p = G['p']; cb = misch(np.tile(farbe('#f0711f'), (len(p), 1)), farbe('#fff8ec'), stufe(4.6, 2.6, np.abs(p[:, 0]) + rausch(p, .6, 4) * .9 + rausch(p, 2.0, 6) * .8) * stufe(-1, .5, p[:, 2] + 3) * (p[:, 1] < -5)); arm = np.zeros(len(p))
kb = np.column_stack([p[:, 0] * .06, -np.ones(len(p)), .15 + 0 * p[:, 0]]); 
fm2 = haarmat('fell2', .32, .5); hm2 = mat('haut2', Roughness=.6); nach_farbe(hm2); objekt('koerper', p, G['t'], hm2, cb * .55); lb = 1.5 + 2.2 * stufe(4.6, 1.5, np.abs(p[:, 0])) * (p[:, 1] > -21) * (p[:, 2] > 0); lb = lb * (1 - .55 * arm); fell('koerperfell', G, fm2, int(300000 * DICHT * (.15 if TEIL == 'gesicht' else 1)), lb, kb, cb, (p[:, 1] > -22).astype(float), .020, .30, 7, .72, .75, .12, .07, 7)
# Schwanz: steht hinter ihm hoch, dick und buschig
f = Feld((4, -26, -16), (20, 8, -1), .16); f.strang([(5, -22, -6), (10.5, -19, -8), (13.2, -11.5, -8.6), (11.4, -4.0, -8.2), (12.6, 2.2, -8)], [1.6, 2.6, 3.3, 2.7, .3], 0, n=26); SW = f.netz(90000, 1); q = SW['p']; cw = misch(np.tile(farbe('#ec6c1d'), (len(q), 1)), CREME, stufe(-4.2, -2.6, q[:, 1] + rausch(q, .7, 8) * .9)); bahn = kurve([(5, -22, -6), (10.5, -19, -8), (13.2, -11.5, -8.6), (11.4, -4.0, -8.2), (12.6, 2.2, -8)], 60); ri = np.gradient(bahn, axis=0); j_ = cKDTree(bahn).query(q)[1]; objekt('schwanz', q, SW['t'], hm2, cw * .6); fell('schwanzfell', SW, fm2, int(200000 * DICHT * (.02 if TEIL == 'gesicht' else 1)), 2.4, ri[j_] * 3 + SW['n'] * .4, cw, None, .021, .34, 7, .7, .8, .08, .08, 12)
# ---------- Schal: gestrickte Bahn um den Hals, ein Ende hängt vorn ----------
gm = garn(); ROT, WEI = farbe('#1d5fae'), farbe('#efe3cc')
def ring(cy, R0, b, neig, versatz):
    def fl(u, w):
        a = 2 * np.pi * u + versatz; ph = (w - .5) * 2.6; rr = R0 + b * np.cos(ph) * .75; yy = cy + b * 1.25 * np.sin(ph) + neig * np.sin(a) + .35 * np.sin(3 * a + versatz) + .2 * np.sin(5 * a); o = np.stack([rr * 1.12 * np.cos(a), yy, rr * np.sin(a) - 1.4], -1) if np.ndim(yy) else 0
        n = np.stack([np.cos(ph) * np.cos(a), np.sin(ph), np.cos(ph) * np.sin(a)], -1); return o, n
    return fl
streif = lambda u, w: np.where((((u * 9 + .45) % 1) < .22)[:, None], WEI, ROT)
allp = []
for cy, R0, b, ne, ve in [(-8.9, 4.7, 1.75, -.35, 0), (-7.0, 4.2, 1.6, .45, 2)]:
    fl = ring(cy, R0, b, ne, ve); allp.append(maschen('schal', fl, 62, 13, gm, streif, True, .19, .20)); U, V_ = np.meshgrid(np.linspace(0, 1, 160, endpoint=False), np.linspace(0, 1, 24), indexing='ij'); o, n = fl(U.ravel(), V_.ravel()); T_ = gitter(24, 160, True); O = (o - n * .22).reshape(160, 24, 3).transpose(1, 0, 2).reshape(-1, 3); objekt('schalkern', O, T_, mat('kern', Base_Color='#143f78', Roughness=.95))
def haengt(u, w):
    yy = -8.6 - 9.3 * u; xx = 2.7 + .9 * np.sin(u * 2.4) + (w - .5) * 4.1; zz = 3.9 + 1.5 * np.sin(u * 1.7) + .38 * np.sin(w * 7 + u * 3) - .5 * (2 * w - 1) ** 2; o = np.stack([xx, yy, zz], -1); n = np.stack([.45 * (2 * w - 1) - .38 * np.cos(w * 7 + u * 3) * .5, 0 * w + .1, np.ones_like(w)], -1); return o, n / np.linalg.norm(n, axis=1, keepdims=True)
# hängendes Ende: Reihen laufen quer, darum u und v getauscht
maschen_h = maschen('schalende', lambda u, w: haengt(w, u), 17, 40, gm, lambda u, w: np.where((((w * 5 + .45) % 1) < .3)[:, None], WEI, ROT), False, .19, .20); allp.append(maschen_h); U, V_ = np.meshgrid(np.linspace(0, 1, 40), np.linspace(0, 1, 20), indexing='ij'); o, n = haengt(U.ravel(), V_.ravel()); objekt('endekern', o - n * .22, gitter(40, 20), mat('kern2', Base_Color='#143f78', Roughness=.95))
fr = []
for i in range(17):
    for j in range(9): o, n = haengt(np.array([1.0]), np.array([(i + .5) / 17])); a = o[0] + rng.normal(size=3) * .07; u = np.linspace(0, 1, 7)[:, None]; sx, sz = rng.normal() * .25, rng.normal() * .2; fr.append(a + v(sx, -2.0 - rng.random() * .3, sz + .3) * u + v(.12 * math.sin(i), 0, .1) * np.sin(u * 6))
straehnen('fransen', np.array(fr), gm, np.tile(ROT, (len(fr), 1)), .055, .8); flusen('flusen', np.concatenate(allp), haarmat('flaum', .5, .6), int(42000 * DICHT), '#5f93d2', .55, .006)

from buehne import buehne; buehne(rng); kamera((0, 1.5, 78), (0, -4.2, 0), 72, .95, (0, 0, 6.6)); from fang import *; Z = '/tmp/fg_fips'
if TEIL == 'gesicht': fangen(f'{Z}/m_{MIENE}', W, H, PR, {'gesicht': dict(teile=GRUPPEN['kopf'], stellungen=DREI[:1], kasten=((-5.6, 5.6), (-8.0, 6.6), (4., 4.)))}); sys.exit()
fangen(f'{Z}/{TEIL}', W, H, PR, {g: dict(teile=GRUPPEN[g], stellungen=DREI) for g in ('kopf', 'koerper', 'schwanz', 'schal', 'ende')})
