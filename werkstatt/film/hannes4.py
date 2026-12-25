"""Spielfassung (TEIL, MIENE wie in fips4.py). Hannes, der neue Holzfäller: ein Kasten von einem Mann mit winzigem, freundlichem Gesicht zwischen Mütze und Bart. Leise, geduldig, verliert ungern."""
from studio import *
W, H, PR = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]); AUS = sys.argv[4]; DICHT = float(sys.argv[5]) if len(sys.argv) > 5 else 1
TEIL = os.environ.get('TEIL', 'voll'); MIENE = os.environ.get('MIENE', 'ruhig')
#   halbe Breite, Tiefe, Winkel hoch, Brauen hoch, innen hoch
MB, MT, MW, BH, BN = dict(ruhig=(1.95, 1.25, .28, 0, 0), zielt=(1.5, .16, .10, -.30, -.22), jubelt=(2.25, 2.15, .45, .38, .06), autsch=(2.15, .95, -.05, .15, .36), staunt=(1.15, 1.9, 0, .62, .10), weint=(1.9, 1.15, -.55, .10, .42), mault=(1.7, .16, -.60, -.38, -.30), zu=(1.95, 1.25, .28, 0, 0), huelle=(1.95, .1, .2, 0, 0))[MIENE]
KD = -(MT - 1.25) * .85; LO = 0. if MIENE == 'zu' else .50; LA = 0. if MIENE == 'zu' else .36
neu(); rng = np.random.default_rng(8); AX, AY, AZ, AR = 1.80, .72, 2.72, 1.66
def lidfeld(P, s, auf, ab, breit, neig):
    q = P - v(s * AX, AY, AZ); a = .16 * s; x = q[:, 0] * math.cos(a) - q[:, 2] * math.sin(a); z = q[:, 0] * math.sin(a) + q[:, 2] * math.cos(a); u = np.arctan2(x, z) * s; w = np.arctan2(q[:, 1], np.hypot(x, z)) - neig * u
    b = np.clip(1 - (np.abs(u - .02) / breit) ** 2.3, -.6, 1); o = np.minimum(auf * np.sign(b) * np.abs(b) ** .75 - w, w + ab * np.sign(b) * np.abs(b) ** .85); return np.where(z > 0, o, -1) * AR
NETZ = 420000 if DICHT > .25 else 130000; HK = .05 if DICHT > .25 else .09
SCHNURR = lambda s: [(s * .15, -1.95, 5.45), (s * 1.0, -2.15, 5.5), (s * 2.1, -2.05, 4.95), (s * 3.15, -1.35, 3.9)]
def mund(P):
    """> 0 im lachenden Mund"""
    x, y, z = P.T; q = np.clip(1 - (x / MB) ** 2, 0, 1); ob = -2.76 - .10 * q + MW * (x / MB) ** 2; return np.minimum(np.minimum(ob - y, y - ob + MT * q ** .60), np.minimum(z - 2.9, (MB - np.abs(x)) * .8))
def kopffeld(h):
    f = Feld((-6.6, -10.5, -6.5), (6.6, 7, 9), h)
    f.ell((0, .8, -.6), (4.5, 5.0, 4.5)); f.ell((0, -2.6, .2), (4.3, 3.4, 4.1), 2.0); f.ell((0, -4.6 + KD * .8, 1.6), (2.8, 1.8, 2.2), 2)      # Schädel, breiter Kiefer, Kinn
    f.strang([(0, -3, -1.2), (0, -9, -1.8)], [3.6, 4.2], 1.5, n=8)
    f.ell((0, 2.0, 3.0), (3.0, .75, 1.0), 1.6)                                                          # Stirnwulst
    for s in (-1, 1):
        f.ell((s * 2.75, -1.05, 2.9), (1.5, 1.05, 1.2), .9); f.ell((s * AX, AY - 1.62, 3.4), (1.2, .4, .6), .7)      # Wangen, Tränensäcke
        f.ell((s * 4.65, -.1, -.6), (.75, 1.55, 1.05), .5, R=dreh(0, s * .5, -s * .12)); f.ell((s * 5.15, .1, -.15), (.4, .95, .5), .4, minus=True)      # Ohren
    f.strang([(0, 1.5, 3.7), (0, .3, 4.45), (0, -.8, 5.3)], [.7, .72, 1.0], .8, n=12); f.ell((0, -.95, 5.5), (1.22, 1.08, 1.12), .5)      # Knollennase
    for s in (-1, 1): f.ell((s * .98, -1.2, 4.85), (.68, .6, .72), .3); f.ell((s * .5, -1.85, 5.45), (.3, .3, .42), .2, minus=True)
    f.ell((0, -3.0 + KD * .4, 3.2), (2.5, 1.7 - KD * .4, 1.7), .8); f.strang([(-MB * .75, -3.9 + KD * .8 + MW * .3, 4.3), (0, -4.25 + KD, 4.95), (MB * .75, -3.9 + KD * .8 + MW * .3, 4.3)], [.25, .36, .25], .4, n=14)
    for x0, y1, r0 in ((-3.9, -6.6, 1.25), (-2.4, -8.0, 1.35), (-.85, -9.0, 1.3), (.8, -9.3, 1.3), (2.35, -8.2, 1.35), (3.85, -6.8, 1.25)): f.strang([(x0, -3.6 + KD * .9 + .35 * abs(x0) * .8, 3.1 - .42 * abs(x0)), (x0 * 1.12, -5.4 + KD * .8, 3.9 - .45 * abs(x0)), (x0 * .92, y1 + KD * .6, 3.6 - .4 * abs(x0))], [r0 * .8, r0, .15], .42, n=16)      # Bart aus sechs großen Strähnen
    if MIENE != 'huelle': f.tu(lambda P: -mund(P), (-2.6, -6.4, 2.8), (2.6, -2.0, 7), .12, True)
    for s in (-1, 1): f.strang(SCHNURR(s), [.55, .72, .62, .12], .18, n=20)
    for s in (-1, 1): f.ell((s * AX, AY, AZ), (AR + .24,) * 3, .5)
    for s in (-1, 1): f.ell((s * AX, AY, AZ), (AR + .012,) * 3, 0, minus=True); f.tu(lambda P, s=s: -lidfeld(P, s, LO + .06 * (s < 0) * (LO > 0), LA, 1.0, -.05), (s * AX - 2.1, AY - 2.1, AZ - .2), (s * AX + 2.1, AY + 2.1, AZ + 2.8), .09, True)
    # Lachfalten
    for s in (-1, 1):
        for i in range(3): a = .28 - .30 * i; f.strang([(s * 3.0, AY - .1 + .25 * a, 3.35), (s * 3.5, AY + .1 + a * .8, 2.75), (s * 3.9, AY + .2 + a * 1.4, 2.0)], [.03, .055, .02], .16, n=10, minus=True)
        pass
    for i, yy in enumerate((3.6, 4.15)): f.strang([(-2.1, yy - .1, 3.0), (0, yy + .12, 3.75), (2.1, yy - .1, 3.0)], [.03, .07, .03], .3, n=14, minus=True)
    return f

if TEIL == 'glieder': from spiel.hannesglieder import *; sys.exit()
if MIENE == 'huelle': K = kopffeld(.08).netz(200000, 1.0); pickle.dump(K, open('/tmp/fg_hannes/huelle.pkl', 'wb')); sys.exit()
K = kopffeld(.05 if TEIL == 'voll' else .062).netz(420000 if TEIL == 'voll' else 300000, 1.0); P, N = K['p'], K['n']; x, y, z = P.T; ax = np.abs(x); S = np.sign(x); r1 = rausch(P, .9, 1); r2 = rausch(P, 3.2, 2)
au = np.linalg.norm(np.column_stack([ax, y, z]) - v(AX, AY, AZ), axis=1); HAUT = farbe('#e2a27e'); ROT = farbe('#cf5f4a'); KUPF = farbe('#b8501c')
def haut():
    c = np.tile(HAUT, (len(P), 1)); c = misch(c, farbe('#ecb592'), stufe(1.5, 3.5, y) * .5); c = misch(c, ROT, .62 * np.exp(-(np.hypot(ax - 2.7, (y + 1.2) * 1.1) / 1.25) ** 2) * (z > 1.5)); c = misch(c, ROT, .72 * np.exp(-(np.linalg.norm(P - v(0, -1.0, 5.9), axis=1) / 1.25) ** 2)); c = misch(c, ROT, .5 * stufe(4.3, 4.9, ax)); c = misch(c, farbe('#c07058'), .55 * stufe(AR + .5, AR + .1, au)); mu = mund(P); c = misch(c, farbe('#c4604f'), .75 * stufe(-.5, -.2, mu)); c = misch(c, farbe('#5a1418'), stufe(-.06, .02, mu))
    c = c * (1 + .05 * r1 + .035 * r2)[:, None]; q = rng.random((230, 3)); fr = np.column_stack([(q[:, 0] - .5) * 7.4, -1.6 + 2.6 * q[:, 1] ** .9, np.zeros(230)]); vor = z > 1.5; b = cKDTree(P[vor][:, :2]).query(fr[:, :2])[1]; m = P[vor][b]; d, _ = cKDTree(m).query(P); return misch(c, farbe('#a8603a'), .5 * stufe(.10, .035, d) * stufe(AR - .1, AR + .3, au))
C = haut()
def poren(m, a=.25): return relief(m, a, 95, 5, .004, 'voronoi')
def kopf():
    hm = mat('haut', Roughness=.46, Subsurface_Weight=1.0, Subsurface_Scale=.026, Subsurface_Radius=(1.0, .32, .16), Specular_IOR_Level=.45, Coat_Weight=.08, Coat_Roughness=.35); nach_farbe(hm); poren(hm); objekt('kopf', P, K['t'], hm, C)
    ziel = v(0, .72, 64)
    for s in (-1, 1): c = v(s * AX, AY, AZ); auge(c, AR, ziel - c, ('#9fd3da', '#2f7389', '#5fa0a8'), 'auge%d' % s, weit=.66, pup=.48, seed=s + 5)
    za = mat('zahn', Base_Color='#fff6e6', Roughness=.2, Subsurface_Weight=.4, Subsurface_Scale=.01, Coat_Weight=.6); f = Feld((-2.6, -4.4, 1.4), (2.6, -2, 6), .035)
    for i in range(8 if MIENE == 'autsch' else 6 if MB > 1.6 else 4):
        xx = (i - (7 if MIENE == 'autsch' else 5 if MB > 1.6 else 3) / 2) * .5; yy = MW * (xx / MB) ** 2; f.ell((xx, -2.98 + yy, 4.35 - .22 * xx * xx), (.34, .46, .2), .22)
        if MIENE == 'autsch': f.ell((xx, -3.62 + yy, 4.2 - .22 * xx * xx), (.32, .38, .2), .2)
    q = f.netz(30000, .7); objekt('zahn', q['p'], q['t'], za); f = Feld((-2, -6.5, 1), (2, -2.5, 6), .06); f.ell((0, -2.85 - MT * .92, 3.7), (min(1.2, MB * .75), .5, 1.1)); q = f.netz(20000, 1); objekt('zunge', q['p'], q['t'], mat('zunge', Base_Color='#cf5f5c', Roughness=.32, Subsurface_Weight=.6, Subsurface_Scale=.03, Coat_Weight=.4))
    hr = haarmat('bart', .34, .5)
    # Bart: vom Ohr über die Wange bis unters Kinn, große Lockenbüschel
    mu = mund(P); li = np.interp(ax, [0, .9, 1.7, 2.3, 3.2, 4.2, 4.8], np.array([-4.42 + KD, -4.25 + KD, -3.55 + KD * .7, -2.7, -1.9, -.9, .6])); ba = stufe(.25, -.25, y - li + .12 * r1) * stufe(-3.2, -1.6, z + .2 * ax) * stufe(-.12, -.35, mu); kamm = np.column_stack([x * .32, -1.1 + 0 * x, .35 + 0 * x]); lb = 1.0 + .9 * stufe(-1, -5, y); lb *= .4 + .6 * stufe(0, 1.6, li - y); FB = misch(np.tile(KUPF, (len(P), 1)), farbe('#d97a34'), stufe(-.2, .7, r1) * .7); FB = misch(FB, farbe('#d9c3a8'), .75 * stufe(.75, .2, np.abs(ax - 1.1)) * stufe(-3.4, -4.4, y))
    sd = np.minimum(*[cKDTree(kurve(SCHNURR(s), 60)).query(P)[0] for s in (-1, 1)]); sb = stufe(.95, .8, sd) * (z > 3.0) * (y < -1.2); ba = ba * (1 - sb)
    fell('bart', K, hr, int(90000 * DICHT), lb, kamm, FB, ba, .021, .42, 14, .72, .8, .05, .10, 3, .10); fell('bart2', K, hr, int(50000 * DICHT), lb * .6, kamm, FB * .85, ba, .018, .55, 9, .4, .5, .03, .16, 4, .13)
    # Schnurrbart
    fell('schnurrbart', K, hr, int(26000 * DICHT), .55 + .75 * stufe(1.0, 2.6, ax), np.column_stack([S * (.6 + .6 * stufe(0, .6, ax)), -.45 + .75 * stufe(.8, 3.0, ax), 0 * x]), FB * 1.04, sb, .020, .33, 11, .72, .5, .10, .06, 5, .05)
    # Augenbrauen: buschig
    bo = 2.62 + .34 * np.sin(np.clip((ax - .5) / 2.6, 0, 1) * 2.6) - .1 * ax + .16 * (x < 0) + BH + BN * (1.7 - ax) * .8; br = stufe(.60, .34, np.abs(y - bo)) * stufe(.35, .65, ax) * stufe(3.35, 2.8, ax) * (z > 1.5); fell('brauen', K, hr, int(14000 * DICHT + 6000), 1.05, np.column_stack([S * 1.0, .42 - .28 * ax, 0 * x]), FB * .62, br, .026, .42, 8, .5, .35, .1, .12, 6, .03)
    # Wimpern und Haar unter der Mütze
    ko = stufe(3.6, 4.1, ax) * stufe(-1.1, -.2, y) * stufe(3.2, 2.4, y) * stufe(-6, -5, -np.abs(z + 1.0) * 2.2); fell('haar', K, hr, int(22000 * DICHT), 1.3, np.column_stack([S * .3, -1 + 0 * x, -.3 + 0 * x]), FB * .95, ko, .02, .3, 8, .6, .5, .1, .1, 8, .08)
    fell('flaum', K, haarmat('flaum', .5, .6), int(26000 * DICHT), .16, np.column_stack([x * .2, -1 + 0 * x, 0 * x]), np.tile(farbe('#f3cfae'), (len(P), 1)), stufe(AR + .1, AR + .4, au) * (y > -3) * (z > -1), .004, .3, 3, 0, .4, 0, .2, 9)
    # Mütze: echte Maschen, unten umgeschlagenes Bündchen, oben ein Bommel
    gm = garn(); GRUEN, HELL = farbe('#1d5fae'), farbe('#e9d9b4')
    def kappe(u, w):
        a = 2 * np.pi * u; ph = w * 1.50; rr = 5.05 * np.cos(ph) ** .72 + .05; yy = 3.75 + 4.7 * np.sin(ph) ** 1.05; k = 1 + .02 * np.sin(4 * a + 1) + .012 * np.sin(7 * a); o = np.stack([rr * k * np.cos(a), yy + .22 * np.cos(a) + .25 * np.sin(a) * -1, rr * k * np.sin(a) * 1.02 - .55 - .9 * w ** 2], -1); n = np.stack([np.cos(ph) * np.cos(a), np.sin(ph) * np.ones_like(a), np.cos(ph) * np.sin(a)], -1); return o, n
    def bund(u, w):
        a = 2 * np.pi * u; yy = 3.45 + 2.0 * w; rr = 5.35 + .22 * np.sin(np.pi * w) + .10 * np.cos(a * 38); o = np.stack([rr * np.cos(a), yy + .22 * np.cos(a) - .25 * np.sin(a), rr * 1.02 * np.sin(a) - .55], -1); n = np.stack([np.cos(a), 0 * a, np.sin(a)], -1); return o, n
    muster = lambda u, w: np.where(((np.abs(((u * 12) % 1) - .5) * 2 < 1 - np.abs(w - .42) / .10) & (np.abs(w - .42) < .1) | (np.abs(w - .28) < .013) | (np.abs(w - .56) < .013))[:, None], HELL, GRUEN); a = maschen('kappe', kappe, 84, 34, gm, muster, True, .155, .17); b = maschen('bund', bund, 76, 10, gm, lambda u, w: np.tile(farbe('#1a5299'), (len(u), 1)), True, .175, .19)
    for fl, nn, d in ((kappe, 40, .2), (bund, 14, .22)): U, V_ = np.meshgrid(np.linspace(0, 1, nn), np.linspace(0, 1, 160, endpoint=False), indexing='ij'); o, n = fl(V_.ravel(), U.ravel()); objekt('kern', o - n * d, gitter(nn, 160, True), mat('k', Base_Color='#143f78', Roughness=.95))
    g = rng.normal(size=(int(9000 * DICHT) + 3000, 3)); g /= np.linalg.norm(g, axis=1, keepdims=True); u = np.linspace(0, 1, 6)[None, :, None]; o = v(.0, 9.2, -1.6); L_ = rng.uniform(1.15, 1.5, (len(g), 1, 1)); straehnen('bommel', o + g[:, None] * u * L_ + rng.normal(size=(len(g), 1, 3)) * .12 * u ** 2 + v(0, -.12, 0) * u ** 2, gm, np.tile(HELL, (len(g), 1)) * rng.uniform(.85, 1.08, (len(g), 1)), .03, .6)
    flusen('flusen', np.concatenate([a, b]), haarmat('fl', .5, .6), int(36000 * DICHT), '#5f93d2', .5, .0055)
lage(np.eye(3) * 1.2, (0, 1.7, 1.0)); kopf(); lage()
if os.environ.get('NAH'): from buehne import buehne; buehne(rng); kamera((6, 2.5, 82), (0, 1.4, 2), 105, .95, (0, 0, 6.4)); bild(AUS, W, H, PR); sys.exit()

# ---------- Körper: ein Kasten ----------
f = Feld((-21, -23, -10), (21, -3, 19), .13); f.ell((0, -14.5, -2.5), (12.2, 9.5, 7.6)); f.ell((0, -20, -.5), (11.5, 8, 7.8), 3); f.ell((0, -7.2, -2.2), (6.8, 2.6, 4.8), 3)
for s in (-1, 1): f.ell((s * 11.0, -11.2, -2.2), (4.1, 4.1, 4.2), 2.5); 
P0 = f.punkte((slice(None),) * 3); q = P0; fal = np.zeros(len(q), F)                                    # Falten im Stoff
for s in (-1, 1):
    e = np.linalg.norm(q - v(s * 15.6, -16.5, 3.2), axis=1); 0; e = np.linalg.norm(q - v(s * 8.8, -11.5, 2.5), axis=1); fal += .30 * np.exp(-(e / 4.5) ** 2) * np.sin((q[:, 0] * s * .9 + q[:, 1] * .75) * 1.7 + rausch(q, .3, 5))
    e = np.linalg.norm(q - v(s * 6.0, -17, 11.5), axis=1); fal += .26 * np.exp(-(e / 3.6) ** 2) * np.sin(q[:, 0] * 2.5 + rausch(q, .4, 4))
fal += .16 * rausch(q, .26, 9); f.d += fal.reshape(f.d.shape); G = f.netz(420000, 1.2); p, n_ = G['p'], G['n']
def karo(p):
    arm = np.abs(p[:, 0]) > 99; a = p[:, 0] + .18 * p[:, 2] * np.sign(p[:, 0]); b = p[:, 1] * .95 + .12 * p[:, 2]; a = np.where(arm | (p[:, 2] > 99), p[:, 0] * .82 - p[:, 2] * .55 * np.sign(p[:, 0]), a); b = np.where(arm | (p[:, 2] > 99), p[:, 1] - .3 * p[:, 2], b)
    T = lambda t, per, br, w=.05: stufe(br + w, br, np.abs(((t / per) % 1) - .5) * per); R_, D_, H_ = farbe('#a8231f'), farbe('#241417'), farbe('#e8c98a'); c = np.tile(R_, (len(p), 1)); c = misch(c, D_, .52 * T(a, 5.2, 1.25)); c = misch(c, D_, .52 * T(b, 5.2, 1.25)); c = misch(c, H_, .5 * T(a + 2.6, 5.2, .13)); return misch(c, H_, .5 * T(b + 2.6, 5.2, .13))
st = mat('flanell', Roughness=.9, Sheen_Weight=.12, Sheen_Roughness=.4, Specular_IOR_Level=.15); nach_farbe(st); relief(st, .35, 60, 3, .008); ck = karo(p) * (.55 + .45 * G['ao'])[:, None]; objekt('hemd', p, G['t'], st, ck)
fell('flanellflaum', G, haarmat('fs', .5, .6), int(60000 * DICHT * (TEIL == 'voll') + 200), .13, np.column_stack([rausch(p, 2, 3), rausch(p, 2, 4), rausch(p, 2, 5)]), ck * .8, (p[:, 1] > -21).astype(float), .0075, .5, 3, 0, .4, 0, .4, 11)
# Kragen, Knopfleiste, Hosenträger
def band(name, pts, breite, dicke, m, normale, n=70):
    c = kurve(pts, n).astype(float); sp = v(-1 if name == 'traeger' and pts[0][0] > 0 else 1, 1, 1); d, j = cKDTree(p).query(c * sp); nn = n_[j]; c = (p[j] + nn * dicke) * sp; nn = nn * sp; t = np.gradient(c, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); 
    from scipy.ndimage import gaussian_filter1d as gf; nn = gf(nn.astype(float), 9, axis=0); nn /= np.linalg.norm(nn, axis=1, keepdims=True); c = gf(c.astype(float), 6, axis=0); s = np.cross(nn, t); prof = [(-1, -.8), (-1, .2), (-.9, .5), (0, .62), (.9, .5), (1, .2), (1, -.8)]; V = np.concatenate([c + s * a * breite + nn * b * dicke * 1.6 for a, b in prof]).reshape(len(prof), n, 3).transpose(1, 0, 2).reshape(-1, 3); return objekt(name, V, gitter(n, len(prof)), m), c, nn
le = mat('leder', Base_Color='#6a3a1c', Roughness=.42, Coat_Weight=.25, Coat_Roughness=.3); relief(le, .3, 160, 5, .004, 'voronoi')
for s in (-1, 1): band('traeger', [(s * 6.6, -7.4, 1.0), (s * 6.3, -10, 5.2), (s * 5.7, -14, 7.2), (s * 5.3, -18.5, 8.0), (s * 5.2, -21.5, 8.0)], .85, .30, le, None)
messing = mat('messing', Base_Color='#c89243', Metallic=1.0, Roughness=.28)
for s in (-1, 1): d, j = cKDTree(p).query(v(s * 5.85, -13.2, 7)); o = p[j] + n_[j] * .5; 
_, c, nn = band('leiste', [(0, -8.6, 4.2), (0, -11, 5.6), (0, -15, 6.8), (0, -20, 7.6)], .75, .10, st, None); me = bpy.data.objects['leiste'].data; a = me.color_attributes.new('farbe', 'FLOAT_COLOR', 'POINT'); V = np.repeat(c, 7, 0) + np.tile(np.linspace(-.75, .75, 7), len(c))[:, None] * v(1, 0, 0); a.data.foreach_set('color', np.column_stack([lin(karo(V.astype(F))), np.ones(len(V))]).astype('f4').ravel())
hrn = mat('knopf', Base_Color='#ead9b8', Roughness=.25, Coat_Weight=.6)
for i in (24, 42, 60): kugel('knopf', c[i] + nn[i] * .34, (.42, .42, .16), hrn, 24)
for s in (-1, 1):                                                   # Kragenspitzen
    A = [(s * .3, -7.6, 5.2), (s * 4.6, -5.4, 2.6), (s * 5.6, -7.2, 3.6), (s * 2.2, -10.3, 6.9)]; f = Feld((-8, -12, 0), (8, -3, 9), .09); A = np.array(A, float); U = np.linspace(0, 1, 26); g = np.array([[(1 - a) * ((1 - b) * A[0] + b * A[1]) + a * ((1 - b) * A[3] + b * A[2]) + v(0, 0, .55) * math.sin(math.pi * a) * .8 for b in U] for a in U]).reshape(-1, 3); T_ = gitter(26, 26); o = objekt('kragen', g, T_, st, karo(g.astype(F))); m = o.modifiers.new('d', 'SOLIDIFY'); m.thickness = .035; m.offset = 0; m = o.modifiers.new('g', 'BEVEL'); m.width = .008; m.segments = 2
from buehne import buehne; buehne(rng); kamera((0, 2.5, 82), (0, -4.6, 2), 64, .95, (0, 0, 5.4)); from fang import *; Z = '/tmp/fg_hannes'
if TEIL == 'gesicht': fangen(f'{Z}/m_{MIENE}', W, H, PR, {'gesicht': dict(teile=GRUPPEN['kopf'], stellungen=DREI[:1], kasten=((-6.0, 6.0), (-9.0, 7.2), (5., 5.)))}); sys.exit()
fangen(f'{Z}/{TEIL}', W, H, PR, {g: dict(teile=GRUPPEN[g] if g != 'riemen' else GRUPPEN['riemen'][:-1], stellungen=DREI) for g in ('kopf', 'muetze', 'hemd', 'riemen')})
