/* Die beiden Figuren werden gefeiert, zweimal je Partie:
   - vor dem ersten Stein stehen sie sich gegenüber, jede vor der Farbe ihrer Steine (gegenueber)
   - am Ende der Partie steht vorn, wer gewonnen hat, und jubelt; die andere Figur klatscht dahinter (sieg).
   Es sind dieselben Figuren wie am Tisch, gezeichnet von eigen.js; ein neues Modell braucht hier also nichts. Währenddessen wird der Tisch
   nicht gezeichnet, das spart mehr, als die zweite Figur kostet. Alles ist nur Bild: Die Partie läuft darunter weiter, auch auf zwei Geräten.
   Liegt das Gerät flach zwischen zwei Leuten, sieht jeder es von seiner Seite aus richtig herum.
   Braucht window.__szene; game.js ruft je Bild takt() und zeichne(). */
const S = window.__szene, { THREE, renderer } = S, $ = (i) => document.getElementById(i), wurzel = $('auftritt');
const VS = 2.7, WARTE = 1.6, TISCH = 4.2;       // Sekunden: so lange stehen sie sich gegenüber; so lange wird auf ein Modell gewartet; so lange dauert die Feier am Tisch
const bild = new THREE.TextureLoader().load('ui/raum.webp'); bild.colorSpace = THREE.NoColorSpace;

/* ---------- der Grund: die unscharfe Stube, eingefärbt ---------- */
const u = { tB: { value: bild }, uF: { value: new THREE.Color() }, uG: { value: new THREE.Vector4() }, uM: { value: new THREE.Vector2() }, uT: { value: 0 }, uA: { value: 1 }, uSieg: { value: 0 }, uV: { value: 1 } };
const mat = new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, transparent: true,
  vertexShader: 'varying vec2 p; void main(){ p = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  /* uG: eine Gerade (Normale, Abstand); nur was davor liegt, wird gemalt, mit goldener Kante. Beim Sieg stattdessen Strahlen um uM. */
  fragmentShader: `varying vec2 p; uniform sampler2D tB; uniform vec3 uF; uniform vec4 uG; uniform vec2 uM; uniform float uT, uA, uSieg, uV;
    void main(){
      vec2 q = vec2((p.x - .5) * max(uV, .58) / 1. + .5, p.y); vec3 r = texture2D(tB, vec2(clamp(q.x, 0., 1.), q.y)).rgb; float l = dot(r, vec3(.3, .55, .15));
      vec2 d = (p - uM) * vec2(uV, 1.); float w = length(d), rand = 1.; vec3 c;
      if (uSieg > .5) {
        float s = smoothstep(.42, .5, abs(fract(atan(d.y, d.x) / 6.2832 * 14. + uT * .12) - .5) * 1.0 + .22);
        c = mix(uF * 1.45 + .06, uF * .3, smoothstep(.05, .72, w)) * (.8 + .35 * l); c += (uF * .6 + .05) * s * smoothstep(.62, .1, w) * .38;
      } else {
        float a = dot(p, uG.xy) - uG.z; if (a < -.002) discard; rand = smoothstep(-.002, .0, a);
        c = mix(uF * 1.25 + .03, uF * .6, smoothstep(0., .8, w)) * (.62 + .7 * l); c = mix(vec3(1., .80, .36), c, uG.w > .5 ? smoothstep(.004, .0065, a) : 1.);
      }
      gl_FragColor = vec4(c, uA * rand);
    }` });
const tafel = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), sz = new THREE.Scene(), kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); tafel.frustumCulled = false; sz.add(tafel);
const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), farbe = (s, ziel) => { const c = css('--b' + s) || '#234f9a'; ziel.setRGB(...[1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255), THREE.LinearSRGBColorSpace); };      // so gemeint, wie es auf dem Schirm steht
function grund(s, g, mitte, sieg) {
  farbe(s, u.uF.value); u.uG.value.set(...g); u.uM.value.set(...mitte); u.uSieg.value = sieg ? 1 : 0; u.uA.value = A.a; u.uV.value = S.view.W / S.view.H;
  const auto = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(null); renderer.render(sz, kam); renderer.autoClear = auto;
}

/* ---------- Ablauf ---------- */
let A = null, ganz = false;                      // A: der laufende Auftritt { art, t, a, weg, da: [Figur je Seite], … }
const sitz = () => window.__sitz, alpha = () => A.a;
const flach = () => S.tisch();
/* Wo die Figur der Person s steht. h: Höhe ihres Bildes. */
/* Hereinkommen: schnell los, ein Stück zu weit, zurück an den Platz */
const herein = (t, dauer, zuviel = 1.3) => { const v = Math.min(1, Math.max(0, t / dauer)) - 1; return 1 + (zuviel + 1) * v * v * v + zuviel * v * v; };
function ortVs(s) {
  const { W, H } = S.view, vorn = s === A.ich, quer = W > H;
  if (A.flach) { const w = S.drehung(s) * Math.PI / 180, r = Math.max(W, H) / 2, k = Math.min(W, H); return [{ x: W / 2 - Math.sin(w) * r, y: H / 2 + Math.cos(w) * r, h: Math.min(k * 0.86, r * 0.84), w }]; }
  const rein = (1 - herein(A.t - (vorn ? 0.12 : 0), 0.5, 0.9)) * W * 0.55; let h, x, y;
  if (quer) { h = H * 0.92; x = vorn ? W * 0.27 : W * 0.73; y = H * 1.02; }
  else { h = Math.min(W * (vorn ? 0.98 : 1.08), H * 0.52); x = vorn ? W * 0.31 : W * 0.68; y = vorn ? H * 1.015 : Math.max(H * 0.02 + h, H * 0.522); }      // die hintere Figur reicht unten bis an die Grenze, sonst schwebt ihr Rand
  return [{ x: x + (vorn ? -rein : rein), y, h, w: 0 }];
}
function geradeVs() {                            // die Grenze zwischen beiden, in Teilen des Schirms von unten links; davor steht, wer hier spielt
  if (A.flach) { const w = S.drehung(0) * Math.PI / 180, n = [-Math.sin(w), -Math.cos(w)]; return [n[0], n[1], (n[0] + n[1]) * 0.5, 1]; }
  if (S.view.W > S.view.H) { const n = [-1, 0.16]; return [...n, -0.5 + 0.08, 1]; }
  const n = [0.12, -1]; return [...n, 0.12 * 0.5 - 0.53, 1];
}
function startVs() {
  const v = A.flach ? 0 : A.ich, h = 1 - v, o = (s) => ({ orte: () => ortVs(s), breit: A.flach ? 1.2 : 1.6, ab: 0.2, um: 1.0, dreh: A.flach ? 0 : s === v ? 0.3 : -0.3, weich: 0.02, alpha });
  for (const s of [h, v]) if (!A.da[s]) return;
  A.los = true; A.t = 0;
  A.fig = [];
  A.fig[h] = sitz().buehne(h, 'winkt', { ...o(h), vorher: () => grund(h, [0, 0, -1, 0], A.flach ? [0.5, 0.5] : [0.75, 0.85]) });
  A.fig[v] = sitz().buehne(v, S.M() && S.M().ki ? 'bizeps' : 'winkt', { ...o(v), vorher: () => grund(v, geradeVs(), A.flach ? [0.5, 0.5] : [0.25, 0.15]) });
  if (!A.fig[0] || !A.fig[1]) schluss(true);
}
function ortSieg(gross) {
  const auf = 1 - herein(A.t - (gross ? 0 : 0.18), 0.5, 1.1);
  const { W, H } = S.view, quer = W > H, unten = $('round').classList.contains('sieg') ? $('round').querySelector('.card').getBoundingClientRect() : { top: H * 0.66, left: W };
  if (A.flach) return [0, 1].map((s) => { const w = S.drehung(s) * Math.PI / 180, r = Math.max(W, H) / 2, k = Math.min(W, H), dx = gross ? 0 : k * 0.33; return { x: W / 2 - Math.sin(w) * r + Math.cos(w) * dx, y: H / 2 + Math.cos(w) * r + Math.sin(w) * dx, h: Math.min(k * 0.8, r * 0.74) * (gross ? 1 : 0.5), w }; });
  if (quer) { const b = unten.left; return [{ x: b * (gross ? 0.42 : 0.82), y: H + auf * H * 0.3, h: gross ? H * 0.88 : H * 0.5, w: 0 }]; }
  const oben = 58 * S.view.g, h = Math.min(W * 1.04, unten.top + 26 - oben); return [{ x: W * (gross ? 0.42 : 0.84), y: unten.top + 26 + auf * h * 0.35, h: gross ? h : h * 0.52, w: 0 }];
}
function startSieg() {
  if (!A.da[0] || !A.da[1]) return;
  const g = A.sieger, v = 1 - g; A.los = true; A.t = 0; A.fig = [];
  A.fig[g] = sitz().buehne(g, 'jubelt', { orte: () => ortSieg(true), breit: 1.3, ab: 0, um: 1.26, dreh: 0.08, weich: 0.2, alpha, vorher: () => grund(g, [0, 0, 0, 0], S.view.W > S.view.H && !A.flach ? [0.27, 0.5] : A.flach ? [0.5, 0.5] : [0.44, 0.62], true) });
  A.fig[v] = sitz().buehne(v, 'schade', { orte: () => ortSieg(false), breit: 1.05, ab: 0.02, um: 1.12, dreh: -0.25, weich: 0.2, alpha });
  if (!A.fig[0] || !A.fig[1]) schluss(true);
}
/* Beide Modelle müssen da sein; das eigene ist es meist schon. Kommt eines nicht rechtzeitig, fällt der Auftritt aus. */
async function holen(a) { const { lade, bereit } = await import('./figuren.js'); for (const s of [0, 1]) { const w = sitz().werIst(s); (bereit(w) ? Promise.resolve() : lade(w)).then(() => { a.da[s] = true; }, () => {}); } }
function beginne(o) { if (A) schluss(true); if (!sitz() || !S.nach.ok()) return false; A = { t: 0, a: 0, wart: 0, weg: false, da: [], fig: null, ich: S.seat(), flach: flach(), ...o }; holen(A); return true; }

function schilder(titel) {                       // Namen und Steine neben den Figuren
  wurzel.className = A.art + (A.flach ? ' flach' : ''); wurzel.replaceChildren(); const M = S.M(), L = S.STEINE;
  const teil = (cls, dreh, ...k) => { const d = document.createElement('div'); d.className = cls; if (dreh !== null) d.style.setProperty('--w', dreh + 'deg'); d.append(...k); wurzel.append(d); return d; };
  const e = (t, text) => { const q = document.createElement(t); q.textContent = text; return q; };
  if (A.art === 'vs') for (const s of [0, 1]) { const i = new Image(); i.src = 'ui/stein' + M.steine[s] + '.webp'; i.alt = ''; teil('wer ' + (A.flach ? 'am' : s === A.ich ? 'ich' : 'er'), A.flach ? S.drehung(s) : null, i, e('b', S.nameOf(s)), e('span', 'mit ' + L[M.steine[s]].name)).style.setProperty('--l', Math.max(5, S.nameOf(s).length * 0.62)); }
  else for (const s of A.flach ? [0, 1] : [0]) teil('titel', A.flach ? S.drehung(s) : null, e('b', titel));
  wurzel.hidden = false;
}
function schluss(sofort) {
  if (!A) return; if (!sofort) { A.weg = true; return; }
  const a = A; A = null; ganz = false; wurzel.hidden = true; if (a.fig) for (const f of a.fig) if (f) sitz().eigen.ende(f); $('app').classList.remove('aufDerBuehne'); S.dirty(); if (a.danach) a.danach();
}
addEventListener('pointerdown', (e) => { if (A && A.los && A.art === 'vs' && A.t > 0.35) schluss(); else if (A && A.los && A.flach && A.t > 0.8) schluss(); }, true);

window.__auftritt = {
  /* Vor dem ersten Stein. Gibt zurück, um wie viele Sekunden der erste Zug warten sollte. */
  gegenueber() { return beginne({ art: 'vs' }) ? VS : 0; },
  /* Am Ende der Partie; bleibt stehen, bis schluss() kommt, am Tisch geht es von selbst vorbei */
  sieg(sieger, titel) { return beginne({ art: 'sieg', sieger, titel }); },
  schluss, laeuft: () => (A ? A.art : ''), voll: () => ganz,
  takt(dt) {
    if (!A) return;
    if (!A.los) { if ((A.wart += dt) > WARTE + (A.art === 'sieg' ? 3 : 0)) return schluss(true); if (A.art === 'vs') startVs(); else startSieg(); if (!A || !A.los) return; schilder(A.titel); $('app').classList.add('aufDerBuehne'); }
    A.t += dt; u.uT.value += dt; if (A.art === 'vs' ? A.t > VS || !S.M() : A.flach && (A.t > TISCH || !S.TI.ende)) A.weg = true; if (A.art === 'sieg' && (!S.M() || S.M().phase !== 'matchEnd')) A.weg = true;
    A.a = A.weg ? A.a - dt / 0.3 : Math.min(1, A.a + dt / 0.2); wurzel.style.opacity = Math.max(0, A.a); if (A.weg && A.a <= 0) return schluss(true);
    ganz = A.a >= 1;
    if (A.art === 'sieg' && !A.ruhig && A.t > 2.4) { A.ruhig = 1; A.fig[1 - A.sieger].setMood('klatscht'); }
    if (A.art === 'sieg' && A.ruhig === 1 && !A.stolz && A.t > 3) { A.stolz = true; A.fig[A.sieger].setMood('bizeps'); }
    if (A.art === 'sieg' && A.ruhig === 1 && A.t > 5.8) { A.ruhig = 2; for (const f of A.fig) f.setMood('ruhig'); }
  }
};
