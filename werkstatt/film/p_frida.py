"""Frida: aus Knete geformt, mit Fingerabdrücken in der Haut, Locken aus gedrehter Wolle, Drahtbrille und grob gestricktem Senfpulli; das Haarband trägt die Steinfarbe."""
from menschen import *
FING, GLIED, DAUM = [[-2.25, 0.7, 0.92], [-0.75, 0.71, 1.06], [0.75, 0.71, 1.1], [2.25, 0.7, 1.0]], [3, 2.1, 1.7], [2.6, -.55, 2, 1.1, [2.6, 2.1, 1.5]]
rng = beginn('frida', SK=1.02, OFF=(0, -.6, .3), A=(1.92, .45, 2.45, 1.32), KIPP=.24, NEIG=.05, LO=.60, LU=.50, Z0=-11.5, gelenk=(0, -3.2, -.7), hals_y=(-4.6, -7.4), kast=((-4.7, 4.7), (-5.7, 4.4)), mund=dict(y=-2.75, z=2.4, auf=.78, ecke=.75, breit=.92, lb=1.2, dick=.07, zahnz=1.75), LS=17.0, HS=.40, FING=FING, GLIED=GLIED, DAUM=DAUM, schulter=(8.6, 19.8), kam=(74, -1.5, -4.6))
HAUT, DUNK, ROT = [farbe(q) for q in ('#9a5a38', '#5f3120', '#a8453a')]; BL = farbe('#1d5fae'); SENF = farbe('#c08a2a'); gm = garn(); LIPP = farbe('#8e3b38')
def knete(name, a=.5):
    """Knetmasse: weich glänzend, mit feinen Papillarlinien und Druckstellen"""
    m = mat(name, Roughness=.42, Subsurface_Weight=.5, Subsurface_Scale=.03, Specular_IOR_Level=.45, Coat_Weight=.12, Coat_Roughness=.35); nach_farbe(m); t = m.node_tree; co = knoten(m, 'ShaderNodeTexCoord'); no = knoten(m, 'ShaderNodeTexNoise', Scale=2.2); mv = knoten(m, 'ShaderNodeVectorMath', operation='MULTIPLY_ADD'); t.links.new(co.outputs['Object'], no.inputs['Vector']); t.links.new(no.outputs['Color'], mv.inputs[0]); mv.inputs[1].default_value = (.5,) * 3; t.links.new(co.outputs['Object'], mv.inputs[2]); wa = knoten(m, 'ShaderNodeTexWave', Scale=26); wa.wave_type = 'RINGS'; t.links.new(mv.outputs[0], wa.inputs['Vector'])
    n2 = knoten(m, 'ShaderNodeTexNoise', Scale=7); t.links.new(co.outputs['Object'], n2.inputs['Vector']); mr = knoten(m, 'ShaderNodeMapRange'); mr.inputs[1].default_value = .50; mr.inputs[2].default_value = .62; mr.inputs[3].default_value = 0; mr.inputs[4].default_value = .5; t.links.new(n2.outputs[0], mr.inputs[0]); mu_ = knoten(m, 'ShaderNodeMath', operation='MULTIPLY'); t.links.new(wa.outputs['Fac'], mu_.inputs[0]); t.links.new(mr.outputs[0], mu_.inputs[1]); ad = knoten(m, 'ShaderNodeMath', operation='ADD'); t.links.new(mu_.outputs[0], ad.inputs[0]); t.links.new(n2.outputs[0], ad.inputs[1]); b = knoten(m, 'ShaderNodeBump', Strength=a, Distance=.012); t.links.new(ad.outputs[0], b.inputs['Height']); t.links.new(b.outputs[0], t.nodes['Principled BSDF'].inputs['Normal']); return m
if TEIL == 'glieder':
    def arm(A, w):
        P = A['p']; k = mat('kern', Roughness=.95); nach_farbe(k); objekt('arm', P, A['t'], k, np.tile(SENF * .45, (len(P), 1))); LA = 17.0; rad = lambda y: np.interp(-y, [0, 5, 10, 14, 15.4, 16.6], [1.85, 1.75, 1.7, 1.75, 1.6, 1.4])
        def fl(u, v_): a = 2 * np.pi * u; y = -LA + .4 + v_ * (LA + .4); r = rad(y) * np.where(y > 0, np.sqrt(np.clip(1 - (y / 1.9) ** 2, .05, 1)), 1) + .10 + .10 * np.sin(y * 1.7 + 1.2 * np.sin(a)) + .10 * np.abs(np.sin(a * 11)) * (y < -LA + 2.6); return np.stack([r * np.sin(a), y, r * np.cos(a)], -1), np.stack([np.sin(a), 0 * a, np.cos(a)], -1)
        q = maschen('arm', fl, 24, 42, gm, lambda u, v_: np.tile(SENF, (len(u), 1)), True, .17, .18); flusen('armfl', q, haarmat('flaum', .5, .6), int(16000 * DI), '#dcae58', .42, .006)
    def hand(M, P0, q, kn):
        m = knete('hhand', .5); c = np.tile(HAUT, (len(q), 1)) * (1 + .04 * rausch(P0, .9, 3))[:, None]; c = misch(c, farbe('#c48a6c'), .7 * stufe(.1, -.6, M['n'][:, 1])); c = misch(c, DUNK, .35 * np.max([np.exp(-(np.linalg.norm(P0 - b, axis=1) / .75) ** 2) for ok, a, b in kn[1:] if ok], 0) * (M['n'][:, 1] > 0)); objekt('hand', q, M['t'], m, c); nm = mat('nagel', Base_Color='#c4463f', Roughness=.2, Coat_Weight=.7)
        for x, r_, l in FING: kugel('nagel', (x * .40, .50 * .40 * r_ * 1.25, (5.7 + 6.3 * l) * .40), (.52 * r_ * .40, .09, .68 * r_ * .40), nm, 20)
    gliedmassen(arm, hand, 17.0, [1.8, 1.75, 1.65, 1.65, 1.35], .40, FING, GLIED, DAUM, (2.95, 1.7, 4.0), 1.9, .15, .7, 0, .5)
def formen(f): menschenkopf(f, nase=.92, wange=1.0, kinn=.95, breit=.98, ohr=.85, stirn=.8, nz=4.55)
K, q = kopfnetz(formen, (-6.2, -9.5, -6.2), (6.2, 7, 7)); P, N = K['p'], K['n']; x, y, z, ax = q['x'], q['y'], q['z'], q['ax']; r1, r2 = q['r1'], q['r2']; P0_ = P.copy()
C = np.tile(HAUT, (len(P), 1)) * (1 + .03 * r2)[:, None]; C = misch(C, farbe('#b47450'), .5 * stufe(1.2, 3.4, y) * (z > 1)); C = misch(C, ROT, .55 * np.exp(-(np.hypot(ax - 2.7, y + .9) / 1.0) ** 2) * (z > 1)); C = misch(C, ROT, .30 * np.exp(-(np.linalg.norm(P - v(0, -.9, 5.2), axis=1) / .9) ** 2)); C = misch(C, farbe('#8a5a6e'), .30 * stufe(1.9, 1.35, q['aug']) * stufe(.2, .9, y)); C = C * (.72 + .28 * stufe(.2, .85, K['ao']))[:, None]
lp = np.maximum(stufe(.38, .26, q['mu']) * stufe(1.25, .9, ax), stufe(-.36, -.24, q['offen'])) * (z > 2); C = misch(C, LIPP, lp); fr = np.random.default_rng(4).random((46, 2)); fr = np.column_stack([(fr[:, 0] - .5) * 6.4, -1.3 + 1.7 * fr[:, 1]]); vo = z > 1.6; b_ = cKDTree(P[vo][:, :2]).query(fr)[1]; dd = cKDTree(P[vo][b_]).query(P)[0]; C = misch(C, DUNK, .6 * stufe(.10, .05, dd) * stufe(1.5, 1.8, q['aug']))
lage(np.eye(3) * E['SK'], E['OFF']); haut = misch(C, farbe('#1c0d08'), np.maximum(q['lid'] * (.45 + .4 * (y > .6)), q['schluss'])); haut = misch(haut, farbe('#4a1416'), np.maximum(q['innen'], stufe(.09, .03, q['mu']))); objekt('kopf', P, K['t'], knete('haut', .26), haut)
br = mat('wolle', Base_Color='#24100b', Roughness=.9, Sheen_Weight=.4)
for s in (-1, 1): pt = np.array([(s * .75, 1.95 + BH + BN, 4), (s * 1.7, 2.45 + BH + BN * .3, 4), (s * 2.7, 2.25 + BH - BN * .4, 3.5), (s * 3.4, 1.7 + BH - BN * .7, 2.6)], float); o, nn = auf_flaeche(dict(p=P0_, n=N), np.column_stack([pt[:, :2], pt[:, 2]])); seil([tuple(a) for a in o + nn * .10], .17, br, 70, name='braue')
B_ = []
for s in (-1, 1):
    for i in range(9): g = -.75 + .19 * i; c = np.array([s * 1.92, .45, 2.45]); w0 = 0 if ZU else .55; d = v(s * math.sin(.24 + g), math.tan(w0) * (1 - .5 * abs(g)) - (.25 if ZU else 0), math.cos(.24 + g)); d = d / np.linalg.norm(d); u = np.linspace(0, 1, 7)[:, None]; B_.append(c + d * 1.42 + (d * .42 + v(s * .22 * (i > 3), .16 if not ZU else -.22, 0)) * u + v(0, .20 if not ZU else -.05, 0) * u ** 2)
straehnen('wimpern', np.array(B_), haarmat('wimper', .3, .3), np.tile(farbe('#120806'), (len(B_), 1)), .034, .25)
maulinnen('#b8524e', 6, .38, .34, '#f8f0e0', 1.75); augen(('#8a552e', '#3a1b0d', '#5e3418'), weit=.92, pup=.5); brille(1.86, .06, mat('gold', Base_Color='#d8a243', Metallic=1., Roughness=.22), .30, -.05)
# ---------- Locken: gedrehte Wollstränge; daneben schlichte Schläuche fürs Spielnetz ----------
WF = [mat('locke%d' % i, Base_Color=c, Roughness=.88, Sheen_Weight=.5, Sheen_Roughness=.4) for i, c in enumerate(('#3a1a10', '#4a2214', '#5c2c18'))]
import studio
def locke(o, n, laenge, r, dreh_, seed):
    rg = np.random.default_rng(seed); weg = np.array([0, -1, 0.]) * .9 + n * .55; pts = []; p = o - n * .3; d = n * 1.0 + np.array([0, .25, 0])
    for i in range(6): pts.append(p.copy()); p = p + d / np.linalg.norm(d) * laenge / 5; d = d * .45 + weg * .75 + rg.normal(size=3) * .18
    a = kurve(pts, 46).astype(float); t = np.gradient(a, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); h = np.cross(t, [0.3, .1, 1.]); h /= np.linalg.norm(h, axis=1, keepdims=True); g = np.cross(t, h); w = np.linspace(0, dreh_ * 2 * np.pi, 46) + rg.random() * 6; R_ = r * np.interp(np.linspace(0, 1, 46), [0, .2, .75, 1], [.6, 1, 1, .45]); q_ = a + (h * np.cos(w)[:, None] + g * np.sin(w)[:, None]) * R_[:, None]
    vorher = len(studio.AKTE); m = WF[rg.integers(3)]; loft('locke', q_[::1], np.full(46, r * .56) * np.interp(np.linspace(0, 1, 46), [0, .9, 1], [1, 1, .5]), m, 150, 9)
    if studio.EXP:
        del studio.AKTE[vorher:]; b = a[np.linspace(0, 45, 7).round().astype(int)]; V = []
        for i in range(7): k = np.linspace(0, 2 * np.pi, 6, endpoint=False); j = int(round(45 * i / 6)); V.append(b[i] + (h[j] * np.cos(k)[:, None] + g[j] * np.sin(k)[:, None]) * (R_[j] + r * .40))
        studio.AKTE.append(dict(art='netz', name='locke', V=studio._raum(np.concatenate(V)), T=gitter(7, 6, True), farben=None))
rg = np.random.default_rng(12); n_ = 1700; i = np.arange(n_) + .5; ph = np.arccos(1 - 2 * i / n_); th = np.pi * (1 + 5 ** .5) * i; dirs = np.column_stack([np.sin(ph) * np.sin(th), np.cos(ph), np.sin(ph) * np.cos(th)]); alle = []
for d in dirs:
    o = np.array([0, 1.3, -1.0]) + d * [4.7, 4.9, 4.5]; vorne = o[2] > 1.6 - .25 * abs(o[0])
    if vorne and o[1] < 4.1 + .10 * abs(o[0]) or o[1] < -2.4 or o[2] > 0.4 and abs(o[0]) < 4.3 and o[1] < 3.6: continue
    alle.append((o, d))
wahl = [0]; Q_ = np.array([a for a, _ in alle]); dm = np.linalg.norm(Q_ - Q_[0], axis=1); ANZ = 60 if NAHDRAN or not FEIN else 175
while len(wahl) < min(ANZ, len(Q_)): k = int(dm.argmax()); wahl.append(k); dm = np.minimum(dm, np.linalg.norm(Q_ - Q_[k], axis=1))
for j, k in enumerate(wahl): o, d = alle[k]; unten_ = stufe(3.5, -1, np.array([o[1]]))[0]; locke(o, d, 2.2 + 2.6 * unten_ + rg.random() * .8, .42 + .14 * rg.random() + (.20 if ANZ < 100 else 0), 2.6 + 1.5 * unten_ + rg.random(), j)
kap = Feld((-6.5, -4.5, -7), (6.5, 7.5, 5), .10); kap.ell((0, 1.3, -1.0), (4.75, 4.95, 4.45)); kap.ell((0, -3.4, 3.4), (3.9, 6.6, 4.1), .6, minus=True); KA = kap.netz(40000, 1); objekt('haarkern', KA['p'], KA['t'], mat('hk', Base_Color='#2a120b', Roughness=.95))
hb = webstoff('band', .06, .3, sheen=.3); w = np.linspace(-1.75, 1.75, 90); bv = np.concatenate([np.stack([6.15 * np.sin(w) * 1.02, 1.0 + 5.95 * np.cos(w) + dy * .05, 1.1 + dz + .0 * w - .5 * np.abs(np.sin(w))], -1) + np.stack([np.sin(w), np.cos(w), 0 * w], -1) * (dr - .62 * dz) for dy, dz, dr in ((0, -.85, .0), (0, -.45, .16), (0, 0, .22), (0, .45, .16), (0, .85, 0))]); o = objekt('haarband', bv, gitter(5, 90), hb, np.tile(BL, (len(bv), 1))); mit_uv(o, np.column_stack([np.tile(w * 5.7, 5), np.repeat([0, .45, .9, 1.35, 1.8], 90)])); mo = o.modifiers.new('d', 'SOLIDIFY'); mo.thickness = .02; sb_ = o.modifiers.new('s', 'SUBSURF'); sb_.levels = sb_.render_levels = 2
f = Feld((-2.4, 5.6, -1), (2.4, 10, 3.6), .06); [f.strang([(0, 7.25, 1.1), (s * 1.2, 7.95, 1.2), (s * 1.8, 8.5, 1.1)], [.42, .55, .12], .2, n=12) for s in (-1, 1)]; f.ell((0, 7.25, 1.15), (.52, .45, .62), .15); KN = f.netz(30000, 1); tuch(KN, BL, KN['p'][:, :2], hb, None, name='haarband', fleck=.04); lage()
# ---------- Pulli ----------
NG = not (FEIN and not NAHDRAN); h_ = .16 if NG else .09; f = Feld((-10, -27, -8), (10, -5, 8), h_); f.ell((0, -13.6, -1.4), (4.3, 5.0, 3.5)); f.ell((0, -20.5, -1.2), (4.9, 6.4, 4.4), 3)
for s in (-1, 1): f.ell((s * 3.8, -10.3, -1.4), (2.0, 1.9, 2.0), 1.4)
T = f.netz(70000 if NG else 160000, 1.2); fl = richtungsflaeche(T, (0, -14.2, -1.3), 1.05, -1.40); kk = mat('kern', Roughness=.95); nach_farbe(kk); objekt('mantel', T['p'] - T['n'] * .05, T['t'], kk, np.tile(SENF * .45, (len(T['p']), 1)))
def flz(u, w):      # Zopf vorn: zwei Stränge, die sich umeinander legen
    o, n = fl(u, w); a = ((u - .25 + .5) % 1 - .5) * 2 * np.pi * 4.6; wi = w * 34; h1 = np.exp(-((a - .62 * np.sin(wi)) / .52) ** 2) * (.6 + .4 * np.cos(wi)); h2 = np.exp(-((a + .62 * np.sin(wi)) / .52) ** 2) * (.6 - .4 * np.cos(wi)); k = np.maximum(h1, h2) * .62 - .16 * np.exp(-((np.abs(a) - 1.55) / .22) ** 2); return o + n * k[:, None], n
q_ = maschen('pulli', flz, 76, 38, gm, lambda u, w: np.tile(SENF, (len(u), 1)), True, .19, .19); flusen('pullifl', q_, haarmat('flaum', .5, .6), int(16000 * DI), '#dcae58', .45, .006)
def rolli(u, w): a = 2 * np.pi * u; ph = (w - .5) * 2.8; rr = 2.35 + .85 * np.cos(ph) + .07 * np.cos(a * 28); return np.stack([rr * 1.05 * np.cos(a), -8.0 + 1.25 * np.sin(ph) - .25 * np.sin(a), rr * np.sin(a) - 1.4], -1), np.stack([np.cos(ph) * np.cos(a), np.sin(ph), np.cos(ph) * np.sin(a)], -1)
q_ = maschen('rolli', rolli, 48, 10, gm, lambda u, w: np.tile(SENF, (len(u), 1)), True, .19, .2); U, V_ = np.meshgrid(np.linspace(0, 1, 140, endpoint=False), np.linspace(0, 1, 20), indexing='ij'); o, nn = rolli(U.ravel(), V_.ravel()); objekt('schalkern', (o - nn * .2).reshape(140, 20, 3).transpose(1, 0, 2).reshape(-1, 3), gitter(20, 140, True), mat('kern2', Base_Color='#5e430f', Roughness=.95))
fertig(('kopf', 'braue', 'wimpern', 'zahn', 'zunge'), {'mantel': ('mantel', 'pulli', 'pullifl', 'rolli', 'schalkern'), 'haar': ('locke', 'haarkern'), 'band': ('haarband',), 'brille': ('brille',)})
