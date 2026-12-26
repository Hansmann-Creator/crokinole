/* Crokinole: the board, the flick, the look-around camera, the match for two (on one phone or on two) or against the computer, and solo practice.
   Disc physics and the rules for a shot live in physics.js, the sounds in sound.js. */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { baueStube, TISCH } from './stube.js';
import { backofen, nachbild, tempo, WIRFT } from './optik.js';
import { denke, streue, STAERKEN } from './computer.js';
import * as Ruf from './sprueche.js';
import { BRETTER, gibtBrett, brettBilder } from './bretter.js';
import { zug as katzenZug, STUFEN as KATZE_STUFEN, katzenbild, laut, platz as katzenPlatz, spiel as katzenSpiel, denkpause, bahnFrei, sitzFrei, ERST, NOCH, MAL } from './katze.js';

const K = window.CrokCore, C = K.C;
const { BOARD, HOLE, DITCH, GONE } = K;
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = Math.random;
const TEST = !!window.__CROK_TEST;

const TABLE_Y = -3.4, RAIL_TOP = 2.2, R_OUT = C.R_DITCH + 1.7;
/* The flick is a collision between a fingertip and the disc.
   - A finger swung forward counts, at its tip, as about a third of its own mass: roughly 15 g. The disc weighs 5.5 g.
   - A free flick reaches about 3 m/s at the fingertip (finger joints open at up to some 1300 degrees per second).
   - Nail and fingertip are softer than wood, so the bounce between finger and disc is modest (0.4); skin grips (0.5).
   From these follow how much of the finger's speed the disc takes over, along the line through the point of contact
   (K_N) and across it (K_T; the rest of a sideways blow goes into spin). */
const FINGER_MASS = 15, FINGER_E = 0.4, FINGER_MU = 0.5, FINGER_MAX = 290;
const K_N = (1 + FINGER_E) / (1 + C.MASS / FINGER_MASS), K_T = 1 / (3 + C.MASS / FINGER_MASS);
const DISC_MAX = FINGER_MAX * K_N;
/* How fast is the finger? A phone shows 64 px to the centimetre, so 6400 px/s is a fingertip moving at 1 m/s on the
   glass; Android tablets and the iPad mini do much the same. The larger iPads show only 52 (264 dots to the inch, two to
   the px), so there the same finger would count as slower and every shot would fall short: pxPerCm() sets that right, and
   the same flick gives the same shot on phone and tablet. From that speed follows the speed of the blow, along a curve with one fixed point: MID_GLASS on the glass gives
   MID_BLOW, the blow that carries a disc from the line to the middle of the board. Around it the blow grows with the
   finger's speed to the power CURVE. A disc runs as far as the square of its speed, so with 0.55 the distance it runs
   grows almost in step with the finger: half as fast again goes about half as far again. (In a straight line, which
   was tried first, the same step carried the disc more than twice as far, and medium and a little harder lay too far
   apart to dose.) Below LOW_GLASS the blow falls off in a straight line, so the gentlest stroke that still counts as a
   flick moves a disc only a few centimetres.
   What happens between finger and disc after that is unchanged physics. The ceiling is what a finger can do at a real
   board; "Kraft" scales the blow. */
function pxPerCm(ua = navigator.userAgent, tp = navigator.maxTouchPoints, kurz = Math.min(screen.width, screen.height)) {
  const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && tp > 1);      // an iPad calls itself a Mac
  return !ipad || kurz < 768 ? 64 : kurz === 768 ? 58 : 52;              // 768 px: a large iPad (52) or an old mini (64), they cannot be told apart
}
const PX_PER_CM = pxPerCm(), GLASS = 1 / PX_PER_CM;
const MID_GLASS = 40, MID_BLOW = 80, CURVE = 0.55, LOW_GLASS = 20;
function strikeSpeed(px) {                    // speed of the blow (cm/s) for a finger moving at px/s on the glass
  const g = px * GLASS, shape = (x) => MID_BLOW * Math.pow(x / MID_GLASS, CURVE);
  const raw = (g >= LOW_GLASS ? shape(g) : shape(LOW_GLASS) * g / LOW_GLASS) * settings.sens / 100, knee = FINGER_MAX - 80;
  return raw <= knee ? raw : knee + 80 * Math.tanh((raw - knee) / 80);
}
const COL = ['76,155,255', '255,100,85'], GOLD = '255,201,74';
const SET_HEX = '255,201,74';

/* ---------- settings and statistics (this device only) ---------- */
const SKEY = 'crokinole.settings.v5', Modi = window.CrokModi;
const settings = { sound: true, sens: 100, mu: 10, e: 80, off: 0, run: false, xmas: true, stein: 0, brett: 0, modus: 'spiel', katze: 2, katzeVor: 2, grafik: 'auto', linse: true, glanz: true, spar: false, ver: 6 };   // mu and e in hundredths, off in per cent
try {
  const st = JSON.parse(localStorage.getItem(SKEY) || '{}');
  Object.assign(settings, st);
  if (st.stein === undefined && Number.isInteger(st.set)) settings.stein = st.set * 2; delete settings.set;      // until December 2026 one chose a pair for both sides
  if (window.__frisch && settings.fig !== window.__frisch) { if (settings.fig) settings.figVorher = settings.fig; settings.fig = window.__frisch; }      // who welcomes you at a fresh start: index.html
  if (!Modi.gibt(settings.modus)) settings.modus = 'spiel';
  for (const [k, a, b, sonst] of [['sens', 10, 300, 100], ['mu', 1, 95, 10], ['e', 1, 100, 80], ['off', 0, 100, 0], ['stein', 0, 9, 0], ['brett', 0, BRETTER.length - 1, 0], ['katze', 0, 4, 2], ['katzeVor', 1, 4, 2]]) if (!(Number.isFinite(settings[k]) && settings[k] >= a && settings[k] <= b)) settings[k] = sonst;      // one spoilt value must not keep the game from starting
  /* Up to version 5 a stroke that passed a little beside the middle of the disc sent it off to the side. On a phone the
     disc is some 6 mm across and lies under the fingertip: nobody can steer by which side of it the finger passes, so
     that only made shots wander. It is off unless switched on by hand, also for those who had the old default stored. */
  if (!['auto', 'schoen', 'fluessig'].includes(settings.grafik)) settings.grafik = 'auto';
  for (const [k, sonst] of [['linse', true], ['glanz', true], ['spar', false]]) if (typeof settings[k] !== 'boolean') settings[k] = sonst;
  settings.stein = Math.floor(settings.stein); settings.brett = Math.floor(settings.brett);
  settings.katze = Math.round(settings.katze); settings.katzeVor = Math.round(settings.katzeVor);
  if (st.ver !== 6) { settings.off = 0; settings.ver = 6; }
} catch (e) { /* storage unavailable */ }
const applyPhysics = () => K.setParams({ mu: settings.mu / 100, e: settings.e / 100 });
applyPhysics();
function saveSettings() { try { localStorage.setItem(SKEY, JSON.stringify(settings)); } catch (e) { /* ignore */ } }

/* ---------- renderer ---------- */
const gl = $('gl'), fx = $('fx'), fxc = fx.getContext('2d');
let DPR = Math.min(window.devicePixelRatio || 1, 2, Math.max(1.25, Math.sqrt(3.8e6 / (window.innerWidth * window.innerHeight))));      // dots per point the picture is worked out with; a tablet has two to four times the area of a phone: no more than 3.8 million dots there
/* The canvas itself has as many dots as the screen (within that same bound), whatever the picture is worked out with: optik.js stretches it, crisply. */
const SCHIRM = Math.max(DPR, Math.min(window.devicePixelRatio || 1, 3, Math.sqrt(3.8e6 / (window.innerWidth * window.innerHeight)))), FX = DPR;
let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: false, powerPreference: 'high-performance' });
} catch (e) {
  $('ovErr').classList.add('open');
  throw e;
}
renderer.setPixelRatio(SCHIRM);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
/* Almost everything on the table stands still almost all the time. The shadows are drawn again only for a few frames
   after something moved; redrawing them is close to half the work of a frame. */
renderer.shadowMap.autoUpdate = false;
let shadowFrames = 30, figurSoll = 0, seitSchatten = 0;     // figurSoll: only the figure moved, its shadow is due every so many frames (0: not at all)
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(50, 1, 4, 1200);

/* Light: a warm lamp from the left throws long, soft shadows across the board and lets the grain and the edges show;
   a weak light from the player's side keeps the faces of the discs readable; the candle adds its flicker. */
scene.add(new THREE.HemisphereLight(0xffe9cf, 0x5a3a24, 0.5));
const lamp = new THREE.SpotLight(0xffdcb0, 5.0, 0, 0.72, 0.9, 0);
lamp.position.set(-62, 124, 30);
lamp.target.position.set(2, 0, -4);
lamp.castShadow = true;
lamp.shadow.mapSize.set(2048, 2048);
lamp.shadow.camera.near = 60; lamp.shadow.camera.far = 320;
lamp.shadow.bias = -0.0004; lamp.shadow.normalBias = 0.06; lamp.shadow.radius = 4;
scene.add(lamp, lamp.target);
const fill = new THREE.DirectionalLight(0xffd2aa, 0.7);
fill.position.set(30, 50, 120);
scene.add(fill);
const candleLight = new THREE.PointLight(0xff9034, 900, 300, 2);
candleLight.position.set(-34, 13, -62);
scene.add(candleLight);

/* ---------- procedural textures: wood grown from noise, a painted room ---------- */
const maxAniso = renderer.capabilities.getMaxAnisotropy();
function canvasOf(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function texOf(c, o = {}) {
  const t = new THREE.CanvasTexture(c);
  if (!o.data) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAniso;
  if (o.repeat) { t.wrapS = t.wrapT = o.mirror ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping; t.repeat.set(o.repeat[0], o.repeat[1]); }
  return t;
}
const rgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
/* Smooth noise on a repeating lattice. */
const GITTER = 256;
function gitter(seed) { const rnd = K.mulberry(seed), g = new Float32Array(GITTER * GITTER); for (let i = 0; i < g.length; i++) g[i] = rnd(); return g; }
function noise2(seed) {
  const N = GITTER, g = gitter(seed);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const x0 = xi & 255, x1 = (xi + 1) & 255, y0 = (yi & 255) * N, y1 = ((yi + 1) & 255) * N, a = g[y0 + x0], b = g[y0 + x1], c = g[y1 + x0], d = g[y1 + x1];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}
/* Wood as a field of values 0..1 (0 = the dark line of a growth ring, 1 = pale wood): long streaks along the grain (x),
   growth lines that wander, and fine pores. One field can be stained in different colours. */
/* Some two million points are worked out while the game starts. Three of the four noises lie on a grid of their own, so what depends
   on the column alone is worked out once per column, and what depends on the row once per row. */
function woodField(W, H, seed, o) {
  const N = GITTER, g = gitter(seed), f = new Float32Array(W * H);
  const spalten = (fn) => { const a = new Int32Array(W), b = new Int32Array(W), k = new Float64Array(W); for (let x = 0; x < W; x++) { const q = fn(x / W), i = Math.floor(q), r = q - i; a[x] = i & 255; b[x] = (i + 1) & 255; k[x] = r * r * (3 - 2 * r); } return [a, b, k]; };
  const [wa, wb, wk] = spalten((u) => u * o.warpF), [sa, sb, sk] = spalten((u) => u * o.along), [ta, tb, tk] = spalten((u) => u * o.along * 2.3 + 31), [pa, pb, pk] = spalten((u) => u * o.along * 9 + 5);
  const zeile = (q) => { const i = Math.floor(q), r = q - i; return [(i & 255) * N, ((i + 1) & 255) * N, r * r * (3 - 2 * r)]; };
  const punkt = (y0, y1, v, x0, x1, u) => { const a = g[y0 + x0], b = g[y0 + x1], c = g[y1 + x0], d = g[y1 + x1]; return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const rm = o.ringMix, rn = 1 - rm;
  for (let y = 0, i = 0; y < H; y++) {
    const v = y / H, [w0, w1, wv] = zeile(v * o.warpF + 7.3), [t0, t1, tv] = zeile(v * o.across * 2.7), [p0, p1, pv] = zeile(v * o.across * 6 + 9), va = v * o.across, vr = v * o.rings;
    for (let x = 0; x < W; x++, i++) {
      const warp = punkt(w0, w1, wv, wa[x], wb[x], wk[x]) * o.warp, q = va + warp * 6, qi = Math.floor(q), r = q - qi;
      const streak = 0.6 * punkt((qi & 255) * N, ((qi + 1) & 255) * N, r * r * (3 - 2 * r), sa[x], sb[x], sk[x]) + 0.4 * punkt(t0, t1, tv, ta[x], tb[x], tk[x]);
      let ring = 0.5 + 0.5 * Math.sin((vr + warp + streak * o.wobble) * 6.2832);
      ring = ring * ring * (3 - 2 * ring);
      const s = rm * ring + rn * streak + (punkt(p0, p1, pv, pa[x], pb[x], pk[x]) - 0.5) * o.pore; f[i] = s < 0 ? 0 : s > 1 ? 1 : s;
    }
  }
  return f;
}
function paintWood(f, W, H, dark, light, gamma = 1) {
  const c = canvasOf(W, H), ctx = c.getContext('2d'), im = ctx.createImageData(W, H), p = im.data, a = rgb(dark), b = rgb(light);
  for (let i = 0, j = 0; i < f.length; i++, j += 4) {
    const k = gamma === 1 ? f[i] : Math.pow(f[i], gamma);
    p[j] = a[0] + (b[0] - a[0]) * k; p[j + 1] = a[1] + (b[1] - a[1]) * k; p[j + 2] = a[2] + (b[2] - a[2]) * k; p[j + 3] = 255;
  }
  ctx.putImageData(im, 0, 0);
  return c;
}
function grain(ctx, S, rnd, n, cols, aMin, aMax, wMax, ampMax) {      // hair-fine lines on top: the detail a close look needs
  for (let i = 0; i < n; i++) {
    const y0 = rnd() * S, amp = 1 + rnd() * ampMax, wl = S * (0.6 + rnd() * 1.4), ph = rnd() * 6.283;
    ctx.beginPath();
    for (let x = -8; x <= S + 8; x += S / 28) { const y = y0 + Math.sin(x / wl * 6.283 + ph) * amp; if (x <= -8) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.strokeStyle = cols[(rnd() * cols.length) | 0];
    ctx.globalAlpha = aMin + rnd() * (aMax - aMin);
    ctx.lineWidth = 0.5 + rnd() * wMax;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
const discFace = (dark, light, seed, stone) => {
  const S = 256, c = paintWood(woodField(S, S, seed, stone ? { along: 4, across: 6, rings: 2.5, warp: 3, warpF: 3, wobble: 1.8, ringMix: 0.8, pore: 0.08 } : { along: 2, across: 30, rings: 11, warp: 0.7, warpF: 2, wobble: 0.6, ringMix: 0.35, pore: 0.3 }), S, S, dark, light, stone || 1);
  const ctx = c.getContext('2d'), g = ctx.createRadialGradient(S / 2, S / 2, S * 0.3, S / 2, S / 2, S * 0.5);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.72, 'rgba(0,0,0,.08)'); g.addColorStop(1, 'rgba(0,0,0,.36)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  ctx.strokeStyle = 'rgba(0,0,0,.2)'; ctx.lineWidth = 2;                          // the fine groove the lathe left inside the rim
  ctx.beginPath(); ctx.arc(S / 2, S / 2, S * 0.5 * (C.R_DISC - 0.47) / C.R_DISC, 0, 6.2832); ctx.stroke();
  return texOf(c);
};
function spriteTex(draw) { const c = canvasOf(128, 128); draw(c.getContext('2d')); return texOf(c); }
const glowTex = spriteTex((ctx) => {
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
});
const flameTex = spriteTex((ctx) => {
  const g = ctx.createRadialGradient(64, 84, 2, 64, 70, 58);
  g.addColorStop(0, 'rgba(255,255,235,1)'); g.addColorStop(0.3, 'rgba(255,205,90,.95)'); g.addColorStop(0.7, 'rgba(255,120,30,.35)'); g.addColorStop(1, 'rgba(255,90,20,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(64, 66, 30, 60, 0, 0, 6.2832); ctx.fill();
});
const shadowTex = spriteTex((ctx) => {
  const g = ctx.createRadialGradient(64, 64, 18, 64, 64, 62);
  g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(0.45, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
});

const shadowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false });
/* ---------- board, table and the things on it ---------- */
const flameMat = new THREE.SpriteMaterial({ map: flameTex, color: new THREE.Color(2.4, 2.0, 1.6), blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
const haloMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xff9a3c, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true, opacity: 0.2 });
const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return new THREE.Vector2(cx + r * Math.cos(a), cy + r * Math.sin(a)); });
const brettMat = [], wirft = [];         // brettMat: field, ditch, wall and floor of the hole, edge of the field, rail, posts; legeBrett() gives them their look
(function buildScene() {
  const flat = (geo) => geo.rotateX(-Math.PI / 2);
  const add = (geo, mat, y = 0, cast = false, recv = true) => {
    const m = new THREE.Mesh(geo, mat); m.position.y = y; m.castShadow = cast; m.receiveShadow = recv; scene.add(m); wirft.push(m); return m;
  };
  const std = (o) => new THREE.MeshStandardMaterial(o), phys = (o) => new THREE.MeshPhysicalMaterial(o);
  // a silky wax, not varnish: from above the lamp's reflection used to lie across the board like a white veil and bleach wood and discs
  add(flat(new THREE.RingGeometry(C.R_HOLE, C.R_SURF, 160, 1)), brettMat[0] = phys({ bumpScale: 0.035, roughness: 0.62, specularIntensity: 0.3, clearcoat: 0.08, clearcoatRoughness: 0.45 }));
  add(new THREE.CylinderGeometry(C.R_HOLE, C.R_HOLE, C.HOLE_DEPTH, 48, 1, true), brettMat[2] = std({ roughness: 0.75, side: THREE.BackSide }), -C.HOLE_DEPTH / 2);
  add(flat(new THREE.CircleGeometry(C.R_HOLE, 48)), brettMat[3] = std({ roughness: 0.85 }), -C.HOLE_DEPTH);
  add(new THREE.CylinderGeometry(C.R_SURF, C.R_SURF, C.DITCH_DROP, 160, 1, true), brettMat[4] = std({ roughness: 0.6 }), -C.DITCH_DROP / 2, true);
  add(flat(new THREE.RingGeometry(C.R_SURF - 0.4, C.R_DITCH + 0.4, 160, 1)), brettMat[1] = std({ roughness: 0.7 }), -C.DITCH_DROP);
  // the rail: rounded on top, stained and lacquered
  const prof = [new THREE.Vector2(R_OUT, TABLE_Y), new THREE.Vector2(R_OUT, RAIL_TOP - 0.7)]
    .concat(arc(R_OUT - 0.7, RAIL_TOP - 0.7, 0.7, 0, Math.PI / 2, 6), arc(C.R_DITCH + 0.7, RAIL_TOP - 0.7, 0.7, Math.PI / 2, Math.PI, 6), [new THREE.Vector2(C.R_DITCH, -C.DITCH_DROP)]);
  add(new THREE.LatheGeometry(prof, 160), brettMat[5] = phys({ roughness: 0.5, specularIntensity: 0.6, clearcoat: 0.25, clearcoatRoughness: 0.32, side: THREE.DoubleSide }), 0, true);
  // the posts: turned metal with a small foot and a domed head
  const brass = brettMat[6] = std({ metalness: 0.9, roughness: 0.34, envMapIntensity: 2.6 });
  const pegProf = [new THREE.Vector2(C.R_PEG + 0.13, 0), new THREE.Vector2(C.R_PEG + 0.13, 0.07), new THREE.Vector2(C.R_PEG, 0.17), new THREE.Vector2(C.R_PEG, C.H_PEG - C.R_PEG)]
    .concat(arc(0, C.H_PEG - C.R_PEG, C.R_PEG, 0, Math.PI / 2, 6));
  const pegGeo = new THREE.LatheGeometry(pegProf, 20);
  for (const p of K.PEGS) { const a = add(pegGeo, brass, 0, true); a.position.x = p.x; a.position.z = p.z; }
})();
/* Which board lies on the table (bretter.js). They differ in looks only. Just the one in use is painted and kept: another one takes
   its place in the same materials, so it costs neither more memory nor more drawing. */
let brettDa = -1;
function legeBrett(i) {
  if (i === brettDa) return;
  const B = BRETTER[i], t = brettBilder(i, { K, canvasOf, texOf, woodField, paintWood, grain }), [feld, rinne, wand, boden, kante, rand, stift] = brettMat;
  for (const [m, k, neu] of [[feld, 'map', t.feld], [feld, 'bumpMap', t.relief], [rinne, 'map', t.rinne], [kante, 'map', t.kante], [rand, 'map', t.rand]]) { if (m[k]) m[k].dispose(); m[k] = neu; }
  wand.color.set(B.loch[0]); boden.color.set(B.loch[1]); stift.color.set(B.stift);
  brettDa = i; shadowFrames = Math.max(shadowFrames, 2);
}
legeBrett(settings.brett);

/* ---------- the table and the Christmas room round it: stube.js; the light on table and board: optik.js ---------- */
const stube = baueStube({ K, C, TABLE_Y, R_OUT, canvasOf, texOf, noise2, woodField, paintWood, grain });
scene.add(stube.immer, stube.fest, stube.raum, stube.raumFest, stube.amTisch);
scene.background = new THREE.Color(0x1a100a);
const flames = stube.kerzen.map(([x, y, z]) => {
  const f = new THREE.Sprite(flameMat), h = new THREE.Sprite(haloMat);
  f.center.set(0.5, 0.3); f.position.set(x, y, z); h.position.set(x, y + 1, z); h.scale.setScalar(34); stube.fest.add(h, f); return f;
});
for (const o of wirft) o.layers.enable(WIRFT);
for (const g of [stube.immer, stube.fest]) g.traverse((o) => { if (o.isMesh && o.name !== 'tisch' && o.name !== 'decke') o.layers.enable(WIRFT); });
const ofen = backofen(renderer, scene, { C, TABLE_Y, TISCH, lampe: lamp.position }), nach = nachbild(renderer, { RDISC: C.R_DISC, HDISC: C.H_DISC, HFOKUS: R_OUT });
ofen.fuer(stube.tischMat, 'tisch'); ofen.fuer(stube.deckeMat, 'tisch'); ofen.fuer(stube.deckeMat.userData.voll, 'tisch'); for (const m of brettMat) ofen.fuer(m, 'brett');
let spiegel = [null, null], seiteDa = -1;
/* The room is a whole one, and each seat looks at its own half: for the far seat the room turns round the table, while
   board, lamp and what lies on the table stay as they are. Each half has its own mirror picture for the lacquer. */
function seite() {
  const seat = geteilt ? 0 : platz();             // with a split screen both halves of the room are seen at once, each where it stands
  if (seiteDa === seat || (tisch && !geteilt && seiteDa >= 0 && cs.el > 1.45)) return;      // from straight above the room is out of the picture: turning it would only make the reflections jump
  seiteDa = seat; stube.raum.rotation.y = stube.raumFest.rotation.y = seat ? Math.PI : 0;
  if (!spiegel[seat]) {
    const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer), da = stube.raumFest.visible;
    s.add(stube.raum, stube.spiegelLampe); if (da) s.add(stube.raumFest);
    spiegel[seat] = pm.fromScene(s, 0.012, 1, 900); scene.add(stube.raum, stube.raumFest); pm.dispose();
  }
  scene.environment = spiegel[seat].texture; scene.environmentIntensity = 0.5; shadowFrames = 20;
}
function lichtNeu() {                            // the decoration comes or goes: mirror pictures and shadows are worked out again
  for (const s of spiegel) if (s) s.dispose();
  spiegel = [null, null]; seiteDa = -1;
  ofen.start(stube.fest.visible ? stube.kerzen : []); shadowFrames = 20;
}
function applyXmas() {
  stube.fest.visible = stube.raumFest.visible = !!settings.xmas; candleLight.visible = !!settings.xmas; lichtNeu();
  $('app').classList.toggle('weihnacht', !!settings.xmas); const b = $('xmasBtn'); if (b) b.setAttribute('aria-pressed', String(!!settings.xmas));
}

/* ---------- discs: turned and stained wood, the face slightly dished inside a raised rim ---------- */
const discGeo = (() => {
  const R = C.R_DISC, h = C.H_DISC / 2, b = 0.17, dish = 0.1;
  const prof = [new THREE.Vector2(0, -h), new THREE.Vector2(R - b, -h)]
    .concat(arc(R - b, -h + b, b, -Math.PI / 2, 0, 4), arc(R - b, h - b, b, 0, Math.PI / 2, 4), [new THREE.Vector2(R - 0.4, h), new THREE.Vector2(R - 0.52, h - dish), new THREE.Vector2(0, h - dish)]);
  const g = new THREE.LatheGeometry(prof, 48), pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / (2 * R) + 0.5, pos.getZ(i) / (2 * R) + 0.5);       // the stain's grain runs across the face
  g.computeVertexNormals();
  return g;
})();
const lacq = (dark, light, seed) => new THREE.MeshPhysicalMaterial({ map: discFace(dark, light, seed), roughness: 0.55, specularIntensity: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.3, side: THREE.DoubleSide });
const metal = (c) => new THREE.MeshStandardMaterial({ color: c, metalness: 1, roughness: 0.36, envMapIntensity: 1.8, side: THREE.DoubleSide });
const stone = (dark, light, seed, g) => new THREE.MeshPhysicalMaterial({ map: discFace(dark, light, seed, g), roughness: 0.4, specularIntensity: 0.6, clearcoat: 0.3, clearcoatRoughness: 0.22, envMapIntensity: 1.1, side: THREE.DoubleSide });
const glass = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.84, envMapIntensity: 2.4, side: THREE.DoubleSide });
/* Ten kinds of discs, one physics: a kind changes only what a disc looks like, never how it slides or bounces. Everybody
   chooses their own and plays with it, whatever the other side has chosen. The first two, the next two and so on are made of
   the same stuff and go well against each other: i ^ 1 is the partner of i, which the computer plays with, and the second
   person on one device as long as they have not chosen. nah: kinds with the same number are easily mistaken for each other. */
const STEINE = [
  { name: 'Blau', art: 'lackiertes Holz', hud: '#4c9bff', nah: 0, make: () => lacq('#1c50b4', '#3277e0', 40) }, { name: 'Rot', art: 'lackiertes Holz', hud: '#ff6455', nah: 1, make: () => lacq('#b02a20', '#de4a3a', 41) },
  { name: 'Ahorn', art: 'Naturholz', hud: '#f3d9a4', nah: 2, make: () => lacq('#c79f62', '#f3dcae', 42) }, { name: 'Nuss', art: 'Naturholz', hud: '#b98152', nah: 3, make: () => lacq('#2c170b', '#6b4125', 43) },
  { name: 'Silber', art: 'Metall', hud: '#d7dee6', nah: 2, make: () => metal(0xe2e7ec) }, { name: 'Gold', art: 'Metall', hud: '#ecbb4c', nah: 5, make: () => metal(0xe2aa3a) },
  { name: 'Weiß', art: 'Naturstein', hud: '#f6f2ea', nah: 2, make: () => stone('#a9a299', '#faf7f1', 44, 0.35) }, { name: 'Schwarz', art: 'Naturstein', hud: '#8f979f', nah: 3, make: () => stone('#0c0e11', '#565c64', 45, 3) },
  { name: 'Glasgrün', art: 'Glas', hud: '#45d898', nah: 4, make: () => glass(0x12a568) }, { name: 'Glasrot', art: 'Glas', hud: '#ff5c74', nah: 1, make: () => glass(0xd41f3e) }];
const gibtStein = (i) => Number.isInteger(i) && i >= 0 && i < STEINE.length;
/* Both sides may choose the same kind, or two that look alike. Each keeps what they chose, and the second side's discs then
   carry an inlaid ring, on the face and round the edge, so that it shows from every side: blue in light discs, white in all others. The colours on screen follow the ring. */
const ringFarbe = ([a, b]) => (STEINE[a].nah !== STEINE[b].nah ? null : STEINE[b].nah === 2 || STEINE[b].nah === 5 ? '#4c9bff' : '#f6f2ea');
function beringt(m, farbe) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uRing = { value: new THREE.Color(farbe === '#4c9bff' ? '#123f9e' : farbe) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRg;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRg = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRg; uniform vec3 uRing;')
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat rr = length(vRg.xz) / ${C.R_DISC.toFixed(3)}, rb = fwidth(rr), hb = fwidth(vRg.y), ring = max(smoothstep(.36 - rb, .36 + rb, rr) * smoothstep(.64 + rb, .64 - rb, rr), step(.93, rr) * smoothstep(${(C.H_DISC * 0.2).toFixed(3)} + hb, ${(C.H_DISC * 0.2).toFixed(3)} - hb, abs(vRg.y))); diffuseColor = mix(diffuseColor, vec4(uRing, 1.), ring);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - ring; roughnessFactor = mix(roughnessFactor, .4, ring);');
  };
  m.customProgramCacheKey = () => 'ring'; return m;
}
let liegen = [-1, -1];                         // the kinds on the table now, by side
const matten = {};
const steinMat = (i, ring) => { const k = i + (ring || ''); return matten[k] || (matten[k] = ring ? beringt(STEINE[i].make(), ring) : STEINE[i].make()); };
const discMat = (o) => { const L = liegen[0] < 0 ? [0, 1] : liegen; return steinMat(L[o], o ? ringFarbe(L) : null); };
const discHud = () => { const L = liegen[0] < 0 ? [0, 1] : liegen; return [STEINE[L[0]].hud, ringFarbe(L) || STEINE[L[1]].hud]; };
const meshes = new Map();
function addMesh(d, lift = 0) {
  const m = new THREE.Mesh(discGeo, discMat(d.owner));
  m.castShadow = m.receiveShadow = true;
  m.position.set(d.x * sg(), restY(d) + lift, d.z * sg());
  const sh = new THREE.Mesh(shadowGeo, shadowMat);               // the dark seam where a disc sits on the wood
  sh.scale.set(C.R_DISC * 2.9, 1, C.R_DISC * 2.9); sh.renderOrder = 1; sh.visible = false;
  m.userData.sh = sh;
  scene.add(m, sh); meshes.set(d.id, m); schattenNeu();
  return m;
}
const schattenNeu = () => { shadowFrames = Math.max(shadowFrames, 2); };
function removeMesh(d) { schattenNeu(); const m = meshes.get(d.id); if (m) { scene.remove(m, m.userData.sh); meshes.delete(d.id); } }
function restY(d) {
  if (d.st === HOLE) return -C.HOLE_DEPTH + C.H_DISC / 2;
  if (d.st === DITCH) return -C.DITCH_DROP + C.H_DISC / 2;
  return C.H_DISC / 2;
}
let leer = false;
const qYaw = new THREE.Quaternion(), qTilt = new THREE.Quaternion(), AX = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
function syncMeshes(dt) {
  const sgn = sg();
  if (leer !== !!view.leeresBrett) { leer = !leer; for (const m of meshes.values()) m.visible = !leer; katzenplatz.visible = !leer; shadowFrames = 20; }      // put away while the menu lies on the board
  if (replay && G.phase !== 'moving') return;      // the real discs wait unseen while the copies run
  for (const d of world.discs) {
    const m = meshes.get(d.id);
    if (!m) continue;
    const a = d.anim, sh = m.userData.sh, vor = m.position, vx = vor.x, vy = vor.y, vz = vor.z;
    if (a) {
      schattenNeu();
      sh.visible = false;
      a.t += dt;
      if (a.t < 0) continue;
      const k = clamp(a.t / a.dur, 0, 1), e = a.aus ? 1 - (1 - k) * (1 - k) * (1 - k) : k * k * (3 - 2 * k);      // aus: pushed off at once, running out
      m.position.set(a.fx + (a.tx - a.fx) * e, a.fy + (a.ty - a.fy) * e + a.arc * Math.sin(Math.PI * k), a.fz + (a.tz - a.fz) * e);
      if (a.shrink) m.scale.setScalar(1 - 0.8 * e);
      if (a.spin) m.rotation.x = a.spin * k * 6.2832;
      if (k >= 1) { d.anim = null; m.rotation.set(0, 0, 0); a.done(); }
      continue;
    }
    const ty = restY(d);
    let y = m.position.y;
    if (y > ty + 1e-4) { d.yv = (d.yv || 0) - 700 * dt; y += d.yv * dt; if (y <= ty) { y = ty; d.yv = 0; } }
    else { y = ty; d.yv = 0; }
    m.position.set(d.x * sgn, y, d.z * sgn);
    if (Math.abs(vx - vor.x) + Math.abs(vy - y) + Math.abs(vz - vor.z) > 1e-4) schattenNeu();
    sh.visible = y - ty < 1.2 && !leer; sh.position.set(d.x * sgn, ty - C.H_DISC / 2 + 0.02, d.z * sgn);
    qYaw.setFromAxisAngle(UP, -d.a);
    if (d.st === DITCH && y > ty + 0.02) {     // tipping over the edge of the playing surface
      const r = Math.hypot(d.x, d.z) || 1, t = clamp((r - C.R_SURF) / (1.3 * C.R_DISC), 0, 1);
      AX.set(d.z / r * sgn, 0, -d.x / r * sgn);
      qTilt.setFromAxisAngle(AX, Math.sin(Math.PI * t) * 0.5);
      m.quaternion.copy(qTilt).multiply(qYaw);
    } else m.quaternion.copy(qYaw);
  }
}
/* ---------- camera = the player's head. The seat never moves: dragging leans the upper body sideways or changes
   how steeply you look down, pinching leans forward over the board. The lens never changes, so nothing here is a zoom. ---------- */
const EL0 = 0.8, EL_MIN = 0.3, EL_MAX = 1.42;
/* Two poses. FIT is only used to choose the field of view (wide enough to see the whole board from there).
   HOME is how the player sits by default: leaning well in, eyes low over the near edge, head to the left of the line
   through the middle, so the board fills the screen and is seen from the side, as from a chair pulled up to the table.
   (Taken from the view the player set up by hand.) Looking around starts from HOME and returns to it. */
const FIT = [-0.28, 0.8, 0.3], SX0 = -0.45, EL_HOME = 0.3, FW0 = 0.5;
const cs = { zoom: 1, zoomT: 1, hold: 0, shake: 0, sx: SX0, sxT: SX0, el: EL_HOME, elT: EL_HOME, fw: FW0, fwT: FW0, fx: 0, fz: 0, px: 0, pz: 0, pxT: 0, pzT: 0, sq: 0.7, rx: 1, rz: 0 };
/* How far from the middle of the board the eyes may wander, in cm. Sitting back, the board stays the subject of the
   picture; leaning in, the head hangs over the board and may look at anything on it, up to its edge. */
const panMax = (f) => 17 + 13 * f;
const view = { W: 1, H: 1, flick: 200, pxPerCm: 5, T: 0.6, shift: 0 };
/* Which side of the board this screen sits at. The room, the light and the camera stay where they are; for the far
   seat everything on the board is drawn turned by half a turn, which on a round board equals walking round the table.
   toScreen and toBoard do that turn, so the rest of the code thinks in the board's own coordinates. */
let seat = 0;
/* At the table ("Am Tisch"): one device lies flat between the two players. Here the board does not turn; the camera goes
   round it instead (tischPose), so that nothing jumps in front of the player who is waiting. */
let tisch = false, geteilt = false;            // geteilt: at the table with a split screen, each player with a picture of their own
const sg = () => (seat === 0 || tisch ? 1 : -1);
const V3 = new THREE.Vector3(), NDC = new THREE.Vector2(), ray = new THREE.Raycaster();

function toScreen(x, y, z) {
  V3.set(x * sg(), y, z * sg()).project(cam);
  return { x: (V3.x + 1) / 2 * view.W, y: (1 - V3.y) / 2 * view.H };
}
function toBoard(sx, sy, yPlane) {
  NDC.set(sx / view.W * 2 - 1, -(sy / view.H * 2 - 1));
  ray.setFromCamera(NDC, cam);
  const o = ray.ray.origin, d = ray.ray.direction;
  if (d.y > -1e-4) return null;
  const t = (yPlane - o.y) / d.y;
  return { x: (o.x + d.x * t) * sg(), z: (o.z + d.z * t) * sg() };
}
function setPose(ex, ey, ez, tx, tz) { cam.position.set(ex, ey, ez); cam.lookAt(tx, 0, tz); cam.updateMatrixWorld(true); }
/* Once per screen size: choose the lens so that the board fills the screen from the neutral seat. */
/* Where the head is and what it looks at: upright on its arc above the seat, shifted sideways when leaning left or
   right; leaning forward brings it down over the board, close to the spot being looked at. */
function headPose(sx, el, fw, fx, fz, px = 0, pz = 0) {
  const p = headPose0(sx, el, fw, fx, fz), f = fw * fw * (3 - 2 * fw);
  /* Shifting the view: sitting upright only the eyes turn to the new spot; the further the player leans in, the more
     the head goes along, because it hangs over the spot being looked at. The seat itself never moves. */
  p[0] += px * f; p[2] += pz * f; p[3] += px; p[4] += pz;
  return p;
}
function headPose0(sx, el, fw, fx, fz) {
  const u = (el - EL_MIN) / (EL_MAX - EL_MIN);
  const ex = sx * 44, ey = 100 * Math.sin(el) * (1 - 0.06 * sx * sx), ez = 100 * Math.cos(el);
  const f = fw * fw * (3 - 2 * fw);
  const nx = fx + ex * 0.3, ny = 14 + 26 * u, nz = fz + 23 - 11 * u;
  return [ex + (nx - ex) * f, ey + (ny - ey) * f, ez + (nz - ez) * f, sx * 3 + (fx - sx * 3) * f, fz * f];
}
function fitView() {
  if (tisch) return tischFit();
  const { W, H } = view, portrait = H >= W;
  setPose(...headPose(FIT[0], FIT[1], FIT[2], 0, 0));        // the field of view: wide enough to see the whole board from the FIT pose
  const inv = cam.matrixWorldInverse, fitR = portrait ? C.R_SURF + 1.2 : R_OUT;
  let tx = 0, tyMin = 1e9, tyMax = -1e9;
  for (let i = 0; i < 48; i++) {
    const a = i / 48 * 6.2832, sx = Math.sin(a), cz = Math.cos(a);
    V3.set(sx * fitR, 0, cz * fitR).applyMatrix4(inv);
    tx = Math.max(tx, Math.abs(V3.x / -V3.z));
    for (const y of [RAIL_TOP, TABLE_Y]) {
      V3.set(sx * R_OUT, y, cz * R_OUT).applyMatrix4(inv);
      const Y = V3.y / -V3.z;
      if (Y < tyMin) tyMin = Y;
      if (Y > tyMax) tyMax = Y;
    }
  }
  const bandTop = portrait ? 70 : H * (H < 600 ? 0.31 : 0.27),      // held sideways the board leaves room above it for the player opposite
     bandBot = H - view.flick, bandH = Math.max(120, bandBot - bandTop);
  view.T = Math.max(tx / (0.985 * W / H), (tyMax - tyMin) * H / (2 * bandH));
  /* On a wide upright screen (tablet, half a tablet, unfolded phone) the board could fill the picture up to the bar and
     push the player opposite out of it. There the picture grows wider until a head fits in between. */
  if (portrait && W / H > 0.6) {
    const luft = (H - view.oben) * 0.2;
    view.T = Math.max(view.T, (tyMax - tyMin) * H / (2 * (bandBot - view.oben - luft)));
  }
  view.shift = bandBot - (H / 2 - (tyMin / view.T) * H / 2);
  cam.fov = view.fov = 2 * Math.atan(view.T) * 180 / Math.PI;
  cam.setViewOffset(W, H, 0, -view.shift, W, H);
  const a = toScreen(-10, 0, 0), b = toScreen(10, 0, 0);
  view.pxPerCm = Math.hypot(b.x - a.x, b.y - a.y) / 20;          // flick strength is always measured against this seat view
}
/* Stroking the cat with one's own hand: the player leans over to it and sits back up afterwards. How they had chosen to look (cs) stays as it was; a finger
   that begins anything else ends it. p: from where (e), at what (t), through which lens (fov), and k, how far they have leaned; v is the speed of that. */
const beug = { k: 0, v: 0, p: null, an: false };
function beuge(x, z) {
  if (tisch || replay || beug.k > 0.05) return;
  beug.p = { k: 0, e: [x + 3, 36, z + 52], t: [x, view.W > view.H ? 6 : 8, z], fov: view.W > view.H ? 27 : 36 }; beug.an = true;
}
function beugeTakt(dt) {
  if (beug.an && (!kz || !kz.p || kz.t < 0.35 || replay || tisch || view.pose || (ptr.mode && ptr.moved > 12) || cs.zoom > 1.02)) beug.an = false;
  if (!beug.an && !beug.k) return;
  const w = 4.4, q = clamp(dt, 0, 0.05); beug.v += (((beug.an ? 1 : 0) - beug.k) * w * w - 2 * w * beug.v) * q; beug.k += beug.v * q;
  if (!beug.an && beug.k < 0.002) beug.k = beug.v = 0; beug.p.k = beug.k; regung = performance.now();
}
function placeCamera() {
  if (tisch) return tischPose();
  const { W, H } = view;
  const kopf = headPose(cs.sx, cs.el, cs.fw, cs.fx, cs.fz, cs.px, cs.pz), p = view.pose || view.nah || (beug.k ? beug.p : null), menue = p ? p.k : 0;
  /* The menu looks at the same table from elsewhere: view.pose says from where (e), at what (t) and through which lens (stubenmenue.js);
     k leads from the seat to there. view.nah is the same for a moment during a game: leaning in for the high five (handschlag.js); beug.p while stroking the cat. */
  if (menue) {
    const mix = (a, b) => a + (b - a) * menue;
    cam.position.set(mix(kopf[0], p.e[0]), mix(kopf[1], p.e[1]), mix(kopf[2], p.e[2])); cam.lookAt(mix(kopf[3], p.t[0]), mix(0, p.t[1]), mix(kopf[4], p.t[2])); cam.updateMatrixWorld(true);
    cam.fov = mix(view.fov, p.fov);
  } else { setPose(...kopf); cam.fov = view.fov; }
  const m = cam.matrixWorld.elements;
  cs.rx = m[0]; cs.rz = m[2]; cs.sq = clamp(m[9], 0.12, 1);
  const seit = (view.seit || 0) * (1 - menue);  // the picture moved aside while a sheet covers the right half (zettel.js)
  cam.setViewOffset(W, H, seit, -view.shift * (1 - menue), W, H);
  if (menue) return;
  const z = cs.zoom;
  if (z > 1.002 || cs.shake > 0.01) {
    const F = toScreen(0, 0, 0), sh = cs.shake * 9;
    cam.setViewOffset(W, H, seit + F.x - F.x / z + (rand() - 0.5) * sh, -view.shift + F.y - F.y / z + (rand() - 0.5) * sh, W / z, H / z);
  }
}
/* ---------- one device flat on the table ----------
   Both players see the same picture, from opposite ends. It is taken from straight above, which is fair to both and is how a
   small board would lie there. The player whose turn it is may look around from their own end of the board (cs.sx, el, fw and
   the shift mean the same as in the seat, only from the end TI.seite); how they tilted the view is kept for their next turn.
   Seen from straight above, both ends give exactly the same picture, only turned by half a turn: so the camera first rises
   to the top and changes ends there, unseen.
   TI.dreh: by how many degrees clockwise everything is turned on the screen so that player 0 reads it upright. The two
   always sit at the short edges of the device. Lying flat, a device cannot tell which way is up and may switch its picture
   between upright and sideways at any moment: TI.fest ties player 0 to an edge of the device itself, not of the picture.

   Split screen (geteilt): the device is divided across the middle, and in their own half each player sees the board from their
   own seat, with the other one's figure opposite. There is still one camera only: it is set up for one half after the other
   (vonSeite), always with the measures of the whole screen, so that toScreen, toBoard and every finger go on working in the
   coordinates of the screen. Between two such steps it belongs to the player whose turn it is. cs is that player's view,
   TI.ander the view of the one who waits; when the turn passes, the two change places. */
const HOCH = Math.PI / 2, TI = { seite: 0, dreh: 0, fest: null, D: 125, R: 150, blick: [null, null], ende: false, ok: [false, false], ander: null, wart: null, en: 0, anker: 108, F: 500, el: 0.45, fig: true };      // ende: a round is over and its result lies at both ends
const elMin = () => (geteilt ? 0.36 : tisch ? 0.45 : EL_MIN), elMax = () => (tisch ? HOCH : EL_MAX), rad = (g) => g * Math.PI / 180;
const drehung = (s) => (TI.dreh + 180 * s) % 360;                 // for the player s, degrees clockwise on the screen
const platz = () => (tisch ? TI.seite : seat);                    // from which end the camera looks
const winkel = () => { const o = screen.orientation, a = o && typeof o.angle === 'number' ? o.angle : +window.orientation; return Number.isFinite(a) ? a : 0; };
function gegendreh(dx, dy, s) { const a = -rad(drehung(s)), c = Math.cos(a), n = Math.sin(a); return { x: dx * c - dy * n, y: dx * n + dy * c }; }      // a stretch on the screen, as player s sees it
const R_LINIE = Math.hypot(K.shotPos(0, 0).x, K.shotPos(0, 0).z);
const tischD = (el, f = 0) => TI.D * (1 + 0.1 * Math.cos(el)) * (1 - 0.62 * f);
const halb = () => Math.max(view.W, view.H) / 2;
/* Split screen: how far the middle of the board lies from the player's own edge, in px. The line the discs are shot from stays at the
   same height whatever the tilt, clear of the score sheet and of the edge of the device, which belongs to the system's own gestures.
   Leaning in, the picture is centred in what is left of the half; at the end of a round it makes room for the result. */
function teilMitte(el, f = 0) {
  const g = view.g, nah = TI.anker * g + R_LINIE * Math.sin(el) / (tischD(el) - R_LINIE * Math.cos(el)) * TI.F, mitte = halb() / 2 + 36 * g;
  return (nah + (mitte - nah) * f) * (1 - TI.en) + (halb() + 168 * g) / 2 * TI.en;
}
const KOPF = [[-68, 30], [-84, 26]];            // the figure opposite as either player sees it: how far away (the table is longer on one side) and how high its head must be able to reach, in cm
function teilFit() {                           // as large as the width allows, but the player opposite has to fit in above the far rim
  const kurz = Math.min(view.W, view.H), g = view.g, frei = halb() - TI.anker * g - 7 * g;
  const breit = (el) => { let b = 0; for (let i = 0; i < 90; i++) { const a = i / 90 * 6.2832; b = Math.max(b, C.R_SURF * Math.sin(a) / (tischD(el) - C.R_SURF * Math.cos(a) * Math.cos(el))); } return (kurz / 2 - 3) / b; };
  const ab = (el, z, y) => { const d = tischD(el), c = Math.cos(el), n = Math.sin(el); return R_LINIE * n / (d - R_LINIE * c) + (y * c - z * n) / (d - y * n - z * c); };      // from the line up to a point, as a part of F
  TI.el = 0.45; TI.fig = true; TI.F = Math.min(breit(TI.el), ...KOPF.map(([z, h]) => frei / ab(TI.el, z, TABLE_Y + h)));
  if (TI.F < breit(TI.el) * 0.9 && kurz < 600) {          // a short phone: rather a board one can aim on than a head opposite
    TI.el = 0.62; TI.fig = false; TI.F = Math.min(breit(TI.el), frei / ab(TI.el, -R_OUT, RAIL_TOP));
  }
  TI.R = TI.F * R_OUT / (TI.D - RAIL_TOP);
}
function tischFit() {
  const { W, H } = view, quer = W > H, kurz = Math.min(W, H), lang = Math.max(W, H), a = winkel();
  if (TI.fest === null) TI.fest = (quer ? 270 : 0) + a;
  TI.dreh = ((TI.fest - a) % 360 + 360) % 360;
  if ((TI.dreh % 180 !== 0) !== quer) { TI.dreh = quer ? 270 : 0; TI.fest = TI.dreh + a; }        // a window of another shape than the device
  TI.R = Math.max(kurz * 0.3, Math.min(kurz / 2 * R_OUT / (C.R_SURF + 2.4), lang / 2 - 112 * view.g));      // as in the seat the rim may leave the picture at the sides; both ends keep room for a run-up and the score
  if (geteilt) teilFit();
  cam.fov = 2 * Math.atan(H / 2 / TI.R * R_OUT / (TI.D - RAIL_TOP)) * 180 / Math.PI;
  view.pxPerCm = TI.R / R_OUT;
}
function tischPose(b = cs, seite = TI.seite) {
  const f = b.fw * b.fw * (3 - 2 * b.fw), az = b.sx * 0.9, s = seite ? -1 : 1, flach = Math.cos(b.el);
  const d = tischD(b.el, f) * (geteilt ? 1 + TI.en * Math.max(0, 2 * TI.R / (halb() - 160 * view.g) - 1) : 1);
  const tx = b.fx * f + b.px, tz = b.fz * f + b.pz;
  cam.up.set(-Math.sin(az) * s, 0, -Math.cos(az) * s);
  setPose((tx + Math.sin(az) * flach * d) * s, Math.sin(b.el) * d, (tz + Math.cos(az) * flach * d) * s, tx * s, tz * s);
  const m = cam.matrixWorld.elements;
  cs.rx = m[0]; cs.rz = m[2]; cs.sq = clamp(m[9], 0.12, 1);
  cam.rotateZ(rad(drehung(seite))); cam.updateMatrixWorld(true);
  const w = rad(drehung(seite)), t = geteilt ? halb() - teilMitte(b.el, f) : tischSenk(b.el);      // tilted, the board needs less height: it moves towards the player and leaves room for the figure
  cam.setViewOffset(view.W, view.H, Math.sin(w) * t, -Math.cos(w) * t, view.W, view.H);
}
/* Do something with the picture of player s: in a split screen the camera is set up for their half meanwhile. */
function vonSeite(s, fn) {
  if (!geteilt || s === TI.seite) return fn();
  tischPose(TI.ander, s);
  try { return fn(); } finally { tischPose(); }
}
const blicke = () => (geteilt ? [0, 1] : [platz()]);
const inHaelfte = (x, y) => (gegendreh(x - view.W / 2, y - view.H / 2, 0).y > 0 ? 0 : 1);      // whose half of the device is this?
const tischSenk = (el) => TI.R * (1 - Math.sin(el)) * 0.5;
/* How far something at height y and depth z appears below the far edge of the player's picture (in px) when they look around at the usual slant. */
function tischLuft(y, z, el = geteilt ? TI.el : 0.72) {
  const oben = halb() - (geteilt ? teilMitte(el) : -tischSenk(el));
  const d = TI.D * (1 + 0.1 * Math.cos(el)), dy = y - Math.sin(el) * d, dz = z - Math.cos(el) * d;
  return oben - (dy * Math.cos(el) - dz * Math.sin(el)) / (-dy * Math.sin(el) - dz * Math.cos(el)) * TI.R * (TI.D - RAIL_TOP) / R_OUT;
}
/* Once a frame: does the device lie on the table right now (or is the menu open, which is read like any other page)? */
const NICHT_AM_TISCH = ['menu', 'lobby', 'help', 'hist', 'appInfo', 'nameKarte'];
function tischPruefe() {
  const an = !!(M && M.tisch) && !NICHT_AM_TISCH.some((o) => $(o).classList.contains('open'));
  const teil = an && !!M.geteilt;
  if (an === tisch && teil === geteilt) return;
  tisch = an; geteilt = teil; cam.up.set(0, 1, 0); brettMat[0].clearcoat = an ? 0.03 : 0.08; brettMat[0].roughness = an ? 0.8 : 0.62;      // from above the lamp's reflection would lie across one player's fields
  $('app').classList.toggle('amTisch', an); $('app').classList.toggle('geteilt', teil); $('sensPanel').hidden = true; emoOffen(false);
  ptr.id = null; ptr.mode = null; pinch = null; touches.clear(); shadowFrames = 20;
  TI.wart = null; TI.en = TI.ende ? 1 : 0; TI.endeWar = TI.ende;
  if (an) { TI.seite = seat; TI.blick = [null, null]; resetView(); for (const [a, b] of ZIELE) cs[a] = cs[b]; TI.ander = Object.fromEntries(BLICK.map((k) => [k, cs[k]])); }
  layout();
}
const ZIELE = [['sx', 'sxT'], ['el', 'elT'], ['fw', 'fwT'], ['px', 'pxT'], ['pz', 'pzT']], BLICK = [...ZIELE.flat(), 'fx', 'fz'];
const blickVon = (s) => { const b = TI.blick[s]; if (b) [cs.sxT, cs.elT] = b; };
function tischTakt(k) {                        // the next player is at the other end: rise, change ends, take up their view
  if (geteilt) {                               // each has a picture of their own: nothing to change but whose it is
    if (TI.seite !== seat) { TI.wart = null; for (const n of BLICK) [cs[n], TI.ander[n]] = [TI.ander[n], cs[n]]; TI.seite = seat; resetView(); blickVon(seat); }
    for (const [a, b] of ZIELE) TI.ander[a] += (TI.ander[b] - TI.ander[a]) * k;
    if (TI.endeWar !== TI.ende) { TI.endeWar = TI.ende; TI.wart = null; resetView(); Object.assign(TI.ander, wieImSitz()); }      // the result is for both, and so is the look at it
    TI.en += ((TI.ende ? 1 : 0) - TI.en) * k;
    return;
  }
  if (TI.seite === seat) return;
  resetView();
  if (HOCH - cs.el > 0.02 || Math.abs(cs.sx) > 0.02 || cs.fw > 0.02 || Math.hypot(cs.px, cs.pz) > 0.4) return;
  Object.assign(cs, { el: HOCH, sx: 0, fw: 0, px: 0, pz: 0 }); TI.seite = seat; blickVon(seat);
}
/* Split screen: whoever waits may look around in their own half meanwhile, with one finger and without a switch, because there is
   nothing to flick. Twice on the same spot: back to the seat. Their next turn begins with their usual view again. */
function wartStart(e) {
  if (TI.wart || TI.ende || e.pointerType === 'mouse' && e.button) return;
  TI.wart = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: e.timeStamp, weit: 0 };
}
function wartZieht(e) {
  const p = TI.wart, b = TI.ander, w = gegendreh(e.clientX - p.x, e.clientY - p.y, 1 - TI.seite);
  p.x = e.clientX; p.y = e.clientY; p.weit = Math.max(p.weit, Math.hypot(p.x - p.x0, p.y - p.y0));
  if (p.weit < 8) return;                      // a finger merely resting there moves nothing
  b.sxT = clamp(b.sxT - w.x * 0.0058, -1, 1); b.elT = clamp(b.elT + w.y * 0.0055, elMin(), elMax());
}
let wartTipp = 0;
function wartEnde(e) {
  const p = TI.wart; TI.wart = null;
  if (p.weit >= 8 || e.timeStamp - p.t0 > 320) return;
  if (kz && geteilt && vonSeite(1 - TI.seite, () => katzeGetippt(p.x0, p.y0))) { wartTipp = 0; return streichle(false, 1 - TI.seite); }      // the cat, seen from their own end
  if (e.timeStamp - wartTipp < 380) { Object.assign(TI.ander, wieImSitz()); wartTipp = 0; } else wartTipp = e.timeStamp;
}
/* Whose finger is it? The hand of the player who waits is never far. While flicking, only touches at the shooter's own end of
   the device count; while looking around, all but those at the other player's end. */
function tischFremd(e) {
  const v = gegendreh(e.clientX - view.W / 2, e.clientY - view.H / 2, seat).y;
  if (geteilt) return v < 0;
  if (G.mode === 'view') return v < -TI.R - 12;
  if (v > 0) return false;
  const p = mineDisc() ? discPx() : null;
  return !p || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 130;
}
const heimEl = () => (!geteilt ? HOCH : TI.ende ? 1.3 : TI.el);
const wieImSitz = () => ({ sxT: 0, elT: heimEl(), fwT: 0, fx: 0, fz: 0, pxT: 0, pzT: 0 });
function resetView() { zug.fw = zug.el = false; if (tisch) { Object.assign(cs, wieImSitz()); return; } cs.sxT = SX0; cs.elT = EL_HOME; cs.fwT = FW0; cs.fx = 0; cs.fz = 0; cs.pxT = 0; cs.pzT = 0; }
function layout() {
  view.W = window.innerWidth; view.H = window.innerHeight; view.g = parseFloat(getComputedStyle($('app')).getPropertyValue('--g')) || 1;      // how much larger signs and buttons are here (index.html)
  view.oben = $('tools').getBoundingClientRect().bottom || 50; view.links = $('zPin').getBoundingClientRect().right; view.rechts = view.W;       // the bar at the top: how far down it reaches, and the gap in it when the phone lies on its side (sitz.js)
  renderer.setSize(view.W, view.H, false);
  fx.width = Math.round(view.W * FX); fx.height = Math.round(view.H * FX);
  view.flick = view.H >= view.W ? clamp(view.H * 0.24 - Math.max(0, 760 - view.H) * 0.28, 116, 230) : clamp(view.H * 0.18, 56, 150);
  fitView();
  placeCamera();
}
/* Turning the phone: some browsers report the new size late, so it is looked at again a little later. A finger that was
   down belongs to the old picture and is let go. */
function turned() { if (window.innerWidth === view.W && window.innerHeight === view.H) return; ptr.id = null; ptr.mode = null; ptr.pass = null; pinch = null; touches.clear(); layout(); }
window.addEventListener('resize', turned);
window.addEventListener('orientationchange', () => { for (const t of [60, 250, 600]) setTimeout(turned, t); });
document.addEventListener('fullscreenchange', () => { layout(); setFullIcon(); setTimeout(layout, 350); });      // the margins for camera and gesture bar can arrive a moment later
document.addEventListener('webkitfullscreenchange', () => { layout(); setFullIcon(); });

/* ---------- sound: wood, computed in sound.js; here it is played and arranged ---------- */
const tuneOf = (id) => 0.965 + ((id * 0.61803) % 1) * 0.07;      // every disc knocks at its own, slightly different pitch
const snd = {
  ctx: null, out: null, raw: null, bank: null, noiseBuf: null, slideG: null, slideF: null, amb: 0, voices: 0, pick: 0, last: new Map(),
  prepare() { if (!this.raw && window.CrokSound) this.raw = window.CrokSound.build(window.CrokSound.RATE); },
  init() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || this.ctx || !window.CrokSound) return;
    this.prepare();
    let ctx;
    try { ctx = new AC(); } catch (e) { return; }
    this.ctx = ctx;
    const mk = (chs, rate) => { const b = ctx.createBuffer(chs.length, chs[0].length, rate); chs.forEach((c, i) => b.getChannelData(i).set(c)); return b; };
    this.bank = {};
    for (const n in this.raw) this.bank[n] = this.raw[n].map((vs) => vs.map((x) => mk([x], window.CrokSound.RATE)));
    const comp = ctx.createDynamicsCompressor();                   // only catches the peaks when many discs knock at once
    comp.threshold.value = -9; comp.knee.value = 6; comp.ratio.value = 4; comp.attack.value = 0.002; comp.release.value = 0.12;
    comp.connect(ctx.destination);
    this.out = ctx.createGain(); this.out.gain.value = settings.sound ? 1 : 0; this.out.connect(comp);
    const conv = ctx.createConvolver(); conv.buffer = mk(window.CrokSound.room(ctx.sampleRate), ctx.sampleRate);
    const wet = ctx.createGain(); wet.gain.value = 0.1;
    this.out.connect(conv); conv.connect(wet); wet.connect(comp);
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), ch = nb.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = rand() * 2 - 1;
    this.noiseBuf = nb;
    const src = ctx.createBufferSource(); src.buffer = nb; src.loop = true;     // lacquered wood sliding over waxed wood: a soft hiss
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 0.45; this.slideF = bp;
    this.slideG = ctx.createGain(); this.slideG.gain.value = 0;
    src.connect(bp); bp.connect(this.slideG); this.slideG.connect(this.out); src.start();
  },
  resume() {
    if (!settings.sound || document.hidden) return;
    if (!this.ctx) this.init();                 // the state is 'suspended', or on the iPhone 'interrupted' after a call
    if (this.ctx && this.ctx.state !== 'running') { const p = this.ctx.resume(); if (p && p.catch) p.catch(() => {}); }
  },
  pause() { if (this.ctx && this.ctx.state === 'running') { const p = this.ctx.suspend(); if (p && p.catch) p.catch(() => {}); } },      // nobody listens: the sound hardware may sleep
  setOn(on) { if (on) this.resume(); if (this.out) this.out.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.02); if (!on) setTimeout(() => { if (!settings.sound) this.pause(); }, 200); },
  /* one recorded-like sound: name, strength layer, loudness, pitch, position left/right, delay */
  play(name, o = {}) {
    const ctx = this.ctx, g = o.gain === undefined ? 1 : o.gain;
    if (!ctx || !this.bank || g < 0.004 || (this.voices > 24 && g < 0.3)) return;
    const layers = this.bank[name], vs = layers[Math.min(layers.length - 1, o.layer || 0)];
    this.pick = (this.pick + 1 + Math.floor(rand() * (vs.length - 1))) % vs.length;          // never the same take twice in a row
    const src = ctx.createBufferSource(), gn = ctx.createGain();
    src.buffer = vs[this.pick % vs.length];
    src.playbackRate.value = (o.rate || 1) * (0.985 + rand() * 0.03);
    gn.gain.value = g; src.connect(gn);
    let node = gn;
    if (o.pan && ctx.createStereoPanner) { const pn = ctx.createStereoPanner(); pn.pan.value = clamp(o.pan, -1, 1); gn.connect(pn); node = pn; }
    node.connect(this.out);
    this.voices++; src.onended = () => { this.voices--; };
    src.start(ctx.currentTime + Math.max(0, o.at || 0));
  },
  layer(v, soft, hard) { return v < soft ? 0 : v < hard ? 1 : 2; },
  lvl(v, ref) { return Math.pow(clamp(v / ref, 0, 1), 0.8); },
  /* All knocks of one frame, arranged: the same two things touching again right away count once, the strongest come
     first, a pile hit at the same instant is fanned out over a few thousandths of a second (as it is on a real board),
     and the more there are, the less each one adds, so a break-up of five discs is fuller but not five times as loud. */
  knocks(list) {
    if (!this.ctx || !list.length) return;
    const now = this.ctx.currentTime, keep = [];
    for (const k of list) {
      const l = this.last.get(k.key);
      if (l && now + k.at - l.t < 0.04 && k.v < l.v * 1.5) continue;
      this.last.set(k.key, { t: now + k.at, v: k.v }); keep.push(k);
    }
    if (this.last.size > 300) this.last.clear();
    keep.sort((a, b) => b.v - a.v);
    const top = keep.slice(0, 7).sort((a, b) => a.at - b.at), duck = 1 / Math.sqrt(1 + 0.3 * (top.length - 1));
    let prev = -1;
    for (const k of top) {
      let at = k.at;
      if (at < prev + 0.0015) at = prev + 0.002 + rand() * 0.003;
      prev = at;
      const base = k.name === 'clack' ? 0.9 : k.name === 'peg' ? 0.85 : 0.7;
      this.play(k.name, { layer: this.layer(k.v, 30, 110), gain: base * this.lvl(k.v, 220) * duck, rate: k.tune, pan: k.pan, at });
    }
  },
  flick(v) { this.play('flick', { layer: this.layer(v, 70, 160), gain: 0.3 + 0.6 * this.lvl(v, DISC_MAX) }); },
  place() { this.play('place', { gain: 0.4 }); },
  klatsch() { this.play('klatsch', { gain: 0.8 }); },
  fail() { this.play('place', { gain: 0.28, rate: 0.72 }); },
  ditch(v, at, pan) { this.play('ditch', { layer: this.layer(v, 40, 120), gain: 0.4 + 0.5 * this.lvl(v, 200), at, pan }); },
  hole(at) { this.play('hole', { gain: 0.95, at }); },
  rim(at) { this.play('rim', { gain: 0.55, at }); },
  bar(rate, at, gain) { this.play('bar', { rate, at, gain }); },
  twenty(n) { const up = Math.pow(1.122, Math.min(n - 1, 5)); [1, 1.25, 1.5, 2].forEach((r, i) => this.bar(r * up, 0.22 + i * 0.085, 0.24)); this.bar(2.5 * up, 0.6, 0.15); },
  near() { this.bar(1, 0, 0.12); this.bar(0.84, 0.13, 0.12); },
  pop() { this.bar(2, 0, 0.11); },
  ui() { this.play('clack', { layer: 0, gain: 0.14, rate: 1.2 }); },
  slide(level, speed = 0) {
    if (!this.slideG) return;
    this.slideG.gain.setTargetAtTime(level, this.ctx.currentTime, 0.04);
    this.slideF.frequency.setTargetAtTime(2200 + Math.min(speed, 300) * 8, this.ctx.currentTime, 0.06);
  },
  ambient(dt) {                         // the candle crackles now and then
    const ctx = this.ctx;
    if (!ctx || !settings.sound || ctx.state !== 'running') return;
    this.amb -= dt;
    if (this.amb > 0) return;
    this.amb = 0.2 + rand() * 1.2;
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), dur = 0.012 + rand() * 0.02;
    src.buffer = this.noiseBuf; f.type = 'highpass'; f.frequency.value = 1500 + rand() * 2500;
    g.gain.setValueAtTime(0.01 + rand() * 0.02, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    src.connect(f); f.connect(g); g.connect(this.out);
    src.start(ctx.currentTime, rand() * 1.5); src.stop(ctx.currentTime + dur + 0.03);
  }
};
const buzz = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* not supported */ } };

/* ---------- state: endless flick practice ---------- */
const G = { mode: 'flick', phase: 'wait', aimDisc: null, movingT: 0, ts: 1, tsT: 1, hitStop: 0, slow: 0, tw: 0, shots: 0, streak: 0, shooter: 0, demo: false, paused: false };
let world = K.makeWorld();
const timers = [];
const after = (sec, fn) => timers.push({ t: sec, fn });
const labels = [];
function addLabel(text, cls, x, y, z, ttl) { for (const s of blicke()) labelFuer(s, text, cls, x, y, z, ttl); }
function labelFuer(s, text, cls, x, y, z, ttl) {
  const el = document.createElement('span');
  el.textContent = text; if (cls) el.className = cls;
  const frei = cls === 'streichelt' || cls === 'herz'; let l = { el, x, y, z, frei };
  if (tisch) { const h = document.createElement('i'); h.style.rotate = drehung(geteilt ? s : seat) + 'deg'; h.appendChild(el); $('labels').appendChild(h); l = { el: h, x, y, z, s }; }      // upright for whoever has just shot
  else $('labels').appendChild(el);
  labels.push(l); placeLabel(l);
  setTimeout(() => { l.el.remove(); const i = labels.indexOf(l); if (i >= 0) labels.splice(i, 1); }, ttl * 1000);
}
/* The word rises by about 60 px; at the far rim it starts that much lower, so that it does not climb over the figure. */
function placeLabel(l) { const s = geteilt && l.s !== undefined ? vonSeite(l.s, () => toScreen(l.x, l.y, l.z)) : toScreen(l.x, l.y, l.z), x = s.x, y = s.y, rim = tisch || l.frei ? -1e4 : toScreen(0, RAIL_TOP, -R_OUT).y; l.el.style.left = x + 'px'; l.el.style.top = Math.max(y, rim + 62) + 'px'; if (geteilt) l.el.style.visibility = inHaelfte(x, y) === l.s ? '' : 'hidden'; }
const pop = (text, cls, x, z, ttl = 1.1) => addLabel(text, 'fly ' + cls, x, C.H_DISC, z, ttl);

/* ---------- drawn over the 3D view: dust in the ditch and confetti for a 20. Nothing marks the disc or shows where a flick will go. ---------- */
const parts = [], fxRings = [];
let flashA = 0, ping = null;
function burst(x, y, n, o) {
  if (tisch) o = Object.assign({}, o, { up: 0, g: 0 });              // nothing falls towards one edge of a picture that lies flat
  for (let i = 0; i < n && parts.length < 420; i++) {
    const a = rand() * 6.2832, sp = o.sp * (0.35 + rand());
    parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * (o.flat ? cs.sq : 1) - (o.up || 0) * (0.5 + rand()), g: o.g || 0, drag: o.drag || 2.5,
      t: 0, max: o.life * (0.6 + rand() * 0.7), size: o.size * (0.6 + rand() * 0.8), col: o.cols[(rand() * o.cols.length) | 0], kind: o.kind || 'spark', rot: rand() * 6, vr: (rand() - 0.5) * 16 });
  }
}
function ringAt(x, z, rCm, col, dur = 0.5, w = 4) { fxRings.push({ x, z, r: rCm, col, dur, w, t: 0 }); }
const CONF = ['255,201,74', '76,155,255', '255,100,85', '255,243,220', '120,220,150'];
const fuerAlle = (x, y, z, fn) => { for (const s of blicke()) fn(vonSeite(s, () => toScreen(x, y, z))); };
function confettiFrom(x, z, n) { fuerAlle(x, 1, z, (s) => burst(s.x, s.y, n, { sp: 330, up: 380, g: 900, drag: 1.2, life: 1.7, size: 7, cols: CONF, kind: 'conf' })); }
/* over the stage it comes down from above, across the whole width */
function konfettiRegen() { for (let i = 0; i < 9; i++) burst(view.W * (i + 0.5) / 9, -20 - 40 * (i % 3), 12, { sp: 150, up: -60, g: 420, drag: 1.6, life: 2.6, size: 8, cols: CONF, kind: 'conf' }); }
function dustAt(x, z) { fuerAlle(x, 0, z, (s) => burst(s.x, s.y, 9, { sp: 55, up: 30, life: 0.7, size: 9, cols: ['200,160,110', '150,110,70'], kind: 'dust', flat: true })); }
function projR(x, z, r) {
  const s = toScreen(x, C.H_DISC, z), p = toScreen(x + r * cs.rx * sg(), C.H_DISC, z + r * cs.rz * sg());
  const rx = Math.hypot(p.x - s.x, p.y - s.y);
  return { x: s.x, y: s.y, rx, ry: rx * cs.sq };
}
/* While the disc is held: how far it can be slid. Only the outline of the disc's place at either end of its stretch,
   faint as a pencil mark, fading in and out; none where the disc itself is lying. */
let limA = 0;
function limitMarks(dt) {
  const on = mineDisc() && ptr.mode === 'grab';
  limA += ((on ? 1 : 0) - limA) * (1 - Math.exp(-dt * 9));
  const d = G.aimDisc;
  if (limA < 0.02 || !d) return;
  for (const end of [-C.PHI_MAX, C.PHI_MAX]) {
    const q = K.shotPos(d.owner, end), near = clamp(Math.hypot(d.x - q.x, d.z - q.z) / C.R_DISC - 1.6, 0, 1);
    if (!near) continue;
    fxc.beginPath();
    for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832, s = toScreen(q.x + Math.sin(a) * C.R_DISC, 0.05, q.z + Math.cos(a) * C.R_DISC); if (i) fxc.lineTo(s.x, s.y); else fxc.moveTo(s.x, s.y); }
    fxc.closePath();
    fxc.fillStyle = 'rgba(74,35,12,' + (0.07 * limA * near).toFixed(3) + ')'; fxc.fill();
    fxc.strokeStyle = 'rgba(74,35,12,' + (0.34 * limA * near).toFixed(3) + ')'; fxc.lineWidth = 1.5; fxc.stroke();
  }
}
let fxLeer = false;
function drawFx(dt) {
  /* Most of the time there is nothing to draw: then the canvas is not touched at all and not laid over the picture either. */
  const leer = !parts.length && !fxRings.length && !ping && flashA <= 0.01 && limA < 0.02 && ptr.mode !== 'grab';
  if (leer && fxLeer) return;
  if (leer !== fxLeer) { fxLeer = leer; fx.style.visibility = leer ? 'hidden' : ''; }
  fxc.setTransform(FX, 0, 0, FX, 0, 0);
  fxc.clearRect(0, 0, view.W, view.H);
  const now = performance.now();
  limitMarks(dt);
  fxc.lineCap = 'round';
  for (let i = fxRings.length - 1; i >= 0; i--) {
    const r = fxRings[i]; r.t += dt;
    const k = r.t / r.dur;
    if (k >= 1) { fxRings.splice(i, 1); continue; }
    const e = projR(r.x, r.z, r.r * (0.25 + 0.75 * (1 - (1 - k) * (1 - k))));
    fxc.strokeStyle = 'rgba(' + r.col + ',' + (0.9 * (1 - k)).toFixed(3) + ')'; fxc.lineWidth = r.w * (1 - k) + 1;
    fxc.beginPath(); fxc.ellipse(e.x, e.y, e.rx, e.ry, tisch ? rad(drehung(TI.seite)) : 0, 0, 6.2832); fxc.stroke();
  }
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.t += dt;
    if (p.t >= p.max || p.y > view.H + 40) { parts.splice(i, 1); continue; }
    const dr = Math.exp(-p.drag * dt);
    p.vx *= dr; p.vy = p.vy * dr + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    const k = p.t / p.max;
    if (p.kind === 'spark') {
      fxc.globalCompositeOperation = 'lighter';
      fxc.fillStyle = 'rgba(' + p.col + ',' + (1 - k).toFixed(3) + ')';
      fxc.beginPath(); fxc.arc(p.x, p.y, p.size * (1 - 0.6 * k), 0, 6.2832); fxc.fill();
    } else if (p.kind === 'dust') {
      fxc.globalCompositeOperation = 'source-over';
      fxc.fillStyle = 'rgba(' + p.col + ',' + (0.3 * (1 - k)).toFixed(3) + ')';
      fxc.beginPath(); fxc.arc(p.x, p.y, p.size * (0.5 + k), 0, 6.2832); fxc.fill();
    } else {
      fxc.globalCompositeOperation = 'source-over';
      fxc.save(); fxc.translate(p.x, p.y); fxc.rotate(p.rot); fxc.scale(1, Math.cos(p.rot * 1.7));
      fxc.fillStyle = 'rgba(' + p.col + ',' + Math.min(1, 3 * (1 - k)).toFixed(3) + ')';
      fxc.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66); fxc.restore();
    }
  }
  fxc.globalCompositeOperation = 'source-over';
  if (ping) {
    const k = (now - ping.t) / 320;
    if (k >= 1) ping = null;
    else { fxc.strokeStyle = 'rgba(' + GOLD + ',' + (0.85 * (1 - k)).toFixed(3) + ')'; fxc.lineWidth = 4; fxc.beginPath(); fxc.arc(ping.x, ping.y, 10 + 40 * k, 0, 6.2832); fxc.stroke(); }
  }
  if (flashA > 0.01) { fxc.fillStyle = 'rgba(255,225,150,' + flashA.toFixed(3) + ')'; fxc.fillRect(0, 0, view.W, view.H); flashA *= Math.exp(-dt * 7); }
}

/* ---------- HUD ---------- */
/* Everything the game has to say stands in one spot, the slip of paper at the bottom right (--slot in index.html): there it
   covers neither the figure opposite nor the board. So only one thing speaks at a time: a big word goes first, a notice
   waits for it, and "your move" waits for the notice. */
const slot = { until: 0, toast: 0, cue: 0 }, slotWait = () => Math.max(0, slot.until - performance.now());
function banner(html, dur = 1.5) {
  if (tisch) return window.__tisch.sagt(html, dur, -1, true);
  const b = $('banner'); slotClear();
  b.innerHTML = html; b.style.setProperty('--bd', dur + 's');
  b.className = ''; void b.offsetWidth; b.className = 'show';
  slot.until = performance.now() + dur * 1000;
}
function slotClear() { clearTimeout(slot.toast); clearTimeout(slot.cue); $('toast').className = ''; $('cue').classList.remove('show'); }
function toast(msg, dur = 2.6) {
  if (tisch) return window.__tisch.sagt(msg, dur);
  const t = $('toast'), w = $('toast').className ? 0 : slotWait(); slotClear();
  slot.toast = setTimeout(() => { t.textContent = msg; t.className = 'show'; slot.toast = setTimeout(() => { t.className = ''; }, dur * 1000); }, w);
  slot.until = performance.now() + w + dur * 1000;
}
function hud() { $('nTw').textContent = G.tw; $('nShots').textContent = G.shots; $('nStreak').textContent = G.streak; }

/* ---------- practice flow: a fresh disc after every shot ---------- */
/* Every disc starts in the middle of its owner's line, whoever plays and in every mode; only if a disc lies in the way
   there, at the nearest free spot. */
function spawnAim(owner) {
  const phi = K.freePhi(world, owner, 0, null), q = K.shotPos(owner, phi);
  const d = K.addDisc(world, owner, q.x, q.z);
  d.phi = phi; G.aimDisc = d;
  const m = addMesh(d, 2.6);
  G.phase = 'aim';
  if (!(gegenueber() && owner !== seat && window.__sitz && window.__sitz.legtAuf(d, m, () => snd.place()))) snd.place();      // the figure opposite lays its disc down by hand
  return d;
}
function nextDisc() { if (M) return; if (T && T.setup) { const f = T.setup; T.setup = null; f(); } spawnAim(0); grundstellung(); sagUmschalten(1.6); if (T) T.phi0 = G.aimDisc.phi; if (!G.cued) { G.cued = true; cue('Schnipsen', 0); } }
function cue(text, owner) {
  if (tisch) return;                          // both score sheets say whose turn it is
                   // a finger flicking a disc, shown briefly: your move
  const el = $('cue'), m = M, turn = M && M.turn; clearTimeout(slot.cue);
  slot.cue = setTimeout(() => {
    if (m !== M || (M && (M.turn !== turn || M.phase !== 'play'))) return;      // the moment has passed
    $('cueText').textContent = text;
    el.style.setProperty('--cue', 'var(--p' + (owner ? 1 : 0) + ')');
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    slot.cue = setTimeout(() => el.classList.remove('show'), 2300);
  }, slotWait());
}
function setPhi(d, phi) {
  const f = K.freePhi(world, d.owner, phi, d), q = K.shotPos(d.owner, f);
  d.phi = f; d.x = q.x; d.z = q.z;
}
const phiAt = (b, owner) => { let a = Math.atan2(b.x, b.z) - (owner ? Math.PI : 0); while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
function launch(d, vx, vz, w = 0, fromNet = false) {
  const sp = Math.hypot(vx, vz);
  endReplay();                                  // the other phone may be done watching a moment earlier and shoot: the real discs must be seen
  if (!fromNet) katzeHalt(d);
  d.vx = vx; d.vz = vz; d.w = w;
  if (tisch) TI.blick[d.owner] = [cs.sxT, cs.elT];
  setKz(kz);                                   // the cat, as it sits right now, is part of the shot
  if (M && M.mode === 'online' && !fromNet) net.sendShot(d);
  keepShot(d);
  K.beginShot(world, d);
  G.shots++;
  G.aimDisc = null; G.phase = 'moving'; G.movingT = 0; G.klemmT = 0; G.rueck = 0;
  snd.flick(sp); buzz(Math.round(6 + 22 * clamp(sp / DISC_MAX, 0, 1)));
  hud();
}
/* ---------- replay of the last shot ----------
   Every shot is noted as it starts: where each disc lay and how the shooter was struck. The physics gives the same
   result for the same start, so a replay is the shot simply run again, on copies of the discs, at half speed, while the
   real discs wait unseen. On one phone a tap starts it. On two phones one asks and the other has to agree within
   RP_WINDOW; then it runs on both. The question travels as a short tag in what each phone tells the other anyway. */
const RP_WINDOW = 10000;
let lastShot = null, replay = null, rpOut = null, rpIn = null, rpSeen = null;
const rpDone = new Set();
function keepShot(d) {
  lastShot = { key: (M ? M.id + '.' + (d.uid || 0) : 'p.' + G.shots), discs: world.discs.filter((x) => x.st !== GONE).map((x) => ({ o: x.owner, x: x.x, z: x.z, a: x.a, st: x.st, vx: x.vx, vz: x.vz, w: x.w, me: x === d })), katze: kz && [kz.x, kz.z] };
  rpOut = rpIn = null; $('rpChip').hidden = true;
}
const canReplay = () => !!lastShot && !replay && G.phase === 'aim' && (!M || M.phase === 'play') && !T;
function askReplay() {
  if (!canReplay()) return;
  if (!M || M.mode !== 'online') return startReplay();
  if (rpIn && performance.now() - rpIn.at < RP_WINDOW) return agreeReplay();          // the other one asked first: this tap is the yes
  if (!net.opp) return toast(gegner() + ' ist nicht verbunden.', 2);
  rpOut = { rid: lastShot.key + ':' + Math.floor(Math.random() * 1e6), at: performance.now() };
  net.set({ rp: rpOut.rid });
  toast('Wiederholung angefragt. ' + (net.oppName || 'Der Gegner') + ' muss zustimmen.', 2.6);
}
function agreeReplay() {
  if (!rpIn || !canReplay() || performance.now() - rpIn.at > RP_WINDOW) return;
  net.set({ rp: rpIn.rid });                                   // saying the same tag back is the yes
  rpDone.add(rpIn.rid); rpIn = null; startReplay();
}
function heardReplay(tag) {                    // what the other phone says about replays, each change seen once
  if (tag === rpSeen) return;
  rpSeen = tag;
  if (typeof tag !== 'string' || tag.length > 40 || !lastShot || tag.indexOf(lastShot.key + ':') !== 0 || rpDone.has(tag)) return;
  if (rpOut && tag === rpOut.rid) { if (performance.now() - rpOut.at < RP_WINDOW && canReplay()) { rpDone.add(tag); rpOut = null; startReplay(); } return; }
  rpIn = { rid: tag, at: performance.now() };
}
function startReplay() {
  if (!lastShot || replay) return;
  const w = K.makeWorld(), ms = [];
  for (const q of lastShot.discs) {
    const d = K.addDisc(w, q.o, q.x, q.z); d.a = q.a; d.st = q.st;
    if (q.me) { d.vx = q.vx; d.vz = q.vz; d.w = q.w; K.beginShot(w, d); }
    const m = new THREE.Mesh(discGeo, discMat(q.o)); m.castShadow = m.receiveShadow = true; m.position.y = restY(d); scene.add(m); ms.push([d, m]);
  }
  if (lastShot.katze) { K.setKatze(w, ...lastShot.katze); katzeSitzt(...lastShot.katze); } else katzbild.weg();
  for (const m of meshes.values()) { m.visible = false; m.userData.sh.visible = false; }
  replay = { w, ms, t: 0, rest: 0 };
  rpOut = rpIn = null; $('rpChip').hidden = true; $('rpTag').hidden = false;
  stepReplay(0);
}
function stepReplay(dt) {
  const r = replay, sgn = sg();
  r.t += dt;
  if (r.t > 0.6) { K.advance(r.w, dt * 0.5); drainEvents(dt * 0.5, r.w, true); if (K.atRest(r.w)) r.rest += dt; }       // a breath first, then the shot at half speed
  for (const [d, m] of r.ms) {
    m.position.set(d.x * sgn, m.position.y + (restY(d) - m.position.y) * Math.min(1, dt * 12), d.z * sgn);
    qYaw.setFromAxisAngle(UP, -d.a); m.quaternion.copy(qYaw);
  }
  if (r.rest > 1.2 || r.t > 16) endReplay();
}
function endReplay() {
  if (!replay) return;
  for (const [, m] of replay.ms) scene.remove(m);
  for (const m of meshes.values()) m.visible = true;
  replay = null; $('rpTag').hidden = true;
  if (kz) katzeSitzt(kz.x, kz.z); else katzbild.weg();
}
function replayUi(now) {                       // once a frame: what of all this is on screen
  const btn = $('btnReplay'), chip = $('rpChip'), can = canReplay(), emo = !replay && !$('app').classList.contains('tutor') && (!M || M.phase === 'play');
  if ($('btnEmo').hidden === emo) { $('btnEmo').hidden = !emo; if (!emo) emoOffen(false); }
  const satt = now - emoAt < EMO_PAUSE && !(handschlag() && handschlag().offen()); if ($('btnEmo').disabled !== satt) $('btnEmo').disabled = satt;
  const lern = $('app').classList.contains('tutor'); if (btn.hidden !== lern) btn.hidden = lern; if (btn.disabled === can) btn.disabled = !can;
  if (rpOut && now - rpOut.at > RP_WINDOW) { rpOut = null; toast('Keine Zustimmung zur Wiederholung.', 2.2); }
  if (rpIn && (now - rpIn.at > RP_WINDOW || !can)) rpIn = null;
  const waiting = !!rpOut; if ((btn.getAttribute('aria-pressed') === 'true') !== waiting) btn.setAttribute('aria-pressed', String(waiting));
  if (chip.hidden === !!rpIn) chip.hidden = !rpIn;
  if (rpIn) { const left = Math.ceil((RP_WINDOW - (now - rpIn.at)) / 1000), txt = 'Wiederholung ansehen? · ' + left; if (chip.textContent !== txt) chip.textContent = txt; }
}

function freeDitchSpot(ang) {
  const rr = (C.R_SURF + C.R_DITCH) / 2;
  for (let k = 0; k < 80; k++) {
    const a = ang + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.095, x = Math.sin(a) * rr, z = Math.cos(a) * rr;
    let ok = true;
    for (const o of world.discs) {
      const an = o.anim && o.anim.ditch, ox = an ? o.anim.bx : o.x, oz = an ? o.anim.bz : o.z;
      if ((o.st === DITCH || an) && Math.hypot(ox - x, oz - z) < 2 * C.R_DISC + 0.15) { ok = false; break; }
    }
    if (ok) return { x, z };
  }
  return { x: Math.sin(ang) * rr, z: Math.cos(ang) * rr };
}
function toDitch(d, arc = 3.2) {
  const m = meshes.get(d.id), r = Math.hypot(d.x, d.z);
  const s = freeDitchSpot(r > 3 ? Math.atan2(d.x, d.z) : (rand() - 0.5) * 0.8);
  d.st = GONE;
  d.anim = { t: 0, dur: 0.5, fx: m.position.x, fy: m.position.y, fz: m.position.z, tx: s.x * sg(), ty: -C.DITCH_DROP + C.H_DISC / 2, tz: s.z * sg(), bx: s.x, bz: s.z, arc, ditch: true,
    done: () => { d.x = s.x; d.z = s.z; d.st = DITCH; d.out = true; snd.ditch(50, 0, panOf(s.x, s.z)); dustAt(s.x, s.z); } };
}
function flyOut(d, delay) {
  const m = meshes.get(d.id);
  d.st = GONE;
  d.anim = { t: -delay, dur: 0.8, fx: m.position.x, fy: m.position.y, fz: m.position.z, tx: d.owner === seat ? -22 : 22, ty: 6, tz: d.owner === seat ? 62 : -62, arc: 16, shrink: true, spin: 2, done: () => removeMesh(d) };
}
function settle() { if (M) matchSettle(); else practiceSettle(); }
function practiceSettle() {
  G.phase = 'wait';
  snd.slide(0);
  const sd = world.shot.disc, sdIn20 = sd.st === HOLE;
  let delay = 0.3, scored = 0;
  for (const d of world.discs) {
    if (d.st === HOLE) { scored++; flyOut(d, 0.25); }
    else if (d.st === BOARD && (d.out || (d.isShot && !d.left))) { pop('Raus', 'sad', d.x, d.z); toDitch(d); delay = 0.7; }
  }
  if (scored) {
    G.tw += scored; G.streak++;
    banner(G.streak >= 3 ? G.streak + '× 20!' : G.streak === 2 ? 'Doppel-20!' : '20!');
    snd.twenty(G.streak); buzz([14, 40, 14, 40, 30]);
    confettiFrom(0, 0, 50); delay = 1.3;
  } else {
    G.streak = 0;
    if (sd.st === BOARD) {
      const v = K.zoneValue(sd);
      if (v) { pop('+' + v, 'p0', sd.x, sd.z); snd.pop(); }
      if (Math.hypot(sd.x, sd.z) < 5.5) after(0.2, () => { pop('Knapp!', '', 0, -3, 1.2); snd.near(); });
    }
  }
  const kHit = world.katze && world.katze.hit;
  if (kHit && world.shot.katze && sd.st === BOARD && !sd.out && sd.left) toast('Katze vertrieben. Der Stein bleibt liegen.', 2.6);
  if (T) tutShot({ hitOpp: !!world.shot.hitOpp, in20: sdIn20, zone: sd.st === BOARD ? K.zoneValue(sd) : 0 });
  for (const d of world.discs) { d.chain = false; d.isShot = false; d.out = d.st === DITCH; }
  world.shot = null;
  // keep the board playable: the oldest discs make room
  const on = world.discs.filter((d) => d.st === BOARD);
  for (let i = 0; i < on.length - 8; i++) toDitch(on[i]);
  const dit = world.discs.filter((d) => d.st === DITCH);
  for (let i = 0; i < dit.length - 12; i++) { dit[i].st = GONE; removeMesh(dit[i]); }
  world.discs = world.discs.filter((d) => d.st !== GONE || d.anim);
  hud();
  if (katzeZug(kHit)) delay = Math.max(delay, kzDauer);
  after(delay, nextDisc);
}
function clearBoard() { if (M) return; wipeBoard(); after(0.15, nextDisc); }
/* ---------- a match: 8 discs each per round, shots in turn; what a round is worth and when it is over: modi.js ----------
   M is the running match (null while practising). Everything both players must agree on lives in it and in the list of
   discs on the board; packState() turns that into the one object the two phones exchange. */
const DISCS = 8;
let M = null;
const r4 = (v) => Math.round(v * 1e4) / 1e4;
const byUid = (u) => world.discs.find((d) => d.uid === u && d.st !== GONE);
/* Names: each phone has one, kept in the settings and sent along with the figure. What arrives is another phone's text: it is
   cut to size here, before it is shown anywhere. Without a name everything says "Gegner", as before. */
const NAME_MAX = 12;
const nameRein = (n) => { const t = typeof n === 'string' ? [...n.slice(0, 80).replace(/[<>&]|[\p{Cc}\p{Bidi_Control}]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('').trim() : ''; return /^(du|gegner)$/i.test(t) ? '' : t; };
const gegner = () => net.oppName || 'Gegner';
/* Which discs: one's own choice, the second person's on this device, and those of a match, by side. */
const zweitStein = () => (gibtStein(settings.stein2) ? settings.stein2 : settings.stein ^ 1);
const steineVon = (st) => (Array.isArray(st.steine) && st.steine.length === 2 && st.steine.every(gibtStein) ? st.steine.slice() : gibtStein(st.set * 2) ? [st.set * 2, st.set * 2 + 1] : [0, 1]);      // a page from before everybody had their own sends a pair (set)
function steineNeu() {                         // for the match that begins: what each side has chosen by now
  const ich = settings.stein;
  if (M.mode !== 'online') return [ich, M.ki ? ich ^ 1 : zweitStein()];
  const er = net.opp && gibtStein(net.opp.presence.stein) ? net.opp.presence.stein : M.steine[1 - seat];
  return seat ? [er, ich] : [ich, er];
}
const farbe = (s) => { const L = M ? M.steine : [settings.stein, zweitStein()]; return (s && ringFarbe(L) ? 'Ring-' : '') + STEINE[L[s]].name; };
const deineSteine = (s) => STEINE[M.steine[s]].name + (s && ringFarbe(M.steine) ? ' mit Ring' : '');
/* On one device the first player is the one the phone belongs to, the second may be given a name on the same card. Without a
   name, or with the same one twice, it is the colour of the discs that says who is meant. */
const lokalName = (s) => { const n = nameRein(s ? settings.name2 : settings.name); return s && n.toLowerCase() === nameRein(settings.name).toLowerCase() ? '' : n; };
/* Someone else plays the other side, on another phone or the computer (M.ki, its strength): this device then has one seat only,
   and the figure opposite does the other one's moves by hand. */
const kiGibt = (s) => typeof s === 'string' && Object.hasOwn(STAERKEN, s);
const kiName = (f) => (f && figName(f)) || 'Computer';      // it goes by the name of the figure that plays for it
const gegenueber = () => !!M && (M.mode === 'online' || !!M.ki);
const nameOf = (s) => (gegenueber() ? (s === seat ? 'Du' : M.ki ? kiName(M.kiFig) : gegner()) : lokalName(s) || farbe(s));
function legeAuf(a, b) {                      // the discs on the table change their dress, and the colours on screen follow
  liegen = [a, b]; const root = document.documentElement.style;
  for (const d of world.discs) { const m = meshes.get(d.id); if (m) m.material = discMat(d.owner); }
  discHud().forEach((h, k) => { root.setProperty('--p' + k, h); COL[k] = [1, 3, 5].map((q) => parseInt(h.slice(q, q + 2), 16)).join(','); });
  root.setProperty('--k1', STEINE[b].hud); shadowFrames = 20;
  if (M) scoreHud();
}
const mineDisc = () => G.phase === 'aim' && !!G.aimDisc && (!M || (M.phase === 'play' && G.aimDisc.owner === seat));
const OVS = ['menu', 'lobby', 'pass', 'round', 'help', 'hist', 'info', 'appInfo', 'nameKarte'];
function openOv(id) { if (id === 'menu' && !$('info').classList.contains('open')) menuBlatt(null); for (const o of OVS) $(o).classList.toggle('open', o === id); }
const closeOv = () => openOv(null);
const lockSliders = (on) => { $('mu').disabled = on; $('rest').disabled = on; };

/* ---------- the cat ----------
   Now and then the cat from the sofa sits down in the middle of the board and wants attention (katze.js: how often, where, and what
   it looks like). Stroke it, and it leaves after a moment; strike it with a disc, and it is off at once: that costs the disc's turn,
   but the disc stays where it stops (physics.js). Left alone, it gets bored after four shots.
   kz is the cat on the board: { x, z in the board's coordinates, n: the number of the shot it came after, p: it has been stroked, t }.
   Two phones: it comes and goes only between shots, and whoever has just shot decides, along with everything else on the board
   (packState). A shot carries where the cat sat (k), because one phone may hear of the stroking a little later than the other.
   How often it comes is the choice of whoever invited (M.kw, that seat), as with the mode; M.kf is the last that was heard of it. */
let kz = null, kzWeg = -9;
const katzenplatz = new THREE.Group(); scene.add(katzenplatz);
const katzbild = katzenbild(THREE, katzenplatz, shadowGeo, shadowMat, (n) => { if (n) figurSoll = figurSoll ? Math.min(figurSoll, n) : n; else shadowFrames = Math.max(shadowFrames, 2); }, (art, x) => laut(snd, art, panOf(x * sg(), 0)));
const kzNr = () => (M ? M.v : G.shots), kzGut = (a) => Array.isArray(a) && a.length === 4 && a.every(Number.isFinite) && Math.hypot(a[0], a[1]) < 21 && int(a[2], 0, 1e6);
function setKz(k) { kz = k; if (k) K.setKatze(world, k.x, k.z); else world.katze = null; }
const katzeSitzt = (x, z) => katzbild.sitz(x * sg(), z * sg(), kz ? kz.n : 0), kzSteine = () => world.discs.filter((q) => q.st === BOARD && q !== G.aimDisc).map((q) => ({ x: q.x * sg(), z: q.z * sg() }));
let kzDauer = 1.3;                               // how long its arrival takes; the next disc waits that long
function haeufig() {
  if (T) return 0;
  if (!M || M.mode !== 'online') return settings.katze;
  const p = net.opp && net.opp.presence.katze;
  if (net.opp && !int(p, 0, 4)) return 0;                      // an older version over there knows no cat
  if (M.kw === seat) M.kf = settings.katze; else if (int(p, 0, 4)) M.kf = p;
  return M.kf || 0;
}
/* After a shot. Returns true if it has just arrived: the next disc then waits until it sits. */
function katzeZug(getroffen) {
  const war = kz;
  if (getroffen) kzWeg = kzNr();
  return katzeStell(getroffen || (M && M.phase !== 'play') ? null : katzenZug(K, war, kzNr(), kzWeg, haeufig(), world.discs, rand), true);
}
function katzeStell(k, laeuft) {                  // the cat as it is to be now; laeuft: seen from the board, not after a reload
  if (Array.isArray(k)) k = kzGut(k) ? { x: k[0], z: k[1], n: k[2], p: !!k[3], t: 0.6 } : null;
  const war = kz; if (war && k && war.n === k.n) k.p = k.p || war.p, k.t = war.t === undefined ? k.t : war.t;
  if (war && k && war !== k && war.n === k.n) k.l = war.l, k.s = war.s, k.m = war.m, k.g = war.g, k.r = war.r;
  kzTat = null; setKz(k || null);
  if (!k) { if (war) { kzWeg = kzNr(); katzbild.geht(kzSteine()); } return false; }
  if (war && war.x === k.x && war.z === k.z) return false;
  if (!laeuft) { katzeSitzt(k.x, k.z); return false; }
  kzDauer = katzbild.kommt(k.x * sg(), k.z * sg(), kzSteine(), k.n); after(0.78, () => snd.place());
  if (kzHinweis-- > 0) after(kzDauer, () => { if (kz) toast('Die Katze will gestreichelt werden: einfach antippen. Anschnipsen vertreibt sie auch, kostet aber den Stein.', 4.5); });
  return true;
}
let kzHinweis = 2;
function katzeWieDrueben(k) {                     // the other phone's shot is about to run here: the cat has to sit where it sat there
  const da = Array.isArray(k) && kzGut([k[0], k[1], 0, 0]);
  if (!da) { if (kz) { setKz(null); kzWeg = kzNr(); katzbild.geht(kzSteine()); } return; }
  if (kz && kz.x === k[0] && kz.z === k[1]) return;
  const war = kz; kzTat = null; setKz({ ...(war || { n: kzNr(), p: false }), x: k[0], z: k[1] }); if (war) katzbild.bleib(k[0] * sg(), k[1] * sg(), kz.n); else katzeSitzt(k[0], k[1]);
}
/* Stroked by the player s: one's own hand comes in from below, or the figure opposite reaches out (__sitz.streichel); where on the fur the hand is and what the
   cat makes of it, both come from katzenleben.js. The cat turns its flank to the camera for it, head away from the arm. Stroked again while it lasts, it stays for another round (kz.r counts them, up to KZ_RUNDEN). */
const KZ_LANG = 7, KZ_NOCH = 5.7, KZ_RUNDEN = 5;
/* Which way the cat has to look to see the player s */
const katzeSieht = (s) => (geteilt ? (s === platz() ? 0 : Math.PI) : tisch ? -rad(drehung(s)) : M && s !== seat ? Math.PI : 0);
function streichle(vonDrueben, s = vonDrueben ? 1 - seat : seat) {
  if (!kz || replay || (G.phase === 'moving' && !vonDrueben)) return;
  if (kz.p) { if (!vonDrueben && (kz.t > 2.2 || kz.r >= KZ_RUNDEN || kz.t <= 0)) return; kz.t += KZ_NOCH; kz.r = (kz.r || 1) + 1; }
  else { kz.p = true; kz.t = KZ_LANG; kz.r = 1; kzTat = null; { const wo = katzeSieht(s); katzbild.genuss(geteilt || (!tisch && wo !== 0) ? wo + Math.PI + 1.15 : wo - 1.15, wo); } }
  if (!vonDrueben && s === seat) beuge(kz.x * sg(), kz.z * sg());
  const wer = kz, { x, z } = kz, hand = kz.r === 1 && !!window.__sitz && !!window.__sitz.streichel && window.__sitz.streichel(s, (o) => kz === wer && !!kz.p && !replay && katzbild.streichel(o)); regung = performance.now();
  laut(snd, 'schnurrt', panOf(x, z)); after(2.6, () => { if (kz === wer) laut(snd, 'schnurrt', panOf(x, z)); }); buzz([0, 550, 12, 70, 10, 70, 8]); if (kz.r === 1 && !hand) addLabel('🤚', 'streichelt', x, 15.5, z, 2.4);
  for (let i = 0; i < 5; i++) after(0.9 + i * 0.8, () => { if (kz === wer) addLabel('❤️', 'herz', x + (i % 2 ? 4.4 : -4.4), 12 + i % 3, z, 1.2); });
  if (!vonDrueben && M && M.mode === 'online') net.set({ str: kzTag(), strn: kz.r }, true);
}
/* A tap on the cat itself is a hand on its fur. */
function katzeGetippt(x, y) {
  const l = kz && !replay && G.phase !== 'moving' && katzbild.leib(); if (!l) return false;
  const px = view.H / 2 / Math.tan(cam.fov * Math.PI / 360) * (cam.zoom || 1), p = l.map((q) => { const d = q.distanceTo(cam.position); q.project(cam); return { x: (q.x + 1) / 2 * view.W, y: (1 - q.y) / 2 * view.H, r: Math.max(24, 4.6 * px / d), vorn: q.z < 1 }; });
  return p.some((q, i) => q.vorn && (Math.hypot(q.x - x, q.y - y) < q.r || (i && segDist(p[i - 1].x, p[i - 1].y, q.x, q.y, x, y) < q.r * 0.85)));
}
const kzTag = () => M.id + '.' + kz.n + (kz.g ? '.' + kz.g : '');      // which visit is meant; g: it came while someone was thinking, as the g-th thing it did there
function katzeHoert(pr) { if (!kz || !M || pr.str !== kzTag()) return; if (!kz.p) streichle(true); else if (int(pr.strn, 2, KZ_RUNDEN) && pr.strn > (kz.r || 1)) streichle(true); }
/* While someone is thinking. The longer they do not flick, the likelier it comes (DENKT in katze.js); left alone for long, it plays with the
   discs: it goes to one (zu), then pushes it along or off the board (schlag). That changes the board between two shots, so on two phones the
   one whose turn it is decides and tells the other: M.kg counts what it has done since the last shot (M.kgv), the state carries that number,
   the whole board and kt, what it was doing. The other phone takes over any newer number before it looks at a shot. While a finger flicks, it waits.
   If the shot comes first, it stays where it is just then (katzeHalt), and the disc it was after stays, too. */
let kzTat = null, kzDenk = { d: null, t: 0, soll: Infinity }, kzWarnt = 2;
const kgNr = () => (M && M.kgv === M.v ? M.kg : 0);
const denkt = () => mineDisc() && !T && !G.aimDisc.anim && !replay && ptr.mode !== 'stroke' && (!M || M.mode !== 'online' || !!net.opp) && !document.querySelector('.ov.open') && $('sensPanel').hidden;
function katzeSagt(kt) {                         // it has done something: count it, tell the other phone, keep it for a reload
  if (!M) return; M.kg = kgNr() + 1; M.kgv = M.v; M.kt = kt; if (kt.a === 'kommt') kz.g = M.kg;
  if (M.mode === 'online') net.stand(); else lokal.merke(); scoreHud();
}
function katzeDenkt(dt) {
  const d = G.aimDisc, neu = d !== kzDenk.d;
  if (neu) kzDenk = { d, t: 0, soll: d ? denkpause(haeufig(), rand) : Infinity, st: haeufig() };
  if (!d || !denkt()) return;
  if (kzDenk.st !== haeufig()) kzDenk = { d, t: 0, soll: denkpause(haeufig(), rand), st: haeufig() };
  if (!kz) {
    if (katzbild.art() !== 'weg' || (kzDenk.t += dt) < kzDenk.soll) return;
    const p = katzenPlatz(K, world.discs, rand); kzDenk.t = 0; kzDenk.soll = denkpause(haeufig(), rand) * 1.4; if (!p) return;
    katzeStell({ ...p, n: kzNr(), p: false }, true); katzeSagt({ a: 'kommt' }); return;
  }
  if (kz.p) return;
  if (kzTat) {
    if ((kzTat.t -= dt) > 0) return; const q = kzTat; kzTat = null; kz.l = 0; kz.s = NOCH + rand() * 6;
    if (q.d.st !== BOARD || q.d.x !== q.von[0] || q.d.z !== q.von[1] || !bahnFrei(K, q.d, q.nx, q.nz, world.discs)) { katzbild.bleib(kz.x * sg(), kz.z * sg(), kz.n); return; }      // something is in the way now
    kz.m = (kz.m || 0) + 1; katzbild.schlag(q.raus); steinRutscht(q.d, q.nx, q.nz, q.raus); katzeSagt({ a: 'schlag', u: q.d.uid, x: q.nx, z: q.nz, raus: q.raus }); return;
  }
  if ((kz.m || 0) >= MAL || (kz.l || 0) < (kz.s || ERST) || !['sitzt', 'weg'].includes(katzbild.art())) return;
  const q = katzenSpiel(K, kz, world.discs, d, d.owner, (kz.m || 0) > 0 && rand() < 0.6, rand); if (!q) { kz.l -= 4; return; }
  kzTat = { ...q, von: [q.d.x, q.d.z], t: 0 }; katzeZu(q.x, q.z, q.d); kzTat.t = kzDauer + 2.3;      // time for a long look at the player first katzeSagt({ a: 'zu', u: q.d.uid });
}
function katzeZu(x, z, d) {
  kz.x = x; kz.z = z; setKz(kz); kzDauer = katzbild.zu(x * sg(), z * sg(), { x: d.x * sg(), z: d.z * sg() }); regung = performance.now();
  if (kzWarnt-- > 0) toast('Der Katze ist langweilig, sie spielt mit den Steinen. Streicheln hilft.', 3.6);
}
/* A disc pushed by the paw. The board counts it as moved (or gone) at once, the picture follows. */
function steinRutscht(d, x, z, raus) {
  const m = meshes.get(d.id), w = Math.hypot(x - d.x, z - d.z); if (d.anim) d.anim.done(); d.x = r4(x); d.z = r4(z); d.vx = d.vz = d.w = 0; if (raus) d.st = GONE; regung = performance.now();
  snd.play('place', { gain: raus ? 0.5 : 0.3, rate: raus ? 1.25 : 1, at: 0.08, pan: panOf(x, z) });
  if (!m) return; d.anim = { t: -0.08, dur: raus ? 0.16 + w / 90 : 0.3 + w / 25, fx: m.position.x, fy: C.H_DISC / 2, fz: m.position.z, tx: d.x * sg(), ty: C.H_DISC / 2, tz: d.z * sg(), arc: 0, aus: !raus, done() { if (raus) toDitch(d, 1); } };
  if (raus) pop('Raus', 'sad', x, z);
}
function katzeHalt(d) {                          // the shot goes now: where it is just then, or, if that is no place to be, where it was going
  kzTat = null; if (!kz) return; const art = katzbild.art(); if (art !== 'kommt' && art !== 'spielt') return;
  const w = katzbild.wo(), x = w && Math.round(w.x * sg() * 100) / 100, z = w && Math.round(w.z * sg() * 100) / 100, da = w && sitzFrei(K, x, z, world.discs);
  if (!da && art === 'kommt') { setKz(null); kzWeg = kzNr(); katzbild.geht(kzSteine()); return; }
  if (da) { kz.x = x; kz.z = z; } if (!kz.p) katzbild.bleib(kz.x * sg(), kz.z * sg(), kz.n); void d;
}
/* What the other phone's cat has done since. Only while the other one thinks and nothing rolls. */
function katzeDrueben(st) {
  if (!M || !st || st.id !== M.id || st.v !== M.v || M.phase !== 'play' || M.turn === seat || world.shot || !((st.kg || 0) > kgNr())) return;
  const kt = st.kt || {}, war = kz, d = kt.u && byUid(kt.u), neu = kzGut(st.kz) ? st.kz : null; M.kg = st.kg; M.kgv = st.v; M.kt = st.kt || null;
  if (war && neu && war.n === neu[2] && (war.g || 0) === (st.kzg || 0)) {
    if (war.x !== neu[0] || war.z !== neu[1]) { if (kt.a === 'zu' && d && !war.p) katzeZu(neu[0], neu[1], d); else { kz.x = neu[0]; kz.z = neu[1]; setKz(kz); katzbild.bleib(kz.x * sg(), kz.z * sg(), kz.n); } }
    kz.l = 0; if (neu[3] && !kz.p) streichle(true);
  } else if (!(war === null && neu && kzWeg === M.v && kt.a !== 'kommt')) { katzeStell(null); katzeStell(neu, true); if (kz) kz.g = st.kzg || 0; }      // else: it has already left here
  if (kt.a === 'schlag' && kz && !kz.p) { kz.m = (kz.m || 0) + 1; katzbild.schlag(kt.raus === true); }
  const da = new Map(st.discs.map((q) => [q[0], q]));
  for (const q of world.discs.slice()) { if (q.st !== BOARD || q === G.aimDisc || !q.uid) continue; const s = da.get(q.uid); if (!s) { const r = Math.hypot(q.x, q.z) || 1, h = kt.a === 'schlag' && kt.u === q.uid && kt.raus === true && Number.isFinite(kt.x + kt.z) && Math.hypot(kt.x, kt.z) < C.R_SURF + 1; steinRutscht(q, h ? kt.x : q.x / r * (C.R_SURF + 0.4), h ? kt.z : q.z / r * (C.R_SURF + 0.4), true); } else if (s[2] !== q.x || s[3] !== q.z) steinRutscht(q, s[2], s[3], false); }
  scoreHud(); net.stand();
}
/* A finger on the glass, as a spot on the board: the cat follows it with its eyes and bats at it when it comes close. */
let finger = null;
for (const art of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) gl.addEventListener(art, (e) => { if (!e.isPrimary) return; finger = art === 'pointerdown' || (art === 'pointermove' && finger) ? { x: e.clientX, y: e.clientY } : null; }, { passive: true });
function fingerDa() { const p = finger && !geteilt && !replay && G.phase === 'aim' && toBoard(finger.x, finger.y, 1.5); return p && Math.hypot(p.x, p.z) < 34 ? { x: p.x * sg(), z: p.z * sg() } : null; }
function katzeTakt(dt) {
  const d = G.aimDisc, b = $('btnKatze'), an = !!kz && !kz.p && !replay && !tisch && (!M || M.phase === 'play');
  if (b.hidden === an) b.hidden = !an;
  if (haeufig() > 0 || kz) katzbild.lade();
  if (kz && !kz.p && G.phase === 'aim' && !replay) kz.l = (kz.l || 0) + dt;
  katzeDenkt(dt);
  if (kz && !kz.p && haeufig() === 0 && (!M || M.mode !== 'online' || net.opp)) { kz.p = true; kz.t = 0; }      // switched off while it sits there
  if (kz && kz.p && G.phase !== 'moving' && !replay && (kz.t <= 0 || katzbild.art() === 'genuss' || katzbild.art() === 'weg') && (kz.t -= dt) <= 0) { setKz(null); kzWeg = kzNr(); katzbild.geht(kzSteine()); }
  if (katzbild.art() === 'weg') return;
  let ziel = null, frei = 99, rollt = 0, stein = null;          // what it watches: the fastest disc, else the one about to be shot
  if (replay || G.phase === 'moving') { let v = 4; for (const q of (replay ? replay.w : world).discs) { const s = Math.hypot(q.vx, q.vz); if (q.st === BOARD && s > v) { v = rollt = s; ziel = q; } } } else if (d) ziel = d;
  if (kz) for (const q of world.discs) if (q.st === BOARD && q !== d) { const r = Math.hypot(q.x - kz.x, q.z - kz.z); if (r < frei) { frei = r; stein = q; } }      // room to lie down
  katzbild.dreh(tisch && platz() === 1 ? Math.PI : 0); katzbild.takt(dt, ziel && { x: ziel.x * sg(), z: ziel.z * sg(), v: rollt, vx: ziel.vx * sg(), vz: ziel.vz * sg() }, frei, { finger: fingerDa(), stein: stein && { x: stein.x * sg(), z: stein.z * sg() } });
}
/* The board: on one device it changes as soon as another one is chosen; on two devices both see the choice of whoever invited (M.kw),
   M.kb is the last that was heard of it. Never while discs are running or a finger is down, and a moment late, so that the tap shows first. */
let brettWart = 0;
function brettSoll() {
  if (!M || M.mode !== 'online') return settings.brett;
  const p = net.opp && net.opp.presence.brett;
  if (net.opp && !gibtBrett(p)) return 0;                      // an older version over there knows only the maple board
  if (M.kw === seat) M.kb = settings.brett; else if (gibtBrett(p)) M.kb = p;
  return gibtBrett(M.kb) ? M.kb : 0;
}
function brettTakt() {
  const i = brettSoll();
  if (i === brettDa || G.phase === 'moving' || replay || ptr.id !== null) { brettWart = 0; return; }
  if (++brettWart > 4) { brettWart = 0; legeBrett(i); regung = performance.now(); }
}
/* The slider in the settings and the switch in the menu. */
function katzeUi() {
  const fremd = !!M && M.mode === 'online' && M.kw !== seat, n = fremd ? haeufig() : settings.katze, r = $('katze'), satz = fremd ? 'Zu zweit gilt die Wahl der Person, die eingeladen hat.' : 'Wie oft sie sich aufs Brett setzt. Streicheln oder anschnipsen, dann geht sie.';
  if (r.disabled !== fremd) r.disabled = fremd; if (+r.value !== n) r.value = n;
  if ($('katzeOut').textContent !== KATZE_STUFEN[n].name) { $('katzeOut').textContent = KATZE_STUFEN[n].name; r.setAttribute('aria-valuetext', KATZE_STUFEN[n].name); }
  if ($('katzeSatz').textContent !== satz) $('katzeSatz').textContent = satz;
  $('mKatze').textContent = 'Katze auf dem Brett: ' + (settings.katze ? 'an' : 'aus'); $('mKatze').setAttribute('aria-pressed', String(settings.katze > 0));
}
function setKatzeOft(n) { settings.katze = n; if (n) settings.katzeVor = n; saveSettings(); katzeUi(); if (net.on) net.set({ katze: n }); }

function wipeBoard() {
  endReplay(); lastShot = null; rpOut = rpIn = null;          // a cleared board has no last shot
  for (const d of world.discs) removeMesh(d);
  timers.length = 0; kz = kzTat = null; kzWeg = -9; katzbild.weg();
  world = K.makeWorld(); G.aimDisc = null; G.phase = 'wait';
  ptr.id = null; ptr.mode = null;
  snd.slide(0);
}
function newMatch(mode, extra) {
  M = Object.assign({ mode, id: Math.random().toString(36).slice(2, 10), v: 0, modus: settings.modus, round: 1, nr: 1, games: [0, 0], first: 0, starter: 0, turn: 0, left: [DISCS, DISCS], tw: [0, 0], pts: [0, 0],
    phase: 'play', sum: null, res: null, seats: null, phys: [settings.mu, settings.e], waitT: 0, won: [] }, extra);
  if (!M.steine) M.steine = steineNeu();
  return M;
}
function enterMatch() {
  $('app').classList.add('match'); $('count').hidden = true; $('score').hidden = false; $('btnClear').parentNode.hidden = true;
  closeOv(); TI.fest = null; TI.blick = [null, null]; TI.ende = false; tischPruefe();
  K.setParams({ mu: M.phys[0] / 100, e: M.phys[1] / 100 }); lockSliders(M.mode === 'online');
  scoreHud();
}
function leaveMatch() {
  tutEnd(false); grundstellung();
  if (M && M.mode === 'online') net.leave();
  if (M && M.mode === 'local') lokal.weg();
  M = null; seat = 0; emoWart[0] = emoWart[1] = null; if (handschlag()) handschlag().weg(); tischPruefe();
  $('app').classList.remove('match'); $('count').hidden = false; $('score').hidden = true; $('turn').hidden = true; $('btnClear').parentNode.hidden = false;
  applyPhysics(); lockSliders(false);
}
/* The score at a glance, in three lines. Per player: discs still to play, what is safe in the hole (green), and large
   the number that decides the round, hole and board together as if the round ended now. Below: who leads by how much.
   Above: the round and the score of the match. */
const lastTot = [-1, -1];
function scoreHud() {
  if (!M) return;
  const board = K.boardScore(world), tot = [0, 1].map((s) => board[s] + 20 * M.tw[s]), play = M.phase === 'play';
  $('scRound').textContent = M.phase === 'matchEnd' ? 'Ende' : Modi.MODI[M.modus].name + ', ' + Modi.anzeige(M).kopf;
  $('scPips').textContent = (M.modus === 'match' ? 'Spiele ' + M.games.join(' : ') + ', ' : '') + (M.modus === 'hundert' ? 'Stand ' : 'Zähler ') + M.pts.join(' : ');
  for (const s of [0, 1]) {
    const r = $('scRow' + s), b = r.querySelector('.tot'), safe = r.querySelector('.safe');
    r.querySelector('.nm').textContent = nameOf(s);
    $('scLeft' + s).textContent = M.left[s]; r.querySelector('.lf').style.visibility = play ? '' : 'hidden';
    safe.querySelector('b').textContent = 20 * M.tw[s]; safe.style.visibility = M.tw[s] ? '' : 'hidden';
    b.textContent = tot[s]; b.classList.toggle('long', tot[s] >= 100);
    if (lastTot[s] >= 0 && lastTot[s] !== tot[s]) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
    lastTot[s] = tot[s];
    r.classList.toggle('on', play && M.turn === s);
    r.classList.toggle('ahead', tot[s] > tot[1 - s]);
  }
  const d = tot[0] - tot[1], w = d > 0 ? 0 : 1, lead = $('scLead'), gone = M.mode === 'online' && !net.opp;
  lead.textContent = gone ? gegner() + ' nicht verbunden' : d === 0 ? 'Gleichstand' : nameOf(w) + (gegenueber() && w === seat ? ' führst' : ' führt') + ' mit ' + Math.abs(d);
  lead.className = gone ? 'warn' : '';
  /* Whose turn: the marked row says it, and the cue at the start of an own turn. A line of its own only while waiting
     for the other phone. */
  const t = $('turn'), mine = !gegenueber() || M.turn === seat;
  t.hidden = !play || mine;
  t.textContent = nameOf(1 - seat) + (M.ki || net.opp ? ' ist dran' : ' nicht verbunden');
  t.classList.toggle('me', false);
}
function beginTurn() {
  if (!M || M.phase !== 'play' || G.phase === 'moving' || G.aimDisc) return;
  if (M.tisch) seat = M.turn;
  if (!gegenueber() && seat !== M.turn) { const t = $('passTitle'); t.textContent = nameOf(M.turn) + ' ist dran'; t.style.fontSize = t.textContent.length > 16 ? '24px' : ''; openOv('pass'); scoreHud(); return; }
  const own = !gegenueber() || M.turn === seat;
  const d = spawnAim(M.turn);
  d.uid = (M.round - 1) * 2 * DISCS + (2 * DISCS - M.left[0] - M.left[1]) + 1;
  scoreHud();
  grundstellung();
  if (own) { sagUmschalten(tisch ? 5 : 4.6); cue(gegenueber() ? 'Du bist dran' : nameOf(M.turn) + ' ist dran', M.turn); }
  if (M.mode === 'online') { if (own) net.set({ aim: d.phi }, true); else net.process(); }
}
function matchSettle() {
  G.phase = 'wait'; snd.slide(0);
  if (M.mode === 'online' && world.shot.shooter !== seat) { M.waitT = 0; net.tryAdopt(); return; }      // the shooter's board decides
  resolveHere();
}
function resolveHere() {
  const war = world.shot.disc.uid, res = K.resolve(world), u = (d) => d.uid;
  conclude({ v: M.v, s: res.shooter, valid: res.valid, reason: res.reason, k: res.katze, u: war, scored: res.scored.map(u), foul: res.foul.map(u), line: res.line.map(u) }, null);
}
/* The shooter's phone has decided where everything came to rest; make this board agree before the result is shown. */
function alignBoard(list, sum) {
  const gone = new Set([...sum.scored, ...sum.foul, ...sum.line]), keep = new Set();
  for (const [u, o, x, z] of list) {
    keep.add(u);
    let d = byUid(u);
    if (!d) { d = K.addDisc(world, o, x, z); d.uid = u; addMesh(d); net.dev = 99; }
    else {
      const weit = d.st === BOARD ? Math.hypot(d.x - x, d.z - z) : 99, m = meshes.get(d.id); net.dev = Math.max(net.dev, weit);       // how far this board's own run was off
      if (weit > 0.02 && weit < 8 && m && !d.anim) d.anim = { t: 0, dur: 0.16, fx: m.position.x, fy: m.position.y, fz: m.position.z, tx: x * sg(), ty: C.H_DISC / 2, tz: z * sg(), arc: 0, done() {} };      // it slides there instead of jumping
    }
    d.st = BOARD; d.x = x; d.z = z; d.vx = d.vz = d.w = 0;
  }
  for (const d of world.discs) if ((d.st === BOARD || d.st === HOLE) && !keep.has(d.uid) && !gone.has(d.uid)) { toDitch(d); net.dev = 99; }
}
/* One shot is over. sum says what the rules made of it; st is the shooter's full state when it came over the wire. */
function conclude(sum, st) {
  world.shot = null;
  if (st) alignBoard(st.discs, sum);
  let delay = 0.45, n20 = 0;
  for (const u of sum.scored) { const d = byUid(u); if (!d) continue; M.tw[d.owner]++; n20++; flyOut(d, 0.25); }
  for (const u of sum.foul) { const d = byUid(u); if (d) toDitch(d); }
  for (const u of sum.line) { const d = byUid(u); if (d) { pop('Raus', 'sad', d.x, d.z); toDitch(d); delay = 0.8; } }
  if (!sum.valid) {
    toast(sum.reason === 'nohit' ? 'Ungültig: kein Gegner getroffen, Stein kommt weg' : 'Ungültig: nicht im 15er-Feld geblieben, Stein kommt weg', 3.6);
    snd.fail(); delay = 0.9;
  }
  if (sum.k === 2 && !sum.scored.includes(sum.u) && !sum.line.includes(sum.u) && (byUid(sum.u) || {}).st === BOARD) toast('Katze vertrieben. Der Stein bleibt liegen.', 2.6);
  if (window.__sitz) window.__sitz.ergebnis(sum);                       // the figure opposite answers to how the shot went
  if (n20) { banner(n20 > 1 ? n20 + '× 20!' : '20!'); snd.twenty(1); buzz([14, 40, 14, 40, 30]); confettiFrom(0, 0, 40); delay = 1.3; }
  for (const d of world.discs) {
    d.chain = false; d.isShot = false; d.out = d.st === DITCH;
    if (d.st === BOARD) { d.x = r4(d.x); d.z = r4(d.z); d.vx = d.vz = d.w = 0; }      // both phones continue from exactly the same numbers
  }
  world.discs = world.discs.filter((d) => d.st !== GONE || d.anim);
  world.discs.sort((a, b) => (a.uid || 0) - (b.uid || 0));
  M.left[sum.s] = Math.max(0, M.left[sum.s] - 1); M.turn = 1 - sum.s; M.sum = sum; M.v++;
  if (M.left[0] + M.left[1] === 0) finishRound();
  if (st) Object.assign(M, { v: st.v, round: st.round, starter: st.starter, turn: st.turn, left: st.left.slice(), tw: st.tw.slice(), pts: st.pts.slice(), phase: st.phase, res: st.res }, modusOf(st));
  if (st && st.kz !== undefined) { if (katzeStell(st.kz, true)) delay = Math.max(delay, kzDauer); if (kz) kz.g = st.kzg || 0; } else if (katzeZug(sum.k)) delay = Math.max(delay, kzDauer);
  if (M.mode === 'online') net.publish(); else lokal.merke();
  scoreHud();
  if (M.phase === 'play') after(delay, beginTurn); else after(delay + 0.5, showRound);
}
function finishRound() {
  const board = K.boardScore(world), tot = [board[0] + 20 * M.tw[0], board[1] + 20 * M.tw[1]];
  M.won[M.round - 1] = tot[0] > tot[1] ? 0 : tot[1] > tot[0] ? 1 : 2;      // who took this round (2 = drawn)
  const { add, gw, ende } = Modi.werte(M, tot);
  M.res = { board, tw: M.tw.slice(), tot, add, gw };
  M.phase = ende ? 'matchEnd' : 'roundEnd';
}
/* The large pair of numbers on the slate: what the round counted, or, on stage, how the whole match ended */
function tafelStand(z, mitte) {
  $('rtTot0').textContent = z[0]; $('rtTot1').textContent = z[1]; $('rtMitte').innerHTML = mitte;
  $('roundTafel').classList.toggle('links', z[0] > z[1]); $('roundTafel').classList.toggle('rechts', z[1] > z[0]);
}
function showRound() {
  if (!M || M.phase === 'play' || !M.res) return;
  histRound();
  const r = M.res, end = M.phase === 'matchEnd', w = r.add[0] === r.add[1] ? -1 : r.add[0] > r.add[1] ? 0 : 1, gw = r.gw >= 0 ? r.gw : -1;
  const verb = (s) => (gegenueber() && s === seat ? 'gewinnst' : 'gewinnt');
  let title = 'Runde ' + M.round + ': ' + (w < 0 ? 'unentschieden' : nameOf(w) + ' ' + verb(w));
  if (gw >= 0) title = nameOf(gw) + ' ' + verb(gw) + ' das ' + Modi.spielNr(M) + '. Spiel';
  if (end) { const mw = Modi.sieger(M); title = nameOf(mw) + ' ' + verb(mw) + (M.modus === 'match' ? ' das Match' : ' die Partie'); }
  $('roundTitle').textContent = title;
  /* One column per round of this game, the one just played circled for its winner; of a long match only the latest. */
  const L = hist.live && hist.live.id === M.id ? hist.live.rounds : [], vor = M.nr - M.round, bis = Math.max(M.round, M.modus === 'hundert' ? 1 : Modi.RUNDEN), ab = Math.max(1, bis - 4);
  const zelle = (tag, text, cls) => { const c = document.createElement(tag); c.textContent = text; if (cls) c.className = cls; return c; };
  { const kopf = $('roundTab').tHead.rows[0]; kopf.replaceChildren(zelle('th', 'Runde')); for (let k = ab; k <= bis; k++) kopf.append(zelle('th', k)); kopf.append(zelle('th', M.modus === 'hundert' ? 'Stand' : 'Zähler')); }
  for (const s of [0, 1]) {
    const row = $('rdRow' + s);
    row.querySelector('span').textContent = nameOf(s);
    while (row.cells.length > 1) row.deleteCell(-1);
    for (let k = ab; k <= bis; k++) {
      const q = k === M.round ? r.tot : k < M.round ? L[vor + k - 1] : null;
      row.append(zelle('td', q ? q[s] : '–', !q ? 'nix' : q[s] > q[1 - s] ? (k === M.round ? 'won now' : 'won') : ''));
    }
    row.append(zelle('td', M.pts[s], 'sum'));
  }
  $('roundWie').textContent = Modi.ergebnis(M, nameOf);
  { const calc = $('roundCalc'); calc.textContent = '';
    for (const s of [0, 1]) {
      const n = { 5: 0, 10: 0, 15: 0 }; let sum = 0;
      for (const d of world.discs) if (d.st === BOARD && d.owner === s && d !== G.aimDisc) { const v = K.zoneValue(d); if (n[v] !== undefined) { n[v]++; sum += v; } }
      if (sum !== r.board[s]) continue;                      // this phone does not hold the board the round ended on: no sum it could vouch for
      const parts = [5, 10, 15].filter((v) => n[v]).map((v) => n[v] + ' × ' + v); if (r.tw[s]) parts.push(r.tw[s] + ' × 20');
      const row = document.createElement('div'), b = document.createElement('b');
      b.textContent = nameOf(s) + ': ' + (parts.length ? parts.join(' + ') + ' = ' + r.tot[s] : '0');
      row.className = 'i' + s; row.append(b); calc.append(row);
    } }
  $('rtName0').textContent = nameOf(0); $('rtName1').textContent = nameOf(1); tafelStand(r.tot, Modi.anzeige(M).mitte);
  TI.ok = [false, false]; rundeUi();
  /* The end of the match belongs to whoever won: their figure on stage, the score below it. The board with its count is one tap away. */
  const feier = end && M.gefeiert !== M.v && FEIERT && window.__auftritt && window.__auftritt.sieg(Modi.sieger(M), title);
  if (feier) M.gefeiert = M.v;                 // once, not again on coming back from the menu
  if (feier) tafelStand(M.modus === 'spiel' ? Modi.runden(M) : Modi.endstand(M), M.modus === 'spiel' ? 'Runden' : M.modus === 'match' ? 'Spiele' : 'Punkte');
  $('round').classList.toggle('sieg', !!feier && !M.tisch); $('roundDetail').hidden = true; $('roundMehr').textContent = feier && !M.tisch ? 'Brett ansehen' : 'Einzelheiten';
  if (M.tisch) { TI.ende = true; closeOv(); } else openOv('round');          // at the table each player has the result at their own end (tisch.js)
  scoreHud();
  if (end) { snd.twenty(3); if (feier && !M.tisch) konfettiRegen(); else confettiFrom(0, 0, 60); }
}
/* The next round begins once both have seen the result and said so: on two phones each on their own, at the table each at
   their own end (tisch.js). Passing one device back and forth, or against the computer, one tap is enough. */
function weiter() { if (M && M.mode === 'online') net.bestaetige(); else nextRound(); }
function tischOk(s) { if (!M || M.phase === 'play' || !TI.ende) return; TI.ok[s] = true; if (TI.ok[0] && TI.ok[1]) nextRound(); }
function rundeUi() {                           // the button and the line above it: who is ready, who is waited for
  if (!M || M.phase === 'play' || !M.res) return;
  const an = M.mode === 'online', ich = an && net.okIch(), er = an && net.okEr(), weg = an && !net.opp, b = $('roundGo'), w = $('roundWart');
  const t = ich ? 'Warte auf ' + gegner() : Modi.knopf(M), satz = weg ? gegner() + ' ist nicht verbunden.' + (ich ? ' Sobald das Gerät zurück ist, geht es weiter.' : '') : er && !ich ? gegner() + ' ist bereit' : '';
  if (b.firstElementChild.textContent !== t) b.firstElementChild.textContent = t;
  if (b.disabled !== ich) b.disabled = ich;
  if (w.hidden === an) w.hidden = !an;
  if (w.textContent !== satz) w.textContent = satz;
  $('roundMenu').hidden = !(M.phase === 'matchEnd' || weg);
}
function nextRound() {
  if (!M || M.phase === 'play') return;
  if (window.__auftritt) window.__auftritt.schluss();
  TI.ende = false; wipeBoard();
  if (M.phase === 'matchEnd') { M.first = 1 - M.first; Object.assign(M, { round: 1, nr: 1, games: [0, 0], starter: M.first, pts: [0, 0], won: [] }); M.steine = steineNeu(); }
  else Modi.weiter(M);
  Object.assign(M, { turn: M.starter, left: [DISCS, DISCS], tw: [0, 0], phase: 'play', sum: null, res: null, v: M.v + 1 });
  closeOv(); scoreHud();
  if (M.mode === 'online') net.publish(); else lokal.merke();
  after(0.3, beginTurn);
}
/* ---------- past matches ----------
   Every round that ends is noted on this phone; when the match ends it joins the list. The notes live in the browser's
   own storage: nothing is sent anywhere, the other phone keeps its own list, and clearing the browser's data clears them. */
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const pair = (a, lo, hi) => Array.isArray(a) && a.length === 2 && int(a[0], lo, hi) && int(a[1], lo, hi);
const HKEY = 'crokinole.history.v1', HMAX = 60;
let hist = { live: null, list: [] };
try { const h = JSON.parse(localStorage.getItem(HKEY) || 'null'); if (h && Array.isArray(h.list)) hist = { live: h.live && typeof h.live === 'object' ? h.live : null, list: h.list.filter(okEntry).slice(0, HMAX) }; } catch (e) { /* storage unavailable: the list lasts until the page is closed */ }
function okEntry(e) {                          // entries from before there were modes carry none: four rounds, counted the same way
  return e && typeof e === 'object' && Number.isFinite(e.t) && (e.mode === 'online' || e.mode === 'local') && int(e.me, e.mode === 'online' || e.ki !== undefined ? 0 : -1, 1) && (e.ki === undefined || kiGibt(e.ki)) && pair(e.pts, 0, 999) && (e.modus === undefined || Modi.gibt(e.modus)) &&
    Array.isArray(e.rounds) && e.rounds.length >= 1 && e.rounds.length <= 99 && e.rounds.every((r) => r === null || (Array.isArray(r) && (r.length === 4 || r.length === 5) && r.every((v) => int(v, 0, 800))));
}
function saveHist() { try { localStorage.setItem(HKEY, JSON.stringify(hist)); } catch (e) { /* ignore */ } }
function histRound() {                         // may be called again for the same round (a reload, a state that arrives twice): it notes each round once
  const r = M.res, sig = [M.nr, M.pts, r.tot, r.tw].join('|');
  let L = hist.live;
  if (!L || L.id !== M.id || !Array.isArray(L.rounds) || (L.done && L.sig !== sig)) L = hist.live = { id: M.id, done: false, rounds: [] };      // a new match, or a rematch
  if (L.done) return;
  L.rounds[M.nr - 1] = [r.tot[0], r.tot[1], r.tw[0], r.tw[1], Modi.spielNr(M)]; L.sig = sig;
  if (M.phase === 'matchEnd') {
    L.done = true;
    const e = { t: Date.now(), mode: M.mode === 'online' ? 'online' : 'local', me: gegenueber() ? seat : -1, ki: M.ki, kiFig: M.kiFig, opp: M.mode === 'online' ? net.oppName : '', wer: gegenueber() ? undefined : [nameOf(0), nameOf(1)], modus: M.modus, pts: Modi.endstand(M), rounds: Array.from({ length: M.nr }, (_, k) => L.rounds[k] || null) };
    if (okEntry(e)) { hist.list.unshift(e); hist.list.length = Math.min(hist.list.length, HMAX); }
  }
  saveHist();
}
function showHist() {
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const box = $('histList'), on = hist.list.filter((e) => e.mode === 'online'), gegenKi = hist.list.filter((e) => e.ki);
  box.textContent = '';
  const bilanz = (l) => { const t = [0, 0, 0]; for (const e of l) { const a = e.pts[e.me], b = e.pts[1 - e.me]; t[a > b ? 0 : a < b ? 1 : 2]++; } return plural(t[0], 'Sieg', 'Siege') + ' · ' + plural(t[1], 'Niederlage', 'Niederlagen') + (t[2] ? ' · ' + t[2] + ' unentschieden' : ''); };
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
  $('histSum').textContent = !hist.list.length ? 'Noch keine Partie zu Ende gespielt. Jede beendete Partie wird hier festgehalten, auf diesem Gerät.'
    : on.length || gegenKi.length ? [on.length ? 'Zwei Geräte: ' + bilanz(on) : '', gegenKi.length ? 'Computer: ' + bilanz(gegenKi) : ''].filter(Boolean).join(' | ')
    : plural(hist.list.length, 'Partie', 'Partien') + ' an einem Gerät';
  for (const e of hist.list) {
    const online = e.mode === 'online' || !!e.ki, wer = [0, 1].map((s) => (Array.isArray(e.wer) && nameRein(e.wer[s])) || STEINE[s].name), a = online ? e.me : 0, b = 1 - a, pa = e.pts[a], pb = e.pts[b], d = new Date(e.t), two = (n) => String(n).padStart(2, '0');
    const res = online ? (pa > pb ? 'Sieg' : pa < pb ? 'Niederlage' : 'Unentschieden') : pa !== pb ? wer[pa > pb ? 0 : 1] + ' gewinnt' : 'Unentschieden';
    const row = el('div', 'hEntry ' + (online ? (pa > pb ? 'win' : pa < pb ? 'loss' : 'draw') : 'draw'));
    const top = el('div', 'hTop'); top.append(el('b', '', res + ' ' + pa + ' : ' + pb), el('span', '', two(d.getDate()) + '.' + two(d.getMonth() + 1) + '. ' + two(d.getHours()) + ':' + two(d.getMinutes())));
    const rounds = el('div', 'hRounds');
    let twA = 0, twB = 0;
    let sp = 0, inSp = 0;
    e.rounds.forEach((r, k) => {
      if (e.modus === 'match' && r && r[4] !== sp) { sp = r[4]; inSp = 0; }
      inSp++;
      const c = el('span', r ? (r[a] > r[b] ? 'w' : r[a] < r[b] ? 'l' : '') : '');
      c.append(el('i', '', e.modus === 'match' ? (sp || 1) + '. Sp. R' + inSp : 'R' + (k + 1)), el('b', '', r ? r[a] + ':' + r[b] : '–'));
      if (r) { twA += r[2 + a]; twB += r[2 + b]; }
      rounds.append(c);
    });
    const who = el('div', 'hWho', Modi.MODI[e.modus || 'spiel'].name + ' · ' + (e.ki ? 'Du : ' + (e.kiFig ? kiName(e.kiFig) + ' (Computer, ' + e.ki + ')' : 'Computer') : online ? 'Du : ' + (nameRein(e.opp) || 'Gegner') + ' · zwei Geräte' : wer.join(' : ') + ' · ein Gerät') + ' · '); who.append(el('i', 'ic-hole'), ' ' + twA + ' : ' + twB);
    row.append(top, who, rounds);
    box.append(row);
  }
  box.scrollTop = 0;
  $('histClear').hidden = !hist.list.length; $('histClear').textContent = 'Verlauf löschen'; delete $('histClear').dataset.sure;
  openOv('hist');
}

/* ---------- tutorial: four small tasks on the practice board ---------- */
let T = null;
const TUT = [
  { title: 'Schnipsen', text: 'Tippe unten links auf den Stein, das schaltet auf Schnipsen. Setz dann den Finger knapp neben deinen Stein, auf deiner Seite, und wisch schnell durch ihn hindurch, zur Brettmitte hin.', shot: () => true },
  { title: 'Dosieren', text: 'Vor jedem neuen Stein steht der Umschalter wieder auf Umsehen, also erst umschalten. Je schneller der Finger, desto weiter läuft der Stein. Versuch, ihn im innersten Feld (15) liegen zu lassen oder ins Loch zu treffen.', shot: (r) => r.in20 || r.zone === 15, max: 4, miss: 'Fast. Etwas schneller oder langsamer wischen und nochmal.', setup: () => tutClear() },
  { title: 'Umsehen', text: 'Unten links ist das Pfeilkreuz an, damit siehst du dich um. Fass den Stein an und schieb ihn auf der Linie zur Seite. Daneben ziehen dreht den Blick, mit zwei Fingern zoomst du.', poll: () => T.sawAim && T.moved && G.mode === 'flick',
    hint: () => (T.sawAim && T.moved ? 'Gut. Tippe unten links auf den Stein, dann kannst du schnipsen.' : null) },
  { title: 'Gegner treffen', text: 'Liegt ein gegnerischer Stein auf dem Brett, musst du ihn treffen, sonst kommt dein Stein vom Brett. Schnips ihn an.', shot: (r) => r.hitOpp, max: 4, miss: 'Nicht getroffen. Schieb den Stein zurecht oder ziele etwas anders, und nochmal.',
    setup: () => { tutClear(); const d = K.addDisc(world, 1, 2, 12); addMesh(d, 2); if (G.aimDisc) setPhi(G.aimDisc, 0); } }
];
function tutClear() { for (const d of world.discs) if (d.st === BOARD && d !== G.aimDisc) { d.st = GONE; removeMesh(d); } }      // earlier tries out of the way
function tutShow(text) {
  const st = TUT[T.step];
  $('tutStep').textContent = 'Tutorial ' + (T.step + 1) + ' von ' + TUT.length + ' · ' + st.title;
  $('tutText').textContent = text || st.text;
}
function startTutorial() {
  startSolo();
  T = { step: 0, tries: 0, setup: null, sawAim: false, moved: false, phi0: 0 };
  G.cued = true;
  $('tut').hidden = false; $('app').classList.add('tutor');
  tutShow();
}
function tutEnd(done) {
  if (!T) return;
  T = null;
  $('tut').hidden = true; $('app').classList.remove('tutor');
  if (done) { banner('Geschafft!'); snd.twenty(2); toast('Die Regeln und alles Weitere stehen im Menü unter „Hilfe“.', 4.5); }
}
function tutNext() {
  T.step++; T.tries = 0; T.sawAim = false; T.moved = false;
  if (T.step >= TUT.length) return tutEnd(true);
  T.setup = TUT[T.step].setup || null;
  if (T.setup && G.phase === 'aim' && G.aimDisc) { const f = T.setup; T.setup = null; f(); }      // the disc is already lying there: set the task up now
  if (G.aimDisc) T.phi0 = G.aimDisc.phi;
  snd.pop(); tutShow();
}
function tutShot(r) {                          // a practice shot has come to rest
  const st = TUT[T.step];
  if (!st.shot) return;
  T.tries++;
  if (st.shot(r) || (st.max && T.tries >= st.max)) tutNext(); else { tutShow(st.miss); if (st.setup) T.setup = st.setup; }
}
function tutPoll() {                           // tasks that are not a shot
  const st = TUT[T.step];
  if (!st.poll) return;
  if (G.mode === 'view') T.sawAim = true;
  if (G.aimDisc && Math.abs(G.aimDisc.phi - T.phi0) > 0.03) T.moved = true;
  if (st.poll()) return tutNext();
  const h = st.hint && st.hint();
  if (h && $('tutText').textContent !== h) tutShow(h);
}
/* Before the first disc both figures face each other for a moment (auftritt.js). Returns the seconds the first turn waits for it: on two
   devices none, because the other one may be quicker. */
const FEIERT = !TEST || !!window.__CROK_AUFTRITT;
function auftakt() { return FEIERT && window.__auftritt ? window.__auftritt.gegenueber() : 0; }
function startSolo() { net.fresh = false; leaveMatch(); wipeBoard(); closeOv(); resetView(); hud(); G.cued = false; after(0.25, nextDisc); }
function startLocal(amTisch, teil) {
  net.fresh = false; leaveMatch(); wipeBoard(); resetView();
  newMatch('local', amTisch ? { tisch: true, geteilt: !!teil } : null); seat = 0; enterMatch(); const erst = auftakt();
  if (teil) toast('Gerät flach in die Mitte legen. Jeder hat seine Hälfte. Wer wartet, kann sich umsehen.', 5);
  else if (amTisch) toast('Gerät flach in die Mitte legen. Jeder schnipst von seiner Seite.', 4.5);
  else toast(nameOf(0) + ' beginnt. ' + Modi.MODI[M.modus].kurz, 4);
  after(0.3 + erst, beginTurn);
}
function startKi() {
  net.fresh = false; leaveMatch(); wipeBoard(); resetView();
  newMatch('local', { ki: kiGibt(settings.kiStaerke) ? settings.kiStaerke : 'mittel', kiFig: window.__sitz ? window.__sitz.kiWahl() : undefined }); seat = 0; enterMatch(); const erst = auftakt();
  toast('Du beginnst, deine Steine: ' + deineSteine(0) + '. ' + Modi.MODI[M.modus].kurz, 4);
  after(0.3 + erst, beginTurn);
}
/* ---------- the computer as the other player ----------
   Which shot: computer.js. Here is only the course of its turn, along the same way as a move from another phone: the figure
   opposite lays the disc down, slides it to its place (phiT, net.tick), lies in wait, draws back (holtAus) and flicks.
   The search runs a few milliseconds per picture while the disc is being laid down. It waits while a window is open or a
   replay runs, so nobody misses its shot. */
const KI_MS = 4, KI_LANG = 3;                  // milliseconds of search per picture; after so many seconds the best so far will do
const ki = {
  d: null, sucht: null, plan: null, t: 0, ruhe: 0, holt: null,
  takt(dt) {
    const d = G.aimDisc;
    if (!M || !M.ki || M.phase !== 'play' || G.phase !== 'aim' || !d || d.owner === seat) { this.d = this.sucht = this.plan = this.holt = null; return; }
    if (this.holt) { if ((this.holt.t -= dt) <= 0) { const s = this.holt.s; this.holt = null; d.anim = null; launch(d, s.ux * s.v, s.uz * s.v, 0, true); } return; }
    if (replay || document.querySelector('.ov.open')) return;
    const st = STAERKEN[M.ki];
    if (d !== this.d) { this.d = d; this.t = 0; this.plan = null; this.sucht = denke(K, world, d, st, DISC_MAX); this.ruhe = 0.7 + rand() * 0.9; }
    this.t += dt; regung = performance.now();      // the picture must not slow down while it is at play
    if (this.sucht) {
      const bis = performance.now() + KI_MS; let e;
      do e = this.sucht.next(); while (!e.done && performance.now() < bis);
      if (!e.done && this.t < KI_LANG) return;
      this.sucht = null; this.plan = e.value; d.phiT = e.value.phi;
    }
    if (d.anim || d.phiT !== undefined || (this.ruhe -= dt) > 0) return;
    const s = streue(this.plan, st, DISC_MAX, rand), wait = window.__sitz ? window.__sitz.holtAus(d, { vx: s.ux * s.v, vz: s.uz * s.v }) : 0;
    this.holt = { s, t: wait };
  }
};

/* ---------- two phones ----------
   Each phone keeps one small object up to date that the platform shows to everyone who has the page open ("presence"):
   that it wants to play, where its disc sits on the line, its latest shot, and the state of the match as it knows it.
   A shot travels as the disc's position and speed; the other phone plays it with the same physics, at once. When the
   discs lie still, the shooter's phone sends where everything ended, and the other board adopts that. Presence is
   handed to anyone who (re)joins, so a reloaded page picks the match up again. */
const SAVE = 'crokinole.match.v1';
function packState() {
  return { id: M.id, v: M.v, t: Date.now(), seats: M.seats, round: M.round, first: M.first, starter: M.starter, turn: M.turn, left: M.left, tw: M.tw, pts: M.pts, phase: M.phase,
    modus: M.modus, nr: M.nr, games: M.games, phys: M.phys, sum: M.sum, res: M.res, won: M.won, steine: M.steine, set: M.steine[0] >> 1, kz: kz ? [kz.x, kz.z, kz.n, kz.p ? 1 : 0] : null, kzg: kz && kz.g || 0, kg: kgNr(), kt: kgNr() ? M.kt : null, kw: M.kw, kf: M.kf, kb: M.kb, discs: world.discs.filter((d) => d.st === BOARD && d !== G.aimDisc && d.uid).map((d) => [d.uid, d.owner, d.x, d.z]) };
}
const modusOf = (s) => ({ modus: s.modus || 'spiel', nr: s.nr || s.round, games: s.games ? s.games.slice() : [0, 0] });      // a page from before there were modes sends none of these
const uids = (a) => Array.isArray(a) && a.length <= 2 * DISCS && a.every((u) => int(u, 1, 999));
const neuer = (a, b) => a.v > b.v || (a.v === b.v && (a.kg || 0) > (b.kg || 0));      // the later of two states of one match
function validState(s) {                      // what another phone sends is checked before it is believed
  if (!s || typeof s !== 'object' || typeof s.id !== 'string' || s.id.length > 16 || !int(s.v, 0, 1e6) || !Number.isFinite(s.t)) return false;
  if (!Array.isArray(s.seats) || s.seats.length !== 2 || !s.seats.every((c) => typeof c === 'string' && c.length <= 24)) return false;
  if (!int(s.round, 1, 60) || !int(s.first, 0, 1) || !int(s.starter, 0, 1) || !int(s.turn, 0, 1) || !pair(s.left, 0, DISCS) || !pair(s.tw, 0, 2 * DISCS) || !pair(s.pts, 0, 400)) return false;
  if ((s.modus !== undefined && !Modi.gibt(s.modus)) || (s.nr !== undefined && !int(s.nr, 1, 200)) || (s.games !== undefined && !pair(s.games, 0, Modi.SPIELE))) return false;
  if (!['play', 'roundEnd', 'matchEnd'].includes(s.phase) || !pair(s.phys, 5, 95)) return false;
  if (!Array.isArray(s.discs) || s.discs.length > 2 * DISCS) return false;
  for (const d of s.discs) if (!Array.isArray(d) || d.length !== 4 || !int(d[0], 1, 999) || !int(d[1], 0, 1) || !Number.isFinite(d[2]) || !Number.isFinite(d[3]) || Math.hypot(d[2], d[3]) > C.R_SURF) return false;
  if (s.sum !== null && !(typeof s.sum === 'object' && int(s.sum.v, 0, 1e6) && int(s.sum.s, 0, 1) && typeof s.sum.valid === 'boolean' && uids(s.sum.scored) && uids(s.sum.foul) && uids(s.sum.line))) return false;
  if (s.res !== null && !(typeof s.res === 'object' && pair(s.res.board, 0, 400) && pair(s.res.tw, 0, 2 * DISCS) && pair(s.res.tot, 0, 800) && pair(s.res.add, 0, 400) && (s.res.gw === undefined || int(s.res.gw, -1, 1)))) return false;
  if (s.phase !== 'play' && s.res === null) return false;
  if ((s.set !== undefined && !int(s.set, 0, 4)) || (s.steine !== undefined && !pair(s.steine, 0, STEINE.length - 1))) return false;
  if (s.kz !== undefined && s.kz !== null && !kzGut(s.kz)) return false;
  if ((s.kg !== undefined && !int(s.kg, 0, 1e4)) || (s.kzg !== undefined && !int(s.kzg, 0, 1e4)) || (s.kt && (typeof s.kt !== 'object' || (s.kt.u !== undefined && !int(s.kt.u, 1, 999))))) return false;
  if ((s.kw !== undefined && !int(s.kw, 0, 1)) || (s.kf !== undefined && !int(s.kf, 0, 4)) || (s.kb !== undefined && !int(s.kb, 0, 99))) return false;      // kb: a newer version may know more boards
  if (s.won !== undefined && !(Array.isArray(s.won) && s.won.length <= 60 && s.won.every((v) => int(v, 0, 2)))) return false;
  return true;
}
/* A match on one device is noted after every shot. Should the phone end the page in the background, or a new version be
   fetched, the menu offers to go on with it. The latest one only, for half a day. */
const LSAVE = 'crokinole.lokal.v1', LSEATS = ['seite0', 'seite1'];
const lokal = {
  merke() { try { localStorage.setItem(LSAVE, JSON.stringify({ ...packState(), seats: LSEATS, tisch: !!M.tisch, geteilt: !!M.geteilt, ki: M.ki, kiFig: M.kiFig, fig: settings.fig })); } catch (e) { /* no storage */ } },
  weg() { try { localStorage.removeItem(LSAVE); } catch (e) { /* no storage */ } },
  da() { try { const s = JSON.parse(localStorage.getItem(LSAVE) || 'null'); return validState(s) && s.seats[0] === LSEATS[0] && Date.now() - s.t < 12 * 3600000 ? s : null; } catch (e) { return null; } },
  weiter(st) {
    net.fresh = false; leaveMatch(); wipeBoard(); resetView();
    if (st.fig && st.fig !== settings.fig && figName(st.fig)) { settings.fig = st.fig; saveSettings(); if (window.__sitz) window.__sitz.knoepfe(); }      // one goes on as the figure one began with
    newMatch('local', { id: st.id, v: st.v, round: st.round, first: st.first, starter: st.starter, turn: st.turn, left: st.left, tw: st.tw, pts: st.pts, phase: st.phase, res: st.res, phys: st.phys, won: Array.isArray(st.won) ? st.won : [], steine: steineVon(st), ...modusOf(st), ...(st.tisch === true ? { tisch: true, geteilt: st.geteilt === true } : kiGibt(st.ki) ? { ki: st.ki, kiFig: st.kiFig } : null) });
    seat = M.ki ? 0 : M.turn; enterMatch();
    for (const [u, o, x, z] of st.discs) { const d = K.addDisc(world, o, x, z); d.uid = u; addMesh(d); }
    katzeStell(st.kz); if (kz) kz.g = st.kzg || 0; lokal.merke(); scoreHud();
    if (M.phase === 'play') after(0.3, beginTurn); else showRound();
  }
};
const resumeUi = () => {                       // which match goes on: after a reload that may be an older one on this device alone, not the last one with the other phone
  const st = M ? null : lokal.da(), an = M ? M.mode === 'online' : false; $('mResume').hidden = !M && !st;
  if (M || st) $('mResumeSub').textContent = an ? 'auf zwei Geräten' : (M || st).ki ? 'gegen ' + ((M || st).kiFig && figName((M || st).kiFig) ? figName((M || st).kiFig) + ', ' + (M || st).ki : 'den Computer') : (M || st).geteilt ? 'Geteilt, an diesem Gerät' : (M || st).tisch ? 'Am Tisch, an diesem Gerät' : 'Im Wechsel, an diesem Gerät';
};
let auftaktT = -1e9;                             // not again when the same match is merely loaded a second time
function loadState(st) {
  wipeBoard();
  M = { mode: 'online', id: st.id, v: st.v, round: st.round, first: st.first, starter: st.starter, turn: st.turn, left: st.left.slice(), tw: st.tw.slice(), pts: st.pts.slice(),
    phase: st.phase, sum: st.sum, res: st.res, seats: st.seats.slice(), phys: st.phys.slice(), waitT: 0, won: Array.isArray(st.won) ? st.won.slice() : [], steine: steineVon(st), kw: st.kw, kf: st.kf, kb: st.kb, ...modusOf(st) };
  seat = Math.max(0, M.seats.indexOf(net.cid));
  for (const [u, o, x, z] of st.discs) { const d = K.addDisc(world, o, x, z); d.uid = u; addMesh(d); }
  net.pending = null;
  enterMatch(); if (st.phase === 'play' && st.round === 1 && st.nr !== undefined && st.nr <= 1 && !st.discs.length && st.left[0] + st.left[1] === 2 * DISCS && performance.now() - auftaktT > 60000) { auftaktT = performance.now(); auftakt(); }
  katzeStell(st.kz); if (kz) kz.g = st.kzg || 0; M.kg = st.kg || 0; M.kgv = M.v; M.kt = st.kt || null;
  net.publish();
  if (M.phase === 'play') after(0.3, beginTurn); else showRound();
}
/* Outside Claude: the rooms this phone has played in, the latest first. The latest one is joined as soon as the game
   opens, so two people who have found each other once only have to open the game. A room is remembered when a match in
   it has really come about, not when a link was merely opened.
   An app on the iPhone's home screen has a storage of its own; only cookies are copied into it when it is installed.
   So the current room is noted in a cookie as well, and an app that starts with nothing else goes by that. */
const RKEY = 'crokinole.rooms.v1', CODE = /^[a-z0-9]{6,12}$/;
const alsApp = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;
const matchStore = () => (alsApp ? localStorage : sessionStorage);      // an app is ended by the phone at will and must find its match again; two browser tabs must not share one
const rooms = {
  list: [],
  load() { try { const l = JSON.parse(localStorage.getItem(RKEY) || '[]'); if (Array.isArray(l)) this.list = l.filter((e) => e && typeof e.code === 'string' && CODE.test(e.code)).slice(0, 4); } catch (e) { /* no storage */ } },
  last() {
    if (this.list.length) return this.list[0].code;
    const m = /(?:^|; )crokinole_raum=([a-z0-9]{6,12})(?:;|$)/.exec(document.cookie);
    return m ? m[1] : '';
  },
  name(code) { const e = this.list.find((q) => q.code === code); return e ? nameRein(e.name) : ''; },
  has(code) { return this.list.some((e) => e.code === code); },
  note(code) { try { document.cookie = 'crokinole_raum=' + code + '; max-age=31536000; path=' + location.pathname.replace(/[^/]*$/, '') + '; samesite=lax' + (location.protocol === 'https:' ? '; secure' : ''); } catch (e) { /* no cookies */ } },
  keep(code, fig, name) {
    const neu = !this.has(code);
    this.list = [{ code, fig: typeof fig === 'string' ? fig.slice(0, 20) : '', name: nameRein(name), t: Date.now() }, ...this.list.filter((e) => e.code !== code)].slice(0, 4);
    try { localStorage.setItem(RKEY, JSON.stringify(this.list)); } catch (e) { return false; }
    this.note(code);
    return neu;
  }
};
/* What somebody typed or pasted: the six characters, with or without a gap, or the whole link. */
function codeFrom(text) {
  const m = /#spiel-([a-z0-9]{6,12})/i.exec(text), c = (m ? m[1] : text.replace(/[\s-]/g, '')).toLowerCase();
  return CODE.test(c) ? c : '';
}
const modusSatz = () => 'Modus „' + Modi.MODI[M.modus].name + '“: ' + Modi.MODI[M.modus].kurz;
const net = {
  room: null, status: 'off', on: false, cid: '', peers: [], others: [], opp: null, oppAim: 0, pending: null, pendT: 0, since: 0, acc: 0, dev: 0, holt: null, hol: null, ok: null, okT: 0, fresh: true, waiting: false, link: false, code: '', invited: false, gast: false, oppName: '',
  async connect() {
    if (this.status !== 'off') return;
    this.status = 'connecting';
    try { this.cid = matchStore().getItem('crokinole.cid') || ''; } catch (e) { /* no storage */ }
    if (!this.cid) { this.cid = Math.random().toString(36).slice(2, 12); try { matchStore().setItem('crokinole.cid', this.cid); } catch (e) { /* no storage */ } }
    let room = null;
    if (window.claude && window.claude.use) { try { room = await window.claude.use('room'); } catch (e) { room = null; } }
    else if (window.CrokLink) {                // outside Claude: the two phones meet under the room code in the link
      this.link = true;
      const m = /^#spiel-([a-z0-9]{6,12})$/.exec(location.hash);
      if (!this.code && m) { this.code = m[1]; this.invited = true; try { this.host = sessionStorage.getItem('crokinole.host') === this.code; } catch (e) { /* no storage */ } if (!rooms.list.length) rooms.note(this.code); }
      if (!this.code) this.code = rooms.last();
      if (!this.code) { this.status = 'off'; lobbyUi(); return; }       // no room yet: it is made when "two phones" is chosen
      room = window.CrokLink.join(this.code, this.cid);
    }
    if (!room) { this.status = 'none'; lobbyUi(); return; }
    this.room = room; this.status = 'ready';
    const dead = () => { this.status = 'none'; this.room = null; this.peers = []; this.opp = null; lobbyUi(); scoreHud(); };
    room.onPeers((ch) => { this.peers = ch.peers; this.process(); }, dead);
    room.onConnection(() => lobbyUi(), () => {});
    if (this.on) this.announce();
    if (this.invited && this.fresh && $('menu').classList.contains('open')) this.enter(!this.host);      // opened from an invitation link: straight to the board
    lobbyUi();
  },
  set(patch, eilig) { if (this.room) this.room.presence(patch, eilig).catch(() => {}); },      // eilig: at once, not with the next bundle
  /* The end of a round, confirmed by both. What is sent names the match and its state, so a word from an earlier round never
     counts for a later one; after a reload it is simply asked for again. The first player's phone then deals; should it be asleep,
     the other one does after a moment. A page from before this existed cannot confirm: there one tap goes on, as it used to. */
  okKey: () => M.id + '.' + M.v,
  okIch() { return !!M && this.ok === this.okKey(); },
  okEr() { return !!M && !!this.opp && this.opp.presence.ok === this.okKey(); },
  bestaetige() { if (!M || M.phase === 'play') return; this.ok = this.okKey(); this.okT = 0; this.set({ ok: this.ok }, true); rundeUi(); this.beide(); },
  beide() {
    if (!M || M.mode !== 'online' || M.phase === 'play' || !this.opp || !this.okIch()) return;
    const alt = this.opp.presence.bs !== 1; if (!alt && !this.okEr()) return;
    if (!this.okT) this.okT = performance.now();
    if (alt || seat === 0 || performance.now() - this.okT > 1500) nextRound();
  },
  leitung() { return this.room && this.opp && this.room.leitung ? this.room.leitung(this.opp.peer) : null; },
  info() {                                       // in the settings: how the two phones are connected at the moment
    const l = M && M.mode === 'online' ? this.leitung() : null, el = $('netzInfo'), t = l ? 'Verbindung: ' + (l.direkt ? 'direkt von Gerät zu Gerät' : 'über Vermittler') + (l.weg === null ? '' : ', ' + Math.round(l.weg / 2) + ' ms') : '';
    if (el.hidden === !!t) el.hidden = !t; if (el.textContent !== t) el.textContent = t;
  },
  /* A finger set down to flick: the figure on the other phone draws back already now, not only once the shot is there. */
  finger() {
    const an = M && M.mode === 'online' && ptr.mode === 'stroke' && ptr.id !== null && mineDisc() ? M.id + '.' + M.v : null;
    if (an !== this.hol) { this.hol = an; this.set({ hol: an }, true); }
  },
  announce() { this.set({ on: true, bs: 1, ok: null, cid: this.cid, fig: settings.fig || 'frida', name: nameRein(settings.name) || null, modus: settings.modus, stein: settings.stein, brett: settings.brett, katze: settings.katze, gast: this.gast, st: M && M.mode === 'online' ? packState() : null, shot: null, hol: null, aim: 0 }); },
  /* "two phones" chosen in the menu, or someone is waiting and this phone joins. Whoever joins is the guest (gast): the
     match is played in the mode the other one has chosen. */
  enter(gast) {
    this.fresh = false; this.gast = !!gast; $('joinChip').hidden = true;
    if (!nameRein(settings.name) && !settings.nameGefragt && (!TEST || window.__CROK_NAME)) { frageName(() => this.enter(gast)); return; }      // asked once, before the first match on two phones; it may stay empty
    if (window.CrokLink && !(window.claude && window.claude.use) && !this.code) this.move(this.newCode(), true);      // outside Claude: open a room
    leaveMatch(); wipeBoard(); resetView();
    this.on = true; this.since = performance.now(); this.opp = null; this.pending = null;
    lobbyOpen(); openOv('lobby'); this.announce(); this.process(); lobbyUi(); $('joinChip').hidden = true;      // leaving the old match above may have offered it again
  },
  newCode() { return Array.from({ length: 6 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join(''); },
  move(code, host) {                                // go to the room with this code; it also stands in the address, so that a reload finds it again
    if (this.room) { if (this.on) this.leave(); this.room.leave(); }
    this.oppName = ''; tapSeen = emoSeen = null; this.host = !!host; try { if (host) sessionStorage.setItem('crokinole.host', code); } catch (e) { /* no storage */ }
    this.room = null; this.status = 'off'; this.peers = []; this.others = []; this.waiting = false; this.invited = false; this.code = code;
    try { history.replaceState(null, '', location.href.split('#')[0] + '#spiel-' + code); } catch (e) { location.hash = 'spiel-' + code; }
    this.connect();
  },
  leave() { this.on = false; this.ok = null; this.opp = null; this.pending = null; this.set({ on: false, st: null, shot: null, hol: null, ok: null }); },
  saved() {
    try { const s = JSON.parse(matchStore().getItem(SAVE) || 'null'); return validState(s) && Date.now() - s.t < 30 * 60000 && s.seats.includes(this.cid) ? s : null; } catch (e) { return null; }
  },
  publish() {
    if (!M || M.mode !== 'online') return;
    const st = packState();
    this.set({ st, aim: 0 }, true);           // the last disc's place is over: the next one starts in the middle over there too
    try { matchStore().setItem(SAVE, JSON.stringify(st)); } catch (e) { /* no storage */ }
  },
  stand() { const st = packState(); this.set({ st }, true); try { matchStore().setItem(SAVE, JSON.stringify(st)); } catch (e) { /* no storage */ } },      // as publish(), but in the middle of a turn: the disc about to be shot stays where it is
  folgt() { const l = this.leitung(); return l && l.direkt ? 30 : 16; },      // how closely the disc over there follows: the more often news comes, the closer
  sendShot(d) { this.hol = null; this.set({ hol: null, rp: null, shot: { id: M.id, v: M.v, x: d.x, z: d.z, vx: d.vx, vz: d.vz, w: d.w, k: kz ? [kz.x, kz.z] : 0, t: Date.now() } }, true); },      // t: when, by this phone's clock
  /* Called whenever anything in the room changes, and a few times a second besides. */
  /* While this phone is in the menu or practising: is someone waiting for a second player (in the lobby, in a match
     that names this phone, or in a match with an empty chair)? A phone that has just opened the page joins at once,
     so the invited person only has to open the link. Later it is offered, not done. */
  invite() {
    const on = this.peers.filter((p) => !p.sameTab && p.kind === 'viewer' && p.presence && p.presence.on === true && typeof p.presence.cid === 'string' && p.presence.cid !== this.cid);
    const here = new Set(on.map((p) => p.presence.cid));
    this.waiting = on.some((p) => { const s = validState(p.presence.st) ? p.presence.st : null; return !s || s.seats.includes(this.cid) || s.seats.some((c) => !here.has(c)); });
    const menu = $('menu').classList.contains('open');
    if (this.waiting && this.fresh && menu) { this.enter(true); toast('Mitspieler gefunden.', 2.4); return; }
    $('joinChip').hidden = !(this.waiting && !menu && !$('lobby').classList.contains('open') && !$('round').classList.contains('open') && !$('pass').classList.contains('open'));
    lobbyUi();
  },
  process() {
    if (!this.room) return;
    if (!this.on) { this.invite(); return; }
    const others = this.others = this.peers.filter((p) => !p.sameTab && p.kind === 'viewer' && p.presence && p.presence.on === true && typeof p.presence.cid === 'string' && p.presence.cid !== this.cid);
    const stOf = (p) => (validState(p.presence.st) ? p.presence.st : null);
    if (!M) {                                 // in the lobby
      let best = null;
      for (const p of others) { const s = stOf(p); if (s && s.seats.includes(this.cid) && (!best || neuer(s, best))) best = s; }
      const mine = this.saved();
      if (mine && ((best && best.id === mine.id && neuer(mine, best)) || (!best && others.some((p) => p.presence.cid === mine.seats[1 - mine.seats.indexOf(this.cid)])))) best = mine;
      if (best) { loadState(best); toast('Verbunden. Deine Steine: ' + deineSteine(seat) + '. ' + modusSatz(), 4.5); return; }
      const here = new Set(others.map((p) => p.presence.cid));
      if (performance.now() - this.since > 2500) {          // a match with an empty chair: sit down in it
        for (const p of others) {
          const s = stOf(p);
          if (!s) continue;
          const empty = s.seats.findIndex((c) => !here.has(c));
          if (empty >= 0 && here.has(s.seats[1 - empty])) { const t = JSON.parse(JSON.stringify(s)); t.seats[empty] = this.cid; t.steine = steineVon(t); t.steine[empty] = settings.stein; t.v++; loadState(t); toast('Verbunden. Deine Steine: ' + deineSteine(seat) + '. ' + modusSatz(), 4.5); return; }
        }
      }
      const free = others.filter((p) => !stOf(p)).map((p) => p.presence.cid).sort();
      if (free.length && this.cid < free[0]) {              // two people waiting: the one with the smaller name sets up the board
        const o = others.find((p) => p.presence.cid === free[0]).presence, sein = Modi.gibt(o.modus) ? o.modus : 'spiel', gast = this.gast && !o.gast;
        newMatch('online', { seats: [this.cid, free[0]], modus: o.modus === undefined || gast ? sein : settings.modus, steine: [settings.stein, gibtStein(o.stein) ? o.stein : settings.stein ^ 1], kw: gast ? 1 : 0, kf: gast ? (int(o.katze, 0, 4) ? o.katze : 0) : settings.katze, kb: gast ? (gibtBrett(o.brett) ? o.brett : 0) : settings.brett });
        seat = 0; enterMatch(); this.publish(); auftakt();
        toast('Verbunden. Du beginnst, deine Steine: ' + deineSteine(0) + '. ' + modusSatz(), 4.5);
        after(0.4, beginTurn);
        return;
      }
      lobbyUi();
      return;
    }
    if (M.mode !== 'online') return;
    const was = this.opp;
    this.opp = others.find((p) => p.presence.cid === M.seats[1 - seat]) || others.find((p) => { const s = stOf(p); return s && s.id === M.id && s.seats[seat] === this.cid && s.seats[1 - seat] === p.presence.cid; }) || null;
    if (!!was !== !!this.opp) scoreHud();
    rundeUi();
    if (this.opp) {
      const n = nameRein(this.opp.presence.name);
      if (n !== this.oppName) { this.oppName = n; scoreHud(); if (was && this.link) rooms.keep(this.code, this.opp.presence.fig, n); }
    }
    if (!was && this.opp && this.link && rooms.keep(this.code, this.opp.presence.fig, this.oppName)) after(3.6, () => toast('Gemerkt: Nächstes Mal öffnet ihr beide nur das Spiel.', 3.6));
    const o = this.opp;
    if (!o) return;
    const pr = o.presence;
    if (typeof pr.aim === 'number' && Number.isFinite(pr.aim)) {
      this.oppAim = clamp(pr.aim, -C.PHI_MAX, C.PHI_MAX);
      if (!this.holt && G.phase === 'aim' && G.aimDisc && G.aimDisc.owner !== seat && Math.abs(G.aimDisc.phi - this.oppAim) > 1e-4) { G.aimDisc.phiT = this.oppAim; regung = performance.now(); }      // tick() slides it there, so the hand on it moves like a hand
    }
    heardReplay(pr.rp); heardExtras(pr); katzeHoert(pr);
    if (!this.holt) katzeDrueben(stOf(o));     // before the shot: it was made on the board as the cat left it
    this.checkShot();                         // before the finger: a shot also takes the finger away
    if (window.__sitz && G.phase === 'aim' && G.aimDisc && G.aimDisc.owner !== seat && !this.holt) { const an = pr.hol === M.id + '.' + M.v; if (an) regung = performance.now(); window.__sitz.holtVor(G.aimDisc, an); }
    if (this.holt) return;                    // the figure is drawing back for the shot: what came of it is read afterwards
    const st = stOf(o);
    if (!st || st.id !== M.id || st.v <= M.v) return this.beide();
    if (st.seats[seat] !== this.cid) return;
    if (st.v === M.v + 1 && st.sum && st.sum.v === M.v && world.shot && world.shot.shooter !== seat) {       // the result of the shot this board is watching
      if (!this.pending) this.pendT = 0;
      this.pending = st;
      this.tryAdopt();
    } else if (!world.shot || world.shot.shooter !== seat) loadState(st);
  },
  checkShot() {
    const o = this.opp, sh = o && o.presence.shot;
    if (!M || M.phase !== 'play' || !sh || typeof sh !== 'object' || sh.id !== M.id || sh.v !== M.v || M.turn === seat || G.phase !== 'aim' || !G.aimDisc || G.aimDisc.owner === seat) return;
    if (![sh.x, sh.z, sh.vx, sh.vz, sh.w].every(Number.isFinite)) return;
    if (Math.hypot(sh.vx, sh.vz) > DISC_MAX * 1.05 || Math.abs(sh.w) > 400 || Math.abs(Math.hypot(sh.x, sh.z) - C.R_LINE) > 0.01) return;     // not a shot a finger could make from the line
    if (this.holt) return;
    const d = G.aimDisc, wait = window.__sitz ? window.__sitz.holtAus(d, sh) : 0;       // the figure opposite draws back first, then the disc goes
    if (wait > 0) { d.phiT = phiAt(sh, d.owner); this.holt = { d, sh, t: wait, seit: performance.now() }; } else this.shoot(d, sh);
  },
  /* How long ago the other one really shot, in seconds: by their clock if it is known, else what was waited here. tick()
     lets the discs run a little faster until that is made up, so that they come to rest on both phones together. The
     steps of the physics stay the same, so the result does too. */
  alter(sh, hier) { return Math.max(clamp(hier / 1000, 0, 1.2), this.seit(sh.t)); },
  seit(t) {                                   // t: a moment by the other one's clock; 0 if that clock is not known
    const u = Number.isFinite(t) && this.room && this.room.uhr && this.opp ? this.room.uhr(this.opp.peer) : null;
    return u ? clamp((Date.now() + u.vor - t) / 1000, 0, 1.2) : 0;
  },
  shoot(d, sh) {
    const hier = this.holt ? performance.now() - this.holt.seit : 0;
    this.holt = null;
    if (d !== G.aimDisc || G.phase !== 'aim' || !M || sh.id !== M.id || sh.v !== M.v) return;
    d.anim = null; d.x = sh.x; d.z = sh.z; katzeWieDrueben(sh.k);
    launch(d, sh.vx, sh.vz, sh.w, true);
    G.rueck = this.alter(sh, hier);
  },
  tryAdopt() {
    const st = this.pending;
    if (!st || G.phase === 'moving' || !M || st.v !== M.v + 1) return;
    this.pending = null;
    conclude(st.sum, st);
  },
  tick(dt) {
    this.finger();
    if (!$('sensPanel').hidden) { this.info(); katzeUi(); }
    const a = G.aimDisc;
    if (a && a.phiT !== undefined && G.phase === 'aim' && a.owner !== seat) { if (a.phiS === undefined) a.phiS = a.phi; const e = a.phiT - a.phiS, fertig = Math.abs(e) < 2e-4; a.phiS = fertig ? a.phiT : a.phiS + e * (1 - Math.exp(-dt * this.folgt())); setPhi(a, a.phiS); if (fertig) a.phiT = undefined; }
    if (this.holt && (this.holt.t -= dt) <= 0) this.shoot(this.holt.d, this.holt.sh);
    this.acc += dt;
    if (!this.on) { if (this.acc > 0.5) { this.acc = 0; this.process(); } return; }
    if (this.acc > 0.25) { this.acc = 0; this.process(); if (!M) lobbyUi(); }
    if (!M || M.mode !== 'online' || !world.shot || world.shot.shooter === seat) return;
    if (this.pending && G.phase === 'moving') {             // the result is here, but this board is still rolling: let it finish, within reason
      this.pendT += dt;
      if (this.pendT > 2.5) { for (const d of world.discs) { d.vx = d.vz = 0; d.w = 0; } }
    } else if (G.phase === 'wait') {                        // this board is still, the shooter's result has not come
      M.waitT += dt;
      if (M.waitT > 6 || (!this.opp && M.waitT > 2.5)) resolveHere();
    }
  }
};
/* Outside Claude the lobby shows the link to pass on: as a QR code for the phone next to you, and as a share button. */
let qrFor = '';
const linkUrl = () => location.href.split('#')[0] + '#spiel-' + net.code;
const figName = (f) => { const b = document.querySelector('#mFigur [data-w="' + CSS.escape(f || '') + '"]'); return b ? b.textContent : ''; };
/* With someone this phone has played before there is nothing to scan: the lobby only waits. The code and the ways to
   meet somebody else are one tap away. */
function lobbyOpen() {
  const fest = rooms.has(net.code), box = $('linkBox'), l = $('raumListe'), andere = rooms.list.filter((e) => e.code !== net.code);
  box.classList.toggle('fest', fest); box.classList.remove('alles');
  $('codeIn').value = ''; $('linkShare').firstChild.textContent = fest ? 'Bescheid geben' : 'Link schicken';
  l.textContent = ''; l.hidden = !andere.length;
  if (andere.length) { const p = document.createElement('p'); p.className = 'mute'; p.textContent = 'Früher gespielt mit'; l.appendChild(p); }
  for (const e of andere) {
    const b = document.createElement('button'), n = document.createElement('b'), k = document.createElement('small');
    b.type = 'button'; b.className = 'big'; n.textContent = nameRein(e.name) || figName(e.fig); k.textContent = 'zuletzt am ' + new Date(e.t).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });
    b.append(n, k); b.addEventListener('click', () => { snd.ui(); goRoom(e.code); }); l.appendChild(b);
  }
}
function goRoom(code, gast, host) { if (code !== net.code) net.move(code, host); net.enter(gast); }
function linkLobby() {
  const t = $('lobbyText'), url = linkUrl(), up = !!net.room && net.room.connected(), fest = $('linkBox').classList.contains('fest');
  $('linkBox').hidden = false; $('webHint').hidden = true;       // this is the web page: the code is right here
  $('lobbyHelp').textContent = fest ? 'Ihr seid schon verbunden. Sobald ' + (rooms.name(net.code) ? rooms.name(net.code) + ' das Spiel öffnet' : 'auf dem anderen Gerät das Spiel offen ist') + ', geht es los.' : 'Nur beim ersten Mal: Die andere Person scannt den Code, öffnet deinen Link oder tippt die sechs Zeichen ein. Danach merken sich beide Geräte die Verbindung.';
  if (qrFor !== url && window.qrcode) {
    qrFor = url;
    try { const q = window.qrcode(0, 'M'); q.addData(url); q.make(); $('linkQr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 3, scalable: true }); } catch (e) { $('linkQr').textContent = ''; }
  }
  $('linkCode').textContent = net.code.toUpperCase().replace(/^(...)(...)$/, '$1 $2');
  const waited = performance.now() - net.since;
  t.textContent = up ? (net.others.length ? 'Mitspieler gefunden, das Brett wird aufgebaut' : 'Warte auf ' + (rooms.name(net.code) || 'die zweite Person')) : waited > 12000 ? 'Keine Verbindung. Es wird weiter versucht' : 'Verbinde';
  /* Two phones meet through public relay services. How many of them this phone reaches says at a glance whether a
     match can come about at all: with none, the other phone can scan the code but will never arrive here. */
  const rs = net.room && net.room.relays ? net.room.relays() : [], n = rs.filter(Boolean).length;
  $('linkStat').textContent = rs.length ? 'Vermittler erreichbar: ' + n + ' von ' + rs.length + (n || waited < 12000 ? '' : '. Ohne Vermittler finden sich die Geräte nicht; anderes Netz versuchen (WLAN statt Mobilfunk oder umgekehrt).') : '';
  t.classList.add('wait');
}
function lobbyUi() {
  const wer = rooms.name(net.code) || 'Mitspieler', sub = $('mOnlineSub'), n = net.peers.filter((p) => !p.sameTab && p.kind === 'viewer').length;
  $('mOnline').classList.toggle('pulse', net.waiting); $('mRuf').hidden = !net.waiting; $('mRufSub').textContent = wer + ' wartet schon auf dich';
  sub.textContent = net.waiting ? wer + ' wartet schon: tippen, und es geht los' : net.link ? (n ? (wer === 'Mitspieler' ? 'Dein Mitspieler' : wer) + ' hat das Spiel gerade offen' : rooms.list.length ? 'mit ' + (wer === 'Mitspieler' ? 'deinem Mitspieler' : wer) : 'einmal verbinden genügt') : net.status === 'none' ? 'In dieser Ansicht nicht verfügbar' : net.status === 'connecting' ? 'Verbindung wird aufgebaut …' : n ? (n === 1 ? 'Eine weitere Person hat die Seite gerade offen' : n + ' weitere Personen haben die Seite offen') : 'Live gegeneinander, jeder an seinem Gerät';
  if (!$('lobby').classList.contains('open')) return;
  $('lobbyModus').textContent = net.gast ? '' : 'Modus „' + Modi.MODI[settings.modus].name + '“. ' + Modi.MODI[settings.modus].kurz;
  if (net.link) return linkLobby();
  const t = $('lobbyText'), help = $('lobbyHelp');
  let msg, wait = true;
  if (net.status === 'none') {
    msg = 'Die Live-Verbindung steht in dieser Ansicht nicht zur Verfügung.'; wait = false;
    help.textContent = 'Sie braucht zwei angemeldete Claude-Konten und eine Freigabe per Einladung über „Teilen“; ein öffentlicher Link reicht nicht. „Am Tisch“ und „Im Wechsel“ gehen immer.';
  } else if (net.status !== 'ready' || !net.room.connected()) msg = performance.now() - net.since > 9000 ? 'Verbinde noch. Das kann bis zu einer Minute dauern' : 'Verbinde';
  else if (net.others.length) msg = 'Mitspieler gefunden, das Brett wird aufgebaut';
  else msg = n ? 'Die andere Person ist da, aber noch im Menü. Warte' : 'Warte auf die zweite Person';
  t.textContent = msg; t.classList.toggle('wait', wait);
}
/* ---------- touch ----------
   Two modes, switched with the button at the bottom left (#modeBtn, setMode):
   - 'flick', "Schnipsen": every touch is a flick attempt. The finger has to come from outside the disc and strike it
     in one quick stroke; a finger laid on the disc, or a slow push, does nothing. The view does not move in this mode.
     While it is the other player's turn a tap is shown to them.
   - 'view', "Umsehen", the one every turn begins with (grundstellung): dragging moves the head, a finger on the disc slides it along the line, two fingers zoom,
     shift and turn the view. Nothing shoots in this mode. */
const REST = 55;            // px/s: below this the finger counts as standing still
const MIN_FINGER = 10;      // cm/s on the glass: slower than this is a push, not a flick
const PEAK_WAIT = 70;       // ms: how long after passing the disc a finger that is still speeding up is given to reach its top speed
const ptr = { id: null, mode: null, s: [], off: 0, sx: 0, sy: 0, lx: 0, ly: 0, x0: 0, y0: 0, t0: 0, moved: 0, pass: null };
const touches = new Map();
let pinch = null, lastTap = 0;

/* The disc on the screen. core: the disc itself, a finger put down there is lying on it. grab: where a finger takes
   hold of it to slide it, the disc and a fingertip's inaccuracy, so that anywhere else moves the view. hit: how close a stroke has to
   pass to strike it; wider than the disc, because a fingertip is. */
function discPx() {
  const d = G.aimDisc, e = projR(d.x, d.z, C.R_DISC), hit = Math.max(26, e.rx * 2);
  return { x: e.x, y: e.y, core: Math.max(13, e.rx * 1.15), hit, contact: hit, grab: Math.max(24, e.rx + 8) };
}
function velocity(s, win) {
  const n = s.length;
  if (n < 2) return { x: 0, y: 0 };
  const last = s[n - 1];
  let i = n - 2;
  while (i > 0 && last.t - s[i].t < win) i--;
  if (last.t - s[i].t > win * 2 && i < n - 2) i++;      // never measure across a pause: only the fresh movement counts
  const dt = Math.max(last.t - s[i].t, 8) / 1000;
  return { x: (last.x - s[i].x) / dt, y: (last.y - s[i].y) / dt };
}
/* Finger stroke on the glass -> blow on the disc.
   Strength: how fast the finger really moves on the glass, whatever the view; a finger cannot get faster than a finger.
   Direction: the disc leaves mainly along the line from the point of contact through its centre, as any struck disc
   does. A stroke that passes beside the centre therefore sends it off to the side, slower and spinning. */
function flickVector(vDir, sp, x, y, p) {
  const dl = Math.hypot(vDir.x, vDir.y), d = G.aimDisc;
  if (sp < 20 || dl < 1 || !d) return null;
  const ux = vDir.x / dl, uy = vDir.y / dl;
  const ds = toScreen(d.x, C.H_DISC / 2, d.z), e = 7;
  const a = toBoard(ds.x - ux * e, ds.y - uy * e, C.H_DISC / 2), b = toBoard(ds.x + ux * e, ds.y + uy * e, C.H_DISC / 2);
  if (!a || !b) return null;
  let dx = b.x - a.x, dz = b.z - a.z;
  const L = Math.hypot(dx, dz);
  if (L < 1e-6) return null;
  dx /= L; dz /= L;
  const vf = strikeSpeed(sp);
  // How far beside the centre the stroke passes (0 = through the middle, 1 = just grazing), and on which side. No finger
  // can tell the middle of a 4 mm disc to the pixel, so the middle third counts as the middle.
  const miss = clamp(Math.abs(ux * (p.y - y) - uy * (p.x - x)) / p.hit, 0, 1), off = Math.max(0, miss - 0.3) / 0.7;
  const eb = toBoard(x, y, C.H_DISC / 2), side = eb ? Math.sign(dx * (d.z - eb.z) - dz * (d.x - eb.x)) : 0;
  const phi = Math.asin(off) * settings.off / 100 * side, co = Math.cos(phi), si = Math.sin(phi);
  const nx = dx * co - dz * si, nz = dx * si + dz * co, tx = -nz, tz = nx;      // line through contact point and centre; across it
  const jn = K_N * vf * co, jt = clamp(-K_T * vf * si, -FINGER_MU * jn, FINGER_MU * jn);
  const vx = jn * nx + jt * tx, vz = jn * nz + jt * tz, speed = Math.hypot(vx, vz), r = Math.hypot(d.x, d.z);
  return { vx, vz, w: -2 * jt / C.R_DISC, speed, finger: sp * GLASS, off: off * side, inward: -(vx * d.x + vz * d.z) / (speed * r || 1) };
}
function segDist(ax, ay, bx, by, px, py) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const t = l2 ? clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1) : 0;
  return Math.hypot(ax + dx * t - px, ay + dy * t - py);
}
function voidStroke(why) {                    // the attempt does not count; lift the finger and try again
  const d = G.aimDisc;
  if (d && why) pop(why, 'sad', d.x, d.z, 1);
  snd.fail(); buzz([5, 45, 5]);
  ptr.mode = 'dead'; ptr.pass = null;
}
/* Flick mode: follow the finger. What counts is the whole stroke, not the instant it reaches the disc:
   - It strikes when it has gone past the disc, close enough to it, wherever it began. Only a finger that was put down
     on the disc itself, or came to rest on it, is lying on the disc and cannot flick it.
   - Its strength is the finger's top speed. A finger that starts right behind the disc is still speeding up as it
     passes; it gets a few hundredths of a second to reach that top speed before the disc leaves.
   - Its direction is where the finger was heading as it passed. */
function stroke(t, x, y) {
  const prev = ptr.s[ptr.s.length - 1];
  if (!(t > prev.t)) t = prev.t + 1;
  ptr.s.push({ t, x, y, v: 0 });
  if (ptr.s.length > 80) ptr.s.shift();
  const v = velocity(ptr.s, 32), sp = Math.hypot(v.x, v.y);
  ptr.s[ptr.s.length - 1].v = sp;
  if (sp < REST && !ptr.pass) { ptr.sx = prev.x; ptr.sy = prev.y; }       // standing still: where the finger lay is where the stroke starts from
  if (!mineDisc()) { ptr.pass = null; return; }                           // no disc to flick yet: keep following the finger
  const p = discPx();
  if (!ptr.pass) {
    if (segDist(prev.x, prev.y, x, y, p.x, p.y) > p.hit) return;
    const dir = velocity(ptr.s, 70), dl = Math.hypot(dir.x, dir.y);
    if (dl < 1 || (p.x - x) * dir.x + (p.y - y) * dir.y > 0) return;       // close, but the disc is still ahead of the finger
    ptr.pass = { t, wall: performance.now(), dir, x, y };
  }
  // still clearly speeding up (compared with three hundredths of a second ago)? Then wait for the top speed, but not for long
  let ago = 0;
  for (let i = ptr.s.length - 1; i >= 0; i--) if (t - ptr.s[i].t >= 28) { ago = ptr.s[i].v; break; }
  const speedingUp = sp > 1.08 * ago, tooSlowYet = peakSpeed(t) * GLASS < MIN_FINGER * 1.2;
  if (t - ptr.pass.t >= PEAK_WAIT || !(speedingUp || tooSlowYet)) strike();
}
function peakSpeed(now) { let m = 0; for (const q of ptr.s) if (now - q.t < 170 && q.v > m) m = q.v; return m; }
/* Where the finger was heading across the disc: from where it was a twentieth of a second before it passed to where it
   is now. The longer that stretch, the less a shaky sample matters. */
function strokeDir(ps) {
  const s = ptr.s, last = s[s.length - 1];
  let a = s[0];
  for (let i = s.length - 1; i >= 0; i--) if (ps.t - s[i].t >= 50) { a = s[i]; break; }
  const dx = last.x - a.x, dy = last.y - a.y;
  return Math.hypot(dx, dy) >= 12 ? { x: dx, y: dy } : ps.dir;
}
function strike() {
  const ps = ptr.pass, d = G.aimDisc;
  ptr.pass = null;
  if (!ps || !mineDisc()) { ptr.mode = 'dead'; return; }
  const p = discPx(), last = ptr.s[ptr.s.length - 1];
  if (Math.hypot(ptr.sx - p.x, ptr.sy - p.y) < p.core) return voidStroke('Neben dem Stein ansetzen');
  /* How hard? Normally the top speed of the stroke, wherever along it the disc lay: the same wipe gives the same shot.
     With "Anlauf zählt" it is the speed the finger had when it reached the disc, as at a real board: set the finger
     down close to the disc and it has hardly gathered speed; give it room and it arrives fast. */
  let sp = peakSpeed(last.t);
  if (settings.run) { let at = ptr.s[0]; for (const q of ptr.s) if (q.t <= ps.t + 16) at = q; sp = Math.max(at.v, 0.5 * sp); }      // (the speed is measured over the last 32 ms, so the sample a moment after the pass is the one centred on it)
  const f = flickVector(strokeDir(ps), sp, ps.x, ps.y, p);
  if (!f || f.inward <= 0.1) { ptr.mode = 'dead'; return; }
  if (f.finger < MIN_FINGER) return voidStroke('Zu zaghaft');
  ptr.mode = 'done';
  launch(d, f.vx, f.vz, f.w + (rand() - 0.5) * 1.5);
}
function twoFingers() { const a = [...touches.values()]; return { d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), a: Math.atan2(a[1].y - a[0].y, a[1].x - a[0].x), x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2 }; }
/* Shift the view so that the board follows the fingers by (dx, dy) pixels. Measured at the spot being looked at:
   how far that spot moves on the screen per centimetre along either axis of the board, then solved for the centimetres. */
const PV = new THREE.Vector3();
function panBy(dx, dy) {
  if (!dx && !dy) return;
  const fJ = cs.fw * cs.fw * (3 - 2 * cs.fw), s = tisch && TI.seite ? -1 : 1;
  const [, , , tx, tz] = tisch ? [0, 0, 0, cs.fx * fJ + cs.px, cs.fz * fJ + cs.pz] : headPose(cs.sx, cs.el, cs.fw, cs.fx, cs.fz, cs.px, cs.pz);
  const at = (x, z) => { PV.set(x * s, 0, z * s).project(cam); return [(PV.x + 1) / 2 * view.W, (1 - PV.y) / 2 * view.H]; };
  const o = at(tx, tz), a = at(tx + 1, tz), b = at(tx, tz + 1);
  const ax = a[0] - o[0], ay = a[1] - o[1], bx = b[0] - o[0], by = b[1] - o[1], det = ax * by - bx * ay;
  if (Math.abs(det) < 1e-3) return;
  let mx = (dx * by - bx * dy) / det, mz = (ax * dy - dx * ay) / det;
  const m = Math.hypot(mx, mz), cap = 9;                           // one finger report never throws the view far
  if (m > cap) { mx *= cap / m; mz *= cap / m; }
  let nx = cs.pxT - mx, nz = cs.pzT - mz;
  /* The limit of the seat: the spot looked at stays on the board. */
  const fM = Math.max(cs.fw, cs.fwT), f = fM * fM * (3 - 2 * fM), bx0 = (tisch ? 0 : cs.sxT * 3 * (1 - f)) + cs.fx * f, bz0 = cs.fz * f, r = Math.hypot(bx0 + nx, bz0 + nz);
  const lim = panMax(f);
  if (r > lim) { nx = (bx0 + nx) * lim / r - bx0; nz = (bz0 + nz) * lim / r - bz0; }
  cs.pxT = nx; cs.pzT = nz;
}
function focusAt(x, y) {
  if (Math.max(cs.fw, cs.fwT) > 0.1) return;      // still on the way back: another spot now would make the picture jump
  const b = toBoard(x, y, 0);
  if (b) { const r = Math.hypot(b.x, b.z), k = (r > 26 ? 26 / r : 1) * (tisch ? (TI.seite ? -1 : 1) : sg()); cs.fx = b.x * k; cs.fz = b.z * k; }
}
/* Fingers apart or together, d > 0 for apart: lean in or sit back from where the view was (f0, el0); drawn together
   beyond sitting back, stand up to look down on the whole board. */
function zoomFrom(f0, el0, d) {
  const q = f0 + d, el = clamp(el0 + Math.max(0, -q) * (elMax() - elMin()), elMin(), elMax());
  cs.fwT = clamp(q, 0, 1); zug.fw = true;
  if (el !== cs.elT) { cs.elT = el; zug.el = true; }
}
/* Zooming glides: it sets off gently, trails the fingers a little and runs out softly once they lift, like something with weight
   (a critically damped spring, so it never swings past). Only the zoom does; turning and tilting stay as close to the finger as ever. */
const ZOOM_TEMPO = 0.5, ZOOM_FEDER = 9, zug = { fw: false, el: false, v: { fw: 0, el: 0 } };       // tempo: how much one doubling of the distance between the fingers zooms (1 = the whole way in)
function gleite(n, ziel, k, dt, lo, hi) {
  if (!zug[n]) { zug.v[n] = 0; cs[n] += (cs[ziel] - cs[n]) * k; return; }
  const x = cs[n] - cs[ziel], e = Math.exp(-ZOOM_FEDER * dt), t = (zug.v[n] + ZOOM_FEDER * x) * dt;
  zug.v[n] = (zug.v[n] - ZOOM_FEDER * t) * e; cs[n] = clamp(cs[ziel] + (x + t) * e, lo, hi);
  if (!pinch && Math.abs(cs[n] - cs[ziel]) < 1e-4 && Math.abs(zug.v[n]) < 1e-3) { cs[n] = cs[ziel]; zug[n] = false; }
}
const myTurn = () => !M || (M.phase === 'play' && (!gegenueber() || M.turn === seat));
gl.addEventListener('pointerdown', (e) => {
  snd.resume();
  if (!$('sensPanel').hidden) { $('sensPanel').hidden = true; return; }       // a tap on the board closes the settings and does nothing else
  if (!$('emoBar').hidden) { emoOffen(false); return; }
  if (replay) return;                                                       // watching: no flick, no look-around
  if (e.isPrimary) { touches.clear(); pinch = null; }        // a first finger means no other is down, whatever was left over
  if (tisch && tischFremd(e)) { if (geteilt) wartStart(e); return; }
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: e.timeStamp });
  try { gl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  const auflage = tisch && G.mode === 'flick';        // a hand beside a device that lies flat also touches it with its edge: that takes nothing away from the finger
  if (touches.size === 2 && !auflage) {                           // a second finger: whatever the first one began is dropped
    ptr.id = null; ptr.mode = null;
    if (G.mode !== 'view') return;                    // flicking: the view stays put
    const t = twoFingers();
    pinch = { d0: Math.max(20, t.d), f0: cs.fwT, el0: cs.elT, a0: t.a, sx0: cs.sxT, x: t.x, y: t.y };
    focusAt(t.x, t.y);
    return;
  }
  if (touches.size > 1 && (!auflage || ptr.id !== null)) return;
  Object.assign(ptr, { id: e.pointerId, mode: 'dead', lx: e.clientX, ly: e.clientY, x0: e.clientX, y0: e.clientY, t0: e.timeStamp, moved: 0,
    s: [{ t: e.timeStamp, x: e.clientX, y: e.clientY, v: 0 }], sx: e.clientX, sy: e.clientY, pass: null });
  if (G.mode === 'view') {
    ptr.mode = 'look';
    const p = ptr.stein = mineDisc() ? discPx() : null;
    if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) < p.grab) {       // finger on the disc: slide it along the line
      ptr.mode = 'grab';
      const b = toBoard(e.clientX, e.clientY, 0);
      ptr.off = b ? phiAt(b, G.aimDisc.owner) - G.aimDisc.phi : 0;
    }
    return;
  }
  ptr.mode = myTurn() ? 'stroke' : 'tap';             // 'stroke' also before the disc is there
  net.finger();
});
gl.addEventListener('pointermove', (e) => {
  if (TI.wart && e.pointerId === TI.wart.id) return wartZieht(e);
  const tp = touches.get(e.pointerId);
  if (!tp) return;
  tp.x = e.clientX; tp.y = e.clientY;
  if (pinch) {
    if (touches.size >= 2) {
      const t = twoFingers(), r = Math.log2(t.d / pinch.d0), slack = 0.14;      // two fingers held together never keep their distance exactly: small changes are not a lean
      zoomFrom(pinch.f0, pinch.el0, (r - slack * Math.tanh(r / slack)) * ZOOM_TEMPO);      // the first bit counts little and fades in, without a jerk
      let da = t.a - pinch.a0; da -= Math.round(da / Math.PI) * Math.PI;        // the two fingers have no order: half a turn is no turn
      cs.sxT = clamp(pinch.sx0 + Math.sign(da) * Math.max(0, Math.abs(da) - 0.1) * 1.1, -1, 1);
      panBy(t.x - pinch.x, t.y - pinch.y); pinch.x = t.x; pinch.y = t.y;       // both fingers moved together: shift the view
    }
    return;
  }
  if (tisch && G.mode === 'flick' && e.pointerId !== ptr.id && !ptr.pass && (ptr.id === null || ptr.moved < 10) && Math.hypot(tp.x - tp.x0, tp.y - tp.y0) > 10)      // of several touches the one that moves is the finger
    Object.assign(ptr, { id: e.pointerId, mode: 'stroke', lx: tp.x0, ly: tp.y0, x0: tp.x0, y0: tp.y0, t0: tp.t0, moved: 0, s: [{ t: tp.t0, x: tp.x0, y: tp.y0, v: 0 }], sx: tp.x0, sy: tp.y0, pass: null });
  if (e.pointerId !== ptr.id) return;
  ptr.moved = Math.max(ptr.moved, Math.hypot(e.clientX - ptr.x0, e.clientY - ptr.y0));
  if (ptr.mode === 'stroke') {
    const co = e.getCoalescedEvents ? e.getCoalescedEvents() : null, list = co && co.length ? co : [e];
    for (const c of list) { if (ptr.mode !== 'stroke') break; stroke(c.timeStamp || e.timeStamp, c.clientX, c.clientY); }
  } else if (ptr.mode === 'grab') {
    const b = toBoard(e.clientX, e.clientY, 0);
    if (b && mineDisc()) { setPhi(G.aimDisc, phiAt(b, G.aimDisc.owner) - ptr.off); if (M && M.mode === 'online') net.set({ aim: G.aimDisc.phi }); }
  } else if (ptr.mode === 'look') {                   // the world follows the finger, so the head goes the other way
    let w = { x: e.clientX - ptr.lx, y: e.clientY - ptr.ly }; if (tisch) w = gegendreh(w.x, w.y, TI.seite);
    cs.sxT = clamp(cs.sxT - w.x * 0.0058, -1, 1);
    cs.elT = clamp(cs.elT + w.y * 0.0055, elMin(), elMax()); zug.el = false;
    ptr.lx = e.clientX; ptr.ly = e.clientY;
  }
});
function endPointer(e) {
  if (TI.wart && e.pointerId === TI.wart.id) return wartEnde(e);
  touches.delete(e.pointerId);
  if (pinch) { if (touches.size < 2) pinch = null; return; }
  if (e.pointerId !== ptr.id) return;
  if (ptr.mode === 'stroke' && ptr.pass) strike();                        // lifted right after the disc: that was the flick
  else if (ptr.mode !== 'grab' && ptr.moved < 12 && e.timeStamp - ptr.t0 < 420 && e.type === 'pointerup' && katzeGetippt(ptr.x0, ptr.y0)) { lastTap = 0; streichle(); }
  else if (ptr.mode !== 'grab' && ptr.moved < 12 && e.timeStamp - ptr.t0 < 320) {      // a plain tap
    if (G.mode === 'view' && e.timeStamp - lastTap < 380) { resetView(); lastTap = 0; }          // twice: sit up straight again
    else { lastTap = e.timeStamp; if (ptr.mode === 'tap' || ptr.mode === 'look' && !myTurn()) sendTap(ptr.x0, ptr.y0); }
  } else if (ptr.mode === 'look' && ptr.stein && e.timeStamp - ptr.t0 < 400 && segDist(ptr.x0, ptr.y0, e.clientX, e.clientY, ptr.stein.x, ptr.stein.y) < ptr.stein.hit) { gesagt = true; sag(umschaltSatz(), 3); }      // a quick wipe through the disc was meant to be a flick
  ptr.id = null; ptr.mode = null;
}
gl.addEventListener('pointerup', endPointer);
gl.addEventListener('pointercancel', endPointer);
for (const ev of ['touchstart', 'touchmove']) gl.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
gl.addEventListener('contextmenu', (e) => e.preventDefault());
gl.addEventListener('wheel', (e) => {                 // mouse wheel stands in for the pinch
  e.preventDefault();
  focusAt(e.clientX, e.clientY);
  zoomFrom(cs.fwT, cs.elT, -e.deltaY * 0.0007);
}, { passive: false });
/* Every turn begins with looking around; to flick, the player changes over. With the controls hidden there is nothing to change
   over with, so there a finger flicks. */
function grundstellung() { const m = $('app').classList.contains('bare') ? 'flick' : 'view'; if (G.mode !== m) setMode(m); }
const umschaltSatz = () => (tisch ? 'Zum Schnipsen links umschalten.' : 'Zum Schnipsen unten links umschalten.'), sag = (t, s) => { if (tisch) window.__tisch.sagt(t, s, seat); else toast(t, s); };
let gesagt = false;
function sagUmschalten(warte) { if (gesagt || T) return; after(warte, () => { if (gesagt || T || G.mode !== 'view' || !mineDisc()) return; gesagt = true; sag('Erst umsehen oder den Stein verschieben. ' + umschaltSatz(), 4.5); }); }      // once, if nobody has found the switch by then
function setMode(m) {
  G.mode = m;
  const b = $('modeBtn'), v = m === 'view';
  b.setAttribute('aria-pressed', String(v)); if (!v) gesagt = true;
  ptr.id = null; ptr.mode = null; pinch = null; touches.clear(); lastTap = 0;
}

/* ---------- a little company while waiting: a tap the other one sees, and eleven faces ----------
   Both travel in what each phone tells the other anyway, as a small tag with a running number. A tap is shown where it
   was made on the board; a face appears small at the top, away from the board, so that it never covers a shot. */
const EMO = ['👋', '👏', '😮', '😅', '😭', '🔥'], EMO_NAME = ['Winken', 'Klatschen', 'Staunen', 'Verlegen', 'Weinen', 'Jubeln'], EMO_PAUSE = 2500;
/* 6 to 11 were the first lines and stay unused; the lines are at 100 and up (sprueche.js), the faces go on at 12. 16 holds out a hand for a high five, 17 slaps it (handschlag.js) and is not in the bar. */
[['😘', 'Kuss'], ['😝', 'Zunge rausstrecken'], ['👉', 'Du bist der Beste'], ['💪', 'Bizeps anspannen'], ['✋', 'High Five anbieten']].forEach(([e, n], i) => { EMO[12 + i] = e; EMO_NAME[12 + i] = n; });
const HIN = 16, JA = 17, handschlag = () => window.__schlag;
let tapN = 0, emoN = 0, tapAt = 0, emoAt = -1e4, tapSeen = null, emoSeen = null;
function fingerTap(x, z, owner, own) {
  const p = toScreen(x, 0, z), el = document.createElement('i');
  el.className = 'ping c' + owner + (own ? ' own' : ''); el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
  $('app').appendChild(el); setTimeout(() => el.remove(), 900);
}
function sendTap(sx, sy) {
  const now = performance.now(), b = toBoard(sx, sy, 0);
  if (!M || M.mode !== 'online' || !b || now - tapAt < 250 || Math.hypot(b.x, b.z) > 70) return;
  tapAt = now; net.set({ tap: [Math.round(b.x * 10) / 10, Math.round(b.z * 10) / 10, ++tapN] }, true);
  fingerTap(b.x, b.z, seat, true);
}
/* An emote always belongs to one's own figure. That one sits on this side of the table, where only the other player sees
   it: on the other phone it plays at once; with one phone for both it plays as soon as the phone has been handed over
   (emoWart, one place per player). Whoever chose it sees the own figure do it, small, at the own edge of the screen (eigen.js);
   the emoji itself only stands in while that figure is still on its way through the net. */
const UMZCH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4.5h14a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-7.5L7 20v-4H5a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2z"/><path d="M7.5 8.700h9M7.5 12h6"/></svg><span aria-hidden="true">😀</span>';      // a bubble leads to the lines, a face back to the faces
const emoWart = [null, null];
let emoWeg = 0;
function showEmo(i) {                          // from the other phone
  regung = performance.now(); katzbild.hoert(Math.PI);
  if (i === JA) { if (handschlag()) handschlag().schlage(net.seit(net.opp && net.opp.presence.fz)); return; }
  if (i === HIN && handschlag() && handschlag().angeboten()) return;          // both at once: that is a yes
  const da = !!window.__sitz && window.__sitz.emo(i);                   // the figure opposite plays it
  if (Ruf.gibt(i)) { if (window.__sitz) Ruf.ruftDrueben(Ruf.spruch(window.__sitz.werDrueben(), i)); return; }      // and says it
  if (da) return;
  const el = $('emoIn');
  el.textContent = EMO[i]; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
}
function ownEmo(i) {
  const el = $('emoOut'), b = el.firstElementChild, da = !!window.__sitz && window.__sitz.eigenes(i);
  if (Ruf.gibt(i)) { el.className = ''; if (window.__sitz) Ruf.rufeSelbst(Ruf.spruch(window.__sitz.meine(seat), i)); return; }
  b.textContent = EMO[i]; el.className = ''; void el.offsetWidth; if (da) return; el.className = 'go e' + i;
  clearTimeout(emoWeg); emoWeg = setTimeout(() => { el.className = ''; }, 2600);
}
function emoDrueben() {                        // one phone, just handed over: the player now sitting opposite had chosen an emote
  const i = emoWart[1 - seat]; emoWart[1 - seat] = null;
  if (i !== null) after(0.7, () => showEmo(i));
}
function sendEmo(i) {
  const now = performance.now(), hs = handschlag();
  emoOffen(false); katzbild.hoert(0);
  if (i === HIN && hs && hs.offen()) {         // the other one is holding out a hand: slap it
    emoAt = now; if (M && M.mode === 'online') net.set({ emo: [JA, ++emoN], fz: Date.now() }, true);
    hs.schlage(0); return;
  }
  if (now - emoAt < EMO_PAUSE) return;
  emoAt = now;
  if (M && M.mode === 'online') net.set({ emo: [i, ++emoN] }, true);
  else if (M && !M.ki) emoWart[seat] = i;
  if (i === HIN && hs) hs.biete(!M || !!M.ki);
  ownEmo(i);                                   // practising: nobody else there to see it
  return true;
}
/* The bar shows either the faces or the lines of one's own figure (sprueche.js); it opens on whichever was used last. */
function emoWorte(an) {
  $('emoBar').classList.toggle('worte', an); $('emoUm').setAttribute('aria-label', an ? 'Gesichter zeigen' : 'Sprüche zeigen');
  if (an && window.__sitz) { Ruf.beschrifte([...$('emoBar').querySelectorAll('.wort')], window.__sitz.meine(seat)); }
}
function emoOffen(auf) { if (auf) emoWorte($('emoBar').classList.contains('worte')); $('emoBar').hidden = !auf; $('btnEmo').setAttribute('aria-expanded', String(auf)); }
function heardExtras(pr) {                     // each new tap and each new face of the other phone, once
  if (window.__sitz) window.__sitz.hoert(pr);  // which figure the other one has picked
  const t = pr.tap, m = pr.emo, num = (v) => typeof v === 'number' && Number.isFinite(v);
  if (Array.isArray(t) && t.length === 3 && t.every(num)) { const k = String(t[2]); if (tapSeen !== null && k !== tapSeen && Math.hypot(t[0], t[1]) <= 70) fingerTap(t[0], t[1], 1 - seat, false); tapSeen = k; } else tapSeen = '';
  if (Array.isArray(m) && m.length === 2 && m.every(num)) { const k = String(m[1]); if (emoSeen !== null && k !== emoSeen && (EMO[m[0]] || m[0] === JA || Ruf.gibt(m[0]))) showEmo(m[0]); emoSeen = k; } else emoSeen = '';        // none: a page opened anew counts from one again
}

/* ---------- buttons ---------- */
/* A match is mostly waiting for the other player: keep the screen from dimming and locking meanwhile. The browser only
   grants this after a tap and takes it back whenever the page is hidden, so it is asked for again on every tap and on return. */
/* But not for ever: a phone put aside with the game open would run its battery down. After a while without a touch, and
   without the other player doing anything, it may go dark again. */
let awake = null, wachFragt = false, regung = performance.now(), regungV = -1, wachAcc = 0;
const WACH_PARTIE = 600000, WACH_SONST = 180000, RUHIG = 20000;       // ms without a touch: screen may dim during a match, otherwise; fewer pictures a second are enough
document.addEventListener('pointerdown', () => { regung = performance.now(); keepAwake(); }, { capture: true, passive: true });
function wachTakt(dt) {
  if ((wachAcc += dt) < 2) return;
  wachAcc = 0;
  const v = M ? M.v : -1; if (v !== regungV) { regungV = v; regung = performance.now(); }
  if (awake && !awake.released && performance.now() - regung > (M && M.phase === 'play' ? WACH_PARTIE : WACH_SONST)) { const w = awake; awake = null; w.release().catch(() => {}); }
}
function keepAwake() {
  try {
    if (!navigator.wakeLock || document.hidden || wachFragt || (awake && !awake.released)) return;
    wachFragt = true;
    navigator.wakeLock.request('screen').then((w) => { awake = w; wachFragt = false; }, () => { wachFragt = false; });
  } catch (e) { /* not available here */ }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) snd.pause(); else { regung = performance.now(); keepAwake(); if (snd.ctx) snd.resume(); } });
function click(id, fn) { $(id).addEventListener('click', () => { snd.resume(); snd.ui(); keepAwake(); fn(); }); }
function setSoundIcon() {
  $('icoSound').setAttribute('d', settings.sound
    ? 'M4 10v4h3l5 4V6L7 10H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11'
    : 'M4 10v4h3l5 4V6L7 10H4zM16 9.5l5 5M21 9.5l-5 5');
  $('btnSound').setAttribute('aria-pressed', String(settings.sound));
}
function isFull() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
function setFullIcon() { $('icoFull').setAttribute('d', isFull() ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'); }
function toggleFull() {
  const el = document.documentElement, no = () => toast('Vollbild ist in dieser Ansicht gesperrt. Öffne die Seite direkt im Browser.', 3.5);
  try {
    if (isFull()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) return no();
    const p = req.call(el, { navigationUI: 'hide' });
    if (p && p.catch) p.catch(no);
  } catch (e) { no(); }
}
/* The installed app fills the whole screen, without clock and battery on top. The manifest says so (display: fullscreen), but
   an app that is installed already gets a new manifest only after a while, and some browsers ignore it. Until then the first
   tap asks for the full screen, and so does a tap after the phone has taken it away. Whoever leaves it with the button in the
   settings is left alone (settings.voll). Not on iPhone and iPad: the iPhone has no such call, and on the iPad a stroke
   downwards ends the full screen, which is how discs are flicked there. */
const randlos = matchMedia('(display-mode: fullscreen)').matches, kannVoll = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
if (alsApp && !randlos && kannVoll && /Android/.test(navigator.userAgent)) document.addEventListener('click', (e) => {
  if (isFull() || settings.voll === false || (e.target.closest && e.target.closest('#btnFull'))) return;
  const el = document.documentElement;
  try { const p = (el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); } catch (err) { /* stays as it is */ }
}, true);
$('btnFull').parentNode.hidden = randlos || !kannVoll;      // nothing to switch there
click('btnFull', () => { settings.voll = !isFull(); saveSettings(); toggleFull(); });
click('btnSound', () => { settings.sound = !settings.sound; saveSettings(); snd.setOn(settings.sound); setSoundIcon(); if (settings.sound) snd.ui(); });
click('btnClear', () => { G.tw = 0; G.shots = 0; G.streak = 0; hud(); clearBoard(); });
click('glocke', () => leisteOffen(!$('leiste').classList.contains('auf')));
function leisteOffen(auf) { $('leiste').classList.toggle('auf', auf); $('glocke').setAttribute('aria-expanded', String(auf)); if (auf) { $('sensPanel').hidden = true; emoOffen(false); } }
document.addEventListener('click', (e) => { if (!e.target.closest('#glocke')) leisteOffen(false); });
click('btnMenu', () => { net.fresh = false; $('joinChip').hidden = true; resumeUi(); $('sensPanel').hidden = true; openOv('menu'); lobbyUi(); });
/* The start menu shows the figure and one or two buttons. Everything to choose lies in sheets on top of it: 'neu', 'steine', 'mehr'. */
function menuBlatt(name) {
  $('mBlaetter').hidden = !name; for (const b of $('mBlaetter').children) { b.hidden = b.dataset.b !== name; b.scrollTop = 0; }
  if (name === 'steine') { steinFuer = 0; zeigeBrett(); zeigeSteine(); }
}
click('mNeu', () => menuBlatt('neu')); click('mStein', () => menuBlatt('steine')); click('mMehr', () => menuBlatt('mehr'));
for (const b of document.querySelectorAll('.mZu')) b.addEventListener('click', () => { snd.resume(); snd.ui(); menuBlatt(null); });
$('mBlaetter').addEventListener('click', (e) => { if (e.target === $('mBlaetter')) menuBlatt(null); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('mBlaetter').hidden) menuBlatt(null); });
click('mRuf', () => net.enter(true));
click('mResume', () => { const st = M ? null : lokal.da(); if (st) lokal.weiter(st); else if (M && M.phase !== 'play') showRound(); else closeOv(); });
click('mTut', startTutorial);
click('tutSkip', () => tutEnd(false));
click('mHelp', () => { $('helpProbe').hidden = !net.link; $('helpText').scrollTop = 0; openOv('help'); });
click('helpBack', () => { openOv('menu'); lobbyUi(); });
click('mHist', showHist);
for (const [id, fn] of [['menu', () => { if (!M && !world.discs.length && !timers.length) return; net.fresh = false; if (M && M.phase !== 'play') showRound(); else closeOv(); }], ['help', () => { openOv('menu'); lobbyUi(); }], ['hist', () => { openOv('menu'); lobbyUi(); }], ['info', () => infoZu()], ['appInfo', () => { openOv('menu'); lobbyUi(); }], ['nameKarte', nameFertig], ['pass', () => $('passGo').click()]])
  $(id).addEventListener('click', (e) => { if (e.target === $(id)) { snd.resume(); fn(); } });
click('histBack', () => { openOv('menu'); lobbyUi(); });
click('histClear', () => {                     // asks once more before it throws the list away
  const b = $('histClear');
  if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Wirklich alles löschen?'; return; }
  hist = { live: hist.live, list: [] }; saveHist(); showHist();
});
/* The names of both are asked for once, before the first match on one device; either may stay empty. */
const lokalLos = (amTisch, teil) => { if (!settings.name2Gefragt && (!TEST || window.__CROK_NAME)) frageName(() => startLocal(amTisch, teil), true); else startLocal(amTisch, teil); };
/* What the big sign in „Neue Partie“ starts, by what lies chosen on the board (stubenmenue.js) */
const LOS = { mLocal: () => lokalLos(false), mTisch: () => lokalLos(true), mTeil: () => lokalLos(true, true), mKi: startKi, mSolo: startSolo, mOnline: () => net.enter(net.waiting || (net.invited && !net.host)) };
click('joinChip', () => net.enter(true));
/* The mode: chosen in the menu for the next match, explained behind the small i there and on the score at the top. */
function showModus() {
  for (const b of $('mModus').querySelectorAll('[data-m]')) b.setAttribute('aria-pressed', String(b.dataset.m === settings.modus));
  $('mModusKurz').textContent = Modi.MODI[settings.modus].kurz;
}
for (const b of $('mModus').querySelectorAll('[data-m]')) b.addEventListener('click', () => { snd.resume(); snd.ui(); settings.modus = b.dataset.m; saveSettings(); showModus(); });
showModus();
let infoVon = null;                            // where the explanation was opened from: 'menu', or null on the board
function showInfo(von) {
  const m = von || !M ? settings.modus : M.modus, dl = $('infoRegeln');
  infoVon = von;
  $('infoTitel').textContent = 'Modus „' + Modi.MODI[m].name + '“';
  $('infoStand').hidden = !!von || !M; if (!von && M) $('infoStand').textContent = Modi.lage(M, nameOf);
  dl.replaceChildren(...Modi.MODI[m].regeln.flatMap(([t, d]) => { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = t; b.textContent = d; return [a, b]; }));
  openOv('info');
}
const infoZu = () => { if (infoVon) { openOv('menu'); lobbyUi(); } else closeOv(); };
click('mInfo', () => showInfo('menu'));
click('zPin', () => { if (M && M.phase === 'play') showInfo(null); });
click('infoZu', infoZu);
click('linkShare', () => {
  const url = linkUrl(), data = { title: 'Cozy Crokinole', text: 'Spiel eine Runde Cozy Crokinole mit mir:', url };
  const copy = () => { const p = navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(url) : Promise.reject(); p.then(() => toast('Link kopiert. Jetzt in eine Nachricht einfügen.', 3), () => toast('Link ließ sich nicht kopieren. Der Code genügt auch: '+ net.code.toUpperCase() + '.', 4)); };
  if (navigator.share) navigator.share(data).catch((e) => { if (!e || e.name !== 'AbortError') copy(); }); else copy();
});
/* The name: asked for once, changed any time from the menu. weiter: what comes after the card. zuZweit: a match on one
   device follows, so the second person is asked too; the first time their field suggests the partner this phone knows. */
let nameWeiter = null, nameZwei = false;
function zeigeName() { $('mName').textContent = nameRein(settings.name) || 'Dein Name'; }
function frageName(weiter, zuZweit) {
  nameWeiter = weiter; nameZwei = !!zuZweit;
  const ich = $('nameIn'), er = $('nameIn2'), mitZwei = !weiter || nameZwei;
  ich.value = nameRein(settings.name); er.value = nameRein(settings.name2) || (nameZwei && rooms.list[0] ? nameRein(rooms.list[0].name) : '');
  $('nameFeld2').hidden = !mitZwei; ich.enterKeyHint = mitZwei ? 'next' : 'done';
  $('nameTitel').textContent = nameZwei ? 'Wer spielt?' : 'Wie heißt du?';
  $('nameText').textContent = nameZwei ? 'Die Namen zeigen, wer dran ist. Ohne Namen steht dort die Farbe der Steine. Ändern geht im Menü oben rechts.' : mitZwei ? 'Dein Name zeigt, wer dran ist, und steht auf dem anderen Gerät neben deiner Figur.' : 'Dein Name steht auf dem anderen Gerät neben deiner Figur.';
  $('nameGo').firstChild.textContent = weiter ? 'Weiter' : 'Fertig'; openOv('nameKarte'); (nameZwei && ich.value ? er : ich).focus();
}
function nameFertig() {
  settings.name = nameRein($('nameIn').value); settings.nameGefragt = true;
  if (!$('nameFeld2').hidden) { settings.name2 = nameRein($('nameIn2').value); if (nameZwei || settings.name2) settings.name2Gefragt = true; }
  saveSettings(); zeigeName(); $('nameIn').blur(); $('nameIn2').blur();
  if (net.on) net.set({ name: settings.name || null });
  if (M) scoreHud();
  const w = nameWeiter; nameWeiter = null; if (w) w(); else { openOv('menu'); lobbyUi(); }
}
$('nameIn').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing && !$('nameFeld2').hidden) { e.preventDefault(); $('nameIn2').focus(); } });
click('mNameK', () => frageName(null));
$('nameForm').addEventListener('submit', (e) => { e.preventDefault(); snd.resume(); snd.ui(); keepAwake(); nameFertig(); });
zeigeName();
click('linkAlles', () => $('linkBox').classList.add('alles'));
click('raumNeu', () => goRoom(net.newCode(), false, true));
$('codeForm').addEventListener('submit', (e) => {
  e.preventDefault(); snd.resume(); snd.ui(); keepAwake();
  const c = codeFrom($('codeIn').value);
  if (!c) { toast('Der Code hat sechs Zeichen und steht auf dem anderen Gerät.', 3.4); return; }
  $('codeIn').blur(); goRoom(c, true);
});
/* A link opened while the game is already running (the installed app on Android gets it that way) changes only the end
   of the address; the page is not loaded anew. */
window.addEventListener('hashchange', () => { const m = /^#spiel-([a-z0-9]{6,12})$/.exec(location.hash); if (m && net.link && (m[1] !== net.code || !net.on)) goRoom(m[1], true); });
/* Installing as an app. The browser does it from its own menu; some offer it to the page too, then one tap is enough. */
let install = null;
const UA = navigator.userAgent, tippt = navigator.maxTouchPoints > 1, geraet = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && tippt) ? 'ios' : /SamsungBrowser/.test(UA) ? 'samsung' : /Android/.test(UA) || (/Linux|CrOS/.test(UA) && tippt) ? 'android' : 'rechner';      // Android tablets often ask for the desktop page and then say Linux
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); install = e; $('appGo').hidden = false; });
window.addEventListener('appinstalled', () => { install = null; $('mApp').hidden = true; if ($('appInfo').classList.contains('open')) openOv('menu'); });
$('mApp').hidden = alsApp || !!window.claude;
for (const e of document.querySelectorAll('#appInfo [data-g]')) e.hidden = !e.dataset.g.split(' ').includes(geraet);
click('mApp', () => openOv('appInfo'));
click('appBack', () => { openOv('menu'); lobbyUi(); });
click('appGo', () => { if (install) { install.prompt(); install = null; $('appGo').hidden = true; } });
click('lobbyBack', () => { net.leave(); resumeUi(); openOv('menu'); lobbyUi(); });
click('passGo', () => { if (!M) return; seat = M.turn; resetView(); cs.sx = cs.sxT; cs.el = cs.elT; cs.fw = cs.fwT; closeOv(); beginTurn(); emoDrueben(); });
click('roundGo', weiter);
click('roundMehr', () => {                        // from the stage to the board; there it opens and closes the whole count
  if ($('round').classList.contains('sieg')) { $('round').classList.remove('sieg'); window.__auftritt.schluss(); tafelStand(M.res.tot, Modi.anzeige(M).mitte); $('roundMehr').textContent = 'Einzelheiten'; return; }
  const d = $('roundDetail'); d.hidden = !d.hidden; $('roundMehr').textContent = d.hidden ? 'Einzelheiten' : 'Weniger';
});
click('roundMenu', () => { if (window.__auftritt) window.__auftritt.schluss(); leaveMatch(); wipeBoard(); resumeUi(); openOv('menu'); lobbyUi(); });
click('btnView', resetView);
click('modeBtn', () => setMode(G.mode === 'view' ? 'flick' : 'view'));
EMO.forEach((e, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = e; b.setAttribute('aria-label', EMO_NAME[i]); b.addEventListener('click', () => { snd.resume(); sendEmo(i); }); $('emoBar').appendChild(b); });
for (let i = 0; i < 6; i++) { const b = document.createElement('button'); b.type = 'button'; b.className = 'wort'; b.addEventListener('click', () => { snd.resume(); const w = window.__sitz ? window.__sitz.meine(seat) : 'frida', n = Ruf.nummer(w, i); if (sendEmo(n)) Ruf.gerufen(w, n); }); $('emoBar').appendChild(b); }
{ const b = document.createElement('button'); b.type = 'button'; b.id = 'emoNeu'; b.textContent = '🎲'; b.setAttribute('aria-label', 'Andere Sprüche'); $('emoBar').appendChild(b); b.addEventListener('click', () => { if (window.__sitz) Ruf.wuerfle(window.__sitz.meine(seat)); emoWorte(true); }); }
{ const b = document.createElement('button'); b.type = 'button'; b.id = 'emoUm'; b.innerHTML = UMZCH; $('emoBar').appendChild(b); b.addEventListener('click', () => emoWorte(!$('emoBar').classList.contains('worte'))); }
click('btnEmo', () => { if (handschlag() && handschlag().offen() && $('emoBar').hidden) { sendEmo(HIN); return; } emoOffen($('emoBar').hidden); $('sensPanel').hidden = true; });      // flicking is the normal state; looking around and sliding the disc is switched on here
const SLIDERS = [['sens', 'sens', (v) => v + ' %'], ['mu', 'mu', (v) => (v / 100).toFixed(2).replace('.', ',')], ['rest', 'e', (v) => v + ' %'], ['off', 'off', (v) => v + ' %']];
function showSliders() { katzeUi(); for (const [id, key, fmt] of SLIDERS) { $(id).value = settings[key]; $(id + 'Out').textContent = fmt(settings[key]); } }
for (const [id, key] of SLIDERS) $(id).addEventListener('input', () => { settings[key] = +$(id).value; showSliders(); applyPhysics(); saveSettings(); });
click('btnDefaults', () => { Object.assign(settings, { sens: 100, mu: 10, e: 80, off: 0, run: false }); applyRun(); showSliders(); applyPhysics(); saveSettings(); });
showSliders();
function setBare(on) { $('app').classList.toggle('bare', on); $('bareBack').hidden = !on; if (on) { $('sensPanel').hidden = true; emoOffen(false); if (G.mode !== 'flick') setMode('flick'); } }      // with the mode button gone, flicking is what a finger does
/* The sheet with the board and the discs. The board first: one for everybody at the table. */
function zeigeBrett() {
  for (const b of $('mBretter').children) b.setAttribute('aria-pressed', String(+b.dataset.brett === settings.brett));
  $('mBrettSatz').textContent = M && M.mode === 'online' && M.kw !== seat ? 'In dieser Partie liegt das Brett der Person, die eingeladen hat.' : 'Auf zwei Geräten gilt das Brett der Person, die einlädt.';
}
BRETTER.forEach((B, i) => {
  const b = document.createElement('button'), bild = document.createElement('img'); b.type = 'button'; b.dataset.brett = i; bild.src = 'ui/brett' + i + '.webp'; bild.alt = ''; b.title = B.name + ', ' + B.art;
  b.append(bild, B.name); $('mBretter').appendChild(b);
  b.addEventListener('click', () => { snd.resume(); snd.ui(); settings.brett = i; saveSettings(); zeigeBrett(); if (net.on) net.set({ brett: i }); });
});
/* The discs: one's own, and behind the second tab those of the second person on this device. */
let steinFuer = 0;
function zeigeSteine() {
  const wahl = steinFuer ? zweitStein() : settings.stein, ring = ringFarbe([settings.stein, zweitStein()]);
  $('mSteinBild').src = 'ui/stein' + settings.stein + '.webp';
  for (const b of $('mSets').children) b.setAttribute('aria-pressed', String(+b.dataset.stein === wahl));
  for (const b of $('mWessen').children) b.setAttribute('aria-pressed', String(+b.dataset.wer === steinFuer));
  $('mWessen').children[0].textContent = lokalName(0) || 'Du'; $('mWessen').children[1].textContent = lokalName(1) || 'Zweite Person';
  $('mSteinSatz').textContent = (steinFuer ? 'Wenn ihr zu zweit an diesem Gerät spielt.' + (ring ? ' Weil sich eure Steine ähneln, bekommen diese einen Ring.' : '') : 'Nur deine eigenen. Auf zwei Geräten wählt jeder seine.') + (M ? ' Gilt ab der nächsten Partie.' : '');
}
STEINE.forEach((S, i) => {
  const b = document.createElement('button'), bild = document.createElement('img'); b.type = 'button'; b.dataset.stein = i; bild.src = 'ui/stein' + i + '.webp'; bild.alt = '';
  b.append(bild, S.name + ', ' + S.art); $('mSets').appendChild(b);
  b.addEventListener('click', () => { snd.resume(); settings[steinFuer ? 'stein2' : 'stein'] = i; saveSettings(); zeigeSteine(); if (!steinFuer && net.on) net.set({ stein: i }); });
});
for (const b of $('mWessen').children) b.addEventListener('click', () => { snd.resume(); snd.ui(); steinFuer = +b.dataset.wer; zeigeSteine(); });
zeigeSteine();
click('btnReplay', askReplay);
$('katze').addEventListener('input', () => setKatzeOft(+$('katze').value));
click('mKatze', () => setKatzeOft(settings.katze ? 0 : settings.katzeVor));
click('btnKatze', () => { emoOffen(false); streichle(); });
click('rpChip', agreeReplay);
click('btnBare', () => setBare(true));
click('bareBack', () => setBare(false));
click('xmasBtn', () => { settings.xmas = !settings.xmas; applyXmas(); saveSettings(); });
function applyRun() { const b = $('runBtn'); b.textContent = 'Anlauf zählt: ' + (settings.run ? 'an' : 'aus'); b.setAttribute('aria-pressed', String(!!settings.run)); }
click('runBtn', () => { settings.run = !settings.run; applyRun(); saveSettings(); });
applyRun();
applyXmas();

/* ---------- frame loop ---------- */
const panOf = (x, z) => clamp((toScreen(x, 0, z).x / view.W - 0.5) * 1.3, -0.65, 0.65);
function drainEvents(dtSim, w = world, again = false) {
  if (!w.ev.length) return;
  const t0 = w.time - dtSim, knocks = [];
  for (const e of w.ev) {
    const at = clamp(e.t - t0, 0, 0.05);
    if (e.k === 'dd') {
      if (e.v < 3) continue;
      if (e.v > 25) katzbild.knall(e.x * sg(), e.z * sg(), e.v);
      knocks.push({ name: e.ditch ? 'wall' : 'clack', v: e.v, at, pan: panOf(e.x, e.z), key: Math.min(e.a, e.b) + ':' + Math.max(e.a, e.b), tune: (tuneOf(e.a) + tuneOf(e.b)) / 2 });
      if (e.v > 150 && !again) buzz(8);
    } else if (e.k === 'peg') { if (e.v >= 3) knocks.push({ name: 'peg', v: e.v, at, pan: panOf(e.x, e.z), key: 'p' + e.a + ':' + Math.round(e.x) + ':' + Math.round(e.z), tune: 1 }); }
    else if (e.k === 'wall') { if (e.v >= 8) knocks.push({ name: 'wall', v: e.v * 0.8, at, pan: panOf(e.x, e.z), key: 'w' + e.a, tune: tuneOf(e.a) }); }
    else if (e.k === 'ditch') { snd.ditch(e.v, at, panOf(e.x, e.z)); katzbild.faellt(e.x * sg(), e.z * sg()); if (!again) { dustAt(e.x, e.z); pop('Raus!', 'sad', e.x * 0.94, e.z * 0.94); } }
    else if (e.k === 'hole') { snd.hole(at); if (!again) buzz(22); }
    else if (e.k === 'katze') { katzbild.flieht(e.dx * sg(), e.dz * sg(), e.v); laut(snd, e.v < 45 ? 'miau' : 'schreck', panOf(e.x, e.z)); if (!again) { kz = null; kzWeg = kzNr(); buzz([12, 40, 12]); } }
    else if (e.k === 'rim') snd.rim(at);          // skipped across the hole: the knock on the far rim says it
  }
  w.ev.length = 0;
  snd.knocks(knocks);
}
function tick(dt, echt = dt) {                  // echt: what the clock says has passed; dt is capped, so that nothing jumps after a hitch
  wachTakt(dt); tischPruefe();
  const k = 1 - Math.exp(-dt * 12);
  if (tisch) tischTakt(k);
  cs.sx += (cs.sxT - cs.sx) * k; gleite('el', 'elT', k, dt, elMin(), elMax()); gleite('fw', 'fwT', k, dt, 0, 1);
  { const kp = 1 - Math.exp(-dt * 26), m = Math.hypot(cs.pxT, cs.pzT), fM = Math.max(cs.fw, cs.fwT), lim = panMax(fM * fM * (3 - 2 * fM)) + 4;
    if (m > lim) { cs.pxT *= lim / m; cs.pzT *= lim / m; }       // sitting back up brings a far look back with it
    cs.px += (cs.pxT - cs.px) * kp; cs.pz += (cs.pzT - cs.pz) * kp; }      // the shift follows the fingers closely
  beugeTakt(dt);
  const now = performance.now();
  for (const t of timers.slice()) {              // a copy: what a timer starts may clear the list or add to it
    t.t -= dt;
    if (t.t <= 0 && timers.includes(t)) { timers.splice(timers.indexOf(t), 1); t.fn(); }
  }
  { const a = M ? M.steine[0] : settings.stein, b = M ? M.steine[1] : zweitStein(); if (a !== liegen[0] || b !== liegen[1]) legeAuf(a, b); }
  if (replay) stepReplay(dt);
  replayUi(now);
  if (G.phase === 'moving') {                 // the physics runs in real time, on a slow phone too: no slow motion, no freeze, no camera effects
    const auf = Math.min(G.rueck || 0, dt * 0.6), T = Math.min(0.16, (G.movingT ? echt : dt) + auf);      // auf: catching up with the other phone (net.alter)
    G.rueck -= auf;
    K.advance(world, T);
    drainEvents(T);
    G.movingT += T;
    let sum = 0, spin = false;
    for (const d of world.discs) {
      if (d.st !== BOARD) continue;
      const sp = Math.hypot(d.vx, d.vz);
      sum += sp;
      if (Math.abs(d.w) > 1.5) spin = true;
    }
    snd.slide(clamp(sum / 400, 0, 1) * 0.05, sum);
    /* Two discs in line with the middle can wedge each other in the ditch and tremble there for ever. What lies in the ditch no longer counts: if nothing else has moved for a while, it is stopped. */
    if (world.discs.some((d) => d.st !== DITCH && (d.vx || d.vz || d.w))) G.klemmT = 0; else if ((G.klemmT += T) > 1.5) for (const d of world.discs) d.vx = d.vz = d.w = 0;
    if (G.movingT > 18) for (const d of world.discs) { d.vx = d.vz = 0; d.w = 0; }
    if (K.atRest(world) && !spin && G.movingT > 0.35) settle();
  }
  if (ptr.mode === 'stroke' && ptr.pass && performance.now() - ptr.pass.wall > PEAK_WAIT + 30) strike();      // the finger stopped dead after the disc
  if (T) tutPoll();
  net.tick(dt); ki.takt(dt); katzeTakt(dt); brettTakt();
  snd.ambient(dt);
  const fl = 0.86 + 0.1 * Math.sin(now / 90) + 0.07 * Math.sin(now / 37) + 0.05 * Math.sin(now / 13);
  candleLight.intensity = 900 * fl;
  haloMat.opacity = 0.2 * fl; ofen.uFl.value = fl; stube.takt(now / 1000, fl);
  for (let i = 0; i < flames.length; i++) flames[i].scale.set(3.6 * (0.9 + 0.15 * fl), 7 * (fl + 0.05 * Math.sin(now / 110 + i * 2)), 1);
  placeCamera();
  if (window.__auftritt) window.__auftritt.takt(dt);      // both figures on stage, before and after a match (auftritt.js)
  if (window.__menue) window.__menue.takt(dt);            // the table as a menu (stubenmenue.js)
  if (window.__zettel) window.__zettel.takt(dt);          // the score sheet on the table (zettel.js)
  if (window.__tisch) window.__tisch.takt();               // the score sheets at both ends of the table (tisch.js)
  syncMeshes(dt);
  for (const l of labels) placeLabel(l);
}
/* Split screen: which part of the picture belongs to whom (as parts of the whole, from the bottom left), and how to set the scene for it.
   The player whose turn it is comes last: the camera then stays with them. */
const haelften = { liste: () => [1 - TI.seite, TI.seite], teil: (s) => ({ 0: [0, 0, 1, 0.5], 90: [0, 0, 0.5, 1], 180: [0, 0.5, 1, 0.5], 270: [0.5, 0, 0.5, 1] })[drehung(s)],
  stell(s) { tischPose(s === TI.seite ? cs : TI.ander, s); if (window.__sitz) window.__sitz.fuerBlick(s); schattenFuer(s); } };
/* Each half shows only the figure across from its player, so each has a shadow picture of its own: otherwise the arm of a figure nobody sees there would still throw its shadow. */
const schattenBild = [null, null], schattenAlt = [true, true]; let schattenSeite = 0;
function schattenFuer(s) { const q = lamp.shadow; if (s !== schattenSeite) { schattenBild[schattenSeite] = q.map; schattenSeite = s; q.map = schattenBild[s]; } if (schattenAlt[s] || !q.map) { schattenAlt[s] = false; renderer.shadowMap.needsUpdate = true; } }
let frameDt = 0.016, lastT = 0;
function render() {
  if (replay) schattenNeu();
  cam.updateMatrixWorld(); if (stube.sicht(cam, geteilt)) shadowFrames = Math.max(shadowFrames, 1);      // other decorations came into the picture
  seitSchatten++;
  if (shadowFrames > 0 || (figurSoll && seitSchatten >= figurSoll)) { if (shadowFrames > 0) shadowFrames--; figurSoll = seitSchatten = 0; if (geteilt) schattenAlt.fill(true); else renderer.shadowMap.needsUpdate = true; }
  seite();
  for (let i = 0; i < (window.__laden ? 8 : 3); i++) ofen.schritt();      // behind the loading screen (index.html) nobody sees it stutter
  stube.pxH.value = view.H * DPR / 2 * cam.projectionMatrix.elements[5];
  if (!window.__auftritt || !window.__auftritt.voll()) nach.zeichne(scene, cam, frameDt, replay ? replay.ms.map((q) => q[1]) : meshes.values(), geteilt ? haelften : null); if (window.__sitz) window.__sitz.eigen.zeichne(); drawFx(frameDt);
}
/* Steps for phones that are too slow, best first: [dots per point, effects, four samples per pixel] (tempo and stufe in optik.js). Ambient occlusion goes
   first, it costs much and is missed least; a soft picture is what people notice. Every step must save a good deal, or tempo takes it for useless. */
function setDpr(v) { DPR = nach.dicht = v; }
const LEITER = [[2, 3, 1], [1.75, 2, 1], [1.5, 2, 1], [1.25, 1, 1], [1.25, 0, 0], [1, 0, 0]].map(([d, q, g]) => [Math.min(d, DPR), q, g]).filter(([d, q, g], i, l) => !i || d !== l[i - 1][0] || q !== l[i - 1][1] || g !== l[i - 1][2]);
/* The rung this phone settled on, kept for the next start: otherwise every game would begin with half a minute of stuttering. Another
   window size (tablet, turned) or another set of rungs is looked at afresh. */
const STUFE = 'crokinole.bildstufe', stufeKey = () => 'b' + LEITER.length + ':' + Math.max(innerWidth, innerHeight) + 'x' + Math.min(innerWidth, innerHeight);
const stufeAlt = (() => { try { const [k, i] = JSON.parse(localStorage.getItem(STUFE)); return k === stufeKey() && Number.isInteger(i) && i >= 0 && i < LEITER.length ? i : -1; } catch (e) { return -1; } })(); let stufeDa = stufeAlt;
const pace = tempo(LEITER, ([d, q, g]) => { nach.stufe = q; nach.glatt = !!g; setDpr(d); }, () => G.phase !== 'moving' && !replay, stufeAlt, (i) => { if (i === stufeDa || settings.grafik !== 'auto') return; stufeDa = i; try { localStorage.setItem(STUFE, JSON.stringify([stufeKey(), i])); } catch (e) { /* found again next time */ } });
function watchPace(raw) {
  if (window.__laden || settings.spar || raw > 0.25 || !ofen.fertig() || (window.__sitz && window.__sitz.eigen.laeuft())) return;      // thirty pictures a second are wanted, the page was in the background, the light is still being worked out, or for two seconds there is a second figure to draw
  pace.miss(raw);
}
/* What one chooses under „Mehr“, „Grafik“, kept on this device only. Automatic: every rung of the ladder. „Schön“ stays on the best even if
   it stutters, „Flüssig“ begins at the coarser picture, still with the lens, and may go down from there but not up. */
const GRAFIK = { auto: ['Automatisch', 'So schön, wie dieses Gerät es flüssig schafft.'], schoen: ['Schön', 'Immer das volle Bild, auch wenn es einmal ruckelt.'], fluessig: ['Flüssig', 'Gröberes Bild, dafür schneller und kühler.'] };
const SPARSTUFE = LEITER.reduce((a, [, q], i) => (q === 2 ? i : a), 0);      // the coarsest rung that still has the lens
function grafikAn() {
  const g = settings.grafik; nach.linse = settings.linse; nach.glanz = settings.glanz;
  pace.grenzen(g === 'fluessig' ? SPARSTUFE : 0, g === 'schoen' ? 0 : LEITER.length - 1);
}
function grafikUi() {
  for (const b of $('mGrafArt').children) b.setAttribute('aria-pressed', String(b.dataset.g === settings.grafik));
  for (const b of document.querySelectorAll('[data-gs]')) b.setAttribute('aria-checked', String(settings[b.dataset.gs]));
  $('mGrafSatz').textContent = GRAFIK[settings.grafik][1]; $('mGrafik').textContent = 'Grafik: ' + GRAFIK[settings.grafik][0]; bildZeile();
}
function grafikWahl(k, v) { settings[k] = v; saveSettings(); snd.ui(); if (k === 'spar') pace.neu(); else grafikAn(); grafikUi(); }
for (const b of $('mGrafArt').children) b.addEventListener('click', () => { if (b.dataset.g !== settings.grafik) grafikWahl('grafik', b.dataset.g); });
for (const b of document.querySelectorAll('[data-gs]')) b.addEventListener('click', () => grafikWahl(b.dataset.gs, !settings[b.dataset.gs]));
click('mGrafik', () => { grafikUi(); menuBlatt('grafik'); });
/* One quiet line under „Grafik“: what this phone shows, so that two phones can be compared. */
function bildZeile() {
  const t = pace.stand(), z = nach.zustand(), q = nach.ok() ? nach.stufe : -1;
  $('mBild').textContent = `Grafik: Stufe ${t.von - t.i} von ${t.von}${settings.spar ? ', 30 Bilder/s' : t.bilder ? ', ' + t.bilder + ' Bilder/s' : ''}, Unschärfe ${q > 1 && nach.linse && z.tiefe ? 'an' : 'aus'} (${[q, z.tiefe, z.glatt ? 4 : 0, DPR.toFixed(2), SCHIRM.toFixed(2)].join('/')})`;
}
/* A step that fails is reported and left out; the next picture comes all the same. (One error used to stop the game for good.) */
let fehler = 0;
function sicher(fn, a) { try { fn(a); } catch (e) { if (fehler++ < 20) console.error(e); } }
const figurSchritt = (now) => { if (window.__sitz) window.__sitz.schritt(now); };
/* Screens with 120 or 144 pictures a second would make the phone draw everything twice for no visible gain, warm and
   thirsty: there every second one is left out (90 stays 90). Untouched for a while with all discs at rest, 30 will do. */
const BILD_MIN = 10.5, BILD_RUHE = 30;
const ruht = (now) => now - regung > RUHIG && G.phase !== 'moving' && !replay && shadowFrames === 0 && katzbild.art() === 'weg';      // the cat would jerk at 30
function frame(now) {
  requestAnimationFrame(frame);
  const ruhe = ruht(now);
  if (now - lastT < (ruhe || settings.spar ? BILD_RUHE : BILD_MIN)) return;
  const raw = (now - lastT) / 1000 || 0.016, dt = Math.min(0.05, raw);
  lastT = now; frameDt = dt; if (!ruhe) watchPace(raw);
  sicher(() => tick(dt, Math.max(dt, Math.min(0.16, raw)))); sicher(figurSchritt, now); sicher(Ruf.takt);
  if (!glWeg && uebersetzt && window.__laden !== 'schuss') sicher(render);
}
/* The phone may take the graphics memory away from a page in the background. The library sets itself up again afterwards;
   what was drawn once and kept (light on the table, mirror pictures) has to be worked out anew here. If nothing comes
   back, the page starts afresh; the match is noted and goes on. */
let glWeg = false, glT = 0;
gl.addEventListener('webglcontextlost', () => { glWeg = true; glWarte(); });
gl.addEventListener('webglcontextrestored', () => { glWeg = false; clearTimeout(glT); setTimeout(() => { nach.neu(); lichtNeu(); shadowFrames = 30; pace.neu(); }, 0); });
function glWarte() {
  clearTimeout(glT);
  glT = setTimeout(() => {
    if (!glWeg || document.hidden) return;
    try { if (Date.now() - (+sessionStorage.getItem('crokinole.neu') || 0) < 60000) return; sessionStorage.setItem('crokinole.neu', Date.now()); } catch (e) { return; }
    location.reload();
  }, 4000);
}
document.addEventListener('visibilitychange', () => { if (glWeg && !document.hidden) glWarte(); });
/* Before the first picture the graphics chip has to translate some sixty shaders. One after the other, as the pictures ask for them, that stops
   everything for seconds; ordered all at once, it does several at a time and the page stays awake meanwhile. */
let uebersetzt = true;
function uebersetze() {
  if (TEST) return;
  uebersetzt = false; gl.style.opacity = '0'; const ab = performance.now(), los = () => { uebersetzt = true; gl.style.opacity = ''; pace.neu(); };
  const warte = () => {                          // every light and the figure have to be there: one lamp more, and all of it would have to be translated again
    if (document.readyState === 'loading' || (performance.now() - ab < 2500 && !(window.__sitz && window.__sitz.aktuell()))) { setTimeout(warte, 30); return; }
    try { placeCamera(); seite(); Promise.race([nach.uebersetze(scene, cam), new Promise((ok) => setTimeout(ok, 8000))]).then(los, los); } catch (e) { los(); }
  };
  warte();
}
function start() {
  grafikAn(); grafikUi(); layout(); setSoundIcon(); setFullIcon(); hud(); setMode('view');
  if (window.__frisch) saveSettings();
  rooms.load(); net.connect(); resumeUi();
  if (TEST && !window.__CROK_MENU) startSolo();           // tests of the flick itself skip the menu
  setTimeout(() => snd.prepare(), 400);            // compute the sounds before the first touch needs them
  uebersetze();
  if (!TEST) requestAnimationFrame((t) => { lastT = t; frame(t); });
}
const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(start); else start();

window.__szene = { startklar: () => uebersetzt && !glWeg && ofen.fertig(), placeCamera, los: (k) => LOS[k](), partner: () => (net.link && rooms.list[0] ? { name: nameRein(rooms.list[0].name) || 'Mitspieler', fig: rooms.list[0].fig } : null), BRETTER, legeBrett, THREE, scene, cam, renderer, stube, nach, pace, ofen, TABLE_Y, RAIL_TOP, R_OUT, discGeo, discMat, shadowGeo, shadowMat, G, cs, view, M: () => M, world: () => world, dirty: () => { shadowFrames = 20; }, figurRegt: (n) => { figurSoll = figurSoll ? Math.min(figurSoll, n) : n; },
  sg, C, settings, saveSettings, farben: discHud, STEINE, steinMat, replay: () => replay,
  tisch: () => tisch, geteilt: () => geteilt, teile(an) { if (!M || !M.tisch) return; M.geteilt = an; if (M.phase === 'play' && G.phase !== 'moving') lokal.merke(); tischPruefe(); }, vonSeite, tischLuft, platz, drehung, TI, setMode, ptr, askReplay, canReplay, tischOk, lobbyUi, EMO, EMO_NAME, EMO_PAUSE, UMZCH, snd, buzz, keepAwake,
  katze: { da: () => !!kz && !kz.p && !replay, streichle: (s) => streichle(false, s), hoert: (s) => katzbild.hoert(katzeSieht(s)), bild: () => katzbild }, K, Modi, ansage: { banner, toast, cue }, net, toScreen, resetView, nameOf, lokalName, seat: () => seat, hist: () => hist,
  kopf: () => headPose(cs.sx, cs.el, cs.fw, cs.fx, cs.fz, cs.px, cs.pz), heimKopf: () => headPose(SX0, EL_HOME, FW0, 0, 0),
  heim: (c) => { c.copy(cam, false); c.fov = view.fov; const p = headPose(SX0, EL_HOME, FW0, 0, 0); c.position.set(p[0], p[1], p[2]); c.lookAt(p[3], 0, p[4]); c.setViewOffset(view.W, view.H, 0, -view.shift, view.W, view.H); c.updateMatrixWorld(true); } };      // for the figure opposite
if (TEST) window.__crok = { brett: () => [brettDa, brettSoll()], TI, G, K, C, cs, view, settings, tick, render, toScreen, toBoard, discPx, ptr, setMode, world: () => world, launch, placeCamera, flickVector, snd, DISC_MAX, net, M: () => M, seat: () => seat, packState, validState, startLocal, startKi, ki, startSolo, nextRound, startTutorial, T: () => T, addMesh, scoreHud, panBy, replay: () => replay, lastShot: () => lastShot, askReplay, kz: () => kz, katzeStell, streichle, katzeGetippt, katzbild, haeufig, kzTat: () => kzTat, kzDenk: () => kzDenk, denkt, steinRutscht, strikeSpeed, pxPerCm, PX_PER_CM, hist: () => hist, showHist, finishRound, showRound };
click('btnSens', () => { $('sensPanel').hidden = !$('sensPanel').hidden; });
