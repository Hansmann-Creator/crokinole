/* Der Computergegner: sucht einen Schuss, indem er mögliche Schüsse in einer Kopie des Bretts mit derselben Physik durchspielt.
   Reine Rechnung ohne Bildschirm; wann er zieht und wie die Figur dabei greift, steht bei `ki` in game.js.
   - Er kennt nur, was auf dem Brett liegt, und schießt mit denselben Grenzen wie ein Finger (max).
   - Die Stärke steckt allein in der Streuung der Hand: Richtung (winkel, Bogenmaß) und Tempo (tempo, Anteil), beide als
     Standardabweichung. Mit genau dieser Streuung wägt er auch ab: Ein sicherer Treffer schlägt einen, der nur perfekt gelingt.
   - denke() ist ein Generator und gibt nach jedem kleinen Stück Rechnung ab, damit das Bild nicht stockt. Er liefert
     nach jedem Stück das bisher Beste, so darf der Aufrufer jederzeit abbrechen. */
export const STAERKEN = {
  /* In 120 Runden gegen Mittel holte Leicht rund jede achte, Schwer gut vier von fünf (werkstatt/test/computer.test.mjs vergleicht). */
  leicht: { winkel: 0.07, tempo: 0.16, breit: 40, tief: 4, proben: 4 },
  schwer: { winkel: 0.02, tempo: 0.055, breit: 170, tief: 10, proben: 10 },
  mittel: { winkel: 0.042, tempo: 0.1, breit: 110, tief: 7, proben: 8 }      // breit: durchgespielte Ideen, tief: davon genauer geprüft, je mit so vielen Proben
};
const gauss = (rnd) => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.283185307 * rnd());
export function streue(s, st, max, rnd) {
  const a = gauss(rnd) * st.winkel, v = Math.min(max, Math.max(15, s.v * (1 + gauss(rnd) * st.tempo)));
  return { phi: s.phi, x: s.x, z: s.z, ux: s.ux * Math.cos(a) - s.uz * Math.sin(a), uz: s.ux * Math.sin(a) + s.uz * Math.cos(a), v };
}
/* Liegt auf dem Weg von (x, z) nach (x + ux * l, z + uz * l) etwas im Weg? */
function frei(K, steine, s, l, ziel, kz) {
  const quer = (px, pz, r) => { const dx = px - s.x, dz = pz - s.z, t = dx * s.ux + dz * s.uz; return t > 0 && t < l && Math.abs(dx * s.uz - dz * s.ux) < r; };
  if (kz && quer(kz.x, kz.z, K.C.R_DISC + K.C.R_KATZE)) return false;
  for (const p of K.PEGS) if (quer(p.x, p.z, K.C.R_DISC + K.C.R_PEG)) return false;
  for (const d of steine) if (d !== ziel && quer(d.x, d.z, 2 * K.C.R_DISC)) return false;
  return true;
}
function ideen(K, welt, stein, st, max, rnd) {
  const C = K.C, ich = stein.owner, steine = welt.discs.filter((d) => d.st === K.BOARD && d !== stein), fremde = steine.filter((d) => d.owner !== ich);
  const plaetze = [], klar = [], rest = [], tempoFuer = (weg, nach) => Math.sqrt(2 * C.DECEL * Math.max(1, weg) + nach * nach);
  for (let i = -4; i <= 4; i++) {
    const phi = K.freePhi(welt, ich, (i + (rnd() - 0.5) * 0.7) / 4 * C.PHI_MAX, stein), q = K.shotPos(ich, phi);
    if (K.placementFree(welt, q.x, q.z, stein)) plaetze.push({ phi, x: q.x, z: q.z });
  }
  const dazu = (p, zx, zz, ziel, v) => {
    const l = Math.hypot(zx - p.x, zz - p.z), s = { phi: p.phi, x: p.x, z: p.z, ux: (zx - p.x) / l, uz: (zz - p.z) / l, v: Math.min(max, v) };
    (frei(K, steine, s, l, ziel, welt.katze) ? klar : rest).push(s);
  };
  for (const p of plaetze) {
    if (!fremde.length) for (const nach of [0, C.V_CAP * 0.4, C.V_CAP * 0.75]) dazu(p, 0, 0, null, tempoFuer(Math.hypot(p.x, p.z), nach));      // ins Loch
    for (const g of fremde) {
      const l = Math.hypot(g.x - p.x, g.z - p.z), nx = -(g.z - p.z) / l, nz = (g.x - p.x) / l, neben = (rnd() * 1.7 - 0.85) * 2 * C.R_DISC;
      for (const [b, nach] of [[0, 45 + rnd() * 60], [neben, 60 + rnd() * 70], [-neben, 110 + rnd() * 90]]) dazu(p, g.x + nx * b, g.z + nz * b, g, tempoFuer(l, nach));
    }
  }
  const misch = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /* Auch einige, denen etwas im Weg liegt: über Bande oder über einen eigenen Stein geht manchmal mehr. */
  const k = misch(klar).slice(0, Math.round(st.breit * 0.85));
  return k.concat(misch(rest).slice(0, st.breit - k.length));
}
export function* denke(K, welt, stein, st, max, rnd = Math.random) {
  const C = K.C, ich = stein.owner, liegt = welt.discs.filter((d) => d.st === K.BOARD && d !== stein);
  function* spiele(s) {
    const w = K.makeWorld(); w.silent = true; if (welt.katze) K.setKatze(w, welt.katze.x, welt.katze.z);
    for (const d of liegt) K.addDisc(w, d.owner, d.x, d.z);
    const d = K.addDisc(w, ich, s.x, s.z); d.vx = s.ux * s.v; d.vz = s.uz * s.v; K.beginShot(w, d);
    for (let i = 0; i < 180 && !K.atRest(w); i++) { K.advance(w, 0.1); yield null; }
    const res = K.resolve(w), p = [0, 0];
    for (const q of res.scored) p[q.owner] += 20;
    for (const q of [...res.foul, ...res.line]) q.st = K.GONE;
    const b = K.boardScore(w);
    return p[ich] + b[ich] - p[1 - ich] - b[1 - ich];
  }
  const liste = ideen(K, welt, stein, st, max, rnd);
  let best = liste[0] || { phi: stein.phi || 0, x: stein.x, z: stein.z, ux: -stein.x / C.R_LINE, uz: -stein.z / C.R_LINE, v: 90 };
  yield best;
  const teil = function* (g) { for (;;) { const r = g.next(); if (r.done) return r.value; yield best; } };
  let hoch = -Infinity;
  for (const s of liste) { s.wert = yield* teil(spiele(s)); if (s.wert > hoch) { hoch = s.wert; best = s; } }
  liste.sort((a, b) => b.wert - a.wert); hoch = -Infinity;
  for (const s of liste.slice(0, st.tief)) {
    let sum = 0; for (let i = 0; i < st.proben; i++) sum += yield* teil(spiele(streue(s, st, max, rnd)));
    if (sum / st.proben > hoch) { hoch = sum / st.proben; best = s; }
  }
  return best;
}
