"""Filmlicht einfangen, zweite Fassung: jede Gruppe aus drei Richtungen, freigestellt, nur im nötigen Ausschnitt. Bei Armen und Händen dreht sich das Teil, damit das Licht der Stube gleich bleibt."""
import bpy, numpy as np, math, os, pickle, time, mathutils as mu
from studio import AKTE, dreh
from back import GRUPPEN, basis
Bm = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float)      # Modell -> Blender (ohne Teilung durch 10)
def blender(R, t=(0, 0, 0)):      # Drehung R und Verschiebung t im Modellraum als Blendermatrix
    M = np.eye(4); M[:3, :3] = Bm @ np.asarray(R, float) @ Bm.T; M[:3, 3] = Bm @ np.asarray(t, float) / 10; return mu.Matrix(M.tolist())
def punkte(o):
    if o.type == 'MESH': q = np.empty(len(o.data.vertices) * 3, 'f4'); o.data.vertices.foreach_get('co', q)
    else: a = o.data.attributes['position'].data; q = np.empty(len(a) * 3, 'f4'); a.foreach_get('vector', q)
    q = q.reshape(-1, 3); q = q[np.isfinite(q).all(1)]; return q[:: max(1, len(q) // 40000)].astype(float)
def fangen(ziel, W, H, proben, gruppen, lupe=.93, seitlich=.7):
    """gruppen: name -> dict(teile=(...), stellungen=[(Art, Wert)], kasten=None)  Art 'kamera': Grad um die Figur, 'teil': (R, t) des Teils"""
    s = bpy.context.scene; c = s.cycles; cam = s.camera; r = s.render; r.resolution_x, r.resolution_y, r.resolution_percentage = W, H, 100; c.samples = proben; c.use_adaptive_sampling = True; c.adaptive_threshold = .035; c.max_bounces = 6; c.transparent_max_bounces = 10; c.sample_clamp_indirect = 6; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    r.film_transparent = True; r.use_persistent_data = True; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '8'; cam.data.dof.use_dof = False; cam.data.lens *= lupe; r.use_border = True; r.use_crop_to_border = False
    os.makedirs(ziel, exist_ok=True); objs = [o for o in s.objects if o.type in ('MESH', 'CURVES')]; bpy.context.view_layer.update(); M0 = cam.matrix_world.copy(); d = -(M0.to_3x3() @ mu.Vector((0, 0, 1))); z = M0.translation + d * 7.8; K = {}; f = cam.data.lens / 36 * max(W, H)
    nur = os.environ.get('NURGR', '').split(',') if os.environ.get('NURGR') else None
    for g, q in gruppen.items():
        da = [o for o in objs if basis(o.name) in q['teile']]; K[g] = []
        if not da: print('fehlt', g); continue
        for i, (art, wert) in enumerate(q['stellungen']):
            T = mu.Matrix.Identity(4)
            if art == 'kamera': cam.matrix_world = mu.Matrix.Translation(z) @ mu.Matrix.Rotation(math.radians(wert), 4, 'Z') @ mu.Matrix.Translation(-z) @ M0
            else: cam.matrix_world = M0; T = blender(*wert)
            for o in da: o.matrix_world = T
            for o in objs: o.visible_camera = o in da
            bpy.context.view_layer.update(); V = np.array(cam.matrix_world.inverted() @ T); P = np.concatenate([punkte(o) for o in da]) if q.get('kasten') is None else np.array([[x, -zz, y] for x in q['kasten'][0] for y in q['kasten'][1] for zz in q['kasten'][2]]) / 10
            e = P @ V[:3, :3].T + V[:3, 3]; u = np.stack([f * e[:, 0] / -e[:, 2] / W + .5, f * e[:, 1] / -e[:, 2] / H + .5], 1); lo, hi = np.clip(u.min(0) - .012, 0, 1), np.clip(u.max(0) + .012, 0, 1); r.border_min_x, r.border_min_y, r.border_max_x, r.border_max_y = *(float(a) for a in lo), *(float(a) for a in hi)
            pz = 100 if i == 0 or art == 'teil' else int(100 * seitlich); r.resolution_percentage = pz; t = time.time(); r.filepath = f'{ziel}/{g}_{i}.png'; (nur is None or g in nur) and bpy.ops.render.render(write_still=True); print('Fang', g, i, round(time.time() - t, 1), flush=True)
            K[g].append(dict(M=V, f=f, W=W, H=H, ort=np.array((T.inverted() @ cam.matrix_world).translation), rahmen=(lo.tolist(), hi.tolist())))
            for o in da: o.matrix_world = mu.Matrix.Identity(4)
    pickle.dump(dict(akte=[a for a in AKTE if a['art'] != 'fell' or True], kameras=K), open(f'{ziel}/akte.pkl', 'wb'), protocol=4)
DREI = [('kamera', 0), ('kamera', -48), ('kamera', 48)]
ARM = lambda t: [('teil', (dreh(0, math.radians(a), 0), t)) for a in (0, 120, 240)]
HAND = lambda t: [('teil', (dreh(math.radians(52), 0, 0), t)), ('teil', (dreh(math.radians(-90), 0, 0), t)), ('teil', (dreh(math.radians(20), math.radians(-62), 0), t))]
