/* Das Triebwerk der Figuren: Federn, Wirbelsäule, Arme, Hand am Stein, Ohren und Schwänze, Blick und Blinzeln.
   Wie sich jemand bewegt, steht nicht hier, sondern je Figur in wesen.js; das Skelett kommt aus filmfigur.js. */
export const MOODS = ['ruhig', 'zielt', 'jubelt', 'autsch', 'staunt', 'weint', 'mault', 'kuss', 'zunge'];      // Gesichter
export const GES = { winkt: 'jubelt', klatscht: 'jubelt', verlegen: 'jubelt', schade: 'weint', lacht: 'jubelt', kichert: 'ruhig', nickt: 'ruhig', knurrt: 'mault', bangt: 'autsch', duda: 'jubelt', bizeps: 'autsch', five: 'jubelt', schlag: 'jubelt', ichschlag: 'ruhig' };       // Stimmungen, die sich ein Gesicht leihen
/* Eine Haltung je Hand: für kleinen Finger, Ringfinger, Mittelfinger, Zeigefinger [Spreizung, Grund-, Mittel-, Endgelenk], dann Daumen [seitlich, tief, beugen, beugen] */
export const HALTUNG = {
  ruhe:    [[-0.1, 0.2, 0.42, 0.3], [-0.03, 0.14, 0.4, 0.28], [0.03, 0.12, 0.4, 0.28], [0.1, 0.14, 0.36, 0.25], [0.75, 0.15, -0.2, -0.1]],
  offen:   [[-0.3, 0, 0.06, 0.05], [-0.1, -0.03, 0.05, 0.05], [0.08, -0.03, 0.05, 0.05], [0.26, 0, 0.05, 0.05], [0.95, 0, -0.1, -0.05]],
  flach:   [[-0.06, 0, 0.08, 0.05], [-0.02, 0, 0.06, 0.05], [0.02, 0, 0.06, 0.05], [0.06, 0, 0.08, 0.05], [0.45, 0.1, -0.1, 0]],
  faust:   [[0, 1.35, 1.6, 0.9], [0, 1.35, 1.6, 0.9], [0, 1.35, 1.6, 0.9], [0, 1.3, 1.6, 0.9], [0.45, 0.8, -0.5, -0.5]],
  zeigt:   [[-0.04, 0.85, 1.35, 0.8], [0, 0.8, 1.35, 0.8], [0.02, 0.7, 1.3, 0.8], [-0.12, 0.5, 0.22, 0.12], [0.55, 0.5, -0.35, -0.3]],
  daumen:  [[0, 1.35, 1.6, 0.9], [0, 1.35, 1.6, 0.9], [0, 1.35, 1.6, 0.9], [0, 1.3, 1.6, 0.9], [1.25, 0, -0.1, -0.05]],
  pistole: [[0, 1.3, 1.55, 0.9], [0, 1.3, 1.55, 0.9], [0, 1.25, 1.5, 0.9], [0, 0.02, 0.05, 0.03], [1.2, 0, -0.1, -0.05]],
  lauert:  [[-0.12, 0.75, 1.25, 0.8], [-0.05, 0.7, 1.2, 0.8], [0, 0.62, 1.2, 0.8], [-0.12, 0.2, 1.75, 0.95], [0.34, 0.62, -0.5, -0.45]],
  spannt:  [[-0.12, 0.8, 1.3, 0.85], [-0.05, 0.75, 1.25, 0.85], [0, 0.7, 1.25, 0.85], [-0.12, 0.12, 1.95, 1.1], [0.26, 0.7, -0.62, -0.6]],
  greift:  [[-0.05, 0.7, 1.2, 0.75], [0, 0.62, 1.1, 0.7], [0.02, 0.45, 0.75, 0.45], [-0.12, 0.42, 0.5, 0.35], [0.3, 0.95, -0.35, -0.25]],
  streichelt:[[-0.16, 0.02, 0.2, 0.16], [-0.05, 0, 0.18, 0.15], [0.05, 0, 0.18, 0.15], [0.16, 0.02, 0.2, 0.16], [0.62, 0.2, -0.12, -0.08]],
  schnippt:[[-0.14, 0.75, 1.2, 0.8], [-0.06, 0.68, 1.15, 0.75], [0, 0.55, 1.05, 0.7], [-0.12, -0.02, 0.04, 0.02], [0.6, 0.55, -0.3, -0.2]]
};
/* Eine Hand mit ihren Fingern. s: +1 Daumen bei +x; FING: je Finger [x, Dicke, Länge]; HK: Größe der Hand; DAUM: [x, y, z, Dicke, Längen].
   Jedes Gelenk hängt an einer eigenen Feder. Der kleine Finger ist langsamer als der Zeigefinger, darum rollt die Hand auf und zu, statt umzuspringen. */
const TRAEG = [0.74, 0.82, 0.92, 1.05, 0.9], GRENZE = [[-0.75, 1.1], [-0.6, 1.5], [-0.12, 2], [-0.15, 1.35]];
export function gelenke(THREE, finger, s, FING, GLIED, HK, DAUM = [3, -0.5, 2, 1.3, [2.9, 2.2, 1.6]]) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), UPY = V(0, 1, 0), { sin, cos, max, min } = Math;
  const w = HALTUNG.ruhe.map((q) => q.slice()), v = w.map(() => [0, 0, 0, 0]), ziel = w.map((q) => q.slice()), ORTE = w.map(() => [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)]);
  function stelle() {
    for (let i = 0; i < 4; i++) { finger[i][0].rotation.set(w[i][1], s * w[i][0], 0, 'YXZ'); finger[i][1].rotation.x = w[i][2]; finger[i][2].rotation.x = w[i][3]; }
    finger[4][0].rotation.set(w[4][1], s * w[4][0], 0, 'YXZ'); finger[4][1].rotation.y = s * w[4][2]; finger[4][2].rotation.y = s * w[4][3];
  }
  function form(z, k) { z.forEach((q, i) => q.forEach((a, j) => { w[i][j] += (a - w[i][j]) * k; v[i][j] = 0; })); stelle(); }
  /* Die Fingerspitze legt sich auf eine Fläche: n Richtung und h Höhe des Ursprungs darüber, beides im Raum der Hand. fest: wie gern sie dort liegt (0: nur nicht hindurch) */
  /* kr: wie sich die Fläche von der Mitte der Handfläche weg nach unten krümmt [quer zur Hand, längs], so legen sich die Finger um einen Rücken */
  function aufFlaeche(q, i, n, h, fest, kr) {
    const [x, r, l] = FING[i], c0 = cos(s * q[0]), s0 = sin(s * q[0]), kx = kr ? kr[0] : 0, kz = kr ? kr[1] : 0, mz = kr ? kr[2] : 0; if (kr && fest) for (let j = 1; j < 3; j++) q[j + 1] += fest * 1.7 * kz * GLIED[j] * l;
    for (let m = 0; m < 3; m++) {
      let a = 0, tief = 0, ab = 0, L = 0, e = n.x * s * x + n.y * 0.1 + n.z * 5.7 + h; let y = e, dy = 0, min1 = 1e9, dmin = 0, X = s * x, Z = 5.7, dZ = 0;
      for (let j = 0; j < 3; j++) { a += q[j + 1]; L = GLIED[j] * l; const ca = cos(a), sa = sin(a); y += L * (n.x * s0 * ca - n.y * sa + n.z * c0 * ca); dy += L * (-n.x * s0 * sa - n.y * ca - n.z * c0 * sa); X += L * s0 * ca; Z += L * c0 * ca; dZ -= L * c0 * sa; const d = Z - mz, yy = y + kx * X * X + kz * d * d; if (yy < min1) { min1 = yy; dmin = dy + 2 * kz * d * dZ; } }
      tief = min1 - r * 0.85; ab = tief < 0 ? 1 : fest; if (abs1(dmin) < 1.5 || !ab) break; q[1] -= max(-0.45, min(0.45, tief * ab / dmin)); q[1] = max(-0.6, min(1.2, q[1]));
    }
  }
  const abs1 = Math.abs;
  /* Ein Zeitschritt. h: Haltung, zu(i, j): was dazukommt, f: Tempo, d: Dämpfung, flaeche: [n, höhe, fest] oder null */
  function zieh(h, zu, f, d, dt, flaeche) {
    const n = max(1, Math.ceil(dt / 0.009)), e = dt / n;
    for (let i = 0; i < 5; i++) {
      const q = ziel[i], o = h[i]; for (let j = 0; j < 4; j++) q[j] = o[j];
      if (flaeche && i < 4 && FING[i]) aufFlaeche(q, i, flaeche[0], flaeche[1], flaeche[2], flaeche[3]);
      for (let j = 0; j < 4; j++) q[j] += zu(i, j); if (flaeche && i < 4 && FING[i]) aufFlaeche(q, i, flaeche[0], flaeche[1], 0, flaeche[3]);
      const g = min(95, f * TRAEG[i]); for (let j = 0; j < 4; j++) { const gj = g * (j > 1 && i < 4 ? 0.9 : 1), lo = i < 4 ? GRENZE[j][0] : -1.2, hi = i < 4 ? GRENZE[j][1] : 1.6; for (let k = 0; k < n; k++) { v[i][j] += (gj * gj * (q[j] - w[i][j]) - 2 * d * gj * v[i][j]) * e; w[i][j] += v[i][j] * e; } if (w[i][j] < lo) { w[i][j] = lo; v[i][j] = 0; } else if (w[i][j] > hi) { w[i][j] = hi; v[i][j] = 0; } }
    }
    stelle();
  }
  /* Ein Stoß von vorn in die Handfläche: die Finger geben nach hinten nach und federn zurück */
  function stoss(k) { for (let i = 0; i < 4; i++) { v[i][1] -= k * (0.8 + 0.12 * i); v[i][2] -= k * 0.35; } }
  form(HALTUNG.ruhe, 1);
  // Ort eines Punkts am Zeigefinger im Raum der Hand, für eine Haltung ausgerechnet
  function spitze(h, glieder = 3, fi = 3) { const q = h[fi], [x, , l] = FING[fi], o = V(s * x, 0.1, 5.7); let a = 0; const d = V(0, 0, 0); for (let i = 0; i < glieder; i++) { a += q[i + 1]; d.set(0, -Math.sin(a), Math.cos(a)).applyAxisAngle(UPY, s * q[0]); o.addScaledVector(d, GLIED[i] * l); } return o.multiplyScalar(HK); }
  /* Wo die Gelenke gerade sind, im Raum der Hand ohne ihre Größe: damit sich die Hände nicht durchdringen */
  function lage() {
    for (let i = 0; i < 5; i++) {
      const q = w[i], O = ORTE[i], t = i === 4, [x, , l] = t ? [DAUM[0], 0, 1] : FING[i]; if (t) O[0].set(s * x, DAUM[1], DAUM[2]); else O[0].set(s * x, 0.1, 5.7); let a = q[1], g = s * q[0];
      for (let j = 0; j < 3; j++) { if (j) { if (t) g += s * q[j + 1]; else a += q[j + 1]; } const L = t ? DAUM[4][j] : GLIED[j] * l, ca = cos(a); O[j + 1].set(sin(g) * ca, -sin(a), cos(g) * ca).multiplyScalar(L).add(O[j]); }
    }
    return ORTE;
  }
  /* Finger so beugen, dass ihre Spitzen an vorgegebenen Punkten liegen (Daumen bei +x gedacht). Einmal je Figur beim Aufbau gerechnet: der Griff um den Stein und die
     gespannte Feder aus Daumen und Zeigefinger passen dadurch zu jeder Hand, ob lang und schmal oder kurz und dick. */
  const GR = [[[-0.35, 0.35], [-0.3, 1.3], [0, 1.9], [0, 1.2]], [[-0.5, 1.4], [-0.5, 1.3], [-0.9, 0.5], [-0.9, 0.4]]];
  function endeVon(i, q, o) {
    const t = i === 4, [x, , l] = t ? [DAUM[0], 0, 1] : FING[i]; let a = q[1], g = q[0]; if (t) o.set(x, DAUM[1], DAUM[2]); else o.set(x, 0.1, 5.7);
    for (let j = 0; j < 3; j++) { if (j) { if (t) g += q[j + 1]; else a += q[j + 1]; } const L = t ? DAUM[4][j] : GLIED[j] * l, ca = cos(a); o.x += sin(g) * ca * L; o.y -= sin(a) * L; o.z += cos(g) * ca * L; } return a;
  }
  function loese(q0, i, p) {
    const q = q0.slice(), o = V(0, 0, 0), G = GR[i === 4 ? 1 : 0], wert = () => { endeVon(i, q, o); let e = o.distanceToSquared(p); for (let j = 0; j < 4; j++) e += 0.04 * (q[j] - q0[j]) ** 2; return e; }; let b = wert();
    for (let st = 0.3; st > 0.004; st *= 0.6) for (let m = 0; m < 10; m++) { let bes = false; for (let j = 0; j < 4; j++) for (const d of [st, -st]) { const war = q[j]; q[j] = max(G[j][0], min(G[j][1], war + d)); const e = wert(); if (e < b - 1e-7) { b = e; bes = true; } else q[j] = war; } if (!bes) break; } return q;
  }
  return { loese, endeVon, form, zieh, stoss, spitze, lage, dicke: [...FING.map((q) => (q ? q[1] : 0)), DAUM[3]], HK, s };
}

/* ---------- Fingerspiel ----------
   Was die Finger von selbst tun. i: 0 kleiner Finger bis 3 Zeigefinger, 4 Daumen; j: 0 Spreizung, 1 Grund-, 2 Mittel-, 3 Endgelenk (Daumen: seitlich, tief, beugen, beugen).
   u: wie weit das Spiel ist (0 bis 1), t: Sekunden seit Beginn. Ergebnis in Radiant, kommt zur Haltung dazu. Negativ am Grundgelenk hebt den Finger. */
const { sin: SI, cos: CO, max: MX_, min: MN_, abs: AB_, PI: PI_, floor: FL } = Math, glocke = (u) => MX_(0, SI(MN_(1, MX_(0, u)) * PI_)) ** 0.6, schlag = (x) => MX_(0, SI(x)) ** 2, sanft = (a, b, x) => { const u = MX_(0, MN_(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
export const SPIEL = {
  trommelt: (u, t, i, j) => (i === 4 ? 0 : glocke(u) * (j === 1 ? -0.72 : j === 2 ? 0.34 : 0) * schlag(t * 7.6 - i * 0.75)),                      // vom kleinen Finger zum Zeigefinger
  tippt: (u, t, i, j) => (i === 3 ? glocke(u) * (j === 1 ? -0.66 : j === 2 ? 0.2 : 0) * schlag(t * 6.2) : i === 4 && j === 1 ? -0.06 * glocke(u) : 0),
  reckt: (u, t, i, j) => { const b = glocke(MN_(1, MX_(0, u * 1.25 - 0.05 * i))); return i === 4 ? (j ? -0.12 * b : 0.35 * b) : j === 0 ? (i - 1.5) * 0.17 * b : (j === 1 ? -0.14 : -0.32) * b + 0.012 * SI(t * 43 + i) * b; },      // streckt alle fünf
  krallt: (u, t, i, j) => { const b = glocke(u * 1.3 - 0.075 * (3 - i)); return i === 4 ? (j === 0 ? -0.3 * b : -0.18 * b) : j === 0 ? 0 : j === 1 ? -0.16 * b : 0.62 * b; },      // zieht am Tischtuch
  reibt: (u, t, i, j) => { const b = glocke(u), w = SI(t * 7); return i === 4 ? [-0.42 + 0.1 * w, 0.3, -0.25 - 0.12 * w, -0.2][j] * b : i === 3 ? [0.1, 0.12 + 0.1 * w, 0.34 - 0.18 * w, 0.2][j] * b : i === 2 ? [0, 0.05 - 0.07 * w, 0.24 + 0.12 * w, 0.14][j] * b : 0; },      // Daumen reibt am Zeigefinger
  geht: (u, t, i, j) => { const w = SI(t * 7.5 + (i === 3 ? 0 : PI_)); return i === 3 || i === 2 ? glocke(u) * (j === 1 ? -0.26 - 0.26 * w : j === 2 ? 0.34 + 0.2 * w : 0) : i === 4 ? 0 : glocke(u) * (j === 0 ? 0 : 0.5); },      // zwei Finger spazieren
  welle: (u, t, i, j) => (i === 4 ? 0 : j ? glocke(u) * (j === 1 ? -0.2 : 0.26) * (0.5 + 0.5 * SI(t * 4.6 - i * 0.9)) : 0),
  knetet: (u, t, i, j) => { const b = glocke(u) * (0.5 + 0.5 * SI(t * 3.4 - i * 0.35)); return i === 4 ? -0.25 * b : j ? [0, 0.12, 0.45, 0.3][j] * b : 0; }
};
/* Dazu je Stimmung. c: wie in wesen.js, s: Hand, h: Name der Haltung */
const MIENE = {
  winkt: (c, s, h, i, j) => (h === 'offen' || h === 'flach' ? (i === 4 ? (j === 0 ? 0.12 * SI(c.T * 9) : 0) : j === 1 ? 0.2 + 0.26 * SI(c.T * 9.5 - i * 0.65) : j === 2 ? 0.16 + 0.2 * SI(c.T * 9.5 - i * 0.65 - 0.5) : 0) : 0),
  klatscht: (c, s, h, i, j) => (i === 4 ? 0 : j === 0 ? (i - 1.5) * 0.05 : j === 1 ? -0.05 : 0.05),
  staunt: (c, s, h, i, j) => { const k = sanft(0.06 * i, 0.22 + 0.09 * i, c.T); return i === 4 ? (j === 0 ? 0.25 * k : 0) : j === 0 ? (i - 1.5) * 0.12 * k : (1 - k) * [0, 0.5, 0.9, 0.5][j] + 0.03 * SI(c.T * 31 + i * 2) * Math.exp(-c.T * 0.8); },      // springen einer nach dem anderen auf
  jubelt: (c, s, h, i, j) => (h === 'faust' ? (i === 4 ? 0 : j ? 0.12 * SI(c.T * 9 - i * 0.4) : 0) : i === 4 ? (j === 0 ? 0.15 * SI(c.T * 13) : 0) : j === 0 ? (i - 1.5) * 0.1 : 0.16 * SI(c.T * 14 - i * 1.3) + 0.05),
  weint: (c, s, h, i, j) => (i === 4 || !j ? 0 : 0.14 + 0.1 * SI(c.T * 7 - i * 0.8) + 0.02 * SI(c.T * 33 + i)),
  schade: (c, s, h, i, j) => (i === 4 || !j ? 0 : j === 2 ? 0.2 * sanft(0.2 + i * 0.1, 0.9 + i * 0.1, c.T) : 0.1 * SI(c.T * 2.2 - i * 0.6)),
  verlegen: (c, s, h, i, j) => (i === 4 ? (j === 0 ? 0.2 * SI(c.T * 6.1) : j === 2 ? 0.15 * SI(c.T * 6.1 + 1) : 0) : i === 3 ? (j ? 0.24 * SI(c.T * 6.1 + j) : 0) : j ? 0.1 * SI(c.T * 4.3 - i) : 0),      // nestelt
  kichert: (c, s, h, i, j) => (i === 4 || !j ? 0 : 0.1 + 0.07 * SI(c.T * 17 - i * 0.6)),
  lacht: (c, s, h, i, j) => (i === 4 || !j ? 0 : 0.09 * SI(c.T * 13 - i * 0.7)),
  nickt: (c, s, h, i, j) => (h === 'zeigt' && i === 3 && j ? 0.12 * SI(c.T * 8) : 0),
  knurrt: (c, s, h, i, j) => (h === 'faust' ? (i === 4 || !j ? 0 : 0.14 * SI(c.T * 5 - i * 0.5)) : SPIEL.trommelt(0.5, c.T, i, j) * 0.8),
  bangt: (c, s, h, i, j) => (i === 4 ? 0.1 * SI(c.T * 9 + s) : !j ? 0 : 0.16 * SI(c.T * 11 + s - i * 0.9)),
  kuss: (c, s, h, i, j) => { const k = 1 - sanft(0.72 + 0.045 * i, 0.98 + 0.07 * i, c.T); return h === 'ruhe' ? 0 : i === 4 ? (j === 0 ? -0.1 * k : 0) : j === 0 ? (i - 1.5) * (0.16 * (1 - k) - 0.1 * k) : [0, 0.1, 0.18, 0.1][j] * k - 0.08 * (1 - k); },      // erst gebündelt, dann blüht die Hand auf
  zunge: (c, s, h, i, j) => (h !== 'offen' ? 0 : i === 4 ? 0 : j === 0 ? (i - 1.5) * 0.08 : (j === 1 ? 0.42 : 0.3) * (0.4 + SI(c.T * 13 - i * 1.15))),
  duda: (c, s, h, i, j) => { const k = schlag(c.T * 7 + (s > 0 ? PI_ : 0)); return h !== 'pistole' && h !== 'daumen' ? 0 : i === 4 ? [-0.5, 0.25, 0, 0][j] * k * (h === 'pistole' ? 1 : 0.2) : i === 3 && h === 'pistole' ? (j === 1 ? -0.22 * k : 0) : j ? 0.05 * SI(c.T * 5 - i) : 0; },      // der Daumen drückt ab
  bizeps: (c, s, h, i, j) => (h === 'faust' ? (i === 4 || !j ? 0 : -0.28 + 0.34 * sanft(-0.3, 0.7, SI(c.T * 5 - i * 0.35))) : i === 3 && j === 1 ? 0.2 * SI(c.T * 12) : 0),
  five: (c, s, h, i, j) => (h !== 'offen' && h !== 'flach' ? 0 : i === 4 ? (j === 0 ? 0.1 * SI(c.T * 6) : 0) : j === 0 ? (i - 1.5) * 0.06 : j === 1 ? -0.04 + 0.16 * SI(c.T * 7 - i * 0.8) : 0.12 + 0.12 * SI(c.T * 7 - i * 0.8 - 0.6)),      // ungeduldig
  schlag: (c, s, h, i, j) => (i === 4 ? 0 : j === 1 ? -0.55 * MX_(0, SI((c.T - 0.45) * 16)) * Math.exp(-MX_(0, c.T - 0.45) * 7) * (c.T > 0.45 ? 1 : 0) : 0),
  ichschlag: (c, s, h, i, j) => (i === 4 ? 0 : j === 1 ? -0.5 * MX_(0, SI((c.T - 0.85) * 16)) * Math.exp(-MX_(0, c.T - 0.85) * 7) * (c.T > 0.85 ? 1 : 0) : j ? 0.05 * SI(c.T * 6 - i) : 0)
};
const zufall = (t, n) => { const z = SI(FL(t) * 91.7 + n * 47.3) * 43758.5; return z - FL(z); };

/* Hier zählt die Uhr der Stimmung selbst, weil Kuss, Zunge und Hände auf die Zehntelsekunde zusammenpassen */
const FEST = { kuss: 1, five: 1, schlag: 1, ichschlag: 1 };
const LID = { ruhig: [-0.62, 0.62], zielt: [-0.56, 0.5], jubelt: [-0.16, -0.18], autsch: [-1.0, 0.95], winkt: [-0.7, 0.6], klatscht: [-0.16, -0.18], staunt: [-1.05, 0.95], verlegen: [-0.16, -0.18], weint: [0.3, 0.28], schade: [-0.44, 0.56], lacht: [-0.16, -0.18], kichert: [-0.16, -0.18], nickt: [-0.5, 0.52], knurrt: [-0.3, 0.44], bangt: [-1.0, 0.85], kuss: [-0.16, -0.18], zunge: [-0.3, 0.3], duda: [-0.66, 0.5], bizeps: [-0.46, 0.34], five: [-0.85, 0.7], schlag: [-0.7, 0.3], ichschlag: [-0.6, 0.6] };
/* Zuletzt gehört ein Zwinkern dazu */
const ZWINKERT = { zielt: 1, duda: 1 };
export function belebe(THREE, o) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), UPY = V(0, 1, 0), M4 = () => new THREE.Matrix4(), { group, wurzel, knochen, orte, kopf, arme, augen, ketten, stimm, tropfen, HK, L1, L2, gesicht, flaeche, wesen: W } = o;
  const wirbel = knochen.slice(0, o.wirbel), hals = knochen.slice(o.wirbel), brust = wirbel[wirbel.length - 1], bo = orte[o.wirbel - 1], G = W.griff, fi = G.finger ?? 3, SP0 = V(0, 0, 0), HAND = {}; for (const k in HALTUNG) HAND[k] = (W.haltung && W.haltung[k]) || HALTUNG[k];
  const FS = Object.assign({ spiel: ['trommelt', 'reckt', 'krallt'], pause: 4.5, tempo: 1, still: 0.03, laut: 1, feder: 0.62 }, W.finger);      // wie lebhaft und womit die Finger spielen
  const SCH = V(0, 0, 0), HG = V(0, 0, 0), DI = V(0, 0, 0), PO = V(0, 0, 0), gInv = M4(), BM = M4(), BD = M4(), RUHE = M4().makeTranslation(-bo[0], -bo[1], -bo[2]), QB = new THREE.Quaternion(), WEG = V(0, 0, 0), GR = V(0, 0, 0);
  const schulter = (s, out) => out.set(s * (o.schulter[0] - Math.abs(c.sh || 0) * 0.12), o.schulter[1] + (c.sh || 0), o.schulter[2] + (c.sv || 0)).applyMatrix4(BD), steckt = (p, q) => HG.set(0, 0, -4.4 * HK).applyQuaternion(q).add(p);
  const ICH = [-29, 0, -7];
  function stelleArm(a) {
    if (ich) { if (a.s === seite) SCH.copy(ich.von); else { a.p.set(0, -400, 0); SCH.set(0, -372, 0); } } else if (mood !== 'ichschlag') schulter(a.s, SCH); else if (a.s < 0) SCH.set(...ICH); else SCH.copy(a.p).x += 9;      // der eigene Arm beim High Five läuft unten rechts aus dem Bild
    a.hand.m.position.copy(a.p); a.hand.m.quaternion.copy(a.q);
    steckt(a.p, a.q);                                                // hier steckt die Hand im Ärmel
    DI.copy(HG).sub(SCH); let d = DI.length(); const k = Math.max(1, d / ((L1 + L2) * 0.985)), l1 = L1 * k, l2 = L2 * k; DI.divideScalar(d); d = Math.max(d, Math.abs(l1 - l2) + 0.5); if (ich) a.prall = Math.min(0.9, (k - 1) * 1.7);
    const e = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - e * e));
    PO.copy(a.pol).addScaledVector(DI, -a.pol.dot(DI)).normalize(); a.E.copy(SCH).addScaledVector(DI, e).addScaledVector(PO, h); a.stoff(SCH, a.E, HG, PO);
  }
  // Blickrichtung der Finger, dazu Richtung des Handrückens -> Drehung der Hand
  const MX = M4(), X3 = V(0, 0, 0), Y3 = V(0, 0, 0), Z3 = V(0, 0, 0);
  const dreh = (q, fx, fy, fz, ux, uy, uz) => { Z3.set(fx, fy, fz).normalize(); Y3.set(ux, uy, uz); X3.crossVectors(Y3, Z3).normalize(); Y3.crossVectors(Z3, X3); return q.setFromRotationMatrix(MX.makeBasis(X3, Y3, Z3)); };
  const ZP = V(0, 0, 0), ZQ = new THREE.Quaternion(), ZPOL = V(0, 0, 0); let anKoerper = false; const PQ = new THREE.Quaternion(); let ich = null;
  /* Was eine Pose sagt: Ort, Fingerrichtung, Handrücken, Ellbogen. tisch: im Raum; koerper: bewegt sich mit der Brust */
  const tisch = (p, f, r, e) => { ZP.set(...p); dreh(ZQ, ...f, ...r); ZPOL.set(...e); anKoerper = false; }, koerper = (p, f, r, e) => { tisch(p, f, r, e); anKoerper = true; };

  /* ---------- Federn: jede Figur hat ihre eigene Trägheit ---------- */
  const F = {}; let dt = 0, sofort = false;
  function feder(k, z, f, d) { const s = F[k] || (F[k] = { x: z, v: 0 }); if (sofort) { s.x = z; s.v = 0; return z; } const n = Math.max(1, Math.ceil(dt / 0.011)), h = dt / n; for (let i = 0; i < n; i++) { s.v += (f * f * (z - s.x) - 2 * d * f * s.v) * h; s.x += s.v * h; } return s.x; }
  const nah = (r) => (sofort ? 1 : 1 - Math.exp(-dt * r));

  /* Kleine Gesten in Ruhe (haende.js): alle paar Sekunden eine, nie zweimal dieselbe hintereinander */
  let probe = null;
  function ruhegeste(t) { const R = W.gesten; if (!R) return null; const G = window.__GESTE; if (G !== undefined) { if (!probe || probe.n !== G) probe = { n: G, t }; const g = R.liste[G], u = t - probe.t; return g && u < g.dauer ? { g, u, k: sanft(0, 0.5, u) * (1 - sanft(g.dauer - 0.5, g.dauer, u)) } : null; } probe = null;      // __GESTE: nur zum Ansehen (werkstatt/film)
    const P = R.alle, n = Math.floor(t / P), u = t - n * P; let i = Math.floor(zufall(n, 5) * R.liste.length); if (i === Math.floor(zufall(n - 1, 5) * R.liste.length)) i = (i + 1) % R.liste.length; const g = R.liste[i]; return u < g.dauer ? { g, u, k: sanft(0, 0.5, u) * (1 - sanft(g.dauer - 0.5, g.dauer, u)) } : null; }

  let mood = 'ruhig', stark = 1, seit = 0, zeit = 0, greif = null, greifSeit = 0, seite = -1, reck = 0; const um = { x: 0, y: 0, z: 0 }, STEIN = V(0, 0, 0), HIN = V(0, 0, 0), SP = V(0, 0, 0), Q = V(0, 0, 0), QUER = V(0, 0, 0);
  const lidTafel = {}; for (const m in LID) lidTafel[m] = (W.lid && W.lid[m]) || (o.lid && (m === 'ruhig' || m === 'winkt') ? o.lid : LID[m]);
  /* k: wie heftig, 1 ist normal. Schwächer heißt kleinere Bewegung aus Rumpf und Kopf */
  function setMood(m, k = 1) { if (!lidTafel[m]) return; if (m !== mood) { if (m === 'ruhig' && W.regie && W.regie[mood] && zeit - seit > 0.8) { nach = zeit; zwinkt = zeit + 0.06; } else nach = -9; seit = zeit; } stark = k; mood = m; const f = GES[m] || m; for (const k of MOODS) stimm[k].visible = k === f; }
  /* ---------- Regie (regie.js): Schlüsselposen, zwischen denen die Federn ziehen ---------- */
  let nach = -9, zwinkt = -9, R = null, TR = 0; const M_ = { sh: 0, sv: 0, oa: 0, ob: 0 }, SCHWER = { vy: 0, vx: 0, ob: 0 };
  const ab = (L, T) => { let e = null; if (L) for (const q of L) { if (q[0] > T + 1e-6) break; e = q; } return e; };      // der Eintrag, der gerade gilt
  const [vx_, vy_, vz_] = o.versatz ? [o.versatz[0], o.versatz[1], o.versatz[2]] : [1, 0, 0], koerperV = (p, f, r, e) => koerper([p[0] * vx_, p[1] + vy_, p[2] + vz_], f, r, e);
  /* ---------- Reden ----------
     Je Silbe geht der Mund auf, auf betonten nickt der Kopf und die Schultern gehen mit; bei einer Frage legt er sich schief. hand: was die Hände dazu tun */
  let rede = null, mundAuf = 0, sprechend = 0;
  function sprich(text, hand) {
    const L = []; let z = 0.28; for (const w of text.split(/\s+/)) { const n = (w.match(/[aeiouyäöü]+/gi) || [1]).length, laut = /!/.test(w) || w.replace(/[^\wäöüß]/gi, '').length > 6; for (let i = 0; i < n; i++) { L.push([z, i === 0 && (laut || L.length === 0) ? 1 : 0.62]); z += 0.135; } z += /[.!?…]$/.test(w) ? 0.26 : /,$/.test(w) ? 0.16 : 0.035; }
    rede = { von: zeit, L, ende: z, hand, frage: /\?$/.test(text), laut: /!$/.test(text) };
  }
  function redet(t, B) {
    const u = t - rede.von; mundAuf = 0; sprechend = 0; if (u > rede.ende + 0.9 || u < 0 || mood === 'ruhig' || greif) { rede = null; return; }
    let ton = 0; for (const [a, k] of rede.L) if (u > a && u < a + 0.15) mundAuf = Math.max(mundAuf, 0.95 * k * Math.sin((u - a) / 0.15 * Math.PI)); for (const [a, k] of rede.L) if (k === 1 && u > a - 0.08 && u < a + 0.3) ton = Math.max(ton, Math.sin((u - a + 0.08) / 0.38 * Math.PI));
    sprechend = sanft(0.1, 0.3, u) * (1 - sanft(rede.ende - 0.1, rede.ende + 0.15, u)); B.nx += 0.11 * ton - 0.03 * sprechend; B.y += 0.5 * ton; M_.sh += 0.6 * ton; if (rede.frage) { const q = sanft(rede.ende - 0.7, rede.ende - 0.1, u); B.nz += 0.18 * q; M_.sh += 0.8 * q; } else if (rede.laut) B.z += 1.4 * sanft(rede.ende - 0.5, rede.ende - 0.2, u);
  }
  /* Was die Hand laut Blatt gerade tut; vor dem ersten Eintrag holt sie aus der Ruhe heraus Schwung */
  function handlung(a) {
    if (rede && rede.hand && zeit - rede.von > 0.22 && zeit - rede.von < rede.ende + 0.35) { const z = c.T; c.T = zeit - rede.von - 0.22 - (a.s > 0 ? 0 : 0.06); const n = rede.hand(a.s, c, tisch, koerperV); c.T = z; return n; }
    const Th = max0(TR - (a.s > 0 ? R.v ?? 0.05 : 0)), e = ab(R.h, Th), t = c.T; let n;
    if (!e) { c.T = 0; n = (W.pose.ruhig)(a.s, c, tisch, koerper); ZP.x += a.s * 1.2; ZP.y += 1.6; ZP.z -= 2.2; n = 'greift'; }
    else { c.T = Th - e[0] + (e[2] || 0); n = typeof e[1] === 'function' ? e[1](a.s, c, tisch, koerperV) : (W.pose[e[1]] || W.pose.ruhig)(a.s, c, tisch, koerper); }
    c.T = t; return n;
  }
  const max0 = (x) => (x > 0 ? x : 0);
  /* Umschauen: wohin der Kopf vom normalen Sitz aus rückt, in cm (x zur Seite, y aufstehen, z übers Brett beugen) */
  function setUmsehen(x, y, z) { um.x = x; um.y = y; um.z = z; }
  /* Die Hand am Stein. g: { art: 'traegt' | 'schiebt' | 'lauert' | 'spannt' | 'schnippt', p: Mitte des Steins, hin: Richtung zur Brettmitte } in Weltkoordinaten, oder null */
  function setGreif(g) { if ((g && g.art) !== (greif && greif.art)) greifSeit = zeit; greif = g; }
  const c = { t: 0, T: 0, mood: 'ruhig', art: null, lang: 0, nah: 0, tief: 0, x: 0, seite: -1, ux: 0, uy: 0, uz: 0, vx: 0, schuss: 0 }, B = {}, VOR = {}, LEER = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, nx: 0, ny: 0, nz: 0, s: 1 }, spitzeR = {};

  /* Der Griff: Daumen auf der einen, Mittel- und Zeigefinger auf der anderen Seite um den Rand des Steins. Und die Feder: die Kuppe des Zeigefingers klemmt hinter dem Daumen. */
  let PACK = null;
  if (o.packt || (!G.hieb && !G.beide && fi === 3)) {      // packt: eine Hand mit richtigen Fingern, die auch dann zugreift, wenn sie später als Pranke schlägt
    const H = arme[0].hand, dt4 = H.dicke[4], g = HAND.greift = HAND.greift.map((q) => q.slice()), R = 1.6 / 0.92 / HK, w = G.neig[0] - 0.14, ob = V(0, Math.cos(w), Math.sin(-w)), vorn = V(0, -Math.sin(-w), Math.cos(w)), M = V(1.5, -3.9, 6.6), P = V(0, 0, 0);
    const rand = (win, r) => P.copy(M).addScaledVector(vorn, Math.cos(win) * (R + r)).addScaledVector(SP0.set(1, 0, 0), Math.sin(win) * (R + r)).addScaledVector(ob, 0.15); g[3] = H.loese(g[3], 3, rand(0.55, H.dicke[3] * 0.75)); g[2] = H.loese(g[2], 2, rand(-0.35, H.dicke[2] * 0.75)); g[4] = H.loese(g[4], 4, rand(2.75, dt4 * 0.75)); PACK = M;
    if (!G.hieb && !G.beide && fi === 3) for (const n of ['lauert', 'spannt']) { const h = HAND[n] = HAND[n].map((q) => q.slice()), a = H.endeVon(3, h[3], P), r = (H.dicke[3] + dt4) * (n === 'spannt' ? 0.74 : 0.95); P.y += Math.cos(a) * r; P.z += Math.sin(a) * r; P.x += 0.25; h[4] = H.loese(h[4], 4, P); }
  }

  /* ---------- Hand auf dem Fell der Katze ----------
     greif: { art: 'streichelt', p: Punkt auf dem Fell, n: aus dem Fell heraus, hin: Strichrichtung, druck, kraul, ab: Sekunden bis zum Aufsetzen, weg: zieht sich zurück } */
  const NN = V(0, 0, 0), VO = V(0, 0, 0), FL = V(0, 0, 0), KRUMM = [0, 0, 3.6];
  function amFell(a) {
    NN.copy(greif.n).applyQuaternion(PQ.setFromRotationMatrix(MX.extractRotation(gInv))).normalize(); HIN.copy(greif.hin).applyQuaternion(PQ).normalize(); schulter(a.s, SCH); if (ich) SCH.copy(ich.von).setX(ich.von.x + a.s * 4);
    if (ich) { VO.copy(SCH).sub(STEIN).setY(0).normalize(); const k = NN.dot(VO); if (k < 0) NN.addScaledVector(VO, -k * 0.7); else NN.addScaledVector(VO, 0.12); NN.y += 0.25; NN.normalize(); }      // hinter dem Kopf bleibt das eigene Handgelenk unten: Die Finger greifen herum, statt dass der Arm darüberragt
    VO.copy(STEIN).sub(SCH); VO.addScaledVector(NN, -VO.dot(NN)).normalize(); const quer = HIN.dot(VO), zug = greif.druck; VO.addScaledVector(HIN, 0.3 * Math.sign(quer || 1)).normalize();
    /* Beim Streichen zieht das Handgelenk vor, die Finger schleifen nach; beim Kraulen steht es höher */
    const kf = (greif.kopf || 0) * (ich ? 1 : 0.6), auf = 3.6 + 3.4 * kf + 1.2 * greif.kraul;      // wie weit vor dem Handgelenk sie aufliegt: auf dem Rücken mit der Handfläche, auf dem kleinen Kopf nur mit den Fingern, sonst läge sie über dem Gesicht
    const kipp = 0.05 + 0.22 * kf + 0.1 * quer * zug - 0.24 * greif.kraul * zug - (1 - zug) * 0.22; Q.copy(VO); VO.multiplyScalar(Math.cos(kipp)).addScaledVector(NN, Math.sin(kipp)); dreh(ZQ, VO.x, VO.y, VO.z, NN.x, NN.y, NN.z);
    /* Wie krumm der Rücken quer und längs zur Hand ist, damit sich die Finger darum legen */
    { const w = Q.dot(HIN) ** 2, R = Math.max(2, greif.rund || 5) / group.scale.x / HK; KRUMM[0] = (w + (1 - w) * 0.3) / (2 * R); KRUMM[1] = ((1 - w) + w * 0.3) / (2 * R); KRUMM[2] = auf; a.fl[3] = KRUMM; }
    /* Mit Druck sinkt sie ein wenig ein */
    const hoch = (1 - zug) * 2.4 + (W.ballen ?? 1.5) * HK - zug * (greif.tief ?? 0.6) / group.scale.x; ZP.copy(STEIN).addScaledVector(NN, hoch).sub(FL.set(0, 0, auf).multiplyScalar(HK).applyQuaternion(ZQ)); if (ich) ZPOL.set(a.s, -0.8, 0.1); else ZPOL.set(a.s, 0.35, -0.2);
    return [HAND.streichelt, 13, 15];
  }

  /* ---------- Hand am Stein ---------- */
  function amStein(a, t) {
    if (greif.art === 'streichelt') return amFell(a);
    const art = greif.art, lang = Math.min(0.6, zeit - greifSeit), sk = group.scale.x, zug = Math.max(-0.35, Math.min(0.35, c.vx * 0.012)), quer = G.beide ? a.s * G.beide : 0; let h, r, rf = G.rf || 14;
    ZPOL.set(a.s * (G.pol ? G.pol[0] : 1), G.pol ? G.pol[1] : 0.25, G.pol ? G.pol[2] : -0.35);
    if (art === 'schiebt' || art === 'traegt') {                     // von oben auf den Stein
      const tr = art === 'traegt', w = Math.atan2(STEIN.x - a.s * (G.von ?? 16), STEIN.z + 6); h = tr ? HAND.greift : HAND.zeigt; dreh(ZQ, Math.sin(w - zug) * 0.93, tr ? G.neig[0] - 0.14 : G.neig[0], Math.cos(w - zug) * 0.93, -zug * 0.6 + a.s * (G.kipp || 0), 1, 0);
      if (tr && PACK) { SP.copy(PACK).multiplyScalar(HK); SP.x *= -a.s; } else SP.copy(a.hand.spitze(h, 3, fi)); SP.applyQuaternion(ZQ); ZP.copy(STEIN).sub(SP); ZP.x += quer; if (!(tr && PACK)) ZP.y += 0.5 / sk + G.dick * HK; r = tr ? 22 : lang < 0.25 ? 14 : 40;
    } else {                                                         // hinter dem Stein, zielt zur Mitte
      const sp = art === 'spannt', sn = art === 'schnippt', auf = Math.min(1, lang / 0.32), e = auf * auf * (3 - 2 * auf); h = HAND[art]; QUER.set(HIN.z, 0, -HIN.x);
      if (G.hieb) {                                                  // Pranke, Pfote, Huf: die ganze Hand holt aus und schlägt
        const [zur, hoch, durch, kn] = G.hieb, sch = sn ? Math.min(1, lang / 0.09) : 0, neig = G.neig[1] + (sp ? kn * e : sn ? kn * (1 - 2.1 * sch) * Math.exp(-lang * 5) : 0);
        dreh(ZQ, HIN.x * 0.95, neig, HIN.z * 0.95, a.s * (G.kipp || 0), 1, 0); SP.copy(a.hand.spitze(HAND.lauert, 3, fi)).applyQuaternion(ZQ); ZP.copy(STEIN).sub(SP).addScaledVector(HIN, -(1.75 / sk + G.dick * HK)).addScaledVector(QUER, quer); ZP.y += G.hub || 0.4; r = 13;
        if (art === 'lauert') { W.lauert && W.lauert(c, ZP, HIN, a); } if (sp) { ZP.addScaledVector(HIN, -zur * e); ZP.y += hoch * e; r = 20; } if (sn) { ZP.addScaledVector(HIN, durch * sch * Math.exp(-Math.max(0, lang - 0.12) * 4)); ZP.y += Math.max(0, lang - 0.16) * 8; r = lang < 0.12 ? 48 : 12; rf = 60; }
      } else {                                                       // ein Finger schnellt vor
        dreh(ZQ, HIN.x * 0.95, sp ? G.neig[1] - 0.12 * auf : sn ? G.neig[1] + 0.06 + Math.max(0, lang - 0.12) * 0.9 : G.neig[1], HIN.z * 0.95, a.s * (G.kipp ?? -0.25), 1, 0); SP.copy(a.hand.spitze(HAND.lauert, 1, fi)).applyQuaternion(ZQ); ZP.copy(STEIN).sub(SP).addScaledVector(HIN, -(1.6 / sk + (G.dick + 0.4) * HK)); ZP.y += 0.75; r = 12;
        if (art === 'lauert') { const mm = W.lauert ? W.lauert(c, ZP, HIN, a) : 0; if (mm > 0.05) h = HAND.spannt; } if (sp) { ZP.addScaledVector(HIN, -2.1 * e); ZP.y += 0.5 * auf; r = 20; } if (sn) { rf = 90; ZP.addScaledVector(HIN, 1.3); ZP.y += Math.max(0, lang - 0.12) * 7; r = lang < 0.1 ? 45 : 14; }
      }
    }
    ZP.y = Math.max(ZP.y, 7.0 / sk * 0.92 + (G.dick + 0.2) * HK);    // nicht durchs Brett
    return [h, r, rf];
  }

  /* ---------- Finger ---------- */
  const DQ = new THREE.Quaternion(), LQ = new THREE.Quaternion(), DI2 = V(0, 0, 0), WEG2 = V(0, 0, 0), WEG2V = V(0, 0, 0), WEG3 = V(0, 0, 0);
  function fingerzug(a, h, da, liegt, fell, rf, t, T) {
    /* Schwung der Hand in ihrem eigenen Raum: die Finger bleiben ein wenig zurück */
    if (dt > 0) { LQ.copy(a.q).invert(); DI.copy(a.p).add(a.d).sub(a.vor).divideScalar(dt).clampLength(0, 90).applyQuaternion(LQ); a.lv.lerp(DI, nah(20)); } a.vor.copy(a.p).add(a.d);
    const zug = da && !fell ? 0.2 : 1, hebt = Math.max(-0.3, Math.min(0.34, a.lv.y * 0.0075)) * zug, seitlich = Math.max(-0.14, Math.min(0.14, a.lv.x * 0.0035)) * zug, still = FS.still * (da && !fell ? 0.3 : 1);
    /* Liegt die Hand in Ruhe auf dem Tisch, fängt sie ab und zu an zu spielen; jede Hand für sich, nie beide auf einmal */
    let sp = null, u = 0, st = 0; if (liegt && (mood === 'ruhig' || mood === 'zielt') && !(greif && c.lang < 1)) { const P = FS.pause / FS.tempo, k = t / P + (a.s > 0 ? 0.5 : 0), z = zufall(k, a.s + 3); u = (k % 1) * 2; if (z > 0.3 && u < 1 && u > 0) { sp = SPIEL[FS.spiel[Math.floor(zufall(k, a.s + 8) * FS.spiel.length)]]; st = u * P * 0.5 * FS.tempo; } }
    const M = !da && (a.spiel || (W.mienenspiel && W.mienenspiel[mood]) || MIENE[mood]), gu = c.geste ? c.geste.u : 0, art = da ? greif.art : '';
    const zu = (i, j) => {
      let q = still * (j ? Math.sin(t * (1.1 + 0.23 * i) + i * 1.7 + a.s) + 0.5 * Math.sin(t * 2.7 + i * 2.9 + j) : 0.5 * Math.sin(t * 0.9 + i * 2.1 + a.s));
      if (i < 4) q += j === 0 ? -a.s * -seitlich : j === 1 ? hebt : j === 2 ? hebt * 0.55 : hebt * 0.3;
      if (sp) q += FS.laut * sp(u, st, i, j); if (M) q += FS.laut * M(c, a.s, a.name, i, j, gu);
      if (fell) { const d = greif.druck, kr = greif.kraul * d; if (i < 4) { if (j === 0) q += (i - 1.5) * 0.05 * d; else q += (j === 1 ? 0.06 : 0.12) * d + kr * (j === 1 ? 0.1 + 0.2 * Math.sin(t * 12 - i * 1.2) : 0.38 + 0.34 * Math.sin(t * 12 - i * 1.2 - 0.7)) - (1 - d) * 0.08 * j; } else q += j ? 0.12 * kr * Math.sin(t * 12 + 1) : -0.1 * d; }
      else if (art && i !== fi && i !== 4) { if (art === 'lauert' && j) q += 0.07 * Math.sin(t * 3.4 - i * 1.1); else if (art === 'spannt' && j) q += 0.1 * Math.min(1, c.lang * 4); else if (art === 'schnippt') { const e = Math.exp(-c.lang * 7); q += j === 0 ? (i - 1.5) * 0.14 * e : -0.32 * e; } }
      else if (art === 'spannt' && i === fi && j) q += 0.025 * Math.sin(t * 61) * Math.min(1, c.lang * 3);
      return q;
    };
    /* Fläche unter den Fingern: der Tisch, oder das Fell */
    let F = null; if (liegt || fell) { const y = fell ? NN : DI.set(0, 1, 0); LQ.copy(a.q).invert(); a.fl[1] = (fell ? DI2.copy(a.p).sub(STEIN).dot(NN) + 0.35 : a.p.y - 0.15) / HK; a.n.copy(y).applyQuaternion(LQ); a.fl[2] = fell ? 0.9 * greif.druck * (1 - 0.5 * greif.kraul) : 0.85; if (!fell) a.fl[3] = null; F = a.fl; }
    a.hand.zieh(h, zu, rf, da && !fell ? 0.8 : FS.feder, dt, F);
  }

  /* ---------- Zwei Hände sind zwei Körper ----------
     Handfläche und jeder Finger sind Kapseln. Kommen sie sich zu nahe, weichen beide Hände aus, bis sie sich genau berühren: beim Klatschen, Reiben und Falten
     gleiten sie aneinander, statt sich zu durchdringen. */
  const KAP = arme.map(() => Array.from({ length: 19 }, () => ({ a: V(0, 0, 0), b: V(0, 0, 0), r: 0 }))), BALL = [[-1.9, 1.5], [0, 1.6], [1.9, 1.5]], P1 = V(0, 0, 0), P2 = V(0, 0, 0), P0 = V(0, 0, 0), REL = V(0, 0, 0), RN = V(0, 0, 0); let beruehrt = false;
  function kapseln(a, L) {
    const H = a.hand, k = H.HK, O = H.lage(); let n = 0; const set = (p, q, r) => { const e = L[n++]; e.a.copy(p).multiplyScalar(k).applyQuaternion(a.q).add(a.p); e.b.copy(q).multiplyScalar(k).applyQuaternion(a.q).add(a.p); e.r = r * k * 0.93; };
    for (const [x, r] of BALL) set(P1.set(x, 0, -0.6), P2.set(x * 1.15, 0, 5), r * (W.ballen ?? 1.5) / 1.5);
    for (let i = 0; i < 5; i++) if (H.dicke[i]) for (let j = 0; j < 3; j++) set(O[i][j], O[i][j + 1], H.dicke[i] * (j === 2 ? 0.9 : 1));
    if (a.E.lengthSq() > 1) { const e = L[n++]; steckt(a.p, a.q); e.b.copy(HG); e.a.copy(a.E).lerp(HG, 0.12); e.r = W.aermel ?? 1.75; } return n;      // der Unterarm, damit verschränkte Arme aufeinander liegen
  }
  function abstand(A, B, o) {                                        // kürzeste Strecke zwischen zwei Strecken; o: von B nach A
    const ux = A.b.x - A.a.x, uy = A.b.y - A.a.y, uz = A.b.z - A.a.z, vx = B.b.x - B.a.x, vy = B.b.y - B.a.y, vz = B.b.z - B.a.z, wx = A.a.x - B.a.x + REL.x, wy = A.a.y - B.a.y + REL.y, wz = A.a.z - B.a.z + REL.z;
    const aa = ux * ux + uy * uy + uz * uz, e = vx * vx + vy * vy + vz * vz, f = vx * wx + vy * wy + vz * wz, cc = ux * wx + uy * wy + uz * wz, b = ux * vx + uy * vy + uz * vz, D = aa * e - b * b; let p = D > 1e-6 ? Math.max(0, Math.min(1, (b * f - cc * e) / D)) : 0.5, q = (b * p + f) / e;
    if (q < 0) { q = 0; p = Math.max(0, Math.min(1, -cc / aa)); } else if (q > 1) { q = 1; p = Math.max(0, Math.min(1, (b - cc) / aa)); }
    return o.set(wx + ux * p - vx * q, wy + uy * p - vy * q, wz + uz * p - vz * q).length();
  }
  /* fest: die Hand am Stein bleibt, wo sie ist (-1, 1, 0: keine) */
  function trenne(fest) {
    const [A, B] = arme; A.teil = fest === A.s ? 0 : fest ? -1 : -0.5; B.teil = fest === B.s ? 0 : fest ? -1 : -0.5; let neu = false;
    if (sofort || !beruehrt && WEG3.lengthSq() < 1e-4) REL.set(0, 0, 0); else REL.copy(WEG3).multiplyScalar(Math.exp(-dt * 7));      // vom letzten Ausweichen aus weitersuchen: sonst springen die Hände zwischen zwei gleich guten Seiten hin und her
    if (P0.copy(A.p).sub(B.p).length() < 27 * HK) {
      const n = kapseln(A, KAP[0]), m = kapseln(B, KAP[1]); for (let k = 0; k < 6; k++) { let t0 = 0.015; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const X = KAP[0][i], Y = KAP[1][j], l = abstand(X, Y, P1), d = X.r + Y.r - l; if (d > t0) { t0 = d; if (l > 0.05) RN.copy(P1).divideScalar(l); else RN.set(-1, 0, 0); } } if (t0 <= 0.015) break; REL.addScaledVector(RN, t0); neu = true; }
    }
    if (neu && !beruehrt && dt > 0) { const v = Math.min(14, Math.abs(A.lv.y) * 0.12 + Math.abs(B.lv.y) * 0.12); if (v > 2.5) { A.hand.stoss(v); B.hand.stoss(v); } } beruehrt = neu;
    REL.clampLength(0, 16 * HK); WEG3.copy(REL);
    /* teil und s zusammen geben die Richtung: A (links) geht mit REL, B dagegen. Eine Feder ohne Nachschwingen, damit auch ein plötzliches Ausweichen fliesst. */
    if (sofort) { WEG2.copy(REL); WEG2V.set(0, 0, 0); return; }
    const n = Math.max(1, Math.ceil(dt / 0.006)), h = dt / n, f = 30; for (let i = 0; i < n; i++) { WEG2V.multiplyScalar(1 / (1 + 2 * f * h)).addScaledVector(DI.copy(REL).sub(WEG2), f * f * h / (1 + 2 * f * h)); WEG2.addScaledVector(WEG2V, h); }
  }

  const SCHUSS = { t: -9, art: null };
  function update(t, blick, jetzt) {                                 // t in Sekunden, blick: Punkt in Weltkoordinaten
    sofort = !!jetzt; dt = Math.min(0.05, Math.max(0, t - zeit)); zeit = t; const T = Math.max(0, t - seit), k = nah(9); let unruhig = T < 0.8 || !['ruhig', 'zielt'].includes(mood);
    group.updateWorldMatrix(true, false); gInv.copy(group.matrixWorld).invert();
    if (ich) seite = -1; if (greif) { STEIN.copy(greif.p).applyMatrix4(gInv); HIN.copy(greif.hin).normalize(); if (greif.art === 'traegt' && seite * STEIN.x > -9) { /* unterwegs bleibt der Stein in derselben Hand */ } else if (ich || (greif.art === 'streichelt' && zeit - greifSeit > 0.05 && t > greifSeit)) { /* eine Hand streichelt bis zum Schluss */ } else if (greif.art === 'streichelt') seite = STEIN.x > 0 ? 1 : -1; else if (STEIN.x > 5) seite = 1; else if (STEIN.x < -5) seite = -1; }
    if (greif && dt > 0) { const v = (STEIN.x - (c.sx ?? STEIN.x)) / dt; c.vx += (Math.max(-60, Math.min(60, v)) - c.vx) * nah(9); c.sx = STEIN.x; } else { c.vx = 0; c.sx = undefined; }
    const art = greif ? greif.art : null, zielend = art === 'lauert' || art === 'spannt' || art === 'schnippt', [ff, fd] = W.feder.leib, [kf, kd] = W.feder.kopf;
    Object.assign(c, { t, T, mood, art, lang: zeit - greifSeit, seite, nah: feder('nah', greif ? 1 : 0, 6, 1), tief: feder('tief', zielend ? 1 : 0, 5, 1), x: feder('sx', greif ? STEIN.x : 0, 6, 1), schuss: art === 'schnippt' ? Math.exp(-(zeit - greifSeit) * 5) : 0, holt: art === 'spannt' ? Math.min(1, (zeit - greifSeit) / 0.35) : 0 });
    c.ux = feder('ux', um.x, W.feder.um || 5, 0.9); c.uy = feder('uy', um.y, W.feder.um || 5, 0.9); c.uz = feder('uz', um.z, W.feder.um || 5, 0.9); if (Math.abs(um.x - c.ux) + Math.abs(um.y - c.uy) + Math.abs(um.z - c.uz) > 0.15) unruhig = true;

    c.geste = greif || mood !== 'ruhig' ? null : ruhegeste(t);
    /* Körper: erst sagt das Wesen, wohin es will, dann ziehen die Federn */
    Object.assign(B, LEER); W.leib(c, B); if (c.geste && c.geste.g.leib) { Object.assign(VOR, B); c.geste.g.leib(c, B, c.geste.u); for (const q in LEER) B[q] = VOR[q] + (B[q] - VOR[q]) * c.geste.k; } for (const q in M_) M_[q] = 0; R = (W.regie && !greif && W.regie[mood]) || null; const RG = !R && c.geste && c.geste.g.k ? c.geste.g : null; TR = R && R.rund && T > R.rund[1] ? R.rund[0] + (T - R.rund[0]) % (R.rund[1] - R.rund[0]) : T; let ruck = 1;
    if (W.mood[mood]) { Object.assign(VOR, B); const Tz = c.T; if (R && !FEST[mood]) c.T = Math.max(0, T - (R.k[1] ? R.k[1][0] : 0)); W.mood[mood](c, B); c.T = Tz; if (R) { const g = R.alt ?? 1; for (const q in LEER) B[q] = VOR[q] + (B[q] - VOR[q]) * g; }
      if (R) { const e = ab(R.k, TR), X = { ...B, ...M_ }; if (e) { for (const q in e[1]) X[q] += q === 's' ? e[1].s - 1 : e[1][q]; ruck = e[2] || 1; if (e !== R.war) { if (R.war && Math.abs((e[1].ny || 0) - (R.war[1].ny || 0)) > 0.3) zwinkt = zeit; R.war = e; } } if (R.w) R.w(c, X, TR); for (const q in LEER) B[q] = X[q]; for (const q in M_) M_[q] = X[q] * stark; }
      if (stark !== 1) for (const q in LEER) B[q] = VOR[q] + (B[q] - VOR[q]) * stark; }
    /* Ruhe ist nie still: das Gewicht wandert, die Brust hebt sich, ab und zu ein Seufzer; dazu Körper und Blick der kleinen Szenen (szenen.js) */
    let schautX = 0, schautY = 0; if (W.leben && !R && !zielend && !(greif && art === 'streichelt')) {
      const [weit, takt, tief, neugier] = W.leben, n = Math.floor(t / takt), u = t - n * takt, z = (i) => zufall(n + i, 21) * 2 - 1, k = sanft(0, Math.min(1.6, takt * 0.35), u), g = z(-1) + (z(0) - z(-1)) * k, h = zufall(n, 33) < 0.3 ? tief : 0, ruhe = c.geste ? 1 - 0.7 * c.geste.k : 1;
      B.x += 1.5 * weit * g * ruhe; B.rz -= 0.03 * weit * g * ruhe; B.nz += 0.05 * weit * g * ruhe; B.y -= 0.7 * weit * Math.sin(k * Math.PI) * ruhe; M_.sv += 0.35 * weit * g; M_.sh += 0.22 * Math.sin(t * 1.9 / Math.sqrt(takt / 5));
      if (h && !c.geste) { const q = glocke((u - 0.8) / 1.5), a = glocke((u - 2) / 1.6); if (u > 0.8 && u < 2.3) { M_.sh += 1.5 * h * q; B.s += 0.018 * h * q; B.nx -= 0.05 * h * q; } if (u > 2 && u < 3.6) { M_.sh -= 1.3 * h * a; B.y -= 1.1 * h * a; B.nx += 0.07 * h * a; } }
      if (!c.geste && !greif && mood === 'ruhig' && zufall(n, 41) < neugier && u > takt * 0.45 && u < takt * 0.45 + 0.7 + zufall(n, 43)) { schautX = (zufall(n, 44) < 0.5 ? -1 : 1) * (0.34 + 0.3 * zufall(n, 45)); schautY = 0.3 * zufall(n, 46) - 0.12; B.ny += schautX * 0.16; }
    }
    if (RG) { R = RG; TR = c.geste.u; const e = ab(RG.k, TR), X = { ...LEER, ...M_ }, q = c.geste.k; if (e) { for (const i in e[1]) X[i] += i === 's' ? e[1].s - 1 : e[1][i]; ruck = 1 + ((e[2] || 1) - 1) * q; } if (RG.w) RG.w(c, X, TR); for (const i in LEER) B[i] += (X[i] - LEER[i]) * q; for (const i in M_) M_[i] += (X[i] - M_[i]) * q; }
    if (rede) redet(t, B);
    /* Der Schuss: Atem anhalten und Augen schmal beim Spannen, ein Ruck, dann reckt sie sich und schaut dem Stein nach */
    if (art === 'schnippt' && SCHUSS.art !== art) SCHUSS.t = greifSeit; SCHUSS.art = art; const nachS = t - SCHUSS.t, eifer = W.eifer ?? 1, folgt = nachS < 1.25 && nachS >= 0 && (!mood || mood === 'ruhig' || mood === 'zielt') ? sanft(0.1, 0.3, nachS) * (1 - sanft(0.75, 1.25, nachS)) * eifer : 0;
    if (c.holt) { const q = c.holt * c.holt * eifer; B.y -= 0.7 * q; B.nx += 0.04 * q; B.s -= 0.015 * q; M_.sh += 1.3 * q; M_.oa += 0.25 * q; } if (folgt) { B.y += 1.9 * folgt; B.nx -= 0.1 * folgt; B.rx += 0.03 * folgt; B.s += 0.02 * folgt; M_.sh += 0.9 * folgt; M_.oa -= 0.35 * folgt; }
    { const n = glocke((t - nach) / 0.6); if (t - nach < 0.6) { B.y -= 1.7 * n; B.nx += 0.08 * n; B.s -= 0.02 * n; M_.sh -= 1.2 * n; } }      // nach dem großen Auftritt: ausatmen
    if (!R && (mood === 'jubelt' || mood === 'staunt') && T < 1 / ff) { B.y = -3.2; B.s = 0.94; B.nx += 0.12; }      // erst sammeln, dann hoch; Schwere brauchen länger
    if (greif && art === 'streichelt') { B.z += reck * 0.55; B.y += reck * 0.2; B.rx += reck * 0.0085; B.nx -= reck * 0.004; } else { B.z += reck * 0.62; B.rx += reck * (W.reck || 0.018); } const p = {}; for (const q of ['x', 'y', 'z', 'rx', 'ry', 'rz', 's']) p[q] = feder('b' + q, B[q], Math.min(26, ff * ruck), R ? fd * 0.8 : fd); for (const q of ['nx', 'ny', 'nz']) p[q] = feder('b' + q, B[q], Math.min(26, kf * (1 + (ruck - 1) * 0.8)), R ? kd * 0.8 : kd);
    c.sh = feder('bsh', M_.sh, ff * 1.5, 0.6); c.sv = feder('bsv', M_.sv, ff * 1.5, 0.6);
    /* Schwere: Der Kopf bleibt hinter dem Rumpf zurück und schwingt nach, der Körper streckt sich im Schwung und staucht sich beim Aufkommen */
    { const vy = F.by.v, vx = F.bx.v, a = dt > 0 ? (vy - SCHWER.vy) / dt : 0; SCHWER.vy = vy; const e = (x, g) => Math.max(-g, Math.min(g, x)); p.nx += feder('hx', e(vy * 0.0045 - F.brx.v * 0.05, 0.22), 13, 0.55); p.nz += feder('hz', e(vx * 0.005 - F.brz.v * 0.07, 0.2), 12, 0.5); p.s += feder('str', e(Math.abs(vy) * 0.0016 - Math.max(0, a) * 0.00005, 0.09), 15, 0.6); }
    const hub = W.hub ?? 4.5; if (p.y > hub) { const mehr = p.y - hub, y = 2.6 * (1 - Math.exp(-mehr / 2.6)); p.y = hub + y; p.s += (mehr - y) * 0.012; }      // höher reicht der Körper unter der Tischkante nicht, dann streckt er sich eben
    wurzel.position.set(p.x, p.y + (W.sitz || 0), p.z); const st = Math.max(0.7, Math.min(1.3, p.s)); wurzel.scale.set(1 / Math.sqrt(st), st, 1 / Math.sqrt(st));
    wirbel.forEach((b, i) => { const a = W.teilung[i]; b.rotation.set(p.rx * a, p.ry * a, p.rz * a); });
    let gx = 0, gy = -0.1, ex, ey; if (blick) { kopf.parent.updateWorldMatrix(true, false); Q.copy(blick); kopf.parent.worldToLocal(Q).sub(kopf.position); gx = Math.max(-0.7, Math.min(0.7, Math.atan2(Q.x, Q.z))); gy = Math.max(-0.6, Math.min(0.35, Math.atan2(Q.y - 1.7, Math.hypot(Q.x, Q.z)))); }
    const [bf, bd] = W.feder.blick || [9, 1]; gx += schautX; gy += schautY; if (R && R.b) { const e = ab(R.b, TR); if (e) { gx = Math.max(-0.8, Math.min(0.8, gx + e[1])); gy = Math.max(-0.7, Math.min(0.5, gy + e[2])); } }
    /* Die Augen springen zuerst, der Kopf kommt nach; bei weiten Sprüngen gehört ein Lidschlag dazu */
    if (Math.abs(gx - (F.ziel || 0)) > 0.32 && !sofort) zwinkt = zeit; F.ziel = gx; F.ex = (F.ex || 0) + (gx - (F.ex || 0)) * nah(26); F.ey = (F.ey || 0) + (gy - (F.ey || 0)) * nah(26); ex = F.ex; ey = F.ey; gx = feder('gx', gx, bf, bd); gy = feder('gy', gy, bf, bd); const [g1, g2] = W.dreht || [0.45, 0.35];
    let augeX = 0, augeY = 0; { const weich = (v, g, h) => { const q = Math.abs(v); return q <= g ? v : Math.sign(v) * (g + (h - g) * (1 - Math.exp((g - q) / (h - g)))); };      // so weit dreht sich kein Hals: gegen Ende immer schwerer
      const X = weich(p.nx - gy * g2 - p.rx * (W.gerade ?? 0.5), 0.34, 0.56), Y = weich(p.ny + p.ry + gx * g1, 0.42, 0.68) - p.ry, Z = p.nz - p.rz * 0.4, H = W.halsteilung; hals.forEach((b, i) => b.rotation.set(X * H[i], Y * H[i], Z * H[i])); const e = 1 - H.slice(0, hals.length).reduce((a, b) => a + b, 0); kopf.rotation.set(X * e, Y * e, Z * e); augeX = Math.max(-0.42, Math.min(0.42, ex - Y)); augeY = Math.max(-0.34, Math.min(0.3, ey + X)); }      // die Augen bleiben auf ihrem Ziel, auch wenn der Kopf nickt oder wackelt
    brust.updateWorldMatrix(true, false); BM.multiplyMatrices(gInv, brust.matrixWorld); BD.multiplyMatrices(BM, RUHE); QB.setFromRotationMatrix(MX.extractRotation(BD));

    /* Ohren und Schwänze: Ketten von Gelenken, die der Bewegung hinterherschwingen */
    for (const q of ketten) {
      const [f, d, traege] = W.feder[q.art] || [8, 0.5, 0.01]; q.g.updateWorldMatrix(true, false); WEG.setFromMatrixPosition(q.g.matrixWorld); if (!q.p || sofort) { q.p = WEG.clone(); q.v = V(0, 0, 0); q.z = q.kn.map(() => [0, 0, 0, 0]); }
      GR.copy(WEG).sub(q.p); q.p.copy(WEG); if (dt > 0) GR.divideScalar(dt); DI.copy(GR).sub(q.v); q.v.copy(GR); DI.clampLength(0, 40).applyQuaternion(PQ.setFromRotationMatrix(MX.extractRotation(q.g.matrixWorld)).invert());
      q.kn.forEach((b, i) => { const n = q.kn.length, z = W[q.art] ? W[q.art](c, q, i, n) : [0, 0]; if (q.art === 'ohr' && (M_.oa || M_.ob)) { z[0] -= M_.oa * 0.5; z[1] -= q.s * (M_.ob * 0.6 + M_.oa * 0.3); } const w = q.z[i], m = (i + 1) / n * traege * (R ? 1.7 : 1); if (sofort) { w[0] = z[0]; w[2] = z[1]; w[1] = w[3] = 0; } else { w[1] += -DI.z * m; w[3] += DI.x * m; const N = Math.max(1, Math.ceil(dt / 0.011)), h = dt / N; for (let j = 0; j < N; j++) { w[1] += (f * f * (z[0] - w[0]) - 2 * d * f * w[1]) * h; w[0] += w[1] * h; w[3] += (f * f * (z[1] - w[2]) - 2 * d * f * w[3]) * h; w[2] += w[3] * h; } } b.rotation.set(w[0], z[2] || 0, w[2]); });
    }
    if (W.eigen) W.eigen(c, o.teile, wirbel);

    const LR = R && ab(R.l, TR), L0 = LR ? [LR[1], LR[2]] : lidTafel[mood], L = c.holt || folgt ? [L0[0] + 0.16 * c.holt - 0.4 * folgt, L0[1] - 0.12 * c.holt + 0.3 * folgt] : L0, schief = LR ? LR[3] || 0 : 0, kl = nah(R ? 17 : 9), [bt, bl] = W.blinzelt || [4.3, 0.16], bz = (t + o.blinzel) % bt, zd = (t - zwinkt) / Math.max(0.13, bl * 0.9), zu = Math.max(L[1] < 0.12 || bz >= bl || (R && !RG) ? 0 : Math.sin(bz / bl * Math.PI), zd > 0 && zd < 1 && L[1] - L[0] > 0.3 ? Math.sin(zd * Math.PI) : 0), senkt = Math.max(-0.1, Math.min(0.2, -augeY * 0.45));      // schaut sie nach unten, senkt sich das Oberlid mit
    for (const a of augen) {
      const wink = (mood === 'zielt' || (ZWINKERT[mood] && T > 0.7 && T < 1.3)) && a.s === (W.zielauge ?? 1), ob = wink ? 0.16 : Math.min(L[0] + (L[0] < 0 ? senkt : 0) + Math.max(0, schief * a.s) * 1.1, Math.max(L[0], L[1])), u = wink ? 0.14 : L[1] - Math.max(0, schief * a.s) * 0.2; a.o += (ob - a.o) * kl; a.u += (u - a.u) * kl;
      a.oben.rotation.x = a.o + (a.u + 0.03 - a.o) * zu; a.unten.rotation.x = a.u; a.gl.visible = a.u - a.oben.rotation.x > 0.55; a.oben.zu.visible = a.u - a.oben.rotation.x < 0.12; // geschlossen: kräftiger Lidstrich, sonst wirkt das Auge leer
      a.ball.rotation.set(-augeY, augeX, 0);
    }
    if (o.mimik) { const e = R && ab(R.m, TR), g = e ? e[1] : GES[mood] || mood; o.mimik(R ? nah(12) : k, mood, g, t, T, e ? e[2] ?? 1 : 1, (R && R.mund ? R.mund(TR) : 0) + mundAuf, sprechend); }
    if (o.beiwerk) o.beiwerk(mood, T);
    const kraft = Math.max(0, feder('kraft', mood === 'bizeps' ? 1 + 0.35 * Math.sin(T * 5) : 0, 9, 0.6));

    let fehlt = 0; const [af, ad] = W.feder.arm;
    for (const a of arme) {
      const fell = !!greif && greif.art === 'streichelt', da = greif && ((G.beide && !fell) || a.s === seite); let h, r = 9, rf = 14; anKoerper = false; a.name = '';
      if (ich && !da) continue;
      if (da) { unruhig = true; [h, r, rf] = amStein(a, t); if (fell) r = 6 + 16 * sanft(0.1, 0.55, c.lang); }
      else { c.d = null; const rg = !greif && mood === 'ruhig' ? c.geste : null; a.spiel = null; a.name = (rg && rg.g.pose ? (a.spiel = rg.g.finger, rg.g.pose(a.s, c, tisch, koerper, rg.u)) : null) || (greif && W.stuetzt ? W.stuetzt(a.s, c, tisch, koerper) : R && (R.h || !RG) ? handlung(a) : (W.pose[mood] || W.pose.ruhig)(a.s, c, tisch, koerper)) || 'ruhe'; h = HAND[a.name]; if (anKoerper) { ZP.applyMatrix4(BD); ZQ.premultiply(QB); ZPOL.applyQuaternion(QB); } }
      const liegt = !da && !anKoerper && ZP.y < (W.auflage ?? 1.6) + 1.2 && !c.d;
      /* c.d: schnelle Zugabe (Klatschen, Zittern), die nicht durch die träge Feder geht, sonst träfen sich die Hände nie */
      if (!a.d) a.d = V(0, 0, 0); DI.set(0, 0, 0); if (!da && c.d) { DI.set(...c.d); if (anKoerper) DI.applyQuaternion(QB); DI.multiplyScalar(Math.min(1, T * 4)); } if (sofort) a.d.copy(DI); else a.d.lerp(DI, nah(!da && c.d ? 45 : 12));
      if (da && !ich) { schulter(a.s, SCH); steckt(ZP, ZQ); fehlt = Math.max(fehlt, HG.distanceTo(SCH) - (L1 + L2) * (fell ? 1.22 : 0.95)); }
      if (!a.v) { a.v = V(0, 0, 0); a.w = V(0, 0, 0); a.vor = V(0, 0, 0); a.lv = V(0, 0, 0); a.n = V(0, 0, 0); a.fl = [a.n, 0, 0, null]; }
      /* Springt das Ziel weit, holt die Hand in einem Bogen aus: nach außen und vorn, wenn es hinauf oder hinunter geht, sonst über oben */
      if (!a.zv) a.zv = V(0, 0, 0); else if (!da && !sofort && a.zv.distanceToSquared(ZP) > 45) { const dy = Math.abs(ZP.y - a.p.y), dx = Math.abs(ZP.x - a.p.x), g = af * 0.2; a.v.x += a.s * Math.min(26, dy) * g; a.v.z += Math.min(26, dy) * g * 0.7; a.v.y += Math.min(20, dx) * g * 0.7; } a.zv.copy(ZP);
      if (sofort) { a.p.copy(ZP); a.q.copy(ZQ); a.pol.copy(ZPOL); a.v.set(0, 0, 0); a.w.set(0, 0, 0); a.lv.set(0, 0, 0); a.vor.copy(a.p); a.hand.form(h, 1); }
      else {
        if (a.p.distanceToSquared(ZP) > 0.02) unruhig = true; const n = Math.max(1, Math.ceil(dt / 0.011)), hh = dt / n, af = W.feder.arm[0] * (R ? 1 + (ruck - 1) * 0.45 : 1);
        if (da) { if (!a.dran) a.dran = t; if (fell || !G.hieb || greif.art !== 'schnippt') r = Math.min(r, 5 + (t - a.dran) * 55); a.p.lerp(ZP, nah(r)); a.v.set(0, 0, 0); a.w.set(0, 0, 0); a.q.slerp(ZQ, nah(r)); }      // greift zu, statt an den Stein zu springen
        else {
          a.dran = 0; for (let i = 0; i < n; i++) { a.v.addScaledVector(a.v, -Math.min(0.9, 2 * ad * af * hh)).addScaledVector(DI.copy(ZP).sub(a.p), af * af * hh); a.p.addScaledVector(a.v, hh); }
          /* Auch das Handgelenk hat Schwung: es dreht ein wenig über das Ziel hinaus und pendelt sich ein */
          const wf = af * 1.15; for (let i = 0; i < n; i++) { DQ.copy(a.q).invert().premultiply(ZQ); if (DQ.w < 0) DQ.set(-DQ.x, -DQ.y, -DQ.z, -DQ.w); const l = Math.hypot(DQ.x, DQ.y, DQ.z), an = l > 1e-5 ? 2 * Math.atan2(l, DQ.w) / l : 0; a.w.multiplyScalar(Math.max(0, 1 - 1.36 * wf * hh)).addScaledVector(DI.set(DQ.x, DQ.y, DQ.z), an * wf * wf * hh); const m = a.w.length(); if (m > 1e-4) { DQ.setFromAxisAngle(DI.copy(a.w).divideScalar(m), m * hh); a.q.premultiply(DQ).normalize(); } }
        }
        a.pol.lerp(ZPOL, nah(8)); fingerzug(a, h, da, liegt, fell, da ? rf : Math.max(9, af * 1.2), t, T);
      }
      // unterwegs über Bande und Kranz heben, nicht hindurch
      if (!sofort && a.p.z > 15 && a.p.z < 36 && !fell) a.p.y = Math.max(a.p.y, 8.5 * sanft(15, 20, a.p.z) * (1 - sanft(32, 36, a.p.z)) * (da ? sanft(2.5, 4.5, a.p.distanceTo(ZP)) : 1)); if (a.p.z > 2 && !ich) a.p.y = Math.max(a.p.y, W.auflage ?? 1.6);
    }
    reck = Math.max(0, Math.min(greif && greif.art === 'streichelt' ? 46 : W.reckMax || 24, reck + (greif ? Math.max(-6, fehlt) * (sofort ? 1.2 : dt * 7) : -reck * nah(5)))); if (greif && fehlt < -1) reck = Math.max(0, reck);
    for (const a of arme) a.p.add(a.d); if (!ich) trenne(greif ? seite : 0);
    for (const a of arme) { a.prall = kraft; DI2.copy(a.p); a.p.addScaledVector(WEG2, a.s * a.teil); stelleArm(a); a.p.copy(DI2).sub(a.d); }
    tropfen.forEach((m, i) => {
      m.visible = false;
      if (mood === 'weint') { const u = (T * 1.1 + i * 0.17 + (i % 2) * 0.09) % 1, s = i % 2 ? 1 : -1, x = o.traene + 0.35 + u * 2.6, y = -0.8 - u * 11; m.visible = T > 0.25; m.position.set(s * x, y, flaeche(x, Math.max(-10, y)) + 0.7); m.scale.setScalar(1.1 + 0.45 * Math.sin(u * 3)); }
      else if ((mood === 'verlegen' || mood === 'bangt') && i === 0) { m.visible = true; m.position.set(-o.stirn[0], o.stirn[1] + 1.5 - Math.min(1, T * 0.5) * 3.5, gesicht(...o.stirn) + 1); m.scale.setScalar(1.15); }
    });
    return unruhig || c.nah > 0.01 && c.nah < 0.99;
  }
    setMood('ruhig'); update(0, null, true);
  /* Nur der eigene Arm, wie man ihn selbst sieht: von (im Raum der Figur) ist der Punkt, aus dem er kommt; null: wieder normal */
  function setIch(von) { ich = von ? { von } : null; if (von) { seite = -1; arme[0].p.copy(von); if (arme[0].v) arme[0].vor.copy(von); } }
  return { setMood, sprich, setGreif, setUmsehen, setIch, update, get mood() { return mood; } };
}
