/* Was die Hände tun, wenn nichts los ist: je Figur eigene kleine Gesten und ihr eigenes Fingerspiel.
   gesten.liste: { dauer in Sekunden, pose(s, c, tisch, koerper, u) wie in wesen.js, finger(c, s, haltung, i, j, u) was je Fingergelenk dazukommt, leib(c, B, u) }.
   u: Sekunden seit Beginn der Geste. Gibt pose nichts zurück, bleibt diese Hand, wo sie sonst ruht.
   finger.spiel: womit die liegende Hand spielt (SPIEL in bewegung.js), pause: Sekunden dazwischen, laut: wie ausladend. */
import { WESEN } from './gesten.js';
const { sin, cos, abs, max, min, floor, PI } = Math;
const rampe = (a, b, x) => { const u = max(0, min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const puls = (x) => max(0, sin(x)) ** 2, zw = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

const HAENDE = {
  /* Fips heckt etwas aus. */
  fuchs: {
    finger: { spiel: ['trommelt', 'trommelt', 'geht', 'reibt', 'tippt'], pause: 4, tempo: 1.1, still: 0.035 },
    gesten: { alle: 9, liste: [
      { dauer: 4.2,                                                   // reibt sich die Pfoten
        pose: (s, c, T, K, u) => { const w = sin(u * 8.5) * s; K([s * 1.7, 18 + w * 1.5, 12 + w * 0.5], [-s * 0.12, 0.72, 0.62], [s, 0.1, 0.05], [s, -0.35, -0.2]); return 'flach'; },
        finger: (c, s, h, i, j, u) => (i === 4 || !j ? 0 : 0.1 + 0.1 * sin(u * 8.5 * s - i * 0.7)), leib: (c, B, u) => { B.nx += 0.1; B.nz += 0.1; B.y -= 1; } },
      { dauer: 5,                                                     // Fingerspitzen aneinander, tippen der Reihe nach
        pose: (s, c, T, K, u) => { K([s * 4.1, 19.5, 12.5], [-s * 0.42, 0.8, 0.42], [s * 0.86, 0.4, -0.1], [s, -0.45, -0.1]); return 'flach'; },
        finger: (c, s, h, i, j, u) => (i === 4 ? (j === 0 ? 0.25 : 0) : j === 0 ? (i - 1.5) * 0.13 : [0, 0.12, 0.3, 0.14][j] - (j === 1 ? 0.34 : 0.1) * puls(u * 5.2 - (3 - i) * 0.8) * rampe(0.7, 1.2, u)), leib: (c, B) => { B.nx += 0.06; B.nz -= 0.13; } },
      { dauer: 4.4,                                                   // betrachtet seine Krallen
        pose: (s, c, T, K, u) => { if (s < 0) return ''; const k = rampe(1.9, 2.4, u); K([9, 27 + 0.4 * sin(u * 3), 13], zw([-0.35, 0.75, 0.35], [-0.2, 0.9, 0.1], k), zw([0.35, 0.3, 0.9], [0.1, 0.1, -1], k), [1, -0.7, 0]); return k > 0.5 ? 'greift' : 'offen'; },
        finger: (c, s, h, i, j, u) => (s < 0 || i === 4 || !j ? 0 : u < 2 ? 0.14 * sin(u * 4 - i * 0.9) + 0.1 : 0.12 * sin(u * 5 - i * 0.8)), leib: (c, B) => { B.ny *= 0.2; B.ny += 0.16; B.nx += 0.14; B.nz += 0.12; } },
      { dauer: 3.8,                                                   // krault sich am Kinn
        pose: (s, c, T, K, u) => { if (s < 0) return ''; K([4.6, 30.6 + 0.25 * sin(u * 9), 14], [-0.62, 0.72, 0.2], [0.55, -0.2, 0.8], [1, -0.7, 0.1]); return 'zeigt'; },
        finger: (c, s, h, i, j, u) => (s < 0 ? 0 : i === 3 && j ? 0.22 * sin(u * 9 - j) : i === 2 && j ? -0.35 + 0.18 * sin(u * 9 - j - 0.8) : 0), leib: (c, B) => { B.nx -= 0.08; B.nz += 0.16; B.ny *= 0.3; } }
    ] }
  },
  /* Bruno macht es sich gemütlich. Alles langsam, die dicken Finger rollen nach. */
  baer: {
    finger: { spiel: ['knetet', 'krallt', 'welle', 'reckt'], pause: 6.5, tempo: 0.6, still: 0.04, laut: 1.1 },
    gesten: { alle: 11, liste: [
      { dauer: 5.6,                                                   // reibt sich zufrieden den Bauch
        pose: (s, c, T, K, u) => { if (s < 0) return ''; const w = u * 3.1; K([4 + 4.5 * cos(w), 13 + 3.6 * sin(w), 11.5], [-0.95, 0.25 + 0.12 * sin(w), 0.1], [0, 0.15, 1], [1, -0.1, 0]); return 'flach'; },
        finger: (c, s, h, i, j, u) => (s < 0 || i === 4 || !j ? 0 : 0.08 + 0.09 * sin(u * 3.1 - i * 0.6)), leib: (c, B, u) => { B.nx += 0.1; B.nz += 0.07 * sin(u * 1.55); B.y += 0.5 * sin(u * 3.1); } },
      { dauer: 5.2,                                                   // legt die Pranken übereinander und klopft sachte mit den Fingern
        pose: (s, c, T, K, u) => { K([s * 3.2, s > 0 ? 14.6 : 10.8, s > 0 ? 15.4 : 13.4], [-s * 0.88, 0.02, 0.45], [s * 0.3, 0.72, 0.6], [s, -0.1, -0.1]); return 'ruhe'; },
        finger: (c, s, h, i, j, u) => (s < 0 || i === 4 ? 0 : j === 1 ? -0.3 * puls(u * 4.2 - (3 - i) * 0.5) : j === 2 ? 0.1 : 0), leib: (c, B, u) => { B.nx += 0.14; B.nz += 0.05 * sin(u * 2.1); } },
      { dauer: 5,                                                     // nascht Honig von den Fingern, einen nach dem anderen
        pose: (s, c, T, K, u) => { if (s < 0) return ''; const k = abs(sin(u * 2.2)); K([8.2 + 2.2 * k, 31.5 - 2 * k, 13.5], [-0.72, 0.62, -0.25], [0.35, 0.3, 0.9], [1, -0.7, 0]); return 'greift'; },
        finger: (c, s, h, i, j, u) => (s < 0 ? 0 : i === 4 ? (j ? 0.1 : -0.2) : j ? 0.1 + 0.2 * sin(u * 4.4 - i * 0.9) : 0), leib: (c, B, u) => { B.nx += 0.12 - 0.1 * abs(cos(u * 2.2)); B.nz -= 0.08; } },
      { dauer: 4.4,                                                   // krault sich hinter dem Ohr
        pose: (s, c, T, K, u) => { if (s > 0) return ''; K([-14.5, 45 + 0.5 * sin(u * 11), 1], [0.45, 0.88, -0.15], [-0.75, 0.3, 0.55], [-1, -0.1, 0.2]); return 'greift'; },
        finger: (c, s, h, i, j, u) => (s > 0 || i === 4 || !j ? 0 : 0.2 * sin(u * 11 - i * 0.5)), leib: (c, B, u) => { B.nz -= 0.2 + 0.02 * sin(u * 11); B.nx += 0.05; } }
    ] }
  },
  /* Hanni kann nichts stillhalten: kleine, schnelle Pfötchen. */
  hase: {
    finger: { spiel: ['tippt', 'trommelt', 'geht', 'tippt'], pause: 2.4, tempo: 1.7, still: 0.06, laut: 0.9 },
    gesten: { alle: 7, liste: [
      { dauer: 3.4,                                                   // putzt sich das Schnäuzchen
        pose: (s, c, T, K, u) => { const w = sin(u * 15 + (s > 0 ? 1.4 : 0)); K([s * 3.4, 20.4 + 1.2 * w, 9.2], [-s * 0.55, 0.8, -0.1], [s * 0.45, 0.1, 0.9], [s, -0.7, 0.1]); return 'greift'; },
        finger: (c, s, h, i, j, u) => (i === 4 || !j ? 0 : 0.18 * sin(u * 15 + s - i * 0.5)), leib: (c, B, u) => { B.nx += 0.16 + 0.03 * sin(u * 15); B.ny *= 0.15; } },
      { dauer: 4.2,                                                   // zupft die Schleife zurecht
        pose: (s, c, T, K, u) => { const zug = puls(u * 3.2 - 0.6); K([s * (3.6 + 1.4 * zug), 15 - 0.5 * zug, 9.4], [-s * 0.72, 0.5, 0.05], [s * 0.45, 0.3, 0.8], [s, -0.5, 0]); return 'greift'; },
        finger: (c, s, h, i, j, u) => (i === 4 ? (j === 2 ? -0.2 : 0) : i === 3 && j ? 0.25 : i < 2 && j ? -0.25 : 0), leib: (c, B, u) => { B.nx += 0.2; B.ny = 0.1 * sin(u * 3); B.nz += 0.1 * sin(u * 1.6); } },
      { dauer: 3.6,                                                   // tippelt die Fingerspitzen aneinander
        pose: (s, c, T, K, u) => { K([s * 2.7, 11.6, 10.5], [-s * 0.62, 0.62, 0.4], [s * 0.75, 0.55, 0], [s, -0.5, -0.1]); return 'flach'; },
        finger: (c, s, h, i, j, u) => (i === 4 ? 0 : j === 1 ? -0.42 * puls(u * 10 - i * PI / 2) : j === 2 ? 0.2 : 0), leib: (c, B, u) => { B.nz += 0.08 * sin(u * 5); B.y += 0.35 * abs(sin(u * 5)); } },
      { dauer: 4.6,                                                   // zählt an den Fingern ab
        pose: (s, c, T, K, u) => { if (s < 0) { K([-3.2, 14.4, 11], [0.12, 1, 0.12], [-0.25, 0.1, -1], [-1, -0.6, 0]); return 'offen'; } const n = min(3, floor(u / 0.95)), h = puls(u / 0.95 * PI); K([1.6 - n * 0.9, 17.2 + 0.7 * h - 0.25 * n, 13.4], [-0.75, 0.35, -0.42], [0.3, 0.85, 0.3], [1, -0.4, 0.1]); return 'zeigt'; },
        finger: (c, s, h, i, j, u) => { const n = min(3, floor(u / 0.95)); return s < 0 ? (i < 4 && j && 3 - i > n ? 0.62 : 0) : i < 3 && j ? 0.7 : 0; }, leib: (c, B, u) => { B.nx += 0.12 + 0.07 * puls(u / 0.95 * PI); B.ny *= 0.1; } }
    ] }
  },
  /* Minka: nichts eilt, jede Bewegung sitzt. */
  katze: {
    finger: { spiel: ['krallt', 'reckt', 'welle', 'krallt'], pause: 5.5, tempo: 0.75, still: 0.02, laut: 1.15 },
    gesten: { alle: 10, liste: [
      { dauer: 5.4,                                                   // tretelt auf dem Tischtuch
        pose: (s, c, T, K, u) => { const w = max(0, sin(u * 3.6 + (s > 0 ? 0 : PI))); T([s * 4.2, 1.5 + 1.5 * w, 11.5 + 0.8 * w], [0, -0.05 + 0.2 * w, 1], [0, 1, 0], [s * 0.7, -0.1, -0.7]); return 'ruhe'; },
        finger: (c, s, h, i, j, u) => { const w = sin(u * 3.6 + (s > 0 ? 0 : PI)); return i === 4 ? -0.1 * max(0, w) : j === 0 ? (i - 1.5) * 0.14 * max(0, w) : w > 0 ? -0.24 * w : -[0, 0.05, 0.5, 0.4][j] * w; }, leib: (c, B, u) => { B.nx += 0.08; B.rz += 0.03 * sin(u * 3.6); B.nz -= 0.05 * sin(u * 3.6); } },
      { dauer: 5,                                                     // schiebt etwas Unsichtbares ganz langsam vom Tisch
        pose: (s, c, T, K, u) => { if (s < 0) return ''; const r = rampe(0.6, 1.6, u) * 0.35 + rampe(1.9, 2.4, u) * 0.3 + rampe(2.9, 3.4, u) * 0.35, ab = rampe(3.4, 3.7, u); T([6 + 14 * r, 1.7 + 3 * ab, 13], [0.55 + 0.3 * r, -0.05 - 0.2 * ab, 0.8], [0, 1, 0], [1, 0.1, -0.5]); return 'flach'; },
        finger: (c, s, h, i, j, u) => (s < 0 || i === 4 ? 0 : j === 0 ? (i - 1.5) * 0.1 : u > 3.4 ? -0.18 : 0.1 * puls(u * 2.4 - i * 0.4)), leib: (c, B, u) => { const r = rampe(0.6, 3.4, u); B.ny += 0.3 * r; B.nz += 0.1 * r; B.nx += 0.14 * r - 0.1 * rampe(3.5, 3.8, u); } },
      { dauer: 4.6,                                                   // stupst ihr Glöckchen an
        pose: (s, c, T, K, u) => { if (s > 0) return ''; const t = puls(u * 3.4); K([-3.4 + 0.7 * t, 16.6, 12.4], [0.6, 0.72, -0.12 - 0.15 * t], [-0.5, 0.15, 0.85], [-1, -0.5, 0]); return 'greift'; },
        finger: (c, s, h, i, j, u) => (s > 0 || i === 4 || !j ? 0 : i === 3 ? -0.36 + 0.3 * puls(u * 3.4) : 0.25), leib: (c, B, u) => { B.nx += 0.2; B.nz += 0.08 * sin(u * 1.7); B.ny *= 0.3; } },
      { dauer: 4.8,                                                   // spreizt die Pfote und bewundert sie
        pose: (s, c, T, K, u) => { if (s < 0) return ''; const k = rampe(2, 2.7, u); K([10.5, 24 + 0.4 * sin(u * 2), 13.5], zw([-0.15, 0.95, 0.25], [0, 0.98, 0.1], k), zw([0.25, 0.15, 0.95], [0.05, 0.1, -1], k), [1, -0.7, 0]); return 'offen'; },
        finger: (c, s, h, i, j, u) => { const b = puls(u * 1.9 - (3 - i) * 0.22); return s < 0 ? 0 : i === 4 ? (j === 0 ? 0.3 * b : 0) : j === 0 ? (i - 1.5) * 0.16 * b : j === 1 ? -0.12 * b : 0.35 * (1 - b); }, leib: (c, B, u) => { B.ny = B.ny * 0.2 + 0.2; B.nz += 0.1; B.nx -= 0.04; } }
    ] }
  },
  /* Rudi: ein bisschen ungelenk, immer gut gelaunt, meist kalte Nase. */
  rentier: {
    finger: { spiel: ['tippt', 'geht', 'trommelt', 'reckt'], pause: 5, tempo: 0.8, still: 0.035, laut: 1.05 },
    gesten: { alle: 10, liste: [
      { dauer: 4.4,                                                   // reibt sich die kalte Nase warm
        pose: (s, c, T, K, u) => { const w = sin(u * 9) * s; K([s * (4.2 + 0.5 * w), 36 + 1.4 * w, 11.5], [-s * 0.42, 0.88, -0.05], [s * 0.85, 0.15, 0.4], [s, -0.6, 0.1]); return 'flach'; },
        finger: (c, s, h, i, j, u) => (i === 4 || !j ? 0 : 0.14 + 0.06 * sin(u * 9 * s - i * 0.6)), leib: (c, B, u) => { B.nx += 0.14; B.nz += 0.05 * sin(u * 4.5); } },
      { dauer: 5.6,                                                   // dirigiert ein Weihnachtslied
        pose: (s, c, T, K, u) => { const w = u * 3.8, x = sin(w), y = abs(sin(w)) - 0.5; K([s * (14 + 3.4 * x), 26 + 3.6 * y, 13], [s * (0.1 + 0.3 * x), 0.75, 0.5], [-s * 0.1, 0.5, -0.7], [s, -0.2, -0.1]); return s > 0 ? 'zeigt' : 'offen'; },
        finger: (c, s, h, i, j, u) => (i === 4 ? 0 : s > 0 ? (i < 3 && j ? 0.45 : j ? 0.08 * sin(u * 7.6) : 0) : j ? 0.14 + 0.16 * sin(u * 3.8 - i * 0.7) : 0), leib: (c, B, u) => { B.nz += 0.12 * sin(u * 3.8); B.nx -= 0.08; B.rz += 0.03 * sin(u * 3.8); } },
      { dauer: 4.2,                                                   // klopft sich Schnee von der Schulter
        pose: (s, c, T, K, u) => { if (s < 0) return ''; const w = abs(sin(u * 6.5)); K([-5.5 - 1.6 * w, 25.5 + 1.6 * w, 7 + 2 * w], [-0.85, 0.42, -0.1], [0.3, 0.55, 0.75], [1, -0.4, 0.4]); return 'offen'; },
        finger: (c, s, h, i, j, u) => (s < 0 || i === 4 || !j ? 0 : -0.25 * puls(u * 6.5 - i * 0.3)), leib: (c, B, u) => { B.ny -= 0.42; B.nx += 0.2; B.nz -= 0.1; } },
      { dauer: 4.8,                                                   // haucht in die hohlen Hände
        pose: (s, c, T, K, u) => { K([s * 3.3, 28.6, 14.5], [-s * 0.35, 0.92, 0.12], [s * 0.7, -0.2, 0.7], [s, -0.5, 0.1]); return 'greift'; },
        finger: (c, s, h, i, j, u) => (i === 4 ? (j === 0 ? -0.15 : 0) : j ? 0.05 * sin(u * 5 - i) - 0.08 : 0), leib: (c, B, u) => { B.nx += 0.22 + 0.06 * puls(u * 2.2); B.s += 0.012 * sin(u * 4.4); } }
    ] }
  },
  /* Der Weihnachtsmann hat Zeit, aber die Liste ist lang. */
  santa: {
    finger: { spiel: ['trommelt', 'welle', 'knetet', 'tippt'], pause: 5.5, tempo: 0.8, still: 0.03, laut: 1 },
    gesten: { alle: 11, liste: [
      { dauer: 5.6,                                                   // schreibt auf der Handfläche seine Liste
        pose: (s, c, T, K, u) => { if (s < 0) { K([-5.5, 17, 16.5], [0.55, 0.42, 0.62], [0.1, -0.8, 0.55], [-1, -0.2, 0]); return 'flach'; } const z = u * 1.3 % 1, zeile = floor(u * 1.3) % 3; K([3.4 - 0.8 + 3.2 * z, 23.4 - zeile * 0.9 + 0.35 * sin(u * 17), 17.5], [-0.62, -0.5, 0.2], [0.35, 0.65, 0.65], [1, 0, 0]); return 'greift'; },
        finger: (c, s, h, i, j, u) => (s < 0 ? 0 : i === 3 && j ? -0.12 + 0.09 * sin(u * 17) : i === 4 && j > 1 ? 0.08 * sin(u * 17) : 0), leib: (c, B, u) => { B.nx += 0.24; B.nz -= 0.06; B.ny *= 0.2; } },
      { dauer: 4.8,                                                   // zwirbelt die Schnurrbartspitze
        pose: (s, c, T, K, u) => { if (s < 0) return ''; K([9.6 + 0.4 * cos(u * 8), 32.5 + 0.4 * sin(u * 8), 12.5], [-0.66, 0.68, -0.22], [0.5, 0.05, 0.85], [1, -0.6, 0.1]); return 'greift'; },
        finger: (c, s, h, i, j, u) => (s < 0 ? 0 : i === 4 ? (j ? 0.14 * sin(u * 8) : 0) : i === 3 ? (j ? 0.16 * sin(u * 8 + 1.6) : 0) : j ? 0.2 : 0), leib: (c, B, u) => { B.nz += 0.09; B.ny += 0.1; B.nx -= 0.04; } },
      { dauer: 4.4,                                                   // reibt sich die Hände warm
        pose: (s, c, T, K, u) => { const w = sin(u * 7.2) * s; K([s * 2.5, 19 + w * 1.7, 17], [-s * 0.14, 0.72, 0.62], [s, 0.1, 0.05], [s, -0.3, -0.1]); return 'flach'; },
        finger: (c, s, h, i, j, u) => (i === 4 || !j ? 0 : 0.07 + 0.08 * sin(u * 7.2 * s - i * 0.7)), leib: (c, B, u) => { B.nx += 0.06; B.y += 0.4 * sin(u * 7.2); B.rz += 0.02 * sin(u * 3.6); } },
      { dauer: 4.6,                                                   // tätschelt den Bauch, zufrieden mit dem Plätzchen
        pose: (s, c, T, K, u) => { const p = puls(u * 4.6 + (s > 0 ? 0 : PI / 2)); K([s * 8.4, 11.5 + 0.8 * p, 13 + 2.2 * p], [-s * 0.88, 0.2, 0.2], [s * 0.15, 0.35, 0.9], [s, 0, -0.2]); return 'flach'; },
        finger: (c, s, h, i, j, u) => (i === 4 || !j ? 0 : -0.16 * puls(u * 4.6 + (s > 0 ? 0 : PI / 2) - i * 0.25)), leib: (c, B, u) => { B.nx -= 0.06; B.nz += 0.05 * sin(u * 2.3); } }
    ] }
  },
  /* Frida denkt mit den Händen: Wolle, Locken, Brille. */
  frida: {
    finger: { spiel: ['welle', 'geht', 'reibt', 'trommelt'], pause: 3.8, tempo: 1.05, still: 0.035, laut: 1 },
    gesten: { alle: 8.5, liste: [
      { dauer: 4.8,                                                   // wickelt sich eine Locke um den Finger
        pose: (s, c, T, K, u) => { if (s < 0) return ''; K([12.6 + 0.5 * cos(u * 4.5), 31 + 0.5 * sin(u * 4.5), 4.5], [-0.35, 0.92, -0.1], [0.75, 0.1, 0.65], [1, -0.7, 0.1]); return 'zeigt'; },
        finger: (c, s, h, i, j, u) => (s < 0 ? 0 : i === 3 ? [0.16 * sin(u * 4.5), 0.25 + 0.25 * cos(u * 4.5), 0.35, 0.2][j] : i < 3 && j ? 0.3 : 0), leib: (c, B, u) => { B.nz += 0.12; B.nx += 0.04; } },
      { dauer: 5.4,                                                   // strickt in Gedanken
        pose: (s, c, T, K, u) => { const w = u * 6.4 + (s > 0 ? 0 : PI); K([s * 6.6 + 0.5 * cos(w), 15.6 + 0.8 * sin(w), 13], [-s * 0.62, 0.35 + 0.12 * sin(w), 0.75], [s * 0.3, 0.92, 0.1], [s, -0.2, -0.2]); return 'greift'; },
        finger: (c, s, h, i, j, u) => { const w = u * 6.4 + (s > 0 ? 0 : PI); return i === 3 ? (j ? -0.22 + 0.3 * sin(w) : 0) : i === 4 ? (j === 2 ? 0.2 * sin(w + 1) : 0) : j ? 0.12 * sin(w - i * 0.5) + 0.08 : 0; }, leib: (c, B, u) => { B.nx += 0.2; B.nz *= 0.4; B.ny *= 0.3; } },
      { dauer: 3.2,                                                   // schiebt die Brille hoch
        pose: (s, c, T, K, u) => { if (s > 0) return ''; const h = rampe(0.8, 1.15, u); K([-7.6, 34.4 + 1.3 * h, 10.6], [0.46, 0.88, -0.2], [-0.7, 0.1, 0.7], [-1, -0.8, 0.1]); return 'zeigt'; },
        finger: (c, s, h, i, j, u) => (s > 0 ? 0 : i < 3 && j && i !== 4 ? 0.45 : i === 3 && j === 1 ? -0.1 * rampe(0.8, 1.15, u) : 0), leib: (c, B, u) => { B.nx += 0.08 - 0.14 * rampe(0.8, 1.2, u); B.nz *= 0.5; } },
      { dauer: 4.6,                                                   // Hände unterm Kinn verschränkt, die Finger klimpern
        pose: (s, c, T, K, u) => { K([s * 3.3, 22.6 + 0.3 * sin(u * 2), 10.5], [-s * 0.72, 0.62, 0.18], [s * 0.45, 0.35, 0.85], [s, -0.8, 0.2]); return 'ruhe'; },
        finger: (c, s, h, i, j, u) => (i === 4 ? 0 : j === 1 ? -0.34 * puls(u * 4.4 - i * 0.7 - (s > 0 ? 0 : 1.4)) : j === 2 ? 0.1 : 0), leib: (c, B, u) => { B.nz += 0.1 * sin(u * 1.4); B.nx -= 0.03; } }
    ] }
  },
  /* Hannes hat Hände wie Schraubstöcke und geht sorgsam mit ihnen um. */
  oskar: {
    finger: { spiel: ['knetet', 'trommelt', 'reckt', 'reibt'], pause: 6, tempo: 0.7, still: 0.025, laut: 1 },
    gesten: { alle: 11, liste: [
      { dauer: 4.4,                                                   // knetet die Faust in der Hand, lässt die Knöchel knacken
        pose: (s, c, T, K, u) => { const d = 0.8 * puls(u * 2.6); if (s < 0) { K([-4.6 + d, 20, 15.5], [0.75, 0.5, 0.35], [-0.5, 0.2, 0.8], [-1, 0, -0.1]); return 'greift'; } K([4.8 - d, 20, 14.5], [-0.8, 0.45, 0.3], [0.45, 0.75, 0.2], [1, 0, -0.1]); return 'faust'; },
        finger: (c, s, h, i, j, u) => (s > 0 ? 0 : i === 4 || !j ? 0 : 0.2 * puls(u * 2.6 - i * 0.2)), leib: (c, B, u) => { B.nz += 0.1 * sin(u * 2.6); B.rx += 0.03; } },
      { dauer: 5,                                                     // kämmt sich mit den Fingern den Bart
        pose: (s, c, T, K, u) => { if (s < 0) return ''; const z = (u * 0.75) % 1, ab = rampe(0, 0.7, z), weg = puls(z * PI) * 0 + rampe(0.7, 0.85, z) * (1 - rampe(0.85, 1, z)); K([5.6, 29 - 9 * ab * (1 - rampe(0.72, 1, z)), 13 + 3 * weg], [-0.72, 0.5, -0.1], [0.25, 0.1, 0.95], [1, -0.4, 0.1]); return 'greift'; },
        finger: (c, s, h, i, j, u) => (s < 0 || i === 4 ? 0 : j === 0 ? (i - 1.5) * 0.14 : -0.1 + 0.12 * sin(u * 4.7 - i * 0.4)), leib: (c, B, u) => { B.nx -= 0.08; B.nz += 0.06; B.ny += 0.08; } },
      { dauer: 4.8,                                                   // hakt die Daumen in die Hosenträger und wippt
        pose: (s, c, T, K, u) => { const z = rampe(2.6, 3.2, u) * (1 - rampe(3.3, 3.36, u)); K([s * (13.4 + 0.6 * z), 16.5, 8.5 + 3 * z], [-s * 0.8, 0.5, 0.2], [s * 0.2, 0.25, 0.95], [s, -0.2, -0.3]); return 'greift'; },
        finger: (c, s, h, i, j, u) => (i === 4 ? (j === 0 ? 0.3 : j === 2 ? 0.2 : 0) : j === 1 ? -0.3 * puls(u * 3.4 - i * 0.6) * (u < 2.6 ? 1 : 0) : 0), leib: (c, B, u) => { B.rx -= 0.05; B.y += 0.7 * abs(sin(u * 2.4)); B.rz += 0.03 * sin(u * 2.4); } },
      { dauer: 4.4,                                                   // schnippt sich einen Span vom Ärmel
        pose: (s, c, T, K, u) => { if (s < 0) { T([-13, 2.6, 13.5], [0.6, 0, 0.8], [0, 1, 0], [-1, 0.1, -0.3]); return 'faust'; } const e = rampe(1.7, 2.1, u); K([-7.5 + 1.2 * e, 15.5 + 0.8 * e, 17], [-0.86, -0.12, 0.05], [0.1, 0.75, 0.65], [1, 0.1, 0]); return u % 1.9 < 1.5 ? 'spannt' : 'offen'; },
        finger: () => 0, leib: (c, B, u) => { B.ny -= 0.32; B.nx += 0.22; B.nz -= 0.06; } }
    ] }
  }
};
for (const w in HAENDE) if (WESEN[w]) Object.assign(WESEN[w], HAENDE[w]);
export { WESEN };
export * from './gesten.js';
