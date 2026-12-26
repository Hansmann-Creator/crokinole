/* Was die Brettkatze tut: herspringen, gehen, sich setzen, sich putzen, lauern, dösen, sich kraulen lassen, erschrecken.
   Jede Beschäftigung in TUN ist eine Funktion der Zeit, die eine Haltung (Schlüssel wie STAND in katzenkoerper.js) verändert; alles dazwischen gleiten
   die Werte von selbst ineinander: Jeder hat Schwung (feder), nichts springt. Ein Stoß oder eine Landung ist ein Anstoß auf diesen Schwung (stoss). Die Reihenfolge kommt aus einem Zufall, der am Platz hängt: Zwei Geräte zeigen dieselbe Katze.
   Auf die Steine hat nichts davon Einfluss: Für sie zählt nur der Platz (world.katze in physics.js). Rollt einer, setzt sie sich auf und schaut zu.
   Spielt sie mit einem Stein, sagt game.js, mit welchem und wann (zu, schlag); hier steht nur, wie das aussieht. */
import { koerper, STAND, GROSS } from './katzenkoerper.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos, eng = (v, a, b) => Math.min(b, Math.max(a, v)), weich = (k) => { k = eng(k, 0, 1); return k * k * (3 - 2 * k); }, kurz = (a) => a - Math.round(a / (2 * PI)) * 2 * PI;
const zw = (u, a, b, r = 0.3) => weich((u - a) / r) * weich((b - u) / r);      // 1 zwischen a und b, an beiden Enden weich
const L = Object.keys(STAND), S = (s) => (s < 0 ? 'l' : 'r');
/* Wie flink die Teile folgen: der Rumpf träge, der Kopf leicht, Ohren und Augen sofort, der Schwanz zieht nach und schwingt aus. [Tempo, Dämpfung] */
const ART = {}; for (const k of L) ART[k] = [1, 1]; for (const k of ['hx', 'hy', 'hz', 'nick', 'roll', 'hg', 's1', 's2', 'seit', 'dreh', 'hp']) ART[k] = [0.8, 0.95]; for (const k of ['tb', 'tk', 'ts']) ART[k] = [0.55, 0.62]; for (const k of ['ol', 'or', 'od']) ART[k] = [1.35, 0.6]; ART.platt = [1.3, 0.42];
ART.dehn = [1, 0.4]; ART.kd = [1.3, 0.45]; for (const k of ['kn', 'kw', 'kr', 'vor']) ART[k] = [1, 0.86];
const FLINK = { lw: 18, ll: 16, gr: 24, mund: 15, nase: 26, zeh: 18, bx: 46, by: 46, lid: 40, maul: 34, zu: 44 };
const setz = (z, o) => Object.assign(z, o), pfote = (z, art, s, x, y, zz, n = 0, w = 1) => { const p = art + S(s); for (const [k, v] of [['x', s * x], ['y', y], ['z', zz], ['n', n]]) z[p + k] += (v - z[p + k]) * w; };

/* ---------- Grundhaltungen ---------- */
const HALT = {
  steht: (z) => setz(z, { hz: -2.6, tb: 0.75, tk: 0.1, tz: 0.4 }),
  sitzt: (z) => setz(z, { hy: 2.25, hz: -2.2, nick: -0.86, s1: 0.06, s2: 0.2, hp: 0.12, vlx: -0.95, vrx: 0.95, vlz: 1.95, vrz: 1.95, hlx: -2.2, hrx: 2.2, hlz: 0.35, hrz: 0.35, hlf: 1, hrf: 1, tb: -0.22, tk: 0.03, ts: 0.36 }),
  kauert: (z) => setz(z, { hy: 2.35, hz: -2.3, nick: 0.0, s1: -0.03, hp: 0.05, vor: 0, vlx: -0.95, vrx: 0.95, vlz: 2.3, vrz: 2.3, hlx: -2.15, hrx: 2.15, hlz: -1.1, hrz: -1.1, hlf: 1, hrf: 1, tb: -0.3, tk: 0.05, ts: 0.4 }),
  lauert: (z) => setz(z, { hy: 3.3, hz: -2.6, nick: 0.2, s1: -0.04, s2: -0.06, hp: 0.3, kn: -0.02, vlx: -1.25, vrx: 1.25, vlz: 2.9, vrz: 2.9, hlz: -1.7, hrz: -1.7, hlf: 0.45, hrf: 0.45, tb: -0.12, tk: 0.02, tz: 1, pup: 1, bart: 0.6 }),
  seite: (z, s = 1) => setz(z, { hy: 1.95, hz: -2.2, roll: s * 1.3, dreh: -s * 0.55, nick: 0, vlb: 1, vrb: 1, hlb: 1, hrb: 1, vlz: 4.6, vrz: 4.4, vly: 1.2, vry: 1.0, hlz: -0.6, hrz: -1.2, hly: 1.0, hry: 0.8, hlf: 0.2, hrf: 0.2, kr: s * 0.12, hp: -0.1, tb: -0.05, tk: 0, ts: -s * 0.2, tw: 0.8 })
};
const bogen = (k) => { const q = sin(PI * eng(k, 0, 1)); return q * q * (1.6 - 0.6 * q); };      // hoch und wieder herunter, an beiden Enden weich
/* Gang: ph läuft je Schrittfolge von 0 bis 1; weit: Schrittlänge; hub: wie hoch die Pfoten kommen */
const FOLGE = { hl: 0, vl: 0.25, hr: 0.5, vr: 0.75 }, SATZ = { hl: 0, hr: 0.1, vl: 0.5, vr: 0.6 };
function gang(z, ph, weit, hub, satz = false, w = 1) {
  const F = satz ? SATZ : FOLGE, st = satz ? 0.42 : 0.62;
  for (const p in F) { const t = (ph + F[p]) % 1; let o, y = 0, n = 0; if (t < st) o = 0.5 - t / st; else { const k = (t - st) / (1 - st); o = -0.5 + weich(k); y = hub * bogen(k); n = 0.75 * bogen(k) * (1 - k * 0.6); } z[p + 'z'] += o * weit * w; z[p + 'y'] += y * w; z[p + 'n'] += n * w; }
  if (satz) { z.nick += 0.2 * sin(ph * 2 * PI) * w; z.s1 += 0.22 * cos(ph * 2 * PI) * w; z.hy += 0.5 * sin(ph * 4 * PI) * w; }
  else { z.hy += 0.12 * cos(ph * 4 * PI) * w; z.hx += 0.16 * sin(ph * 2 * PI) * w; z.hg += 0.07 * sin(ph * 2 * PI + 0.6) * w; z.roll += 0.05 * sin(ph * 2 * PI) * w; z.seit -= 0.1 * sin(ph * 2 * PI + 0.6) * w; z.kn += 0.035 * cos(ph * 4 * PI + 0.8) * w; }
}

/* ---------- Mimik ----------
   Ganze Gesichter statt einzelner Regler: Lider, Augen, Mund, Ohren und Schnurrhaare sagen zusammen dasselbe. k: wie stark (0 bis 1) */
const GESICHT = {
  selig: { lw: -0.45, lid: 0.3, lu: 1.5, mund: 1, od: 0.12, bart: 0.15 }, freut: { lw: -0.4, lid: 0.18, lu: 0.75, mund: 1, pup: 0.75, bart: 0.3 }, staunt: { gr: 1, pup: 1, lid: -0.1, bart: 0.9, ol: -0.2, or: -0.2, maul: 0.14 },
  grimmig: { lw: 1, lid: 0.36, mund: -0.8, pup: 0.25, od: 0.55, nase: 0.7 }, fleht: { lw: -1, gr: 0.75, pup: 1, lid: 0.08, mund: -0.25, od: 0.2 }, gespannt: { lw: 0.35, lid: 0.12, pup: 1, gr: 0.45, bart: 0.9, od: -0.08, nase: 0.3 },
  gelangweilt: { lid: 0.52, lw: 0.15, mund: -0.35, pup: 0.25, bart: 0 }, skeptisch: { ll: 0.24, lid: 0.3, lw: 0.4, mund: -0.4, pup: 0.45 }, unschuldig: { lw: -0.6, gr: 0.5, pup: 0.95, mund: 0.75, lid: 0.02 }, stolz: { lid: 0.55, lu: 0.6, mund: 0.75, pup: 0.35 }, muede: { lid: 0.62, lw: -0.35, lu: 0.35, pup: 0.2, mund: 0.15 }
};
const miene = (z, n, k = 1) => { const g = GESICHT[n]; for (const q in g) z[q] += (g[q] - z[q]) * k; };
/* Ausholen und Überschwingen: 0 bis 1, geht erst ein Stück zurück und am Ende ein Stück zu weit */
const holt = (k) => { k = eng(k, 0, 1); const q = weich(k); return q * 1.16 - 0.16 * sin(PI * k); };
/* ---------- Beschäftigungen ----------
   d: Dauer; h: Grundhaltung; w: wie gern; weit: braucht freien Platz um sich; tu(u, z, s, e): u Zeit, z Haltung, s Seite (-1/1), e: { gier, y, flink, ton, zeit } */
const lecken = (z, u, k) => { const q = Math.max(0, sin(u * 10)); z.zu = Math.max(z.zu, k * q); z.maul = Math.max(z.maul, 0.3 * k); z.kn += 0.09 * k * sin(u * 10 + 0.7); };
export const TUN = {
  ruht: { h: 'sitzt', d: 2.4, tu() {} },
  schaut: { h: 'sitzt', d: 5, w: 3.4, tu(u, z, s) { const k = zw(u, 0.3, 4.7, 0.9), n = zw(u, 2.2, 3.3, 0.25); z.s1 += 0.05 * k; z.roll = s * 0.04 * k; z.hx = s * 0.16 * k; z.tz = 0.5; z.mund = 0.3 * k; miene(z, 'gespannt', 0.6 * n); z.vor = 0.2 * n; } },      // sitzt einfach da und sieht sich um
  miaut: { h: 'sitzt', d: 2.9, w: 2, tu(u, z, s, e) {      // Luft holen, ganzer Körper ruft, dann bittend nach oben schauen und die Antwort abwarten
    const a = zw(u, 0, 0.42, 0.18), k = zw(u, 0.38, 1.12, 0.17), n = zw(u, 1.05, 2.8, 0.35); z.kn = 0.2 * a - 0.36 * k - 0.14 * n; z.vor = -0.12 * a + 0.4 * k; z.dehn = -0.035 * a + 0.05 * k; z.hy += 0.45 * k; z.nick -= 0.07 * k; z.s1 += 0.08 * a; z.kr = s * (0.07 * k + 0.2 * n); z.maul = 0.85 * k; z.ts += 0.1 * k; miene(z, 'fleht', Math.max(0.5 * k, n)); z.lid = Math.max(z.lid, 0.5 * k); z.bart = 0.5 * k; pfote(z, 'v', s, 0.95, 1.3 * bogen((u - 1.7) / 0.8), 2.5, 0.4 * bogen((u - 1.7) / 0.8), n); z.zeh = 0.5 * k; e.schaut = 0; e.ton(0.4, 'miau');
  } },
  neigt: { h: 'sitzt', d: 3.4, w: 2, tu(u, z, s, e) {      // „hm?“ den Kopf schief, nachdenken, andere Seite, dann hat sie es
    const a = holt((u - 0.1) / 0.42) * (1 - weich((u - 1.35) / 0.3)), b = holt((u - 1.4) / 0.42) * (1 - weich((u - 2.6) / 0.35)), n = zw(u, 2.6, 3.4, 0.25); z.kr = s * 0.46 * (a - b); z.kw = s * 0.14 * (a - b); z.kn = -0.05 - 0.05 * (a + b) + 0.16 * bogen((u - 2.7) / 0.5); z.vor = 0.3 * Math.max(a, b); z.roll = -s * 0.05 * (a - b); z.seit = s * 0.05 * (a - b); miene(z, 'gespannt', 0.7 * a); miene(z, 'staunt', 0.75 * b); z.maul = 0; miene(z, 'freut', n); z.ol = 0.4 * a; z.or = 0.4 * b; z.tz = 0.8; e.schaut = 0;
  } },
  blinzelt: { h: 'sitzt', d: 3.6, w: 2.4, tu(u, z, s, e) { const a = zw(u, 0.5, 1.5, 0.4), b = zw(u, 2.1, 3.0, 0.35), q = Math.max(a, b); miene(z, 'freut', 0.7); miene(z, 'selig', q); z.pup = 0.15; z.kn = -0.04 + 0.05 * q; z.kr = s * (0.05 + 0.09 * a - 0.05 * b); z.s1 += 0.04 * q; z.dehn = -0.015 * q; e.schaut = 0; } },
  gaehnt: { h: 'sitzt', d: 4, w: 1.5, tu(u, z, s, e) {      // es kündigt sich an, wächst, überrollt sie, Zittern am höchsten Punkt, nachschmatzen
    const v = zw(u, 0, 0.7, 0.3), k = weich((u - 0.5) / 0.75) * (1 - weich((u - 2) / 0.4)), t = zw(u, 1.25, 2, 0.15), n = zw(u, 2.5, 3.8, 0.3); miene(z, 'muede', Math.max(v, n)); z.maul = 0.12 * v + 1.3 * k; z.lid = Math.max(z.lid, 1.05 * k); z.lu = Math.max(z.lu, 0.9 * k); z.kn = 0.12 * v - 0.52 * k + 0.1 * n; z.vor = 0.3 * k; z.hy += 0.4 * k; z.dehn = 0.055 * k - 0.02 * n; z.kd = 0.1 * k; z.od = 0.75 * k; z.zu = 0.5 * k; z.bart = 0.9 * k; z.nase = 0.8 * k; z.zeh = k; z.kr = 0.025 * sin(u * 26) * t - s * 0.05 * n; z.ts += 0.12 * k; if (n > 0) { z.maul = Math.max(z.maul, 0.22 * n * Math.max(0, sin((u - 2.5) * 9))); z.mund = 0.6 * n; } e.ton(0.8, 'gaehnt'); e.schaut = 0;
  } },
  putzt: { h: 'sitzt', d: 7.4, w: 3, tu(u, z, s, e) {      // Pfote begutachten, lecken, dreimal übers Ohr, noch einmal lecken, zufrieden absetzen
    const v = zw(u, 0.1, 1, 0.3), a = zw(u, 0.9, 2.9, 0.35), w = zw(u, 2.8, 5.4, 0.3), c = zw(u, 5.4, 6.7, 0.25), n = zw(u, 6.6, 7.4, 0.25), q = (u - 3) * 2.6, o = 0.5 - 0.5 * cos(q * 2), l = Math.max(a, c);
    pfote(z, 'v', s, 0.7, 5.2, 6.3, -0.5, v); pfote(z, 'v', s, 0.5, 6.2, 6.1, -0.9, l); pfote(z, 'v', s, 3.0 - 1.9 * o, 9.0 - 2.4 * o, 3.6 + 2.4 * o, -0.5, w); z.seit += s * 0.1 * (l + w) + s * 0.05 * w * (o - 0.5); z.zeh = 0.9 * v + 0.6 * a * Math.max(0, sin(u * 5));
    z.kn = 0.28 * v + 0.32 * l + (0.4 + 0.26 * o) * w; z.kr = s * (-0.12 * v + 0.1 * l + (0.3 + 0.14 * o) * w); z.kw = s * (0.05 * l - 0.12 * w); z.kd = -0.03 * w * o; miene(z, 'skeptisch', 0.7 * v); z.lid = Math.max(z.lid, 0.5 * l); miene(z, 'selig', w); miene(z, 'stolz', n); z.kn -= 0.1 * n; z[s < 0 ? 'ol' : 'or'] = 0.95 * w * o; lecken(z, u, l); e.schaut = 0; e.flink = 15;
  } },
  brust: { h: 'sitzt', d: 3, w: 1.5, tu(u, z, s, e) { const k = zw(u, 0.1, 2.9, 0.4); z.kn = (0.95 + 0.12 * sin(u * 10)) * k; z.kw = s * 0.12 * k; z.hp = 0.12 + 0.35 * k; z.lid = 0.7 * k; lecken(z, u, k); e.schaut = 0; e.flink = 14; } },
  flanke: { h: 'sitzt', d: 3.6, w: 1.5, tu(u, z, s, e) { const k = zw(u, 0.1, 3.5, 0.5); z.dreh = s * 0.5 * k; z.seit = s * 0.25 * k; z.kw = s * 1.75 * k; z.kn = (0.75 + 0.13 * sin(u * 9)) * k; z.kr = -s * 0.2 * k; z.lid = 0.75 * k; lecken(z, u * 0.9, k); e.schaut = 0; e.flink = 13; } },
  kratzt: { h: 'sitzt', d: 2.7, w: 1, tu(u, z, s, e) { const k = zw(u, 0.1, 2.5, 0.3), q = sin(u * 34) * zw(u, 0.4, 2.2, 0.25); pfote(z, 'h', s, 2.5, 6.7 + 0.55 * q, 2.6 + 0.5 * q, -0.9, k); z['h' + S(s) + 'f'] = 1 - 0.9 * k; z.roll = -s * 0.16 * k; z.hx = -s * 0.35 * k; z.kr = s * (0.5 + 0.03 * q) * k; z.kw = s * 0.25 * k; z.kn = 0.18 * k + 0.03 * q; z.lid = 0.95 * k; z.od = 0.35 * k; e.flink = u > 0.4 && u < 2.3 ? 45 : 12; e.schaut = 0; e.klingt = 1.4 * k; } },
  niest: { h: 'sitzt', d: 1.9, w: 0.4, tu(u, z, s, e) { const a = zw(u, 0.1, 0.85, 0.35), b = zw(u, 0.82, 1.15, 0.07); z.kn = -0.3 * a + 0.55 * b; z.lid = Math.max(0.75 * a, b); z.maul = 0.3 * a + 0.2 * b; z.bart = a; z.od = 0.7 * b; z.platt = -0.07 * b; e.ton(0.82, 'niest'); if (u > 1.25) { z.kr = 0.12 * sin(u * 24) * zw(u, 1.25, 1.7, 0.1); lecken(z, u, zw(u, 1.4, 1.9, 0.1)); } e.flink = 24; e.schaut = 0; } },
  schuettelt: { h: 'sitzt', d: 1.3, w: 0.5, tu(u, z, s, e) { const k = zw(u, 0.05, 1.15, 0.3), q = sin(u * 31) * k; z.kr = 0.42 * q; z.kw = 0.25 * sin(u * 31 - 0.8) * k; z.seit = 0.08 * sin(u * 31 - 1.6) * k; z.lid = k; z.ol = q; z.or = -q; z.od = 0.3 * k; e.flink = 45; e.klingt = 1.6 * k; e.schaut = 0; } },
  tapst: { h: 'sitzt', d: 3, w: 2.2, tu(u, z, s, e) { const k = zw(u, 0.2, 2.7, 0.25), q = bogen(((u - 0.4) * 1.11) % 1) * zw(u, 0.4, 2.2, 0.05); pfote(z, 'v', s, 0.75, 4.6 - 3.2 * q, 4 + 1.6 * q, -0.3 + 0.7 * q, k); z.kn = 0.42 * k; z.hp = 0.12 + 0.25 * k; z.kw = s * 0.1 * k; z.pup = 1; z.bart = 0.7; z.tz = 0.8; z.ol = z.or = -0.1; e.flink = 26; e.schaut = 0; } },
  faengt: { h: 'sitzt', d: 5.6, w: 1, tu(u, z, s, e) {      // etwas schwirrt durch die Luft: verfolgen, zuschlagen, gefangen? Nachsehen. Nichts drin.
    const k = zw(u, 0, 3.1, 0.4), g = zw(u, 1.2, 2.05, 0.3), b = zw(u, 2.05, 2.75, 0.14), h = zw(u, 2.6, 4.5, 0.25), auf = weich((u - 3.5) / 0.3), n = zw(u, 4.1, 5.5, 0.3), x = sin(u * 1.9) + 0.35 * sin(u * 3.1); z.kn = (-0.46 + 0.12 * sin(u * 2.3)) * k; z.kw = s * 0.5 * x * k; z.kr = -s * 0.12 * x * k; miene(z, 'gespannt', k); z.maul = 0.12 * zw(u, 0.4, 1.2, 0.15) * (0.5 + 0.5 * sin(u * 30));
    z.hy -= 0.35 * g; z.dehn = -0.05 * g + 0.07 * b; for (const q of [-1, 1]) { pfote(z, 'v', q, 0.8 + 0.7 * g, 2.2 * g, 3, -0.2, g); pfote(z, 'v', q, 0.55, 8.9, 4.3, -0.8, b); pfote(z, 'v', q, 0.5 + 0.75 * auf, 5.3, 5.6, -0.4 - 0.5 * auf, h); } z.nick -= 0.22 * b + 0.05 * h; z.zeh = Math.max(b, auf * h); z.kn += 0.46 * h; miene(z, 'freut', h * (1 - auf)); miene(z, 'staunt', h * auf * (1 - n)); miene(z, 'skeptisch', n); z.kr += s * 0.22 * n; z.kw += -s * 0.25 * n; z.tz = 0.9; e.flink = b > 0.05 ? 20 : 13; e.schaut = 0;
  } },
  knetet: { h: 'kauert', d: 4.4, w: 1.6, tu(u, z, s, e) { const k = zw(u, 0.3, 4.2, 0.5), q = sin(u * 5.2); z.s1 = -0.1 * k; z.s2 = -0.14 * k; for (const p of [-1, 1]) pfote(z, 'v', p, 1.0, 1.0 * Math.max(0, p * q), 3.0, 0.35 * Math.max(0, p * q), k); z.roll = 0.05 * q * k; z.kr = 0.06 * q * k; z.lid = 0.72 * k; z.lu = 0.45 * k; z.kn = 0.08; e.schaut = 0; e.flink = 13; e.ton(0.4, 'schnurrt'); } },
  doest: { h: 'kauert', d: 9, w: 2.6, tu(u, z, s, e) {      // der Kopf sinkt, sie fängt sich, sinkt wieder, tiefer, ein Ohr hört weiter zu, dann ist sie plötzlich wieder da
    const a = weich((u - 0.6) / 1.9) * (1 - weich((u - 2.7) / 0.35)), b = weich((u - 3.3) / 2.2), w = weich((u - 7.4) / 0.25), k = Math.max(0.8 * a, b) * (1 - w), n = zw(u, 7.45, 9, 0.3); z.vlz = z.vrz = 1.75; z.vlx = -0.75; z.vrx = 0.75; z.kn = 0.56 * k + 0.05 * sin(u * 1.4) * b * (1 - w) - 0.1 * n; z.hp = 0.05 + 0.32 * k; z.kr = s * (0.05 * a + 0.16 * b * (1 - w)); z.dehn = -0.03 * b * (1 - w) + 0.012 * sin(u * 1.9) * b; miene(z, 'muede', 1 - w); z.lid = Math.max(z.lid, eng(0.35 + k, 0, 1)); z.mund = 0.7 * b * (1 - w); miene(z, 'staunt', zw(u, 2.75, 3.3, 0.2) * 0.5 + 0.8 * zw(u, 7.45, 8.3, 0.2)); miene(z, 'unschuldig', zw(u, 8.2, 9, 0.3)); z[s < 0 ? 'ol' : 'or'] = 0.6 * zw(u, 4.7, 5.2, 0.15) + 0.5 * zw(u, 6.2, 6.6, 0.15); z.tw = 0.3; e.flink = u > 7.4 ? 16 : 5; e.schaut = 0;
  } },
  schnuppert: { h: 'lauert', d: 3.4, w: 2, tu(u, z, s, e) { const k = zw(u, 0.2, 3.2, 0.5); z.hy = 3.6; z.nick = 0.3; z.hp = 0.3 + 0.5 * k; z.kn = 0.3 + 0.38 * k + 0.03 * sin(u * 21) * k; z.kw = 0.4 * sin(u * 1.7) * s * k; z.vor = 0.5 * k; z.pup = 0.7; z.bart = 0.8 + 0.2 * sin(u * 21); z.tb = 0.5; z.tz = 0.5; e.schaut = 0; e.flink = 12; } },
  lauert: { h: 'lauert', d: 5.4, w: 2.4, tu(u, z, s, e) {      // ducken, mit dem Hintern wackeln, Satz, unter den Pfoten nachsehen: leer. Hat hoffentlich niemand gesehen.
    const w = zw(u, 0.9, 2.45, 0.35), t = zw(u, 2.2, 2.62, 0.16), j = eng((u - 2.55) / 0.46, 0, 1), f = j > 0 && j < 1 ? sin(PI * j) : 0; miene(z, 'gespannt', 1 - weich((u - 3) / 0.3)); z.hx = 0.46 * sin(u * 11.5) * w; z.hg = 0.12 * sin(u * 11.5) * w; z.hlz += 0.35 * Math.max(0, sin(u * 11.5)) * w; z.hrz += 0.35 * Math.max(0, -sin(u * 11.5)) * w; z.hy -= 0.5 * zw(u, 0.5, 2.5) + 0.4 * t; z.hz -= 0.6 * t; z.dehn = -0.07 * t + 0.1 * f; z.kn = 0.05; z.od = 0.25 * (1 - f); z.ts = 0.3 * sin(u * 3) * w;
    if (f) { e.y = 4.4 * f; z.nick = 0.62 * (j - 0.35); z.zeh = f; for (const p of [-1, 1]) { pfote(z, 'v', p, 1.2, 2.4 * f + 2 * f * (1 - j), 4.2, -0.5 + 0.9 * j); pfote(z, 'h', p, 1.6, 0.6 * f, -3.2, 0.8 * f); } }
    if (j >= 1) { const n = zw(u, 3, 4.1, 0.15), g = bogen((u - 3.45) / 0.6), a = zw(u, 4.05, 5.4, 0.3); z.dehn = -0.09 * zw(u, 3.0, 3.22, 0.08); z.kn = 0.55 * n - 0.12 * a; z.vlz = z.vrz = 3.5; z.vlx = -0.6; z.vrx = 0.6; pfote(z, 'v', s, 1.1, 1.5 * g, 4.1, 0.5 * g, n); z.kr = s * 0.28 * g; miene(z, 'staunt', n * weich((u - 3.6) / 0.25)); z.kw = -s * 0.75 * a; miene(z, 'unschuldig', a); z.bx = -s * 0.6 * a; z.by = 0.5 * a; } e.flink = u > 3.9 ? 9 : 22; e.schaut = 0;
  } },
  streckt: { h: 'steht', d: 5, w: 2, weit: 7.5, tu(u, z, s, e) {
    const a = zw(u, 0.4, 2.3, 0.55), b = zw(u, 2.6, 4.2, 0.5); z.nick += 0.52 * a - 0.16 * b; z.s1 += -0.16 * a; z.s2 += -0.12 * a + 0.05 * b; z.hz -= 0.7 * a; z.hz += 0.9 * b; z.hy += 0.35 * a - 0.3 * b; z.vlz += 2.6 * a; z.vrz += 2.6 * a; z.kn = -0.3 * a - 0.35 * b; z.hp = -0.35 * a; z.tb = 1.25 * a + 0.4; z.tk = 0.14; z.lid = 0.9 * a + 0.5 * b; z.maul = 1.1 * zw(u, 0.9, 1.9, 0.35); z.od = 0.4 * a;
    pfote(z, 'h', s, 1.6, 0.55, -7.2, 1.3, b); z.tw = 0.6; e.schaut = 0; e.flink = 7;
  } },
  buckel: { h: 'steht', d: 2.8, w: 1, tu(u, z, s, e) { const k = zw(u, 0.3, 2.3, 0.45), t = zw(u, 1, 1.9, 0.2); z.nick -= 0.62 * k; z.s1 += 0.7 * k; z.s2 += 0.56 * k; z.hy += 0.7 * k; z.hz += 0.7 * k; z.vlz -= 1.2 * k; z.vrz -= 1.2 * k; z.hlz += 0.9 * k; z.hrz += 0.9 * k; z.kn = 0.24 * k; z.dehn = 0.06 * k; z.zeh = 0.8 * k; z.tb = 0.75 + 0.7 * k; z.puff = 0.45 * k; miene(z, 'selig', k); z.kr = 0.02 * sin(u * 24) * t; e.schaut = 0; } },
  dreht: { kreist: true, h: 'steht', d: 3.4, w: 0.7, weit: 6.5, tu(u, z, s, e) { const k = weich((u - 0.3) / 2.5); e.gier = s * 2 * PI * k; const g = zw(u, 0.25, 2.9, 0.2); z.seit += s * 0.35 * g; z.kw = s * 0.35 * g; z.kn = 0.3 * g; z.hy -= 0.5 * g; z.tb = 0.9; e.flink = 16; e.schaut = 0; } },
  jagt: { kreist: true, h: 'steht', d: 5.2, w: 0.6, weit: 7, tu(u, z, s, e) {      // hinter dem eigenen Schwanz her, danach dreht sich ihr der Kopf
    const k = eng((u - 0.6) / 2.8, 0, 1), g = zw(u, 0.5, 3.5, 0.25), n = zw(u, 3.6, 5.1, 0.25); e.gier = s * 4 * PI * weich(k); z.seit += s * 0.8 * Math.max(g, zw(u, 0.1, 1)); z.dreh = s * 0.3 * g; z.kw = s * 1.5 * Math.max(g, zw(u, 0.1, 1)); z.kn = 0.3 * g; z.ts = -s * 0.24 * g; z.tb = 0.2; z.hy -= 0.8 * g; z.pup = 1; if (u > 3.5) { HALT.sitzt(z); z.kw = 0; z.kr = 0.22 * sin(u * 7) * n; z.kn = 0.12 * cos(u * 7) * n; z.bx = 0.8 * sin(u * 11) * n; z.lid = 0.3 * n; } e.flink = 18; e.schaut = 0;
  } },
  schmollt: { kreist: true, h: 'sitzt', d: 8.2, w: 0.8, tu(u, z, s, e) {      // beleidigt den Rücken zudrehen, Kinn hoch, über die Schulter schielen, ob es wirkt, wieder weg
    const a = weich((u - 0.25) / 1.45), b = weich((u - 6.4) / 1.45), g = Math.max(zw(u, 0.1, 1.8, 0.2), zw(u, 6.25, 7.95, 0.2)), r = u < 3 ? s : -s; e.gier = s * 2.7 * (a - b); miene(z, 'grimmig', 0.75 * (1 - b)); z.nase = 0; if (g > 0.4) { HALT.steht(z); z.hy = 4.8; z.nick = -0.08; z.seit = r * 0.4 * g; z.hg = -r * 0.18 * g; z.kw = r * 0.7 * g; z.tb = 0.3; } const k = holt((u - 2.7) / 0.5) * (1 - weich((u - 4) / 0.22)), h = zw(u, 4.05, 6.2, 0.3); z.kw += -s * 1.4 * k; miene(z, 'skeptisch', eng(k, 0, 1)); z.kn = -0.16 * zw(u, 1.6, 2.8) - 0.24 * h; z.lid = Math.max(z.lid, 0.95 * h); z.dehn = 0.04 * h; z.kr = -s * 0.1 * h; z.tz = 1.4; z.ts += 0.16 * sin(u * 2.4) * (1 - g); miene(z, 'freut', weich((u - 7.4) / 0.4)); e.flink = 13; e.schaut = 0;
  } },
  liegt: { h: 'seite', d: 7, w: 1.6, weit: 8, tu(u, z, s, e) { const p = zw(u, 1.4, 3.6, 0.4), q = sin((u - 1.4) * 3.6); z.kn = -0.05 - 0.1 * p; z.kw = s * 0.25 + 0.3 * sin(u * 0.9); z.kr += s * 0.14 * p; miene(z, 'stolz', 0.8); miene(z, 'freut', p); pfote(z, 'v', s, 1.6, 2.4 + 0.9 * q, 5.2, -0.4 + 0.5 * q, p); z.zeh = p * (0.5 + 0.5 * q); z.vlz += 0.3 * sin(u * 1.7) * (1 - p); z.hrz += 0.4 * sin(u * 1.3); z.ts += 0.14 * sin(u * 1.6); z.tz = 1; if (u > 4) lecken(z, u, zw(u, 4, 5.8, 0.3) * 0.8); e.flink = 6; } },      // „komm her“ mit einer Pfote
  waelzt: { h: 'seite', d: 5.4, w: 1.4, weit: 8, tu(u, z, s, e) {      // auf den Rücken, Pfoten in die Luft, hin und her
    const k = zw(u, 0.7, 4.6, 0.5), q = sin(u * 3.4); z.roll = s * (1.3 + (1.55 + 0.28 * q) * k); z.hy = 1.95 + 0.25 * k; z.nick = -0.34 * k; z.seit = 0.28 * q * k; z.dreh *= 1 - k; z.kw = 0.3 * q * k; z.kr = s * (0.1 + (2.35 - 0.3 * q) * k); z.kn = -0.25 * k; z.vlz = 4 - 0.4 * k; z.vrz = 4 - 0.4 * k; z.vly = 1.3 + 0.9 * k + 0.7 * sin(u * 6.1) * k; z.vry = 1.3 + 0.9 * k - 0.7 * sin(u * 6.1) * k; z.vln = z.vrn = 0.9 * k; z.hly = 1.4 + 0.6 * sin(u * 4.4) * k; z.hry = 1.4 - 0.6 * sin(u * 4.4) * k; z.hln = z.hrn = 0.5 * k; z.lid = 0.55 + 0.3 * q; z.maul = 0.15 * k; z.tw = 1; e.flink = 9; e.schaut = 0; e.klingt = 0.6 * k;
  } },
  schmust: { h: 'steht', d: 4, w: 1.4, tu(u, z, s, e) { const k = zw(u, 0.2, 3.8, 0.4), q = sin(u * 3.1); z.hz += 0.5 * k; z.hx = 0.3 * q * k; z.kw = 0.5 * q * k; z.kr = -0.55 * q * k; z.kn = (0.12 - 0.12 * Math.abs(q)) * k; z.hp = -0.1; z.vor = 0.45 * k; z.seit = 0.18 * q * k; z.roll = 0.05 * q * k; miene(z, 'selig', k); z.tb = 1.45; z.tk = 0.05; z.ts = -0.12 * q * k; z.tz = 0.9; z.zeh = 0.5 * k * Math.abs(q); e.schaut = 0; e.flink = 9; for (const p of [-1, 1]) pfote(z, 'v', p, 1.4, 0.8 * Math.max(0, p * q), 2.7, 0.2 * Math.max(0, p * q), k); } },
  /* Antworten auf das, was um sie herum geschieht (ohne w: nie von selbst). e.wo: Richtung dorthin, von ihrer Brust aus */
  riecht: { h: 'sitzt', d: 3.2, tu(u, z, s, e) {      // da liegt ein Stein, der eben noch nicht da war: hinunterbeugen, schnuppern, ein Tupfer mit der Pfote
    const k = zw(u, 0.25, 2.9, 0.55), w = eng(e.wo, -1.25, 1.25), t = bogen((u - 1.75) / 0.6), n = weich((u - 2.35) / 0.4); z.kw = w * k * (1 - 0.6 * n); z.kn = (0.5 + 0.03 * sin(u * 17) * (1 - n)) * k - 0.35 * n * k; z.vor = 0.55 * k * (1 - n); z.nick += 0.16 * k * (1 - n); z.seit = 0.3 * w * k; z.hp = 0.12 + 0.35 * k * (1 - n); miene(z, 'gespannt', k); z.nase = k * (0.5 + 0.5 * sin(u * 17)) * (1 - n); miene(z, 'skeptisch', n * k); z.zeh = t; z.tz = 0.8; pfote(z, 'v', w < 0 ? -1 : 1, 0.9 + 1.3 * Math.abs(w), 1.6 * t, 3.9, 0.3 * t, zw(u, 1.7, 2.4, 0.2)); e.flink = 9; e.schaut = 0;
  } },
  tatzt: { h: 'sitzt', d: 1.9, tu(u, z, s, e) {      // ein Finger bewegt sich vor ihr: zielen, zweimal danach tatzen
    const k = zw(u, 0, 1.75, 0.3), w = eng(e.wo, -1.1, 1.1), a = bogen((u - 0.45) / 0.42), b = bogen((u - 0.9) / 0.42), q = Math.max(a, b); z.kw = w * k; z.kn = 0.18 * k; z.kr = -s * 0.12 * k; miene(z, 'gespannt', k); miene(z, 'freut', zw(u, 1.25, 1.9, 0.2)); z.zeh = q; z.dehn = 0.03 * q; z.tz = 1; z.nick += 0.1 * k; z.seit = 0.16 * w * k; pfote(z, 'v', s, 0.7 + s * w * 1.8, 3.9 - 1.9 * q, 3.7 + 2.2 * q, -0.2 + 0.8 * q, zw(u, 0.15, 1.5, 0.22)); e.flink = 17; e.schaut = 0;
  } },
  erschrickt: { h: 'sitzt', d: 1.5, tu(u, z, s, e) {      // ein lauter Knall gleich nebenan: ducken, Augen auf, dann vorsichtig nachsehen
    const k = zw(u, -0.3, 0.85, 0.35), n = zw(u, 0.6, 1.45, 0.3); z.hy -= 0.35 * k; z.nick += 0.14 * k; z.hp = 0.12 + 0.3 * k; z.kn = 0.1 * k - 0.12 * n; z.kw = eng(e.wo, -1.3, 1.3) * (0.35 * k + 0.75 * n); z.dehn = -0.08 * k + 0.03 * n; miene(z, 'staunt', Math.max(k, n)); z.od = 0.75 * k; e.flink = 15; e.schaut = 0;
  } },
  dankt: { h: 'sitzt', d: 1.7, tu(u, z, s, e) {      // die Hand geht: ihr nachschauen, langsam blinzeln, das heißt bei Katzen „ich mag dich“
    const k = zw(u, 0, 1.7, 0.35); z.kw = eng(e.wo, -1.25, 1.25) * k; z.kn = -0.3 * k; z.kr = s * 0.16 * k; z.vor = 0.15 * k; miene(z, 'freut', k); miene(z, 'selig', zw(u, 0.4, 1.3, 0.3)); z.dehn = 0.02 * k; z.tb = 0.1 * k - 0.22; e.flink = 9; e.schaut = 0;
  } },
  empoert: { h: 'sitzt', d: 2.1, tu(u, z, s, e) {      // sanft angestoßen: auf den Stein hinunterschauen, noch mal hinschauen, dann ein Blick wie „im Ernst?“
    const k = zw(u, 0, 0.95, 0.2), n = weich((u - 0.9) / 0.3), w = eng(e.wo, -1.3, 1.3), g = eng(e.weg, -1.2, 1.2), v = zw(u, 1.35, 1.8, 0.12); z.kw = w * k + g * n; z.kn = 0.45 * k - 0.16 * n; miene(z, 'staunt', k); miene(z, 'skeptisch', n * (1 - weich((u - 1.4) / 0.2))); miene(z, 'grimmig', weich((u - 1.4) / 0.2)); z.od = 0.3 + 0.2 * k; z.seit = -0.2 * w * k; z.dehn = 0.05 * n; z.tz = 1.4; z.maul = 0.5 * v; pfote(z, 'v', w < 0 ? -1 : 1, 0.9, 2.0, 3.0, 0.7, k); z.zeh = k; e.flink = 13; e.schaut = 0;
  } },
  faucht: { h: 'steht', d: 0.8, tu(u, z, s, e) {      // Buckel, alles gesträubt, dem Stein zugewandt
    const k = weich(u / 0.14); z.nick -= 0.66 * k; z.s1 += 0.74 * k; z.s2 += 0.56 * k; z.hy += 0.6 * k; z.hz += 0.6 * k; z.vlz -= 0.9 * k; z.vrz -= 0.9 * k; z.hlz += 0.8 * k; z.hrz += 0.8 * k; z.kw = eng(e.wo, -1.2, 1.2) * k; z.kn = 0.12; miene(z, 'grimmig', k); z.lid = 0.1; z.gr = 0.6; z.dehn = 0.09 * k; z.zeh = k; z.od = 1; z.puff = 1; z.pup = 1; z.maul = 0.75 * zw(u, 0.12, 0.75, 0.12); z.bart = 1; z.tb = 1.35; z.tk = 0.02; e.flink = 19; e.schaut = 0;
  } },
  zurueck: { h: 'steht', d: 1.15, tu(u, z, s, e) {      // am Rand noch ein Blick über die Schulter, dann ist sie weg
    const k = holt(u / 0.35) * (1 - weich((u - 0.95) / 0.2)); z.kw = eng(e.weg, -1.5, 1.5) * k; z.seit = eng(e.weg, -1, 1) * 0.18 * k; z.kn = -0.1 * k; miene(z, 'stolz', eng(k, 0, 1)); z.tb = 1.35; z.ts = 0.3 * sin(u * 5); z.tz = 1; e.flink = 11; e.schaut = 0;
  } },
  /* mit einem Stein (ohne w: nie von selbst). e.stein: Richtung zum Stein, von da, wohin sie sich setzt; e.weg: von ihr aus zur Person */
  zielt: { h: 'lauert', d: 30, tu(u, z, s, e) {      // geduckt davor; ein langer Blick zur Person, „ich mach das jetzt“, dann wieder zum Stein, die Pfote schwebt schon
    const q = Math.max(0, sin(u * 5)), k = weich(u / 0.3), b = zw(u, 0.75, 1.85, 0.22), h = weich((u - 0.9) / 0.5), w = weich((u - 1.95) / 0.3); e.gier = e.stein; pfote(z, 'v', s, 0.45 + 0.5 * h, 2.4 - 1.3 * q * (1 - h) + 1.3 * h, 4.0 + 0.5 * q * (1 - h), -0.2 + 0.3 * h, k); z.zeh = h; z.hx = 0.3 * sin(u * 10) * w; z.hg = 0.08 * sin(u * 10) * w; z.kn = 0.34 - 0.36 * b; z.kw = eng(e.weg, -1.35, 1.35) * b; z.kr = s * 0.12 * b; miene(z, 'gespannt', 1 - b); miene(z, 'gelangweilt', b); z.ts = 0.32 * sin(u * 2.6); z.tz = 1.2; e.flink = b > 0.02 && u < 2 ? 10 : 18; e.schaut = 0;
  } },
  schiebt: { h: 'lauert', d: 3.6, tu(u, z, s, e) {      // Pfote drauf und wegschieben, ohne die Person aus den Augen zu lassen; danach war es niemand
    const k = zw(u, -0.2, 0.85, 0.2), p = weich(u / 0.45), n = weich((u - 1.1) / 0.35), g = eng(e.weg, -1.35, 1.35), a = zw(u, 2.1, 3.6, 0.35); e.gier = e.stein; pfote(z, 'v', s, 0.35, 1.5, 4.2 + 2.6 * p, 0.35, k); z.zeh = k; z.hz += 0.8 * p * (1 - n); z.nick += 0.08 * p * (1 - n); z.hy += 0.7 * n; z.kw = g * (1 - a) - s * 0.5 * a; z.kn = 0.06 - 0.2 * a; z.kr = s * (0.1 + 0.18 * n); miene(z, 'gelangweilt', 1 - n); miene(z, 'unschuldig', n); z.bx = -s * 0.7 * a; z.by = 0.8 * a; z.maul = 0.1 * a; z.ts = 0.25 * sin(u * 2.2); e.flink = u < 0.8 ? 30 : 10; e.schaut = 0;
  } },
  kickt: { h: 'lauert', d: 3.4, tu(u, z, s, e) {      // ein Hieb mit Schwung, hinterherschauen, zufrieden die Pfote lecken
    const p = weich(u / 0.16), k = zw(u, -0.2, 0.5, 0.16), n = weich((u - 0.6) / 0.4), l = zw(u, 1.7, 3.3, 0.3); e.gier = e.stein; pfote(z, 'v', s, 1.7 - 2.6 * p, 1.4 + 1.2 * sin(PI * p), 4.4 + 2.2 * p, 0.6, k); z.seit -= s * 0.22 * p * (1 - n); z.roll += s * 0.12 * p * (1 - n); z.hz += 0.9 * p * (1 - n); miene(z, 'gespannt', 1); z.zeh = k; z.dehn = 0.05 * k; z.maul = 0.3 * k;
    if (u > 0.6) { HALT.sitzt(z); z.kn = 0.12 * (1 - l); z.hp = 0; z.zeh = 0; miene(z, 'staunt', 1 - weich((u - 1.1) / 0.3)); miene(z, 'stolz', weich((u - 1.1) / 0.3)); z.kw = -s * 0.25 * zw(u, 1, 1.8, 0.3); } pfote(z, 'v', s, 0.5, 6.2, 6.1, -0.9, l); if (l > 0) { z.kn += 0.32 * l; z.kr = s * 0.1 * l; z.lid = 0.6 * l; lecken(z, u, l); } e.flink = u < 0.6 ? 34 : 5 + 8 * weich((u - 0.6) / 0.7); e.schaut = 0;
  } }
};
/* Gestreichelt: eine davon, danach geht sie. Hand und Katze gehen nach derselben Uhr (strich): Die Hand kommt, fährt vom Scheitel den Rücken entlang, hebt ab,
   kommt zurück, und nach zwei Strichen krault sie. ort: 0 Scheitel bis 1 vor dem Schwanz; druck: wie fest sie aufliegt; kraul: Fingerspitzen. */
export const HIN = 0.6, STRICH = 1.95, KRAUL = 1.8, RUNDE = 2 * STRICH + KRAUL;
export function strich(t) {
  if (t < HIN) return { ort: 0, druck: 0, kraul: 0, kommt: 1 - weich(t / HIN) }; t = (t - HIN) % RUNDE;
  if (t > 2 * STRICH) { const k = zw(t - 2 * STRICH, 0, KRAUL, 0.2); return { ort: 0.16, druck: 0.75 * k, kraul: k, kommt: 0 }; }
  t %= STRICH; const auf = 1.5, z = weich((t - auf) / (STRICH - auf)); return { ort: weich(t / auf) * (1 - z), druck: zw(t, 0, auf + 0.05, 0.2), kraul: 0, kommt: 0 };
}
/* Wie sie die Hand empfängt: Der Kopf drückt sich hinein, der Rücken wölbt sich ihr nach, am Ende hebt sich der Hintern */
const spuert = (u, z, s, e) => {
  const h = strich(u), d = h.druck, a = d * (1 - weich((h.ort - 0.1) / 0.28)), m = d * zw(h.ort, 0.2, 0.82, 0.25), b = d * weich((h.ort - 0.62) / 0.33), da = weich((u - HIN + 0.1) / 0.25), kr = h.kraul, w = 1 - da;
  /* die Hand kommt: hinschauen, sich strecken. Dann gibt der Rücken unter ihr nach und kommt hinter ihr wieder hoch, der ganze Körper geht mit ihr mit */
  miene(z, 'gespannt', 0.8 * w); miene(z, 'freut', da); miene(z, 'selig', da * eng(0.6 + a + 0.8 * m + kr, 0, 1)); z.nase = 0.6 * w * (0.5 + 0.5 * sin(u * 15));
  z.od = Math.max(z.od * w, 0.95 * a * (1 - kr)); z.kn = -0.36 * w - 0.16 * da - 0.2 * a; z.vor = 0.45 * w + 0.3 * a - 0.12 * b; z.hy += 0.45 * w * weich(u / 0.25) + 0.25 * a; z.nick -= 0.08 * w; z.dehn = 0.03 * w + 0.035 * a - 0.045 * m + 0.02 * b; z.kd = -0.07 * a - 0.05 * kr;
  z.hz -= 0.3 * m + 0.15 * b; z.seit = s * 0.1 * kr; z.roll = s * 0.07 * kr; z.kr = s * (0.5 * kr + 0.06 * sin(u * 2.6)); z.kw = s * -0.22 * kr; z.kr += 0.05 * sin(u * 6) * kr; z[s < 0 ? 'ol' : 'or'] = 0.6 * kr; z.zeh = 0.3 + 0.5 * m + 0.6 * kr; z.tk = 0.05 + 0.07 * b; e.flink = 11; e.schaut = 0; e.klingt = 0.3; return { ...h, a, m, b, da, kr };
};
const GENUSS = {
  reibt: { h: 'sitzt', d: 1e9, tu(u, z, s, e) { const h = spuert(u, z, s, e); z.hy += 0.3 * h.a + 0.25 * h.b; z.nick -= 0.07 * h.a; z.nick += 0.12 * h.m; z.s1 += 0.12 * h.m; z.seit += 0.05 * sin(u * 2.2); z.kr += 0.12 * sin(u * 2.9) * h.a; z.tz = 0.8; pfote(z, 'v', -s, 1.2, 1.2 * h.kr, 2.7, 0.5 * h.kr, h.kr); } },
  steigt: { h: 'steht', d: 1e9, tu(u, z, s, e) { const h = spuert(u, z, s, e), q = sin(u * 5); z.hy += 0.3 * h.m + 1.1 * h.b; z.nick += -0.14 * h.a + 0.24 * h.b; z.s1 += -0.1 * h.a + 0.2 * h.m - 0.1 * h.b; z.s2 += 0.12 * h.m; z.tb = 1.1 + 0.5 * h.b; z.tz = 0.9; z.seit += 0.08 * sin(u * 2.4); for (const p of [-1, 1]) pfote(z, 'v', p, 1.45, 0.75 * Math.max(0, p * q), 2.7, 0.2 * Math.max(0, p * q), h.da); } },
  rollt: { h: 'seite', d: 1e9, weit: 8, tu(u, z, s, e) { TUN.waelzt.tu(u < 1 ? u * 1.4 : 1.4 + 1.2 * (0.5 + 0.5 * sin((u - 1) * 1.3)), z, s, e); const q = sin(u * 3.6); z.seit = 0.2 * q; z.kw = 0.2 * q; miene(z, 'selig', weich(u / 0.5)); z.zeh = 0.5 + 0.5 * q; z.dehn = 0.02 * q; z.vly += 0.4 * q; z.vry -= 0.4 * q; e.flink = 9; e.schaut = 0; } },
  milchtritt: { h: 'kauert', d: 1e9, tu(u, z, s, e) { const h = spuert(u, z, s, e), q = sin(u * 5.2); z.s1 = -0.08 + 0.2 * h.m; z.s2 = -0.1; z.nick += 0.14 * h.b; z.hy += 0.6 * h.b; z.zeh = 0.5 + 0.5 * Math.abs(q); for (const p of [-1, 1]) pfote(z, 'v', p, 1.0, 1.1 * Math.max(0, p * q), 3.0, 0.35 * Math.max(0, p * q), h.da); } }
};

const Q = {};                                    // die gezeichnete Haltung: P samt Lidschlag und angehobenen Pfoten
export function leben(THREE, daten, scene, schattenGeo, schattenMat, regt, ton) {
  const K = koerper(THREE, daten, schattenGeo, schattenMat), P = { ...STAND }, Z = { ...STAND }, PV = {}; HALT.sitzt(P); K.gruppe.visible = K.boden.visible = false; scene.add(K.gruppe, K.boden);
  const WEIT = 130, TIEF = -34, pos = { x: 0, z: 0 }; let art = 'weg', ort = { x: 0, z: 0 }, gier = 0, hoch = 0, zeit = 0, plan = [], u = 0, was = null, seite = 1, zuletzt = [], frei = 99, eile = 1, flink = 8, wartet = 0, ph = 0;
  let rnd = Math.random, blinz = 2, sacc = { t: 0, w: 0, n: 0, hin: false }, zuck = [0, 0], glx = 0, glv = 0, unruhe = 0, vorX = 0, horch = null, gehoert = new Set(), wach = 0, stein = 0, dann = false, quer = null, dreht = null, tempo = 0, gierAlt = 0, gierV = 0, fahrt = 0, fl = 10, acht = null, reiz = 0, satt = 0, person = 0, reizWo = 0, erinnert = 99, finger = null; const SW = Array.from({ length: 8 }, () => ({ x: 0, y: 0, xv: 0, yv: 0 })); let hochAlt = 0, hochV = 0; const BL = { w: 0, n: 0, wv: 0, nv: 0 }; const TRITT = {}; for (const p of ['vl', 'vr', 'hl', 'hr']) TRITT[p] = { x: 0, z: 0, k: 1, vx: 0, vz: 0, d: 0.2, an: false, ab: 0, ox: 0, oy: 0, oz: 0, y: 0 };
  const saat = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  /* Ein Wert folgt seinem Ziel wie an einer Feder: ohne Ruck, mit Schwung. w: wie straff; d: 1 kommt ohne Nachschwingen an */
  const nulle = () => { for (const k of L) PV[k] = 0; gierV = fahrt = 0; BL.w = BL.n = BL.wv = BL.nv = 0; acht = null; reiz = 0; }; nulle();
  function feder(o, k, v, kv, ziel, w, d, dt) { const n = Math.min(8, Math.ceil(w * dt / 0.3)), h = dt / n; let x = o[k], q = v[kv]; for (let i = 0; i < n; i++) { q = (q + w * w * h * (ziel - x)) / (1 + 2 * d * w * h + w * w * h * h); x += q * h; } o[k] = x; v[kv] = q; }
  const stoss = (o) => { for (const k in o) PV[k] += o[k]; };
  /* etwas zieht ihre Aufmerksamkeit an: x, z, wie lange, wie hoch sie schaut (n), wie wichtig */
  const achte = (x, z, t, n = null, wie = 1) => { if (!acht || acht.wie <= wie || acht.t < 0.2) acht = { x, z, t, n, wie }; };
  const zeig = (an) => { K.gruppe.visible = K.boden.visible = an; regt(0); };
  /* Jede Pfote, die auf dem Brett steht, bleibt an ihrem Fleck liegen, auch wenn sich der Körper darüber dreht oder verlagert. Ist sie zu weit von dort weg,
     wo sie hingehört, hebt sie sich und tritt nach: höchstens zwei zugleich, und nie zwei auf derselben Seite oder beide vorn. */
  const GEGEN = { vl: 'hr', vr: 'hl', hl: 'vr', hr: 'vl' };
  function tritt(G, dt, frei) {
    const vor = eng(tempo * 0.12, -0.45, 0.45), dauer = 0.27 / (1 + Math.abs(tempo) * 0.2), c = cos(gier), n = sin(gier); let auf = null, viel = 0, arg = null, weit = 0.62 + 0.05 * Math.min(6, Math.abs(tempo));
    for (const p in TRITT) {
      const q = TRITT[p], s = Math.hypot(G[p + 'x'], G[p + 'z']) < 0.01 ? 0 : 1, a = gier + vor * s, ca = cos(a), sa = sin(a), lx = G[p + 'x'] * GROSS, lz = G[p + 'z'] * GROSS; q.zx = pos.x + lx * ca + lz * sa; q.zz = pos.z - lx * sa + lz * ca;
      const steht = !frei && G[p + 'b'] < 0.4 && G[p + 'y'] < (q.an ? 0.35 : 0.06) && (q.an || q.ab <= 0); if (!steht) { if (q.an) { q.an = false; q.k = 1; q.ab = frei && hoch > 0.05 ? 0 : 1; const dx = q.x - pos.x, dz = q.z - pos.z; q.ox = (dx * c - dz * n) / GROSS - G[p + 'x']; q.oz = (dx * n + dz * c) / GROSS - G[p + 'z']; q.oy = q.y; } if (q.ab > 0) { const k = weich(q.ab); G[p + 'x'] += q.ox * k; G[p + 'z'] += q.oz * k; G[p + 'y'] += q.oy * k; if (G[p + 'y'] < 0.5) G[p + 'y'] += Math.min(0.8, Math.hypot(q.ox, q.oz) * 0.5) * bogen(q.ab); q.ab -= dt / 0.18; } continue; } if (!q.an) { q.an = true; q.k = 1; q.x = pos.x + lx * c + lz * n; q.z = pos.z - lx * n + lz * c; }
      q.weg = Math.hypot(q.zx - q.x, q.zz - q.z); if (q.weg > 9) { q.x = q.zx; q.z = q.zz; q.k = 1; q.weg = 0; }
      if (q.k < 1) { viel++; arg = p; } else if (q.weg > weit && G[p + 'y'] < 0.05 && (!auf || q.weg > TRITT[auf].weg)) auf = p;
    }
    if (auf && (viel === 0 || (viel === 1 && GEGEN[arg] === auf && TRITT[arg].k > 0.12))) { const q = TRITT[auf]; q.k = 0; q.vx = q.x; q.vz = q.z; q.d = dauer * (0.8 + Math.min(1.2, q.weg * 0.2)); }
    for (const p in TRITT) {
      const q = TRITT[p]; if (!q.an) continue; let y = 0;
      if (q.k < 1) { q.k = Math.min(1, q.k + dt / q.d); const k = weich(q.k); q.x = q.vx + (q.zx - q.vx) * k; q.z = q.vz + (q.zz - q.vz) * k; y = Math.min(1.3, 0.45 + 0.24 * Math.hypot(q.zx - q.vx, q.zz - q.vz)) * bogen(q.k); G[p + 'n'] += 0.55 * bogen(q.k) * (1 - q.k); if (q.k === 1) unruhe += 0.6; }
      const dx = q.x - pos.x, dz = q.z - pos.z; G[p + 'x'] = (dx * c - dz * n) / GROSS; G[p + 'z'] = (dx * n + dz * c) / GROSS; G[p + 'y'] += q.y = y;
    }
  }
  const nimm = (name, liste = TUN) => { was = { name, ...liste[name] }; u = 0; seite = rnd() < 0.5 ? -1 : 1; gehoert.clear(); };
  const tue = (name, s = 1) => { was = { name, ...TUN[name] }; u = 0; seite = s; wartet = 0; gehoert.clear(); };      // eine Antwort, ohne den gemeinsamen Zufall anzufassen
  const einmal = (t, art) => { if (u >= t && !gehoert.has(art)) { gehoert.add(art); ton(art, pos.x); } };
  const steh = () => { Object.assign(Z, STAND); };
  function waehle() {
    const L = Object.entries(TUN).filter(([n, t]) => t.w && !zuletzt.includes(n) && (!t.weit || frei >= t.weit)); let s = 0; for (const [, t] of L) s += t.w; let r = rnd() * s; for (const [n, t] of L) if ((r -= t.w) <= 0) { zuletzt.push(n); if (zuletzt.length > 7) zuletzt.shift(); return nimm(n); } nimm('ruht');
  }
  /* ---------- Wege ---------- */
  const sprung = (nach, dauer, h, o = {}) => ({ art: 'sprung', nach, dauer, h, ducken: 0.2, ...o }), lauf = (x, z, v, o = {}) => ({ art: 'lauf', x, z, v, ...o }), abstand = (ax, az, bx, bz, p) => { const dx = bx - ax, dz = bz - az, k = eng(((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(p.x - ax - k * dx, p.z - az - k * dz); };
  /* Von welcher Stelle am Rand sie zu (x, z) läuft: seitlich, wo keine Steine im Weg liegen. null: Es ist kein Weg frei, dann springt sie gleich hin. */
  function weg(x, z, steine) {
    let best = null, gut = 3.4; for (const s of rnd() < 0.5 ? [1, -1] : [-1, 1]) for (const w of [-0.25, 0.1, -0.6, 0.4, -0.95]) { const bx = x + s * cos(w) * 13.5, bz = z + sin(w) * 13.5; if (Math.hypot(bx, bz) > 27) continue; let m = 9; for (const d of steine) m = Math.min(m, abstand(bx, bz, x, z, d)); if (m > gut + 0.4) { gut = m; best = { x: bx, z: bz, s }; } } return best;
  }
  const liebt = () => { plan = []; art = 'genuss'; wartet = 0; const L = Object.keys(GENUSS).filter((n) => !GENUSS[n].weit || frei >= GENUSS[n].weit); nimm(L[Math.floor(rnd() * L.length)], GENUSS); regt(0); };
  /* Sich umdrehen, wie Katzen es tun: erst schaut der Kopf hin, dann folgen Brust und Vorderpfoten, die Hinterpfoten treten nach. Die Pfoten stehen dabei
     fest auf dem Brett und versetzen sich einzeln (tritt). drehe gibt true zurück, wenn sie fertig ist. */
  const wende = (ziel) => { const w = kurz(ziel - gier); return { von: gier, w, t: 0, d: 0.5 + Math.abs(w) * 0.4, s: Math.sign(w) || 1 }; };
  function drehe(q, dt) {
    q.t += dt; const a = Math.abs(q.w), vor = 0.16, k = weich((q.t - vor) / q.d), alt = gier, gross = eng((a - 0.35) / 0.5, 0, 1), mitte = zw(q.t, 0.05, q.d + 0.1, 0.22), rest = q.w * (1 - k), H = Math.min(a, 1);
    gier = q.von + q.w * k; if (gross > 0) { HALT.steht(Z); Z.hy = 4.55 + 0.5 * gross; Z.hz = -2.8; Z.nick = -0.1; Z.tb = 0.25; Z.tk = 0.06; Z.ts = -q.s * 0.16 * mitte; } else HALT.sitzt(Z);
    Z.kw = eng(rest, -1.05, 1.05) * weich(q.t / 0.14); Z.kr = -q.s * 0.1 * mitte * H; Z.kn = 0.14 * mitte * gross; Z.seit += q.s * 0.42 * mitte * H; Z.hg -= q.s * 0.2 * mitte * gross; Z.roll -= q.s * 0.05 * mitte * H; Z.dreh -= q.s * 0.08 * mitte * H; flink = 13; return q.t > vor + q.d && Math.abs(gier - alt) < 1e-3;
  }
  const fern = (s, z) => [s * WEIT, TIEF, z];
  const FP = [0, 1, 2, 3].map(() => new THREE.Vector3()), FQ = new THREE.Quaternion(), FN = new THREE.Vector3();
  function fellort(l, k, o) {                     // Punkt k (0 bis 1) auf der Linie über die Stellen l, weich verbunden
    const n = l.length - 1, x = eng(k, 0, 1) * n, i = Math.min(n - 1, Math.floor(x)), t = x - i; for (let j = 0; j < 4; j++) { const q = l[eng(i + j - 1, 0, n)]; q.b.localToWorld(FP[j].copy(q.v)); }
    const [a, b, c, d] = FP, t2 = t * t, t3 = t2 * t; for (const w of ['x', 'y', 'z']) { o.p[w] = 0.5 * (2 * b[w] + (c[w] - a[w]) * t + (2 * a[w] - 5 * b[w] + 4 * c[w] - d[w]) * t2 + (3 * b[w] - a[w] - 3 * c[w] + d[w]) * t3); o.hin[w] = 0.5 * (c[w] - a[w] + 2 * (2 * a[w] - 5 * b[w] + 4 * c[w] - d[w]) * t + 3 * (3 * b[w] - a[w] - 3 * c[w] + d[w]) * t2); }
    o.hin.normalize(); o.n.set(0, 0, 0); for (const [j, w] of [[i, 1 - t], [i + 1, t]]) o.n.addScaledVector(FN.set(0, Math.sign(l[j].v.y) || 1, 0).applyQuaternion(l[j].b.getWorldQuaternion(FQ)), w); o.n.addScaledVector(o.hin, -o.n.dot(o.hin)).normalize(); o.rund = 2.5 * GROSS; o.tief = 0.6; o.kopf = 0;
  }
  const los = (a, p) => { dann = false; dreht = null; art = a; plan = p; if (p[0]) p[0].t = 0; was = null; u = 0; };
  function fertig() { plan.shift(); if (plan[0]) { plan[0].t = 0; return; } if (dann) { dann = false; art = 'sitzt'; liebt(); return; } if (art === 'spielt') { art = 'sitzt'; nimm('zielt'); return; } if (art === 'kommt') { stoss({ dehn: -1.5, ts: 3, kd: -0.8 }); art = 'sitzt'; zuletzt = ['ruht']; nimm(rnd() < 0.7 ? 'miaut' : 'neigt'); wartet = 0.35; } else if (art === 'geht' || art === 'flieht') { art = 'weg'; zeig(false); } }

  const lenke = (ziel, w, dt) => { const o = { g: gier }, v = { g: gierV }; feder(o, 'g', v, 'g', gier + kurz(ziel - gier), w, 1, dt); gier = o.g; gierV = v.g; };
  function schritt(p, dt) {                       // ein Stück Weg; setzt Z, pos, hoch, gier
    p.t += dt * eile;
    if (p.art === 'tu') { const t = (p.liste || TUN)[p.name]; HALT[t.h](Z, seite); { const e = { gier: 0, y: 0, flink: 0, ton() {}, wo: p.wo === undefined ? 0 : kurz(p.wo - gier), weg: kurz(person - gier) }; t.tu(p.t, Z, p.s || seite, e); flink = e.flink || 9; } if (p.t >= p.d) fertig(); return; }
    if (p.art === 'dreh') { if (!p.w) p.w = wende(p.gier); if (drehe(p.w, dt * eile)) fertig(); return; }
    if (p.art === 'lauf') {
      const dx = p.x - pos.x, dz = p.z - pos.z, r = Math.hypot(dx, dz), soll = Math.atan2(dx, dz), renn = p.v > 34, vz = Math.min(p.v * eile, p.ohne ? 1e9 : Math.sqrt(64 * eile * r) + 0.8);
      if (!renn && !p.los) { const d = kurz(soll - gier); if (Math.abs(d) > 0.75 && r > 2) { p.w = p.w || wende(soll); if (!drehe(p.w, dt * eile * 1.3) && Math.abs(kurz(soll - gier)) > 0.35) return; } p.los = true; }      // erst umdrehen, dann los
      if (p.scharrt && p.t < p.scharrt) {      // die Pfoten rennen schon, sie kommt noch nicht vom Fleck
        lenke(soll, 15, dt); HALT.steht(Z); ph += dt * 4.6; gang(Z, ph, 6, 1.5, true); Z.hy -= 0.9; Z.hz -= 0.7; Z.nick = -0.1; Z.vlb = Z.vrb = Z.hlb = Z.hrb = 0.45; Z.puff = 1; miene(Z, 'staunt'); Z.od = 0.9; Z.zeh = 1; Z.tb = 0.3; flink = 30; return; }
      fahrt += eng(vz - fahrt, -160 * eile * dt, (renn ? 420 : 62) * eile * dt); const v = fahrt, w = Math.min(r, v * dt);
      if (r > 0.4) lenke(soll, renn ? 15 : 9, dt); if (r > 1e-3) { pos.x += dx / r * w; pos.z += dz / r * w; } HALT.steht(Z); const weit = (renn ? 9.5 : 1.9 + v * 0.133) * GROSS; ph += v * dt * (renn ? 0.42 : 0.62) / weit; gang(Z, ph, weit / GROSS, renn ? 1.7 : 1.05, renn); flink = 30;
      if (renn) { Z.tb = 0.25; Z.tk = 0.02; Z.od = 0.5; Z.pup = 1; Z.hy -= 0.7; Z.hp = 0.25; if (p.angst) { miene(Z, 'staunt'); Z.puff = 1; Z.od = 0.9; } } else { Z.tb = 1.3; Z.tk = 0.06; Z.tz = 0.9; Z.kn = 0.02 + 0.03 * sin(ph * 4 * PI); Z.ts = 0.09 * sin(ph * 2 * PI); Z.mund = 0.4; if (p.stolz) { Z.tz = 1.5; Z.hy += 0.25; miene(Z, 'stolz'); Z.mund = -0.5; Z.lid = 0.7; Z.kn = -0.24; } } if (r < (p.ohne ? 1.5 : 0.12)) { if (!p.ohne) fahrt = 0; fertig(); } return;
    }
    /* Sprung: ducken, strecken, landen */
    const a = p.ducken; if (!p.von) p.von = [pos.x, hoch, pos.z]; const [x0, y0, z0] = p.von, [x1, y1, z1] = p.nach, soll = Math.atan2(x1 - x0, z1 - z0);
    if (p.t < a) { if (!p.starr) lenke(soll, 14, dt); HALT.lauert(Z); const v = p.t / a, w = a > 0.35 ? zw(v, 0.1, 0.8, 0.2) : 0; Z.hy = 2.7; Z.hz -= 0.5 * v; Z.nick = -0.12; Z.kn = -0.3; Z.hx = 0.4 * sin(p.t * 17) * w; Z.hg = 0.1 * sin(p.t * 17) * w; Z.dehn = -0.08 * v; miene(Z, 'gespannt'); if (p.angst) { Z.puff = 1; Z.od = 1; miene(Z, 'staunt'); } flink = 20; return; }
    if (!p.ab) { p.ab = true; stoss({ dehn: p.h > 10 ? 3.2 : 2, kd: 1.5, tb: -6 }); }
    const k = eng((p.t - a) / p.dauer, 0, 1); gier = p.t - a < dt * 2 && p.vorn !== undefined ? p.vorn : p.starr ? gier : gier + kurz(soll - gier) * (1 - Math.exp(-dt * 20)); const kx = k + (p.sanft || 0) * k * (1 - k); pos.x = x0 + (x1 - x0) * kx; pos.z = z0 + (z1 - z0) * kx; hoch = y0 + (y1 - y0) * k + p.h * 4 * k * (1 - k);
    HALT.steht(Z); const steil = Math.atan2((y1 - y0) + p.h * 4 * (1 - 2 * k), Math.hypot(x1 - x0, z1 - z0)), f = Math.min(1, k * 8, (1 - k) * 8), auf = 1 - weich((k - 0.35) / 0.4); Z.nick = eng(-steil, -0.95, 0.75) * f; Z.kn = Z.nick * 0.25; Z.hp = -0.1; Z.s1 = -0.12 * auf + 0.22 * (1 - auf);
    for (const s of ['l', 'r']) { const m = s === 'l' ? -1 : 1; Z['v' + s + 'b'] = Z['h' + s + 'b'] = 1; setz(Z, { ['v' + s + 'z']: 4.7 + 0.5 * m * auf, ['v' + s + 'y']: 1.7 - 0.5 * (1 - auf), ['v' + s + 'n']: 0.5 * auf - 0.2 * (1 - auf), ['h' + s + 'z']: -2.7 - 3.7 * auf + 2.4 * (1 - auf), ['h' + s + 'y']: 1.4 + 0.5 * (1 - auf), ['h' + s + 'n']: 1.2 * auf }); }
    Z.tb = 0.15 + 0.5 * (1 - auf); Z.tk = 0.04; miene(Z, 'gespannt'); Z.zeh = 1; Z.dehn = 0.05; Z.od = 0.3; if (p.angst) { miene(Z, 'staunt'); Z.maul = 0.45; Z.puff = 1; Z.od = 0.9; } flink = 24;
    if (k >= 1) { hoch = y1; if (y1 === 0) { const h = eng(p.h / 34, 0.25, 1); stoss({ dehn: -5.2 * h, kd: -3 * h, platt: -2.4 * h, hy: -30 * h, nick: 1.6 * h, hz: p.starr ? 0 : 12 * h, kn: 4 * h, tb: 5 * h, od: 3 * h }); fahrt = p.starr ? 0 : 24; regt(0); } fertig(); }
  }

  /* Was um sie herum auffällt, während sie nur dasitzt: ein Finger vor ihr, ein Stein, der nach dem Schuss neben ihr liegen geblieben ist */
  function merkt(um, dt) {
    const f = um.finger, q = um.stein, wo = (o) => kurz(Math.atan2(o.x - pos.x, o.z - pos.z) - gier), fern = (o) => Math.hypot(o.x - pos.x, o.z - pos.z); erinnert += dt;
    if (f && fern(f) < 17) {
      const w = wo(f); if (finger) reiz += Math.min(4, Math.hypot(f.x - finger.x, f.z - finger.z)); achte(f.x, f.z, 0.7, null, 2); if (/doest|liegt|blinzelt|brust|flanke/.test(was.name)) tue('ruht');
      if (was.name === 'tatzt') reizWo = gier + w; else if (fern(f) < 10.5 && reiz > 2.5 && !satt && Math.abs(w) < 1.4 && was.name !== 'zielt') { satt = 3.6 + Math.random() * 2; reiz = 0; reizWo = gier + w; tue('tatzt', w < 0 ? -1 : 1); }
      finger = { x: f.x, z: f.z };
    } else { finger = null; reiz = 0; }
    if (q && erinnert < 1.9 && erinnert > 0.9 && was.name === 'ruht') { const w = wo(q); if (fern(q) < 8.5 && Math.abs(w) < 1.5) { erinnert = 9; reizWo = gier + w; tue('riecht', w < 0 ? -1 : 1); } }
  }

  return {
    koerper: K, art: () => art, was: () => (plan[0] ? plan[0].art : was && was.name), haltung: P, nimm: (n) => { wartet = 0; nimm(n, TUN[n] ? TUN : GENUSS); },
    sitz(x, z, dreh, n = 0) { rnd = saat((x * 971 + z * 7919 + n * 131) | 0); ort = { x, z }; pos.x = x; pos.z = z; gier = dreh; hoch = 0; Object.assign(P, STAND); HALT.sitzt(P); nulle(); for (const q of SW) { q.x = P.tk; q.y = P.ts; q.xv = q.yv = 0; } los('sitzt', []); zuletzt = []; nimm('ruht'); eile = 1; dreht = null; tempo = 0; gierAlt = gier; for (const p in TRITT) TRITT[p].an = false; zeig(true); },
    /* gibt zurück, wie viele Sekunden es dauert, bis sie sitzt */
    kommt(x, z, dreh, steine, n = 0) {
      rnd = saat((x * 971 + z * 7919 + n * 131) | 0); ort = { x, z }; eile = 1; const w = weg(x, z, steine), s = w ? w.s : x >= 0 ? 1 : -1, ab = w || { x, z }; pos.x = s * WEIT; pos.z = ab.z - 10; hoch = TIEF; gier = -s * PI / 2; const a = sprung([ab.x, 0, ab.z], 0.78, 34, { ducken: 0, sanft: 0.6 }); zeig(true);
      los('kommt', w ? [a, lauf(x, z, 19), { art: 'dreh', gier: dreh }] : [a, { art: 'dreh', gier: dreh }]); return w ? 3 : 2.1;
    },
    /* blick: Richtung, in die sie sich dabei stellt, damit man Hand und Rücken von der Seite sieht */
    genuss(blick = null, wer = 0) { if (art === 'weg') return; quer = blick; person = wer; acht = null; if ((art === 'spielt' || art === 'kommt') && plan[0]) { dann = true; return; } if (art !== 'sitzt') { pos.x = ort.x; pos.z = ort.z; hoch = 0; } liebt(); },      // unterwegs zu einem Stein: erst ankommen
    /* Zu einem Stein gehen und sich davor ducken; gibt zurück, wie viele Sekunden das dauert. Danach wartet sie, bis schlag() kommt. */
    zu(x, z, d) {
      const w = Math.hypot(x - pos.x, z - pos.z), g = Math.atan2(d.x - x, d.z - z); ort = { x, z }; stein = g; eile = 1; hoch = 0; los('spielt', w > 1.5 ? [lauf(x, z, 13), { art: 'dreh', gier: g }] : [{ art: 'dreh', gier: g }]); regt(0); return w / 10 + 1.0 + (w > 1.5 ? 0.4 * Math.abs(kurz(Math.atan2(x - pos.x, z - pos.z) - gier)) + 0.4 * Math.abs(kurz(g - Math.atan2(x - pos.x, z - pos.z))) : 0.4 * Math.abs(kurz(g - gier)));
    },
    schlag(raus) { if (art === 'spielt') { plan = []; art = 'sitzt'; } if (art !== 'sitzt') return; const s = was && was.name === 'zielt' ? seite : 0; wartet = 0; nimm(raus ? 'kickt' : 'schiebt'); if (s) seite = s; },
    /* Wo die streichelnde Hand gerade hingehört (Weltkoordinaten): o.p auf dem Fell, o.n aus dem Fell heraus, o.hin Strichrichtung, o.druck, o.kraul; o.kommt 1: Sie setzt sich noch zurecht, die Hand wartet; o.kopf: die Hand ist am Kopf; o.rund und o.tief: Rundung quer zum Strich und Fell, in cm. false: Es ist vorbei */
    streichel(o) {
      if (art !== 'genuss' && !dann) return false; const da = art === 'genuss', h = strich(da ? u : 0), bauch = da && was.name === 'rollt'; K.gruppe.updateMatrixWorld(true); o.kommt = da ? 1 - weich((u - 0.12) / (HIN - 0.12)) : 1;
      if (bauch) { fellort(K.fellort.bauch, 0.5 + 0.5 * sin(u * 2.4), o); o.kraul = o.druck = weich((u - HIN) / 0.3) * (0.8 + 0.2 * sin(u * 9)); return true; }
      fellort(K.fellort.ruecken, h.ort, o); o.n.y += 1.6 * (1 - weich(h.ort / 0.45)); o.n.normalize(); o.hin.addScaledVector(o.n, -o.n.dot(o.hin)).normalize();      // auf dem Kopf liegt die Hand flach, auch wenn er sich ihr entgegenreckt
      if (h.kraul) { o.p.x += 0.25 * sin(u * 11) * h.kraul; o.p.z += 0.25 * cos(u * 11) * h.kraul; } o.druck = h.druck; o.kraul = h.kraul; o.kopf = 1 - weich((h.ort - 0.15) / 0.25); o.rund = (2.5 + 0.5 * o.kopf) * GROSS; return true;
    },
    /* Drei Punkte ihres Körpers, um zu erkennen, ob jemand auf sie tippt */
    leib: () => { K.gruppe.updateMatrixWorld(true); return ['kopf', 'brust', 'huefte'].map((n) => new THREE.Vector3().setFromMatrixPosition(K.K(n).matrixWorld)); },
    /* Wo sie eben ist, wenn sie auf dem Brett steht, sonst null; bleib: gleich hier sitzen bleiben, ohne Sprung im Bild */
    wo: () => (art === 'weg' || art === 'geht' || art === 'flieht' || hoch > 0.5 || (plan[0] && plan[0].art === 'sprung') ? null : { x: pos.x, z: pos.z }),
    bleib(x, z) { ort = { x, z }; dann = false; if (Math.hypot(pos.x - x, pos.z - z) > 14) { pos.x = x; pos.z = z; } if (art === 'genuss') return; hoch = 0; plan = []; art = 'sitzt'; wartet = 0; nimm('ruht'); },
    geht(steine = []) {
      if (art === 'weg' || art === 'geht' || art === 'flieht') return; const w = weg(ort.x, ort.z, steine), s = w ? w.s : ort.x >= 0 ? 1 : -1, p = []; eile = 1; dann = false; const luft = art === 'kommt' && plan[0] && plan[0].art === 'sprung' ? plan[0] : null, lt = luft && luft.t;
      if (art === 'kommt') { const l = luft ? luft.nach : [pos.x, 0, pos.z]; p.push(sprung(fern(l[0] >= 0 ? 1 : -1, l[2] - 14), 0.95, 32)); los('geht', luft ? [luft, ...p] : p); if (luft) luft.t = lt; return; }      // noch gar nicht da: gleich wieder kehrt
      if (art === 'genuss') p.push({ art: 'tu', name: 'dankt', d: 1.7, wo: person }); else if (rnd() < 0.3 && frei > 7.5) p.push({ art: 'tu', name: 'buckel', d: 1.5 }); if (w) p.push(lauf(w.x, w.z, 17, { ohne: true })); if (w && art !== 'genuss') p.push({ art: 'tu', name: 'zurueck', d: 1.15 }); const e = w || ort; p.push(sprung(fern(s, e.z - 14), 0.95, 32, { ducken: 0.45 })); los('geht', p);
    },
    /* Ein Stein trifft sie. (x, z): wo er herkam, v: wie schnell. Sie bekommt den Stoß in seine Richtung ab; ein sanfter empört sie nur, ein fester lässt sie
       hochfahren, den Stein anfauchen und davonrennen, ein harter schleudert sie gleich davon. */
    flieht(x = 0, z = 0, v = 100) {
      if (art === 'weg' || art === 'flieht') return; if (art !== 'genuss') { pos.x = ort.x; pos.z = ort.z; } hoch = 0; let dx = pos.x - x, dz = pos.z - z; const l = Math.hypot(dx, dz); if (l < 0.5) { dx = pos.x >= 0 ? 1 : -1; dz = 0; } else { dx /= l; dz /= l; }
      const her = Math.atan2(-dx, -dz), a = kurz(her + PI - gier), lx = sin(a), lz = cos(a), k = eng(v / 130, 0.3, 1.25), s = Math.abs(dx) > 0.3 ? Math.sign(dx) : pos.x >= 0 ? 1 : -1, q = eng(pos.z + dz * 5, -14, 14), sx = kurz(her - gier) < 0 ? -1 : 1; eile = 1; acht = null; reizWo = her;
      stoss({ hx: lx * 34 * k, hz: lz * 34 * k, roll: lx * 5 * k, nick: lz * 4 * k, platt: -2.5 * k, kr: lx * 7 * k, kn: 5 * k, od: 9 * k, ts: -lx * 6 * k }); fahrt = 0;
      if (v < 45) los('flieht', [{ art: 'tu', name: 'empoert', d: 2.1, wo: her, s: sx }, lauf(pos.x + s * 13, q - 1, 20, { ohne: true, stolz: true }), sprung(fern(s, q - 16), 0.95, 32)]);
      else {
        const w = v < 130 ? 1.5 + 1.8 * k : 5.5, h = v < 130 ? 4 + 5 * k : 12, nx = pos.x + dx * w, nz = pos.z + dz * w; los('flieht', [sprung([nx, 0, nz], 0.24 + 0.017 * h, h, { ducken: 0, angst: true, starr: true }), ...(v < 130 ? [{ art: 'tu', name: 'faucht', d: 0.8, wo: her, s: sx }] : []), lauf(nx + s * 11, nz + dz * 2 - 2, 62, { ohne: true, angst: true, scharrt: v < 130 ? 0.42 : 0.3 }), sprung(fern(s, nz - 18), 0.75, 30, { ducken: 0.04, angst: true })]); PV.puff += 14;
      } regt(0);
    },
    weg() { if (art === 'weg') return; los('weg', []); zeig(false); },
    /* Ein Klack in der Nähe: beide Ohren hin, bei einem lauten zuckt sie zusammen, gleich nebenan erschrickt sie */
    knall(x, z, v) {
      if (art !== 'sitzt' && art !== 'genuss') return; horch = { x, z, t: 0.7 }; const n = Math.hypot(x - pos.x, z - pos.z), k = eng(v / 160, 0, 1) * eng(1.5 - n / 14, 0, 1); if (k < 0.12) return;
      stoss({ platt: -0.9 * k, od: 6 * k, hp: 1.6 * k, kn: 1.5 * k, bart: 4 * k }); if (k > 0.75 && art === 'sitzt' && !was.name.match(/zielt|erschrickt/)) { reizWo = Math.atan2(x - pos.x, z - pos.z); tue('erschrickt'); }
    },
    /* Ein Stein fällt vom Brett: Sie reckt den Hals und sieht ihm nach */
    faellt(x, z) { if (art === 'sitzt') achte(x * 1.15, z * 1.15, 1.7, 0.3, 2); },
    /* Drüben ruft, klatscht oder winkt jemand. wo: Richtung von ihr aus */
    hoert(wo) { if (art !== 'sitzt') return; horch = { x: pos.x + 40 * sin(wo), z: pos.z + 40 * cos(wo), t: 1.6 }; achte(horch.x, horch.z, 2.2, -0.34, 1); stoss({ ol: -3, or: -3 }); if (/doest|liegt/.test(was.name)) tue('ruht'); },
    /* ziel: { x, z, v } der Stein, auf den sie schaut; steht: Abstand zum nächsten liegenden Stein; dreh: wohin sie sich setzt */
    /* um: { finger: { x, z } eine Fingerspitze auf dem Brett, stein: { x, z } der nächste liegende Stein } */
    takt(dt, ziel, dreh, platzda, um = {}) {
      if (art === 'weg') return; dt = Math.min(dt, 0.1); zeit += dt; frei = platzda; if (art !== 'genuss' && art !== 'geht' && art !== 'flieht') person = dreh; const rollt = !!ziel && ziel.v > 0; steh(); flink = 8; let e = { gier: 0, y: 0, flink: 0, schaut: 1, klingt: 0, ton: einmal, stein: kurz(stein - dreh) || 1e-6, weg: kurz(dreh - gier), wo: kurz(reizWo - gier) };
      satt = Math.max(0, satt - dt); if (art === 'sitzt' && !plan[0] && !rollt) merkt(um, dt);
      if (plan[0]) { eile = rollt ? Math.min(3, eile + dt * 12) : dann ? 1.6 : 1; schritt(plan[0], dt); if (art === 'weg') return; e.schaut = art === 'kommt' ? 0.4 : 0; if (plan[0] && plan[0].art !== 'sprung') hoch = Math.max(0, hoch - dt * 30); e.klingt = plan[0] ? 1 : 0.5; }
      else {
        pos.x += (ort.x - pos.x) * (1 - Math.exp(-dt * 6)); pos.z += (ort.z - pos.z) * (1 - Math.exp(-dt * 6)); hoch = 0;
        if (rollt && art === 'sitzt') {      // zusehen; kommt er auf sie zu, macht sie sich klein und lehnt sich weg, saust er knapp vorbei, hebt sie die Pfote danach
          if (!wach) { wach = 1; acht = null; if (was.h !== 'sitzt' || was.w || /kickt|riecht|tatzt/.test(was.name)) nimm('ruht'); } HALT.sitzt(Z); u = 0;
          const rx = pos.x - ziel.x, rz = pos.z - ziel.z, n = Math.hypot(rx, rz), vv = ziel.v * ziel.v, t = ziel.vx === undefined ? 9 : (rx * ziel.vx + rz * ziel.vz) / vv, eng2 = t > 0 ? Math.sqrt(Math.max(0, n * n - t * t * vv)) : n, droht = t > 0 ? weich((0.62 - (t - 5 / ziel.v)) / 0.4) * weich((6.6 - eng2) / 1.8) : 0, nah = eng(1.4 - n / 11, 0, 1) * Math.min(1, ziel.v / 40) * (1 - droht);
          const w = kurz(Math.atan2(-rx, -rz) - gier), s = w < 0 ? -1 : 1, c = Math.cos(w); erinnert = 0; Z.pup = 1; Z.bart = 0.6; Z.tz = 1; Z.s1 += 0.05; pfote(Z, 'v', s, 0.95 + 0.9 * Math.abs(sin(w)) * nah, 2.4, 2.6, 0.5, Math.max(nah, 0.75 * droht)); Z.seit -= sin(w) * (0.1 * nah + 0.34 * droht); Z.roll += -sin(w) * 0.12 * droht; Z.hx -= sin(w) * 0.5 * droht; Z.nick -= c * 0.12 * droht; Z.hy -= 0.3 * droht; Z.hp += 0.25 * droht; Z.od = 0.2 * nah + 0.9 * droht; Z.lid = 0.55 * droht * weich((0.16 - t) / 0.12); flink = 12 + 7 * droht;
        }
        else {
          if (wach) { wach = 0; nimm('ruht'); was.d = 1.6; }
          if ((wartet -= dt) < 0) u += dt; HALT[was.h](Z, seite); was.tu(u, Z, seite, e); if (art === 'genuss' && quer !== null && was.name !== 'rollt') e.gier = kurz(quer - dreh); if (e.flink) flink = e.flink; if (u >= was.d) { if (art === 'genuss' || was.name !== 'ruht') { if (art !== 'genuss') { nimm('ruht'); was.d = 1.6 + rnd() * 2.6; } } else waehle(); }
          if (flink < 28 || !was.name.match(/zielt|schiebt|kickt/)) flink = Math.max(4.6, 4.6 + (flink - 4.6) * weich((u + 0.08) / 0.7));      // in jede neue Haltung hineingleiten, erst dann flink werden
        }
        const g = kurz(dreh + e.gier - gier); hoch = e.y;
        if (dreht && Math.abs(kurz(dreh + e.gier - dreht.von - dreht.w)) > 0.3 && dreht.t > 0.1) dreht = null; if (!dreht && !rollt && !was.kreist && Math.abs(g) > 0.22 && (Math.abs(e.gier) === 0 || art === 'genuss' || Math.abs(g) > 0.7)) { dreht = wende(dreh + e.gier); gierV = 0; }
        if (dreht) { if (art !== 'genuss' || u > 0.35) u -= wartet < 0 ? dt : 0; steh(); e.schaut = 0; e.gedreht = true; if (drehe(dreht, dt)) dreht = null; } else lenke(dreh + e.gier, Math.abs(e.gier) > 0 ? 24 : 3.5, dt);
      }
      /* Blick: erst die Augen, dann der Kopf */
      if (e.schaut > 0) {
        let w = 0, n = Z.kn, wach2 = rollt; const zu = (x, z) => { w = kurz(Math.atan2(x - pos.x, z - pos.z) - gier); const d = Math.hypot(x - pos.x, z - pos.z); n = 0.12 + 0.42 * Math.exp(-d / 13); };
        if ((sacc.t -= dt) < 0) { const r = Math.random(), alt = sacc.w; sacc.t = 1.6 + Math.random() * 3; sacc.hin = ziel && r < 0.45; sacc.w = r < 0.85 ? (Math.random() - 0.5) * 0.5 : (Math.random() - 0.5) * 1.9; sacc.n = r > 0.9 ? -0.3 : -0.02 - 0.12 * Math.random(); if (Math.abs(sacc.w - alt) > 0.45 && blinz > 0.2) blinz = 0; if (Math.random() < 0.22) zuck[Math.random() < 0.5 ? 0 : 1] = 1; }
        if (acht && !rollt) { zu(acht.x, acht.z); if (acht.n !== null) n = acht.n; if (acht.n > 0) { Z.vor += 0.4 * e.schaut; Z.hy += 0.3 * e.schaut; } Z.pup = Math.max(Z.pup, 0.9); wach2 = true; if ((acht.t -= dt) < 0) acht = null; }
        else if (ziel && (rollt || sacc.hin)) { zu(ziel.x, ziel.z); Z.pup = Math.max(Z.pup, 0.85); } else { w = sacc.w; n = sacc.n; }
        /* die Augen sind sofort da, der Kopf kommt nach, der Rumpf dreht sich nur ein wenig mit */
        w = eng(w, -1.35, 1.35); const st = rollt ? 15 : wach2 ? 9.5 : 5.2; feder(BL, 'w', BL, 'wv', w, st, 1, dt); feder(BL, 'n', BL, 'nv', n + Math.min(0.16, Math.abs(BL.wv) * 0.035), st, 1, dt);      // der Kopf dreht sich im Bogen, nicht auf einer Geraden
         Z.kw += BL.w * e.schaut; Z.kn = BL.n * e.schaut + Z.kn * (1 - e.schaut); Z.dreh += eng(BL.w * 0.2, -0.24, 0.24) * e.schaut; Z.seit += eng(BL.w * 0.05, -0.06, 0.06) * e.schaut; Z.kr -= BL.w * 0.07 * e.schaut; Z.bx = eng((w - P.kw) * 2.2, -1, 1); Z.by = eng((n - P.kn) * 2.5, -1, 1);
      } else { BL.w = P.kw; BL.n = P.kn; BL.wv = BL.nv = 0; if (acht && (acht.t -= dt) < 0) acht = null; }
      if (horch) { const w = kurz(Math.atan2(horch.x - pos.x, horch.z - pos.z) - gier - P.kw); if (w < -0.3) Z.ol = 0.9; if (w > 0.3) Z.or = 0.9; if (Math.abs(w) <= 0.3) Z.ol = Z.or = -0.15; if ((horch.t -= dt) < 0) horch = null; }
      for (const [i, k] of [[0, 'ol'], [1, 'or']]) if (zuck[i] > 0) { zuck[i] = 0; PV[k] += 9; }      // ein Ohr zuckt
      /* gleiten */
      fl += (flink - fl) * (1 - Math.exp(-dt * (flink > fl ? 14 : 30))); let weg = 0; for (const k of L) { const alt = P[k], a = ART[k], w = FLINK[k] || (k === 'puff' ? (Z[k] > P[k] ? 26 : 3.5) : k === 'pup' ? 12 : fl * 2 * a[0]); feder(P, k, PV, k, Z[k], k === 'platt' ? 26 : w, a[1], dt); weg += Math.abs(P[k] - alt); }
      if ((blinz -= dt) < -0.17) blinz = 1.8 + Math.random() * 4; const zu = blinz < 0 ? bogen(-blinz / 0.17) : 0, G = Object.assign(Q, P); G.lid = Math.max(P.lid, zu); if (zu) G.ll = P.ll * (1 - zu);
      /* Was hinterherkommt: Der Schwanz schwingt Glied für Glied nach, Ohren und Schnurrhaare bleiben bei jeder Kopfbewegung ein wenig zurück */
      hochV += (eng((hoch - hochAlt) / Math.max(dt, 1e-3), -90, 90) - hochV) * Math.min(1, dt * 20); hochAlt = hoch; const zy = eng(-tempo * 0.05 - PV.hg * 0.05 - PV.hx * 0.012, -0.22, 0.22), zx = eng(-hochV * 0.0022 - PV.hy * 0.006 + PV.nick * 0.03, -0.14, 0.14); SW.forEach((q, i) => { const v = SW[i - 1], n = i / 7, w = 36 - 2.4 * i; feder(q, 'y', q, 'yv', (v ? v.y : P.ts) + zy * n * 0.5, w, 0.72, dt); feder(q, 'x', q, 'xv', (v ? v.x : P.tk) + zx * n * 0.5, w, 0.72, dt); });
      G.od += eng(-PV.kn * 0.035 + hochV * 0.004, -0.16, 0.3); G.ol += eng(PV.kw * 0.03 + PV.kr * 0.02, -0.22, 0.22); G.or -= eng(PV.kw * 0.03 + PV.kr * 0.02, -0.22, 0.22); G.bw = eng(-PV.kw * 0.03, -0.2, 0.2);
      tempo += (kurz(gier - gierAlt) / Math.max(dt, 1e-3) - tempo) * Math.min(1, dt * 14); gierAlt = gier; tritt(G, dt, hoch > 0.05 || (!!plan[0] && (plan[0].art === 'sprung' || (plan[0].art === 'lauf' && (!!plan[0].los || plan[0].v > 34)))));
      K.gruppe.position.set(pos.x, hoch, pos.z); K.gruppe.rotation.y = gier; K.stelle(G, sin(zeit * (art === 'genuss' ? 3.6 : 1.9)), zeit, hoch !== 0, SW);
      /* Glöckchen: ein kleines Pendel, angestoßen von jeder Bewegung des Kopfes */
      glv += (-glx * 160 - glv * 5) * dt + (P.kw + P.kr + P.roll - vorX) * 14 + e.klingt * sin(zeit * 31) * 30 * dt; vorX = P.kw + P.kr + P.roll; glx = eng(glx + glv * dt, -0.7, 0.7); K.glocke.rotation.z = glx;
      const am = hoch < 4 && Math.hypot(pos.x, pos.z) < 31; if (K.boden.visible !== am) K.boden.visible = am; if (am) { const a = Math.abs(sin(gier)), l = P.nick < -0.4 || Math.abs(P.roll) > 0.5 ? 1 : 1.35; K.boden.position.set(pos.x, 0.03, pos.z); K.boden.scale.set(12 * (1 + (l - 1) * a), 1, 12 * (1 + (l - 1) * (1 - a))); }
      /* Schatten nur neu, wenn sich genug bewegt hat */
      unruhe += weg + (plan[0] ? 1 : 0); if (plan[0] && plan[0].art === 'sprung') regt(1); else if (plan[0]) regt(plan[0].v > 34 ? 1 : 2); else if (unruhe > 0.25) { regt(2); unruhe = 0; }
    }
  };
}
