from glieder import *; from buehne import buehne; from fang import *
W, H, PR = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]); DICHT = float(sys.argv[5]); rng = np.random.default_rng(7); LA = 18.4; SCHW, OR = farbe('#241513'), farbe('#e4560f'); fm = haarmat('fell2', .32, .5); hm = mat('haut2', Roughness=.6); nach_farbe(hm)
f = Feld((-4, -21, -4), (4, 4, 4), .09); f.ell((0, -.3, 0), (2.35, 2.6, 2.35)); f.strang([(0, 0, 0), (0, -4.6, 0), (0, -9, 0), (0, -13, 0), (0, -LA, 0)], [2.3, 2.0, 1.8, 1.55, 1.2], .6, n=20); A = f.netz(110000, 1); p = A['p']; gr = -9.6 + 1.0 * rausch(p, .8, 3) + .5 * rausch(p, 2.2, 4)
c = misch(np.tile(OR, (len(p), 1)), SCHW * 1.05, stufe(gr + .5, gr - .7, p[:, 1])); objekt('arm', p, A['t'], hm, c * .6); fell('armfell', A, fm, int(170000 * DICHT), 1.25 - .55 * stufe(-7, -13, p[:, 1]), np.tile(v(0, -1, .05), (len(p), 1)), c, None, .018, .26, 6, .62, .6, .04, .07, 9)
FING, GLIED, DAUM = [[-2.5, .92, .92], None, [0, 1.0, 1.1], [2.5, .95, 1.04]], [3, 2.1, 1.7], [3, -.6, 2, 1.3, [2.9, 2.2, 1.5]]
f, kn, dv = handfeld(FING, GLIED, DAUM, (3.3, 1.8, 4.2), 2.3, .4); M = f.netz(150000, 1); s = .438; q = M['p']; W_ = handgewicht(q, kn, dv, DAUM[3]); pickle.dump(dict(p=q * s, w=W_), open('/tmp/fg_fips/handgewicht.pkl', 'wb')); M = dict(p=q * s, n=M['n'], t=M['t'], ao=M['ao']); q = M['p']
unter = stufe(-.2, -.5, M['n'][:, 1]); pol = np.zeros(len(q)); P0 = q / s
for o, r_ in [((0, -1.6, 3.0), 1.9)] + [((x, -.75, 5.7 + l * 5.7), .85) for x, _, l in [w for w in FING if w]] + [((x, -.8, 5.7 + l * 1.4), .7) for x, _, l in [w for w in FING if w]] + [((3 + math.sin(AB) * 5.6, -1.3, 2 + math.cos(AB) * 5.6), .9)]: pol = np.maximum(pol, stufe(r_ + .35, r_ - .15, np.linalg.norm((P0 - v(*o)) * (1, .6, 1), axis=1)))
pol = pol * unter; c = misch(np.tile(SCHW * 1.1, (len(q), 1)), farbe('#6b3d38'), pol); kam = np.tile(v(0, 0, 1), (len(q), 1)); objekt('hand', q, M['t'], hm, misch(c * .75, c, pol)); fell('handfell', M, fm, int(120000 * DICHT), .42, kam, c, 1 - .97 * pol, .013, .22, 5, .45, .3, .03, .08, 9)
kr = mat('kralle', Base_Color='#120c0b', Roughness=.25)
for w in FING:
    if w: x, r_, l = w; e = 5.7 + l * 6.8; loft('kr', [(x * s, .18 * s, (e + .5) * s), (x * s, .12 * s, (e + 1.2) * s), (x * s, -.5 * s, (e + 1.9) * s)], [.2, .15, .03], kr, 10, 14)
buehne(rng); kamera((0, 1.5, 78), (0, -6, 6), 72, .95, (0, 0, 6.6)); B0 = [o for o in bpy.context.scene.objects if o.type in ('MESH', 'CURVES')]
for o in B0: o.hide_render = False
arme = [o for o in B0 if o.name.startswith('arm')]; haende = [o for o in B0 if o.name.startswith(('hand', 'kr'))]
import mathutils as mu
for o in haende: o.hide_render = True
fangen('/tmp/fg_fips/arm', W, H, PR, {'arm': dict(teile=('arm', 'armfell'), stellungen=ARM((0, 3, 5)))}, 1.0)
for o in haende: o.hide_render = False
for o in arme: o.hide_render = True
bpy.context.scene.camera.data.lens *= 1.5
fangen('/tmp/fg_fips/hand', W, H, PR, {'hand': dict(teile=('hand', 'handfell', 'kr'), stellungen=HAND((0, -4, 8)))}, 1.0)
