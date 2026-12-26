/* Fünf Emotes, die sich an den anderen richten: kuss, zunge, duda (auf den anderen zeigen: „du bist der Beste“), bizeps und der Handschlag.
   Der Handschlag hat zwei Teile: five hält die Hand hin und wartet, schlag schlägt ein. Wann was läuft, steht in handschlag.js.
   Jede Figur auf ihre eigene Art; Aufbau und Einheiten wie in wesen.js. Dazu das Beiwerk am Kopf: Zunge, Kussmund und Herzen.
   Kommt eine Figur mit anderem Körper dazu, braucht sie hier eigene Haltungen. */
import { WESEN } from './regung.js';
const { sin, cos, abs, max, min, PI } = Math, W = WESEN;
const rampe = (a, b, x) => { const u = max(0, min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const auf = (t, n) => max(0, sin(t * n)), misch = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const LOS = 0.75;                         // Sekunden, bis der Kuss losfliegt
export const TREFF = 0.45;                // so lange nach dem Beginn von schlag treffen sich die Hände
export const WARTET = 6;                  // so lange hält die Figur die Hand hin; danach klatscht sie mit sich selbst ab

/* Hand am Mund, dann nach vorn geöffnet, Handfläche nach oben. m: Ort am Mund, w: wohin sie sich öffnet, d: Beginn später um d */
const pusten = (s, c, K, m, w, d = 0) => { const k = rampe(LOS + d, LOS + 0.3 + d, c.T); K(misch(m, w, k), misch([-s * 0.6, 0.8, -0.1], [s * 0.25, 0.25, 1], k), misch([s * 0.25, 0.1, 1], [0, -1, 0.3], k), [s, -0.6, 0]); return k > 0.4 ? 'flach' : 'greift'; };
/* Zeigefinger (oder Pfote) auf den anderen */
const hin = (s, K, p, q = 0) => { K(p, [-s * 0.16, 0.1 + q, 1], [s, 0.25, 0.1], [s, -0.5, -0.1]); return 'pistole'; };
const daumen = (s, K, p) => { K(p, [-s, 0.05, 0.2], [s * 0.2, 0.05, 1], [s, -0.6, -0.1]); return 'daumen'; };
/* Arm angespannt: Ellbogen nach außen, Faust neben dem Kopf, Handfläche zum Kopf */
const spannt = (s, K, p, kipp = 0.45) => { K(p, [-s * kipp, 0.85, 0.05], [s * 0.5, 0.35, -0.75], [s, -0.35, 0]); return 'faust'; };
/* Handfläche zum anderen */
const palme = (s, K, p, kipp = 0) => { K(p, [kipp, 1, 0.1], [0, 0.1, -1], [s, -0.7, 0]); return 'offen'; };

/* mund: Hand am Mund; offen: wo der Kuss hinfliegt; zeig: wo die zeigende Hand ist; arm: Faust beim Anspannen; hoch: wo die Hand beim Handschlag steht (immer
   die rechte der Figur, vom Spieler aus links); stoss: wie weit sie beim Einschlagen nach vorn schnellt */
const MASS = {
  baer: { mund: [4, 28.5, 19], offen: [13, 27, 29], zeig: [16, 30, 26], arm: [25, 42, 0], hoch: [-20, 39, 13], stoss: 15 },
  hase: { mund: [2.6, 17.4, 13.4], offen: [8, 18, 20], zeig: [9, 19, 17], arm: [14.5, 25, 1], hoch: [-11, 28, 8], stoss: 12 },
  fuchs: { mund: [3.6, 29.5, 15.8], offen: [13, 30, 24], zeig: [14, 30, 20], arm: [19, 37, 0], hoch: [-17, 38, 11], stoss: 14 },
  katze: { mund: [3.4, 31, 13.6], offen: [10, 29, 21], zeig: [9, 26, 18], arm: [15, 32, 2], hoch: [-13, 34, 9], stoss: 11 },
  rentier: { mund: [5, 32, 21], offen: [13, 30, 27], zeig: [14, 31, 25], arm: [20, 42, 4], hoch: [-18, 39, 13], stoss: 14 },
  santa: { mund: [4, 29.5, 17], offen: [14, 28, 26], zeig: [15, 29, 24], arm: [24, 38, 2], hoch: [-19, 35, 12], stoss: 14 },
  oskar: { mund: [4, 40, 20], offen: [16, 38, 28], zeig: [17, 39, 25], arm: [26, 48, -2], hoch: [-20, 47, 12], stoss: 15 },
  frida: { mund: [4, 30.6, 13.6], offen: [12, 29, 22], zeig: [11, 29, 18], arm: [16, 37, 0], hoch: [-14, 36, 9], stoss: 12 }
};
const seite = (s, p, dx = 0, dy = 0, dz = 0) => [s * (p[0] + dx), p[1] + dy, p[2] + dz];
const ruht = (w, s, T, K) => W[w].pose.ruhig(s, { t: 0, T: 0 }, T, K);

const NEU = {
  /* Bruno: langsam und mit der ganzen Masse. Der Kuss kommt aus beiden Pranken. */
  baer: {
    mood: {
      kuss(c, B) { const k = rampe(LOS, LOS + 0.4, c.T); B.nx += 0.14 - 0.3 * k; B.rx += 0.06 * k; B.y += 1.4 * k; },
      zunge(c, B) { B.nz += 0.22; B.nx -= 0.08; B.rz += 0.04 * sin(c.T * 3); B.y += 0.8; },
      duda(c, B) { B.nx += 0.14 * auf(c.T, 4.2) - 0.06; B.ry += 0.1; B.rx += 0.06; },
      bizeps(c, B) { const k = auf(c.T, 3.6); B.y += 1.5 + 1.2 * k; B.rx -= 0.12; B.nx -= 0.1; B.s += 0.02 * k; B.rz += 0.05 * sin(c.T * 1.8); }
    },
    pose: {
      kuss: (s, c, T, K) => pusten(s, c, K, seite(s, MASS.baer.mund), seite(s, MASS.baer.offen, 6)),
      zunge: (s, c, T, K) => { K([s * 22, 43 + 1.2 * sin(c.T * 7 + s), 4], [-s * 0.3, 1, 0], [0, 0.1, -1], [s, -0.5, 0]); return 'offen'; },      // Pranken an die Ohren
      duda: (s, c, T, K) => { if (s < 0) { K([-9, 17 + 1.5 * auf(c.T, 8.4), 13], [0.8, 0.15, 0.2], [0, 0.2, 1], [-1, 0, -0.3]); return 'flach'; } return hin(s, K, seite(s, MASS.baer.zeig, 0, 0, 2 * auf(c.T, 4.2))); },      // die andere Pranke aufs Herz
      bizeps: (s, c, T, K) => spannt(s, K, seite(s, MASS.baer.arm, -1.5 * auf(c.T, 3.6)))
    }
  },
  /* Hanni: alles doppelt und im Hüpfen, beim Anspannen zittert sie vor Mühe. */
  hase: {
    mood: {
      kuss(c, B) { const k = rampe(LOS, LOS + 0.2, c.T); B.ny *= 0.1; B.y += 5 * k * abs(sin((c.T - LOS) * 5.5)) - 1 * (1 - k); B.nx -= 0.14 * k; B.s += 0.04 * k; },
      zunge(c, B) { B.ny *= 0.1; B.nz += 0.2 * sin(c.T * 8); B.y += 1.6 * abs(sin(c.T * 8)); },
      duda(c, B) { B.ny *= 0.1; B.y += 4 * abs(sin(c.T * 6)); B.rx += 0.08; B.s += 0.03; },
      bizeps(c, B) { B.ny *= 0.1; B.y += 1 + 0.25 * sin(c.T * 40); B.s += 0.05; B.nx -= 0.1; B.nz += 0.02 * sin(c.T * 37); }
    },
    pose: {
      kuss: (s, c, T, K) => pusten(s, c, K, seite(s, MASS.hase.mund), seite(s, MASS.hase.offen, 4, 2 * auf(c.T - LOS, 11)), s > 0 ? 0.12 : 0),
      zunge: (s, c, T, K) => { K([s * (11.5 + 1.2 * sin(c.T * 16)), 25, 5], [s * (0.1 + 0.4 * sin(c.T * 16)), 1, 0.1], [0, 0.1, -1], [s, -0.6, 0]); return 'offen'; },
      duda: (s, c, T, K) => hin(s, K, seite(s, MASS.hase.zeig, 0, 0, 2.4 * auf(c.T * 6 + (s > 0 ? PI : 0), 1))),
      bizeps: (s, c, T, K) => { c.d = [0.35 * sin(c.T * 41 + s), 0.3 * sin(c.T * 37), 0]; return spannt(s, K, seite(s, MASS.hase.arm)); }
    }
  },
  /* Fips: ein Kuss mit Schwung aus dem Handgelenk, lange Nase, zwei Fingerpistolen, und am Muskel lässt er fühlen. */
  fuchs: {
    mood: {
      kuss(c, B) { const k = rampe(LOS, LOS + 0.25, c.T); B.ny *= 0.3; B.ry += -0.16 + 0.3 * k; B.nz += 0.14 - 0.3 * k; B.nx += 0.06 - 0.16 * k; B.y += 1.2 * k; },
      zunge(c, B) { B.ny *= 0.3; B.nz += 0.18 * sin(c.T * 4.5); B.rx += 0.12; B.z += 2; B.y += 0.8 * abs(sin(c.T * 4.5)); },
      duda(c, B) { const k = sin(c.T * 7); B.ny *= 0.3; B.rz += 0.07 * k; B.nz -= 0.12 * k; B.rx -= 0.06; B.nx += 0.06 * abs(k); },
      bizeps(c, B) { B.ny *= 0.3; B.ny += 0.34; B.nz += 0.1; B.rz -= 0.05; B.y += 1.4 + 0.6 * auf(c.T, 6); }
    },
    pose: {
      kuss: (s, c, T, K) => (s > 0 ? pusten(s, c, K, seite(s, MASS.fuchs.mund), seite(s, MASS.fuchs.offen, 4)) : ruht('fuchs', s, T, K)),
      zunge: (s, c, T, K) => { if (s < 0) return ruht('fuchs', s, T, K); const w = 0.35 * sin(c.T * 13); K([3.2, 31, 19.5], [0.75, 0.6 + w, 0.35], [0.1, 0.5, -0.85], [1, -0.5, 0]); return 'offen'; },      // lange Nase, die Finger flattern
      duda: (s, c, T, K) => { const k = auf(c.T * 7 + (s > 0 ? PI : 0), 1); return hin(s, K, seite(s, MASS.fuchs.zeig, 0, 4 * k, 3 - 3 * k), 0.4 * k); },
      bizeps: (s, c, T, K) => { if (s > 0) return spannt(s, K, seite(s, MASS.fuchs.arm, -1.2 * auf(c.T, 6))); K([6, 27 + 0.8 * sin(c.T * 12), 12], [0.85, 0.15, -0.35], [-0.2, 0.2, 1], [-1, -0.3, 0.2]); return 'zeigt'; }      // tippt an den eigenen Muskel
    }
  },
  /* Minka: sparsam. Ein Kuss von oben herab, nur die Zungenspitze, ein anerkennendes Tätscheln der Luft, und den Muskel betrachtet sie selbst. */
  katze: {
    mood: {
      kuss(c, B) { const k = rampe(LOS, LOS + 0.5, c.T); B.nz += 0.12 - 0.26 * k; B.nx -= 0.1 * k; B.ny += 0.12 * k; B.y += 1 + k; },
      zunge(c, B) { B.ny -= 0.26; B.nx -= 0.16; B.nz -= 0.1; B.y += 1.6; },
      duda(c, B) { B.nx += 0.16 * auf(c.T, 3) - 0.1; B.y += 1.4; B.nz += 0.08; },
      bizeps(c, B) { B.ny += 0.36; B.nz += 0.14; B.y += 2.4; B.s += 0.03; B.nx -= 0.04 + 0.06 * auf(c.T, 2.4); }
    },
    pose: {
      kuss: (s, c, T, K) => (s < 0 ? pusten(s, c, K, seite(s, MASS.katze.mund), seite(s, MASS.katze.offen)) : ruht('katze', s, T, K)),
      zunge: (s, c, T, K) => ruht('katze', s, T, K),
      duda: (s, c, T, K) => { if (s > 0) return ruht('katze', s, T, K); const k = auf(c.T, 6); K(seite(s, MASS.katze.zeig, 0, 2.5 * k), [0.1, 0.25 * k, 1], [0, 1, -0.2 * k], [-1, -0.3, -0.2]); return 'flach'; },
      bizeps: (s, c, T, K) => (s > 0 ? spannt(s, K, seite(s, MASS.katze.arm), 0.3) : ruht('katze', s, T, K))
    }
  },
  /* Rudi küsst mit dem ganzen Hals, die Zunge hängt seitlich heraus, beim Loben nickt das Geweih. */
  rentier: {
    mood: {
      kuss(c, B) { const k = rampe(0.2, LOS, c.T) * (1 - rampe(LOS + 0.1, LOS + 0.7, c.T)); B.nx += -0.22 * k; B.rx += 0.24 * k; B.z += 6 * k; B.y -= 2 * k; },
      zunge(c, B) { B.nz += 0.26 * sin(c.T * 5); B.nx -= 0.1; B.y += 1 + abs(sin(c.T * 5)); },
      duda(c, B) { B.nx += 0.3 * auf(c.T, 5) - 0.12; B.y += 1; },
      bizeps(c, B) { B.y += 3 + 0.8 * auf(c.T, 5); B.nx -= 0.24; B.nz += 0.14 * sin(c.T * 2.5); B.rx -= 0.08; }
    },
    pose: {
      kuss: (s, c, T) => { T([s * 14, 2, 15], [-s * 0.2, -0.05, 1], [0, 1, 0], [s, 0.6, -0.2]); return 'flach'; },      // stützt sich auf und reckt den Hals
      zunge: (s, c, T, K) => { K([s * 19, 40 + 1.5 * sin(c.T * 10 + s), 12], [s * (0.1 + 0.25 * sin(c.T * 10)), 1, 0.1], [0, 0.1, -1], [s, -0.6, 0]); return 'offen'; },
      duda: (s, c, T, K) => (s < 0 ? hin(s, K, seite(s, MASS.rentier.zeig, 0, 0, 2 * auf(c.T, 5))) : ruht('rentier', s, T, K)),
      bizeps: (s, c, T, K) => spannt(s, K, seite(s, MASS.rentier.arm, 0, 1.4 * auf(c.T, 5)), 0.3)
    }
  },
  /* Der Weihnachtsmann: ein großväterlicher Kuss, streckt die Zunge nur verstohlen heraus, und beim Anspannen wackelt der Bauch. */
  santa: {
    mood: {
      kuss(c, B) { const k = rampe(LOS, LOS + 0.4, c.T); B.nx += 0.1 - 0.2 * k; B.rx += 0.05 * k; B.rz += 0.05 * k; B.y += k; },
      zunge(c, B) { B.ry += 0.2 * sin(c.T * 3); B.nx += 0.06; B.nz += 0.14; B.y += 0.7 * auf(c.T, 9); },
      duda(c, B) { B.nx += 0.16 * auf(c.T, 5) - 0.06; B.rx += 0.08; B.ry += 0.08; },
      bizeps(c, B) { const k = auf(c.T, 5); B.y += 1.6 * k + 0.6; B.rx -= 0.14; B.nx -= 0.12; B.rz += 0.06 * sin(c.T * 2.5); }
    },
    pose: {
      kuss: (s, c, T, K) => (s > 0 ? pusten(s, c, K, seite(s, MASS.santa.mund), seite(s, MASS.santa.offen, 5)) : W.santa.pose.lacht(s, { T: 0 }, T, K)),
      zunge: (s, c, T, K) => { K([s * 14.5, 34 + sin(c.T * 9 + s), 10], [-s * 0.1 + 0.25 * sin(c.T * 9), 1, 0.1], [0, 0.1, -1], [s, -0.5, 0]); return 'offen'; },
      duda: (s, c, T, K) => (s < 0 ? hin(s, K, seite(s, MASS.santa.zeig, 0, 0, 1.6 * auf(c.T, 5))) : daumen(s, K, [13, 25 + 1.6 * auf(c.T, 5), 19])),
      bizeps: (s, c, T, K) => (s > 0 ? spannt(s, K, seite(s, MASS.santa.arm)) : W.santa.pose.lacht(s, { T: c.T }, T, K))
    }
  },
  /* Hannes: der Kuss landet zuerst auf der eigenen Faust, gelobt wird mit beiden Händen, und die Muskeln küsst er selbst. */
  oskar: {
    mood: {
      kuss(c, B) { const k = rampe(LOS, LOS + 0.25, c.T); B.ry += 0.1 * k; B.nx += 0.08 - 0.16 * k; B.rx += 0.06 * k; B.y += 0.8 * k; },
      zunge(c, B) { B.nz += 0.12 * sin(c.T * 6); B.rx += 0.12; B.z += 2; B.y += 0.5; },
      duda(c, B) { const k = auf(c.T, 4.6); B.nx += 0.12 * k - 0.05; B.rx += 0.06 * k; B.y += 0.8; },
      bizeps(c, B) { const k = rampe(1.2, 1.5, c.T) * (1 - rampe(2.1, 2.4, c.T)); B.y += 2.5; B.rx -= 0.08; B.ny += 0.7 * k; B.nz -= 0.24 * k; B.nx += 0.1 * k + 0.03 * auf(c.T, 9) * (1 - k); }
    },
    pose: {
      kuss: (s, c, T, K) => (s < 0 ? pusten(s, c, K, seite(s, MASS.oskar.mund), seite(s, MASS.oskar.offen)) : W.oskar.pose.winkt(1, c, T, K)),
      zunge: (s, c, T, K) => { K([s * 21, 53 + 0.8 * sin(c.T * 12 + s), 4], [s * (0.15 + 0.2 * sin(c.T * 12)), 1, 0], [0, 0.1, -1], [s, -0.3, 0]); return 'offen'; },
      duda: (s, c, T, K) => (s < 0 ? hin(s, K, seite(s, MASS.oskar.zeig, 0, 0, 2 * auf(c.T, 4.6))) : daumen(s, K, [15, 37 + 1.4 * auf(c.T, 4.6), 21])),
      bizeps: (s, c, T, K) => spannt(s, K, seite(s, MASS.oskar.arm, -1.4 * auf(c.T, 5)))
    }
  },
  /* Frida: zwei Hände voller Küsse, Segelohren, tanzt beim Loben, und den Arm präsentiert sie wie auf dem Plakat. */
  frida: {
    mood: {
      kuss(c, B) { const k = rampe(LOS, LOS + 0.3, c.T); B.nz += -0.12 + 0.3 * k; B.nx += 0.1 - 0.2 * k; B.y += 2 * k; B.rx += 0.08 * k; },
      zunge(c, B) { B.nz += 0.2 * sin(c.T * 6); B.rx += 0.1; B.y += abs(sin(c.T * 6)); },
      duda(c, B) { const w = sin(c.T * 6); B.x += 1.8 * w; B.rz += 0.08 * w; B.nz -= 0.14 * w; B.y += 1 + 0.8 * abs(w); },
      bizeps(c, B) { B.nz -= 0.1; B.ny += 0.12; B.nx += 0.04 * auf(c.T, 5); B.y += 1.6; B.rz -= 0.03; }
    },
    pose: {
      kuss: (s, c, T, K) => pusten(s, c, K, seite(s, MASS.frida.mund), seite(s, MASS.frida.offen, 4), s > 0 ? 0 : 0.08),
      zunge: (s, c, T, K) => { K([s * 11.5, 34, 5], [s * (0.35 + 0.4 * sin(c.T * 14)), 1, 0.1], [0, 0.1, -1], [s, -0.7, 0]); return 'offen'; },      // Daumen an die Ohren, die Hände wedeln
      duda: (s, c, T, K) => { const k = auf(c.T * 6 + (s > 0 ? PI : 0), 1); return hin(s, K, seite(s, MASS.frida.zeig, 0, 2 * k, 2.5 * k)); },
      bizeps: (s, c, T, K) => { if (s < 0) return spannt(s, K, seite(s, MASS.frida.arm), 0.35); K([-9, 26, 10], [-0.9, 0.15, -0.2], [0.1, 0.3, 1], [1, -0.4, 0.1]); return 'greift'; }      // Hand am eigenen Oberarm
    }
  }
};

/* Handschlag: das Hinhalten und Einschlagen. Wie eilig, wie federnd und was die andere Hand tut, kommt aus dem Wesen der Figur */
const LOCKT = { baer: 2.2, hase: 9, fuchs: 6, katze: 2.6, rentier: 4, santa: 3.4, oskar: 4.4, frida: 5.4 };
for (const w in NEU) {
  const M = MASS[w], n = LOCKT[w], k = NEU[w], hoch = 0.4 + 6 / n;
  k.mood.five = (c, B) => { const an = rampe(0, 0.35, c.T); B.ny *= 0.3; if (c.T > WARTET) return W[w].mood.klatscht(c, B); const u = auf(c.T, n); B.y += (1.6 + hoch * u) * an; B.nz += 0.1 * an; B.rx += 0.04 * an; B.nx -= 0.05 + 0.05 * u; B.ry += 0.08 * an; };
  k.mood.schlag = (c, B) => { const z = c.T - TREFF, vor = rampe(-0.16, 0, z) * (1 - rampe(0.05, 0.4, z)), aus = rampe(-0.45, -0.2, z) * (1 - rampe(-0.16, 0, z)); if (z > 0.75) return W[w].mood.jubelt(c, B); B.ny *= 0.3; B.ry += 0.3 * vor - 0.16 * aus; B.rx += 0.2 * vor - 0.06 * aus; B.z += 6 * vor - 2 * aus; B.y += 2; B.nx -= 0.12 * vor; };
  k.pose.five = (s, c, T, K) => {
    if (c.T > WARTET) return W[w].pose.klatscht(s, c, T, K);                                      // niemand schlägt ein: dann eben mit sich selbst
    if (s > 0) return ruht(w, s, T, K);
    const u = auf(c.T, n); return palme(s, K, [M.hoch[0], M.hoch[1] + 1.2 * u, M.hoch[2] + 2 * u], 0.12 * sin(c.T * n)); };
  k.pose.schlag = (s, c, T, K) => {
    const z = c.T - TREFF; if (z > 0.75) return W[w].pose.jubelt(s, c, T, K); if (s > 0) return ruht(w, s, T, K);
    const aus = rampe(-0.45, -0.2, z) * (1 - rampe(-0.16, -0.02, z)), vor = rampe(-0.16, 0, z) * (1 - 0.7 * rampe(0.06, 0.3, z)); c.d = [2 * vor, -1.5 * aus + 1.5 * vor, (M.stoss * vor - 5 * aus) * min(1, 1 / max(0.1, min(1, c.T * 4)))];
    return palme(s, K, M.hoch, 0.1 * vor); };
  /* Die eigene Hand, wie man sie selbst sieht (handschlag.js): kommt von unten rechts, schlägt zu, federt zurück. Die Kamera sitzt hinter der Schulter. */
  k.mood.ichschlag = () => {};
  k.pose.ichschlag = (s, c, T, K) => {
    if (s > 0) { T([40, -60, -30], [0, 0, 1], [0, 1, 0], [1, 0, 0]); return 'ruhe'; }
    const z = c.T - TREFF - 0.4, her = rampe(-0.62, -0.2, z), vor = rampe(-0.17, 0, z) * (1 - 0.55 * rampe(0.05, 0.3, z)), weg = rampe(0.32, 0.72, z);
    T([-13 + 4 * vor - 3 * weg, -12 + 42 * her + 3 * vor - 46 * weg, 10 + 6 * her + 13 * vor - 6 * weg], [0.12 - 0.1 * vor, 1, 0.25 - 0.2 * vor], [0, 0.2, -1], [-1, -0.7, 0]); return 'offen'; };
}
for (const w in NEU) for (const k of ['mood', 'pose']) Object.assign(W[w][k], NEU[w][k]);

/* Ohren und Schwänze */
const OHR = { kuss: -0.12, zunge: 0.35, duda: -0.15, bizeps: 0.1, five: -0.2, schlag: -0.25 };
for (const w of ['baer', 'fuchs', 'katze', 'rentier']) { const alt = W[w].ohr; W[w].ohr = (c, q, i, n) => { const z = alt(c, q, i, n), h = OHR[c.mood] || 0; if (h) { z[0] -= h * 0.35; z[1] -= q.s * h * 0.6; if (c.mood === 'zunge') z[1] += 0.18 * sin(c.T * 9) * q.s; } return z; }; }
{ const alt = W.hase.ohr; W.hase.ohr = (c, q, i, n) => { const m = c.mood, s = q.s; if (m === 'five') return [-0.04, -s * (0.05 + (s < 0 ? 0 : [0.05, 0.1, 0.5, 0.4][i] * auf(c.T, 4.5)))]; if (m === 'zunge') return [0.05, -s * (0.25 + 0.3 * sin(c.T * 8 - i * 0.6) * s)]; if (m === 'schlag' || m === 'duda' || m === 'bizeps') return [-0.03, -s * 0.05 + 0.12 * sin(c.T * 12 - i)]; if (m === 'kuss') return [[0.1, 0.2, 0.3, 0.2][i], -s * 0.12]; return alt(c, q, i, n); }; }
{ const f = W.fuchs.schwanz; W.fuchs.schwanz = (c, q, i, n) => { const z = f(c, q, i, n), v = { kuss: 5, zunge: 9, duda: 7, bizeps: 4, five: 7, schlag: 10 }[c.mood]; if (v) z[1] = 0.13 * sin(c.T * v - i * 0.7) * (0.4 + i / n); return z; }; }
{ const alt = W.santa.eigen; W.santa.eigen = (c, T, w) => { alt(c, T, w); if (c.mood !== 'bizeps' && c.mood !== 'schlag') return; const k = 1 + 0.045 * sin(c.T * 17) * (0.4 + 0.6 * auf(c.T, 5)); w[0].scale.set(k, 1, k); w[1].scale.set(1 / k, 1, 1 / k); }; }

/* ---------- Beiwerk am Kopf: Zunge, Kussmund, Herzen ----------
   Sichtbar nur, solange das Emote läuft; die Netze teilen sich alle Figuren. o.mund: [Höhe des Kussmunds, Größe, wie weit aus dem Gesicht, Höhe der Zunge] im Raum des Kopfes, o.zunge: wie groß sie ist */
let bau = null;
function netze(THREE) {
  if (bau) return bau;
  const n = 14, m = 12, P = [], C = [], X = [];                        // Zunge: ein flacher, vorn runder Lappen, der sich nach unten biegt, mit einer Rinne in der Mitte
  for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) {
    const t = i / n, w = j / m * 2 * PI, b = (0.82 + 0.3 * sin(t * 2.6)) * Math.sqrt(max(0, 1 - max(0, (t - 0.62) / 0.38) ** 2)), d = 0.34 * Math.sqrt(max(0.02, 1 - t * t)), a = min(1.35, t * 2.1), x = cos(w) * b, h = sin(w) * d - (sin(w) > 0 ? 0.16 * Math.exp(-((x / 0.22) ** 2)) * (1 - t * 0.6) : 0);
    const l = t * 3.4, z = a < 1.35 ? sin(a) / 1.35 * 2.2 : 1.59 + (l - 2.19) * cos(1.35) * 1, y = a < 1.35 ? -(1 - cos(a)) / 1.35 * 2.2 : -1.27 - (l - 2.19) * sin(1.35); P.push(x, y + h * cos(a), z + h * sin(a)); const f = 0.72 + 0.28 * t - (sin(w) > 0 ? 0.2 * Math.exp(-((x / 0.2) ** 2)) : 0); C.push(f, f, f); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; X.push(a, b, a + m, b, b + m, a + m); }
  const zunge = new THREE.BufferGeometry(); zunge.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); zunge.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); zunge.setIndex(X); zunge.computeVertexNormals();
  const mund = new THREE.TorusGeometry(0.62, 0.4, 12, 22); { const p = mund.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), w = Math.atan2(y, x), r = 1 + 0.07 * cos(w * 7) - 0.14 * Math.exp(-(((w - PI / 2) / 0.3) ** 2)); p.setXYZ(i, x * r * 1.05, y * r * 0.95, p.getZ(i) * 1.25); } mund.computeVertexNormals(); }
  const h = new THREE.Shape(); h.moveTo(0, -1); h.bezierCurveTo(-0.35, -0.62, -1.08, -0.2, -1.08, 0.38); h.bezierCurveTo(-1.08, 0.98, -0.28, 1.12, 0, 0.5); h.bezierCurveTo(0.28, 1.12, 1.08, 0.98, 1.08, 0.38); h.bezierCurveTo(1.08, -0.2, 0.35, -0.62, 0, -1);
  const herz = new THREE.ExtrudeGeometry(h, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 0.2, bevelSegments: 5, curveSegments: 10 }); herz.center();
  const stoff = (c, e) => new THREE.MeshStandardMaterial({ color: c, emissive: e, roughness: 0.34, envMapIntensity: 0.9 });
  const zm = stoff('#ef6d78', '#5a1016'); zm.vertexColors = true;
  return (bau = { zunge, mund, herz, zm, lm: stoff('#e2636b', '#4a0c10'), hm: stoff('#e8233a', '#8a0a18'), rm: new THREE.MeshBasicMaterial({ color: '#3a0a0c' }) });
}
export function beiwerk(THREE, o) {
  let da = null; const { group, kopf, mund: [y, gr, vor, yz = y], flaeche } = o, Q = new THREE.Vector3(), start = [];
  function baue() {
    const N = netze(THREE), mk = (p, g, m, sch) => { const q = new THREE.Mesh(g, m); q.visible = false; q.castShadow = !!sch; q.layers.mask = kopf.layers.mask; p.add(q); return q; }, z = flaeche(0, y) + vor, zz = flaeche(0, yz) + vor;
    da = { z, zz, zunge: mk(kopf, N.zunge, N.zm), mund: mk(kopf, N.mund, N.lm), loch: mk(kopf, new THREE.CircleGeometry(0.5, 14), N.rm), herzen: [0, 1, 2].map(() => mk(group, N.herz, N.hm, true)) };
    group.traverse((q) => { if (q.isMesh && q !== da.mund && da.maske === undefined && !da.herzen.includes(q) && q !== da.zunge && q !== da.loch) da.maske = q.layers.mask; }); for (const q of [da.zunge, da.mund, da.loch, ...da.herzen]) q.layers.mask = da.maske;      // kleine eigene Figur: eigene Ebene (eigen.js)
  }
  return (mood, T) => {
    const k = mood === 'kuss', zu = mood === 'zunge'; if (!da) { if (!k && !zu) return; baue(); }
    const { zunge, mund, loch, herzen, z, zz } = da; zunge.visible = zu && T > 0.12; mund.visible = loch.visible = k && T > 0.08 && T < 1.5;
    if (zu) { const raus = rampe(0.12, 0.38, T) * (1 - rampe(2.3, 2.5, T)), klein = o.zunge || 1; zunge.position.set(0, yz - 0.2 * gr, zz - 0.9 * gr); zunge.scale.set(gr * klein, gr * klein, gr * klein * max(0.05, raus) * (1 + 0.1 * sin(T * 11))); zunge.rotation.set(0.12 * sin(T * 11) - 0.12, 0, 0.22 * sin(T * 5.5)); }
    if (k) {
      const auf = rampe(0.08, 0.4, T) * (1 - rampe(LOS + 0.35, 1.5, T)), sp = 0.55 + 0.45 * auf + 0.22 * Math.exp(-(((T - LOS + 0.05) / 0.09) ** 2)); mund.position.set(0, y, z + 0.25 * gr * auf); mund.scale.set(gr * sp, gr * sp, gr * (0.5 + 0.7 * auf)); loch.position.set(0, y, z + 0.3 * gr * auf); loch.scale.setScalar(gr * sp * 0.8);
      herzen.forEach((h, i) => { const u = (T - LOS - i * 0.24) / 1.25; h.visible = u > 0 && u < 1; if (!h.visible) { start[i] = null; return; } if (!start[i]) { kopf.updateWorldMatrix(true, false); start[i] = group.worldToLocal(Q.set(0, y, z + 1).applyMatrix4(kopf.matrixWorld)).clone(); } const p = start[i], s = i === 1 ? -1 : 1, e = 1 - (1 - u) ** 2; h.position.set(p.x + (i ? s * 7 : 2) * e + 1.4 * sin(u * 9 + i), p.y + 9 * e + 5 * u * u, p.z + (26 - 5 * i) * e); h.scale.setScalar((i ? 2.2 : 3.3) * rampe(0, 0.18, u) * (1 - rampe(0.82, 1, u))); h.rotation.set(0, 0.5 * sin(u * 7 + i), -s * 0.18); });
    } else for (const h of herzen) h.visible = false;
  };
}
export { WESEN };
