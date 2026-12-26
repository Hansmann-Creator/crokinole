/* Was die Hände tun, wenn nichts los ist: je Figur eigene kleine Gesten und ihr eigenes Fingerspiel.
   gesten.liste: { dauer in Sekunden, pose(s, c, tisch, koerper, u) wie in wesen.js, finger(c, s, haltung, i, j, u) was je Fingergelenk dazukommt, leib(c, B, u) }.
   u: Sekunden seit Beginn der Geste. Gibt pose nichts zurück, bleibt diese Hand, wo sie sonst ruht.
   finger.spiel: womit die liegende Hand spielt (SPIEL in bewegung.js), pause: Sekunden dazwischen, laut: wie ausladend. */
import { WESEN } from './gesten.js';
const { sin, cos, abs, max, min, PI } = Math;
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
  }
};
for (const w in HAENDE) if (WESEN[w]) Object.assign(WESEN[w], HAENDE[w]);
export { WESEN };
export * from './gesten.js';
