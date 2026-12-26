// Der Computergegner ohne Browser: spielt ganze Runden gegen sich selbst und zählt, was herauskommt.
// Aufruf: node werkstatt/test/computer.test.mjs [Runden]
import { createRequire } from 'module';
import { readFileSync } from 'fs';
createRequire(import.meta.url)('../../physics.js');
const { denke, streue, STAERKEN } = await import('data:text/javascript;base64,' + readFileSync(new URL('../../computer.js', import.meta.url)).toString('base64'));
const K = globalThis.CrokCore, C = K.C, st = STAERKEN.mittel, MAX = 290 * 1.4 / (1 + C.MASS / 15), rnd = K.mulberry(4711), N = +process.argv[2] || 12;
let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FEHLER', n, x); };
const z = { schuss: 0, gueltig: 0, leer: 0, leer20: 0, zwanzig: 0, ms: 0, msMax: 0, stueck: 0, punkte: [], tempo: 0, imFeld: true, platz: true };
for (let r = 0; r < N; r++) {
  const w = K.makeWorld(); w.silent = true; const tw = [0, 0];
  for (let i = 0; i < 16; i++) {
    const s = (i + r) % 2, phi = K.freePhi(w, s, 0, null), q = K.shotPos(s, phi), d = K.addDisc(w, s, q.x, q.z); d.phi = phi;
    const leer = !w.discs.some((o) => o.st === K.BOARD && o.owner !== s), t0 = performance.now(), g = denke(K, w, d, st, MAX, rnd);
    let e, t = performance.now(); do { e = g.next(); const n = performance.now(); z.stueck = Math.max(z.stueck, n - t); t = n; } while (!e.done);
    const ms = performance.now() - t0; z.ms += ms; z.msMax = Math.max(z.msMax, ms);
    const p = e.value, a = streue(p, st, MAX, rnd);
    if (Math.abs(p.phi) > C.PHI_MAX + 1e-9 || Math.abs(Math.hypot(p.x, p.z) - C.R_LINE) > 0.01) z.imFeld = false; if (!K.placementFree(w, p.x, p.z, d)) z.platz = false;
    z.tempo = Math.max(z.tempo, a.v); d.x = p.x; d.z = p.z; d.vx = a.ux * a.v; d.vz = a.uz * a.v; K.beginShot(w, d);
    for (let k = 0; k < 200 && !K.atRest(w); k++) K.advance(w, 0.1);
    const res = K.resolve(w); z.schuss++; if (res.valid) z.gueltig++; for (const o of res.scored) { tw[o.owner]++; if (o.owner === s) z.zwanzig++; }
    if (leer) { z.leer++; if (res.scored.some((o) => o.owner === s)) z.leer20++; }
    for (const o of [...res.scored, ...res.foul, ...res.line]) o.st = K.GONE; w.discs = w.discs.filter((o) => o.st === K.BOARD);
  }
  const b = K.boardScore(w); z.punkte.push(b[0] + 20 * tw[0], b[1] + 20 * tw[1]);
}
const pro = (a, b) => Math.round(100 * a / b), m = z.punkte.reduce((a, b) => a + b, 0) / z.punkte.length;
console.log(`${z.schuss} Schüsse: gültig ${pro(z.gueltig, z.schuss)} %, 20 bei freiem Brett ${pro(z.leer20, z.leer)} % (${z.leer}), 20 überhaupt ${pro(z.zwanzig, z.schuss)} %, Punkte je Seite und Runde ${m.toFixed(1)}, Rechnen ${(z.ms / z.schuss).toFixed(0)} ms im Mittel, ${z.msMax.toFixed(0)} höchstens, längstes Stück ${z.stueck.toFixed(1)} ms`);
ok('Stein immer auf der Linie im eigenen Viertel', z.imFeld); ok('Stein nie auf einem anderen', z.platz); ok('nie schneller als ein Finger', z.tempo <= MAX);
ok('Mittel: trifft meist, aber nicht immer', pro(z.gueltig, z.schuss) >= 65 && pro(z.gueltig, z.schuss) <= 92);
/* Stärken gegeneinander: Leicht verliert die meisten Runden gegen Mittel, Schwer gewinnt sie */
function duell(a, b, n) {
  let sieg = 0; for (let r = 0; r < n; r++) {
    const w = K.makeWorld(); w.silent = true; const tw = [0, 0];
    for (let i = 0; i < 16; i++) {
      const s = (i + r) % 2, q0 = STAERKEN[s ? b : a], phi = K.freePhi(w, s, 0, null), q = K.shotPos(s, phi), d = K.addDisc(w, s, q.x, q.z); d.phi = phi;
      const g = denke(K, w, d, q0, MAX, rnd); let e; do e = g.next(); while (!e.done);
      const h = streue(e.value, q0, MAX, rnd); d.x = h.x; d.z = h.z; d.vx = h.ux * h.v; d.vz = h.uz * h.v; K.beginShot(w, d); for (let k = 0; k < 200 && !K.atRest(w); k++) K.advance(w, 0.1);
      const res = K.resolve(w); for (const o of res.scored) tw[o.owner]++; for (const o of [...res.scored, ...res.foul, ...res.line]) o.st = K.GONE; w.discs = w.discs.filter((o) => o.st === K.BOARD);
    }
    const p = K.boardScore(w), x = p[0] + 20 * tw[0], y = p[1] + 20 * tw[1]; sieg += x > y ? 1 : x === y ? 0.5 : 0;
  } return pro(sieg, n);
}
{ const l = duell('leicht', 'mittel', 60), s = duell('schwer', 'mittel', 60); console.log(`Runden gegen Mittel: Leicht ${l} %, Schwer ${s} %`); ok('Leicht ist leichter als Mittel', l < 35); ok('Schwer ist schwerer als Mittel', s > 65); }
process.exit(bad ? 1 : 0);
