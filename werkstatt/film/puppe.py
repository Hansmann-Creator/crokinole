"""Bausteine für handgebaute Puppen: Filz, Webstoff, Nähte, Knöpfe, Lider, Miniaturset"""
from studio import *
def mandel(P, c, R, b, oh, uh, schief=0.):
    """>0 in der Lidspalte"""
    q = (P - np.asarray(c, F)) @ np.asarray(R, F); x, y, z = q.T; t = np.clip(1 - (x / b) ** 2, 0, 1); y = y - schief * x
    return np.minimum(np.minimum(oh * t ** .65 - y, y + uh * t ** .75), np.minimum(z, (b - np.abs(x))))
def blickR(d):
    d = np.asarray(d, float); d /= np.linalg.norm(d); x = np.cross([0, 1, 0], d); x /= np.linalg.norm(x); return np.stack([x, np.cross(d, x), d], 1)
def augenloch(f, c, r, d, b, oh, uh, schief, dick=.2, k=.5):
    f.ell(c, (r + dick,) * 3, k); f.ell(c, (r + .02,) * 3, 0, minus=True); R = blickR(d)
    f.tu(lambda P: -mandel(P, c, R, b, oh, uh, schief), np.asarray(c) - r - .5, np.asarray(c) + r + .8, .06, True)
def spiegeln(v_): return (-v_[0], v_[1], v_[2])
def webstoff(name, faden=.13, stark=.5, rauh=.92, koeper=False, sheen=.35):
    """Gewebe: Kette und Schuss aus dem Attribut uv (in cm), dazu Farbe je Punkt"""
    m = mat(name, Roughness=rauh, Sheen_Weight=sheen, Sheen_Roughness=.5, Specular_IOR_Level=.15); t = m.node_tree; b = t.nodes['Principled BSDF']; a = knoten(m, 'ShaderNodeAttribute', attribute_name='farbe'); uv = knoten(m, 'ShaderNodeAttribute', attribute_name='uv'); se = knoten(m, 'ShaderNodeSeparateXYZ')
    no = knoten(m, 'ShaderNodeTexNoise', Scale=6); mixv = knoten(m, 'ShaderNodeVectorMath', operation='MULTIPLY_ADD'); t.links.new(no.outputs['Color'], mixv.inputs[0]); mixv.inputs[1].default_value = (faden * .9,) * 3; t.links.new(uv.outputs['Vector'], mixv.inputs[2]); co = knoten(m, 'ShaderNodeTexCoord'); t.links.new(co.outputs['Object'], no.inputs['Vector']); t.links.new(mixv.outputs[0], se.inputs[0])
    def ma(op, x, y=None):
        n = knoten(m, 'ShaderNodeMath', operation=op)
        for i, q in enumerate((x, y)):
            if q is None: continue
            if isinstance(q, (int, float)): n.inputs[i].default_value = q
            else: t.links.new(q, n.inputs[i])
        return n.outputs[0]
    w = math.pi / faden; u = ma('MULTIPLY', se.outputs[0], w); v_ = ma('MULTIPLY', se.outputs[1], w)
    if koeper: h = ma('ABSOLUTE', ma('SINE', ma('ADD', ma('MULTIPLY', u, .5), ma('MULTIPLY', v_, .5)))); h = ma('ADD', h, ma('MULTIPLY', ma('ABSOLUTE', ma('SINE', v_)), .5))
    else: p = ma('MULTIPLY', ma('SINE', u), ma('SINE', v_)); h = ma('ADD', ma('MULTIPLY', ma('ABSOLUTE', ma('SINE', u)), ma('GREATER_THAN', p, 0)), ma('MULTIPLY', ma('ABSOLUTE', ma('SINE', v_)), ma('LESS_THAN', p, 0)))
    bu = knoten(m, 'ShaderNodeBump', Strength=stark, Distance=faden * .05); t.links.new(h, bu.inputs['Height']); t.links.new(bu.outputs[0], b.inputs['Normal'])
    mr = knoten(m, 'ShaderNodeMapRange'); mr.inputs[1].default_value = 0; mr.inputs[2].default_value = 1; mr.inputs[3].default_value = .52; mr.inputs[4].default_value = 1.08; t.links.new(h, mr.inputs[0]); mm = knoten(m, 'ShaderNodeVectorMath', operation='SCALE'); t.links.new(a.outputs['Color'], mm.inputs[0]); t.links.new(mr.outputs[0], mm.inputs['Scale']); t.links.new(mm.outputs[0], b.inputs['Base Color']); return m
def mit_uv(o, uv): a = o.data.color_attributes.new('uv', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.column_stack([uv, np.zeros(len(uv)), np.ones(len(uv))]).astype('f4').ravel()); return o
def zyl(P, mitte=(0, 0), R=5.): return np.column_stack([np.arctan2(P[:, 0] - mitte[0], P[:, 2] - mitte[1]) * R, P[:, 1]])
def filz(name, M, m, n, lang, farben, dick=.008, hoch=.12, dichte=None, seed=1, kraus=1.):
    """Wirre Wollfasern, die auf der Fläche liegen und ein wenig abstehen"""
    rng = np.random.default_rng(seed); N0 = M['n'].astype(float); mix, R = streue(M, n, np.ones(len(N0)) if dichte is None else dichte, rng); N = mix(N0); N /= np.linalg.norm(N, axis=1, keepdims=True); d = rng.normal(size=(n, 3)); d -= N * (d * N).sum(1, keepdims=True); d /= np.linalg.norm(d, axis=1, keepdims=True); q = np.cross(N, d); L = lang * rng.uniform(.4, 1.3, n)[:, None, None]; u = np.linspace(0, 1, 7)[None, :, None]; b = rng.normal(size=(n, 1, 1)) * kraus; h = np.abs(rng.normal(size=(n, 1, 1))) * hoch * (1 + 3 * (rng.random((n, 1, 1)) > .93)); ph = rng.random((n, 1, 1)) * 6.28
    P = R[:, None] + d[:, None] * u * L + q[:, None] * L * (b * u ** 2 * .7 + .10 * kraus * np.sin(u * 8 + ph)) + N[:, None] * (.01 + h * np.sin(u * 2.6)) - N[:, None] * u ** 2 * L ** 2 * .06; C = mix(farben) * rng.uniform(.78, 1.18, (n, 1)); return straehnen(name, P, m, C, dick * rng.uniform(.6, 1.3, n), .4)
def auf_flaeche(M, p, weg=0.):
    """Punkte auf die Oberfläche ziehen; gibt Ort und Normale"""
    j = cKDTree(M['p']).query(np.asarray(p, float), k=4)[1]; o = M['p'][j].mean(1); n = M['n'][j].mean(1); n /= np.linalg.norm(n, axis=1, keepdims=True); return o + n * weg, n
def linie(M, pts, n, achse=2):
    """Kurve durch pts, von vorn auf die Fläche gelegt"""
    p = kurve(pts, n).astype(float); return auf_flaeche(M, p)
def naht(M, pts, m, abstand=.55, laenge=.36, dick=.055, quer=0., n=400, winkel=0., tief=.02):
    """Handstiche entlang einer Kurve. quer=0: Vorstich; quer>0: Überwendlich quer zur Naht"""
    o, no = linie(M, pts, n); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(o, axis=0), axis=1))]); r = np.random.default_rng(int(abs(o).sum() * 10) % 9999); q = np.arange(.2, s[-1], abstand); t = np.gradient(o, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True)
    for a in q:
        i = min(np.searchsorted(s, a + r.normal() * .05), n - 1); g = t[i]; x = np.cross(no[i], g); ri = (x * math.cos(winkel) + g * math.sin(winkel)) if quer else g + x * r.normal() * .08; L = (quer or laenge) * r.uniform(.85, 1.15); c = o[i]; loft('stich', [c - ri * L * .5 - no[i] * dick * 1.6, c - ri * L * .32 + no[i] * dick * .55, c + ri * L * .32 + no[i] * dick * .55, c + ri * L * .5 - no[i] * dick * 1.6], [dick * .8, dick, dick, dick * .8], m, 12, 8)
def seil(pts, r, m, n=120, dreh_=9., name='seil'):
    """gedrehte Kordel aus drei Fäden"""
    p = kurve(pts, n).astype(float); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); h = np.array([.3, .2, 1.]); A = np.cross(t, h); A /= np.linalg.norm(A, axis=1, keepdims=True); Bb = np.cross(t, A); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); 
    for i in range(3): w = s / r * .9 + i * 2.094; loft(name, p + (A * np.cos(w)[:, None] + Bb * np.sin(w)[:, None]) * r * .5, np.full(n, r * .58), m, n, 8)
def set_(wand='#7d8a80', boden=None, y0=-19.4, haupt=560, fuell=420, kante=420, welt_=.35):
    hz = mat('holz', Roughness=.5, Coat_Weight=.12, Coat_Roughness=.3); t = hz.node_tree; co = knoten(hz, 'ShaderNodeTexCoord'); mp = knoten(hz, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.45, 6, 6); no = knoten(hz, 'ShaderNodeTexNoise', Scale=2.6); no.inputs['Detail'].default_value = 12; no.inputs['Distortion'].default_value = .8; cr = knoten(hz, 'ShaderNodeValToRGB'); cr.color_ramp.elements[0].position = .3; cr.color_ramp.elements[0].color = (*lin('#5a3a22'), 1); cr.color_ramp.elements[1].position = .72; cr.color_ramp.elements[1].color = (*lin('#b58a5a'), 1)
    t.links.new(co.outputs['Object'], mp.inputs[0]); t.links.new(mp.outputs[0], no.inputs['Vector']); t.links.new(no.outputs[0], cr.inputs[0]); t.links.new(cr.outputs[0], t.nodes['Principled BSDF'].inputs['Base Color']); bu = knoten(hz, 'ShaderNodeBump', Strength=.25, Distance=.01); t.links.new(no.outputs[0], bu.inputs['Height']); t.links.new(bu.outputs[0], t.nodes['Principled BSDF'].inputs['Normal'])
    X, Z = np.meshgrid(np.linspace(-60, 60, 2), np.linspace(-6, 34, 2)); objekt('tisch', np.column_stack([X.ravel(), np.full(4, y0), Z.ravel()]), [[0, 1, 3, 2]], hz)
    # bemalte Rückwand des Miniatursets, unscharf: gestrichene Bretter
    wm = mat('wand', Roughness=.9); t = wm.node_tree; co = knoten(wm, 'ShaderNodeTexCoord'); no = knoten(wm, 'ShaderNodeTexNoise', Scale=.35); no.inputs['Detail'].default_value = 8; cr = knoten(wm, 'ShaderNodeValToRGB'); c = lin(wand); cr.color_ramp.elements[0].position = .3; cr.color_ramp.elements[0].color = (*(c * .62), 1); cr.color_ramp.elements[1].position = .7; cr.color_ramp.elements[1].color = (*(c * 1.15), 1); t.links.new(co.outputs['Object'], no.inputs['Vector']); t.links.new(no.outputs[0], cr.inputs[0]); t.links.new(cr.outputs[0], t.nodes['Principled BSDF'].inputs['Base Color'])
    for i in range(-9, 10): x = i * 8.; objekt('brett', np.array([[x - 3.86, -40, -34 + .3 * (i % 3)], [x + 3.86, -40, -34 + .3 * (i % 3)], [x + 3.86, 60, -34 + .3 * (i % 3)], [x - 3.86, 60, -34 + .3 * (i % 3)]]), [[0, 1, 2, 3]], wm)
    objekt('dahinter', np.array([[-90, -40, -36], [90, -40, -36], [90, 60, -36], [-90, 60, -36]]), [[0, 1, 2, 3]], mat('dunkel', Base_Color='#15120f'))
    flaechenlicht('haupt', (-30, 30, 40), (0, -3, 2), 3.2, haupt, '#ffe9cf'); flaechenlicht('fuell', (34, 6, 52), (0, -5, 2), 10, fuell, '#e6ecf4'); flaechenlicht('kante', (26, 28, -24), (0, -2, 0), 2.6, kante, '#fff0dc'); flaechenlicht('wandlicht', (-24, 26, -14), (6, 0, -34), 4, 260, '#ffd9a8'); welt('#59606a', welt_)
def spielstein(c, R_, farbe_, R=None):
    m = mat('stein', Base_Color=farbe_, Roughness=.35, Coat_Weight=.5, Coat_Roughness=.15); prof = [(0, .55), (R_ * .72, .55), (R_ * .78, .48), (R_ * .9, .55), (R_ * .98, .42), (R_, .2), (R_, -.2), (R_ * .97, -.45), (0, -.5)]; w = np.linspace(0, 2 * np.pi, 96, endpoint=False); V = np.concatenate([np.stack([r * np.cos(w), np.full(96, h), r * np.sin(w)], -1) for r, h in prof]); V = V if R is None else V @ np.asarray(R).T; objekt('stein', V + np.asarray(c), gitter(len(prof), 96, True), m)
def hand(s, r=.5, h=.06, lang=1.):
    """Pfote, flach auf dem Tisch: vier Finger nach +z, Daumen zur Mitte (-s)"""
    f = Feld((-5, -3, -5), (5, 4, 9), h); f.ell((0, .05, 1.5), (1.85, .85, 2.0)); f.strang([(0, .1, -4.5), (0, .1, -1.5), (0, .05, .8)], [1.05, 1.05, 1.3], .8, n=8)
    for i, (x, l) in enumerate(((-1.45, 2.5), (-.5, 3.1), (.5, 3.2), (1.42, 2.7))):
        l *= lang; e = x * 1.22; f.strang([(x * .8, .15, 1.8), (x * 1.02, .38, 3.2), ((x + e) / 2, .28, 3.2 + l * .55), (e, -.12, 3.2 + l)], [r * 1.15, r * 1.12, r, r * .82], .22, n=22)
    f.strang([(-s * 1.2, -.05, .5), (-s * 2.3, -.05, 1.8), (-s * 2.75, -.15, 3.3)], [r * 1.35, r * 1.2, r * .85], .45, n=14); return f
