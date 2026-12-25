/* Wer sich wie bewegt. Jede Figur hat ihre eigene Trägheit, ihre eigene Art zu sitzen, zu schauen, den Stein zu führen und sich zu freuen.
   Einheiten: cm und Radiant im Raum der Figur (Ursprung hintere Tischkante, +z zum Spieler, x aus Sicht des Spielers).
   feder: [Tempo, Dämpfung] für leib, kopf, arm, ohr, schwanz (dort drittens: wie stark sie der Bewegung nachhängen). Dämpfung unter 1 federt nach.
   teilung: wie sich eine Beugung auf die Wirbel verteilt; halsteilung ebenso auf den Hals, der Rest geht an den Kopf.
   sitz: so viel tiefer sitzt, wer sehr gross ist.
   leib(c, B): Haltung in jedem Augenblick; mood[..](c, B): dazu je Stimmung; pose[..](s, c, tisch, koerper): wo die Hand s (-1, 1) ist, Rückgabe: Haltung der Finger.
   griff: Hand am Stein. hieb: [ausholen, heben, durchziehen, Handgelenk] für Pranken, Pfoten und Hufe, sonst schnellt ein Finger vor. */
const { sin, cos, abs, exp, max, min, floor, PI } = Math;
const puls = (t, lang, dauer) => { const u = (t % lang) / dauer; return u < 1 ? sin(u * PI) : 0; };              // alle lang Sekunden ein Schwung
const ruck = (t, n) => { const z = sin(floor(t) * 127.1 + n * 311.7) * 43758.5; return (z - floor(z)) * 2 - 1; };      // Zufall, der einen Takt lang steht
const rampe = (a, b, x) => { const u = max(0, min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const patsch = (c, s, tempo, weit) => { c.d = [s * weit * abs(sin(c.T * tempo)), 0, 0]; };                      // Hände auseinander und wieder aneinander
const leer = [0, 0, 0, 0], reihe = (q, d = leer) => [q, q, q, q, d];

export const WESEN = {
  /* Bruno: viel Masse, wenig Eile. Alles beginnt langsam in den Schultern und schwingt lange nach. */
  baer: {
    feder: { leib: [3.6, 0.85], kopf: [4.5, 0.8], arm: [5.5, 0.85], blick: [3.6, 1], ohr: [14, 0.35, 0.004], um: 3 }, teilung: [0.25, 0.35, 0.4], halsteilung: [0.45], gerade: 0.7, dreht: [0.6, 0.4], zielauge: 1, blinzelt: [6.5, 0.42], auflage: 3.2,
    haltung: { ruhe: reihe([0, 0.12, 0.25, 0.2]), offen: [[-0.2, -0.05, 0.05, 0], [-0.07, -0.08, 0.05, 0], [0.07, -0.08, 0.05, 0], [0.2, -0.05, 0.05, 0], leer], flach: reihe([0, 0, 0.05, 0]), faust: reihe([0, 0.9, 0.9, 0.5]), zeigt: reihe([0, 0.35, 0.3, 0.2]), greift: reihe([0, 0.55, 0.5, 0.3]), lauert: reihe([0, 0.5, 0.55, 0.35]), spannt: reihe([0, 0.75, 0.8, 0.5]), schnippt: reihe([0, 0.1, 0.1, 0]) },
    griff: { finger: 1, dick: 1.6, neig: [-0.5, -0.42], von: 20, hieb: [5.5, 3.2, 4.5, 0.5], pol: [1, 0.55, -0.2], hub: 0.6 },
    leib(c, B) {
      const a = sin(c.t * 0.95); B.s = 1 + 0.008 * a; B.y = 0.3 * a; B.rz = 0.022 * sin(c.t * 0.42); B.x = 0.6 * sin(c.t * 0.42); B.rx = 0.05 + (0.26 + 0.12 * c.tief) * c.nah; B.x += c.x * (0.26 + 0.1 * c.tief) * c.nah; B.ry = (-c.seite * 0.12 + c.x * 0.006) * c.nah; B.z = 3 * c.nah; B.y -= 2 * c.tief; B.nx = -0.14 * c.tief; B.nz = -c.seite * 0.1 * c.tief;
      B.ry += c.seite * 0.2 * c.holt - c.seite * 0.24 * c.schuss; B.rx += 0.08 * c.schuss;                         // beim Hieb geht der ganze Oberkörper mit
      B.x += c.ux * 0.75; B.rz -= c.ux * 0.012; B.y += c.uy * 0.9; B.rx += c.uz * 0.018; B.z += c.uz * 0.35; B.ny = c.ux * 0.012;
      const sch = c.nah < 0.1 && c.mood === 'ruhig' ? puls(c.t, 13, 1.5) : 0; B.nz += 0.08 * sch * sin(c.t * 15); B.ny += 0.1 * sch * sin(c.t * 15 + 1);      // ab und zu schüttelt er sich
    },
    mood: {
      schade(c, B) { B.ny += 0.24 * sin(c.T * 3) * exp(-c.T * 0.25); B.nx += 0.2; B.y -= 1.6; B.rx += 0.06; },
      jubelt(c, B) { const w = sin(c.T * 4.2); B.rz += 0.13 * w; B.x += 2.4 * w; B.y += 2.2 * abs(cos(c.T * 4.2)); B.rx -= 0.14; B.nx -= 0.34; },
      autsch(c, B) { B.rx += 0.2; B.nx += 0.28; B.nz += 0.1; B.y -= 2; },
      winkt(c, B) { B.rz += 0.06; B.nz -= 0.14; },
      klatscht(c, B) { B.rx += 0.05 + 0.05 * abs(sin(c.T * 4.5)); B.nx -= 0.08; },
      staunt(c, B) { B.rx -= 0.2; B.y += 2.5; B.z -= 4; B.nx -= 0.05; },
      verlegen(c, B) { B.rz -= 0.09; B.nz += 0.2; B.nx += 0.16; B.ny -= 0.25; },
      weint(c, B) { B.rx += 0.22; B.nx += 0.3; B.y += -2.5 + 0.8 * sin(c.T * 6.5); }
    },
    stuetzt: (s, c, T) => { T([s * 22, 3.6, 8], [-s * 0.7, -0.05, 0.7], [0, 1, 0], [s, 0.4, -0.2]); return 'flach'; },      // die andere Pranke trägt das Gewicht
    pose: {
      schade: (s, c, T) => { T([s * 17, 3.6, 12], [-s * 0.5, -0.04, 0.8], [0, 1, 0], [s, 0.05, -0.3]); return 'faust'; },
      ruhig: (s, c, T, K) => { const k = s > 0 ? puls(c.t + 4, 11, 3.4) : 0; if (k > 0.05) { K([10 + 1.5 * sin(c.t * 9), 9 + 2.4 * sin(c.t * 9), 9], [-0.8, -0.2, -0.3], [0.3, 0.1, 1], [1, 0.1, -0.3]); return 'greift'; } T([s * 15, 3.6, 10], [-s * 0.75, -0.04, 0.6], [0, 1, 0], [s, 0.15, -0.3]); return 'ruhe'; },      // kratzt sich zwischendurch den Bauch
      jubelt: (s, c, T, K) => { K([s * (31 + 2 * sin(c.T * 8.4)), 52, -2], [s * 0.35, 1, 0.15], [0, 0.1, -1], [s, -0.5, -0.2]); return 'offen'; },
      autsch: (s, c, T, K) => { if (s < 0) { T([-17, 3.6, 10], [0.7, 0, 0.6], [0, 1, 0], [-1, 0.2, -0.3]); return 'flach'; } K([5, 45, 16], [-0.75, 0.6, -0.25], [0.3, 0.3, 1], [1, -0.4, 0.3]); return 'flach'; },      // Pranke vors Gesicht
      winkt: (s, c, T, K) => { if (s > 0) return WESEN.baer.pose.ruhig(s, { t: 0 }, T, K); const w = sin(c.T * 5.2) * 0.42; K([-33 + w * 7, 37, 5], [w - 0.1, 1, 0.15], [0, 0.1, -1], [-1, -0.7, 0]); return 'offen'; },
      klatscht: (s, c, T, K) => { patsch(c, s, 4.5, 15); K([s * 3.2, 23, 17], [-s * 0.1, 0.55, 0.8], [s, 0, 0], [s, -0.3, -0.2]); return 'flach'; },
      staunt: (s, c, T, K) => { K([s * 11, 17, 12], [-s * 0.8, 0.45, 0], [0, 0.1, 1], [s, 0, -0.3]); return 'offen'; },      // hält sich den Bauch
      verlegen: (s, c, T, K) => { if (s < 0) return WESEN.baer.pose.autsch(-1, c, T, K); K([19, 47 + 1.4 * sin(c.T * 6), -13], [-0.8, 0.5, -0.1], [0.5, 0.5, -0.6], [1, 0.2, 0.2]); return 'greift'; },
      weint: (s, c, T, K) => { const auf = rampe(1.1, 1.5, c.T) * (1 - rampe(2.2, 2.6, c.T)); K([s * (8 + 5 * auf), 43 + 0.8 * sin(c.T * 6.5) - 15 * auf, 15 + 2 * auf], [-s * 0.6, 0.75, -0.2], [s * 0.25, 0.25, 1], [s, -0.5, 0.2]); return 'faust'; }
    },
    lauert: (c, P, H) => { P.addScaledVector(H, -0.5 * max(0, sin(c.t * 1.3)) ** 4); },
    ohr: (c, q, i) => { const h = { autsch: 0.4, schade: 0.4, weint: 0.7, verlegen: 0.5, staunt: -0.25, zielt: -0.1 }[c.mood] || 0, z = puls(c.t + (q.s > 0 ? 0 : 3.1), 7.3, 0.4); return [-h * 0.5 + 0.25 * z, -q.s * (h * 0.5 + 0.15 * z)]; }
  },

  /* Hanni: leicht und schreckhaft. Schaut in kleinen Rucken, hüpft statt zu rutschen, schiebt mit beiden Pfötchen. */
  hase: {
    feder: { leib: [13, 0.55], kopf: [16, 0.6], arm: [17, 0.6], blick: [18, 0.85], ohr: [11, 0.26, 0.012], um: 9 }, teilung: [0.45, 0.55], halsteilung: [0.4], gerade: 0.85, dreht: [0.7, 0.5], zielauge: 0, blinzelt: [3.1, 0.11], reck: 0.03, auflage: 1.3,
    haltung: { ruhe: reihe([0, 0.35, 0.5, 0.35]), offen: reihe([0, -0.05, 0, 0]), flach: reihe([0, 0, 0.05, 0]), faust: reihe([0, 0.8, 0.9, 0.5]), zeigt: reihe([0, 0.3, 0.25, 0.1]), greift: reihe([0, 0.4, 0.4, 0.2]), lauert: reihe([0, 0.2, 0.2, 0.1]), spannt: reihe([0, 0.35, 0.3, 0.2]), schnippt: reihe([0, -0.1, 0, 0]) },
    griff: { dick: 1.4, neig: [-0.6, -0.3], von: 6, hieb: [3.6, 1.6, 3.4, 0.45], beide: 2.3, pol: [1, -0.1, -0.3], hub: 0.3 },
    leib(c, B) {
      const u = c.t * 0.75, sch = c.nah < 0.3 ? 1 : 0.15, hops = abs(sin(c.x * 0.42)) * min(1, abs(c.vx) * 0.06) * 3.2; B.y = 0.18 * sin(c.t * 5.2) * (1 - c.tief) + hops; B.s = 1 + 0.006 * sin(c.t * 5.2);
      B.ny = 0.34 * ruck(u, 1) * sch; B.nz = 0.13 * ruck(u * 0.7, 2) * sch; B.nx = 0.1 * ruck(u, 3) * sch;                           // der Kopf springt von Punkt zu Punkt
      B.x += c.x * 0.8 * c.nah; B.z += 5 * c.nah; B.rx += 0.3 * c.nah; B.y -= 3.4 * c.tief; B.rx += 0.12 * c.tief; B.rz += 0.07 * sin(c.t * 15) * c.tief * (0.4 + 0.6 * max(0, sin(c.t * 1.7))); B.x += 0.35 * sin(c.t * 15) * c.tief;      // wackelt vor dem Sprung mit dem Po
      B.z += -3 * c.holt + 6 * c.schuss; B.y += 4 * c.schuss; B.s += -0.08 * c.holt + 0.1 * c.schuss;
      B.x += c.ux * 0.95; B.rz -= c.ux * 0.02; B.y += c.uy * 1.2 + abs(sin(c.ux * 0.9)) * 1.2; B.s += max(0, c.uy) * 0.008; B.z += c.uz * 0.7; B.rx += c.uz * 0.025;      // macht Männchen, um mehr zu sehen
    },
    mood: {
      schade(c, B) { B.y -= 2.5; B.nx += 0.16; B.ny *= 0.2; B.nz += 0.12 * sin(c.T * 2.5); },
      jubelt(c, B) { const h = abs(sin(c.T * 6.2)); B.y += 8 * h; B.s += 0.17 * (h - 0.5); B.ry += 0.35 * sin(c.T * 6.2); B.nx -= 0.12; },
      autsch(c, B) { B.y -= 6; B.s -= 0.12; B.rx += 0.2; B.nx += 0.1; B.x += 0.3 * sin(c.T * 38) * exp(-c.T); },
      winkt(c, B) { B.y += 3 + 1.6 * abs(sin(c.T * 9)); B.nz += 0.16 * sin(c.T * 4.5); B.ny *= 0.2; },
      klatscht(c, B) { B.y += 1.2 * abs(sin(c.T * 8)); B.nz += 0.08 * sin(c.T * 8); },
      staunt(c, B) { B.y += 6; B.s += 0.08; B.ny *= 0.1; B.nx -= 0.1; },
      verlegen(c, B) { B.ry += 0.4; B.ny -= 0.5; B.nz += 0.2; B.nx += 0.15; B.y -= 1.5; B.rz += 0.05 * sin(c.T * 3); },
      weint(c, B) { B.y += -3 + 1.6 * max(0, sin(c.T * 11)); B.nx += 0.2; B.ny *= 0.2; }
    },
    pose: {
      schade: (s, c, T, K) => { K([s * 3.2, 14, 7.5], [-s * 0.45, 0.6, 0.3], [s * 0.2, -0.1, 1], [s, -0.6, 0]); return 'faust'; },
      ruhig: (s, c, T, K) => { const z = 0.5 * sin(c.t * 5.2 + s); K([s * 4.4, 10.4 + z * 0.5, 4.6], [-s * 0.25, -0.75, 0.55], [0, 0.5, 0.8], [s, -0.5, -0.2]); return 'ruhe'; },      // Pfötchen vor der Brust
      jubelt: (s, c, T, K) => { K([s * (16 + 3 * sin(c.T * 12.4)), 32, -1], [s * 0.4, 1, 0.1], [0, 0.1, -1], [s, -0.6, 0]); return 'offen'; },
      autsch: (s, c, T, K) => { K([s * 10.6, 26, 3], [-s * 0.3, 1, -0.1], [s, 0.2, 0.2], [s, -0.6, 0.2]); return 'flach'; },
      winkt: (s, c, T, K) => { const w = sin(c.T * 17 + s); K([s * (13 + w * 2.4), 27, 5], [s * (0.2 + 0.3 * w), 1, 0.2], [0, 0.1, -1], [s, -0.7, 0]); return 'offen'; },      // winkt mit beiden
      klatscht: (s, c, T, K) => { patsch(c, s, 11, 4.6); K([s * 1.5, 14.6, 10.5], [-s * 0.1, 0.8, 0.5], [s, 0, 0], [s, -0.6, -0.2]); return 'flach'; },
      staunt: (s, c, T, K) => { c.d = [0, 0.35 * sin(c.T * 21), 0]; K([s * 3.4, 17.2, 13.4], [-s * 0.35, 0.9, -0.1], [s * 0.3, 0.1, 1], [s, -0.7, 0.1]); return 'ruhe'; },      // Pfoten vor den Mund
      verlegen: (s, c, T, K) => { if (s > 0) { K([1.8, 27 + 1.2 * sin(c.T * 5), 12.5], [-0.55, 0.8, 0.05], [0.3, 0, 0.9], [1, -0.4, 0.2]); return 'faust'; } K([-4, 12, 5], [0.4, -0.6, 0.5], [0, 0.5, 0.8], [-1, -0.5, 0]); return 'ruhe'; },      // zieht sich ein Ohr herunter
      weint: (s, c, T, K) => { K([s * (6.4 + 0.8 * sin(c.T * 13 + s)), 26.5, 9], [-s * 0.6, 0.8, -0.1], [s * 0.4, 0.2, 0.9], [s, -0.7, 0.2]); return 'faust'; }
    },
    lauert: (c, P, H, a) => { P.y += 0.35 * max(0, sin(c.t * 9 + a.s * 1.6)) * (sin(c.t * 1.7) > 0.4 ? 1 : 0); },      // trippelt
    /* Löffel: vier Gelenke. Einer steht, einer knickt; bei Schreck stehen beide, bei Kummer hängen beide übers Gesicht. */
    ohr: (c, q, i) => {
      const s = q.s, m = c.mood, links = s < 0, r = ruck(c.t * 0.9 + (links ? 0.5 : 0), 5 + s), knick = links ? [0, 0.04, 0.05, 0.05] : [0.1, 0.2, 1.0, 0.75], z = -s * knick[i] + 0.12 * r * (i < 2 ? 1 : 0.3);
      if (m === 'staunt') return [0.02, -s * 0.02]; if (m === 'autsch') return [[0.5, 0.5, 0.6, 0.4][i], -s * [0.7, 0.5, 0.3, 0.1][i]]; if (m === 'weint' || m === 'schade') return [[0.3, 0.3, 0.3, 0.2][i], -s * [0.9, 0.7, 0.5, 0.3][i]];
      if (m === 'verlegen' && s > 0) return [[0.7, 0.6, 0.6, 0.4][i], -[0.2, 0.2, 0.1, 0][i]]; if (m === 'jubelt') return [-0.05, -s * 0.12 + 0.2 * sin(c.T * 12.4 - i) * s]; if (m === 'winkt') return [0, z + 0.25 * sin(c.T * 9 - i * 0.7) * s];
      return [-[0.95, 0.4, 0.2, 0.1][i] * c.tief, z * (1 - 0.7 * c.tief) - s * 0.12 * c.tief];                                       // beim Zielen angelegt
    },
    eigen(c, T) { if (T.nase) { const k = 1 + 0.16 * sin(c.t * 26) * (sin(c.t * 1.9) > 0 ? 1 : 0.2); T.nase.scale.set(1.5 * k, 1.2 / k, 1.0); } }      // die Nase mümmelt
  },

  /* Fips: flink und verschlagen. Duckt sich, legt den Kopf schief, täuscht an, und der Schwanz verrät ihn. */
  fuchs: {
    feder: { leib: [8.5, 0.7], kopf: [11, 0.75], arm: [12, 0.75], blick: [13, 0.95], ohr: [15, 0.4, 0.006], schwanz: [4.2, 0.35, 0.02], um: 7 }, teilung: [0.15, 0.25, 0.3, 0.3], halsteilung: [0.5], gerade: 0.75, dreht: [0.55, 0.4], zielauge: 1, blinzelt: [3.7, 0.13], auflage: 1.5,
    griff: { dick: 0.85, neig: [-0.36, -0.3], kipp: -0.35, von: 13 },
    leib(c, B) {
      const s = sin(c.t * 0.8), kipp = 0.13 * ruck(c.t * 0.38, 9); B.y = 0.2 * sin(c.t * 2.1); B.x = 1.0 * s; B.rz = -0.045 * s; B.nz = 0.06 * s + kipp * (1 - c.nah); B.ny = 0.16 * ruck(c.t * 0.5, 4) * (1 - c.nah); B.rx = 0.08;      // windet sich, nie ganz still
      B.x += c.x * 0.42 * c.nah; B.z = 5 * c.nah; B.rx += (0.3 + 0.24 * c.tief) * c.nah; B.y -= 5 * c.tief; B.ry = -c.seite * 0.24 * c.nah; B.rz += c.seite * 0.1 * c.tief; B.nz -= c.seite * 0.2 * c.tief; B.nx = -0.06 * c.tief;      // schleicht sich an, Schulter voran
      B.x += c.tief * 0.9 * sin(c.t * 3.1) * (1 - c.holt); B.z += 2.5 * c.schuss; B.y += 1.5 * c.schuss;
      B.x += c.ux * 0.8; B.rz -= c.ux * 0.02; B.ry += c.ux * 0.012; B.y += c.uy * 1.2; B.rx += c.uz * 0.024; B.z += c.uz * 0.45;
    },
    mood: {
      schade(c, B) { B.nz += 0.2; B.nx += 0.1; B.y -= 2; B.rx += 0.06; },
      jubelt(c, B) { const w = sin(c.T * 9); B.rz += 0.12 * w; B.y += 3 + 1.8 * abs(w); B.ry += 0.3 * w; B.nx -= 0.12; },
      autsch(c, B) { B.y -= 4; B.rx += 0.16; B.nx += 0.1; B.nz += 0.12; },
      winkt(c, B) { B.rz -= 0.06; B.nz -= 0.16; B.nx -= 0.05; },
      klatscht(c, B) { B.ry += 0.28; B.ny -= 0.2; B.y += 0.6 * abs(sin(c.T * 11)); },
      staunt(c, B) { B.z -= 5; B.rx -= 0.24; B.y += 3; B.nx += 0.12; },
      verlegen(c, B) { B.ry -= 0.34; B.ny -= 0.35; B.nz += 0.14; B.y -= 1.5; B.nx += 0.06; },
      weint(c, B) { B.rx += 0.2; B.nx += 0.2; B.y -= 3 + 0.5 * sin(c.T * 8); }
    },
    stuetzt: (s, c, T) => { T([s * 13 + c.x * 0.3, 1.7, 13], [-s * 0.5, -0.05, 0.8], [0, 1, 0], [s, 0.35, -0.3]); return 'ruhe'; },
    pose: {
      schade: (s, c, T, K) => { if (s < 0) { T([-9, 1.6, 12], [0.7, 0, 0.7], [0, 1, 0], [-1, 0, -0.3]); return 'ruhe'; } K([9, 32, 9], [-0.4, 0.9, 0], [0.7, 0, 0.7], [1, -0.7, 0.1]); return 'greift'; },
      ruhig: (s, c, T, K) => { const k = puls(c.t + 5, 9, 3); if (k > 0.1) { const w = sin(c.t * 11) * s; K([s * 1.5, 17 + w * 1.2, 11 + w], [-s * 0.45, 0.55, 0.6], [s, 0.2, 0], [s, -0.3, -0.2]); return 'flach'; } T([s * 9 + (s > 0 ? 2 : 0), 1.6, s > 0 ? 14 : 10], [-s * 0.75, -0.05, 0.6], [0, 1, 0], [s, -0.1, -0.3]); return 'ruhe'; },      // reibt sich ab und zu die Pfoten
      jubelt: (s, c, T, K) => { const w = sin(c.T * 9) * s; K([s * 17, 36 + 8 * w, 5], [-s * 0.25, 1, 0.1], [s * 0.4, 0, -0.9], [s, -0.8, 0]); return 'faust'; },      // abwechselnd die Fäuste hoch
      autsch: (s, c, T, K) => { K([s * 10.5, 49, -2], [-s * 0.4, 0.75, -0.35], [s * 0.7, 0.4, 0.4], [s, -0.2, 0.2]); return 'greift'; },      // zieht sich die Ohren herunter
      winkt: (s, c, T, K) => { if (s < 0) { const w = rampe(0.25, 0.6, (c.T * 0.9) % 1.5) * (1 - rampe(1.0, 1.4, (c.T * 0.9) % 1.5)); K([-13 - 9 * w, 48 - 2 * w, 7 + 7 * w], [0.45 - 0.6 * w, 0.95, 0.1], [-0.5, 0.1, 0.8 - 1.2 * w], [-1, -0.5, 0]); return 'flach'; } return WESEN.fuchs.pose.ruhig(s, { t: 0 }, T, K); },      // grüsst mit zwei Fingern von der Stirn
      klatscht: (s, c, T, K) => { patsch(c, s, 8.5, 6.5); K([-13 + s * 1.2, 27, 12], [-s * 0.1, 0.9, 0.3], [s, 0, 0], [s, -0.6, -0.2]); return 'flach'; },
      staunt: (s, c, T, K) => { c.d = [0.4 * sin(c.T * 24 + s) * exp(-c.T), 0, 0]; K([s * 15, 32, 9], [s * 0.2, 1, -0.05], [0, 0.05, -1], [s, -0.7, 0]); return 'offen'; },
      verlegen: (s, c, T, K) => { if (s > 0) { K([4 + sin(c.T * 4), 27.5, 6 + 1.2 * sin(c.T * 4)], [-0.85, 0.25, 0.1], [0.2, 0.4, 0.9], [1, -0.4, 0]); return 'zeigt'; } T([-10, 1.6, 11], [0.8, 0, 0.6], [0, 1, 0], [-1, 0, -0.3]); return 'ruhe'; },      // zupft am Schal
      weint: (s, c, T, K) => { const auf = rampe(1.2, 1.45, c.T) * (1 - rampe(2.3, 2.6, c.T)); K([s * (6.4 + 3 * auf), 38 + 0.6 * sin(c.T * 8) - 10 * auf, 14.5], [-s * 0.7, 0.6, -0.35], [s * 0.4, 0.4, 0.8], [s, -0.6, 0.2]); return 'flach'; }
    },
    lauert: (c, P, H) => { const u = (c.t * 0.8) % 1, m = u > 0.55 && u < 0.63 || u > 0.7 && u < 0.78 ? 1 : 0; P.addScaledVector(H, -0.7 * m); return m; },      // zweimal kurz angetäuscht
    ohr: (c, q, i) => { const m = c.mood, h = { autsch: 0.8, schade: 0.6, weint: 0.9, verlegen: 0.5, staunt: -0.2, jubelt: -0.1 }[m] || 0, z = 0.35 * max(0, ruck(c.t * 1.3 + q.s * 0.25, 7 + q.s) - 0.6); return [-h * 0.35 - 0.3 * c.tief, -q.s * (h * 0.7 + z + 0.1 * c.tief)]; },
    schwanz: (c, q, i, n) => { const v = c.mood === 'jubelt' ? 9 : c.tief > 0.3 ? 5 : 1.7, a = c.mood === 'jubelt' ? 0.16 : 0.05 + 0.06 * c.tief, h = { autsch: 0.3, schade: 0.2, weint: 0.34, verlegen: 0.22, staunt: -0.12 }[c.mood] || 0; return [0.03 * sin(c.t * v * 0.7 - i), a * sin(c.t * v - i * 0.7) * (0.4 + i / n) - h * (i < 3 ? 0.6 : 0.2)]; }
  },

  /* Minka: Haltung über alles. Fliessend, sparsam, beleidigt; schlägt aus dem Stand zu. */
  katze: {
    feder: { leib: [4.6, 1], kopf: [5.5, 1], arm: [7, 0.95], blick: [6, 1], ohr: [18, 0.5, 0.003], schwanz: [5, 0.7, 0.012], um: 4 }, teilung: [0.2, 0.3, 0.5], halsteilung: [0.35, 0.3], gerade: 0.9, dreht: [0.7, 0.45], zielauge: 0, blinzelt: [7.5, 0.7], auflage: 1.5,
    lid: { zielt: [-0.6, 0.46], jubelt: [-0.2, 0.36], klatscht: [-0.3, 0.45], verlegen: [0.2, 0.2], autsch: [-0.26, 0.6] },
    haltung: { ruhe: reihe([0, 0.15, 0.3, 0.2]), offen: [[-0.25, -0.1, 0, 0], [-0.08, -0.1, 0, 0], [0.08, -0.1, 0, 0], [0.25, -0.1, 0, 0], leer], flach: reihe([0, 0, 0.1, 0]), faust: reihe([0, 0.8, 0.9, 0.5]), zeigt: reihe([0, 0.25, 0.2, 0.1]), greift: reihe([0, 0.45, 0.45, 0.2]), lauert: reihe([0, 0.4, 0.4, 0.2]), spannt: reihe([0, 0.7, 0.7, 0.4]), schnippt: reihe([0, -0.1, 0, 0]) },
    griff: { finger: 1, dick: 1.3, neig: [-0.9, -0.62], von: 10, hieb: [2.2, 5.2, 4.6, 1.0], pol: [1, 0.35, -0.5], hub: 0.5 },
    leib(c, B) {
      B.s = 1 + 0.006 * sin(c.t * 1.3); B.rz = 0.02 * sin(c.t * 0.5); B.ny = 0.1 * sin(c.t * 0.33); B.nz = 0.05 * sin(c.t * 0.41 + 1); B.nx = -0.05;
      B.x = c.x * 0.45 * c.nah; B.z = 5 * c.nah; B.rx = 0.26 * c.nah + 0.16 * c.tief; B.y = -3 * c.tief; B.nx += 0.1 * c.tief; B.rz += 0.025 * sin(c.t * 7) * c.tief * (1 - c.holt); B.ry = c.x * 0.008 * c.nah;
      B.nz += c.nah * (1 - c.tief) * 0.12 * sin(c.t * 1.2);                                          // betrachtet den Stein von beiden Seiten
      B.y += c.uy * 1.3; B.s += max(0, c.uy) * 0.012; B.x += c.ux * 0.5; B.ry += c.ux * 0.02; B.nz -= c.ux * 0.02; B.rx += c.uz * 0.02; B.z += c.uz * 0.5;      // reckt den Hals
    },
    mood: {
      schade(c, B) { B.ny -= 0.35 * rampe(0.3, 0.9, c.T); B.nx += 0.1; B.nz -= 0.1; B.y -= 1; },
      jubelt(c, B) { const w = sin(c.T * 3.2); B.y += 3; B.s += 0.06; B.rz += 0.13 * w; B.nz -= 0.16 * w; B.nx -= 0.14; },
      autsch(c, B) { B.ry -= 0.5; B.ny -= 0.5; B.nx -= 0.26; B.y += 1; },                            // dreht sich beleidigt weg
      winkt(c, B) { B.nz -= 0.14; B.y += 1; },
      klatscht(c, B) { B.nx -= 0.16; B.nz -= 0.12; B.ny -= 0.14; B.y += 2; },
      staunt(c, B) { B.y += 7; B.s += 0.1; B.rx += 0.18; B.nx -= 0.2; B.z -= 3; B.x += 0.2 * sin(c.T * 40) * exp(-c.T * 1.5); },      // Katzenbuckel
      verlegen(c, B) { B.nz += 0.26 + 0.05 * sin(c.T * 6); B.nx += 0.2; B.ny -= 0.2; },
      weint(c, B) { B.rx += 0.42; B.nx += 0.12; B.y -= 7; B.z += 5; B.nz += 0.1 * sin(c.T * 1.4); }
    },
    stuetzt: (s, c, T) => { T([s * 6 + c.x * 0.45, 1.5, 9], [0, -0.05, 1], [0, 1, 0], [s, 0.3, -0.6]); return 'flach'; },
    pose: {
      ruhig: (s, c, T, K) => { const k = s < 0 ? puls(c.t + 6, 12, 4) : 0; if (k > 0.05) { K([-3.6, 31 + 1.6 * sin(c.t * 5), 13], [0.25, 0.9, 0.25], [-0.5, -0.1, 0.9], [-1, -0.5, 0]); return 'greift'; } T([s * 3.3, 1.5, 10.5], [0, -0.05, 1], [0, 1, 0], [s * 0.7, -0.1, -0.7]); return 'ruhe'; },      // Vorderpfoten nebeneinander, putzt sich
      jubelt: (s, c, T, K) => { const w = max(0, sin(c.T * 3.2) * s); K([s * (13 + 3 * w), 28 + 20 * w, 5], [s * 0.15, 1, 0.15 + 0.4 * (1 - w)], [0, 0.1, -1], [s, -0.7, 0]); return w > 0.5 ? 'offen' : 'greift'; },
      autsch: (s, c, T) => { T([s * -2.4, 1.6 + (s > 0 ? 1.4 : 0), 9.5], [-s * 1, 0, 0.35], [0, 1, 0], [s, 0.1, -0.5]); return 'ruhe'; },      // verschränkte Pfoten
      winkt: (s, c, T, K) => { if (s > 0) return WESEN.katze.pose.ruhig(s, { t: 0 }, T, K); const w = 0.5 + 0.5 * sin(c.T * 6); K([-14, 36, 6], [0.05, 1 - 1.1 * w, 0.25 + 0.8 * w], [0, 0.25 + 0.75 * w, -1 + 0.6 * w], [-1, -0.7, 0]); return 'greift'; },      // Winkekatze: nur das Handgelenk
      klatscht: (s, c, T, K) => { patsch(c, s, 4.2, 4.2); K([5 + s * 1.4, 20, 11.5], [-s * 0.12 + 0.1, 0.95, 0.25], [s, 0, 0], [s, -0.6, -0.2]); return 'flach'; },      // vornehmer Beifall neben dem Kinn
      staunt: (s, c, T) => { T([s * 7, 1.5, 6], [s * 0.12, -0.05, 1], [0, 1, 0], [s, 0.2, -0.7]); return 'offen'; },
      verlegen: (s, c, T, K) => { if (s < 0) { T([-3.3, 1.5, 10.5], [0, -0.05, 1], [0, 1, 0], [-0.7, 0, -0.7]); return 'ruhe'; } const w = sin(c.T * 6); K([9.5 - 1.2 * w, 41 + 4 * w, 7 + 0.8 * w], [-0.6, 0.75, 0.1], [0.5, 0.2, 0.8], [1, -0.5, 0.2]); return 'greift'; },      // fährt sich über Ohr und Gesicht
      weint: (s, c, T) => { T([s * 6.5, 1.5, 19], [-s * 0.8, -0.05, 0.6], [0, 1, 0], [s, 0.1, -0.4]); return 'ruhe'; }      // legt den Kopf auf die Pfoten
    },
    lauert: (c, P, H) => { const m = max(0, sin(c.t * 2.6)) ** 8; P.y += 1.6 * m; P.addScaledVector(H, 0.3 * m); },      // tippt den Stein an
    ohr: (c, q, i) => { const m = c.mood, h = { autsch: 0.75, schade: 0.4, weint: 0.7, verlegen: 0.35, staunt: 0.8 }[m] || 0; return [-h * 0.25 - 0.15 * c.tief, -q.s * (h * 0.75 + 0.3 * max(0, ruck(c.t * 0.9 + q.s, 3) - 0.75)), q.s * (0.25 * ruck(c.t * 0.45, 2 + q.s) * (1 - c.nah))]; },
    schwanz: (c, q, i, n) => { const u = i / n; if (c.mood === 'staunt') return [0.02 * sin(c.T * 38 + i), 0.09 - 0.02 * i]; const v = c.mood === 'autsch' ? 6 : c.tief > 0.3 ? 6.5 : 1.25, a = c.mood === 'autsch' ? 0.2 : c.tief > 0.3 ? 0.16 * u : 0.12; return [0.05 * sin(c.t * 0.9 - i * 0.6), a * sin(c.t * v - i * 0.85) * (0.3 + u) - (c.mood === 'weint' ? 0.25 : 0)]; }      // nur die Spitze zuckt, wenn sie zielt
  },

  /* Rudi: alles kommt aus dem Hals. Kaut, nickt, legt den Kopf fast auf den Tisch. */
  rentier: {
    sitz: -6, feder: { leib: [4.8, 0.75], kopf: [5.6, 0.5], arm: [7.5, 0.6], blick: [5, 0.8], ohr: [9, 0.3, 0.012], um: 4 }, teilung: [0.2, 0.35, 0.45], halsteilung: [0.42, 0.33], gerade: 0.55, dreht: [0.8, 0.5], zielauge: 1, blinzelt: [5.2, 0.24], auflage: 1.9, reck: 0.02,
    haltung: { ruhe: reihe([0, 0.1, 0.12, 0.05]), offen: [leer, leer, [-0.16, -0.05, 0, 0], [0.16, -0.05, 0, 0], leer], flach: reihe([0, 0, 0, 0]), faust: reihe([0, 0.2, 0.2, 0.1]), zeigt: reihe([0, 0.12, 0.1, 0]), greift: [leer, leer, [0.1, 0.3, 0.2, 0.1], [-0.1, 0.3, 0.2, 0.1], leer], lauert: reihe([0, 0.1, 0.1, 0]), spannt: reihe([0, 0.25, 0.2, 0.1]), schnippt: reihe([0, -0.05, 0, 0]) },
    griff: { finger: 2, dick: 1.95, neig: [-0.62, -0.34], von: 15, hieb: [6, 1.6, 5, 0.3], pol: [1, 0.7, -0.2], hub: 0.5 },
    leib(c, B) {
      const k = sin(c.t * 3.4) * (sin(c.t * 0.4) > -0.2 ? 1 : 0) * (c.mood === 'ruhig' ? 1 : 0); B.nx = 0.05 + 0.02 * k; B.nz = 0.035 * cos(c.t * 3.4) * (k ? 1 : 0) + 0.05 * sin(c.t * 0.37); B.ny = 0.12 * sin(c.t * 0.29); B.y = 0.25 * sin(c.t * 1.2); B.x = 0.8 * sin(c.t * 0.37);      // kaut vor sich hin
      B.x += c.x * 0.3 * c.nah; B.z = 2 * c.nah; B.rx = 0.2 * c.nah; B.nx += 0.12 * c.nah + 0.2 * c.tief; B.y -= 3 * c.tief; B.ny += c.x * 0.012 * c.tief; B.nz -= c.seite * 0.26 * c.tief; B.ry = -c.seite * 0.14 * c.nah;      // peilt mit dem Kopf dicht über dem Tisch
      B.nx += -0.12 * c.holt + 0.3 * c.schuss; B.rz = c.seite * 0.1 * c.schuss;                       // nickt den Schuss mit
      B.nz -= c.ux * 0.035; B.x += c.ux * 0.5; B.ny += c.ux * 0.012; B.y += c.uy * 1.1; B.nx += c.uz * 0.035 - c.uy * 0.02; B.z += c.uz * 0.4;      // schwenkt vor allem den Hals
    },
    mood: {
      schade(c, B) { B.nx += 0.36; B.ny += 0.2 * sin(c.T * 3.4) * exp(-c.T * 0.3); B.y -= 1.5; },
      jubelt(c, B) { const w = sin(c.T * 7); B.y += 6 + 2 * w; B.nx += -0.42 + 0.3 * w; B.rx -= 0.1; },      // wirft das Geweih zurück
      autsch(c, B) { const a = rampe(0, 0.45, c.T); B.rx += 0.34 * a; B.nx += 0.62 * a; B.y -= 5 * a; B.nz += 0.1; },      // Kopf auf die Tischplatte
      winkt(c, B) { B.nx += 0.16 * sin(c.T * 7); B.nz -= 0.12; },
      klatscht(c, B) { B.nx += 0.14 * abs(sin(c.T * 5)); B.rz += 0.05 * sin(c.T * 5); },
      staunt(c, B) { B.y += 5; B.nx -= 0.32; B.z -= 4; B.rx -= 0.1; },
      verlegen(c, B) { B.ny += 0.7; B.nx += 0.36; B.nz += 0.25; B.rz += 0.05; },
      weint(c, B) { B.nx += 0.5; B.rx += 0.14; B.nz += 0.2 * sin(c.T * 2.4); B.y -= 1; }
    },
    stuetzt: (s, c, T) => { T([s * 17, 2, 11], [s * 0.1, -0.05, 1], [0, 1, 0], [s, 0.7, -0.3]); return 'flach'; },
    pose: {
      schade: (s, c, T) => { T([s * 10, 2, 14], [-s * 0.3, -0.04, 1], [0, 1, 0], [s, 0.4, -0.3]); return 'ruhe'; },
      ruhig: (s, c, T) => { const k = s > 0 ? puls(c.t + 2, 8, 1.2) : 0; T([s * 11.5, 2 + 2.6 * k * abs(sin(c.t * 10)), 12], [-s * 0.15, -0.04 + 0.2 * k, 1], [0, 1, 0], [s, 0.45, -0.3]); return 'ruhe'; },      // klopft mit dem Huf
      jubelt: (s, c, T, K) => { const w = sin(c.T * 7) * s; K([s * (15 + 2 * w), 42 + 9 * w, 13 - 4 * w], [s * 0.1, 0.75, 0.65], [0, 0.65, -0.75], [s, -0.6, -0.1]); return 'flach'; },      // steigt und strampelt
      autsch: (s, c, T) => { T([s * 17, 2, 16], [-s * 0.2, -0.05, 1], [0, 1, 0], [s, 0.6, -0.2]); return 'flach'; },
      winkt: (s, c, T, K) => { if (s > 0) return WESEN.rentier.pose.ruhig(s, { t: 0 }, T, K); const w = sin(c.T * 7); K([-22 - 2 * w, 38 + 3 * w, 9], [-0.2 - 0.25 * w, 1, 0.1], [0, 0.1, -1], [-1, -0.6, 0]); return 'offen'; },
      klatscht: (s, c, T, K) => { patsch(c, s, 5, 11); K([s * 2.2, 25, 21], [-s * 0.1, 0.6, 0.75], [s, 0, 0], [s, 0, -0.2]); return 'flach'; },
      staunt: (s, c, T, K) => { c.d = [0, 0.8 * sin(c.T * 8 + s), 0]; K([s * 13, 25, 14], [-s * 0.2, 0.85, 0.35], [s * 0.4, 0.3, -0.8], [s, 0.1, -0.1]); return 'offen'; },
      verlegen: (s, c, T, K) => { if (s < 0) { const w = sin(c.T * 3.5); T([-9 + 2.5 * w, 2, 13], [0.4 * w, -0.05, 1], [0, 1, 0], [-1, 0.4, -0.3]); return 'ruhe'; } K([10, 43, 13], [-0.5, 0.85, -0.1], [0.6, 0.1, 0.8], [1, -0.3, 0]); return 'flach'; },      // scharrt und versteckt sich hinter dem Huf
      weint: (s, c, T) => { T([s * 9, 2, 14], [-s * 0.5, -0.05, 0.9], [0, 1, 0], [s, 0.4, -0.3]); return 'ruhe'; }
    },
    lauert: (c, P, H) => { P.addScaledVector(H, -0.6 * max(0, sin(c.t * 1.6)) ** 2); },                 // pendelt vor und zurück
    ohr: (c, q, i) => { const m = c.mood, h = { autsch: 0.5, schade: 0.45, weint: 0.6, verlegen: 0.4, staunt: -0.5, jubelt: -0.3 }[m] || 0, dr = 0.5 * ruck(c.t * 0.6 + q.s * 0.3, 11 + q.s); return [0.1 * dr, -q.s * h, q.s * 0.3 * dr]; }
  },

  /* Der Weihnachtsmann: rund, behäbig, lacht aus dem Bauch. Der Kopf sitzt fast ohne Hals auf, darum dreht sich der ganze Mann. */
  santa: {
    feder: { leib: [4.4, 0.6], kopf: [6, 0.9], arm: [6.5, 0.8], blick: [5, 1], um: 3.4 }, teilung: [0.4, 0.35, 0.25], halsteilung: [0.5], gerade: 0.6, dreht: [0.4, 0.3], zielauge: 1, blinzelt: [4.8, 0.22], auflage: 2.3,
    haltung: { ruhe: reihe([0, 0.25, 0.35, 0.2], [0.5, 0.2, -0.1, -0.1]), offen: reihe([0, -0.05, 0.05, 0], [0.95, 0, -0.1, -0.05]), flach: reihe([0, 0, 0.08, 0], [0.4, 0.1, -0.1, 0]), faust: reihe([0, 1.0, 1.2, 0.6], [0.45, 0.6, -0.4, -0.3]), zeigt: reihe([0, 0.4, 0.3, 0.2], [0.5, 0.4, -0.2, -0.1]), greift: reihe([0, 0.5, 0.55, 0.35], [0.3, 0.9, -0.35, -0.25]), lauert: reihe([0, 0.7, 0.9, 0.5], [0.4, 0.5, -0.4, -0.3]), spannt: reihe([0, 0.9, 1.1, 0.6], [0.35, 0.6, -0.5, -0.4]), schnippt: reihe([0, 0.05, 0.05, 0], [0.7, 0.3, -0.2, -0.1]) },
    griff: { dick: 1.75, neig: [-0.5, -0.3], von: 17, hieb: [4, 0.9, 4, 0.2], pol: [1, 0.25, -0.35], hub: 0.6 },
    leib(c, B) {
      B.y = 0.35 * sin(c.t * 1.1); B.rz = 0.03 * sin(c.t * 0.6); B.x = 0.5 * sin(c.t * 0.6); B.nz = -0.02 * sin(c.t * 0.6);
      B.x += c.x * 0.4 * c.nah; B.z = 4.5 * c.nah; B.rx = (0.2 + 0.08 * c.tief) * c.nah; B.ry = (c.x * 0.012 - c.seite * 0.1) * c.nah; B.rz += -c.seite * 0.06 * c.tief; B.nx = 0.1 * c.nah; B.y -= 1 * c.tief; B.nz -= c.seite * 0.1 * c.tief;
      B.y += 1.4 * c.schuss; B.rx -= 0.1 * c.schuss;                                                    // der Bauch federt zurück
      B.x += c.ux * 0.85; B.ry += c.ux * 0.03; B.rz -= c.ux * 0.012; B.y += c.uy; B.rx += c.uz * 0.016; B.z += c.uz * 0.4;      // dreht den ganzen Körper mit
    },
    mood: {
      schade(c, B) { B.ry += 0.12 * sin(c.T * 3.6) * exp(-c.T * 0.3); B.ny += 0.2 * sin(c.T * 3.6) * exp(-c.T * 0.3); B.nx += 0.14; },
      jubelt(c, B) { const h = max(0, sin(c.T * 11)) * (sin(c.T * 2.6) > -0.5 ? 1 : 0.2); B.y += 1.5 * h; B.rx -= 0.16 - 0.05 * h; B.nx -= 0.2 - 0.07 * h; B.rz += 0.04 * sin(c.T * 2.6); },      // ho ho ho
      autsch(c, B) { B.ny += 0.2 * sin(c.T * 4) * exp(-c.T * 0.4); B.nx += 0.18; B.y -= 1; },
      winkt(c, B) { B.rz += 0.07 * sin(c.T * 4); B.nx -= 0.05; },
      klatscht(c, B) { B.y += 0.8 * abs(sin(c.T * 5.5)); B.rz += 0.05 * sin(c.T * 5.5); },
      staunt(c, B) { B.rx -= 0.14; B.z -= 3; B.y += 2; },
      verlegen(c, B) { B.ry += 0.2 * sin(c.T * 1.6); B.nx += 0.16; B.nz += 0.1; },
      weint(c, B) { B.nx += 0.24; B.rx += 0.1; B.y += -1.5 + 0.6 * sin(c.T * 7); }
    },
    stuetzt: (s, c, K_, K) => { K([s * 17, 8, 7.5], [-s * 0.8, 0.1, 0.45], [s * 0.2, 0.4, 0.9], [s, 0.1, -0.3]); return 'ruhe'; },      // eine Hand bleibt auf dem Bauch
    pose: {
      schade: (s, c, T, K) => { if (s > 0) { K([7, 9.4, 13], [-1, 0.12, 0.12], [0, 0.35, 0.95], [1, -0.1, -0.2]); return 'ruhe'; } K([-3.5, 26 - 2.5 * sin(c.T * 2.6), 14.5], [0.55, 0.45, 0.2], [-0.2, -0.1, 1], [-1, -0.4, 0]); return 'greift'; },
      ruhig: (s, c, T, K) => { const k = s < 0 ? puls(c.t + 3, 10, 3.6) : 0; if (k > 0.05) { K([-3.5, 25 - 3.5 * sin(c.t * 2.6), 14], [0.55, 0.45, 0.2], [-0.2, -0.1, 1], [-1, -0.4, 0]); return 'greift'; } K([s * 7, 8.4 + (s < 0 ? 1.6 : 0), 13], [-s * 1, 0.12, 0.12], [0, 0.35, 0.95], [s, -0.1, -0.2]); return 'ruhe'; },      // Hände auf dem Bauch gefaltet, streicht sich den Bart
      jubelt: (s, c, T, K) => { const h = max(0, sin(c.T * 11)); if (c.T < 1.45) { c.d = [0, 2.2 * h, 0]; K([s * 25, 47, 3], [s * 0.3, 1, 0.1], [0, 0.1, -1], [s, -0.4, 0]); return 'offen'; } K([s * 13, 7 + 1.2 * h, 11.5 + 0.8 * h], [-s * 0.75, 0.1, 0.35], [s * 0.35, 0.35, 0.85], [s, 0.1, -0.4]); return 'offen'; },      // wirft die Arme hoch und hält sich dann den Bauch vor Lachen
      autsch: (s, c, T, K) => { if (s < 0) return WESEN.santa.pose.ruhig(1, c, T, K), K([-9, 9, 12.5], [1, 0.12, 0.12], [0, 0.35, 0.95], [-1, -0.1, -0.2]), 'ruhe'; K([8, 45, 13], [-0.85, 0.4, -0.2], [0.2, 0.2, 1], [1, -0.5, 0.2]); return 'flach'; },
      winkt: (s, c, T, K) => { if (s > 0) { K([8, 8.4, 13], [-1, 0.12, 0.12], [0, 0.35, 0.95], [1, -0.1, -0.2]); return 'ruhe'; } const w = sin(c.T * 4); K([-27 + 6 * w, 46 - 2 * abs(w), 1], [0.45 * w - 0.1, 1, 0.1], [0, 0.1, -1], [-1, -0.4, 0]); return 'offen'; },      // der ganze Arm winkt
      klatscht: (s, c, T, K) => { patsch(c, s, 5.5, 9); K([s * 2.3, 22, 18], [-s * 0.15, 0.6, 0.7], [s, 0, 0], [s, -0.4, -0.2]); return 'flach'; },
      staunt: (s, c, T, K) => { const w = 1.6 * sin(c.T * 3); K([s * 13, 29 + w, 8], [-s * 0.35, 1, 0.05], [s * 0.85, 0, 0.5], [s, -0.7, 0.2]); return 'flach'; },      // Hände an die Wangen
      verlegen: (s, c, T, K) => { if (s < 0) { K([-7, 9.4, 13], [1, 0.12, 0.12], [0, 0.35, 0.95], [-1, -0.1, -0.2]); return 'ruhe'; } const w = sin(c.T * 5); K([2 + w, 24 - 1.4 * w, 15], [-0.6, 0.5, 0.1], [0.2, -0.1, 1], [1, -0.4, 0]); return 'greift'; },
      weint: (s, c, T, K) => { if (s < 0) { K([-8, 9.4, 13], [1, 0.12, 0.12], [0, 0.35, 0.95], [-1, -0.1, -0.2]); return 'ruhe'; } const w = sin(c.T * 4); K([7.5 + 3 * w, 42, 13], [-0.85, 0.35, -0.2], [0.3, 0.2, 0.9], [1, -0.4, 0.2]); return 'faust'; }      // wischt sich die Augen
    },
    lauert: (c, P, H) => { P.addScaledVector(H, -0.4 * max(0, sin(c.t * 2.2)) ** 6); },
    eigen(c, T, w) { const l = c.mood === 'jubelt' ? 0.05 * sin(c.T * 22) * (0.4 + 0.6 * max(0, sin(c.T * 11))) : 0.012 * sin(c.t * 1.1) + 0.05 * c.schuss * sin(c.lang * 30), k = 1 + l; w[0].scale.set(k, 1, k); w[1].scale.set(1 / k, 1, 1 / k); }      // der Bauch wackelt
  },

  /* Oskar: aufrecht und gerade heraus. Bewegt Schultern und Arme, der Kopf bleibt ruhig. Kraft statt Finesse. */
  oskar: {
    sitz: -5, feder: { leib: [6, 1], kopf: [7, 1], arm: [9.5, 0.9], blick: [7, 1], um: 4.5 }, teilung: [0.15, 0.4, 0.45], halsteilung: [0.4], gerade: 0.65, dreht: [0.45, 0.35], zielauge: -1, blinzelt: [5.6, 0.15], auflage: 2,
    griff: { dick: 1.0, neig: [-0.4, -0.26], kipp: -0.1, von: 19, pol: [1, 0.05, -0.3] },
    leib(c, B) {
      B.y = 0.3 * sin(c.t * 1.2); B.s = 1 + 0.004 * sin(c.t * 1.2); const d = puls(c.t + 3, 14, 2.2); B.rz = 0.06 * d * sin(c.t * 6); B.nz = -0.16 * d * sin(c.t * 3); B.ny = 0.07 * sin(c.t * 0.45);      // lässt ab und zu die Schultern kreisen
      B.x = c.x * 0.2 * c.nah; B.z = 3 * c.nah; B.rx = (0.24 + 0.2 * c.tief) * c.nah; B.ry = -c.seite * 0.2 * c.nah; B.y -= 2.5 * c.tief; B.nx = 0.08 * c.tief; B.rz += c.seite * 0.05 * c.tief;
      B.ry += -c.seite * 0.05 * c.schuss + c.seite * 0.06 * c.holt; B.z -= 2 * c.schuss; B.rx -= 0.1 * c.schuss;      // Rückstoss
      B.x += c.ux * 0.6; B.rz -= c.ux * 0.022; B.y += c.uy * 1.1; B.rx += c.uz * 0.022; B.z += c.uz * 0.35;
    },
    mood: {
      schade(c, B) { const a = rampe(0, 0.3, c.T) * (1 - 0.6 * rampe(1.2, 1.8, c.T)); B.y += 1.6 * a; B.nz += 0.16; B.nx += 0.06; },
      jubelt(c, B) { const k = sin(c.T * 3); B.y += 3; B.rx -= 0.08; B.ry += 0.3 * k; B.ny -= 0.12 * k; },
      autsch(c, B) { const s = max(0, sin(c.T * 6)) * exp(-c.T * 0.5); B.rx += 0.18; B.nx += 0.2; B.y -= 1 + 1.4 * s; },
      winkt(c, B) { B.ry += 0.12; B.nx -= 0.08 * max(0, sin(c.T * 5)); },
      klatscht(c, B) { B.y += 0.7 * abs(sin(c.T * 6.5)); B.nx -= 0.06; },
      staunt(c, B) { B.rx -= 0.22; B.z -= 5; B.ny += 0.16 * sin(c.T * 3); },
      verlegen(c, B) { B.nx += 0.24; B.y -= 2; B.rz -= 0.05; B.ny += 0.12; },
      weint(c, B) { B.rx += 0.4; B.nx += 0.2; B.y -= 6 - 0.5 * sin(c.T * 7); B.z += 2; }
    },
    stuetzt: (s, c, T) => { T([s * 20, 2.6, 13], [-s * 0.55, -0.02, 0.8], [0, 1, 0], [s, 0.2, -0.3]); return 'faust'; },
    pose: {
      schade: (s, c, T, K) => { const a = rampe(0, 0.3, c.T); K([s * (17 + 8 * a), 17 + 5 * a, 13], [s * 0.6, 0.1, 0.8], [-s * 0.15, 1, 0.1].map((v, i) => (i === 1 ? -v : v)), [s, -0.3, -0.4]); return 'offen'; },
      ruhig: (s, c, T) => { T([-s * 3.5, s > 0 ? 5.6 : 2.4, s > 0 ? 12 : 14], [-s * 1, 0, 0.12], [0, 1, 0.1], [s, 0.1, -0.2]); return 'ruhe'; },      // Unterarme verschränkt auf dem Tisch
      jubelt: (s, c, T, K) => { if (c.T < 0.16) { K([s * 24, 26, 12], [s * 0.4, 0.6, 0.6], [0, 0.6, -1], [s, 0, 0]); return 'faust'; } const k = 1.5 * sin(c.T * 6); K([s * (25 - k), 49 + k, -4], [-s * 0.75, 0.45, 0.15], [s * 0.3, 0.6, -0.7], [s, 0.1, 0]); return 'faust'; },      // zeigt die Muskeln
      autsch: (s, c, T) => { if (s < 0) { T([-17, 2.4, 13], [0.6, 0, 0.8], [0, 1, 0], [-1, 0.2, -0.3]); return 'flach'; } const h = max(0, sin(c.T * 6)) * exp(-c.T * 0.5); T([15, 3 + 13 * h, 15], [-0.35, 0.25 * h, 0.9], [0.9, 0.3, 0], [1, 0.1, -0.3]); return 'faust'; },      // haut auf den Tisch
      winkt: (s, c, T, K) => { if (s > 0) { T([12, 2.4, 13], [-0.7, 0, 0.7], [0, 1, 0], [1, 0.1, -0.3]); return 'ruhe'; } const w = 0.5 + 0.5 * sin(c.T * 7); K([-26, 48, 5], [-0.15, 1, 0.1 + 0.35 * w], [0, 0.1 + 0.3 * w, -1], [-1, -0.7, 0]); return 'offen'; },
      klatscht: (s, c, T, K) => { patsch(c, s, 6.5, 15); K([s * 1.8, 29, 18], [-s * 0.15, 0.55, 0.75], [s, 0, 0], [s, 0, -0.2]); return 'flach'; },
      staunt: (s, c, T, K) => { if (c.T < 0.2) { K([s * 27, 38, 8], [s * 0.3, 0.9, 0.3], [0, 0.3, -1], [s, 0, 0]); return 'offen'; } K([s * 11, 60, -7], [-s * 0.8, 0.35, -0.2], [s * 0.4, 0.8, -0.2], [s, 0.3, 0.2]); return 'flach'; },      // schlägt die Hände über dem Kopf zusammen
      verlegen: (s, c, T, K) => { if (s < 0) { T([-12, 2.4, 13], [0.7, 0, 0.7], [0, 1, 0], [-1, 0.1, -0.3]); return 'ruhe'; } const w = 0.8 * sin(c.T * 3); K([9, 61 + w, 7], [-0.8, 0.3, 0.1], [0.2, 0.9, 0.5], [1, 0, 0]); return 'greift'; },      // zieht sich die Mütze ins Gesicht
      weint: (s, c, T) => { T([-s * 5, 2.4 + (s > 0 ? 2.8 : 0), 17], [-s * 1, 0, 0.15], [0, 1, 0], [s, 0.2, -0.1]); return 'ruhe'; }
    },
    lauert: (c, P, H) => { const m = max(0, sin(c.t * 1.5)) ** 10; P.addScaledVector(H, -0.4 * m); return m; }
  },

  /* Frida: leicht, tänzerisch, mit den Händen beredt. Wiegt sich, stützt das Kinn auf, schnippt aus dem Handgelenk. */
  frida: {
    feder: { leib: [6.5, 0.6], kopf: [6.5, 0.6], arm: [8.5, 0.7], blick: [8, 0.9], um: 5.5 }, teilung: [0.3, 0.3, 0.4], halsteilung: [0.3, 0.3], gerade: 0.7, dreht: [0.55, 0.4], zielauge: 1, blinzelt: [3.9, 0.17], auflage: 1.2,
    griff: { dick: 0.75, neig: [-0.44, -0.34], kipp: -0.55, von: 9, pol: [1, 0.3, -0.4] },
    leib(c, B) {
      const w = sin(c.t * 0.9), r = 1 - c.nah; B.x = 0.9 * w; B.rz = -0.05 * w; B.nz = (0.07 * w + 0.13) * r; B.nx = 0.03 * sin(c.t * 1.7); B.ny = 0.09 * sin(c.t * 0.47) * r; B.y = 0.25 * sin(c.t * 1.8);      // wiegt sich wie zu Musik
      B.x += c.x * 0.5 * c.nah; B.z = 5 * c.nah; B.rx = (0.2 + 0.1 * c.tief) * c.nah; B.nz += c.seite * 0.24 * c.tief; B.nx += 0.06 * c.tief; B.y -= 2 * c.tief; B.ry = c.seite * 0.16 * c.nah;
      B.y += 1.6 * c.schuss; B.nx -= 0.12 * c.schuss;
      B.x += c.ux * 0.7; B.rz -= c.ux * 0.026; B.nz += c.ux * 0.02; B.y += c.uy * 1.3; B.rx += c.uz * 0.024; B.z += c.uz * 0.5;
    },
    mood: {
      schade(c, B) { B.nz += 0.2; B.nx += 0.14; B.y -= 1; B.ny += 0.1 * sin(c.T * 3); },
      jubelt(c, B) { const w = sin(c.T * 5); B.x += 3.4 * w; B.rz += 0.15 * w; B.nz -= 0.2 * w; B.y += 3 + 1.4 * abs(cos(c.T * 5)); B.ry += 0.25 * sin(c.T * 2.5); },      // tanzt
      autsch(c, B) { B.rx -= 0.16; B.nx -= 0.22; B.nz += 0.26; B.rz += 0.1; },                         // sinkt theatralisch nach hinten
      winkt(c, B) { B.nz -= 0.2; B.y += 1; },
      klatscht(c, B) { B.y += 1 + 0.6 * abs(sin(c.T * 10)); B.nz += 0.12; B.ny += 0.12; },
      staunt(c, B) { B.y += 3; B.rx += 0.1; B.nx -= 0.08; B.z += 3; },
      verlegen(c, B) { B.ry += 0.3 * sin(c.T * 2.2); B.nz -= 0.18; B.nx += 0.14; },
      weint(c, B) { B.nx += 0.3; B.rx += 0.16; B.y -= 2 + 0.7 * max(0, sin(c.T * 9)); }
    },
    stuetzt: (s, c, T, K) => { K([s * 8.5, 16, 7], [-s * 0.55, 0.85, 0.2], [s * 0.5, 0.1, 0.8], [s, -0.7, 0]); return 'ruhe'; },      // die freie Hand am Kragen
    pose: {
      schade: (s, c, T, K) => { if (s < 0) { T([-4, 1.3, 13], [0.95, -0.02, 0.35], [0, 1, 0], [-1, 0, -0.3]); return 'ruhe'; } K([10, 31, 6.5], [-0.35, 0.95, -0.05], [0.8, 0, 0.55], [1, -0.8, 0.2]); return 'flach'; },
      ruhig: (s, c, T, K) => { if (s < 0) { T([-3, 1.3, 13], [0.95, -0.02, 0.35], [0, 1, 0], [-1, 0, -0.3]); return 'ruhe'; } const f = max(0, sin(c.t * 5)) * puls(c.t, 6, 2); K([6.6, 27.4, 6.2], [-0.5, 0.75, -0.05 + 0.1 * f], [0.35, -0.2, 0.9], [0.75, -0.9, 0.3]); return 'ruhe'; },      // Kinn in die Hand gestützt
      zielt: (s, c, T, K) => WESEN.frida.stuetzt(s, c, T, K),
      jubelt: (s, c, T, K) => { const w = sin(c.T * 5), u = c.T * 5 + (s > 0 ? PI : 0); K([s * 15 + 3 * sin(u), 47 + 4 * cos(u), 0], [s * 0.3 * w - s * 0.35, 0.9, 0.1], [s * 0.4, 0.2, -0.8], [s, -0.4, 0]); return 'offen'; },
      autsch: (s, c, T, K) => { if (s < 0) { K([-2.5, 18, 6], [0.8, 0.35, 0.1], [-0.1, 0, 1], [-1, -0.5, 0]); return 'flach'; } K([7, 46, 9], [-0.9, 0.25, -0.2], [-0.1, -0.3, -0.9], [1, -0.1, 0.1]); return 'offen'; },      // Handrücken an die Stirn, Hand aufs Herz
      winkt: (s, c, T, K) => { if (s < 0) { const a = 0.35 + 0.35 * sin(c.T * 12); K([-19, 34, 8], [-0.1, 1, 0.1 + a], [0, a, -1], [-1, -0.8, 0]); return sin(c.T * 12) > 0 ? 'offen' : 'greift'; } T([9, 1.3, 12], [-0.85, -0.02, 0.5], [0, 1, 0], [1, 0, -0.3]); return 'ruhe'; },      // winkt mit den Fingern
      klatscht: (s, c, T, K) => { patsch(c, s, 8, 4.4); K([11 + s * 0.9, 29, 9.5], [-s * 0.1 - 0.15, 1, 0.1], [s, 0, 0.1], [s, -0.8, -0.1]); return 'flach'; },      // leise neben der Wange
      staunt: (s, c, T, K) => { if (s < 0) { T([-11, 1.4, 12], [0.3, 0, 1], [0, 1, 0], [-1, 0.2, -0.3]); return 'offen'; } K([5, 31.6, 13], [-0.75, 0.55, -0.15], [0.3, 0.1, 1], [1, -0.6, 0.1]); return 'flach'; },      // Hand vor den Mund
      verlegen: (s, c, T, K) => { K([s * 9.6, 33, 7.5], [-s * 0.35, 0.95, -0.05], [s * 0.8, 0, 0.55], [s, -0.8, 0.2]); return 'flach'; },
      weint: (s, c, T, K) => { const auf = rampe(1.0, 1.3, c.T) * (1 - rampe(2.1, 2.4, c.T)); K([s * (6 + 2.5 * auf), 34 - 6.5 * auf, 12.6], [-s * 0.4, 0.9, -0.2], [s * 0.25, 0.2, 1], [s, -0.8, 0.1]); return 'flach'; }
    },
    lauert: (c, P, H) => { const u = c.t * 2.4; P.x += 0.35 * sin(u); P.y += 0.3 * max(0, sin(u * 2)); return max(0, sin(c.t * 1.7)) ** 8; }      // kleiner Schwung vor dem Schnippen
  }
};
