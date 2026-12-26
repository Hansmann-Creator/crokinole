/* Was die Brettkatze tut: herspringen, gehen, sich setzen, sich putzen, lauern, dösen, sich kraulen lassen, erschrecken.
   Jede Beschäftigung in TUN ist eine Funktion der Zeit, die eine Haltung (Schlüssel wie STAND in katzenkoerper.js) verändert; alles dazwischen gleiten
   die Werte von selbst ineinander. Die Reihenfolge kommt aus einem Zufall, der am Platz hängt: Zwei Geräte zeigen dieselbe Katze.
   Auf die Steine hat nichts davon Einfluss: Für sie zählt nur der Platz (world.katze in physics.js). Rollt einer, setzt sie sich auf und schaut zu.
   Spielt sie mit einem Stein, sagt game.js, mit welchem und wann (zu, schlag); hier steht nur, wie das aussieht. */
import { koerper, STAND, GROSS } from './katzenkoerper.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos, eng = (v, a, b) => Math.min(b, Math.max(a, v)), weich = (k) => { k = eng(k, 0, 1); return k * k * (3 - 2 * k); }, kurz = (a) => a - Math.round(a / (2 * PI)) * 2 * PI;
const zw = (u, a, b, r = 0.3) => weich((u - a) / r) * weich((b - u) / r);      // 1 zwischen a und b, an beiden Enden weich
const L = Object.keys(STAND), S = (s) => (s < 0 ? 'l' : 'r');
const setz = (z, o) => Object.assign(z, o), pfote = (z, art, s, x, y, zz, n = 0, w = 1) => { const p = art + S(s); for (const [k, v] of [['x', s * x], ['y', y], ['z', zz], ['n', n]]) z[p + k] += (v - z[p + k]) * w; };

/* ---------- Grundhaltungen ---------- */
const HALT = {
  steht: (z) => setz(z, { hz: -2.6, tb: 0.75, tk: 0.1, tz: 0.4 }),
  sitzt: (z) => setz(z, { hy: 2.25, hz: -2.2, nick: -0.86, s1: 0.06, s2: 0.2, hp: 0.12, vlx: -0.95, vrx: 0.95, vlz: 1.95, vrz: 1.95, hlx: -2.2, hrx: 2.2, hlz: 0.35, hrz: 0.35, hlf: 1, hrf: 1, tb: -0.22, tk: 0.03, ts: 0.36 }),
  kauert: (z) => setz(z, { hy: 2.35, hz: -2.3, nick: 0.0, s1: -0.03, hp: 0.05, vor: 0, vlx: -0.95, vrx: 0.95, vlz: 2.3, vrz: 2.3, hlx: -2.15, hrx: 2.15, hlz: -1.1, hrz: -1.1, hlf: 1, hrf: 1, tb: -0.3, tk: 0.05, ts: 0.4 }),
  lauert: (z) => setz(z, { hy: 3.3, hz: -2.6, nick: 0.2, s1: -0.04, s2: -0.06, hp: 0.3, kn: -0.02, vlx: -1.25, vrx: 1.25, vlz: 2.9, vrz: 2.9, hlz: -1.7, hrz: -1.7, hlf: 0.45, hrf: 0.45, tb: -0.12, tk: 0.02, tz: 1, pup: 1, bart: 0.6 }),
  seite: (z, s = 1) => setz(z, { hy: 1.95, hz: -2.2, roll: s * 1.3, dreh: -s * 0.55, nick: 0, vlb: 1, vrb: 1, hlb: 1, hrb: 1, vlz: 4.6, vrz: 4.4, vly: 1.2, vry: 1.0, hlz: -0.6, hrz: -1.2, hly: 1.0, hry: 0.8, hlf: 0.2, hrf: 0.2, kr: s * 0.12, hp: -0.1, tb: -0.05, tk: 0, ts: -s * 0.2, tw: 0.8 })
};
/* Gang: ph läuft je Schrittfolge von 0 bis 1; weit: Schrittlänge; hub: wie hoch die Pfoten kommen */
const FOLGE = { hl: 0, vl: 0.25, hr: 0.5, vr: 0.75 }, SATZ = { hl: 0, hr: 0.1, vl: 0.5, vr: 0.6 };
function gang(z, ph, weit, hub, satz = false, w = 1) {
  const F = satz ? SATZ : FOLGE, st = satz ? 0.42 : 0.62;
  for (const p in F) { const t = (ph + F[p]) % 1; let o, y = 0, n = 0; if (t < st) o = 0.5 - t / st; else { const k = (t - st) / (1 - st); o = -0.5 + weich(k); y = hub * sin(PI * k); n = 0.75 * sin(PI * k) * (1 - k * 0.6); } z[p + 'z'] += o * weit * w; z[p + 'y'] += y * w; z[p + 'n'] += n * w; }
  if (satz) { z.nick += 0.2 * sin(ph * 2 * PI) * w; z.s1 += 0.22 * cos(ph * 2 * PI) * w; z.hy += 0.5 * sin(ph * 4 * PI) * w; }
  else { z.hy += 0.12 * cos(ph * 4 * PI) * w; z.hx += 0.16 * sin(ph * 2 * PI) * w; z.hg += 0.07 * sin(ph * 2 * PI + 0.6) * w; z.roll += 0.05 * sin(ph * 2 * PI) * w; z.seit -= 0.1 * sin(ph * 2 * PI + 0.6) * w; z.kn += 0.035 * cos(ph * 4 * PI + 0.8) * w; }
}

/* ---------- Beschäftigungen ----------
   d: Dauer; h: Grundhaltung; w: wie gern; weit: braucht freien Platz um sich; tu(u, z, s, e): u Zeit, z Haltung, s Seite (-1/1), e: { gier, y, flink, ton, zeit } */
const lecken = (z, u, k) => { const q = Math.max(0, sin(u * 10)); z.zu = Math.max(z.zu, k * q); z.maul = Math.max(z.maul, 0.3 * k); z.kn += 0.09 * k * sin(u * 10 + 0.7); };
export const TUN = {
  ruht: { h: 'sitzt', d: 1.6, tu() {} },
  miaut: { h: 'sitzt', d: 1.7, w: 2, tu(u, z, s, e) { const k = zw(u, 0.25, 1.05, 0.2); z.kn = -0.2 * zw(u, 0, 1.6); z.kr = s * 0.08; z.maul = 0.75 * k; z.lid = 0.3 * k; z.bart = 0.4 * k; z.pup = 0.6; e.schaut = 0; e.ton(0.25, 'miau'); } },
  neigt: { h: 'sitzt', d: 2.6, w: 2, tu(u, z, s, e) { const a = zw(u, 0.1, 1.3, 0.22), b = zw(u, 1.35, 2.5, 0.22); z.kr = s * 0.42 * (a - b); z.kw = s * 0.12 * (a - b); z.kn = -0.06; z.pup = 0.95; z.ol = 0.35 * a; z.or = 0.35 * b; e.schaut = 0; } },
  blinzelt: { h: 'sitzt', d: 3.2, w: 1.5, tu(u, z, s, e) { z.lid = 0.35 + 0.65 * Math.max(zw(u, 0.5, 1.3, 0.35), zw(u, 1.9, 2.6, 0.3)); z.lu = 0.4; z.pup = 0.12; z.kn = -0.04; z.kr = s * 0.06; e.schaut = 0; } },
  gaehnt: { h: 'sitzt', d: 2.7, w: 1.5, tu(u, z, s, e) { const k = zw(u, 0.3, 1.9, 0.55); z.maul = 1.25 * k; z.lid = Math.max(0, k * 1.1 - 0.05); z.lu = k * 0.7; z.kn = -0.42 * k + 0.1 * zw(u, 1.9, 2.7); z.od = 0.55 * k; z.zu = 0.35 * k; z.bart = 0.7 * k; z.hp = 0.12 - 0.15 * k; if (u > 2) lecken(z, u, zw(u, 2, 2.6, 0.1)); e.ton(0.6, 'gaehnt'); e.schaut = 0; } },
  putzt: { h: 'sitzt', d: 6.4, w: 3, tu(u, z, s, e) {
    const a = zw(u, 0.2, 2.5, 0.35), w = zw(u, 2.4, 5, 0.3), c = zw(u, 5, 6.3, 0.25), q = (u - 2.6) * 2.6, o = 0.5 - 0.5 * cos(q * 2);      // Pfote lecken, dreimal damit übers Ohr, noch einmal lecken
    const l = Math.max(a, c); pfote(z, 'v', s, 0.5, 6.2, 6.1, -0.9, l); pfote(z, 'v', s, 3.0 - 1.9 * o, 9.0 - 2.4 * o, 3.6 + 2.4 * o, -0.5, w); z.seit += s * 0.1 * (l + w);
    z.kn = 0.32 * l + (0.42 + 0.2 * o) * w; z.kr = s * (0.1 * l + 0.38 * w); z.kw = s * (0.05 * l - 0.12 * w); z.lid = 0.55 * l + 0.92 * w; z.lu = 0.3; z[s < 0 ? 'ol' : 'or'] = 0.9 * w * o; lecken(z, u, l); e.schaut = 0; e.flink = 15;
  } },
  brust: { h: 'sitzt', d: 3, w: 1.5, tu(u, z, s, e) { const k = zw(u, 0.1, 2.9, 0.4); z.kn = (0.95 + 0.12 * sin(u * 10)) * k; z.kw = s * 0.12 * k; z.hp = 0.12 + 0.35 * k; z.lid = 0.7 * k; lecken(z, u, k); e.schaut = 0; e.flink = 14; } },
  flanke: { h: 'sitzt', d: 3.6, w: 1.5, tu(u, z, s, e) { const k = zw(u, 0.1, 3.5, 0.5); z.dreh = s * 0.5 * k; z.seit = s * 0.25 * k; z.kw = s * 1.75 * k; z.kn = (0.75 + 0.13 * sin(u * 9)) * k; z.kr = -s * 0.2 * k; z.lid = 0.75 * k; lecken(z, u * 0.9, k); e.schaut = 0; e.flink = 13; } },
  kratzt: { h: 'sitzt', d: 2.7, w: 1.6, tu(u, z, s, e) { const k = zw(u, 0.1, 2.5, 0.3), q = sin(u * 46) * zw(u, 0.4, 2.2, 0.1); pfote(z, 'h', s, 2.5, 6.7 + 0.55 * q, 2.6 + 0.5 * q, -0.9, k); z['h' + S(s) + 'f'] = 1 - 0.9 * k; z.roll = -s * 0.16 * k; z.hx = -s * 0.35 * k; z.kr = s * (0.5 + 0.03 * q) * k; z.kw = s * 0.25 * k; z.kn = 0.18 * k + 0.03 * q; z.lid = 0.95 * k; z.od = 0.35 * k; e.flink = u > 0.4 && u < 2.3 ? 45 : 12; e.schaut = 0; e.klingt = 1.4 * k; } },
  niest: { h: 'sitzt', d: 1.9, w: 0.8, tu(u, z, s, e) { const a = zw(u, 0.1, 0.85, 0.35), b = zw(u, 0.82, 1.15, 0.07); z.kn = -0.3 * a + 0.55 * b; z.lid = Math.max(0.75 * a, b); z.maul = 0.3 * a + 0.2 * b; z.bart = a; z.od = 0.7 * b; z.platt = -0.07 * b; e.ton(0.82, 'niest'); if (u > 1.25) { z.kr = 0.12 * sin(u * 34) * zw(u, 1.25, 1.7, 0.1); lecken(z, u, zw(u, 1.4, 1.9, 0.1)); } e.flink = 24; e.schaut = 0; } },
  schuettelt: { h: 'sitzt', d: 1.3, w: 1, tu(u, z, s, e) { const k = zw(u, 0.1, 1, 0.15), q = sin(u * 40) * k; z.kr = 0.42 * q; z.kw = 0.25 * sin(u * 40 - 0.8) * k; z.lid = k; z.ol = q; z.or = -q; z.od = 0.3 * k; e.flink = 45; e.klingt = 1.6 * k; e.schaut = 0; } },
  tapst: { h: 'sitzt', d: 3, w: 2.2, tu(u, z, s, e) { const k = zw(u, 0.2, 2.7, 0.25), q = Math.max(0, sin((u - 0.4) * 7)) * zw(u, 0.4, 2.2, 0.05); pfote(z, 'v', s, 0.75, 4.6 - 3.2 * q, 4 + 1.6 * q, -0.3 + 0.7 * q, k); z.kn = 0.42 * k; z.hp = 0.12 + 0.25 * k; z.kw = s * 0.1 * k; z.pup = 1; z.bart = 0.7; z.tz = 0.8; z.ol = z.or = -0.1; e.flink = 26; e.schaut = 0; } },
  faengt: { h: 'sitzt', d: 4, w: 1.6, tu(u, z, s, e) {      // sie verfolgt etwas in der Luft und schlägt danach, erst mit einer, dann mit beiden Pfoten
    const k = zw(u, 0, 3.9, 0.4), a = zw(u, 1.3, 1.75, 0.12), b = zw(u, 2.5, 3.2, 0.14); z.kn = (-0.5 + 0.1 * sin(u * 2.3)) * k; z.kw = s * 0.55 * sin(u * 1.9) * k; z.kr = -s * 0.12 * sin(u * 1.9) * k; z.pup = 1; z.maul = 0.12 * zw(u, 0.5, 1.2, 0.1) * (0.5 + 0.5 * sin(u * 50)); pfote(z, 'v', s, 1.0, 8.6, 4.4, -0.7, a); for (const q of [-1, 1]) pfote(z, 'v', q, 0.8, 8.8, 4.2, -0.8, b); z.nick -= 0.22 * b; z.tz = 0.7; e.flink = 17; e.schaut = 0;
  } },
  knetet: { h: 'kauert', d: 4.4, w: 1.6, tu(u, z, s, e) { const k = zw(u, 0.3, 4.2, 0.5), q = sin(u * 5.2); z.s1 = -0.1 * k; z.s2 = -0.14 * k; for (const p of [-1, 1]) pfote(z, 'v', p, 1.0, 1.0 * Math.max(0, p * q), 3.0, 0.35 * Math.max(0, p * q), k); z.roll = 0.05 * q * k; z.kr = 0.06 * q * k; z.lid = 0.72 * k; z.lu = 0.45 * k; z.kn = 0.08; e.schaut = 0; e.flink = 13; e.ton(0.4, 'schnurrt'); } },
  doest: { h: 'kauert', d: 8, w: 2, tu(u, z, s, e) {      // Pfoten unter sich, der Kopf sinkt, ein Ohr hört weiter zu, dann ist sie plötzlich wieder da
    const k = weich((u - 0.6) / 4) * (1 - weich((u - 6.6) / 0.22)), n = 0.5 * k + 0.05 * sin(u * 1.4) * k; z.vlz = z.vrz = 1.75; z.vlx = -0.75; z.vrx = 0.75; z.kn = n; z.hp = 0.05 + 0.3 * k; z.kr = s * 0.1 * k; z.lid = eng(0.35 + k, 0, 1); z.lu = 0.4 * k; z.pup = u > 6.6 ? 1 : 0.15; z[s < 0 ? 'ol' : 'or'] = 0.6 * zw(u, 3.4, 3.9, 0.1) + 0.5 * zw(u, 5, 5.4, 0.1); z.tw = 0.3; if (u > 6.6) z.kn = -0.1; e.flink = u > 6.6 ? 18 : 5; e.schaut = 0;
  } },
  schnuppert: { h: 'lauert', d: 3.4, w: 2, tu(u, z, s, e) { const k = zw(u, 0.2, 3.2, 0.5); z.hy = 3.6; z.nick = 0.3; z.hp = 0.3 + 0.5 * k; z.kn = 0.3 + 0.38 * k + 0.03 * sin(u * 21) * k; z.kw = 0.4 * sin(u * 1.7) * s * k; z.vor = 0.5 * k; z.pup = 0.7; z.bart = 0.8 + 0.2 * sin(u * 21); z.tb = 0.5; z.tz = 0.5; e.schaut = 0; e.flink = 12; } },
  lauert: { h: 'lauert', d: 4, w: 2.4, tu(u, z, s, e) {      // ducken, mit dem Hintern wackeln, Satz auf der Stelle
    const w = zw(u, 1, 2.5, 0.3), j = eng((u - 2.55) / 0.42, 0, 1), f = j > 0 && j < 1 ? sin(PI * j) : 0; z.hx = 0.42 * sin(u * 17) * w; z.hg = 0.11 * sin(u * 17) * w; z.hlz += 0.35 * Math.max(0, sin(u * 17)) * w; z.hrz += 0.35 * Math.max(0, -sin(u * 17)) * w; z.hy -= 0.5 * zw(u, 0.5, 2.5); z.kn = 0.05; z.od = 0.25 * (1 - f);
    if (f) { e.y = 3.8 * f; z.nick = 0.55 * (j - 0.35); for (const p of [-1, 1]) { pfote(z, 'v', p, 1.1, 1.8 * f + 2 * f * (1 - j), 3.8, -0.4 + 0.8 * j); pfote(z, 'h', p, 1.6, 0.6 * f, -2.6, 0.7 * f); } } if (j >= 1) { const n = zw(u, 2.97, 3.9, 0.12); z.platt = -0.12 * zw(u, 2.97, 3.25, 0.08); z.kn = 0.55 * n; z.vlz = z.vrz = 3.5; z.vlx = -0.6; z.vrx = 0.6; z.kr = s * 0.25 * zw(u, 3.3, 4, 0.2); } e.flink = 24;
  } },
  streckt: { h: 'steht', d: 5, w: 2, weit: 7.5, tu(u, z, s, e) {
    const a = zw(u, 0.4, 2.3, 0.55), b = zw(u, 2.6, 4.2, 0.5); z.nick += 0.52 * a - 0.16 * b; z.s1 += -0.16 * a; z.s2 += -0.12 * a + 0.05 * b; z.hz -= 0.7 * a; z.hz += 0.9 * b; z.hy += 0.35 * a - 0.3 * b; z.vlz += 2.6 * a; z.vrz += 2.6 * a; z.kn = -0.3 * a - 0.35 * b; z.hp = -0.35 * a; z.tb = 1.25 * a + 0.4; z.tk = 0.14; z.lid = 0.9 * a + 0.5 * b; z.maul = 1.1 * zw(u, 0.9, 1.9, 0.35); z.od = 0.4 * a;
    pfote(z, 'h', s, 1.6, 0.55, -7.2, 1.3, b); z.tw = 0.6; e.schaut = 0; e.flink = 7;
  } },
  buckel: { h: 'steht', d: 2.8, w: 1, tu(u, z, s, e) { const k = zw(u, 0.3, 2.3, 0.45); z.nick -= 0.62 * k; z.s1 += 0.62 * k; z.s2 += 0.5 * k; z.hy += 0.5 * k; z.hz += 0.7 * k; z.vlz -= 1.2 * k; z.vrz -= 1.2 * k; z.hlz += 0.9 * k; z.hrz += 0.9 * k; z.kn = 0.15 * k; z.tb = 0.75 + 0.7 * k; z.puff = 0.45 * k; z.lid = 0.6 * k; e.schaut = 0; } },
  dreht: { h: 'steht', d: 3.4, w: 1.3, weit: 6.5, tu(u, z, s, e) { const k = weich((u - 0.3) / 2.5); e.gier = s * 2 * PI * k; const g = zw(u, 0.25, 2.9, 0.2); z.seit += s * 0.35 * g; z.kw = s * 0.35 * g; z.kn = 0.3 * g; z.hy -= 0.5 * g; z.tb = 0.9; e.flink = 16; e.schaut = 0; } },
  jagt: { h: 'steht', d: 5.2, w: 1.1, weit: 7, tu(u, z, s, e) {      // hinter dem eigenen Schwanz her, danach dreht sich ihr der Kopf
    const k = eng((u - 0.6) / 2.8, 0, 1), g = zw(u, 0.5, 3.5, 0.25), n = zw(u, 3.6, 5.1, 0.25); e.gier = s * 4 * PI * weich(k); z.seit += s * 0.8 * Math.max(g, zw(u, 0.1, 1)); z.dreh = s * 0.3 * g; z.kw = s * 1.5 * Math.max(g, zw(u, 0.1, 1)); z.kn = 0.3 * g; z.ts = -s * 0.24 * g; z.tb = 0.2; z.hy -= 0.8 * g; z.pup = 1; if (u > 3.5) { HALT.sitzt(z); z.kw = 0; z.kr = 0.22 * sin(u * 7) * n; z.kn = 0.12 * cos(u * 7) * n; z.bx = 0.8 * sin(u * 11) * n; z.lid = 0.3 * n; } e.flink = 18; e.schaut = 0;
  } },
  schmollt: { h: 'sitzt', d: 7.4, w: 1.1, tu(u, z, s, e) { const a = weich((u - 0.25) / 1.45), b = weich((u - 5.6) / 1.45), g = Math.max(zw(u, 0.1, 1.8, 0.2), zw(u, 5.45, 7.15, 0.2)), r = u < 3 ? s : -s; e.gier = s * 2.7 * (a - b); if (g > 0.4) { HALT.steht(z); z.hy = 4.8; z.nick = -0.08; z.seit = r * 0.4 * g; z.hg = -r * 0.18 * g; z.kw = r * 0.7 * g; z.tb = 0.3; } const k = zw(u, 2.6, 4, 0.3); z.kw = -s * 1.35 * k; z.kn = -0.12 * zw(u, 1.3, 5); z.lid = 0.25 + 0.2 * k; z.tz = 1.4; z.od = 0.15; e.flink = 13; e.schaut = 0; } },
  liegt: { h: 'seite', d: 6, w: 1.6, weit: 8, tu(u, z, s, e) { z.kn = -0.05; z.kw = s * 0.25 + 0.3 * sin(u * 0.9); z.lid = 0.35; z.vlz += 0.4 * sin(u * 1.7); z.hrz += 0.4 * sin(u * 1.3); z.tz = 1; z.pup = 0.35; if (u > 3) lecken(z, u, zw(u, 3, 4.6, 0.3) * 0.8); e.flink = 6; } },
  waelzt: { h: 'seite', d: 5.4, w: 1.4, weit: 8, tu(u, z, s, e) {      // auf den Rücken, Pfoten in die Luft, hin und her
    const k = zw(u, 0.7, 4.6, 0.5), q = sin(u * 3.4); z.roll = s * (1.3 + (1.55 + 0.28 * q) * k); z.hy = 1.95 + 0.25 * k; z.nick = -0.34 * k; z.seit = 0.28 * q * k; z.dreh *= 1 - k; z.kw = 0.3 * q * k; z.kr = s * (0.1 + (2.35 - 0.3 * q) * k); z.kn = -0.25 * k; z.vlz = 4 - 0.4 * k; z.vrz = 4 - 0.4 * k; z.vly = 1.3 + 0.9 * k + 0.7 * sin(u * 6.1) * k; z.vry = 1.3 + 0.9 * k - 0.7 * sin(u * 6.1) * k; z.vln = z.vrn = 0.9 * k; z.hly = 1.4 + 0.6 * sin(u * 4.4) * k; z.hry = 1.4 - 0.6 * sin(u * 4.4) * k; z.hln = z.hrn = 0.5 * k; z.lid = 0.55 + 0.3 * q; z.maul = 0.15 * k; z.tw = 1; e.flink = 9; e.schaut = 0; e.klingt = 0.6 * k;
  } },
  schmust: { h: 'steht', d: 3.4, w: 1.4, tu(u, z, s, e) { const k = zw(u, 0.2, 3.2, 0.4), q = sin(u * 3.7); z.hz += 0.5 * k; z.kw = 0.5 * q * k; z.kr = -0.5 * q * k; z.kn = 0.12 * k; z.hp = -0.1; z.vor = 0.4 * k; z.seit = 0.14 * q * k; z.lid = 0.85 * k; z.lu = 0.4 * k; z.tb = 1.45; z.tk = 0.05; z.tz = 0.9; z.od = 0.12; e.schaut = 0; e.flink = 9; for (const p of [-1, 1]) pfote(z, 'v', p, 1.4, 0.7 * Math.max(0, p * q), 2.7, 0, k); } },
  /* mit einem Stein (ohne w: nie von selbst). e.stein: Richtung zum Stein, von da, wohin sie sich setzt; e.weg: von ihr aus zur Person */
  zielt: { h: 'lauert', d: 30, tu(u, z, s, e) {      // geduckt davor, die Pfote prüft ihn an, der Hintern wackelt
    const q = Math.max(0, sin(u * 6.5)), k = weich(u / 0.3), w = 0.3 + 0.7 * weich((u - 0.5) / 0.6); e.gier = e.stein; pfote(z, 'v', s, 0.45, 2.6 - 1.5 * q, 4.0 + 0.5 * q, -0.2 + 0.4 * q, k); z.hx = 0.34 * sin(u * 15) * w; z.hg = 0.09 * sin(u * 15) * w; z.kn = 0.34; z.kr = s * 0.16 * sin(u * 2.1); z.ol = z.or = -0.1; z.tz = 1.2; e.flink = 22; e.schaut = 0;
  } },
  schiebt: { h: 'lauert', d: 2.6, tu(u, z, s, e) {      // Pfote drauf und wegschieben, dann der unschuldige Blick
    const k = zw(u, -0.2, 0.75, 0.2), p = weich(u / 0.4), n = weich((u - 0.8) / 0.3); e.gier = e.stein; pfote(z, 'v', s, 0.35, 1.5, 4.2 + 2.6 * p, 0.35, k); z.hz += 0.8 * p * (1 - n); z.nick += 0.08 * p; z.kn = 0.36 * (1 - n) - 0.1 * n; z.kw = eng(e.weg, -1.3, 1.3) * n; z.kr = s * 0.3 * n; z.lid = 0.3 * n; e.flink = u < 0.8 ? 30 : 11; e.schaut = 0;
  } },
  kickt: { h: 'lauert', d: 3.4, tu(u, z, s, e) {      // ein Hieb mit Schwung, hinterherschauen, zufrieden die Pfote lecken
    const p = weich(u / 0.16), k = zw(u, -0.2, 0.5, 0.16), n = weich((u - 0.6) / 0.4), l = zw(u, 1.7, 3.3, 0.3); e.gier = e.stein; pfote(z, 'v', s, 1.7 - 2.6 * p, 1.4 + 1.2 * sin(PI * p), 4.4 + 2.2 * p, 0.6, k); z.seit -= s * 0.22 * p * (1 - n); z.roll += s * 0.12 * p * (1 - n); z.hz += 0.9 * p * (1 - n); z.pup = 1; z.maul = 0.3 * k;
    if (u > 0.6) { HALT.sitzt(z); z.kn = 0.3 * (1 - l); z.hp = 0; } pfote(z, 'v', s, 0.5, 6.2, 6.1, -0.9, l); if (l > 0) { z.kn += 0.32 * l; z.kr = s * 0.1 * l; z.lid = 0.6 * l; lecken(z, u, l); } e.flink = u < 0.6 ? 34 : 13; e.schaut = 0;
  } }
};
/* Gestreichelt: eine davon, danach geht sie. Hand und Katze gehen nach derselben Uhr (strich): Die Hand kommt, fährt vom Scheitel den Rücken entlang, hebt ab,
   kommt zurück, und nach zwei Strichen krault sie. ort: 0 Scheitel bis 1 vor dem Schwanz; druck: wie fest sie aufliegt; kraul: Fingerspitzen. */
export const HIN = 0.55, STRICH = 1.5, KRAUL = 1.5, RUNDE = 2 * STRICH + KRAUL;
export function strich(t) {
  if (t < HIN) return { ort: 0, druck: 0, kraul: 0, kommt: 1 - weich(t / HIN) }; t = (t - HIN) % RUNDE;
  if (t > 2 * STRICH) { const k = zw(t - 2 * STRICH, 0, KRAUL, 0.2); return { ort: 0.16, druck: 0.75 * k, kraul: k, kommt: 0 }; }
  t %= STRICH; const auf = 1.08, z = weich((t - auf) / (STRICH - auf)); return { ort: weich(t / auf) * (1 - z), druck: zw(t, 0, auf + 0.05, 0.14), kraul: 0, kommt: 0 };
}
/* Wie sie die Hand empfängt: Der Kopf drückt sich hinein, der Rücken wölbt sich ihr nach, am Ende hebt sich der Hintern */
const spuert = (u, z, s, e) => { const h = strich(u), a = h.druck * (1 - weich((h.ort - 0.12) / 0.25)), m = h.druck * zw(h.ort, 0.25, 0.8, 0.25), b = h.druck * weich((h.ort - 0.6) / 0.35), da = weich((u - HIN + 0.1) / 0.25); z.lid = Math.max(0.96 * da, 0); z.lu = 0.6 * da; z.pup = 0.8 - 0.6 * da; z.bart = 0.6 - 0.3 * da; z.od = 0.55 * a * (1 - h.kraul); z.kn = -0.34 * (1 - da) - 0.2 * da - 0.14 * a; z.vor = 0.3 * (1 - da); z.kr = s * (0.42 * h.kraul + 0.06 * sin(u * 4)); z.kw = s * -0.18 * h.kraul; z[s < 0 ? 'ol' : 'or'] = 0.4 * h.kraul; z.maul = 0.1 * h.kraul; e.flink = 12; e.schaut = 0; e.klingt = 0.3; return { ...h, a, m, b, da }; };
const GENUSS = {
  reibt: { h: 'sitzt', d: 1e9, tu(u, z, s, e) { const h = spuert(u, z, s, e); z.hy += 0.35 * h.a + 0.2 * h.b; z.nick -= 0.07 * h.a; z.nick += 0.1 * h.m; z.s1 += 0.1 * h.m; z.seit = 0.07 * sin(u * 2.2); z.kr += 0.12 * sin(u * 4.2) * h.a; z.tz = 0.8; } },
  steigt: { h: 'steht', d: 1e9, tu(u, z, s, e) { const h = spuert(u, z, s, e), q = sin(u * 5); z.hy += 0.35 * h.m + 1.0 * h.b; z.nick += -0.14 * h.a + 0.22 * h.b; z.s1 += 0.2 * h.m - 0.08 * h.b; z.s2 += 0.1 * h.m; z.tb = 1.1 + 0.4 * h.b; z.tk = 0.06; z.tz = 0.9; z.seit = 0.1 * sin(u * 2.4); for (const p of [-1, 1]) pfote(z, 'v', p, 1.45, 0.75 * Math.max(0, p * q), 2.7, 0.2 * Math.max(0, p * q), h.da); } },
  rollt: { h: 'seite', d: 1e9, weit: 8, tu(u, z, s, e) { TUN.waelzt.tu(u < 1 ? u * 1.4 : 1.4 + 1.2 * (0.5 + 0.5 * sin((u - 1) * 1.3)), z, s, e); const q = sin(u * 3.6); z.seit = 0.2 * q; z.kw = 0.2 * q; z.lid = 0.95 * weich(u / 0.5); z.lu = 0.5; z.vly += 0.4 * q; z.vry -= 0.4 * q; e.flink = 9; e.schaut = 0; } },
  milchtritt: { h: 'kauert', d: 1e9, tu(u, z, s, e) { const h = spuert(u, z, s, e), q = sin(u * 5.2); z.s1 = -0.08 + 0.18 * h.m; z.s2 = -0.1; z.nick += 0.12 * h.b; z.hy += 0.5 * h.b; for (const p of [-1, 1]) pfote(z, 'v', p, 1.0, 1.1 * Math.max(0, p * q), 3.0, 0.35 * Math.max(0, p * q), h.da); } }
};

const Q = {};                                    // die gezeichnete Haltung: P samt Lidschlag und angehobenen Pfoten
export function leben(THREE, daten, scene, schattenGeo, schattenMat, regt, ton) {
  const K = koerper(THREE, daten, schattenGeo, schattenMat), P = { ...STAND }, Z = { ...STAND }; HALT.sitzt(P); K.gruppe.visible = K.boden.visible = false; scene.add(K.gruppe, K.boden);
  const WEIT = 130, TIEF = -34, pos = { x: 0, z: 0 }; let art = 'weg', ort = { x: 0, z: 0 }, gier = 0, hoch = 0, zeit = 0, plan = [], u = 0, was = null, seite = 1, zuletzt = [], frei = 99, eile = 1, flink = 8, wartet = 0, ph = 0;
  let rnd = Math.random, blinz = 2, sacc = { t: 0, w: 0, n: 0, hin: false }, zuck = [0, 0], glx = 0, glv = 0, unruhe = 0, vorX = 0, horch = null, gehoert = new Set(), wach = 0, stein = 0, dann = false, quer = null, dreht = null, tempo = 0, gierAlt = 0; const TRITT = {}; for (const p of ['vl', 'vr', 'hl', 'hr']) TRITT[p] = { x: 0, z: 0, k: 1, vx: 0, vz: 0, d: 0.2, an: false, ab: 0, ox: 0, oz: 0 };
  const saat = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const zeig = (an) => { K.gruppe.visible = K.boden.visible = an; regt(0); };
  /* Jede Pfote, die auf dem Brett steht, bleibt an ihrem Fleck liegen, auch wenn sich der Körper darüber dreht oder verlagert. Ist sie zu weit von dort weg,
     wo sie hingehört, hebt sie sich und tritt nach: höchstens zwei zugleich, und nie zwei auf derselben Seite oder beide vorn. */
  const GEGEN = { vl: 'hr', vr: 'hl', hl: 'vr', hr: 'vl' };
  function tritt(G, dt, frei) {
    const vor = eng(tempo * 0.12, -0.45, 0.45), dauer = 0.21 / (1 + Math.abs(tempo) * 0.16), c = cos(gier), n = sin(gier); let auf = null, viel = 0, arg = null, weit = 0.62 + 0.05 * Math.min(6, Math.abs(tempo));
    for (const p in TRITT) {
      const q = TRITT[p], s = Math.hypot(G[p + 'x'], G[p + 'z']) < 0.01 ? 0 : 1, a = gier + vor * s, ca = cos(a), sa = sin(a), lx = G[p + 'x'] * GROSS, lz = G[p + 'z'] * GROSS; q.zx = pos.x + lx * ca + lz * sa; q.zz = pos.z - lx * sa + lz * ca;
      const steht = !frei && G[p + 'b'] < 0.4 && G[p + 'y'] < 0.4; if (!steht) { if (q.an) { q.an = false; q.k = 1; q.ab = frei && hoch > 0.05 ? 0 : 1; const dx = q.x - pos.x, dz = q.z - pos.z; q.ox = (dx * c - dz * n) / GROSS - G[p + 'x']; q.oz = (dx * n + dz * c) / GROSS - G[p + 'z']; } if (q.ab > 0) { const k = weich(q.ab); G[p + 'x'] += q.ox * k; G[p + 'z'] += q.oz * k; if (G[p + 'y'] < 0.5) G[p + 'y'] += Math.min(0.8, Math.hypot(q.ox, q.oz) * 0.5) * sin(PI * q.ab); q.ab -= dt / 0.18; } continue; } if (!q.an) { q.an = true; q.k = 1; q.x = pos.x + lx * c + lz * n; q.z = pos.z - lx * n + lz * c; }
      q.weg = Math.hypot(q.zx - q.x, q.zz - q.z); if (q.weg > 9) { q.x = q.zx; q.z = q.zz; q.k = 1; q.weg = 0; }
      if (q.k < 1) { viel++; arg = p; } else if (q.weg > weit && (!auf || q.weg > TRITT[auf].weg)) auf = p;
    }
    if (auf && (viel === 0 || (viel === 1 && GEGEN[arg] === auf && TRITT[arg].k > 0.12))) { const q = TRITT[auf]; q.k = 0; q.vx = q.x; q.vz = q.z; q.d = dauer * (0.8 + Math.min(1.2, q.weg * 0.2)); }
    for (const p in TRITT) {
      const q = TRITT[p]; if (!q.an) continue; let y = 0;
      if (q.k < 1) { q.k = Math.min(1, q.k + dt / q.d); const k = weich(q.k); q.x = q.vx + (q.zx - q.vx) * k; q.z = q.vz + (q.zz - q.vz) * k; y = Math.min(1.25, 0.45 + 0.22 * Math.hypot(q.zx - q.vx, q.zz - q.vz)) * sin(PI * q.k); G[p + 'n'] += 0.55 * sin(PI * q.k) * (1 - q.k); if (q.k === 1) unruhe += 0.6; }
      const dx = q.x - pos.x, dz = q.z - pos.z; G[p + 'x'] = (dx * c - dz * n) / GROSS; G[p + 'z'] = (dx * n + dz * c) / GROSS; G[p + 'y'] += y;
    }
  }
  const nimm = (name, liste = TUN) => { was = { name, ...liste[name] }; u = 0; seite = rnd() < 0.5 ? -1 : 1; gehoert.clear(); };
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
    o.hin.normalize(); o.n.set(0, 0, 0); for (const [j, w] of [[i, 1 - t], [i + 1, t]]) o.n.addScaledVector(FN.set(0, Math.sign(l[j].v.y) || 1, 0).applyQuaternion(l[j].b.getWorldQuaternion(FQ)), w); o.n.addScaledVector(o.hin, -o.n.dot(o.hin)).normalize(); o.p.addScaledVector(o.n, 0.25);
  }
  const los = (a, p) => { dann = false; dreht = null; art = a; plan = p; if (p[0]) p[0].t = 0; was = null; u = 0; };
  function fertig() { plan.shift(); if (plan[0]) { plan[0].t = 0; return; } if (dann) { dann = false; art = 'sitzt'; liebt(); return; } if (art === 'spielt') { art = 'sitzt'; nimm('zielt'); return; } if (art === 'kommt') { art = 'sitzt'; zuletzt = ['ruht']; nimm(rnd() < 0.7 ? 'miaut' : 'neigt'); wartet = 0.35; } else if (art === 'geht' || art === 'flieht') { art = 'weg'; zeig(false); } }

  function schritt(p, dt) {                       // ein Stück Weg; setzt Z, pos, hoch, gier
    p.t += dt * eile;
    if (p.art === 'tu') { const t = (p.liste || TUN)[p.name]; HALT[t.h](Z, seite); t.tu(p.t, Z, seite, { gier: 0, y: 0, ton() {} }); if (p.t >= p.d) fertig(); return; }
    if (p.art === 'dreh') { if (!p.w) p.w = wende(p.gier); if (drehe(p.w, dt * eile)) fertig(); return; }
    if (p.art === 'lauf') {
      const dx = p.x - pos.x, dz = p.z - pos.z, r = Math.hypot(dx, dz), v = Math.min(p.v * eile, p.ohne ? 1e9 : 5 + r * 5), w = Math.min(r, v * dt), soll = Math.atan2(dx, dz), renn = p.v > 34;
      if (!renn && !p.los) { const d = kurz(soll - gier); if (Math.abs(d) > 0.75 && r > 2) { p.w = p.w || wende(soll); if (!drehe(p.w, dt * eile * 1.3) && Math.abs(kurz(soll - gier)) > 0.35) return; } p.los = true; }      // erst umdrehen, dann los
      if (r > 0.4) gier += kurz(soll - gier) * (1 - Math.exp(-dt * 16)); if (r > 1e-3) { pos.x += dx / r * w; pos.z += dz / r * w; } HALT.steht(Z); const weit = (renn ? 9.5 : 3.1 + v * 0.07) * GROSS; ph += v * dt * (renn ? 0.42 : 0.62) / weit; gang(Z, ph, weit / GROSS, renn ? 1.7 : 1.05, renn); flink = 30;
      if (renn) { Z.tb = 0.25; Z.tk = 0.02; Z.od = 0.5; Z.pup = 1; Z.hy -= 0.7; Z.hp = 0.25; if (p.angst) { Z.puff = 1; Z.od = 0.9; } } else { Z.tb = 1.3; Z.tk = 0.06; Z.tz = 0.9; Z.kn = 0.02; } if (r < (p.ohne ? 1.5 : 0.15)) fertig(); return;
    }
    /* Sprung: ducken, strecken, landen */
    const a = p.ducken; if (!p.von) p.von = [pos.x, hoch, pos.z]; const [x0, y0, z0] = p.von, [x1, y1, z1] = p.nach, soll = Math.atan2(x1 - x0, z1 - z0);
    if (p.t < a) { gier += kurz(soll - gier) * (1 - Math.exp(-dt * 14)); HALT.lauert(Z); Z.hy = 2.7; Z.nick = -0.12; Z.kn = -0.3; if (p.angst) { Z.puff = 1; Z.od = 1; } flink = 20; return; }
    const k = eng((p.t - a) / p.dauer, 0, 1); gier = p.t - a < dt * 2 && p.vorn !== undefined ? p.vorn : gier + kurz(soll - gier) * (1 - Math.exp(-dt * 20)); pos.x = x0 + (x1 - x0) * k; pos.z = z0 + (z1 - z0) * k; hoch = y0 + (y1 - y0) * k + p.h * 4 * k * (1 - k);
    HALT.steht(Z); const steil = Math.atan2((y1 - y0) + p.h * 4 * (1 - 2 * k), Math.hypot(x1 - x0, z1 - z0)), f = Math.min(1, k * 8, (1 - k) * 8), auf = 1 - weich((k - 0.35) / 0.4); Z.nick = eng(-steil, -0.95, 0.75) * f; Z.kn = Z.nick * 0.25; Z.hp = -0.1; Z.s1 = -0.12 * auf + 0.22 * (1 - auf);
    for (const s of ['l', 'r']) { const m = s === 'l' ? -1 : 1; Z['v' + s + 'b'] = Z['h' + s + 'b'] = 1; setz(Z, { ['v' + s + 'z']: 4.7 + 0.5 * m * auf, ['v' + s + 'y']: 1.7 - 0.5 * (1 - auf), ['v' + s + 'n']: 0.5 * auf - 0.2 * (1 - auf), ['h' + s + 'z']: -2.7 - 3.7 * auf + 2.4 * (1 - auf), ['h' + s + 'y']: 1.4 + 0.5 * (1 - auf), ['h' + s + 'n']: 1.2 * auf }); }
    Z.tb = 0.15 + 0.5 * (1 - auf); Z.tk = 0.04; Z.pup = 0.9; Z.od = 0.25; if (p.angst) { Z.puff = 1; Z.od = 0.9; } flink = 24;
    if (k >= 1) { hoch = y1; if (y1 === 0) { P.platt = -0.16; P.hy = 3.6; regt(0); } fertig(); }
  }

  return {
    koerper: K, art: () => art, was: () => (plan[0] ? plan[0].art : was && was.name), haltung: P, nimm: (n) => { wartet = 0; nimm(n, TUN[n] ? TUN : GENUSS); },
    sitz(x, z, dreh, n = 0) { rnd = saat((x * 971 + z * 7919 + n * 131) | 0); ort = { x, z }; pos.x = x; pos.z = z; gier = dreh; hoch = 0; Object.assign(P, STAND); HALT.sitzt(P); los('sitzt', []); zuletzt = []; nimm('ruht'); eile = 1; dreht = null; tempo = 0; gierAlt = gier; for (const p in TRITT) TRITT[p].an = false; zeig(true); },
    /* gibt zurück, wie viele Sekunden es dauert, bis sie sitzt */
    kommt(x, z, dreh, steine, n = 0) {
      rnd = saat((x * 971 + z * 7919 + n * 131) | 0); ort = { x, z }; eile = 1; const w = weg(x, z, steine), s = w ? w.s : x >= 0 ? 1 : -1, ab = w || { x, z }; pos.x = s * WEIT; pos.z = ab.z - 10; hoch = TIEF; gier = -s * PI / 2; const a = sprung([ab.x, 0, ab.z], 0.78, 34, { ducken: 0 }); zeig(true);
      los('kommt', w ? [a, lauf(x, z, 19), { art: 'dreh', gier: dreh }] : [a, { art: 'dreh', gier: dreh }]); return w ? 2.8 : 1.9;
    },
    /* blick: Richtung, in die sie sich dabei stellt, damit man Hand und Rücken von der Seite sieht */
    genuss(blick = null) { if (art === 'weg') return; quer = blick; if ((art === 'spielt' || art === 'kommt') && plan[0]) { dann = true; return; } if (art !== 'sitzt') { pos.x = ort.x; pos.z = ort.z; hoch = 0; } liebt(); },      // unterwegs zu einem Stein: erst ankommen
    /* Zu einem Stein gehen und sich davor ducken; gibt zurück, wie viele Sekunden das dauert. Danach wartet sie, bis schlag() kommt. */
    zu(x, z, d) {
      const w = Math.hypot(x - pos.x, z - pos.z), g = Math.atan2(d.x - x, d.z - z); ort = { x, z }; stein = g; eile = 1; hoch = 0; los('spielt', w > 1.5 ? [lauf(x, z, 13), { art: 'dreh', gier: g }] : [{ art: 'dreh', gier: g }]); regt(0); return w / 11 + 1.2 + (w > 1.5 ? 0.4 * Math.abs(kurz(Math.atan2(x - pos.x, z - pos.z) - gier)) + 0.4 * Math.abs(kurz(g - Math.atan2(x - pos.x, z - pos.z))) : 0.4 * Math.abs(kurz(g - gier)));
    },
    schlag(raus) { if (art === 'spielt') { plan = []; art = 'sitzt'; } if (art !== 'sitzt') return; const s = was && was.name === 'zielt' ? seite : 0; wartet = 0; nimm(raus ? 'kickt' : 'schiebt'); if (s) seite = s; },
    /* Wo die streichelnde Hand gerade hingehört (Weltkoordinaten): o.p auf dem Fell, o.n aus dem Fell heraus, o.hin Strichrichtung, o.druck, o.kraul. false: Es ist vorbei */
    streichel(o) {
      if (art !== 'genuss' && !dann) return false; const da = art === 'genuss', h = strich(da ? u : 0), bauch = da && was.name === 'rollt'; K.gruppe.updateMatrixWorld(true);
      if (bauch) { fellort(K.fellort.bauch, 0.5 + 0.5 * sin(u * 2.4), o); o.kraul = o.druck = weich((u - HIN) / 0.3) * (0.8 + 0.2 * sin(u * 9)); return true; }
      fellort(K.fellort.ruecken, h.ort, o); o.n.y += 1.6 * (1 - weich(h.ort / 0.45)); o.n.normalize(); o.hin.addScaledVector(o.n, -o.n.dot(o.hin)).normalize();      // auf dem Kopf liegt die Hand flach, auch wenn er sich ihr entgegenreckt
      if (h.kraul) { o.p.x += 0.25 * sin(u * 11) * h.kraul; o.p.z += 0.25 * cos(u * 11) * h.kraul; } o.druck = h.druck; o.kraul = h.kraul; return true;
    },
    /* Drei Punkte ihres Körpers, um zu erkennen, ob jemand auf sie tippt */
    leib: () => { K.gruppe.updateMatrixWorld(true); return ['kopf', 'brust', 'huefte'].map((n) => new THREE.Vector3().setFromMatrixPosition(K.K(n).matrixWorld)); },
    /* Wo sie eben ist, wenn sie auf dem Brett steht, sonst null; bleib: gleich hier sitzen bleiben, ohne Sprung im Bild */
    wo: () => (art === 'weg' || art === 'geht' || art === 'flieht' || hoch > 0.5 || (plan[0] && plan[0].art === 'sprung') ? null : { x: pos.x, z: pos.z }),
    bleib(x, z) { ort = { x, z }; dann = false; if (Math.hypot(pos.x - x, pos.z - z) > 14) { pos.x = x; pos.z = z; } if (art === 'genuss') return; hoch = 0; plan = []; art = 'sitzt'; wartet = 0; nimm('ruht'); },
    geht(steine = []) {
      if (art === 'weg' || art === 'geht' || art === 'flieht') return; const w = weg(ort.x, ort.z, steine), s = w ? w.s : ort.x >= 0 ? 1 : -1, p = []; eile = 1; dann = false; const luft = art === 'kommt' && plan[0] && plan[0].art === 'sprung' ? plan[0] : null, lt = luft && luft.t;
      if (art === 'kommt') { const l = luft ? luft.nach : [pos.x, 0, pos.z]; p.push(sprung(fern(l[0] >= 0 ? 1 : -1, l[2] - 14), 0.95, 32)); los('geht', luft ? [luft, ...p] : p); if (luft) luft.t = lt; return; }      // noch gar nicht da: gleich wieder kehrt
      if (rnd() < 0.3 && frei > 7.5) p.push({ art: 'tu', name: 'buckel', d: 1.5 }); if (w) p.push(lauf(w.x, w.z, 17, { ohne: true })); const e = w || ort; p.push(sprung(fern(s, e.z - 14), 0.95, 32)); los('geht', p);
    },
    flieht(x = 0, z = 0) {                       // senkrecht hoch vor Schreck, dann nichts wie weg, vom Stein fort
      if (art === 'weg' || art === 'flieht') return; const d = ort.x - x, s = Math.abs(d) > 1 ? Math.sign(d) : ort.x >= 0 ? 1 : -1; eile = 1; pos.x = ort.x; pos.z = ort.z; hoch = 0; const dz = eng(ort.z - z, -4, 4);
      los('flieht', [sprung([ort.x + s * 1.2, 0, ort.z + dz * 0.3], 0.34, 7.5, { ducken: 0, angst: true }), lauf(ort.x + s * 11, ort.z + dz - 2, 62, { ohne: true, angst: true }), sprung(fern(s, ort.z - 20), 0.75, 30, { ducken: 0.04, angst: true })]); P.puff = 0.7; P.od = 1; regt(0);
    },
    weg() { if (art === 'weg') return; los('weg', []); zeig(false); },
    /* Ein Klack in der Nähe: beide Ohren hin, bei einem lauten zuckt sie zusammen */
    knall(x, z, v) { if (art !== 'sitzt') return; horch = { x, z, t: 0.7 }; if (v > 120 && Math.hypot(x - pos.x, z - pos.z) < 16) { P.platt -= 0.05; P.lid = 0.8; } },
    /* ziel: { x, z, v } der Stein, auf den sie schaut; steht: Abstand zum nächsten liegenden Stein; dreh: wohin sie sich setzt */
    takt(dt, ziel, dreh, platzda) {
      if (art === 'weg') return; dt = Math.min(dt, 0.1); zeit += dt; frei = platzda; const rollt = !!ziel && ziel.v > 0; steh(); flink = 8; let e = { gier: 0, y: 0, flink: 0, schaut: 1, klingt: 0, ton: einmal, stein: kurz(stein - dreh) || 1e-6, weg: kurz(dreh - gier) };
      if (plan[0]) { eile = rollt ? Math.min(3, eile + dt * 12) : 1; schritt(plan[0], dt); if (art === 'weg') return; e.schaut = art === 'kommt' ? 0.4 : 0; if (plan[0] && plan[0].art !== 'sprung') hoch = Math.max(0, hoch - dt * 30); e.klingt = plan[0] ? 1 : 0.5; }
      else {
        pos.x += (ort.x - pos.x) * Math.min(1, dt * 8); pos.z += (ort.z - pos.z) * Math.min(1, dt * 8); hoch = 0;
        if (rollt && art === 'sitzt') { if (!wach) { wach = 1; if (was.h !== 'sitzt' || was.w || was.name === 'kickt') nimm('ruht'); } HALT.sitzt(Z); u = 0; const n = Math.hypot(ziel.x - pos.x, ziel.z - pos.z), nah = eng(1.4 - n / 11, 0, 1) * Math.min(1, ziel.v / 40), s = ziel.x < pos.x ? -1 : 1; Z.pup = 1; Z.bart = 0.6; Z.tz = 1; Z.s1 += 0.05; pfote(Z, 'v', s, 0.95, 2.4, 2.2, 0.5, nah); Z.seit -= s * 0.12 * nah; Z.od = 0.25 * nah; flink = 15; }
        else {
          if (wach) { wach = 0; nimm('ruht'); was.d = 0.9; }
          if ((wartet -= dt) < 0) u += dt; HALT[was.h](Z, seite); was.tu(u, Z, seite, e); if (art === 'genuss' && quer !== null && was.name !== 'rollt') e.gier = kurz(quer - dreh); if (e.flink) flink = e.flink; if (u >= was.d) { if (art === 'genuss' || was.name !== 'ruht') { if (art !== 'genuss') { nimm('ruht'); was.d = 0.7 + rnd() * 1.6; } } else waehle(); }
          const f = eng(u / 0.45, 0, 1); flink = 7 + (flink - 7) * f; if (flink < 6) flink = 6;
        }
        const g = kurz(dreh + e.gier - gier); hoch = e.y;
        if (dreht && Math.abs(kurz(dreh + e.gier - dreht.von - dreht.w)) > 0.3 && dreht.t > 0.1) dreht = null; if (!dreht && !rollt && Math.abs(g) > 0.22 && (Math.abs(e.gier) === 0 || art === 'genuss' || Math.abs(g) > 0.7)) dreht = wende(dreh + e.gier);
        if (dreht) { if (art !== 'genuss' || u > 0.35) u -= wartet < 0 ? dt : 0; steh(); e.schaut = 0; e.gedreht = true; if (drehe(dreht, dt)) dreht = null; } else { const m = Math.abs(e.gier) > 0 ? 14 : 1.4; gier += eng(g, -m * dt, m * dt); }
      }
      /* Blick: erst die Augen, dann der Kopf */
      if (e.schaut > 0) {
        let w = 0, n = Z.kn; if (ziel) { w = kurz(Math.atan2(ziel.x - pos.x, ziel.z - pos.z) - gier); const d = Math.hypot(ziel.x - pos.x, ziel.z - pos.z); n = 0.12 + 0.42 * Math.exp(-d / 13); }
        if ((sacc.t -= dt) < 0) { sacc.t = 0.7 + Math.random() * 2.2; const r = Math.random(); sacc.hin = ziel && r < 0.6; sacc.w = r < 0.8 ? (Math.random() - 0.5) * 0.5 : (Math.random() - 0.5) * 1.9; sacc.n = r > 0.85 ? -0.3 : -0.02 - 0.12 * Math.random(); if (Math.random() < 0.45) zuck[Math.random() < 0.5 ? 0 : 1] = 1; }
        if (!(rollt || sacc.hin)) { w = sacc.w; n = sacc.n; } w = eng(w, -1.35, 1.35) * e.schaut; Z.kw += w; Z.kn = n * e.schaut + Z.kn * (1 - e.schaut); Z.dreh += eng(w * 0.18, -0.2, 0.2); Z.bx = eng((w - P.kw) * 2.2, -1, 1); Z.by = eng((n - P.kn) * 2.5, -1, 1); if (rollt || sacc.hin) Z.pup = Math.max(Z.pup, 0.85);
      }
      if (horch) { const w = kurz(Math.atan2(horch.x - pos.x, horch.z - pos.z) - gier - P.kw); if (w < -0.3) Z.ol = 0.9; if (w > 0.3) Z.or = 0.9; if ((horch.t -= dt) < 0) horch = null; }
      for (const [i, k] of [[0, 'ol'], [1, 'or']]) if (zuck[i] > 0) { zuck[i] -= dt * 3.2; P[k] += sin(zuck[i] * 26) * 0.32 * Math.max(0, zuck[i]); }
      /* gleiten */
      const m = 1 - Math.exp(-dt * flink), schnell = 1 - Math.exp(-dt * 28); let weg = 0; for (const k of L) { const d = Z[k] - P[k], q = k === 'bx' || k === 'by' || k === 'lid' || k === 'maul' || k === 'zu' ? schnell : k === 'puff' ? 1 - Math.exp(-dt * (d > 0 ? 25 : 2)) : m; P[k] += d * q; weg += Math.abs(d * q); }
      if ((blinz -= dt) < -0.17) blinz = 1.8 + Math.random() * 4; const zu = blinz < 0 ? sin(-blinz / 0.17 * PI) : 0, G = Object.assign(Q, P); G.lid = Math.max(P.lid, zu);
      tempo += (kurz(gier - gierAlt) / Math.max(dt, 1e-3) - tempo) * Math.min(1, dt * 14); gierAlt = gier; tritt(G, dt, hoch > 0.05 || (!!plan[0] && (plan[0].art === 'sprung' || (plan[0].art === 'lauf' && (!!plan[0].los || plan[0].v > 34)))));
      K.gruppe.position.set(pos.x, hoch, pos.z); K.gruppe.rotation.y = gier; K.stelle(G, sin(zeit * (art === 'genuss' ? 5 : 2.6)), zeit, hoch !== 0);
      /* Glöckchen: ein kleines Pendel, angestoßen von jeder Bewegung des Kopfes */
      glv += (-glx * 160 - glv * 5) * dt + (P.kw + P.kr + P.roll - vorX) * 14 + e.klingt * sin(zeit * 31) * 30 * dt; vorX = P.kw + P.kr + P.roll; glx = eng(glx + glv * dt, -0.7, 0.7); K.glocke.rotation.z = glx;
      const am = hoch < 4 && Math.hypot(pos.x, pos.z) < 31; if (K.boden.visible !== am) K.boden.visible = am; if (am) { const a = Math.abs(sin(gier)), l = P.nick < -0.4 || Math.abs(P.roll) > 0.5 ? 1 : 1.35; K.boden.position.set(pos.x, 0.03, pos.z); K.boden.scale.set(12 * (1 + (l - 1) * a), 1, 12 * (1 + (l - 1) * (1 - a))); }
      /* Schatten nur neu, wenn sich genug bewegt hat */
      unruhe += weg + (plan[0] ? 1 : 0); if (plan[0] && plan[0].art === 'sprung') regt(1); else if (plan[0]) regt(2); else if (unruhe > 0.5) { regt(4); unruhe = 0; }
    }
  };
}
