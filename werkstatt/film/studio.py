"""Werkbank für die Vorschaubilder: Abstandsfeld -> Netz, Fell aus einzelnen Haaren, echte Maschen, Augen, Licht, Kamera (Blender, Cycles).
Modelliert wird mit x nach rechts, y nach oben, z zur Kamera; in Blender wird daraus (x, -z, y), alles durch 10."""
import os, pickle, bpy, numpy as np, math, sys, time
from form import *
from scipy.spatial import cKDTree
TR = [np.eye(3), np.zeros(3)]
def lage(R=None, t=(0, 0, 0)): TR[0] = np.eye(3) if R is None else np.asarray(R, float); TR[1] = np.asarray(t, float)
def B(p, roh=False):
    p = np.asarray(p, np.float64)
    if not roh: p = p @ TR[0].T + TR[1]
    return np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1) / 10
def neu():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.render.threads_mode = 'AUTO'; return s
def lin(h):
    c = farbe(h) if isinstance(h, str) else np.asarray(h, float); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def mat(name, **k):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    for q, w in k.items():
        q = q.replace('_', ' ')
        if isinstance(w, str): w = (*lin(w), 1)
        b.inputs[q].default_value = w
    return m
def knoten(m, art, **k):
    n = m.node_tree.nodes.new(art)
    for q, w in k.items():
        if q in n.bl_rna.properties: setattr(n, q, w)
        else: n.inputs[q].default_value = w
    return n
def nach_farbe(m, attr='farbe', eingang='Base Color'):
    a = knoten(m, 'ShaderNodeAttribute', attribute_name=attr); m.node_tree.links.new(a.outputs['Color'], m.node_tree.nodes['Principled BSDF'].inputs[eingang]); return a
def relief(m, stark=0.2, skala=60, detail=6, dist=0.01, art='noise'):
    """feine Unebenheit"""
    t = m.node_tree; co = knoten(m, 'ShaderNodeTexCoord'); n = knoten(m, 'ShaderNodeTexNoise' if art == 'noise' else 'ShaderNodeTexVoronoi', Scale=skala)
    if art == 'noise': n.inputs['Detail'].default_value = detail
    b = knoten(m, 'ShaderNodeBump', Strength=stark, Distance=dist); t.links.new(co.outputs['Object'], n.inputs['Vector']); t.links.new(n.outputs[0], b.inputs['Height']); t.links.new(b.outputs[0], t.nodes['Principled BSDF'].inputs['Normal']); return n
def objekt(name, V, T, m, farben=None, glatt=True):
    me = bpy.data.meshes.new(name); me.from_pydata(B(V).tolist(), [], np.asarray(T).tolist()); me.update()
    if glatt: me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    if farben is not None: a = me.color_attributes.new('farbe', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.column_stack([lin(farben), np.ones(len(V))]).astype('f4').ravel())
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.append(m); return o
def aus_feld(f, ziel=400000, glatt=0.8): return f.netz(ziel, glatt)
def kugel(name, c, r, m, n=48, R=None):
    u = np.linspace(0, np.pi, n); w = np.linspace(0, 2 * np.pi, 2 * n, endpoint=False); U, W = np.meshgrid(u, w, indexing='ij'); p = np.stack([np.sin(U) * np.cos(W), np.cos(U), np.sin(U) * np.sin(W)], -1).reshape(-1, 3) * np.asarray(r)
    if R is not None: p = p @ R.T
    return objekt(name, p + np.asarray(c), gitter(n, 2 * n, True), m)
def gitter(a, b, rund=False):
    i, j = np.meshgrid(np.arange(a - 1), np.arange(b if rund else b - 1), indexing='ij'); i = i.ravel(); j = j.ravel(); k = (j + 1) % b; return np.stack([i * b + j, i * b + k, (i + 1) * b + k, (i + 1) * b + j], 1)
def loft(name, pts, rad, m, n=80, w=48, flach=1.0, zu=True):
    """Schlauch entlang einer Kurve"""
    p = kurve(pts, n).astype(float); r = np.maximum(kurve(rad, n), .001); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); h = np.array([0, 0, 1.]) if abs(t[0][2]) < .8 else np.array([0, 1., 0]); V = []
    for i in range(n): a = np.cross(t[i], h); a /= np.linalg.norm(a); h = np.cross(a, t[i]); w_ = np.linspace(0, 2 * np.pi, w, endpoint=False); V.append(p[i] + r[i] * (np.cos(w_)[:, None] * a + flach * np.sin(w_)[:, None] * h))
    return objekt(name, np.concatenate(V), gitter(n, w, True), m)

# ---------- Mitschrift für die Spielfassung ----------
AKTE = []; EXP = os.environ.get('EXP')
def _raum(V): return np.asarray(V, float) @ TR[0].T + TR[1]
def _dreh(V): return np.asarray(V, float) @ TR[0].T / np.linalg.norm(TR[0][0])
if EXP:
    _objekt = objekt
    def objekt(name, V, T, m, farben=None, glatt=True):
        b = m.node_tree.nodes.get('Principled BSDF'); q = lambda k: (list(b.inputs[k].default_value) if hasattr(b.inputs[k].default_value, '__len__') else b.inputs[k].default_value) if b else None
        AKTE.append(dict(art='netz', name=name, V=_raum(V), T=np.asarray(T), farben=None if farben is None else np.asarray(farben), grund=q('Base Color'), rauh=q('Roughness'), metall=q('Metallic'), lack=q('Coat Weight'))); return _objekt(name, V, T, m, farben, glatt)
# ---------- Haare ----------
def haarmat(name, rauh=.32, radial=.45, zufall=.12, coat=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.remove(t.nodes['Principled BSDF']); h = knoten(m, 'ShaderNodeBsdfHairPrincipled', parametrization='COLOR'); h.inputs['Roughness'].default_value = rauh; h.inputs['Radial Roughness'].default_value = radial; h.inputs['Random Roughness'].default_value = .2; h.inputs['Coat'].default_value = coat
    a = knoten(m, 'ShaderNodeAttribute', attribute_name='farbe'); t.links.new(a.outputs['Color'], h.inputs['Color']); t.links.new(h.outputs[0], t.nodes['Material Output'].inputs['Surface']); return m
def straehnen(name, P, m, farben, dick, spitz=.12):
    """P: (Haare, Punkte, 3)"""
    n, k, _ = P.shape
    if EXP: AKTE.append(dict(art='haar', name=name, P=_raum(P).astype('f4'), farben=np.asarray(farben, 'f4'), dick=np.broadcast_to(np.asarray(dick, 'f4').reshape(-1), (n,)) if np.size(dick) == n else np.full(n, dick, 'f4')))
    h = bpy.data.hair_curves.new(name); h.add_curves([k] * n); h.attributes['position'].data.foreach_set('vector', B(P).astype('f4').ravel())
    r = h.attributes.get('radius') or h.attributes.new('radius', 'FLOAT', 'POINT'); u = np.linspace(0, 1, k); prof = np.interp(u, [0, .5, 1], [1, .85, spitz]); d = np.broadcast_to(np.asarray(dick).reshape(-1, 1), (n, k)); r.data.foreach_set('value', (d * prof / 10).astype('f4').ravel())
    c = h.attributes.new('farbe', 'FLOAT_COLOR', 'CURVE'); c.data.foreach_set('color', np.column_stack([lin(np.clip(farben, 0, 1)), np.ones(n)]).astype('f4').ravel())
    h.set_types(type='CATMULL_ROM'); h.materials.append(m); o = bpy.data.objects.new(name, h); bpy.context.scene.collection.objects.link(o); return o
def streue(M, n, dichte, rng):
    """n Wurzeln auf dem Netz, dichte: Gewicht je Punkt"""
    p, t = M['p'].astype(float), M['t']; a, b, c = p[t[:, 0]], p[t[:, 1]], p[t[:, 2]]; A = np.linalg.norm(np.cross(b - a, c - a), axis=1) * dichte[t].mean(1); i = rng.choice(len(t), n, p=A / A.sum()); w = rng.random((n, 2)); f = w.sum(1) > 1; w[f] = 1 - w[f]; g = np.column_stack([1 - w.sum(1), w])
    mix = lambda q: (q[t[i]] * (g[:, :, None] if q.ndim > 1 else g)).sum(1); return mix, mix(p)
def fell(name, M, m, n, laenge, kamm, farben, dichte=None, dick=.02, hebt=.35, k=6, bueschel=.5, bgroesse=.45, schwer=.12, wirr=.08, seed=1, locke=0):
    """Fell: laenge, kamm (Richtung), farben, hebt je Netzpunkt. bueschel: wie stark Haarspitzen zu Strähnen zusammenlaufen"""
    if EXP: AKTE.append(dict(art='fell', name=name, p=_raum(M['p']), n=_dreh(M['n']), t=M['t'], ao=M['ao'], laenge=np.broadcast_to(laenge, (len(M['p']),)).copy(), kamm=_dreh(kamm), farben=np.asarray(farben), dichte=np.ones(len(M['p'])) if dichte is None else np.broadcast_to(dichte, (len(M['p']),)).copy()))
    rng = np.random.default_rng(seed); N0 = M['n'].astype(float); voll = lambda q: np.full(len(N0), q, float) if np.isscalar(q) else q; dichte = voll(1. if dichte is None else dichte); mix, R = streue(M, n, dichte, rng)
    N = mix(N0); N /= np.linalg.norm(N, axis=1, keepdims=True); K = mix(kamm); K -= N * (K * N).sum(1, keepdims=True); K /= np.maximum(np.linalg.norm(K, axis=1, keepdims=True), 1e-3); L = mix(voll(laenge)) * rng.uniform(.75, 1.12, n); H = mix(voll(hebt))[:, None]; C = mix(farben)
    D = K * (1 - H) + N * H + rng.normal(size=(n, 3)) * wirr; D /= np.linalg.norm(D, axis=1, keepdims=True); u = np.linspace(0, 1, k)[None, :, None]; Q = np.cross(D, N)
    P = R[:, None] - N[:, None] * .02 + D[:, None] * u * L[:, None, None] - N[:, None] * (u ** 2) * (L * (.16 + H[:, 0] * .25))[:, None, None] + (TR[0].T @ np.array([0, -1, 0.])) * (u ** 2) * (L * schwer)[:, None, None]
    if locke: ph = rng.random(n) * 6.28; P = P + locke * L[:, None, None] * u * (np.sin(u * 9 + ph[:, None, None]) * Q[:, None] + np.cos(u * 9 + ph[:, None, None]) * N[:, None])
    if bueschel:                                                   # jedes Haar neigt sich zu einem Leithaar in der Nähe
        g = rng.choice(n, max(8, int(n / 40)), replace=False); nah = cKDTree(R[g]).query(R, k=1); j = g[nah[1]]; w = bueschel * np.clip(1.4 - nah[0] / bgroesse, 0, 1) * rng.uniform(.6, 1, n); P = P + (P[j] - R[j][:, None] + (R[j] - R)[:, None] * .82 + R[:, None] - P) * (w[:, None, None] * u ** 1.3)
        C = C * (1 + .10 * (rng.random(n)[j] - .5))[:, None]
    C = C * rng.uniform(.88, 1.1, n)[:, None]; return straehnen(name, P, m, C, dick * rng.uniform(.7, 1.2, n))

# ---------- Augen ----------
def auge(c, r, blick, iris, name='auge', rim='#1c120c', weit=.62, pup=.42, seed=0, schlitz=None):
    """Augapfel mit vertiefter Iris und klarer Hornhaut. weit: Winkel der Iris, pup: Anteil der Pupille"""
    b = np.asarray(blick, float); b /= np.linalg.norm(b); x = np.cross([0, 1, 0], b); x /= np.linalg.norm(x); R = np.stack([x, np.cross(b, x), b], 1); nt, nw = 260, 360
    th = np.concatenate([np.linspace(0, weit * 1.08, 170), np.linspace(weit * 1.1, np.pi, 90)]); w = np.linspace(0, 2 * np.pi, nw, endpoint=False); T, W = np.meshgrid(th, w, indexing='ij'); rr = np.full_like(T, r); innen = T < weit; e = np.clip(T / weit, 0, 1)
    p = np.stack([np.sin(T) * np.cos(W), np.sin(T) * np.sin(W), np.cos(T)], -1) * r; tief = r * math.cos(weit) - .10 * r + .10 * r * e ** 2; p[..., 2] = np.where(innen, tief, p[..., 2]); rng = np.random.default_rng(seed)
    f = sum(np.sin(W * q + rng.random() * 6.28 + 1.5 * np.sin(e * 3 + q)) * a for q, a in ((23, .5), (41, .5), (67, .45), (97, .35), (151, .25))) / 2; f2 = np.sin(W * 13 + 2) * .5 + np.sin(W * 29) * .5
    hell, dunkel, ring = [np.asarray(farbe(q), float) for q in iris]; q = np.clip((e - pup) / (1 - pup), 0, 1); t = np.clip(1.15 - 1.0 * q + .34 * f + .1 * f2, 0, 1)[..., None]; col = dunkel * (1 - t) + hell * t; kra = np.exp(-((q - .22 - .05 * f2) / .1) ** 2)[..., None]; col = col * (1 - .5 * kra) + ring * .5 * kra; col = col * (1 + .28 * f[..., None])
    rand = stufe(.80, .97, e)[..., None]; col = col * (1 - rand * .93) + np.asarray(farbe(rim)) * rand * .93; ep = e if schlitz is None else e * np.hypot(np.cos(W) * schlitz[0], np.sin(W) * schlitz[1]); pu = 1 - stufe(pup - .025, pup + .02, ep)[..., None]; col = col * (1 - pu) + .004 * pu
    weiss = np.array([.93, .90, .875]); rot = stufe(.9, 1.7, T)[..., None]; w_ = weiss * (1 - rot * [.05, .22, .25]); lim = stufe(weit - .01, weit + .05, T)[..., None]; col = np.clip(np.where(innen[..., None], col, np.asarray(farbe(rim)) * (1 - lim) + w_ * lim), 0, 1)
    m = mat(name + 'W', Roughness=.35, Subsurface_Weight=.0, Specular_IOR_Level=.3); nach_farbe(m); objekt(name, p.reshape(-1, 3) @ R.T + c, gitter(nt, nw, True), m, col.reshape(-1, 3))
    # Hornhaut: durchsichtig, spiegelt nach Fresnel, wölbt sich über der Iris
    g = bpy.data.materials.new(name + 'H'); g.use_nodes = True; tt = g.node_tree; tt.nodes.remove(tt.nodes['Principled BSDF']); mi = knoten(g, 'ShaderNodeMixShader'); fr = knoten(g, 'ShaderNodeFresnel'); fr.inputs['IOR'].default_value = 1.5; tr = knoten(g, 'ShaderNodeBsdfTransparent'); gl = knoten(g, 'ShaderNodeBsdfAnisotropic'); gl.inputs['Roughness'].default_value = .02
    ge = knoten(g, 'ShaderNodeNewGeometry'); ma = knoten(g, 'ShaderNodeMath', operation='SUBTRACT'); ma.inputs[0].default_value = 1; tt.links.new(ge.outputs['Backfacing'], ma.inputs[1]); mu_ = knoten(g, 'ShaderNodeMath', operation='MULTIPLY'); tt.links.new(fr.outputs[0], mu_.inputs[0]); tt.links.new(ma.outputs[0], mu_.inputs[1]); tt.links.new(mu_.outputs[0], mi.inputs[0]); tt.links.new(tr.outputs[0], mi.inputs[1]); tt.links.new(gl.outputs[0], mi.inputs[2]); tt.links.new(mi.outputs[0], tt.nodes['Material Output'].inputs['Surface'])
    th = np.linspace(0, np.pi * .75, 120); T, W = np.meshgrid(th, np.linspace(0, 2 * np.pi, 128, endpoint=False), indexing='ij'); rr = r * (1.012 + .085 * (1 - stufe(0, weit * 1.25, T))); p = np.stack([np.sin(T) * np.cos(W), np.sin(T) * np.sin(W), np.cos(T)], -1) * rr[..., None]; o = objekt(name + 'H', p.reshape(-1, 3) @ R.T + c, gitter(120, 128, True)[:, ::-1], g); o.visible_shadow = False; o.hide_render = bool(os.environ.get('OHNEH'))

# ---------- echte Maschen ----------
def maschen(name, flaeche, nu, nv, m, farbe_uv, rund=False, dick=.3, hoch=.35, k=17, gerippt=None):
    """Glatt rechts gestrickt: jede Reihe v ein Faden, der Schlaufen zieht. flaeche(u, v) -> Ort, Normale; u, v in 0..1"""
    if EXP:
        U, V_ = np.meshgrid(np.linspace(0, 1, 97), np.linspace(0, 1, 21), indexing='ij'); o, n = flaeche(U.ravel() * (.99999 if rund else 1), V_.ravel()); uu, vv = np.meshgrid((np.arange(nu * 8) + .5) / nu / 8, (np.arange(nv * 8) + .5) / nv / 8); AKTE.append(dict(art='strick', name=name, V=_raum(o + n * hoch * .3), N=_dreh(n), a=97, b=21, nu=nu, nv=nv, bild=np.clip(farbe_uv(uu.ravel(), vv.ravel()), 0, 1).reshape(nv * 8, nu * 8, 3)))
    t = np.linspace(0, nu, nu * k + 1); P = []; C = []
    for j in range(nv):
        ph = 2 * np.pi * t; uu = t + .30 * np.sin(2 * ph) * 1.0 * .75; vv = j + .5 - 1.02 * .75 * np.cos(ph); tief = -np.cos(2 * ph) * .5
        o, n = flaeche((uu / nu) % 1 if rund else np.clip(uu / nu, 0, 1), np.clip(vv / nv, -.02, 1.02)); q = o + n * (tief * hoch)[:, None]; P.append(q); C.append(farbe_uv((t / nu), np.full_like(t, (j + .5) / nv)))
    n = len(t); h = bpy.data.hair_curves.new(name); h.add_curves([n] * nv); h.attributes['position'].data.foreach_set('vector', B(np.concatenate(P)).astype('f4').ravel()); r = h.attributes.get('radius') or h.attributes.new('radius', 'FLOAT', 'POINT'); r.data.foreach_set('value', np.full(n * nv, dick / 10, 'f4'))
    c = h.attributes.new('farbe', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.column_stack([lin(np.concatenate(C)), np.ones(n * nv)]).astype('f4').ravel()); h.set_types(type='CATMULL_ROM'); h.materials.append(m); o = bpy.data.objects.new(name, h); bpy.context.scene.collection.objects.link(o); return np.concatenate(P)
def garn(name='garn'):
    m = mat(name, Roughness=.85, Sheen_Weight=.5, Sheen_Roughness=.4, Specular_IOR_Level=.2); nach_farbe(m); return m
def flusen(name, P, m, n, farbe_, lang=.7, dick=.008, seed=3):
    P = np.asarray(P); P = P[np.isfinite(P).all(-1)]; rng = np.random.default_rng(seed); i = rng.integers(0, len(P), n); d = rng.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); e = rng.normal(size=(n, 3)) * .6; u = np.linspace(0, 1, 5)[None, :, None]; L = rng.uniform(.3, 1, n)[:, None, None] * lang; Q = P[i][:, None] + d[:, None] * u * L + e[:, None] * u ** 2 * L; return straehnen(name, Q, m, np.tile(farbe(farbe_), (n, 1)) * rng.uniform(.8, 1.2, (n, 1)), dick)

# ---------- Licht, Kamera, Bild ----------
def flaechenlicht(name, ort, ziel, gr, watt, f):
    d = bpy.data.lights.new(name, 'AREA'); d.shape = 'DISK'; d.size = gr; d.energy = watt; d.color = tuple(lin(f)); o = bpy.data.objects.new(name, d); bpy.context.scene.collection.objects.link(o); o.location = B(ort); import mathutils as mu; o.rotation_euler = (mu.Vector(B(ziel)) - o.location).to_track_quat('-Z', 'Y').to_euler(); o.visible_glossy = name != 'fuell'; return o
def platte(cam, ort, ziel, mm, weit=175., rand=1.3):
    """Hintergrund: die leere Weihnachtsstube aus dem Spiel, weit hinter der Figur, damit die Linse sie wirklich unscharf zeichnet"""
    w = os.environ.get('PLATTE')
    if not w: return
    from PIL import Image
    im = np.asarray(Image.open(w).convert('RGB'), float) / 255; h, b = im.shape[:2]; L = lin(im) ** 1.12 * 1.15; hell = im.min(-1, keepdims=True); L = L * (1 + 9 * np.clip((hell - .86) / .14, 0, 1) ** 2 * 1.6)
    from scipy.signal import fftconvolve; r_ = b * .0085; g_ = int(r_) + 1; yy, xx = np.mgrid[-g_:g_ + 1, -g_:g_ + 1]; K = np.clip(r_ + .5 - np.hypot(xx, yy), 0, 1); K /= K.sum(); L = np.pad(L, ((g_, g_), (g_, g_), (0, 0)), 'edge'); L = np.dstack([fftconvolve(L[..., q], K, 'valid') for q in range(3)]) * .52
    i = bpy.data.images.new('platte', b, h, float_buffer=True); i.colorspace_settings.name = 'Linear Rec.709'; i.pixels.foreach_set(np.dstack([L, np.ones((h, b))])[::-1].astype('f4').ravel()); m = mat('platte', Base_Color='#000000'); t = m.node_tree; t.nodes.remove(t.nodes['Principled BSDF']); e = knoten(m, 'ShaderNodeEmission'); x = knoten(m, 'ShaderNodeTexImage'); x.image = i; t.links.new(x.outputs[0], e.inputs[0]); t.links.new(e.outputs[0], t.nodes['Material Output'].inputs['Surface'])
    o, z = np.asarray(ort, float), np.asarray(ziel, float); f = z - o; f /= np.linalg.norm(f); r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f); hh = weit * 18 / mm * rand; hb = hh * b / h; c = o + f * weit; P = np.array([c - r * hb - u * hh, c + r * hb - u * hh, c + r * hb + u * hh, c - r * hb + u * hh])
    me = bpy.data.meshes.new('platte'); me.from_pydata([tuple(B(p)) for p in P], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(); uv.data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1]); me.materials.append(m); q = bpy.data.objects.new('platte', me); bpy.context.scene.collection.objects.link(q); q.visible_diffuse = False; q.visible_shadow = False
def kamera(ort, ziel, mm=70, blende=2.0, schaerfe=None):
    import mathutils as mu; d = bpy.data.cameras.new('k'); d.lens = mm; d.sensor_width = 36; d.dof.use_dof = True; d.dof.aperture_fstop = blende; o = bpy.data.objects.new('k', d); bpy.context.scene.collection.objects.link(o); o.location = B(ort); o.rotation_euler = (mu.Vector(B(ziel)) - o.location).to_track_quat('-Z', 'Y').to_euler(); d.dof.focus_distance = float(np.linalg.norm(B(schaerfe if schaerfe is not None else ziel) - B(ort))); bpy.context.scene.camera = o; platte(o, ort, ziel, mm); return o
def welt(f='#2a2430', k=.5):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (*lin(f), 1); b.inputs[1].default_value = k
def bild(pfad, W, H, proben=64, belichtung=0):
    if os.environ.get('BACK'): import back; back.backen(W, H, proben, AKTE, os.environ['BACK']); return
    if EXP: pickle.dump(AKTE, open(EXP, 'wb')); print('Akte', len(AKTE)); return
    s = bpy.context.scene; s.render.resolution_x = W; s.render.resolution_y = H; s.render.resolution_percentage = 100; c = s.cycles; c.samples = proben; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.max_bounces = 8; c.transparent_max_bounces = 12; c.sample_clamp_indirect = 6; c.use_denoising = True
    try: c.denoiser = 'OPENIMAGEDENOISE'
    except Exception as e: print('Entrauschen', e); c.use_denoising = False
    s.render.use_persistent_data = False; s.view_settings.view_transform = 'AgX'
    try: s.view_settings.look = 'AgX - Medium High Contrast'
    except Exception as e: print(e)
    s.view_settings.exposure = belichtung; s.render.filepath = pfad; s.render.image_settings.file_format = 'PNG'; t = time.time(); bpy.ops.render.render(write_still=True); print('Bild', pfad, round(time.time() - t), 's')
