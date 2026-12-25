"""Filmlicht und Fell fürs Spiel einfangen: jede Gruppe der Figur einzeln aus drei Richtungen rendern (freigestellt), das übrige Bild wirft weiter Licht und Schatten."""
import bpy, numpy as np, math, os, pickle, time, mathutils as mu
GRUPPEN = {
    'kopf': ('kopf', 'deck', 'unter', 'nase', 'zahn', 'zunge', 'brauen', 'bart', 'schnurrbart', 'haar', 'flaum'), 'koerper': ('koerper', 'koerperfell'), 'pfoten': ('pfoten', 'pfotenfell', 'kr'), 'schwanz': ('schwanz', 'schwanzfell'),
    'schal': ('schal', 'schalkern'), 'ende': ('schalende', 'endekern', 'fransen'), 'muetze': ('kappe', 'bund', 'kern', 'bommel'), 'hemd': ('hemd', 'flanellflaum'), 'riemen': ('traeger', 'leiste', 'knopf', 'kragen', 'manschette'), 'hand': ('hand', 'handhaar', 'nagel'), 'stein': ('stein', 'stein0', 'stein1', 'stein2')}
WINKEL = (0, -48, 48)
def basis(n): return n.split('.')[0]
def backen(W, H, proben, akte, ziel):
    s = bpy.context.scene; c = s.cycles; cam = s.camera; r = s.render; r.resolution_x, r.resolution_y, r.resolution_percentage = W, H, 100; c.samples = proben; c.use_adaptive_sampling = True; c.adaptive_threshold = .04; c.max_bounces = 6; c.transparent_max_bounces = 10; c.sample_clamp_indirect = 6; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    r.film_transparent = True; r.use_persistent_data = True; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '8'; cam.data.dof.use_dof = False; cam.data.lens *= .93
    os.makedirs(ziel, exist_ok=True); objs = [o for o in s.objects if o.type in ('MESH', 'CURVES')]; bpy.context.view_layer.update(); M0 = cam.matrix_world.copy(); d = -(M0.to_3x3() @ mu.Vector((0, 0, 1))); z = M0.translation + d * 7.8; K = {}
    for i, w in enumerate(WINKEL):
        R = mu.Matrix.Translation(z) @ mu.Matrix.Rotation(math.radians(w), 4, 'Z') @ mu.Matrix.Translation(-z); cam.matrix_world = R @ M0; bpy.context.view_layer.update()
        K[i] = dict(M=np.array(cam.matrix_world.inverted()), f=cam.data.lens / 36 * max(W, H), W=W, H=H, ort=np.array(cam.matrix_world.translation))
        r.resolution_percentage = 100 if i == 0 else 66
        for g, namen in GRUPPEN.items():
            da = [o for o in objs if basis(o.name) in namen]
            if not da or (os.environ.get('NURGR') and g not in os.environ['NURGR'].split(',')): continue
            for o in objs: o.visible_camera = o in da
            t = time.time(); r.filepath = f'{ziel}/{g}_{i}.png'; bpy.ops.render.render(write_still=True); print('Back', g, i, round(time.time() - t, 1), flush=True)
    pickle.dump(dict(akte=akte, kameras=K), open(f'{ziel}/akte.pkl', 'wb'), protocol=4)
