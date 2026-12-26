/* Die Katze vom Sofa: Ab und zu setzt sie sich mitten aufs Brett und will Aufmerksamkeit.
   Hier stehen, ohne Bezug auf die Partie: wie oft und wohin sie kommt (zug, platz) und ihre Laute (laut). Wie sie aussieht, steht in
   katzenkoerper.js, was sie tut, in katzenleben.js. Wann etwas geschieht und was zwei Geräte einander sagen, steht bei „the cat“ in game.js; dass Steine an ihr abprallen, in physics.js.
   Das Netz modell-brettkatze.js erzeugt werkstatt/figuren/brettkatze.py. */

/* Stufen des Reglers. oft: Wahrscheinlichkeit nach jedem Schuss, solange sie nicht da ist. */
export const STUFEN = [{ name: 'Aus', oft: 0 }, { name: 'Selten', oft: 0.05 }, { name: 'Manchmal', oft: 0.12 }, { name: 'Oft', oft: 0.28 }, { name: 'Sehr oft', oft: 0.7 }];
const BLEIBT = 4, PAUSE = 2;                     // nach so vielen Schüssen wird ihr langweilig; so viele Schüsse kommt sie danach sicher nicht
/* Ein freier Platz in der Mitte: meist innerhalb der Pfosten, manchmal zwischen Pfosten und 10er-Linie. null: alles belegt. */
export function platz(K, steine, rnd) {
  const C = K.C, R = C.R_KATZE, innen = C.R_15 - C.R_PEG - R - 0.2, a0 = C.R_15 + C.R_PEG + R + 0.2;
  for (let i = 0; i < 60; i++) {
    const r = rnd() < 0.7 ? innen * Math.sqrt(rnd()) : a0 + rnd() * 3.5, a = rnd() * 6.283185, x = Math.round(Math.cos(a) * r * 100) / 100, z = Math.round(Math.sin(a) * r * 100) / 100;
    if (steine.every((d) => d.st !== K.BOARD || Math.hypot(d.x - x, d.z - z) > R + C.R_DISC + 0.25)) return { x, z };
  }
  return null;
}
/* Nach einem Schuss: Wer sitzt jetzt da? kz: bisher ({ x, z, n: Schuss, seit dem sie da ist, p: gestreichelt }) oder null; n: laufende Nummer des
   Schusses; weg: Nummer, bei der sie zuletzt ging. */
export function zug(K, kz, n, weg, stufe, steine, rnd) {
  if (kz) return kz.p || n - kz.n >= BLEIBT ? null : kz;
  if (!(stufe > 0) || n - weg < PAUSE || rnd() >= STUFEN[stufe].oft) return null;
  const p = platz(K, steine, rnd); return p && { ...p, n, p: false };
}

/* ---------- langes Überlegen und Langeweile ----------
   DENKT: Wer am Zug ist und nicht schnipst, bekommt mit dieser Wahrscheinlichkeit (p) Besuch, und zwar nach so vielen Sekunden (von, bis).
   Sitzt sie unbeachtet da, spielt sie nach ERST Sekunden mit einem Stein, dann alle NOCH bis NOCH + 6, höchstens MAL Mal je Besuch. */
export const DENKT = [{ p: 0 }, { p: 0.6, von: 30, bis: 45 }, { p: 0.9, von: 18, bis: 30 }, { p: 0.95, von: 14, bis: 22 }, { p: 1, von: 9, bis: 15 }], ERST = 14, NOCH = 8, MAL = 5;
export const denkpause = (stufe, rnd) => { const d = DENKT[stufe]; return d && rnd() < d.p ? d.von + rnd() * (d.bis - d.von) : Infinity; };
const strecke = (ax, az, bx, bz, x, z) => { const dx = bx - ax, dz = bz - az, k = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - k * dx, z - az - k * dz); };
/* Ob ein Stein von (d.x, d.z) gerade nach (x, z) rutschen kann, ohne etwas zu berühren oder über das Loch zu kommen */
export function bahnFrei(K, d, x, z, steine) {
  const C = K.C, R = C.R_DISC;
  return steine.every((q) => q === d || q.st !== K.BOARD || strecke(d.x, d.z, x, z, q.x, q.z) > 2 * R + 0.1) && K.PEGS.every((q) => strecke(d.x, d.z, x, z, q.x, q.z) > R + C.R_PEG + 0.1) && strecke(d.x, d.z, x, z, 0, 0) > C.R_HOLE + 0.3;
}
export const sitzFrei = (K, x, z, steine) => Math.hypot(x, z) < 20 && steine.every((q) => q.st !== K.BOARD || Math.hypot(q.x - x, q.z - z) > K.C.R_KATZE + K.C.R_DISC + 0.1) && K.PEGS.every((q) => Math.hypot(q.x - x, q.z - z) > K.C.R_KATZE + K.C.R_PEG + 0.1);
/* Womit spielt sie? Sie setzt sich hinter einen Stein und schiebt ihn ein Stück (raus: false) oder vom Brett (raus: true). Am liebsten nimmt sie Steine der
   Person, die gerade so lange überlegt (wer), und nur die fliegen raus: Sonst könnte man absichtlich warten, bis die Steine des Gegners weg sind.
   Ergebnis: { d, x, z (ihr Platz), nx, nz (wohin der Stein kommt), raus } oder null. */
export function spiel(K, kz, steine, tabu, wer, darfRaus, rnd) {
  const C = K.C, ab = C.R_KATZE + C.R_DISC + 0.35, r2 = (v) => Math.round(v * 100) / 100; let best = null, gut = -1e9;
  for (const d of steine) {
    if (d.st !== K.BOARD || d === tabu) continue; const r = Math.hypot(d.x, d.z);
    for (let i = 0; i < 24; i++) {
      const raus = darfRaus && d.owner === wer && r > 4 && i < 12, a = raus ? Math.atan2(d.z, d.x) + (rnd() - 0.5) * 1.1 : rnd() * 6.283185, ux = Math.cos(a), uz = Math.sin(a), b = d.x * ux + d.z * uz;
      const w = raus ? -b + Math.sqrt(Math.max(0, b * b - r * r + (C.R_SURF + 0.4) * (C.R_SURF + 0.4))) : 2.5 + rnd() * 5, nx = r2(d.x + ux * w), nz = r2(d.z + uz * w), x = r2(d.x - ux * ab), z = r2(d.z - uz * ab);
      if ((!raus && Math.hypot(nx, nz) > C.R_LINE - 2 * C.R_DISC - 0.2) || !sitzFrei(K, x, z, steine) || !bahnFrei(K, d, nx, nz, steine)) continue;
      let weg = 5; for (const q of steine) if (q.st === K.BOARD) weg = Math.min(weg, strecke(kz.x, kz.z, x, z, q.x, q.z)); for (const q of K.PEGS) weg = Math.min(weg, strecke(kz.x, kz.z, x, z, q.x, q.z));
      const wert = (d.owner === wer ? 4 : 0) + (raus ? 3 : 0) + weg - 0.08 * Math.hypot(x - kz.x, z - kz.z) + rnd() * 3; if (wert > gut) { gut = wert; best = { d, x, z, nx, nz, raus }; }
    }
  }
  return best;
}

/* ---------- Laute ---------- */
export function laut(snd, art, pan = 0) {
  const ctx = snd.ctx; if (!ctx || !snd.out || ctx.state !== 'running') return;
  const t = ctx.currentTime, g = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; g.gain.value = 0; if (p) { p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); p.connect(snd.out); } else g.connect(snd.out);
  if (art === 'schnurrt') {                      // gefiltertes Rauschen, 25-mal je Sekunde an- und abschwellend, beim Einatmen etwas heller
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), am = ctx.createGain(), o = ctx.createOscillator(), og = ctx.createGain(); s.buffer = snd.noiseBuf; s.loop = true; f.type = 'lowpass'; f.frequency.value = 330; f.Q.value = 2;
    f.frequency.setValueAtTime(260, t); for (let i = 0; i < 4; i++) f.frequency.linearRampToValueAtTime(i % 2 ? 260 : 420, t + 0.7 * (i + 1));
    am.gain.value = 0.5; o.type = 'triangle'; o.frequency.value = 25; og.gain.value = 0.5; o.connect(og); og.connect(am.gain); s.connect(f); f.connect(am); am.connect(g);
    g.gain.linearRampToValueAtTime(0.75, t + 0.3); g.gain.setValueAtTime(0.75, t + 2.1); g.gain.linearRampToValueAtTime(0, t + 2.8); s.start(t); o.start(t); s.stop(t + 2.9); o.stop(t + 2.9); return;
  }
  if (art === 'niest' || art === 'gaehnt') {     // ein Hauch: kurz und scharf, oder lang und mit fallender Tonhöhe
    const n = art === 'niest', d = n ? 0.16 : 1, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = snd.noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = n ? 1.2 : 5; f.frequency.setValueAtTime(n ? 3800 : 1500, t); f.frequency.linearRampToValueAtTime(n ? 1900 : 520, t + d);
    s.connect(f); f.connect(g); g.gain.linearRampToValueAtTime(n ? 0.5 : 0.22, t + (n ? 0.015 : 0.35)); g.gain.linearRampToValueAtTime(0, t + d); s.start(t); s.stop(t + d + 0.02); return;
  }
  const schreck = art === 'schreck', d = schreck ? 0.34 : 0.62, o = ctx.createOscillator(), h = ctx.createOscillator(), a = ctx.createBiquadFilter(), b = ctx.createBiquadFilter(); o.type = 'sawtooth'; h.type = 'triangle';
  for (const [q, k] of [[o, 1], [h, 2]]) { q.frequency.setValueAtTime((schreck ? 700 : 480) * k, t); q.frequency.linearRampToValueAtTime((schreck ? 1050 : 690) * k, t + d * 0.35); q.frequency.linearRampToValueAtTime((schreck ? 620 : 430) * k, t + d); }
  a.type = b.type = 'bandpass'; a.Q.value = 4; b.Q.value = 6; a.frequency.setValueAtTime(700, t); a.frequency.linearRampToValueAtTime(1500, t + d * 0.4); a.frequency.linearRampToValueAtTime(800, t + d); b.frequency.setValueAtTime(2300, t); b.frequency.linearRampToValueAtTime(2900, t + d * 0.4); b.frequency.linearRampToValueAtTime(2100, t + d);
  for (const q of [o, h]) { q.connect(a); q.connect(b); } a.connect(g); b.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(schreck ? 0.3 : 0.2, t + 0.07); g.gain.setValueAtTime(schreck ? 0.3 : 0.2, t + d * 0.55); g.gain.linearRampToValueAtTime(0, t + d); for (const q of [o, h]) { q.start(t); q.stop(t + d + 0.02); }
}

/* ---------- Bild ----------
   Körper und Verhalten kommen mit katzenkoerper.js, katzenleben.js und dem Netz erst übers Netz, wenn die Katze kommen darf. Bis dahin merkt sich
   katzenbild nur, was zuletzt sein sollte. Orte sind Orte im Bild (S.sg schon eingerechnet). dreh: wohin sie sich setzt, 0 = zur Person bei +z.
   regt(n): Der Schatten ist fällig, in n Bildern (0: sofort). ton(art, x): ein Laut an dieser Stelle. */
export function katzenbild(THREE, scene, schattenGeo, schattenMat, regt, ton) {
  let f = null, holt = null, wunsch = null, dreh = 0;
  const lade = () => holt || (holt = Promise.all([import('./katzenleben.js'), import('./modell-brettkatze.js')]).then(([k, m]) => { f = k.leben(THREE, m.default, scene, schattenGeo, schattenMat, regt, ton); if (wunsch) { const w = wunsch; wunsch = null; w(); } }, () => { setTimeout(() => { holt = null; if (wunsch) lade(); }, 4000); }));
  return {
    lade, art: () => (f ? f.art() : 'weg'), figur: () => f, dreh: (d) => { dreh = d; },
    sitz(x, z, n) { if (f) f.sitz(x, z, dreh, n); else { wunsch = () => f.sitz(x, z, dreh, n); lade(); } },
    kommt(x, z, steine, n) { if (f) return f.kommt(x, z, dreh, steine, n); wunsch = () => f.sitz(x, z, dreh, n); lade(); return 1.3; },      // kommt das Netz zu spät, sitzt sie eben schon da
    genuss(blick, wer) { if (f) f.genuss(blick, wer); }, geht(steine) { wunsch = null; if (f) f.geht(steine); }, flieht(x, z, v) { wunsch = null; if (f) f.flieht(x, z, v); }, weg() { wunsch = null; if (f) f.weg(); }, knall(x, z, v) { if (f) f.knall(x, z, v); }, faellt(x, z) { if (f) f.faellt(x, z); }, hoert(wo) { if (f) f.hoert(wo); },
    streichel: (o) => !!f && f.streichel(o), leib: () => (f && f.art() !== 'weg' ? f.leib() : null), zu(x, z, stein) { return f ? f.zu(x, z, stein) : 1; }, schlag(raus) { if (f) f.schlag(raus); }, wo: () => (f ? f.wo() : null), bleib(x, z, n) { if (f && f.art() !== 'weg') f.bleib(x, z); else this.sitz(x, z, n); },
    takt(dt, ziel, frei, um) { if (f) f.takt(dt, ziel, dreh, frei, um); }
  };
}
