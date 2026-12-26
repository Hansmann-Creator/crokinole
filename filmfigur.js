/* Die neuen Figuren im Stil eines Animationsfilms (bisher Hannes) und als handgebaute Puppe (Fips, der alte Seebär).
   Fell, Stoff, Haut und das weiche Licht sind vorab in der Werkstatt gerechnet und liegen als Bild auf einem kleinen Netz: von vorn und aus zwei
   Winkeln seitlich, je Punkt nach Blickrichtung gemischt. Jede Figur ist EIN Netz mit einem Skelett und EINEM Bild, also ein einziger Zeichenaufruf ohne
   Lichtberechnung. Das ist viel leichter als die Fellschalen der älteren Figuren.
   Wo Daten für Haarbüschel dabei sind (karten), steht am Umriss echtes Fell: schmale Streifen mit gezeichneten Haaren, immer zum Betrachter gedreht. Sie
   erscheinen nur dort, wo die Fläche vom Betrachter wegkippt, der Rest steckt schon im Bild. Das ist ein zweiter Zeichenaufruf.
   filmfigur(THREE, wer, farbe, daten, bild) -> { group, setMood, setGreif, setUmsehen, setFarbe, update(zeit, blick), mood, kopf, arme }. Bewegung: bewegung.js, Verhalten: wesen.js und regung.js.
   Daten: film-*.js und film-*.webp, erzeugt in werkstatt/film. */
import { WESEN } from './szenen.js';
import { beiwerk } from './haende.js';
import { belebe, gelenke, MOODS, GES } from './bewegung.js';

/* Was die Figuren unterscheidet. miene: je Gesicht [Bild, wie weit der Kiefer unten ist]; haut: Schlüsselfarbe, die zur Steinfarbe wird */
const ART = {
  fuchs: {
    finger: [[-2.65, 0.82, 0.92], [-0.9, 0.86, 1.04], [0.9, 0.87, 1.08], [2.65, 0.82, 0.98]], glied: [3, 2.1, 1.7], daumen: [3, -0.6, 2, 1.25, [2.7, 2.1, 1.5]],
    mund: [-0.6, 1.5, 0.5, -2.7], zunge: 1.1, kiefer: { zielt: 0, jubelt: 1.7, autsch: 0.6, staunt: 1.45, weint: 0.75, mault: 0 }, stoff: { key: [-1, 0, 1], von: 0.0, bis: 0.12, hell: 0.36 }, wimper: 1, augmass: 0.8,
    lid: { ruhig: [-0.5, 0.5], jubelt: [-0.62, 0.1], winkt: [-0.55, 0.3], zielt: [-0.3, 0.26], verlegen: [-0.22, 0.3], klatscht: [-0.5, 0.05], lacht: [-0.2, -0.16], kichert: [-0.3, 0.06], staunt: [-0.7, 0.6] }, k: [1, 1.5, -4]
  }
};
/* Die sieben anderen Puppen aus werkstatt/film/p_*.py. Finger, Kiefer und Mund stehen in ihren Daten, hier nur, was man einstellen möchte. */
const PUPPE = { mund: 1.5, zunge: 1.1, stoff: { key: [-1, 0, 1], von: 0.02, bis: 0.09, hell: 0.36 }, wimper: 1, k: [1, 0, -4], lid: { ruhig: [-0.52, 0.46], jubelt: [-0.62, 0.1], winkt: [-0.56, 0.3], zielt: [-0.34, 0.26], verlegen: [-0.26, 0.3], klatscht: [-0.5, 0.05], lacht: [-0.22, -0.16], kichert: [-0.32, 0.06], staunt: [-0.7, 0.6] } };
const puppe = (o = {}) => ({ ...PUPPE, ...o, lid: { ...PUPPE.lid, ...o.lid } });
Object.assign(ART, {
  baer: puppe({ stoff: { key: [-1, 0, 1], von: 0, bis: 0.05, hell: 0.36 }, k: [1, -4, -4] }), hase: puppe({ k: [1, 0, -4], lid: { ruhig: [-0.66, 0.52], jubelt: [-0.66, 0.24], winkt: [-0.66, 0.4], zielt: [-0.5, 0.36], verlegen: [-0.42, 0.4] } }), katze: puppe({ k: [1, -3, -4] }), rentier: puppe({ k: [1, -4, -4] }), santa: puppe({ k: [1, -3, -4] }), frida: puppe({ k: [1, -3, -4] }),
  oskar: puppe({ stoff: { key: [-1, 0, 1], von: 0.02, bis: 0.09, hell: 0.5 }, k: [1.08, -9, -4], pose: {      // was mit dem breiteren Körper anders aussehen muss
    schade: (s, c, T, K) => { const a = Math.min(1, c.T * 3.3); K([s * (21 + 3 * a), 13 + 9 * a, 13], [s * 0.75, 0.3, 0.55], [-s * 0.15, -1, 0.3], [s * 0.6, -0.7, -0.4]); return 'offen'; } } })
});
export const FILM = Object.keys(ART);
const LEIHT = { kuss: 'zielt', zunge: 'staunt' };                      // dazu kommen Kussmund und Zunge als Körper (beiwerk in gesten.js)
const bytes = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
/* Gespeichert sind je Spalte nur die Unterschiede zum vorigen Punkt, bei 16 Bit erst alle hohen, dann alle niedrigen Bytes: das lädt halb so groß. */
const lies16 = (s, n, k) => { const b = bytes(s), a = new Uint16Array(n * k), h = n * k; for (let j = 0; j < k; j++) for (let i = 0, v = 0; i < n; i++) { const q = j * n + i, z = b[q] << 8 | b[h + q]; v = v + (z & 1 ? -(z + 1 >> 1) : z >> 1) & 65535; a[i * k + j] = v; } return a; };
const lies8 = (s, n, k) => { const b = bytes(s), a = new Uint8Array(n * k); for (let j = 0; j < k; j++) for (let i = 0, v = 0; i < n; i++) a[i * k + j] = v = v + b[j * n + i] & 255; return a; };

/* Das Bild ist schon fertig belichtet. Das Spiel legt aber noch seine eigene Filmkurve über alles; hier wird sie vorab herausgerechnet, damit am Ende genau das Bild herauskommt. */
const ZURUECK = `
  vec3 zurueck(vec3 k){
    k = min(mix(k / 12.92, pow((k + .055) / 1.055, vec3(2.4)), step(.04045, k)), .985);
    k = clamp(mat3(.6430382, .0592687, .0059616, .3111867, .9314364, .0639291, .0457755, .0092949, .9301093) * k, 0., .99);
    vec3 p = 1. - .983729 * k, q = .0245786 - .432951 * k, r = -(.000090537 + .238081 * k);
    k = (-q + sqrt(max(q * q - 4. * p * r, 0.))) / (2. * p);
    return clamp(mat3(1.7647410, -.1470278, -.0363368, -.6757778, 1.1602515, -.1624364, -.0889633, -.0132237, 1.1987732) * k, vec3(0.), vec3(2.6)) * .6 / uEx;
  }`;

const VERTEX = `
  attribute vec2 u0, u1, u2; attribute vec4 gew, art;
  varying vec2 vA, vB, vC; varying vec4 vG, vS; varying vec3 vO; varying vec2 vK;
  uniform float uKiefer, uAb; uniform vec3 uAuge[2]; uniform mat3 uBlick; uniform vec4 uKopf;
  #include <skinning_pars_vertex>
  void main(){
    vA = u0; vB = u1; vC = u2; vG = gew; vS = art; vec3 transformed = position; vO = vec3(0.); vK = (position.xy - uKopf.yz) / uKopf.x;
    if (art.w > .75) { vec3 m = uAuge[art.x > .5 ? 1 : 0]; transformed = m + uBlick * (position - m); vO = (transformed - m) / uKopf.w; }
    else if (art.w < .25) transformed.y -= uKiefer * art.y * uKopf.x;
    #include <skinbase_vertex>
    #include <skinning_vertex>
    gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.);
    if (skinIndex.x < uAb) gl_Position = vec4(2., 2., 2., 1.);         // nur die Arme zeigen (nurArm)
  }`;
const FRAGMENT = `
  uniform sampler2D uBild; uniform float uEx, uDeckt, uKu; uniform vec4 uM1, uM2, uZu, uZuKopf, uLid, uFeld, uAk, uOff; uniform vec2 uMg, uMk; uniform vec3 uTeam, uKey, uStoff;
  varying vec2 vA, vB, vC; varying vec4 vG, vS; varying vec3 vO; varying vec2 vK;
  ${ZURUECK}
  float bogen(float u, float e){ float b = clamp(1. - pow(abs(u - .02) / uFeld.x, 2.3), -.6, 1.); return sign(b) * pow(abs(b), e); }
  void main(){
    vec3 c;
    if (vS.w > .75) {                                                  // Augapfel: Schatten des Oberlids, fester Lichtpunkt
      c = texture2D(uBild, vA).rgb * .93; c *= mix(1., .30, smoothstep(.10, .62, vO.y)) * mix(1., .74, smoothstep(.25, .62, -vO.y)) * mix(1., .72, smoothstep(.55, .95, abs(vO.x)));
      c += vec3(1., .96, .9) * smoothstep(.115, .085, length(vO.xy - vec2(-.25, .27))) + vec3(.5, .47, .43) * smoothstep(.065, .03, length(vO.xy - vec2(.17, -.2))) + vec3(.10, .09, .08) * smoothstep(.5, .1, length((vO.xy - vec2(.1, -.42)) * vec2(1., 2.2)));
    } else if (vS.w > .25) {                                           // Lid: eine Schale über dem Auge, die Kante wandert, das Fell zieht mit
      float s = vS.x > .5 ? 1. : -1., u = (vA.x - .5) * 3., w = (vA.y - .5) * 3.; vec2 l = vS.x > .5 ? uLid.zw : uLid.xy; float o = l.x * bogen(u, .8), t = l.y * bogen(u, .8);
      if (w < o && w > t) discard; w = w >= o ? w - o : w - t;
      float e = w + uFeld.z * u, a = uFeld.y * s, x = sin(u * s) * cos(e), z = cos(u) * cos(e); vec2 k = vec2(s * uAk.x + (x * cos(a) + z * sin(a)) * uAk.w * 1.1, uAk.y + sin(e) * uAk.w * 1.1);
      c = texture2D(uBild, k * uZu.xy + uZu.zw).rgb * mix(1., .3, uFeld.w * smoothstep(.085, .03, abs(w)) * smoothstep(1.02, .8, abs(u)));      // Wimpernrand
    } else {
      vec3 w = max(vG.xyz, 0.) + 1e-4; float haar = step(.5, vG.w), m = vS.x * (uMg.x + uMg.y); w = mix(w, vec3(1., 0., 0.), m * .85);
      vec4 a = texture2D(uBild, vA), b = texture2D(uBild, vB), d = texture2D(uBild, vC);
      if (m > .002) {                                                  // anderes Gesicht: nur ein anderer Ausschnitt desselben Bildes
        vec2 p = vA * uM1.xy + uM1.zw, q = vA * uM2.xy + uM2.zw; p.y -= uKu * uM1.y * uMk.x * vS.y; q.y -= uKu * uM2.y * uMk.y * vS.y;
        vec4 g = texture2D(uBild, p) * uMg.x + texture2D(uBild, q) * uMg.y; a = mix(a, g / max(uMg.x + uMg.y, 1e-3), m);
      }
      float zu = vK.x > 0. ? uOff.y : uOff.x;
      if (zu > .01 && vS.x > .01) { float r = length(vK - vec2(sign(vK.x) * uAk.x, uAk.y)) / uAk.w; a = mix(a, texture2D(uBild, vA * uZuKopf.xy + uZuKopf.zw), zu * smoothstep(1.5, 1.1, r)); }
      vec3 al = vec3(a.a, b.a, d.a); if (haar < .5 && dot(w, al) / (w.x + w.y + w.z) < .45) discard; w *= al + .02 * haar;
      c = (w.x * a.rgb + w.y * b.rgb + w.z * d.rgb) / max(w.x + w.y + w.z, 1e-5);
      if (vS.z > .5) c = mix(c, min(uTeam * dot(c, vec3(.3, .59, .11)) / uStoff.z, .82), smoothstep(uStoff.x, uStoff.y, dot(c, uKey)));
    }
    gl_FragColor = vec4(zurueck(clamp(c, 0., 1.)), uDeckt);
  }`;

/* ---------- Haarbüschel ---------- */
const HAAR_V = `
  attribute vec3 tang, nor; attribute vec2 u0, u1, u2, ecke; attribute vec4 gew; attribute float breit;
  varying vec2 vA, vB, vC, vT; varying vec3 vG; varying float vZeig;
  uniform float uAb;
  #include <skinning_pars_vertex>
  void main(){
    vA = u0; vB = u1; vC = u2; vG = gew.xyz; vT = ecke; vec3 transformed = position, objectNormal = nor;
    #include <skinbase_vertex>
    mat4 sk = skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW; sk = bindMatrixInverse * sk * bindMatrix;
    vec4 o = modelViewMatrix * sk * vec4(transformed, 1.); vec3 n = normalize(mat3(modelViewMatrix) * mat3(sk) * objectNormal), t = normalize(mat3(modelViewMatrix) * mat3(sk) * tang), b = normalize(-o.xyz);
    float g = dot(n, b); vZeig = smoothstep(.62, .30, g) * smoothstep(-.75, -.35, g); vec3 q = cross(t, b); float l = length(q);
    float dicke = length(mat3(modelViewMatrix)[0]) * breit; o.xyz += q / max(l, .25) * dicke;
    gl_Position = projectionMatrix * o; if (vZeig < .01 || skinIndex.x < uAb) gl_Position = vec4(2., 2., 2., 1.);
  }`;
const HAAR_F = `
  uniform sampler2D uBild, uHaar; uniform float uEx; uniform vec3 uTeam, uKey, uStoff; varying vec2 vA, vB, vC, vT; varying vec3 vG; varying float vZeig;
  ${ZURUECK}
  void main(){
    vec4 h = texture2D(uHaar, vT); float d = h.a * vZeig; if (d < .02) discard;
    vec4 a = texture2D(uBild, vA), b = texture2D(uBild, vB), e = texture2D(uBild, vC); vec3 w = (max(vG, 0.) + 1e-3) * (vec3(a.a, b.a, e.a) + .02);
    vec3 c = (w.x * a.rgb + w.y * b.rgb + w.z * e.rgb) / (w.x + w.y + w.z); c = mix(c, min(uTeam * dot(c, vec3(.3, .59, .11)) / uStoff.z, .82), smoothstep(uStoff.x, uStoff.y, dot(c, uKey)));
    gl_FragColor = vec4(zurueck(clamp(c * (.62 + .62 * h.r / max(h.a, .01)), 0., 1.)), d);
  }`;
/* Die Haare selbst: ein kleines Bild, beim Laden gezeichnet. Drei Reihen (Fell, einzelne lange Haare, Wollfusseln), je acht Muster; Wurzel links, Spitze rechts. */
let haarBild = null;
function haare(THREE) {
  if (haarBild) return haarBild; const Z = 64, B = 128, c = document.createElement('canvas'); c.width = B * 4; c.height = Z * 6; const x = c.getContext('2d'); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; x.lineCap = 'round';
  for (let art = 0; art < 3; art++) for (let m = 0; m < 8; m++) {
    const X = (m % 4) * B, Y = (art * 2 + (m >> 2)) * Z; x.save(); x.beginPath(); x.rect(X, Y, B, Z); x.clip();
    for (let i = 0, n = [34, 3, 13][art]; i < n; i++) {
      const v = (r() - 0.5) * [0.62, 0.4, 0.8][art], L = B * (0.6 + 0.36 * r()) * (1 - Math.abs(v) * [0.55, 0, 0.2][art]), bieg = (r() - 0.5) * [16, 14, 44][art], zu = [0.75, 0.9, 1.05][art] * v, h = 120 + 135 * r() | 0, y0 = Y + Z / 2 + v * Z, dick = [3.1, 2.3, 1.7][art] * (0.75 + 0.5 * r()); x.strokeStyle = `rgb(${h},${h},${h})`; let px = X - 3, py = y0;
      for (let k = 1; k <= 12; k++) { const u = k / 12, qx = X - 3 + L * u, qy = Y + Z / 2 + (v + (zu - v) * u) * Z + bieg * u * u * (art === 2 ? Math.cos(u * 2.4) : 1); x.lineWidth = Math.max(0.5, dick * (1 - u * 0.82)); x.beginPath(); x.moveTo(px, py); x.lineTo(qx, qy); x.stroke(); px = qx; py = qy; }
    }
    x.restore();
  }
  const t = haarBild = new THREE.CanvasTexture(c); t.flipY = false; t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t;
}
/* Aus jedem Leithaar (drei Orte) wird ein Streifen aus sechs Punkten und vier Dreiecken. */
function bueschel(THREE, K, u, skelett) {
  const n = K.n, roh = (s, W = Uint8Array) => new W(bytes(s).buffer), P = roh(K.p, Uint16Array), N = roh(K.nor), b = roh(K.b), A = roh(K.art), U = roh(K.u, Uint16Array), G = roh(K.g), SI = roh(K.si), SW = roh(K.sw), g = new THREE.BufferGeometry(), m = n * 6;
  const o = { position: new Float32Array(m * 3), tang: new Float32Array(m * 3), nor: new Float32Array(m * 3), ecke: new Float32Array(m * 2), breit: new Float32Array(m), u: [0, 1, 2].map(() => new Uint16Array(m * 2)), gew: new Uint8Array(m * 4), si: new Uint8Array(m * 4), sw: new Uint8Array(m * 4) }, I = new Uint16Array(n * 12), q = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 9; j++) q[j] = K.lo[j % 3] + P[j * n + i] / 65535 * (K.hi[j % 3] - K.lo[j % 3]);
    const a = A[i], k = (i * 5) % 8, X = (k % 4) / 4, Y = (a * 2 + (k >> 2)) / 6, br = b[i] / 255 * 2;
    for (let j = 0; j < 6; j++) {
      const v = i * 6 + j, r = j >> 1, s = j & 1 ? 1 : -1;
      for (let e = 0; e < 3; e++) { o.position[v * 3 + e] = q[r * 3 + e]; o.tang[v * 3 + e] = q[(r < 2 ? r + 1 : 2) * 3 + e] - q[(r ? r - 1 : 0) * 3 + e]; o.nor[v * 3 + e] = N[e * n + i] / 127.5 - 1; o.u[e][v * 2] = U[e * 2 * n + i]; o.u[e][v * 2 + 1] = U[(e * 2 + 1) * n + i]; o.gew[v * 4 + e] = G[e * n + i]; }
      for (let e = 0; e < 4; e++) { o.si[v * 4 + e] = SI[e * n + i]; o.sw[v * 4 + e] = SW[e * n + i]; }
      o.breit[v] = s * br; o.ecke[v * 2] = X + (0.012 + r * 0.488) / 4; o.ecke[v * 2 + 1] = Y + (0.5 + s * 0.48) / 6;
    }
    I.set([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4].map((e) => i * 6 + e), i * 12);
  }
  const att = (name, a, k, norm) => g.setAttribute(name, new THREE.BufferAttribute(a, k, norm)); att('position', o.position, 3); att('tang', o.tang, 3); att('nor', o.nor, 3); att('ecke', o.ecke, 2); att('breit', o.breit, 1); o.u.forEach((a, i) => att('u' + i, a, 2, true)); att('gew', o.gew, 4, true); att('skinIndex', o.si, 4); att('skinWeight', o.sw, 4, true); g.setIndex(new THREE.BufferAttribute(I, 1));
  const stoff = new THREE.ShaderMaterial({ uniforms: u, vertexShader: HAAR_V, fragmentShader: HAAR_F, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  const netz = new THREE.SkinnedMesh(g, stoff); netz.bindMode = 'attached'; netz.skeleton = skelett; netz.frustumCulled = false; netz.renderOrder = 2;
  /* Wie dicht: auf der besten Bildstufe alles, darunter weniger. Am Tisch bleibt das Alpha leer, freigestellt zählt es (optik.js, eigen.js). */
  netz.onBeforeRender = () => { const s = window.__szene && window.__szene.nach ? window.__szene.nach.stufe : 3; g.setDrawRange(0, Math.floor(n * (s > 2 ? 1 : s > 1 ? 0.7 : 0.45)) * 12); stoff.blendSrcAlpha = u.uDeckt.value > 0.5 ? THREE.OneFactor : THREE.ZeroFactor; };
  return netz;
}

export function filmfigur(THREE, wer, farbe, M, bild) {
  const BAU = M.bau, A = BAU.finger ? { ...ART[wer], finger: BAU.finger, glied: BAU.glied, daumen: BAU.daumen, kiefer: M.kiefer, mund: [M.mund[0], ART[wer].mund, 0.5, M.mund[1]] } : ART[wer], AM = A.augmass || 1, V = (x, y, z) => new THREE.Vector3(x, y, z), T4 = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), W0 = WESEN[wer], S = window.__szene;
  const group = new THREE.Group(), wurzel = new THREE.Group(); group.add(wurzel);

  /* ---------- Skelett: Wirbel, Hals, Kopf, Ohren, Schwanz, Arme, Hände, in der Reihenfolge der Daten ---------- */
  const alle = [], ruhe = [], dazu = (b, inv) => { alle.push(b); ruhe.push(inv); return b; };
  const reihe = (eltern, orte, von = [0, 0, 0]) => { const L = []; orte.forEach((p, i) => { const a = i ? orte[i - 1] : von, b = new THREE.Bone(); b.position.set(p[0] - a[0], p[1] - a[1], p[2] - a[2]); (i ? L[i - 1] : eltern).add(b); L.push(dazu(b, T4(-p[0], -p[1], -p[2]))); }); return L; };
  const orte = [...BAU.wirbel, ...BAU.hals], knochen = reihe(wurzel, orte), KP = BAU.kopf, kopf = reihe(knochen[knochen.length - 1], [KP], orte[orte.length - 1])[0], ketten = [];
  BAU.ohr.forEach((o, i) => ketten.push({ art: 'ohr', s: i ? 1 : -1, kn: reihe(kopf, o, KP), g: kopf }));
  if (BAU.schwanz.length) ketten.push({ art: 'schwanz', s: 1, kn: reihe(knochen[0], BAU.schwanz, orte[0]), g: knochen[0] });
  const armAb = alle.length, [L1, L2] = BAU.L, HK = BAU.hand, glieder = [-1, 1].map(() => { const a = new THREE.Bone(), b = new THREE.Bone(); group.add(a, b); dazu(a, T4(0, 0, 0)); dazu(b, T4(0, -L1, 0)); return [a, b]; });
  const F4 = [0, 1, 2, 3].map((i) => A.finger[i] || [[-2.8, 1.1, 0.86], [-1, 1.1, 1], [1, 1.1, 1], [2.8, 1.1, 0.9]][i]);
  const haende = [-1, 1].map((seite) => {                              // s: auf welcher Seite der Daumen sitzt
    const s = -seite, m = dazu(new THREE.Bone(), T4(0, 0, 0)), finger = []; m.scale.setScalar(HK); group.add(m);
    const kette = (x, y, z, L, dreh) => { const f = []; let e = m, off = V(x, y, z), w = V(0, 0, 0), l = 0; for (const q of L) { const b = new THREE.Bone(); b.position.copy(off); e.add(b); w = w.clone().add(off); dazu(b, dreh ? new THREE.Matrix4().makeRotationY(s * 0.85).setPosition(x + Math.sin(s * 0.85) * l, y, z + Math.cos(0.85) * l).invert() : T4(-w.x, -w.y, -w.z)); f.push(b); e = b; off = V(0, 0, q); l += q; } finger.push(f); };
    F4.forEach(([x, , l]) => kette(s * x, 0.1, 5.7, A.glied.map((q) => q * l))); { const [x, y, z, , L] = A.daumen; kette(s * x, y, z, L, true); }
    return { m, ...gelenke(THREE, finger, s, F4, A.glied, HK, A.daumen) };
  });

  /* ---------- das eine Netz ---------- */
  const g = new THREE.BufferGeometry(), q = lies16(M.p, M.n, 3), T = lies16(M.t, M.nt, 3), P = new Float32Array(M.n * 3); for (let i = 0; i < T.length; i += 3) { T[i + 1] += T[i]; T[i + 2] += T[i]; }
  for (let i = 0; i < P.length; i++) P[i] = M.lo[i % 3] + q[i] / 65535 * (M.hi[i % 3] - M.lo[i % 3]);
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(T, 1));
  for (const k of ['u0', 'u1', 'u2']) g.setAttribute(k, new THREE.BufferAttribute(lies16(M[k], M.n, 2), 2, true));
  g.setAttribute('gew', new THREE.BufferAttribute(lies8(M.g, M.n, 4), 4, true)); g.setAttribute('art', new THREE.BufferAttribute(lies8(M.s, M.n, 4), 4, true));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(lies8(M.si, M.n, 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(lies8(M.sw, M.n, 4), 4, true));
  const E = M.auge, v4 = (a) => new THREE.Vector4(...a), u = {
    uBild: { value: bild }, uEx: { value: 1.1 }, uDeckt: { value: 0 }, uKiefer: { value: 0 }, uAb: { value: -1 }, uAuge: { value: E.m.map((p) => V(...p)) }, uBlick: { value: new THREE.Matrix3() }, uKopf: { value: new THREE.Vector4(M.fk[0], M.fk[1], M.fk[2], E.r) }, uKu: { value: M.ku },
    uM1: { value: v4([1, 1, 0, 0]) }, uM2: { value: v4([1, 1, 0, 0]) }, uMg: { value: new THREE.Vector2() }, uMk: { value: new THREE.Vector2() }, uZu: { value: v4(M.zu) }, uZuKopf: { value: v4(M.zukopf) }, uLid: { value: v4([1, -1, 1, -1]) }, uOff: { value: v4([0, 0, 0, 0]) }, uFeld: { value: v4([E.breit, E.kipp, E.neig, A.wimper || 0]) }, uAk: { value: v4(E.k) },
    uTeam: { value: V(1, 1, 1) }, uKey: { value: V(...A.stoff.key) }, uStoff: { value: V(A.stoff.von, A.stoff.bis, A.stoff.hell) }
  };
  const stoff = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide, blending: THREE.NoBlending }); stoff.userData.film = u.uDeckt;      // Alpha 0 im Zwischenbild: siehe optik.js; eigen.js stellt es um
  const netz = new THREE.SkinnedMesh(g, stoff); netz.bindMode = 'attached'; netz.skeleton = new THREE.Skeleton(alle, ruhe); netz.castShadow = true; netz.frustumCulled = false; group.add(netz);
  const tiefe = netz.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); tiefe.onBeforeCompile = (sh) => { sh.uniforms.uAb = u.uAb; sh.vertexShader = 'uniform float uAb;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  if (skinIndex.x < uAb) gl_Position = vec4(2., 2., 2., 1.);'); };      // auch der Schatten zeigt dann nur den Arm
  netz.onBeforeRender = (r) => { u.uEx.value = r.toneMappingExposure; };
  if (M.karten) { u.uHaar = { value: haare(THREE) }; const h = bueschel(THREE, M.karten, u, netz.skeleton); group.add(h); }

  /* ---------- Arme: Ober- und Unterarm folgen Schulter, Ellbogen und Handgelenk ---------- */
  const X = V(0, 0, 0), Y = V(0, 0, 0), Z = V(0, 0, 0), M4 = new THREE.Matrix4(), richt = (b, a, c, pol, l) => { Y.copy(c).sub(a); const d = Y.length() || 1; Y.divideScalar(d); Z.copy(pol).addScaledVector(Y, -pol.dot(Y)).normalize(); X.crossVectors(Y, Z); b.position.copy(a); b.quaternion.setFromRotationMatrix(M4.makeBasis(X, Y, Z)); b.scale.set(1, d / l, 1); };
  const arme = [-1, 1].map((s, i) => ({ s, prall: 0, hand: haende[i], stoff(a, e, h, pol) { richt(glieder[i][0], a, e, pol, L1); richt(glieder[i][1], e, h, pol, L2); glieder[i][0].scale.x = glieder[i][0].scale.z = 1 + 0.2 * this.prall; }, p: V(s * 12.5, 3.6, 13), q: new THREE.Quaternion(), pol: V(s, -0.2, -0.3), E: V(0, 0, 0) }));

  /* ---------- Gesicht: zwei Bilder werden ineinander geblendet, der Kiefer geht mit ---------- */
  const augen = [-1, 1].map((s) => ({ s, ball: { rotation: new THREE.Euler() }, gl: {}, oben: { rotation: { x: 0 }, zu: {} }, unten: { rotation: { x: 0 } }, o: -0.6, u: 0.6 }));
  const fach = [{ m: '', g: 0 }, { m: '', g: 0 }], BM = new THREE.Matrix4(); let kiefer = 0;
  function mimik(k, mood, ges, t, seit, stark = 1, mund = 0, spricht = 0) {
    ges = LEIHT[ges] || ges; const ziel = ges === 'ruhig' ? '' : ges; if (ziel && fach[0].m !== ziel && fach[1].m !== ziel) { const f = fach[0].g <= fach[1].g ? fach[0] : fach[1]; f.m = ziel; f.g = 0; (f === fach[0] ? u.uM1 : u.uM2).value.set(...M.miene[ziel]); }
    k = Math.min(1, k * 1.5); let kz = 0; fach.forEach((f, i) => { f.g += ((f.m === ziel && ziel ? stark : 0) - f.g) * k; if (f.g < 0.004) f.g = 0; const a = A.kiefer[f.m] || 0; kz += f.g * a; u.uMk.value.setComponent(i, a); u.uMg.value.setComponent(i, f.g); });
    kiefer = kz + (ges === 'jubelt' ? 0.16 * Math.sin(seit * 13) * Math.exp(-seit * 0.4) : 0); kiefer = Math.max(0, kiefer * (1 - 0.72 * spricht) + mund * Math.min(1, kz + 0.2));      // beim Reden geht der Mund zwischen den Silben fast zu
    u.uKiefer.value = kiefer;
    augen.forEach((a, i) => { const o = Math.min(E.auf[i], -a.oben.rotation.x * AM), n = Math.min(o, Math.max(-E.ab, -a.unten.rotation.x * AM)), zu = 1 - Math.min(1, Math.max(0, (o - n) / (E.auf[i] + E.ab) * 1.15)); if (i) { u.uLid.value.z = zu < 0.02 ? 9 : o; u.uLid.value.w = zu < 0.02 ? -9 : n; u.uOff.value.y = Math.min(1, zu * 2.2); } else { u.uLid.value.x = zu < 0.02 ? 9 : o; u.uLid.value.y = zu < 0.02 ? -9 : n; u.uOff.value.x = Math.min(1, zu * 2.2); } });
    u.uBlick.value.setFromMatrix4(BM.makeRotationFromEuler(augen[0].ball.rotation));
  }

  /* ---------- Tränen und Schweißperle ---------- */
  const gesicht = (x, y) => { const i = Math.max(0, Math.min(27.99, x + 14)), j = Math.max(0, Math.min(35.99, y + 16)), a = i | 0, b = j | 0, H = M.hoehe, fx = i - a, fy = j - b; return (H[b][a] * (1 - fx) + H[b][a + 1] * fx) * (1 - fy) + (H[b + 1][a] * (1 - fx) + H[b + 1][a + 1] * fx) * fy; };
  const nass = new THREE.MeshStandardMaterial({ color: '#cfeaff', roughness: 0.05, transparent: true, opacity: 0.8, envMapIntensity: 2 }), tropfG = new THREE.LatheGeometry([[0, 1.5], [0.18, 1.0], [0.55, 0.2], [0.62, -0.2], [0.42, -0.6], [0, -0.75]].map((p) => new THREE.Vector2(...p)), 12), tropfen = [], tropfe = new THREE.Group(); tropfe.position.y = (E.m[1][1] - KP[1]); kopf.add(tropfe);
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(tropfG, nass); m.visible = false; tropfe.add(m); tropfen.push(m); }
  const auf = E.m[1][1] - KP[1], flaeche = (x, y) => gesicht(x, y + auf);

  /* Schal oder Mütze in der Farbe der eigenen Steine */
  const C = new THREE.Color(); function setFarbe(c) { C.set(c).convertLinearToSRGB(); const h = 0.3 * C.r + 0.59 * C.g + 0.11 * C.b; u.uTeam.value.set(C.r, C.g, C.b).multiplyScalar(Math.min(1.15 * Math.max(0.3, Math.min(0.62, h)) ** 0.5, 0.56 / Math.max(C.r, C.g, C.b, 0.2))); }
  setFarbe(farbe);

  /* Das Verhalten ist dasselbe wie bisher, nur sitzen Schultern und Kopf etwas anders */
  const [kx, ky, kz] = A.k, pose = {}; for (const m in W0.pose) pose[m] = (s, c, T, K) => W0.pose[m](s, c, T, (p, f, r, e) => K([p[0] * kx, p[1] + ky, p[2] + kz], f, r, e));
  Object.assign(pose, A.pose);
  const wesen = Object.assign(Object.create(W0), { pose, lid: Object.assign({}, W0.lid, A.lid), eigen: null, sitz: 0 }, BAU.finger && { griff: { ...W0.griff, dick: BAU.finger[3][1] } }, A.wesen);
  const stimm = {}; for (const m of MOODS) stimm[m] = {};
  const leben = belebe(THREE, { group, wurzel, knochen, wirbel: BAU.wirbel.length, orte, kopf, arme, augen, ketten, teile: {}, stimm, tropfen, mimik, HK, L1, L2, lid: null, wesen, versatz: A.k, packt: !!BAU.finger && !W0.griff.beide, schulter: BAU.schulter, blinzel: 0.9 + wer.length * 0.37, traene: E.k[0] * M.fk[0], stirn: [9, 6], gesicht: flaeche, flaeche, beiwerk: beiwerk(THREE, { group, kopf, mund: A.mund, zunge: A.zunge, flaeche: gesicht }) });
  /* Nur die Arme, für die eigene Hand beim Handschlag (handschlag.js) */
  function nurArm(an) { u.uAb.value = an ? armAb : -1; kopf.visible = !an; }
  leben.redet = (text, i) => leben.sprich(text, W0.rede && W0.rede(i));
  return Object.assign(leben, { group, setFarbe, kopf, arme, nurArm, handmass: HK, armlang: L1 + L2 + 4.4 * HK, scheitel: M.scheitel });
}
