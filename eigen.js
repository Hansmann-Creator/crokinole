/* Wer ein Emote auslöst, sieht dabei kurz sich selbst: die eigene Figur, klein und freigestellt am eigenen Rand des Bildes, mit genau
   der Bewegung, die der andere zu sehen bekommt.
   Es ist dieselbe Figur wie am Tisch, kein vorbereitetes Bild; ein neues Modell braucht hier also nichts. Sie sitzt in derselben Stube
   am selben Platz, aber auf einer eigenen Ebene (EIGEN), die nur die kleine Kamera hier sieht. Darum stimmen Licht und Stoffe, und die
   Grafikkarte muss nichts neu übersetzen. Zuerst entsteht ein kleines Bild mit durchsichtigem Grund, das kommt dann über das fertige Spiel. */
import { TREFF } from './gesten.js';
const EIGEN = 3, AUF = 0.2, ZU = 0.35, TAKT = 28;                      // Sekunden zum Ein- und Ausblenden; ms zwischen zwei kleinen Bildern
const AUSHOLEN = TREFF + 0.4, AUGE = 30;                               // ichschlag in gesten.js trifft so lange nach dem Beginn; so weit sitzen die Augen hinter der Mitte der Figur
const eng = (v) => Math.min(1, Math.max(0, v)), sanft = (v) => v * v * (3 - 2 * v);

export function spiegel(S, halter, { x, z, gross }) {
  const { THREE, scene, renderer } = S, zeigt = [], frei = [], blick = new THREE.Vector3(), kam = new THREE.PerspectiveCamera(20, 1, 40, 420); kam.layers.set(EIGEN);
  const u = { tB: { value: null }, uM: { value: new THREE.Matrix4() }, uA: { value: 1 }, uW: { value: 0.12 }, uPx: { value: new THREE.Vector2() }, toneMappingExposure: { value: 1 } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 vUv; uniform mat4 uM; void main(){ vUv = uv; gl_Position = uM * vec4(position.xy, 0., 1.); }',
    /* Unten läuft die Figur weich aus, ein leiser Schatten hebt sie vom Brett ab */
    fragmentShader: '#include <tonemapping_pars_fragment>\n' + `varying vec2 vUv; uniform sampler2D tB; uniform float uA, uW; uniform vec2 uPx;
      float a(vec2 o){ return min(texture2D(tB, vUv + o * uPx).a, 1.); }
      void main(){
        vec4 t = texture2D(tB, vUv); float d = clamp(t.a, 0., 1.), k = uA * smoothstep(-.001, uW, vUv.y);
        float s = (a(vec2(0., 3.)) + a(vec2(4., 5.)) + a(vec2(-4., 5.)) + a(vec2(0., 8.)) + a(vec2(7., 2.)) + a(vec2(-7., 2.))) / 6. * .42 * (1. - d);
        vec3 c = d > .004 ? sRGBTransferOETF(vec4(ACESFilmicToneMapping(max(t.rgb, 0.) / d), 1.)).rgb : vec3(0.);
        gl_FragColor = vec4(c * d, d + s) * k;
      }` });
  const tafel = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat), tSzene = new THREE.Scene(), tKam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); tafel.frustumCulled = false; tSzene.add(tafel);
  const G = new THREE.Color(), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4();

  /* Auf die eigene Ebene und zurück. Fell lässt am Tisch das Alpha leer (optik.js), hier zählt es als deckend. */
  function ebene(f, an) {
    f.group.traverse((o) => {
      o.layers.set(an ? EIGEN : 0); if (an && o.isMesh) { o.userData.empf = o.receiveShadow; o.receiveShadow = false; } else if (o.isMesh && o.userData.empf !== undefined) { o.receiveShadow = o.userData.empf; delete o.userData.empf; }
      const m = o.material; if (m && m.userData && m.userData.film) m.userData.film.value = an ? 1 : 0; if (!m || !m.userData || !m.userData.fell) return;
      if (an && !m.userData.alt) { m.userData.alt = [m.blendEquationAlpha, m.blendSrcAlpha, m.blendDstAlpha]; m.blendEquationAlpha = THREE.MaxEquation; m.blendSrcAlpha = m.blendDstAlpha = THREE.OneFactor; }
      else if (!an && m.userData.alt) { [m.blendEquationAlpha, m.blendSrcAlpha, m.blendDstAlpha] = m.userData.alt; delete m.userData.alt; }
    });
  }
  function ende(q) { zeigt.splice(zeigt.indexOf(q), 1); if (q.arm) q.f.nurArm(false); ebene(q.f, false); halter.remove(q.f.group); q.f.group.visible = true; q.f.setMood('ruhig'); frei.push(q.bild); if (q.fertig) q.fertig(); }

  const neuesBild = () => { const samples = S.nach.glatt ? 4 : 0, b = frei.pop(); if (b && b.samples === samples) return b; if (b) b.dispose(); return new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples, generateMipmaps: false }); };
  function setz(f) { scene.traverse((o) => { if (o.isLight) o.layers.enable(EIGEN); }); f.group.visible = true; f.group.position.set(x, S.TABLE_Y, z); f.group.scale.setScalar(gross); halter.add(f.group); ebene(f, true); }

  /* Der eigene Arm beim High Five. Die kleine Kamera sitzt dort, wo die Figur ihre Augen hat, und schaut nach vorn. Damit die Hand genau die
     des anderen trifft, wird das Bild zum Schlag hin so verschoben, dass beide Handflächen übereinander liegen; der Öffnungswinkel macht
     die eigene Hand eine Spur größer als die drüben, weil sie näher ist. */
  const o3 = {}, HP = new THREE.Vector3(), eile = (q, now) => { const r = now - q.treffer; return AUSHOLEN + (r < 0 ? r / 1000 * Math.min(AUSHOLEN / q.rest, 2) : r / 1000); };
  function armKamera(q) {
    const { W, H } = S.view, a = q.f.arme[0], k = sanft(eng((q.T - AUSHOLEN + 0.5) / 0.46)); if (q.T < AUSHOLEN + 0.12 && q.wo(o3)) { q.x = o3.x; q.y = o3.y; q.cm = o3.cm; }
    kam.aspect = W / H; kam.near = 3; kam.position.set(1, q.auge, -AUGE).multiplyScalar(gross).add(HP.set(x, S.TABLE_Y, z)); halter.updateMatrixWorld(true); halter.localToWorld(kam.position); kam.up.set(0, 1, 0);
    kam.lookAt(halter.localToWorld(HP.set(1, q.auge, 60).multiplyScalar(gross).add(blick.set(x, S.TABLE_Y, z)))); kam.updateMatrixWorld(true); blick.copy(kam.position);
    kam.fov = Math.min(100, Math.max(40, 2 * Math.atan(1 / ((AUGE + 30) * q.cm * 1.12 * Math.min(1, 1 / (q.f.handmass || 1)))) * 180 / Math.PI)); kam.updateProjectionMatrix();
    HP.set(0, 0, 5).applyQuaternion(a.q).add(a.p); if (a.d) HP.add(a.d); q.f.group.updateWorldMatrix(true, false); q.f.group.localToWorld(HP).project(kam);
    if (k >= 1 && q.dx !== undefined && q.T > AUSHOLEN + 0.03) { /* nach dem Schlag federt die Hand frei zurück */ } else { q.dx = (q.x - HP.x) * k; q.dy = (q.y - HP.y) * k; }
    kam.projectionMatrix.premultiply(M3.makeTranslation(q.dx, q.dy, 0)); kam.projectionMatrixInverse.copy(kam.projectionMatrix).invert();
  }

  /* Wo sie steht, in Punkten auf dem Schirm: Mitte ihres unteren Randes, Größe, Drehung im Uhrzeigersinn */
  function lage(seite) {
    const { W, H, g } = S.view;
    if (S.tisch()) {                                                   // zwischen dem Zettel und dem Stein auf der Linie; ist es dort zu eng (Tablet), neben dem Stein, auf der freieren Seite
      const lang = Math.max(W, H), r = lang / 2 - 70 * g, voll = Math.min(Math.min(W, H) * 0.42, lang * 0.2), platz = r - S.TI.R * 0.87, knapp = platz < voll * 0.75, h = knapp ? voll * 0.75 : Math.min(voll, platz);
      const w = S.drehung(seite) * Math.PI / 180, d = S.G.aimDisc, s = d && d.owner === seite && d.x * (seite ? -1 : 1) < -1 ? 1 : -1, q = knapp ? s * (h * 0.5 + 18 * g) : 0;
      return { x: W / 2 - Math.sin(w) * r + Math.cos(w) * q, y: H / 2 + Math.cos(w) * r + Math.sin(w) * q, h, w };
    }
    return { x: W / 2, y: H, h: H >= W ? Math.min(H * 0.25, W * 0.56) : H * 0.4, w: 0 };
  }
  /* Beim allerersten Bild einer Figur auf dieser Ebene muss die Grafikkarte ihre Stoffe übersetzen und Muster und Formen laden: Das stockt
     spürbar. Darum geschieht es vorab in einem ruhigen Moment, Stück für Stück, in ein winziges Bild. */
  const warm = new WeakSet(); let waermt = false;
  async function waerme(f, ruhig) {
    if (waermt || warm.has(f) || !S.nach.ok() || zeigt.length) return; waermt = true;
    const klein = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: false }), g = f.group;
    /* Sitzt sie gerade am Tisch, wird sie nur für diesen Augenblick umgestellt; zu sehen ist davon nichts. */
    const mit = (tu) => { const grund = scene.background, vor = g.parent, da = g.visible, p = g.position.clone(), s = g.scale.clone(), ziel = renderer.getRenderTarget(), schatten = renderer.shadowMap.needsUpdate; setz(f); scene.background = null; renderer.shadowMap.needsUpdate = false; renderer.setRenderTarget(klein);
      try { return tu(); } finally { renderer.setRenderTarget(ziel); renderer.shadowMap.needsUpdate = schatten; scene.background = grund; ebene(f, false); if (vor) vor.add(g); else halter.remove(g); g.visible = da; g.position.copy(p); g.scale.copy(s); } };
    const pause = (ms) => new Promise((ok) => setTimeout(ok, ms)), dran = async () => { do await pause(60); while (!zeigt.length && !ruhig()); return !zeigt.length; };
    try {
      const muster = new Set(); g.traverse((o) => { const m = o.material; if (m) for (const v of [...Object.values(m), ...Object.values(m.uniforms || {}).map((q) => q && q.value)]) if (v && v.isTexture && v.image) muster.add(v); });
      await mit(() => renderer.compileAsync(g, kam, scene));
      for (const t of muster) { if (!await dran()) return; renderer.initTexture(t); }
      if (!await dran()) return; mit(() => { const auto = renderer.autoClear; renderer.autoClear = true; kam.near = 40; kam.fov = 20; kam.aspect = 1; kam.updateProjectionMatrix(); kam.position.set(x, S.TABLE_Y + 40, z + 220); halter.updateMatrixWorld(true); halter.localToWorld(kam.position); kam.lookAt(halter.localToWorld(blick.set(x, S.TABLE_Y + 35, z))); renderer.render(scene, kam); renderer.autoClear = auto; }); warm.add(f);
    } catch (e) { warm.add(f); } finally { klein.dispose(); waermt = false; }
  }
  const KLEIN = 1.36;                                                  // Breite zu Höhe des kleinen Bildes: Platz für winkende Arme

  return {
    lage, waerme, warm: (f) => warm.has(f),
    /* Eine Figur groß auf der Bühne (auftritt.js), bis ende(f): o.orte() nennt, wo sie steht (wie lage, auch mehrmals), o.breit das Seitenverhältnis des
       Bildes, o.ab und o.um den Ausschnitt in Teilen ihrer Höhe, o.dreh, wie weit sie zur Seite schaut, o.weich, wie weit sie unten ausläuft, o.vorher zeichnet den Grund dahinter. */
    buehne(f, stimmung, hoch, fertig, o) {
      if (!S.nach.ok()) return false;
      for (const q of zeigt.slice()) if (q.f === f || !q.o) ende(q);
      setz(f); const now = performance.now(), q = { f, o, bild: neuesBild(), sek: 1e9, fertig, hoch: hoch * gross, t0: now, vor: now, zuletzt: 0, a: 0, weg: false };
      zeigt.push(q); this.kamera(q); f.setGreif(null); f.setUmsehen(0, 0, 0); f.setMood('ruhig'); f.update(now / 1000, blick, true); f.setMood(stimmung); return true;
    },
    fest: () => zeigt.some((q) => q.o),
    laeuft: (f) => (f ? zeigt.some((q) => q.f === f) : zeigt.length > 0),
    /* hoch: Scheitel über dem Tisch bei Größe 1. Gibt false zurück, wenn diese Grafikkarte das nicht kann. */
    zeige(f, stimmung, sek, seite, hoch, fertig) {
      if (!S.nach.ok()) return false;
      for (const q of zeigt.slice()) if (q.f === f || q.seite === seite) ende(q);
      setz(f);
      const bild = neuesBild();
      const q = { f, seite, bild, sek, fertig, hoch: hoch * gross, t0: performance.now(), vor: performance.now(), zuletzt: 0, a: 0, weg: false };
      zeigt.push(q); this.kamera(q); f.setGreif(null); f.setUmsehen(0, 0, 0); f.setMood('ruhig'); f.update(q.t0 / 1000, blick, true); f.setMood(stimmung); return true;
    },
    /* wo(aus): Ort der anderen Handfläche auf dem Schirm, -1 bis 1, und Größe eines Zentimeters dort */
    hand(f, treffer, wo, seite, fertig) {
      if (!S.nach.ok() || !f.nurArm || !wo(o3)) return false;
      for (const q of zeigt.slice()) ende(q);
      const now = performance.now(); setz(f); f.nurArm(true); const bild = neuesBild();
      const q = { arm: true, f, seite, bild, fertig, wo, treffer, rest: Math.max(0.3, (treffer - now) / 1000), T: 0, uhr: now / 1000, auge: 46, zuletzt: 0, a: 1, vor: now, x: o3.x, y: o3.y, cm: o3.cm };
      zeigt.push(q); f.setGreif(null); f.setUmsehen(0, 0, 0); f.setMood('ruhig'); f.update(q.uhr, blick, true); q.start = eile(q, now); f.setMood('ichschlag'); armKamera(q); return true;
    },
    ende(f) { for (const q of zeigt.slice()) if (!f || q.f === f) ende(q); },
    kamera(q) {
      const o = q.o || {}, unten = S.TABLE_Y + q.hoch * (o.ab === undefined ? 0.1 : o.ab), h = q.hoch * (o.um || 1.22), y = unten + h / 2, d = h / 2 / Math.tan(10 * Math.PI / 180), w = o.dreh || 0;
      kam.near = 40; kam.fov = 20; kam.aspect = o.breit || KLEIN; kam.updateProjectionMatrix(); kam.position.set(x + Math.sin(w) * d, y + d * 0.06, z + Math.cos(w) * d); halter.updateMatrixWorld(true); halter.localToWorld(kam.position); kam.up.set(0, 1, 0); kam.lookAt(halter.localToWorld(blick.set(x, y, z))); kam.updateMatrixWorld(true); blick.copy(kam.position);
    },
    takt(now) {
      for (const q of zeigt.slice()) {
        if (q.arm) { q.T = eile(q, now); if (S.ptr.mode === 'stroke' || S.ptr.mode === 'grab' || q.T > AUSHOLEN + 0.75) { ende(q); continue; } q.f.update(q.uhr + q.T - q.start, blick); armKamera(q); continue; }
        const t = (now - q.t0) / 1000; if (!q.o && (S.ptr.mode === 'stroke' || S.ptr.mode === 'grab')) q.weg = true;      // jetzt wird geschnipst: den Platz räumen
        const dt = Math.max(0, now - q.vor) / 1000, zu = q.weg || t > q.sek; q.vor = now;
        q.a = zu ? q.a - dt / (q.weg ? 0.12 : ZU) : Math.min(1, q.a + Math.min(0.1, dt) / AUF); if (zu && q.a <= 0) { ende(q); continue; }
        this.kamera(q); q.f.update(now / 1000, blick);
      }
    },
    /* Nach dem fertigen Bild des Spiels */
    zeichne() {
      if (!zeigt.length) return;
      const now = performance.now(), { W, H } = S.view, voll = Math.min(renderer.getPixelRatio(), 2), auto = renderer.autoClear, schatten = renderer.shadowMap.needsUpdate;
      for (const q of zeigt) {
        if (q.o && q.o.vorher) q.o.vorher();
        const orte = q.o ? q.o.orte() : [q.arm ? { x: W / 2, y: H, h: H, w: 0 } : lage(q.seite)], l = orte[0], BREIT = q.arm ? W / H : q.o ? q.o.breit : KLEIN, dpr = q.arm ? Math.min(voll, 1.5) : voll, b = Math.round(l.h * BREIT * dpr), h = Math.round(l.h * dpr), k = sanft(eng(q.a));
        if (q.bild.width !== b || q.bild.height !== h) { q.bild.setSize(b, h); q.zuletzt = 0; }
        if (q.arm || now - q.zuletzt >= TAKT) {
          q.zuletzt = now; if (q.arm) armKamera(q); else this.kamera(q);
          const grund = scene.background, ca = renderer.getClearAlpha(); renderer.getClearColor(G); scene.background = null; renderer.setClearColor(0x000000, 0); renderer.shadowMap.needsUpdate = false; renderer.autoClear = true;
          for (const o of zeigt) o.f.group.visible = o === q;
          renderer.setRenderTarget(q.bild); renderer.render(scene, kam);
          for (const o of zeigt) o.f.group.visible = true;
          scene.background = grund; renderer.setClearColor(G, ca);
        }
        u.tB.value = q.bild.texture; u.uA.value = q.o && q.o.alpha ? k * q.o.alpha() : k; u.uW.value = q.arm ? 0 : q.o ? q.o.weich : 0.12; u.uPx.value.set(dpr / b, dpr / h); u.toneMappingExposure.value = renderer.toneMappingExposure;
        renderer.autoClear = false; renderer.setRenderTarget(null);
        for (const l of orte) {                                        // Einheitsquadrat auf den Schirm: Größe, an den unteren Rand, gedreht, an seinen Platz
          const zoom = 0.86 + 0.14 * k; M1.makeScale(l.h * BREIT * zoom, l.h * zoom, 1); M2.makeTranslation(0, l.h * zoom / 2 - (1 - k) * l.h * 0.18, 0); M3.makeRotationZ(-l.w); u.uM.value.makeScale(2 / W, 2 / H, 1).multiply(M2.clone().makeTranslation(l.x - W / 2, H / 2 - l.y, 0)).multiply(M3).multiply(M2).multiply(M1);
          renderer.render(tSzene, tKam);
        }
      }
      renderer.autoClear = auto; renderer.shadowMap.needsUpdate = schatten;
    }
  };
}
