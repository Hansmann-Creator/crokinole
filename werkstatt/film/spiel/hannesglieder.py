from glieder import *; from buehne import buehne; from fang import *
W, H, PR = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]); DICHT = float(sys.argv[5]); rng = np.random.default_rng(7); LA = 21.0; s = 1.3 / 2.17
HAUT, ROT = farbe('#e2a27e'), farbe('#cf5f4a'); st = mat('flanell', Roughness=.9, Sheen_Weight=.12, Sheen_Roughness=.4, Specular_IOR_Level=.15); nach_farbe(st); relief(st, .35, 60, 3, .008)
f = Feld((-6, -24, -6), (6, 6, 6), .1); f.ell((0, -.4, 0), (4.1, 4.3, 4.1)); f.strang([(0, 0, 0), (0, -5, 0), (0, -10, 0), (0, -15, 0), (0, -LA + 1.2, 0)], [3.9, 3.5, 3.2, 2.75, 2.35], 1, n=20); q = f.punkte((slice(None),) * 3); w = np.arctan2(q[:, 0], q[:, 2])
fal = .30 * np.exp(-((q[:, 1] + 10) / 2.6) ** 2) * np.sin(q[:, 1] * 2.5 + 1.2 * np.sin(w * 2 + 1) + rausch(q, .3, 3)) + .20 * np.exp(-((q[:, 1] + 17.2) / 2.2) ** 2) * np.sin(q[:, 1] * 3.2 + 1.1 * np.sin(w * 2) + rausch(q, .4, 4)) + .16 * rausch(q, .3, 9); f.d += fal.reshape(f.d.shape).astype(F); A = f.netz(200000, 1); p = A['p']; w = np.arctan2(p[:, 0], p[:, 2]) * 3.31
def karo(a, b):
    T = lambda t, per, br, w=.05: stufe(br + w, br, np.abs(((t / per) % 1) - .5) * per); R_, D_, H_ = farbe('#a8231f'), farbe('#241417'), farbe('#e8c98a'); c = np.tile(R_, (len(a), 1)); c = misch(c, D_, .52 * T(a, 5.2, 1.25)); c = misch(c, D_, .52 * T(b, 5.2, 1.25)); c = misch(c, H_, .5 * T(a + 2.6, 5.2, .13)); return misch(c, H_, .5 * T(b + 2.6, 5.2, .13))
c = karo(w, p[:, 1]) * (.55 + .45 * A['ao'])[:, None]; objekt('arm', p, A['t'], st, c)
ma = mat('manschette', Roughness=.9, Sheen_Weight=.3); nach_farbe(ma); relief(ma, .35, 60, 3, .008); f = Feld((-4, -23, -4), (4, -17, 4), .07); f.strang([(0, -LA + 1.7, 0), (0, -LA + .1, 0), (0, -LA - .75, 0)], [2.45, 2.62, 2.5], 0, n=8); f.strang([(0, -LA - .3, 0), (0, -LA - 4, 0)], [2.0, 2.0], .15, n=5, minus=True); f.strang([(0, -LA + 9, 0), (0, -LA + 1.3, 0)], [2.2, 2.2], .15, n=5, minus=True); q = f.netz(50000, 1); p = q['p']; cm = karo(np.arctan2(p[:, 0], p[:, 2]) * 3.31, p[:, 1] + 1.5) * .8 * (.6 + .4 * q['ao'])[:, None]; objekt('manschette', p, q['t'], ma, cm)
FING, GLIED, DAUM = [[-3.05, 1.12, .80], [-1.03, 1.2, .92], [1.05, 1.22, .95], [3.1, 1.17, .86]], [3.4, 2.4, 1.9], [2.7, -.5, 2.2, 1.6, [3.2, 2.5, 1.7]]
f, kn, dv = handfeld(FING, GLIED, DAUM, (3.9, 2.0, 4.1), 2.55, .22, knoechel=1); M = f.netz(190000, 1); P0 = M['p']; W_ = handgewicht(P0, kn, dv, DAUM[3]); pickle.dump(dict(p=P0 * s, w=W_), open('/tmp/fg_hannes/handgewicht.pkl', 'wb')); q = P0 * s; rot = np.zeros(len(q))
for x, r_, l in FING:
    for o, g in ((v(x, 1.0, 5.6), 1.0), (v(x, .9, 5.7 + 3.4 * l), .75), (v(x, 0, 5.7 + 7.5 * l), 1.0)): rot += np.exp(-(np.linalg.norm(P0 - o, axis=1) / g) ** 2)
c = misch(np.tile(HAUT * .98, (len(q), 1)), ROT, .42 * np.clip(rot, 0, 1)) * (1 + .05 * rausch(P0, .8, 3))[:, None] * (.72 + .28 * M['ao'])[:, None]; hm = mat('hand', Roughness=.5, Subsurface_Weight=1., Subsurface_Scale=.018, Subsurface_Radius=(1, .32, .16)); nach_farbe(hm); relief(hm, .35, 95, 5, .004, 'voronoi'); objekt('hand', q, M['t'], hm, c)
fell('handhaar', dict(p=q, n=M['n'], t=M['t'], ao=M['ao']), haarmat('hh', .4), 1500, .7, np.tile(v(.2, 0, 1), (len(q), 1)), np.tile(farbe('#d98a4a'), (len(q), 1)), stufe(.5, .9, M['n'][:, 1]) * stufe(4.4, 2, P0[:, 2]), .012, .3, 6, .3, .5, .1, .2, 5)
nm = mat('nagel', Base_Color='#f0bfa4', Roughness=.22, Coat_Weight=.7, Subsurface_Weight=.5, Subsurface_Scale=.02)
for x, r_, l in FING: kugel('nagel', v(x, r_ * .52, 5.7 + 7.15 * l + .15) * s, (.36, .16, .44), nm, 18, dreh(.22, 0, 0))
e = v(2.7, -.5, 2.2) + dv * 6.9; kugel('nagel', (e + v(0, 1.0, 0)) * s, (.42, .16, .5), nm, 18, dreh(0, AB, 0) @ dreh(.18, 0, 0))
buehne(rng); kamera((0, 2.5, 82), (0, -6, 6), 64, .95, (0, 0, 6.6)); B0 = [o for o in bpy.context.scene.objects if o.type in ('MESH', 'CURVES')]; arme = [o for o in B0 if o.name.startswith(('arm', 'manschette'))]; haende = [o for o in B0 if o.name.startswith(('hand', 'nagel'))]
for o in haende: o.hide_render = True
fangen('/tmp/fg_hannes/arm', W, H, PR, {'arm': dict(teile=('arm', 'manschette'), stellungen=ARM((0, 5, 5)))}, 1.0)
for o in haende: o.hide_render = False
for o in arme: o.hide_render = True
bpy.context.scene.camera.data.lens *= 1.5
fangen('/tmp/fg_hannes/hand', W, H, PR, {'hand': dict(teile=('hand', 'handhaar', 'nagel'), stellungen=HAND((0, -4, 8)))}, 1.0)
