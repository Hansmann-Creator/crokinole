"""Gemeinsamer Bau aller Puppen: Gesicht mit Mienen, Lider, Mund, Arme und Hände, Licht, Aufnahme. Jede Figur (p_*.py) bringt ihre Formen, Stoffe und Farben mit.
Aufruf jeder Figur: python p_xyz.py Breite Höhe Proben x Dichte, Umgebung TEIL voll|gesicht|glieder, MIENE; PROBE=nah|ganz macht ein Vorschaubild."""
from puppe import *; from glieder import *
W, H, PR = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]); AUS = sys.argv[4]; DI = float(sys.argv[5]) if len(sys.argv) > 5 else 1; FEIN = DI > .3
TEIL = os.environ.get('TEIL', 'voll'); MIENE = os.environ.get('MIENE', 'ruhig'); NAHDRAN = TEIL == 'gesicht'
#        auf   Winkel Brauen hoch, innen hoch, breit
MI = dict(ruhig=(0, .45, .12, .12, 1.2), zielt=(0, .1, -.25, -.30, 1.1), jubelt=(2.0, 1.15, .50, .25, 1.75), autsch=(.7, -.25, .15, .85, 1.45), staunt=(1.7, -.1, .95, .30, 1.10), weint=(.85, -.75, .20, .95, 1.30), mault=(0, -.95, -.35, -.40, 1.2), zu=(0, .45, .12, .12, 1.2), huelle=(0, 0, 0, 0, 1.2))[MIENE]
AUF, ECK, BH, BN, BR = MI; ZU = MIENE == 'zu'; E = {}
def beginn(name, **e):
    neu(); E.update(dict(name=name, SK=1.1, OFF=(0, 0, 0), A=(2.0, 1.0, 2.6, 1.2), KIPP=.3, NEIG=0., BREIT=.98, LO=.5, LU=.4, Z0=-11.5, gelenk=(0, -1.7, -.9), hals_y=(-2.9, -5.2), ohr=[], schwanz=[], kam=(74, -1.5, -4.2), tisch=-19.4)); E.update(e); E['Z'] = os.environ.get('FG','/tmp/fg_') + name; os.makedirs(E['Z'], exist_ok=True)
    E['mund'] = {**dict(y=-1.95, z=1.8, auf=1., ecke=1., breit=1., lb=1.6, rinne=None, dick=.10, bogen=.2), **E.get('mund', {})}; pickle.dump(E, open(E['Z'] + '/angaben.pkl', 'wb')); return np.random.default_rng(3)
def lidfeld(P, s, auf=None, ab=None):      # genau die Lidkante, die filmfigur.js zeichnet
    AX, AY, AZ, AR = E['A']; auf = (0. if ZU else E['LO']) if auf is None else auf; ab = (0. if ZU else E['LU']) if ab is None else ab
    q = P - v(s * AX, AY, AZ); a = E['KIPP'] * s; x = q[:, 0] * math.cos(a) - q[:, 2] * math.sin(a); z = q[:, 0] * math.sin(a) + q[:, 2] * math.cos(a); u = np.arctan2(x, z) * s; w = np.arctan2(q[:, 1], np.hypot(x, z)) - E['NEIG'] * u; b = np.clip(1 - (np.abs(u - .02) / E['BREIT']) ** 2.3, -.6, 1); return np.where(z > 0, np.minimum(auf * np.sign(b) * np.abs(b) ** .8 - w, w + ab * np.sign(b) * np.abs(b) ** .8), -1) * AR
def maul(P):
    """> 0 im offenen Mund, von vorn gesehen ein Bogen"""
    m = E['mund']; x, y, z = P.T; A_, B_ = AUF * m['auf'], BR * m['breit']; q = np.clip(1 - (x / B_) ** 2, 0, 1); ob = m['y'] + (.10 + .30 * ECK) * m['ecke'] * (x / B_) ** 2; un = ob - A_ * 1.05 * q ** .55; return np.minimum(np.minimum(ob - y, y - un), np.minimum(z - m['z'], (B_ - np.abs(x)) * .8))
def vorn(f, x, y, z0=-3, z1=13):
    """vorderste Fläche an den Stellen x, y"""
    x, y = np.asarray(x, F), np.asarray(y, F); out = np.full(len(x), z0, F); offen = np.ones(len(x), bool)
    for z in np.arange(z1, z0, -.05): d = f.ecke(np.stack([x, y, np.full(len(x), z)], 1).astype(F)); t = offen & (d <= 0); out[t] = z; offen &= ~t
    return out
def mundlinie(f):
    m = E['mund']; b = m['lb'] * (.9 + .1 * BR / 1.2); u = np.linspace(0, 1, 14); x = b * u; y = m['y'] + ECK * m['ecke'] * u ** 1.8 * .9 - m['bogen'] * np.sin(np.pi * u) * (1 if ECK > -.5 else -.6); z = vorn(f, x, y); z = np.convolve(np.concatenate([[z[2], z[1]], z, [2 * z[-1] - z[-2], 2 * z[-1] - z[-3]]]), [.1, .2, .4, .2, .1], 'valid'); return np.column_stack([x, y, z])
def kopfnetz(formen, lo, hi, ziel=420000, glatt=.8, lidrand=.24, weich=.5):
    AX, AY, AZ, AR = E['A']; m = E['mund']; h = .11 if not FEIN else .08 if NAHDRAN else .09 if MIENE == 'huelle' else .07; f = Feld(lo, hi, h); formen(f); L = []
    if AUF: B_ = BR * m['breit']; f.tu(lambda P: -maul(P), (-B_ - .5, m['y'] - AUF * m['auf'] - 1, m['z']), (B_ + .5, m['y'] + 1.5, hi[2] - .1), .12, True)
    elif MIENE != 'huelle':
        p = mundlinie(f); L = [p, p * [-1, 1, 1]]; 
        if m['rinne']: y = np.linspace(m['y'] - .05, m['rinne'], 8); L.append(np.column_stack([0 * y, y, vorn(f, 0 * y, y)]))
        for i, q in enumerate(L): r = m['dick']; f.strang(q, [r, r * 1.1, r, r * .5] if i < 2 else [r, r], .12, n=20, minus=True)
    for s in (-1, 1): f.ell((s * AX, AY, AZ), (AR + lidrand,) * 3, weich)
    for s in (-1, 1): c = (s * AX, AY, AZ); f.ell(c, (AR + .02,) * 3, 0, minus=True); f.tu(lambda P, s=s: -lidfeld(P, s), np.asarray(c) - AR - .5, np.asarray(c) + AR + .8, .06, True)
    if MIENE == 'huelle': K = f.netz(200000, .9); pickle.dump(K, open(E['Z'] + '/huelle.pkl', 'wb')); sys.exit()
    K = f.netz(ziel if FEIN else 130000, glatt); P = K['p']; x, y, z = P.T; ax = np.abs(x); aug = np.linalg.norm(np.column_stack([ax, y, z]) - v(AX, AY, AZ), axis=1); ma = np.where(aug < AR + .8, lidfeld(np.column_stack([ax, y, z]), 1), -9.)
    offen = maul(P) if AUF else np.full(len(P), -9.); mu = cKDTree(np.concatenate([kurve(q, 80) for q in L])).query(P)[0] if L else np.full(len(P), 9.); vor = z > AZ - 1.0
    lid = stufe(-.30, -.12, ma) * (aug < AR + .6) * vor * (0 if ZU else 1); schluss = stufe(-.10, -.03, ma) * (aug < AR + .6) * vor if ZU else 0 * x
    return K, dict(x=x, y=y, z=z, ax=ax, S=np.sign(x), aug=aug, ma=ma, offen=offen, lippe=stufe(-.14, -.04, offen), innen=stufe(-.03, .03, offen), mu=mu, lid=lid, schluss=schluss, vor=vor, r1=rausch(P, .6, 1), r2=rausch(P, 1.9, 2), r3=rausch(P, 5, 3), frei=(np.ones(len(P)) if ZU else stufe(-.16, -.30, np.where(vor, ma, -9))) * stufe(-.05, -.14, offen) * stufe(AR + .02, AR + .10, aug))
def augen(iris, weit=.86, pup=.44, blick=(0, 1.0, 62), **k):
    AX, AY, AZ, AR = E['A']
    for s in (-1, 1): c = np.array([s * AX, AY, AZ]); auge(c, AR, v(*blick) - c, iris, 'auge%d' % s, weit=weit, pup=pup, seed=s + 3, **k)
def maulinnen(farbe_='#b9504c', zaehne=0, zb=.36, zh=.42, zf='#e9dcc0', tief=2.6):
    """Zunge und Zähne; zaehne: Anzahl der oberen Schneidezähne"""
    if not AUF: return
    m = E['mund']; A_, B_ = AUF * m['auf'], BR * m['breit']; f = Feld((-3, m['y'] - A_ - 2, m['z'] - 1), (3, m['y'] + 1, m['z'] + tief + 3), .06); z0 = m['z'] + tief * .6
    for s in (-1, 1): f.ell((s * B_ * .18, m['y'] - A_ * .86, z0), (B_ * .5, .22 + .13 * A_, tief * .75), .25)
    q = f.netz(30000, 1); objekt('zunge', q['p'], q['t'], mat('zunge', Base_Color=farbe_, Roughness=.45, Subsurface_Weight=.5, Subsurface_Scale=.03))
    if zaehne: 
        za = mat('zahn', Base_Color=zf, Roughness=.35, Subsurface_Weight=.3, Subsurface_Scale=.01); f = Feld((-3, m['y'] - 1.6, m['z'] - .5), (3, m['y'] + 1, m['z'] + tief + 3), .04)
        for i in range(zaehne): x = (i - (zaehne - 1) / 2) * zb * 1.03; f.ell((x, m['y'] - zh * .45 + (.10 + .30 * ECK) * m['ecke'] * (x / B_) ** 2, m['z'] + m.get('zahnz', tief) - .22 * x * x), (zb * .56, zh, .2), .16)
        q = f.netz(20000, .7); objekt('zahn', q['p'], q['t'], za)
def licht():
    flaechenlicht('haupt', (-30, 30, 40), (0, -3, 2), 3.2, 600, '#ffe9cf'); flaechenlicht('fuell', (34, 6, 52), (0, -5, 2), 10, 420, '#efeae4'); flaechenlicht('fuell', (4, -8, 50), (0, -16, 0), 8, 130, '#ffe8cc'); flaechenlicht('kante', (26, 28, -24), (0, -2, 0), 2.6, 560, '#fff0dc'); flaechenlicht('kante2', (-34, 18, -28), (0, 0, 0), 2, 260, '#ffb070'); welt('#5d5a5a', .32)
    t = E['tisch']; objekt('tisch', np.array([[-60, t, 30], [60, t, 30], [60, t, 7], [-60, t, 7]]), [[0, 1, 2, 3]], mat('holz', Base_Color='#8a5c34', Roughness=.5)); bpy.context.scene.view_settings.exposure = .15
def auge_auf(o): mm, y0, y1 = E['kam']; return kamera((0, y0, 82), (0, y1, 0), mm, 1.1, (0, 1, 5))
def tuch(M, col, uv, mt, flm=None, fl=30000, ln=.35, name='tuch', hell=1.35, fleck=.10):
    """Stoff aus Kette und Schuss mit abstehenden Fusseln"""
    c = (np.tile(col, (len(M['p']), 1)) if np.ndim(col) == 1 else col) * (1 + fleck * rausch(M['p'], .5, 5) + fleck * rausch(M['p'], 5., 6))[:, None]; mit_uv(objekt(name, M['p'], M['t'], mt, np.clip(c, 0, 1)), uv)
    if flm: filz(name + 'fl', M, flm, int(fl * DI), ln, np.clip(c * hell, 0, 1), .007, .06)
def richtungsflaeche(M, c, unten=1.0, oben=-1.35):
    """Fläche (u, w) um die Mitte c: u rundherum, w von unten nach oben; liegt auf dem Netz M"""
    d = M['p'].astype(float) - c; l = np.linalg.norm(d, axis=1); T_ = cKDTree(d / l[:, None])
    def fl(u, w):
        a = 2 * np.pi * u; ph = -unten + w * (unten - oben); r = np.stack([np.cos(ph) * np.cos(a), np.sin(ph), np.cos(ph) * np.sin(a)], -1); g, j = T_.query(r, k=6); k = 1 / (g + .004); k /= k.sum(-1, keepdims=True); n = (M['n'][j] * k[..., None]).sum(-2); return np.asarray(c) + r * (l[j] * k).sum(-1)[..., None], n / np.linalg.norm(n, axis=-1, keepdims=True)
    return fl
def gliedmassen(arm, hand, LA, radien, HS, FING, GLIED, DAUM, ballen=(3.3, 1.8, 4.2), gelenk=2.3, k=.16, knoechel=0, falten=1., weite=1.):
    """arm(A, w): Stoff auf den gestreckten Arm; hand(M, P0, q, nr, FING): Oberfläche der Hand"""
    from fang import fangen, ARM, HAND; r = np.asarray(radien, float); r0 = r[0]; f = Feld((-5, -LA - 3.6, -5), (5, r0 + 1.5, 5), .09); f.ell((0, -.2, 0), (r0 * 1.03, r0 * 1.05, r0 * 1.03)); f.strang([(0, -(LA - .3) * i / (len(r) - 1), 0) for i in range(len(r))], list(r), .5, n=24)
    if weite: e = r[-1]; f.strang([(0, -LA + .9, 0), (0, -LA - 3, 0)], [e * .84, e * .88], .1, n=6, minus=True)
    A = f.netz(220000, 1); p = A['p']; w = np.arctan2(p[:, 0], p[:, 2]); q_ = LA / 18.4
    if falten: fa = falten * (.20 * np.exp(-((p[:, 1] + 9 * q_) / 3.0) ** 2) * np.sin(p[:, 1] * 2.3 + 1.2 * np.sin(w * 2 + 1) + rausch(p, .3, 3)) + .11 * np.exp(-((p[:, 1] + 14.5 * q_) / 2) ** 2) * np.sin(p[:, 1] * 3 + 1.1 * np.sin(w * 2)) + .07 * rausch(p, .5, 9)); A['p'] = p + A['n'] * fa[:, None].astype(F)
    arm(A, w); vorher = {o.name for o in bpy.context.scene.objects}; s = HS
    f, kn, dv = handfeld(FING, GLIED, DAUM, ballen, gelenk, k, .06, knoechel); M = f.netz(190000, 1); q = M['p'] * s; pickle.dump(dict(p=q, w=handgewicht(M['p'], kn, dv, DAUM[3])), open(E['Z'] + '/handgewicht.pkl', 'wb')); M['p'] = q; hand(M, q / s, q, kn)
    licht(); kamera((0, -1.5, 82), (0, -6, 6), 74, 1.1, (0, 1, 5)); B0 = [o for o in bpy.context.scene.objects if o.type in ('MESH', 'CURVES') and o.name != 'tisch']; ar = [o for o in B0 if o.name in vorher]; hd = [o for o in B0 if o.name not in vorher]; na = lambda L: tuple({o.name.split('.')[0] for o in L})
    if os.environ.get('PROBE'):
        import studio; studio.EXP = None; import mathutils as mu
        for o in hd: o.location = B((9, 4, 0), True); o.rotation_euler = (math.radians(38), 0, 0); o.scale = (1.5,) * 3
        for o in ar: o.location = B((-7, 8, 0), True)
        bpy.context.scene.camera.data.lens *= 1.2; studio.bild(AUS, W, H, PR, .15); sys.exit()
    for o in hd: o.hide_render = True
    fangen(E['Z'] + '/arm', W, H, PR, {'arm': dict(teile=na(ar), stellungen=ARM((0, 3, 5)))}, 1.0)
    for o in hd: o.hide_render = False
    for o in ar: o.hide_render = True
    bpy.context.scene.camera.data.lens *= 1.5 * min(1.35, .438 / s * 1.0 if s > .438 else 1.0); fangen(E['Z'] + '/hand', W, H, PR, {'hand': dict(teile=na(hd), stellungen=HAND((0, -4, 8)))}, 1.0); sys.exit()
def tastballen(P0, n, FING, DAUM, gross=1.8):
    """Gewicht der nackten Ballen auf der Handfläche und an den Fingerspitzen"""
    pol = np.zeros(len(P0)); x, y, z, r, L = DAUM; d = sum(L) - .6
    for o, r_ in [((0, -1.6, 3.0), gross)] + [((q[0], -.75, 5.7 + q[2] * 5.9), .72) for q in FING if q] + [((x + math.sin(AB) * d, -1.3, z + math.cos(AB) * d), .85)]: pol = np.maximum(pol, stufe(r_ + .35, r_ - .15, np.linalg.norm((P0 - v(*o)) * (1, .6, 1), axis=1)))
    return pol * stufe(-.2, -.5, n[:, 1])
def fertig(kopf, gruppen):
    """kopf: Namen der Teile mit Mienen; gruppen: weitere Gruppen name -> Teile"""
    from fang import fangen, DREI; licht(); cam = auge_auf(None); pr = os.environ.get('PROBE'); SK, OFF = E['SK'], np.asarray(E['OFF'], float)
    if pr:
        import studio; studio.EXP = None; cam.data.lens *= {'nah': 1.45, 'ganz': .95}.get(pr, 1)
        if pr == 'nah': cam.rotation_euler.x += (OFF[1] + 1.2 - E['kam'][2]) / 82
        g = float(os.environ.get('WINKEL', 0))
        if g: import mathutils as mu; z = mu.Vector((0, 0, cam.location.z)); cam.matrix_world = mu.Matrix.Translation(z) @ mu.Matrix.Rotation(math.radians(g), 4, 'Z') @ mu.Matrix.Translation(-z) @ (bpy.context.view_layer.update() or cam.matrix_world)
        studio.bild(AUS, W, H, PR, .15); sys.exit()
    if TEIL == 'gesicht': (x0, x1), (y0, y1) = E['kast']; k = ((x0 * SK + OFF[0] - .5, x1 * SK + OFF[0] + .5), (y0 * SK + OFF[1] - .4, y1 * SK + OFF[1] + .5), (4., 4.)); fangen(f"{E['Z']}/m_{MIENE}", W, H, PR, {'gesicht': dict(teile=kopf, stellungen=DREI[:1], kasten=k)}, E.get('lupe', .93)); sys.exit()
    fangen(f"{E['Z']}/voll", W, H, PR, {'kopf': dict(teile=kopf, stellungen=DREI), **{g: dict(teile=t, stellungen=DREI) for g, t in gruppen.items()}}, E.get('lupe', .93), .8)
