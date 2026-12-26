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
    genuss() { if (f) f.genuss(); }, geht(steine) { wunsch = null; if (f) f.geht(steine); }, flieht(x, z) { wunsch = null; if (f) f.flieht(x, z); }, weg() { wunsch = null; if (f) f.weg(); }, knall(x, z, v) { if (f) f.knall(x, z, v); },
    takt(dt, ziel, frei) { if (f) f.takt(dt, ziel, dreh, frei); }
  };
}
