/* How the picture is made: light that is worked out once (soft lamp shadows and ambient occlusion on table and board),
   and what happens to every frame afterwards: ambient occlusion in the corners, a lens that lets the room behind the
   table go soft, a glow round lights, motion blur on running discs. */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

const VIERECK = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const pass = (uniforms, fragmentShader, extra) => new THREE.ShaderMaterial(Object.assign({ uniforms, vertexShader: VIERECK, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false }, extra));
const eben = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); eben.frustumCulled = false;
const ebenCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), ebenSz = new THREE.Scene(); ebenSz.add(eben);
function zeichne(r, mat, ziel) { eben.material = mat; r.setRenderTarget(ziel); r.render(ebenSz, ebenCam); }

/* ---------- light worked out once ----------
   Seen from many directions of the sky, how often is a spot on the table hidden by something? That is its ambient
   occlusion. Seen from many spots of the lamp, how much of the lamp can it see? That is its soft shadow. A few
   directions are done per frame, so nobody waits for it; the picture settles within the first second. */
export const WIRFT = 1;                          // layer of everything that throws shade on table and board
export function backofen(renderer, scene, { C, TABLE_Y, TISCH, lampe }) {
  const NH = 72, NL = 40, rt = (w, h, o) => new THREE.WebGLRenderTarget(w, h, Object.assign({ depthBuffer: false, type: THREE.HalfFloatType, generateMipmaps: false }, o));
  const tiefe = rt(1024, 1024, { depthBuffer: true, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); tiefe.depthTexture = new THREE.DepthTexture(1024, 1024, THREE.UnsignedIntType);
  const B = C.R_DITCH, flaechen = { tisch: { rt: rt(1024, 1024), rect: new THREE.Vector4(TISCH.x0, TISCH.z0, TISCH.x1 - TISCH.x0, TISCH.z1 - TISCH.z0) }, brett: { rt: rt(1024, 1024), rect: new THREE.Vector4(-B, -B, 2 * B, 2 * B) } };
  const u = { tD: { value: tiefe.depthTexture }, uVP: { value: new THREE.Matrix4() }, uL: { value: new THREE.Vector4() }, uRect: { value: null }, uArt: { value: 0 }, uTeil: { value: new THREE.Vector3() }, uK: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) } };
  const mat = pass(u, `varying vec2 vUv; uniform highp sampler2D tD; uniform mat4 uVP; uniform vec4 uL, uRect, uK[8]; uniform float uArt; uniform vec3 uTeil;
    void main(){
      vec3 p = vec3(uRect.x + vUv.x * uRect.z, ${TABLE_Y.toFixed(3)}, uRect.y + vUv.y * uRect.w);
      if (uArt > .5) { float r = length(p.xz); p.y = r < ${C.R_HOLE.toFixed(3)} ? ${(-C.HOLE_DEPTH).toFixed(3)} : r < ${C.R_SURF.toFixed(3)} ? 0. : ${(-C.DITCH_DROP).toFixed(3)}; }
      vec3 l = uL.w > .5 ? normalize(uL.xyz - p) : uL.xyz;
      vec4 q = uVP * vec4(p + l * .28, 1.); vec3 s = q.xyz / q.w * .5 + .5;
      float frei = (s.x < 0. || s.x > 1. || s.y < 0. || s.y > 1.) ? 1. : step(s.z, texture2D(tD, s.xy).r + 2e-5);
      float k = 0.; for (int i = 0; i < 8; i++) { vec3 d = uK[i].xyz - p; float q2 = dot(d, d) + 6.; k += uK[i].w * d.y / (q2 * sqrt(q2)); }
      gl_FragColor = vec4(frei * uTeil.x, frei * uTeil.y, k * uTeil.z, uTeil.x);
    }`, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, transparent: true });
  const nurTiefe = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false });
  const ortho = new THREE.OrthographicCamera(-128, 128, 128, -128, 10, 420), persp = new THREE.PerspectiveCamera(88, 1, 60, 320), hier = new THREE.Vector3();
  for (const c of [ortho, persp]) c.layers.set(WIRFT);
  const teile = { uNH: { value: 0 }, uNL: { value: 0 } }, uFl = { value: 1 }; let i = -1;
  function schritt() {
    if (i < 0 || i >= NH + NL) return false;
    const altBG = scene.background, altEnv = scene.environment, altNebel = scene.fog, altAuto = renderer.shadowMap.needsUpdate, altZiel = renderer.getRenderTarget(), clr = renderer.autoClear;
    const n = i, licht = n % 14 >= 9 ? (((n / 14) | 0) * 5 + n % 14 - 9) : -1, hemi = licht < 0 ? ((n / 14) | 0) * 9 + n % 14 : -1; let cam;
    if (licht >= 0) { const a = licht * 2.39996, r = 13 * Math.sqrt((licht + 0.5) / NL); cam = persp; cam.position.copy(lampe).add(hier.set(Math.cos(a) * r, (((licht * 7) % NL) / NL - 0.5) * 6, Math.sin(a) * r)); u.uL.value.set(cam.position.x, cam.position.y, cam.position.z, 1); }
    else { const a = hemi * 2.39996, s = Math.sqrt((((hemi * 31) % NH) + 0.5) / NH) * 0.985, y = Math.sqrt(1 - s * s); cam = ortho; hier.set(Math.cos(a) * s, y, Math.sin(a) * s); u.uL.value.set(hier.x, hier.y, hier.z, 0); cam.position.copy(hier).multiplyScalar(215); }
    cam.up.set(0, 0, 1); cam.lookAt(0, 0, licht >= 0 ? 0 : -8); cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
    scene.background = null; scene.environment = null; scene.fog = null; scene.overrideMaterial = nurTiefe; renderer.shadowMap.needsUpdate = false; renderer.autoClear = true;
    renderer.setRenderTarget(tiefe); renderer.clear(); renderer.render(scene, cam);
    scene.overrideMaterial = null; scene.background = altBG; scene.environment = altEnv; scene.fog = altNebel; renderer.autoClear = false;
    u.uVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); u.uTeil.value.set(licht < 0 ? 1 : 0, licht < 0 ? 0 : 1, i === 0 ? 1 : 0);
    for (const [name, f] of Object.entries(flaechen)) { u.uRect.value = f.rect; u.uArt.value = name === 'brett' ? 1 : 0; if (i === 0) { renderer.setRenderTarget(f.rt); renderer.setClearColor(0, 0); renderer.clear(); } zeichne(renderer, mat, f.rt); }
    if (licht < 0) teile.uNH.value++; else teile.uNL.value++;
    renderer.autoClear = clr; renderer.shadowMap.needsUpdate = altAuto; renderer.setRenderTarget(altZiel); i++; return true;
  }
  return {
    schritt, uFl, flaechen, fertig: () => i >= NH + NL,
    start(kerzen) { i = 0; teile.uNH.value = teile.uNL.value = 0; u.uK.value.forEach((k, j) => { const q = kerzen[j]; if (q) k.set(q[0], q[1] + 1.5, q[2], 1); else k.set(0, 0, 0, 0); }); },
    /* Lets a material read the finished light: name says which of the two pictures lies on it. */
    fuer(m, name) {
      const f = flaechen[name], tisch = name === 'tisch';
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, { tBack: { value: f.rt.texture }, uBR: { value: f.rect }, uFl }, teile);
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBW = (modelMatrix * vec4(position, 1.)).xyz;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBW; uniform sampler2D tBack; uniform vec4 uBR; uniform float uNH, uNL, uFl;').replace('#include <aomap_fragment>', `
          vec4 bk = texture2D(tBack, (vBW.xz - uBR.xy) / uBR.zw); float bAO = uNH > .5 ? bk.r / uNH : 1., bL = uNL > .5 ? bk.g / uNL : 1.;
          bAO = mix(.1, 1., bAO); vec3 bFarb = mix(vec3(1., .82, .66), vec3(1.), bAO);
          reflectedLight.indirectDiffuse *= bAO * bFarb; reflectedLight.indirectSpecular *= bAO;
          #ifdef USE_CLEARCOAT
            clearcoatSpecularIndirect *= bAO * ${tisch ? '1.' : 'mix(bAO, 1., .4)'};
          #endif
          ${tisch ? `reflectedLight.directDiffuse *= mix(.16, 1., bL) * mix(.72, 1., bAO); reflectedLight.directSpecular *= bL;
          #ifdef USE_CLEARCOAT
            clearcoatSpecularDirect *= bL;
          #endif
          reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1., .47, .15) * bk.b * uFl * 26. * mix(.25, 1., bAO);` : 'reflectedLight.directDiffuse *= mix(.6, 1., bAO);'}`);
      };
      m.customProgramCacheKey = () => 'back-' + name; m.needsUpdate = true;
    }
  };
}

/* ---------- what happens to every frame ---------- */
export function nachbild(renderer, { RDISC, HDISC, HFOKUS }) {
  const H = THREE.HalfFloatType, rt = (o) => new THREE.WebGLRenderTarget(4, 4, Object.assign({ type: H, depthBuffer: false, generateMipmaps: false }, o));
  const bild = rt({ depthBuffer: true, samples: 4 }); bild.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const ao = rt({ type: THREE.UnsignedByteType }), ao2 = rt({ type: THREE.UnsignedByteType }), weich = rt(), ende = rt({ type: THREE.UnsignedByteType }), fertig = rt({ type: THREE.UnsignedByteType }), g1 = rt(), g2 = rt(), g3 = rt(), g4 = rt();
  const uPI = { value: new THREE.Matrix4() }, uP = { value: new THREE.Matrix4() }, tD = { value: bild.depthTexture }, tB = { value: bild.texture }, uPx = { value: new THREE.Vector2() }, uFok = { value: new THREE.Vector3(150, 300, 12) };
  /* The place of a point as the camera sees it. A camera's inverse matrix is mostly zeros; only what is left is worked out (tiefe: how far
     away it is, for those who need no more). Lens and ambient occlusion ask some 50 times per pixel. */
  const LIES = 'varying vec2 vUv; uniform highp sampler2D tD; uniform mat4 uPI;\nfloat tiefe(vec2 uv){ return -1. / (uPI[2][3] * (texture2D(tD, uv).r * 2. - 1.) + uPI[3][3]); }\nvec3 ort(vec2 uv){ return vec3(uPI[0][0] * (uv.x * 2. - 1.) + uPI[3][0], uPI[1][1] * (uv.y * 2. - 1.) + uPI[3][1], -1.) * -tiefe(uv); }\n';
  const HEIL = 'vec3 heil(vec3 c){ return vec3(c.r > 0. ? min(c.r, 60.) : 0., c.g > 0. ? min(c.g, 60.) : 0., c.b > 0. ? min(c.b, 60.) : 0.); }\n';      // a single broken pixel (not a number) must not spread through the blurs
  /* Fur is made of thousands of loose hairs, so its depth is different in every picture. Whoever judges by depth would
     flicker there. Fur therefore leaves alpha 0 in the picture (modell.js), and neither ambient occlusion nor lens look at it. */
  const GLATT = 'float glatt(vec4 c){ return c.a > 0. ? min(c.a, 1.) : 0.; }\n';
  /* Ambient occlusion: twelve looks into the neighbourhood of every point, within 5 cm. */
  const mAO = pass({ tB, tD, uPI, uP, uPx }, LIES + GLATT + `uniform sampler2D tB; uniform mat4 uP; uniform vec2 uPx;
    void main(){
      vec3 p = ort(vUv); float fest = glatt(texture2D(tB, vUv)); if (-p.z > 260. || fest < .05) { gl_FragColor = vec4(1.); return; }
      vec2 e = uPx; vec3 r = ort(vUv + vec2(e.x, 0.)), l = ort(vUv - vec2(e.x, 0.)), o = ort(vUv + vec2(0., e.y)), n = ort(vUv - vec2(0., e.y));
      vec3 dx = abs(r.z - p.z) < abs(l.z - p.z) ? r - p : p - l, dy = abs(o.z - p.z) < abs(n.z - p.z) ? o - p : p - n, N = normalize(cross(dx, dy));
      const float R = 5.; float rad = min(R * uP[1][1] * .5 / -p.z, .16), as = uPx.y / uPx.x;
      ivec2 c = ivec2(gl_FragCoord.xy) & 3; float ph = float((c.x * 5 + c.y * 11 + c.x * c.y * 3) & 15) / 16., sum = 0.;
      for (int i = 0; i < 12; i++) { float t = (float(i) + .35 + ph * .65) / 12., a = (t * 3. + ph) * 6.28318; vec2 q = vUv + vec2(cos(a) / as, sin(a)) * rad * t; vec3 v = ort(q) - p; float d2 = dot(v, v), f = max(R * R - d2, 0.); sum += glatt(texture2D(tB, q)) * f * f * f * max(dot(v, N) - .03 - .0012 * -p.z, 0.) / (d2 + .06); }
      float k = max(0., 1. - sum * 5.2 / (R * R * R * R * R * R * 12.) * R * .55); gl_FragColor = vec4(vec3(mix(1., k, fest * (1. - smoothstep(200., 260., -p.z)))), 1.);
    }`);
  const mAO2 = pass({ tA: { value: ao.texture }, tD, uPI, uPx }, LIES + `uniform sampler2D tA; uniform vec2 uPx;
    void main(){ float z = tiefe(vUv), s = 0., w = 0.; for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec2 q = vUv + (vec2(x, y) + .5) * uPx; float g = exp(-abs(tiefe(q) - z) * 1.2) + 1e-3; s += texture2D(tA, q).r * g; w += g; } gl_FragColor = vec4(vec3(s / w), 1.); }`);
  /* The lens is focused on the board. What lies behind the table is drawn as discs of light instead of points. */
  const mWeich = pass({ tB, tD, uPI, uPx, uFok }, LIES + HEIL + GLATT + `uniform sampler2D tB; uniform vec2 uPx; uniform vec3 uFok;
    float un(vec2 uv){ return uFok.z * smoothstep(uFok.x, uFok.y, -tiefe(uv)); }
    void main(){ float c = un(vUv); vec4 hier = texture2D(tB, vUv); if (c < .4) { gl_FragColor = vec4(0.); return; }
      float w = glatt(hier) + .001; vec3 s = min(heil(hier.rgb), 6.) * w; float dr = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) * 6.283;
      for (int i = 1; i < 26; i++) { float r = sqrt(float(i) / 25.) * c, a = float(i) * 2.39996 + dr * .25; vec2 q = vUv + vec2(cos(a), sin(a)) * r * uPx; float g = smoothstep(r - 1., r + 1., un(q) + .5); vec4 t = texture2D(tB, q); g *= glatt(t); s += min(heil(t.rgb), 6.) * g; w += g; }
      float k = clamp(c - .4, 0., 1.); gl_FragColor = vec4(s / w * k, k); }`);
  const uQ = { value: null }, uQp = { value: new THREE.Vector2() }, uSchw = { value: 1 };
  const mRunter = pass({ tQ: uQ, uQp, uSchw }, HEIL + `varying vec2 vUv; uniform sampler2D tQ; uniform vec2 uQp; uniform float uSchw; vec3 h(vec2 o){ vec3 c = min(heil(texture2D(tQ, vUv + o * uQp).rgb), 24.); float l = max(c.r, max(c.g, c.b)); return uSchw > 0. ? c * max(l - uSchw, 0.) / (l + 1.) : c; }
    void main(){ gl_FragColor = vec4((h(vec2(0.)) * 4. + h(vec2(-1.)) + h(vec2(1.)) + h(vec2(1., -1.)) + h(vec2(-1., 1.))) / 8., 1.); }`);
  const mHoch = pass({ tQ: uQ, uQp }, `varying vec2 vUv; uniform sampler2D tQ; uniform vec2 uQp; vec3 h(float x, float y){ return texture2D(tQ, vUv + vec2(x, y) * uQp).rgb; }
    void main(){ gl_FragColor = vec4((h(-1., -1.) + h(1., -1.) + h(-1., 1.) + h(1., 1.) + 2. * (h(0., -1.) + h(0., 1.) + h(-1., 0.) + h(1., 0.)) + 4. * h(0., 0.)) / 16., 1.); }`, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
  /* The last step also blurs running discs. For every pixel near one: how much of the time the shutter was open did the
     disc cover it? The path is followed on the board itself, so the streak lies flat on the wood, in true perspective. */
  const uVP = { value: new THREE.Matrix4() }, uVPI = { value: new THREE.Matrix4() }, uN = { value: 0 }, uC = { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uW = { value: [0, 1, 2, 3].map(() => new THREE.Vector2()) }, uMit = { value: new THREE.Vector3(1, 1, 1) };      // ambient occlusion, lens, glow
  const mEnde = pass({ toneMappingExposure: { value: 1 }, tB, tA: { value: ao2.texture }, tW: { value: weich.texture }, tG: { value: g1.texture }, uVP, uVPI, uN, uC, uW, uMit }, '#include <tonemapping_pars_fragment>\n' + HEIL + GLATT + `varying vec2 vUv; uniform sampler2D tB, tA, tW, tG; uniform mat4 uVP, uVPI; uniform int uN; uniform vec3 uC[4]; uniform vec2 uW[4]; uniform vec3 uMit;
    vec3 roh(vec2 uv){ vec4 t = texture2D(tB, uv); vec3 c = heil(t.rgb); if (uMit.x > .5) { float a = texture2D(tA, uv).r; c *= mix(vec3(a) * vec3(1., .93, .86) , vec3(1.), a); } if (uMit.y > .5) { vec4 w = texture2D(tW, uv); w *= glatt(t); c = c * (1. - w.a) + w.rgb; } return c; }
    vec2 bei(vec3 p){ vec4 q = uVP * vec4(p, 1.); return q.xy / q.w * .5 + .5; }
    void main(){
      vec3 c = roh(vUv);
      if (uN > 0) {
        vec4 a = uVPI * vec4(vUv * 2. - 1., -1., 1.), b = uVPI * vec4(vUv * 2. - 1., 1., 1.); vec3 o = a.xyz / a.w, d = normalize(b.xyz / b.w - o);
        for (int i = 0; i < 4; i++) { if (i >= uN) break;
          vec3 m = uC[i]; vec2 v = uW[i]; vec3 t = o + d * ((m.y + ${(HDISC / 2).toFixed(2)} - o.y) / d.y), u = o + d * ((m.y - ${(HDISC / 2).toFixed(2)} - o.y) / d.y);
          if (length(t.xz - m.xz) > ${(RDISC * 2.2).toFixed(2)} + length(v)) continue;
          bool jetzt = min(length(t.xz - m.xz), length(u.xz - m.xz)) < ${RDISC.toFixed(2)}; vec3 s = vec3(0.); float n = 0.;
          for (int j = 0; j < 10; j++) { vec2 e = v * (float(j) + .5) / 10.; vec2 k = m.xz - e; if (min(length(t.xz - k), length(u.xz - k)) < ${(RDISC - 0.03).toFixed(2)}) { s += roh(bei(vec3(t.x + e.x, t.y, t.z + e.y))); n += 1.; } }
          if (n > 0.) c = jetzt ? mix(c, s / n, .75) : mix(c, s / n, n / 10.);
        }
      }
      if (uMit.z > .5) c += texture2D(tG, vUv).rgb * .16;
      gl_FragColor = vec4(sRGBTransferOETF(vec4(ACESFilmicToneMapping(max(c, 0.)), 1.)).rgb, glatt(texture2D(tB, vUv)) * (uMit.y > .5 ? 1. - texture2D(tW, vUv).a : 1.));      // alpha: 0 where there is fur or the lens blurs, for the next step
    }`);
  /* Last of all, on the finished colours: edges that move by less than a pixel per frame would jump from step to step.
     Here every edge is smoothed along its own direction, so ears, curls and glasses glide. Everything else, writing, grain of the
     wood, cloth, is drawn a little crisper: away from the mean of its neighbours, never beyond their range. A little grain hides banding. */
  const mKante = pass({ tE: { value: ende.texture }, uPx, uZ: { value: 0 }, uKorn: { value: 1 }, uScharf: { value: 0.6 }, uMsaa: { value: 1 } }, `varying vec2 vUv; uniform sampler2D tE; uniform vec2 uPx; uniform float uZ, uKorn, uScharf, uMsaa;
    vec3 f(vec2 o){ return texture2D(tE, vUv + o).rgb; } float h(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
    void main(){
      vec2 e = uPx * .5; vec4 M = texture2D(tE, vUv), A4 = texture2D(tE, vUv - e), B4 = texture2D(tE, vUv + vec2(e.x, -e.y)), C4 = texture2D(tE, vUv + vec2(-e.x, e.y)), D4 = texture2D(tE, vUv + e);
      vec3 m = M.rgb, A = A4.rgb, B = B4.rgb, C = C4.rgb, D = D4.rgb, mitte = (A + B + C + D) * .25; float hm = h(m), a = h(A), b = h(B), c = h(C), d = h(D);
      float lo = min(hm, min(min(a, b), min(c, d))), hi = max(hm, max(max(a, b), max(c, d)));
      float fest = uMsaa * min(M.a, min(min(A4.a, B4.a), min(C4.a, D4.a)));      // four samples have smoothed these edges already; once more would only blur writing and lines
      if (hi - lo > max(mix(.02, .12, fest), hi * mix(.06, .45, fest))) {
        vec2 r = vec2(-((a + b) - (c + d)), (a + c) - (b + d)); r = clamp(r / (min(abs(r.x), abs(r.y)) + max((a + b + c + d) * .03, .008)), -8., 8.) * e;
        vec3 k = .5 * (f(r * (1. / 3. - .5)) + f(r * (2. / 3. - .5))), l = k * .5 + .25 * (f(r * -.5) + f(r * .5)); float hl = h(l); m = hl < lo || hl > hi ? k : l;
      }
      m = clamp(m + (m - mitte) * uScharf * mix(.3, 1., M.a), min(m, min(min(A, B), min(C, D))), max(m, max(max(A, B), max(C, D))));
      gl_FragColor = vec4(m + uKorn * (fract(52.9829 * fract(dot(gl_FragCoord.xy + uZ, vec2(.06711056, .00583715)))) - .5) * .012, 1.);
    }`);
  /* Does the depth of the picture really arrive in the shaders? It is copied out of a picture with four samples per pixel, and
     some graphics drivers leave out that copy without any error: then everything counts as near, and lens and ambient
     occlusion silently do nothing. So the first pictures are checked: 16 x 16 points must lie between lens and horizon and
     differ from each other. If not, the depth is drawn a second time by itself, at half size and without the samples. */
  const probe = rt({ type: THREE.UnsignedByteType }); probe.setSize(16, 16);
  const mProbe = pass({ tD }, 'varying vec2 vUv; uniform highp sampler2D tD; void main(){ float d = texture2D(tD, vUv).r; gl_FragColor = vec4(d > .01 && d < .99999 ? 1. : 0., clamp((1. - d) * 8., 0., 1.), 0., 1.); }');
  let eigene = null, tiefeOk = 0, tiefeFehlt = 0;
  function pruefeTiefe() {
    const b = new Uint8Array(4 * 256); zeichne(renderer, mProbe, probe); renderer.readRenderTargetPixels(probe, 0, 0, 16, 16, b);
    let n = 0, lo = 255, hi = 0; for (let i = 0; i < 1024; i += 4) if (b[i] > 127) { n++; lo = Math.min(lo, b[i + 1]); hi = Math.max(hi, b[i + 1]); }
    if (n > 60 && hi - lo > 3) { tiefeOk = 1; return; }
    if (++tiefeFehlt < 3 || eigene) { if (eigene && tiefeFehlt > 5) tiefeOk = -1; return; }      // -1: not even that helped
    eigene = rt({ type: THREE.UnsignedByteType, depthBuffer: true }); eigene.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); tD.value = eigene.depthTexture; alt.set(0, 0);
  }
  /* From the size the phone can work out to the size of its screen. Plain stretching makes writing and edges soft and
     stepped; here every new point looks at twelve old ones, finds the direction of the edge it lies on and stretches along
     that edge, not across it (after AMD's FSR 1, EASU, MIT licence). Where nothing happens in the picture it costs one look. */
  const mGross = pass({ tE: { value: fertig.texture }, uGr: { value: new THREE.Vector2() }, uZ: mKante.uniforms.uZ, uFein: { value: 1 } }, `varying vec2 vUv; uniform highp sampler2D tE; uniform vec2 uGr; uniform float uZ, uFein;
    vec3 p(vec2 o){ return texture2D(tE, o / uGr).rgb; } float h(vec3 c){ return dot(c, vec3(.5, 1., .5)); }
    void richtung(inout vec2 r, inout float l, float w, float a, float b, float c, float d, float e){
      float x = d - b, y = e - a, lx = clamp(abs(x) / max(max(abs(d - c), abs(c - b)), 1e-4), 0., 1.), ly = clamp(abs(y) / max(max(abs(e - c), abs(c - a)), 1e-4), 0., 1.); r += vec2(x, y) * w; l += (lx * lx + ly * ly) * w; }
    void dazu(inout vec3 s, inout float g, vec2 o, vec2 r, vec2 l, float lob, float ende, vec3 c){
      vec2 v = vec2(dot(o, r), dot(o, vec2(-r.y, r.x))) * l; float d = min(dot(v, v), ende), b = .4 * d - 1., a = lob * d - 1.; float w = (1.5625 * b * b - .5625) * a * a; s += c * w; g += w; }
    void main(){
      vec2 q = vUv * uGr - .5, z = floor(q), t = q - z; z += .5;
      vec3 F = p(z), G = p(z + vec2(1., 0.)), J = p(z + vec2(0., 1.)), K = p(z + vec2(1., 1.)), lo = min(min(F, G), min(J, K)), hi = max(max(F, G), max(J, K)), aus;
      if (uFein < .5 || h(hi - lo) < .03) aus = mix(mix(F, G, t.x), mix(J, K, t.x), t.y);
      else {
        vec3 B = p(z + vec2(0., -1.)), C = p(z + vec2(1., -1.)), E = p(z + vec2(-1., 0.)), H = p(z + vec2(2., 0.)), I = p(z + vec2(-1., 1.)), L = p(z + vec2(2., 1.)), N = p(z + vec2(0., 2.)), O = p(z + vec2(1., 2.));
        float f = h(F), g = h(G), j = h(J), k = h(K), l = 0.; vec2 r = vec2(0.);
        richtung(r, l, (1. - t.x) * (1. - t.y), h(B), h(E), f, g, j); richtung(r, l, t.x * (1. - t.y), h(C), f, g, h(H), k);
        richtung(r, l, (1. - t.x) * t.y, f, h(I), j, k, h(N)); richtung(r, l, t.x * t.y, g, j, k, h(L), h(O));
        float rr = dot(r, r); r = rr < 3e-5 ? vec2(1., 0.) : r / sqrt(rr); l *= .5; l *= l;
        vec2 len = vec2(1. + (1. / max(abs(r.x), abs(r.y)) - 1.) * l, 1. - .5 * l); float lob = .5 - .29 * l, en = 1. / lob, w = 0.; vec3 s = vec3(0.);
        dazu(s, w, vec2(0., -1.) - t, r, len, lob, en, B); dazu(s, w, vec2(1., -1.) - t, r, len, lob, en, C); dazu(s, w, vec2(-1., 1.) - t, r, len, lob, en, I); dazu(s, w, vec2(0., 1.) - t, r, len, lob, en, J);
        dazu(s, w, -t, r, len, lob, en, F); dazu(s, w, vec2(-1., 0.) - t, r, len, lob, en, E); dazu(s, w, vec2(1., 1.) - t, r, len, lob, en, K); dazu(s, w, vec2(2., 1.) - t, r, len, lob, en, L);
        dazu(s, w, vec2(2., 0.) - t, r, len, lob, en, H); dazu(s, w, vec2(1., 0.) - t, r, len, lob, en, G); dazu(s, w, vec2(1., 2.) - t, r, len, lob, en, O); dazu(s, w, vec2(0., 2.) - t, r, len, lob, en, N);
        aus = clamp(s / w, lo, hi);
      }
      gl_FragColor = vec4(aus + (fract(52.9829 * fract(dot(gl_FragCoord.xy + uZ, vec2(.06711056, .00583715)))) - .5) * .012, 1.);
    }`);
  const gr = new THREE.Vector2(), schirm = new THREE.Vector2(), alt = new THREE.Vector2(), sw = new THREE.Vector3(); let ohne = false, kaputt = false, geprueft = 0, schwarz = 0, ka = 0;
  function groesse(dicht) {      // dicht: dots per point worked out; the screen itself has renderer.getPixelRatio()
    renderer.getDrawingBufferSize(schirm); gr.copy(schirm).multiplyScalar(Math.min(1, dicht / renderer.getPixelRatio())).round(); if (gr.equals(alt)) return; alt.copy(gr); const s = (t, k) => t.setSize(Math.max(2, Math.ceil(gr.x / k)), Math.max(2, Math.ceil(gr.y / k)));
    s(bild, 1); if (eigene) s(eigene, 2); s(ao, 2); s(ao2, 2); s(weich, 2); s(ende, 1); s(fertig, 1); mGross.uniforms.uGr.value.copy(gr); s(g1, 4); s(g2, 8); s(g3, 16); s(g4, 32); uPx.value.set(2 / gr.x, 2 / gr.y);
  }
  /* Once the smooth picture is worked out, nobody reads the four samples per pixel again. Without saying so, phones write all of them
     from the graphics chip to memory in every picture, some 70 MB, and that costs more than most of the drawing. */
  function verwirf() {
    const g = renderer.getContext(), f = bild.samples && renderer.properties.get(bild).__webglMultisampledFramebuffer; if (!f) return;
    renderer.state.bindFramebuffer(g.READ_FRAMEBUFFER, f); g.invalidateFramebuffer(g.READ_FRAMEBUFFER, [g.COLOR_ATTACHMENT0, g.DEPTH_ATTACHMENT]); renderer.state.bindFramebuffer(g.READ_FRAMEBUFFER, null);
  }
  return {
    dicht: 2,                                    // dots per point of the picture as it is worked out; mGross makes the rest
    stufe: 3,                                    // 3 everything, 2 without ambient occlusion, 1 without the lens too, 0 only the bare picture
    glatt: true,                                 // four samples per pixel; without them only the last pass smooths the edges
    linse: true, glanz: true,                    // switched off by hand under „Mehr“, „Grafik“, whatever the step
    /* All shaders of scene and effects, ordered at once; resolves when they are ready */
    uebersetze(scene, cam) {
      const r = renderer, jetzt = [], hol = (s, c) => jetzt.push(r.compileAsync(s, c));
      groesse(this.dicht); r.setRenderTarget(bild); hol(scene, cam);
      for (const m of [mAO, mAO2, mWeich, mRunter, mHoch, mEnde, mProbe, mKante]) { eben.material = m; hol(ebenSz, ebenCam); }
      r.setRenderTarget(null); for (const m of [mKante, mGross]) { eben.material = m; hol(ebenSz, ebenCam); } return Promise.all(jetzt);
    },
    /* for the line under „Grafik“: does the depth arrive (1), is it drawn by itself (2), not at all (0); is the picture drawn without samples */
    zustand: () => ({ tiefe: tiefeOk < 1 ? 0 : eigene ? 2 : 1, glatt: bild.samples > 0 }),
    ok: () => !kaputt,
    neu() { alt.set(0, 0); geprueft = schwarz = tiefeOk = tiefeFehlt = 0; kaputt = false; },      // after the graphics memory was lost
    /* laeufer: discs that move, as [mesh]; each remembers where it was one frame ago. */
    /* haelften: for a split screen (game.js). Its halves are drawn into the same picture one after the other, each step only
       within its own half; so there are twice as many corners to work out, but not one pixel more. */
    zeichne(scene, cam, dt, laeufer, haelften) {
      const seiten = haelften ? haelften.liste() : [null];
      const nur = (s, ...ziele) => { if (!haelften) return; const [x, y, b, h] = haelften.teil(s); for (const t of ziele) { t.scissorTest = true; const X = Math.round(x * t.width), Y = Math.round(y * t.height); t.scissor.set(X, Y, Math.round((x + b) * t.width) - X, Math.round((y + h) * t.height) - Y); } };
      if (kaputt) { scene.traverse((o) => { const d = o.material && o.material.userData; if (d && d.fell) o.material.blendDstAlpha = THREE.OneFactor; if (d && d.film) d.film.value = 1; }); renderer.setRenderTarget(null);      // straight to the screen fur must stay opaque
        for (const s of seiten) { if (haelften) { const [x, y, b, h] = haelften.teil(s), g = renderer.getSize(gr); haelften.stell(s); renderer.setScissorTest(true); renderer.setScissor(x * g.x, y * g.y, b * g.x, h * g.y); } renderer.render(scene, cam); }
        renderer.setScissorTest(false); return; }
      const mitAo = this.stufe > 2, mitLinse = this.stufe > 1 && this.linse, mitGlanz = this.stufe > 0 && this.glanz;
      bild.resolveDepthBuffer = mitAo || mitLinse;      // nobody asks for the depth otherwise
      if (this.glatt !== bild.samples > 0 && !ohne) { bild.dispose(); bild.samples = this.glatt ? 4 : 0; alt.set(0, 0); }
      groesse(this.dicht); for (const t of [bild, eigene, ao, ao2, weich, ende]) if (t) t.scissorTest = false;
      for (const s of seiten) { if (haelften) { haelften.stell(s); nur(s, bild); } renderer.setRenderTarget(bild); renderer.render(scene, cam); if (eigene && (mitAo || mitLinse)) { nur(s, eigene); renderer.setRenderTarget(eigene); renderer.render(scene, cam); } }
      verwirf();
      let n = 0; const schnell = [];
      for (const m of laeufer) { const p = m.userData.vorher; if (p && m.visible) { let x = m.position.x - p.x, z = m.position.z - p.z, l = Math.hypot(x, z); if (l > 0.12 && l < 14 && Math.abs(m.position.y - p.y) < 0.4) { const k = 0.85 * Math.min(1, 5 / l); schnell.push([l, m.position, x * k, z * k]); } p.copy(m.position); } else m.userData.vorher = m.position.clone(); }
      schnell.sort((a, b) => b[0] - a[0]); for (const s of schnell.slice(0, 4)) { uC.value[n].copy(s[1]); uW.value[n].set(s[2], s[3]); n++; } uN.value = n; uMit.value.set(+mitAo, +mitLinse, +mitGlanz); mKante.uniforms.uZ.value = (ka = (ka + 1) % 8) * 5.588;
      const auto = renderer.autoClear; renderer.autoClear = false; if (!tiefeOk && (mitAo || mitLinse)) pruefeTiefe();
      if (mitGlanz) {
        const r = (q, z, s) => { uQ.value = q.texture; uQp.value.set(1 / q.width, 1 / q.height); uSchw.value = s; zeichne(renderer, mRunter, z); }, h = (q, z) => { uQ.value = q.texture; uQp.value.set(1 / q.width, 1 / q.height); zeichne(renderer, mHoch, z); };
        r(bild, g1, 2.2); r(g1, g2, 0); r(g2, g3, 0); r(g3, g4, 0); h(g4, g3); h(g3, g2); h(g2, g1);
      }
      mEnde.uniforms.toneMappingExposure.value = renderer.toneMappingExposure;
      for (const s of seiten) {
        if (haelften) { haelften.stell(s); nur(s, ao, ao2, weich, ende); }
        uP.value.copy(cam.projectionMatrix); uPI.value.copy(cam.projectionMatrixInverse); uVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); uVPI.value.copy(uVP.value).invert();
        if (mitAo) { zeichne(renderer, mAO, ao); zeichne(renderer, mAO2, ao2); }
        if (mitLinse) {
          const f = sw.set(0, 0, cam.position.z < 0 ? HFOKUS : -HFOKUS).distanceTo(cam.position); uFok.value.set(f + 25, f + 330, gr.y * 0.0021); zeichne(renderer, mWeich, weich);
        }
        zeichne(renderer, mEnde, ende);
      }
      const gross = gr.x < schirm.x; mKante.uniforms.uKorn.value = gross ? 0 : 1; mKante.uniforms.uMsaa.value = bild.samples ? 1 : 0; mGross.uniforms.uFein.value = this.stufe > 0 ? 1 : 0;
      zeichne(renderer, mKante, gross ? fertig : null); if (gross) zeichne(renderer, mGross, null); renderer.autoClear = auto;
      if (geprueft < 3) {                        // a graphics chip that cannot do this shows black, three pictures in a row: then first without samples, and if that is black too, the plain way
        geprueft++; const gl = renderer.getContext(), b = new Uint8Array(4 * 9); let sum = 0;
        for (const [x, y] of [[0.5, 0.5], [0.3, 0.3], [0.7, 0.3], [0.5, 0.15], [0.5, 0.7]]) { gl.readPixels((schirm.x * x) | 0, (schirm.y * y) | 0, 3, 3, gl.RGBA, gl.UNSIGNED_BYTE, b); for (let i = 0; i < 36; i++) if (i % 4 < 3 && b[i] > 3) sum += b[i]; }      // up to 2 is only the grain
        schwarz = sum ? 0 : schwarz + 1;
        if (schwarz > 2) { if (bild.samples) { ohne = true; bild.dispose(); bild.samples = 0; alt.set(0, 0); geprueft = schwarz = tiefeFehlt = tiefeOk = 0; } else { kaputt = true; renderer.setPixelRatio(Math.min(renderer.getPixelRatio(), this.dicht)); } this.zeichne(scene, cam, dt, laeufer, haelften); }
      }
    }
  };
}

/* ---------- how much the phone can do ----------
   A phone that cannot draw sixty pictures a second gets a slightly coarser picture instead of a stuttering one, rung by
   rung. Judged on 120 pictures at a time (40 while a new phone still looks for its rung), without the slowest tenth: a hitch while something
   loads says nothing about the phone. One that is far too slow goes down two rungs at once. The rung found is kept (merk) and the next game
   starts there (ab). And it goes back up: when it has run smoothly for a while, the next better rung is tried again, ever more rarely if
   that fails. leiter: rungs from best to coarsest; stell(rung) sets one; darf(): may the picture change upwards just now? */
export function tempo(leiter, stell, darf, ab = 0, merk = () => {}) {
  const LANG = 0.0205, GLATT = 0.0182; let i = Math.min(leiter.length - 1, Math.max(0, ab)), kurz = ab < 0 ? 4 : 0, von = 0, zeiten = [], pause = 90, last = 0, probe = 0, egal = 0, ruhig = 0, warte = 10, schnitt = 0, oben = 0, unten = leiter.length - 1;
  const geh = (n) => { i = n; pause = 10; stell(leiter[i]); };
  const hinab = (avg) => { von = i; last = avg; probe = -1; geh(Math.min(unten, i + (avg > 0.03 ? 2 : 1))); };
  return {
    stand: () => ({ i, von: leiter.length, bilder: schnitt ? Math.round(1 / schnitt) : 0 }),
    neu() { pause = 90; zeiten = []; },
    grenzen(a, b) { oben = a; unten = b; zeiten = []; probe = egal = ruhig = 0; warte = 10; geh(Math.min(unten, Math.max(oben, i))); },      // chosen by hand: no better than a, no coarser than b
    miss(raw) {
      if (pause > 0) { pause--; return; }
      const n = kurz > 0 ? 40 : 120; if (zeiten.push(raw) < n) return; if (kurz > 0) kurz--;
      zeiten.sort((a, b) => a - b); const m = n * 0.9, avg = schnitt = zeiten.slice(0, m).reduce((a, b) => a + b, 0) / m, p = probe; zeiten = []; probe = 0;
      if (p < 0) { if (avg > last * 0.93) { egal = avg; geh(von); merk(i); return; } }      // coarser did not help: the phone itself holds the pace (saving power), so the good picture stays
      else if (p > 0 && avg > LANG) { warte = Math.min(warte * 3, 270); ruhig = 0; geh(i + 1); merk(i); return; }      // finer was too much
      if (avg > Math.max(LANG, egal * 1.3)) { ruhig = 0; if (i < unten) hinab(avg); return; }      // egal: a pace at which a coarser picture gained nothing; tried again only if it gets clearly worse, as when the phone runs hot
      merk(i); if (avg > GLATT || i <= oben) { ruhig = 0; return; }
      if (++ruhig >= warte && darf()) { ruhig = 0; probe = 1; geh(i - 1); }
    }
  };
}
