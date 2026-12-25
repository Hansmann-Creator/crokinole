/* Modellierte Teile der Figuren: entpackt die Netze aus modell-*.js (erzeugt in werkstatt/figuren) und zieht ihnen ein Fell über.
   Das Fell besteht aus mehreren hauchdünnen Schalen übereinander, aus denen Haare ausgestanzt sind; jede Schale ist eine Instanz desselben Netzes. */
const bytes = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
export function netz(THREE, d, spiegel = false, tief = 0.35) {
  const g = new THREE.BufferGeometry(), q = new Uint16Array(bytes(d.p)), nn = new Int8Array(bytes(d.n)), c8 = new Uint8Array(bytes(d.c)), t = new Uint16Array(bytes(d.t)), n = d.v, P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), K = new THREE.Color(), m = spiegel ? -1 : 1;
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) { P[i * 3 + k] = d.lo[k] + q[i * 3 + k] / 65535 * (d.hi[k] - d.lo[k]); N[i * 3 + k] = nn[i * 3 + k] / 127; }
    P[i * 3] *= m; N[i * 3] *= m;
    const ao = tief + (1 - tief) * c8[i * 4 + 3] / 255; K.setRGB(c8[i * 4] / 255, c8[i * 4 + 1] / 255, c8[i * 4 + 2] / 255, THREE.SRGBColorSpace);
    C[i * 3] = K.r * ao ** 0.8; C[i * 3 + 1] = K.g * ao; C[i * 3 + 2] = K.b * ao ** 1.1;      // in den Falten wird es wärmer, nicht nur dunkler
  }
  if (spiegel) for (let i = 0; i < t.length; i += 3) { const a = t[i]; t[i] = t[i + 1]; t[i + 1] = a; }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(t, 1));
  if (d.f) { const f = new Int8Array(bytes(d.f)), F = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) F[i] = f[i] / 127 * (i % 4 ? 1 : m); g.setAttribute('fell', new THREE.BufferAttribute(F, 4)); }
  if (d.si) { g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(bytes(d.si)), 4)); const w = new Uint8Array(bytes(d.sw)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4, true)); }
  return g;
}
/* laenge: cm bei Fellwert 1; dichte: Haare je cm; hebe: Abstand der untersten Schale zur Haut; tiefe: Helligkeit am Haaransatz; kamm: wie stark die Haare liegen */
export function fell(THREE, geo, { lagen = 10, laenge = 2.2, dichte = 2.9, kamm = 0.8, farbe = '#ffffff', glanz = 0.5, hebe = 0, tiefe = 0.66 } = {}) {
  const mat = new THREE.MeshPhysicalMaterial({ color: farbe, vertexColors: true, roughness: 0.8, sheen: glanz, sheenRoughness: 0.45, sheenColor: new THREE.Color('#ffe2c4'), alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.ZeroFactor });      // die Deckung steuert nur die Kantenglättung; Alpha 0 im Bild heißt „hier ist Fell“, siehe optik.js
  mat.userData.fell = true;
  mat.onBeforeCompile = (s) => {
    s.uniforms.uL = { value: laenge }; s.uniforms.uD = { value: dichte }; s.uniforms.uK = { value: kamm }; s.uniforms.uH = { value: hebe }; s.uniforms.uT = { value: tiefe };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 fell; uniform float uL, uK, uH; varying vec3 vB; varying float vH; varying float vF;`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n float hh = (float(gl_InstanceID) + 1.) / ${lagen.toFixed(1)}; objectNormal = normalize(objectNormal + fell.xyz * .35 * uK * hh);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vB = position; vH = hh; vF = fell.w; transformed += normal * uH * step(.1, fell.w) + (normal * (1. - .35 * uK * hh) + fell.xyz * uK * hh) * hh * uL * max(fell.w, 0.) + vec3(0., -.12, 0.) * hh * hh * uL * fell.w;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uD, uT; varying vec3 vB; varying float vH; varying float vF;
      float hs(vec3 p) { p = fract(p * .3183099 + vec3(.1, .27, .53)); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 q = vB * uD, c = floor(q), e = fract(q) - .5; e += (vec3(hs(c), hs(c + 7.1), hs(c + 3.7)) - .5) * .5; float lg = .45 + .55 * hs(c + 1.3), br = .66 * (1. - vH / lg);
      float weit = smoothstep(.4, 1.15, 1.1 * max(length(dFdx(q)), length(dFdy(q)))), w = .09 + .3 * weit, deck = vH > lg ? 0. : smoothstep(br + w, br - w, length(e));      // aus der Ferne verschmelzen die Haare
      float frei = max(0., 1. - vH); deck = mix(deck, .75 * frei * frei, weit); if (vF < .1) deck = 0.; if (!(deck >= .1)) discard; diffuseColor.a = deck;
      float tief = smoothstep(.0, .35, vF); diffuseColor.rgb *= mix(1., mix(uT, 1.14, pow(clamp(vH, 0., 1.), .7)), tief) * mix(1., .88 + .24 * hs(c + 5.9), 1. - weit);`);
  };
  mat.customProgramCacheKey = () => 'fell' + lagen;
  const m = new THREE.InstancedMesh(geo, mat, lagen), E = new THREE.Matrix4(); for (let i = 0; i < lagen; i++) m.setMatrixAt(i, E);
  m.frustumCulled = false; m.receiveShadow = true; return m;
}
/* ---------- eigene Skelette ----------
   gelenke: Orte der Gelenke in Ruhe, im Raum des Netzes, vom Ansatz zur Spitze. Jede Figur hat andere. */
export function skelett(THREE, eltern, orte) {
  const kn = orte.map((p, i) => { const b = new THREE.Bone(), a = i ? orte[i - 1] : [0, 0, 0]; b.position.set(p[0] - a[0], p[1] - a[1], p[2] - a[2]); return b; });
  kn.forEach((b, i) => (i ? kn[i - 1] : eltern).add(b)); return kn;
}
/* Gewichte je Punkt: an jedem Gelenk geht es weich vom einen Knochen zum nächsten über. linie: gebogene Mittellinie (Schwanz), sonst zählt die Ebene quer durchs Gelenk. */
export function gewichte(THREE, g, orte, { weich = 0.36, linie = null } = {}) {
  const P = g.attributes.position, n = P.count, m = orte.length, V = orte.map((p) => new THREE.Vector3(...p)), si = new Uint8Array(n * 4), sw = new Float32Array(n * 4), p = new THREE.Vector3(), d = [], b = [];
  for (let i = 1; i < m; i++) { d[i] = V[Math.min(m - 1, i + 1)].clone().sub(V[i - 1]).normalize(); b[i] = weich * Math.min(V[i].distanceTo(V[i - 1]), i + 1 < m ? V[i + 1].distanceTo(V[i]) : 1e9); }
  for (let j = 0; j < n; j++) {
    p.fromBufferAttribute(P, j); let rest = 1; const w = new Float32Array(m); let tt = 0;
    if (linie) { let best = 1e9; linie.forEach((q, i) => { const e = p.distanceToSquared(q); if (e < best) { best = e; tt = i / (linie.length - 1) * m; } }); }
    for (let i = 0; i < m; i++) { let k = 0; if (i + 1 < m) { const s = linie ? (tt - i - 1) / 0.9 : p.clone().sub(V[i + 1]).dot(d[i + 1]) / b[i + 1], u = Math.max(0, Math.min(1, s * 0.5 + 0.5)); k = u * u * (3 - 2 * u); } w[i] = rest * (1 - k); rest *= k; }
    const o = [...w.keys()].sort((x, y) => w[y] - w[x]).slice(0, 4); let sum = 0; for (const i of o) sum += w[i]; o.forEach((i, k) => { si[j * 4 + k] = i; sw[j * 4 + k] = w[i] / sum; });
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return g;
}
/* Ein Netz (oder die Fellschalen, die Instanzen sind) an ein Skelett binden. Das Netz liegt in Ruhe im Raum von ziel und hängt danach dort. */
export function anbinden(THREE, mesh, skel, ziel) {
  let m = mesh;
  if (!mesh.isInstancedMesh) { m = new THREE.SkinnedMesh(mesh.geometry, mesh.material); m.castShadow = mesh.castShadow; m.receiveShadow = mesh.receiveShadow; m.renderOrder = mesh.renderOrder; }
  m.isSkinnedMesh = true; m.skeleton = skel; m.bindMode = 'attached'; m.bindMatrix = new THREE.Matrix4(); m.bindMatrixInverse = new THREE.Matrix4(); m.frustumCulled = false;
  if (mesh.isInstancedMesh) m.updateMatrixWorld = function (f) { THREE.InstancedMesh.prototype.updateMatrixWorld.call(this, f); this.bindMatrixInverse.copy(this.matrixWorld).invert(); };
  if (mesh.parent) mesh.parent.remove(mesh); m.position.set(0, 0, 0); m.quaternion.identity(); m.scale.set(1, 1, 1); ziel.add(m); return m;
}
export const bindung = (THREE, kn, orte) => new THREE.Skeleton(kn, orte.map((p) => new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2])));
/* Alles, was unter gruppe hängt, wird Teil des Skeletts: Pullover, Schal, Knöpfe biegen sich mit. */
export function haeute(THREE, gruppe, kn, orte, ziel, opt) {
  const sk = bindung(THREE, kn, orte), L = []; gruppe.updateMatrixWorld(true); const inv = gruppe.matrixWorld.clone().invert(), M = new THREE.Matrix4();
  gruppe.traverse((o) => { if (o.isMesh) L.push(o); });
  const neu = L.map((o) => { const g = o.geometry.clone(); M.multiplyMatrices(inv, o.matrixWorld); if (!M.equals(new THREE.Matrix4())) { g.applyMatrix4(M); if (g.attributes.fell) { const f = g.attributes.fell, v = new THREE.Vector3(); for (let i = 0; i < f.count; i++) { v.set(f.getX(i), f.getY(i), f.getZ(i)).transformDirection(M).multiplyScalar(Math.hypot(f.getX(i), f.getY(i), f.getZ(i))); f.setXYZ(i, v.x, v.y, v.z); } } } gewichte(THREE, g, orte, opt); return [o, g]; });
  for (const [o, g] of neu) { o.geometry = g; anbinden(THREE, o, sk, ziel); }
  return sk;
}
