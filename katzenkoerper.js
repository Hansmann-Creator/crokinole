/* Der Körper der Brettkatze: ein Netz, ein Skelett, drei Zeichenaufrufe (Haut mit allem Harten, Fell, Augen) und der weiche Schatten am Boden.
   koerper().stelle(P) bringt sie in eine Haltung. P beschreibt nicht die Knochen, sondern wo Hüfte, Kopf und Pfoten sind; die Beine rechnen sich
   selbst dazu (zwei Knochen, feste Längen). Deshalb rutscht keine Pfote. Was sie tut, steht in katzenleben.js, das Netz in modell-brettkatze.js. */
import { netz, fell, anbinden } from './modell.js';

export const GROSS = 1.1;                        // Netz zu Brett
/* Mimik: lw Lidwinkel (1 grimmig, -1 flehend), ll ein Lid tiefer als das andere (skeptisch), gr Augen aufgerissen, mund Mundwinkel (1 lächelt, -1 schmollt),
   nase kräuselt sich. dehn und kd: Körper und Kopf strecken (+) oder stauchen (-) sich, das Volumen bleibt gleich; zeh spreizt die Vorderpfoten.
   Alle Werte einer Haltung im Stand. Orte in cm, Winkel in Bogenmaß; Pfoten v/h (vorn/hinten) l/r: x, y (über dem Brett), z, n (Neigung), b (0 = steht auf dem
   Brett, 1 = hängt am Körper, dann gelten die Orte relativ zum stehenden Körper). */
export const STAND = {
  hx: 0, hy: 5.5, hz: -3, nick: 0, roll: 0, hg: 0, s1: 0, s2: 0, seit: 0, dreh: 0, hp: 0,
  kn: 0.05, kw: 0, kr: 0, vor: 0,
  vlx: -1.5, vly: 0, vlz: 2.5, vln: 0, vlb: 0, vrx: 1.5, vry: 0, vrz: 2.5, vrn: 0, vrb: 0,
  hlx: -1.8, hly: 0, hlz: -2.7, hln: 0, hlb: 0, hlf: 0, hrx: 1.8, hry: 0, hrz: -2.7, hrn: 0, hrb: 0, hrf: 0,
  tb: 0.5, tk: 0.12, ts: 0, tw: 0, tz: 0, puff: 0,
  ol: 0, or: 0, od: 0, lid: 0, lu: 0, pup: 0.45, bx: 0, by: 0, maul: 0, zu: 0, bart: 0, platt: 0,
  lw: 0, ll: 0, gr: 0, mund: 0, nase: 0, dehn: 0, kd: 0, zeh: 0
};

/* Tigerstreifen, je Bildpunkt aus dem Ort im stehenden Körper; Weißes bleibt frei */
const STREIFEN = `
  float tg(float q) { return smoothstep(.15, .7, sin(q)); }
  vec3 streifen(vec3 c, vec3 p) {
    float x = abs(p.x), n = sin(p.x * 2.1 + p.y * 1.7) * sin(p.z * 1.9 - p.y * 1.3), m; vec3 q = (p - vec3(0., 9.15, 4.75)) / .86;
    if (p.y > 7.3 && p.z > 1.2) {
      float a = abs(q.x), oben = 1. - smoothstep(2.3, 3., q.y);
      m = smoothstep(.2, .7, cos(q.x * 4.6 + .25 * n)) * smoothstep(1.3, 1.6, q.y - .22 * a) * (1. - smoothstep(1.5, 1.85, a)) * smoothstep(-3.1, -1.8, q.z);
      m = max(m, tg(q.y * 4.2 + a * 1.1 + .4 * n) * smoothstep(2.1, 2.5, a) * (1. - smoothstep(1.2, 2.2, q.z)) * (1. - smoothstep(1., 1.8, q.y)));
      m = max(m, tg(q.z * 3.1 + 1. + .5 * n) * (1. - smoothstep(-1., .1, q.z)) * smoothstep(-.4, .6, q.y)) * oben;
    } else if (p.z < -4.7) m = tg(p.z * 2.9 + .4 * n);
    else {
      m = tg(p.z * 2.7 + .8 * sin(p.y * 1.05) + x * .5 + .9 * n) * smoothstep(3.7, 4.7, p.y) * smoothstep(.6, .95, x);
      m = max(m, (1. - smoothstep(.35, .62, x + .12 * n)) * smoothstep(6.2, 6.8, p.y)); m = max(m, tg(p.y * 3.4 + .6 * n + p.z * .4) * smoothstep(1.4, 2., p.y) * (1. - smoothstep(3.3, 3.9, p.y)));
    }
    return mix(c, vec3(.27, .065, .012) * (.35 + .65 * c.r / .7), .86 * m * smoothstep(.55, .8, 1. - c.b / max(c.r, .01)));
  }`;
export function koerper(THREE, D, schattenGeo, schattenMat) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), gruppe = new THREE.Group(), NR = {}, ORT = D.knochen.map((k) => k[2]), KM = D.kopf, G = D.mass; gruppe.scale.setScalar(GROSS);
  const kn = D.knochen.map(([n, e, p], i) => { const b = new THREE.Bone(), a = e < 0 ? [0, 0, 0] : ORT[e]; NR[n] = i; b.position.set(p[0] - a[0], p[1] - a[1], p[2] - a[2]); return b; }), inv = ORT.map((p) => new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]));
  D.knochen.forEach(([, e], i) => (e < 0 ? gruppe : kn[e]).add(kn[i])); const K = (n) => kn[NR[n]];
  /* zusätzliche Knochen für Lider, Zunge, Schnurrhaare, Glöckchen; was daran hängt, ist in ihrem eigenen Raum gebaut */
  const mehr = (name, eltern, x, y, z) => { const b = new THREE.Bone(), e = ORT[NR[eltern]]; b.position.set(x - e[0], y - e[1], z - e[2]); K(eltern).add(b); NR[name] = kn.length; kn.push(b); inv.push(new THREE.Matrix4()); return b; };
  const kopfOrt = (x, y, z) => [KM[0] + G * x, KM[1] + G * y, KM[2] + G * z], augen = [], lider = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Group(), e = ORT[NR.kopf], p = kopfOrt(s * 1.45, 0.35, 2.36); a.position.set(p[0] - e[0], p[1] - e[1], p[2] - e[2]); a.rotation.set(-0.05, s * 0.24, s * 0.1); a.scale.set(G * 0.93, G * 0.91, G * 0.7); K('kopf').add(a); augen.push(a);
    for (const w of ['o', 'u']) { const b = new THREE.Bone(); a.add(b); NR['lid' + w + s] = kn.length; kn.push(b); inv.push(new THREE.Matrix4()); lider.push([b, w === 'o', s]); }
  }
  const nase = mehr('nase', 'kopf', ...kopfOrt(0, -0.74, 3)), winkel = [-1, 1].map((s) => mehr('mund' + s, 'kopf', ...kopfOrt(s * 0.98, -1.5, 3)));
  const zunge = mehr('zunge', 'kiefer', ...kopfOrt(0, -1.72, 2.2)), barthaar = [-1, 1].map((s) => mehr('bart' + s, 'kopf', ...kopfOrt(s * 0.85, -1.25, 3.2))), glocke = mehr('glocke', 'hals', 0, 6.75, 5.25);

  /* ---------- Haut und alles Harte in einem Netz ---------- */
  const haut = netz(THREE, D.teile.haut, false, 0.45), P = [], N = [], F = [], S = [], SI = [], SW = [], IX = [], c = new THREE.Color();
  { const p = haut.attributes, n = p.position.count; for (let i = 0; i < n; i++) { P.push(p.position.getX(i), p.position.getY(i), p.position.getZ(i)); N.push(p.normal.getX(i), p.normal.getY(i), p.normal.getZ(i)); F.push(p.color.getX(i), p.color.getY(i), p.color.getZ(i)); S.push(0.86, 0); for (let k = 0; k < 4; k++) { SI.push(p.skinIndex.getComponent(i, k)); SW.push(p.skinWeight.getComponent(i, k)); } } for (const i of haut.index.array) IX.push(i); }
  const dazu = (g, knochen, farbe, rau = 0.6, metall = 0) => {
    const p = g.attributes.position, n = g.attributes.normal, a = P.length / 3; c.set(farbe); for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); F.push(c.r, c.g, c.b); S.push(rau, metall); SI.push(NR[knochen], 0, 0, 0); SW.push(1, 0, 0, 0); }
    if (g.index) for (const i of g.index.array) IX.push(a + i); else for (let i = 0; i < p.count; i++) IX.push(a + i);
  };
  /* vorderste Stelle der Haut am Kopf bei (x, y) */
  const vorn = (x, y) => { let z = 0; const X = KM[0] + G * x, Y = KM[1] + G * y, p = haut.attributes.position; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) - X) < 0.2 && Math.abs(p.getY(i) - Y) < 0.2) z = Math.max(z, p.getZ(i)); return z || KM[2] + G * 3; };
  { const n = new THREE.SphereGeometry(1, 14, 10), q = n.attributes.position; for (let i = 0; i < q.count; i++) if (q.getY(i) < 0) q.setX(i, q.getX(i) * (1 + 0.66 * q.getY(i))); n.computeVertexNormals(); n.scale(0.36, 0.24, 0.2); nase.position.z += vorn(0, -0.74) - (KM[2] + G * 3); n.translate(0, 0, 0.06); dazu(n, 'nase', '#d9707a', 0.34); }
  for (const s of [-1, 1]) { const n = new THREE.SphereGeometry(0.055, 6, 5); n.translate(s * 0.15, -G * 0.06, 0.22); dazu(n, 'nase', '#4a1a1c', 0.7); }
  /* Mundwinkel: kleine Bögen, die sich heben und senken */
  winkel.forEach((b, i) => { const s = i ? 1 : -1; b.position.z += vorn(s * 0.98, -1.5) - (KM[2] + G * 3); const g = new THREE.TorusGeometry(0.34, 0.032, 5, 10, 1.15); g.rotateZ(s > 0 ? -1.4 : -1.4 - 0.34 - 1.15 + 0.9); g.translate(0, 0.3, 0.05); dazu(g, 'mund' + s, '#4a1f18', 0.8); });
  { const a = kopfOrt(0, -1.05, 0), z = vorn(0, -1.2), g = new THREE.CapsuleGeometry(0.03, 0.3, 2, 6); g.translate(0, a[1] - 0.08, z - 0.01); dazu(g, 'kopf', '#5c2a22', 0.8); }
  for (const s of [-1, 1]) { const z = new THREE.ConeGeometry(0.075, 0.36, 6); z.rotateX(Math.PI); const p = kopfOrt(s * 0.42, -1.72, 3.0); z.translate(p[0], p[1] + 0.02, p[2] - 0.3); dazu(z, 'kopf', '#fffdf4', 0.25); }
  { const z = new THREE.SphereGeometry(1, 12, 8); z.scale(0.36, 0.075, 0.85); z.translate(0, 0, 0.1); dazu(z, 'zunge', '#e4727c', 0.45); }
  /* Schnurrhaare: drei Kanten, zur Spitze hin dünner */
  for (const s of [-1, 1]) for (const [y, hoch, lang] of [[0.24, 0.55, 3.5], [0.05, 0.12, 3.9], [-0.13, -0.32, 3.6], [-0.28, -0.7, 2.9]]) {
    const g = new THREE.CylinderGeometry(0.004, 0.02, 1, 3, 7, true), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const t = q.getY(i) + 0.5, a = q.getX(i), b = q.getZ(i); q.setXYZ(i, s * (t * lang), y + hoch * t + 0.35 * t * (1 - t) - 0.4 * t * t + a, -0.05 - 1.25 * t * t + b); } g.computeVertexNormals(); dazu(g, 'bart' + s, '#fffaf0', 0.4);
  }
  { const k = new THREE.TorusGeometry(1.86, 0.2, 7, 26); k.rotateX(Math.PI / 2); k.scale(1, 1.5, 1.02); k.rotateX(0.62); k.translate(0, 7.45, 3.55); dazu(k, 'hals', '#b3161c', 0.5); }
  { const g = new THREE.SphereGeometry(0.42, 14, 10); g.translate(0, -0.42, 0); dazu(g, 'glocke', '#e8b84a', 0.24, 0.95); const s = new THREE.BoxGeometry(0.5, 0.06, 0.16); s.translate(0, -0.6, 0.34); dazu(s, 'glocke', '#2c1206', 0.7); const r = new THREE.TorusGeometry(0.12, 0.035, 5, 10); dazu(r, 'glocke', '#e8b84a', 0.24, 0.95); }
  /* Ballen: rosa, zu sehen, wenn sie sich putzt oder auf dem Rücken liegt */
  for (const [k, vx, vz, gx] of [['hand', 1.5, 2.55, 1], ['ballen', 1.8, -2.7, 0.95]]) for (const [s, L] of [[-1, 'L'], [1, 'R']]) for (const [x, z, r] of [[0, -0.12, 0.42], [-0.46, 0.5, 0.2], [0, 0.68, 0.21], [0.46, 0.5, 0.2]]) { const b = new THREE.SphereGeometry(1, 8, 5); b.scale(r * gx, 0.1, r * 0.85); b.translate(s * vx + x, 0.06, vz + z); dazu(b, k + L, '#e58f93', 0.6); }
  /* Lider: halbe Schalen um den Augapfel, mit dunklem Rand */
  for (const [, oben, s] of lider) { const n = 'lid' + (oben ? 'o' : 'u') + s, h = new THREE.SphereGeometry(1.07, 16, 6, 0, 6.2832, 0, Math.PI / 2); if (!oben) h.rotateX(Math.PI); dazu(h, n, oben ? '#dc9a5e' : '#ecd3b0', 0.85); const r = new THREE.TorusGeometry(1.07, 0.075, 5, 22).rotateX(Math.PI / 2); dazu(r, n, '#2a1208', 0.55); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(F, 3)); g.setAttribute('stoff', new THREE.Float32BufferAttribute(S, 2)); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); g.setIndex(IX);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });      // Rauheit und Metall stehen je Punkt in „stoff“
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 stoff; varying vec2 vSt; varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vSt = stoff; vO = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSt; varying vec3 vO;' + STREIFEN).replace('#include <color_fragment>', '#include <color_fragment>\n if (vSt.x > .855 && vSt.y < .01) diffuseColor.rgb = streifen(diffuseColor.rgb, vO);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSt.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSt.y;');
  };
  const haar = fell(THREE, netz(THREE, D.teile.fell, false, 0.45), { lagen: 6, laenge: 0.62, dichte: 14, kamm: 1.05, glanz: 0.4, tiefe: 0.66 }), wieFell = haar.material.onBeforeCompile, schl = haar.material.customProgramCacheKey();
  haar.material.onBeforeCompile = (s, r) => { wieFell(s, r); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + STREIFEN).replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = streifen(diffuseColor.rgb, vB);'); }; haar.material.customProgramCacheKey = () => schl + 'katze';
  const skel = new THREE.Skeleton(kn, inv), m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; const leib = anbinden(THREE, m, skel, gruppe), pelz = anbinden(THREE, haar, skel, gruppe);

  /* ---------- Augen ----------
     Die Pupille ist gemalt: Spalt in Ruhe, rund bei Aufregung. Der Blick verschiebt das Bild auf der Kugel. */
  const lw = document.createElement('canvas'); lw.width = lw.height = 128; const lc = lw.getContext('2d'), bild = new THREE.CanvasTexture(lw); bild.colorSpace = THREE.SRGBColorSpace; let gemalt = -1;
  const iris = (() => {
    const l = document.createElement('canvas'); l.width = l.height = 128; const x = l.getContext('2d'); x.fillStyle = '#2a1206'; x.fillRect(0, 0, 128, 128); const v = x.createRadialGradient(64, 72, 8, 64, 64, 59); v.addColorStop(0, '#f3e07a'); v.addColorStop(0.45, '#b9c84a'); v.addColorStop(0.82, '#6d9433'); v.addColorStop(1, '#2b3d10'); x.fillStyle = v; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill();
    for (let i = 0; i < 90; i++) { const a = i / 90 * 6.2832, r = 20 + (i * 37 % 13), e = 46 + (i * 53 % 11); x.strokeStyle = i % 3 ? 'rgba(55,80,12,.3)' : 'rgba(255,246,170,.32)'; x.lineWidth = 0.8 + (i % 4) * 0.3; x.beginPath(); x.moveTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); x.lineTo(64 + Math.cos(a) * e, 64 + Math.sin(a) * e); x.stroke(); } return l;
  })();
  function pupille(w) {
    w = Math.round(w * 12) / 12; if (w === gemalt) return; gemalt = w; lc.drawImage(iris, 0, 0); const b = 4 + 34 * w, h = 45 - 5 * w; lc.fillStyle = '#080504'; lc.beginPath(); lc.moveTo(64, 64 - h); lc.bezierCurveTo(64 + b * 1.32, 64 - h * 0.55, 64 + b * 1.32, 64 + h * 0.55, 64, 64 + h); lc.bezierCurveTo(64 - b * 1.32, 64 + h * 0.55, 64 - b * 1.32, 64 - h * 0.55, 64, 64 - h); lc.fill();
    const o = lc.createLinearGradient(0, 4, 0, 60); o.addColorStop(0, 'rgba(20,8,2,.55)'); o.addColorStop(1, 'rgba(20,8,2,0)'); lc.fillStyle = o; lc.fillRect(0, 0, 128, 62); lc.fillStyle = 'rgba(255,255,255,.95)'; lc.beginPath(); lc.ellipse(46, 41, 9, 10.5, 0.4, 0, 7); lc.fill(); lc.fillStyle = 'rgba(255,255,255,.5)'; lc.beginPath(); lc.arc(82, 86, 4.5, 0, 7); lc.fill(); bild.needsUpdate = true;
  }
  { const ku = new THREE.SphereGeometry(1, 20, 14), p = ku.attributes.position, u = ku.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 2 + 0.5, p.getY(i) / 2 + 0.5); const am = new THREE.MeshStandardMaterial({ map: bild, roughness: 0.1, metalness: 0, envMapIntensity: 1.5 }); for (const a of augen) a.add(new THREE.Mesh(ku, am)); }
  const boden = new THREE.Mesh(schattenGeo, schattenMat); boden.renderOrder = 1;

  /* ---------- Haltung ---------- */
  const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), e = new THREE.Euler(), a1 = V(), a2 = V(), a3 = V(), m1 = new THREE.Matrix4(), rest = (n) => V(...ORT[NR[n]]), qd = Q(), qe = Q();
  const eul = (q, x, y, z) => q.setFromEuler(e.set(x, y, z, 'YXZ')), R = {}; for (const n in NR) if (NR[n] < ORT.length) R[n] = rest(n);
  const HF = Q(), LE = Q(), BR = Q(), HA = Q(), KO = Q(), pH = V(), pL = V(), pB = V(), pHa = V(), pK = V();
  /* Basis aus Richtung und Seite: dreht die Ruherichtung in die neue, ohne sich zu verdrillen */
  const basis = (d, s) => { a1.copy(d).normalize(); a2.copy(s).addScaledVector(a1, -s.dot(a1)).normalize(); a3.crossVectors(a1, a2); return m1.makeBasis(a1, a2, a3); };
  const ruhe = {}; for (const s of 'LR') for (const [n, w] of [['schulter', 'ellbogen'], ['ellbogen', 'hand'], ['schenkel', 'knie'], ['knie', 'ferse'], ['ferse', 'ballen']]) ruhe[n + s] = Q().setFromRotationMatrix(basis(R[w + s].clone().sub(R[n + s]), X)).invert();
  const richte = (ziel, name, d, s) => ziel.setFromRotationMatrix(basis(d, s)).multiply(ruhe[name]);
  const lang = (a, b) => R[a].distanceTo(R[b]), beine = [];
  for (const [L, s] of [['L', 'l'], ['R', 'r']]) {
    beine.push({ v: true, s, L, k: [K('schulter' + L), K('ellbogen' + L), K('hand' + L)], an: R['schulter' + L].clone().sub(R.brust), l1: lang('schulter' + L, 'ellbogen' + L), l2: lang('ellbogen' + L, 'hand' + L), q: [Q(), Q(), Q()], fest: R['hand' + L].clone().sub(V(R['hand' + L].x, 0, 2.5)), von: R.brust });
    beine.push({ v: false, s, L, k: [K('schenkel' + L), K('knie' + L), K('ferse' + L), K('ballen' + L)], an: R['schenkel' + L].clone().sub(R.huefte), l1: lang('schenkel' + L, 'knie' + L), l2: lang('knie' + L, 'ferse' + L), l3: lang('ferse' + L, 'ballen' + L), q: [Q(), Q(), Q(), Q()], fest: R['ballen' + L].clone().sub(V(R['ballen' + L].x, 0, -2.7)), von: R.huefte });
  }
  const ziel = V(), frei = V(), schulter = V(), d = V(), pol = V(), knie = V(), seite = V(), mittel = V(), qp = Q(), rueck = V(), ferse = V(), WI = Math.atan2(1.5, 0.9);
  const lokal = (b, eltern, q) => b.quaternion.copy(qd.copy(eltern).invert()).multiply(q);
  function bein(b, P, luft) {
    const p = (b.v ? 'v' : 'h') + b.s, EQ = b.v ? BR : HF, EP = b.v ? pB : pH, body = P[p + 'b'];
    eul(qp, P[p + 'n'], 0, 0); qp.slerp(qe.copy(EQ).multiply(eul(qd, P[p + 'n'], 0, 0)), body);
    ziel.set(P[p + 'x'], P[p + 'y'], P[p + 'z']); if (body > 0) { frei.copy(ziel).sub(b.von).applyQuaternion(EQ).add(EP); ziel.lerp(frei, body); } ziel.add(d.copy(b.fest).applyQuaternion(qp));      // jetzt das Handgelenk oder der Ballen
    if (!luft && ziel.y < 0.5) ziel.y = 0.5;
    schulter.copy(b.an).applyQuaternion(EQ).add(EP); seite.copy(X).applyQuaternion(EQ);
    if (!b.v) { const w = WI + (0.1 - WI) * P[p + 'f']; rueck.set(0, Math.sin(w), -Math.cos(w)).multiplyScalar(b.l3).applyQuaternion(qp); ferse.copy(ziel).add(rueck); mittel.copy(ferse); } else mittel.copy(ziel);
    d.copy(mittel).sub(schulter); let l = d.length(); const lm = (b.l1 + b.l2) * 0.995, ln = Math.abs(b.l1 - b.l2) + 0.5; if (l > lm) { d.multiplyScalar(lm / l); l = lm; } else if (l < ln) { d.multiplyScalar(ln / Math.max(l, 1e-4)); l = ln; } mittel.copy(schulter).add(d); d.divideScalar(l);
    pol.set((b.s === 'l' ? -1 : 1) * (b.v ? 0.12 : 0.22), b.v ? -0.15 : 0.1, b.v ? -1 : 1).applyQuaternion(EQ); pol.addScaledVector(d, -pol.dot(d)).normalize();
    const c = Math.min(1, Math.max(-1, (b.l1 * b.l1 + l * l - b.l2 * b.l2) / (2 * b.l1 * l))); knie.copy(schulter).addScaledVector(d, b.l1 * c).addScaledVector(pol, b.l1 * Math.sqrt(1 - c * c));
    richte(b.q[0], (b.v ? 'schulter' : 'schenkel') + b.L, d.copy(knie).sub(schulter), seite); richte(b.q[1], (b.v ? 'ellbogen' : 'knie') + b.L, d.copy(mittel).sub(knie), seite); lokal(b.k[0], EQ, b.q[0]); lokal(b.k[1], b.q[0], b.q[1]);
    if (b.v) lokal(b.k[2], b.q[1], qp); else { richte(b.q[2], 'ferse' + b.L, d.copy(ziel).sub(ferse), seite); lokal(b.k[2], b.q[1], b.q[2]); lokal(b.k[3], b.q[2], qp); }
  }
  const WY = winkel[0].position.y;
  const schwanz = Array.from({ length: 8 }, (_, i) => K('schwanz' + i));
  /* P: Haltung (Schlüssel wie STAND); atem: -1 bis 1; zeit: für den Schwanz; luft: Sie springt gerade, die Pfoten dürfen tiefer als der Boden unter ihr */
  function stelle(P, atem, zeit, luft, N = null) {
    const sq = 1 + P.platt, dn = Math.min(0.24, Math.max(-0.2, P.dehn)); gruppe.scale.set(GROSS * (1 - dn * 0.45), GROSS * (1 + dn), GROSS * (1 - dn * 0.45)); pH.set(P.hx, P.hy * sq, P.hz); eul(HF, P.nick, P.hg, P.roll); LE.copy(HF).multiply(eul(qd, P.s1, P.seit * 0.5, P.dreh * 0.5)); BR.copy(LE).multiply(eul(qd, P.s2, P.seit * 0.5, P.dreh * 0.5));
    pL.copy(R.lende).sub(R.huefte).applyQuaternion(HF).add(pH); pB.copy(R.brust).sub(R.lende).applyQuaternion(LE).add(pL); pB.y *= sq; eul(KO, P.kn, P.kw, P.kr); HA.copy(BR).multiply(eul(qd, P.hp, 0, 0)).slerp(KO, 0.35);
    K('huefte').position.copy(pH); K('huefte').quaternion.copy(HF); lokal(K('lende'), HF, LE); lokal(K('brust'), LE, BR); lokal(K('hals'), BR, HA); lokal(K('kopf'), HA, KO);
    { const b = K('lende'), u = 1 + 0.02 * atem; b.scale.set(u, u, 1); K('brust').scale.set(1 / u, 1 / u, 1); }
    K('hals').position.copy(R.hals).sub(R.brust); K('kopf').position.copy(R.kopf).sub(R.hals); K('kopf').position.z += P.vor; { const k = Math.min(0.2, Math.max(-0.2, P.kd)); K('kopf').scale.set(1 - k * 0.5, 1 + k, 1 - k * 0.5); }
    for (const b of beine) bein(b, P, luft);
    for (const b of beine) if (b.v) b.k[2].scale.set(1 + 0.24 * P.zeh, 1 - 0.1 * P.zeh, 1 + 0.12 * P.zeh);
    /* Schwanz: Grundneigung ist waagerecht gemeint, unabhängig von der Hüfte; ts legt ihn seitlich herum, tw wippt, tz nur die Spitze */
    schwanz.forEach((b, i) => { const u = i / 7, w = P.tw * Math.sin(zeit * 2.1 - i * 0.7) * (0.05 + 0.2 * u * u), sp = i > 4 ? P.tz * (0.35 + 0.35 * Math.sin(zeit * 3.4 - i * 0.8)) : 0; const tk = N ? N[i].x : P.tk, ts = N ? N[i].y : P.ts; if (i) b.rotation.set(tk + (i > 4 ? P.tz * 0.12 : 0), ts + w + sp * 0.3, 0, 'YXZ'); else { eul(qe, P.tb, P.hg + ts * 0.6 + w, 0); lokal(b, HF, qe); } const d = i ? 1 : 1 + P.puff * 0.75; b.scale.set(d, d, 1); });
    [['ohrL', P.ol, 1], ['ohrR', P.or, -1]].forEach(([n, z, s]) => { K(n).rotation.set(-P.od * 0.7, s * (z * 0.75 + P.od * 0.7), s * (P.od * 0.62), 'YXZ'); });
    K('kiefer').rotation.x = P.maul * 0.68 - 0.05; zunge.position.set(0, (-1.72 * G + KM[1]) - ORT[NR.kiefer][1] + 0.28 * P.zu, (2.2 * G + KM[2]) - ORT[NR.kiefer][2] + 1.0 * P.zu); zunge.rotation.x = -0.1 - 0.35 * P.zu;
    for (const [b, oben, s] of lider) { const l = Math.min(1, Math.max(-0.12, P.lid + s * P.ll)), u = Math.max(P.lu, l * 0.6); b.rotation.set(oben ? -0.8 + l * 1.1 : 0.9 - u * 0.9, 0, oben ? s * (-0.16 * (1 - l) + 0.5 * P.lw * (1 - 0.6 * Math.max(0, l - 0.4))) : s * 0.12 * P.lw); }
    { const k = 1 + 0.15 * P.gr; for (const a of augen) a.scale.set(G * 0.93 * k, G * 0.91 * k, G * 0.7 * (1 + 0.06 * P.gr)); }
    nase.scale.set(1 + 0.12 * P.nase, 1 - 0.1 * P.nase, 1); nase.rotation.x = -0.25 * P.nase; winkel.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * (0.75 * P.mund - 0.1); b.position.y = WY + 0.1 * P.mund - 0.3 * P.maul; });
    bild.offset.set(Math.min(0.09, Math.max(-0.09, -P.bx * 0.09)), Math.min(0.08, Math.max(-0.08, P.by * 0.08))); pupille(Math.min(1, Math.max(0, P.pup)));
    barthaar[0].rotation.set(0, -P.bart * 0.55 + (P.bw || 0), -0.18 * P.mund); barthaar[1].rotation.set(0, P.bart * 0.55 + (P.bw || 0), 0.18 * P.mund);
  }
  /* Wo eine Hand sie berührt: Punkte auf dem Fell der stehenden Katze, jeder an seinem Knochen. ruecken: vom Scheitel bis vor den Schwanz; bauch: von der Brust abwärts */
  const rand = (z0, unten) => { let m = unten ? 1e9 : -1e9; for (const g of [haut, haar.geometry]) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < 0.5 && Math.abs(p.getZ(i) - z0) < 0.35) m = unten ? Math.min(m, p.getY(i)) : Math.max(m, p.getY(i)); } return m; };
  const stellen = (l, unten) => l.map(([n, z]) => { const y = rand(z, unten), o = ORT[NR[n]]; return { b: K(n), v: V(0, (Math.abs(y) < 50 ? y : o[1] + (unten ? -2 : 2)) - o[1], z - o[2]) }; });
  const fellort = { ruecken: stellen([['kopf', KM[2] + G * 0.9], ['kopf', KM[2] - G * 1.3], ['brust', ORT[NR.brust][2] - 0.6], ['lende', ORT[NR.lende][2] - 0.6], ['huefte', ORT[NR.huefte][2] - 1.1]]), bauch: stellen([['brust', ORT[NR.brust][2]], ['lende', ORT[NR.lende][2]]], true) };
  return { gruppe, boden, stelle, fellort, glocke, K, haut: leib, fell: pelz, dreiecke: IX.length / 3 + D.teile.fell.v * 12 };
}
