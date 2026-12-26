/* Was die Figuren von selbst zeigen, wenn auf dem Brett etwas passiert: lacht, kichert, nickt, knurrt, bangt.
   Jede auf ihre eigene Art; Aufbau und Einheiten wie in wesen.js. Wann was kommt, steht in reaktion.js.
   Wo eine Figur keine eigene Handhaltung hat, bleiben die Hände, wo sie in Ruhe liegen. */
import { WESEN } from './wesen.js';
const { sin, cos, abs, exp, max, min, floor } = Math;
const auf = (t, n) => max(0, sin(t * n));                                         // Schwung nur nach oben
const welle = (t, lang) => 0.35 + 0.65 * max(0, sin(t * 6.283 / lang));           // Lachen kommt in Schüben
const mal = (c, von, n, tempo) => { const u = (c.T - von) * tempo; return u > 0 && u < n ? sin((u % 1) * 3.1416) : 0; };      // n Schwünge ab von
const W = WESEN;

const NEU = {
  /* Bruno lacht tief und langsam aus dem Bauch und patscht dazu auf den Tisch. */
  baer: {
    mood: {
      lacht(c, B) { const h = auf(c.T, 9) * welle(c.T, 1.9); B.rx -= 0.13; B.nx -= 0.3 - 0.1 * h; B.y += 1.8 * h; B.rz += 0.05 * sin(c.T * 2.1); B.s += 0.015 * h; },
      kichert(c, B) { const h = auf(c.T, 13); B.nx += 0.16; B.y += 0.8 * h - 0.5; B.nz += 0.12; B.rz -= 0.04; },
      nickt(c, B) { B.nx += 0.26 * mal(c, 0.15, 2, 1.15) - 0.04; B.rx += 0.04 * mal(c, 0.15, 2, 1.15); },
      knurrt(c, B) { B.nx += 0.24; B.rx += 0.1; B.y -= 1.4; B.ny += 0.2 * sin(c.T * 2.4); },
      bangt(c, B) { B.x += 1.8 * sin(c.T * 1.7); B.rz += 0.05 * sin(c.T * 1.7); B.nx += 0.08; B.y -= 1; }
    },
    pose: {
      lacht: (s, c, T, K) => { if (s > 0) { K([9, 15 + 1.2 * auf(c.T, 9), 14], [-0.85, 0.2, 0.1], [0, 0.1, 1], [1, 0, -0.3]); return 'offen'; } const h = auf(c.T, 5.5); c.d = [0, 7 * h, 0]; T([-19, 3.6, 13], [0.35, 0.3 * h, 0.9], [0, 1, -0.2 * h], [-1, 0.3, -0.3]); return 'offen'; },
      kichert: (s, c, T, K) => { if (s < 0) return W.baer.pose.ruhig(s, c, T, K); K([4, 28.5, 18.5], [-0.85, 0.3, -0.1], [0.2, 0.2, 1], [1, -0.4, 0.2]); return 'flach'; },
      knurrt: (s, c, T) => { T([s * 13, 3.6, 13], [-s * 0.6, -0.04, 0.75], [0, 1, 0], [s, 0.2, -0.3]); return 'faust'; },
      bangt: (s, c, T, K) => { K([s * 4.6, 25 + 0.8 * sin(c.T * 3.4), 17], [-s * 0.55, 0.75, 0.2], [s * 0.4, -0.1, 0.9], [s, -0.4, 0]); return 'greift'; }      // knetet seinen Schal
    }
  },

  /* Hanni prustet hüpfend und trommelt; vor Angst knabbert sie an den Pfoten. */
  hase: {
    mood: {
      lacht(c, B) { const h = abs(sin(c.T * 10)) * welle(c.T, 1.3); B.y += 3.4 * h; B.nx -= 0.14; B.rz += 0.1 * sin(c.T * 5); B.s += 0.05 * h; B.ny *= 0.2; },
      kichert(c, B) { B.nx += 0.12; B.y += 0.7 * abs(sin(c.T * 17)) - 1; B.nz += 0.14; B.ny *= 0.15; B.rz -= 0.05; },
      nickt(c, B) { B.nx += 0.3 * mal(c, 0.05, 4, 3); B.y += 1 * mal(c, 0.05, 4, 3); B.ny *= 0.2; },
      knurrt(c, B) { const k = mal(c, 0.2, 3, 2.2); B.y += 2.6 * k - 1; B.nx += 0.2; B.ny *= 0.2; B.s -= 0.03; },      // stampft mit dem Hinterlauf auf
      bangt(c, B) { B.y -= 3.4; B.s -= 0.05; B.rx += 0.14; B.x += 0.22 * sin(c.T * 30); B.ny *= 0.4; }
    },
    pose: {
      lacht: (s, c, T, K) => { const h = auf(c.T * 13 + (s > 0 ? 3.14 : 0), 1); c.d = [0, 3.4 * h, 0]; T([s * 8, 1.5, 10], [-s * 0.15, 0, 1], [0, 1, 0], [s, 0.3, -0.4]); return 'flach'; },
      kichert: (s, c, T, K) => { K([s * 2.6, 17.6, 13.2], [-s * 0.45, 0.85, -0.1], [s * 0.2, 0.1, 1], [s, -0.7, 0.1]); return 'flach'; },
      knurrt: (s, c, T, K) => { K([s * 8.5, 9.5, 3.5], [-s * 0.5, -0.4, 0.7], [s * 0.6, 0.6, 0.2], [s, -0.1, -0.5]); return 'faust'; },
      bangt: (s, c, T, K) => { c.d = [0, 0.5 * sin(c.T * 26 + s), 0]; K([s * 2.2, 18.4, 13.6], [-s * 0.3, 0.8, -0.4], [s * 0.2, 0.3, 1], [s, -0.7, 0.1]); return 'greift'; }
    }
  },

  /* Fips zeigt beim Lachen mit dem Finger, tippt sich an die Nase, schmollt mit verschränkten Pfoten. */
  fuchs: {
    mood: {
      lacht(c, B) { const h = auf(c.T, 14) * welle(c.T, 1.5); B.rz += 0.12; B.rx -= 0.06; B.nx -= 0.16 - 0.1 * h; B.y += 1.3 * h; B.nz -= 0.14; B.ny *= 0.3; },
      kichert(c, B) { B.ry -= 0.3; B.ny += 0.16; B.nx += 0.1; B.y += 0.7 * auf(c.T, 17) - 1; B.nz += 0.12; },
      nickt(c, B) { B.nx += 0.2 * mal(c, 0.35, 1, 1.6); B.nz -= 0.16; B.ny *= 0.3; },
      knurrt(c, B) { B.ry += 0.34; B.ny += 0.2; B.nx += 0.1; B.nz -= 0.08; B.y -= 1.2; },
      bangt(c, B) { B.y -= 2.6; B.rx += 0.16; B.x += 1.2 * sin(c.T * 4.2); B.ny *= 0.3; }
    },
    pose: {
      lacht: (s, c, T, K) => { if (s > 0) { K([5, 16 + auf(c.T, 14), 9], [-0.85, 0.1, 0.2], [0, 0.2, 1], [1, 0, -0.3]); return 'offen'; } const w = 1.2 * sin(c.T * 9); K([-13, 25 + w, 19], [0.12, 0.08 + 0.05 * w, 1], [0, 1, 0], [-1, -0.3, -0.2]); return 'zeigt'; },
      kichert: (s, c, T, K) => { if (s < 0) return W.fuchs.pose.schade(-1, c, T, K); K([4, 29.5, 15.5], [-0.75, 0.6, -0.1], [0.3, 0.1, 1], [1, -0.6, 0.1]); return 'flach'; },
      nickt: (s, c, T, K) => { if (s < 0) return W.fuchs.pose.schade(-1, c, T, K); const k = mal(c, 0.3, 2, 2.4); K([6.5, 30.5, 15 - 1.4 * k], [-0.55, 0.8, 0], [0.5, 0.1, 0.8], [1, -0.7, 0.1]); return 'zeigt'; },      // Finger an die Nase
      knurrt: (s, c, T, K) => { K(s > 0 ? [-7, 18.5, 14.5] : [6, 15, 9.5], [-s, s > 0 ? 0.3 : 0.05, s > 0 ? -0.25 : -0.1], [0, 0.35, 0.95], [s, -0.35, 0.25]); return 'ruhe'; },
      bangt: (s, c, T, K) => { c.d = [0, 0.45 * sin(c.T * 22 + s), 0]; K([s * 3, 28.6, 14.6], [-s * 0.4, 0.85, -0.2], [s * 0.3, 0, 1], [s, -0.7, 0.1]); return 'greift'; }      // kaut an den Krallen
    }
  },

  /* Minka verliert die Haltung nie: ein vornehmes Lachen, ein Blinzeln statt eines Nickens, bei Ärger peitscht der Schwanz. */
  katze: {
    mood: {
      lacht(c, B) { const h = auf(c.T, 8) * welle(c.T, 1.7); B.y += 1.6; B.nx -= 0.24 - 0.06 * h; B.nz -= 0.16; B.rx -= 0.05; B.s += 0.015 * h; },
      kichert(c, B) { B.nz += 0.2; B.ny -= 0.16; B.nx -= 0.1; B.y += 1 + 0.25 * auf(c.T, 12); },
      nickt(c, B) { B.nx += 0.2 * mal(c, 0.2, 1, 0.75) - 0.06; B.y += 0.8; },
      knurrt(c, B) { B.nx += 0.14; B.ry += 0.2; B.ny -= 0.24; B.y -= 1; },
      bangt(c, B) { B.rx += 0.34; B.y -= 5; B.z += 3; B.nx -= 0.3; B.rz += 0.04 * sin(c.T * 9) * auf(c.T, 1.6); }
    },
    pose: {
      lacht: (s, c, T, K) => { if (s < 0) return W.katze.pose.verlegen(-1, c, T, K); K([4.5, 28.5, 14.5], [-0.6, 0.8, 0], [0.4, 0, 0.9], [1, -0.6, 0]); return 'greift'; },
      knurrt: (s, c, T, K) => { if (s < 0) return W.katze.pose.verlegen(-1, c, T, K); const h = mal(c, 0.4, 5, 2.2); T([6, 1.5 + 3.2 * h, 12], [-0.2, 0.3 * h, 1], [0, 1, 0], [1, 0.1, -0.6]); return h > 0.3 ? 'offen' : 'flach'; },      // tappt mit der Pfote
      bangt: (s, c, T) => { T([s * 5, 1.5, 15], [-s * 0.1, -0.05, 1], [0, 1, 0], [s, 0.3, -0.5]); return 'offen'; }
    }
  },

  /* Rudi wiehert mit dem ganzen Hals; bei Ärger senkt er das Geweih und scharrt. */
  rentier: {
    mood: {
      lacht(c, B) { const w = sin(c.T * 8.5) * welle(c.T, 1.6); B.nx += -0.26 + 0.22 * w; B.y += 1.5 + 1.2 * w; B.nz += 0.14 * sin(c.T * 3); B.rx -= 0.05; },
      kichert(c, B) { B.nx += 0.3 + 0.05 * sin(c.T * 15); B.nz += 0.16 * sin(c.T * 3.4); B.y -= 0.6; },
      nickt(c, B) { B.nx += 0.38 * mal(c, 0.1, 3, 1.9) - 0.08; },
      knurrt(c, B) { B.nx += 0.44; B.rx += 0.1; B.nz += 0.14 * sin(c.T * 4.4); B.y -= 1; },
      bangt(c, B) { B.y += 2; B.nx += -0.1 + 0.05 * sin(c.T * 14); B.ny += 0.12 * sin(c.T * 2.3); B.nz += 0.05 * cos(c.T * 14); }      // kaut viel zu schnell
    },
    pose: {
      lacht: (s, c, T) => { const h = auf(c.T * 8.5 + (s > 0 ? 3.14 : 0), 1); T([s * 13, 2 + 7 * h, 13], [-s * 0.1, 0.25 * h, 1], [0, 1, -0.2 * h], [s, 0.5, -0.3]); return 'flach'; },
      kichert: (s, c, T, K) => { if (s < 0) return W.rentier.pose.schade(s, c, T, K); K([4.5, 32, 21], [-0.7, 0.7, -0.1], [0.4, 0.1, 0.9], [1, -0.2, 0]); return 'flach'; },
      knurrt: (s, c, T) => { const u = s > 0 ? (c.T * 1.4) % 1 : 0, z = u < 0.35 ? u / 0.35 : 1 - (u - 0.35) / 0.65; T([s * 12, 2 + (s > 0 && u < 0.35 ? 3 * sin(u * 8.97) : 0), 11 + (s > 0 ? 6 * z : 0)], [0, -0.05, 1], [0, 1, 0], [s, 0.5, -0.3]); return 'flach'; },
      bangt: (s, c, T, K) => { K([s * 3.4, 21 + 0.7 * sin(c.T * 7), 19], [-s * 0.35, 0.6, 0.6], [s * 0.8, 0.1, 0.4], [s, 0.1, -0.2]); return 'flach'; }
    }
  },

  /* Der Weihnachtsmann: Ho ho ho mit beiden Händen am Bauch, ein mahnender Finger, wenn er brummt. */
  santa: {
    mood: {
      lacht(c, B) { const h = auf(c.T, 10) * welle(c.T, 1.8); B.rx -= 0.14 - 0.06 * h; B.nx -= 0.16 - 0.08 * h; B.y += 1.6 * h; B.rz += 0.04 * sin(c.T * 2.2); },
      kichert(c, B) { B.nx += 0.12; B.y += 0.7 * auf(c.T, 14); B.nz -= 0.1; B.ry += 0.1; },
      nickt(c, B) { B.nx += 0.2 * mal(c, 0.2, 2, 1.3); B.rx += 0.06 * mal(c, 0.2, 2, 1.3); },
      knurrt(c, B) { B.nx += 0.14; B.ny += 0.16 * sin(c.T * 4.2); B.rx += 0.06; },
      bangt(c, B) { B.y -= 1; B.rz += 0.05 * sin(c.T * 2.1); B.x += 1.1 * sin(c.T * 2.1); B.nx += 0.04; }
    },
    pose: {
      lacht: (s, c, T, K) => { const h = auf(c.T, 10); K([s * 12.5, 8 + 1.5 * h, 12 + 0.8 * h], [-s * 0.75, 0.1, 0.35], [s * 0.35, 0.35, 0.85], [s, 0.1, -0.4]); return 'offen'; },
      kichert: (s, c, T, K) => { if (s < 0) return W.santa.pose.weint(-1, c, T, K); K([4, 29.5, 16.5], [-0.85, 0.35, -0.05], [0.2, 0.1, 1], [1, -0.5, 0.1]); return 'ruhe'; },
      nickt: (s, c, T, K) => { if (s > 0) return W.santa.pose.winkt(1, c, T, K); K([-3.5, 26 - 3 * auf(c.T, 3), 14.5], [0.55, 0.45, 0.2], [-0.2, -0.1, 1], [-1, -0.4, 0]); return 'greift'; },      // streicht sich zufrieden den Bart
      knurrt: (s, c, T, K) => { if (s > 0) return W.santa.pose.winkt(1, c, T, K); const w = sin(c.T * 8.4); K([-17 + 1.6 * w, 31, 12], [0.22 * w, 1, 0.12], [0, 0.1, -1], [-1, -0.6, 0]); return 'zeigt'; },
      bangt: (s, c, T, K) => { K([s * 3 + 0.8 * sin(c.T * 5), 17 + (s > 0 ? 1.4 : -0.6), 18], [-s * 0.75, 0.35, 0.3], [s * 0.2, 0.5, 0.8], [s, -0.2, -0.1]); return 'greift'; }      // reibt sich die Handschuhe
    }
  },

  /* Oskar haut vor Lachen auf den Tisch, grüßt knapp an der Mütze und verschränkt die Arme, wenn es nicht läuft. */
  oskar: {
    mood: {
      lacht(c, B) { const h = auf(c.T, 9.5) * welle(c.T, 1.7); B.rx += 0.1 - 0.16 * (c.T % 1.7 > 0.85 ? 1 : 0); B.nx -= 0.14; B.y += 1.2 * h; B.rz -= 0.05; },
      kichert(c, B) { B.y += 0.9 * auf(c.T, 15); B.nz += 0.12; B.nx += 0.06; B.ry += 0.08; },
      nickt(c, B) { B.nx += 0.18 * mal(c, 0.3, 1, 1.8); B.y += 0.6; },
      knurrt(c, B) { B.nx += 0.1; B.ny += 0.18 * sin(c.T * 3.6); B.y += 0.8; B.rx -= 0.05; },
      bangt(c, B) { B.rx += 0.16; B.y -= 1 - 0.5 * sin(c.T * 7); B.nx -= 0.06; }
    },
    pose: {
      lacht: (s, c, T, K) => { if (s > 0) { K([8, 21, 14], [-0.85, 0.15, 0.2], [0, 0.2, 1], [1, 0, -0.3]); return 'offen'; } const h = auf(c.T, 7.4); T([-17, 2.4 + 12 * h, 15], [0.3, 0.3 * h, 0.95], [0, 1, -0.2 * h], [-1, 0.1, -0.3]); return 'flach'; },
      nickt: (s, c, T, K) => { if (s > 0) return W.oskar.pose.winkt(1, c, T, K); const w = max(0, min(1, (c.T - 0.75) * 3)); K([-10 - 9 * w, 58 - 3 * w, 6 + 8 * w], [0.75 - 0.6 * w, 0.65, 0.1 + 0.2 * w], [-0.4, 0.5, 0.6 - 1.2 * w], [-1, 0, 0]); return 'flach'; },
      knurrt: (s, c, T, K) => { K([-s * 6, 22 + (s > 0 ? 2.6 : 0), 12.5 + (s > 0 ? 2.2 : 0)], [-s * 1, 0.1, 0.02], [0, 0.4, 0.9], [s, -0.2, 0.1]); return 'ruhe'; },
      bangt: (s, c, T, K) => { c.d = [s * 2.4 * auf(c.T, 7), 0, 0]; K([s * 3.6, 30, 17], [-s * 0.7, 0.6, 0.2], [s * 0.3, 0.2, 0.9], [s, 0, -0.1]); return 'faust'; }      // stößt die Fäuste aneinander
    }
  },

  /* Frida lacht nach vorn gebeugt und wedelt sich Luft zu, kichert hinter den Fingerspitzen, drückt die Daumen. */
  frida: {
    mood: {
      lacht(c, B) { const h = auf(c.T, 12) * welle(c.T, 1.4); B.rx += 0.12; B.nx += 0.04 - 0.24 * (sin(c.T * 2.8) > 0 ? 1 : 0); B.y += 1.2 * h; B.rz += 0.07 * sin(c.T * 2.8); B.nz -= 0.1; },
      kichert(c, B) { B.y += 0.8 + 0.6 * auf(c.T, 15); B.nz -= 0.22; B.nx += 0.1; B.ry += 0.12; },
      nickt(c, B) { B.nx += 0.18 * mal(c, 0.15, 2, 1.7); B.nz += 0.06; },
      knurrt(c, B) { B.nz += 0.18; B.ny += 0.14; B.rz += 0.06; B.nx += 0.04; },
      bangt(c, B) { B.y += 1 + 0.8 * abs(sin(c.T * 5)); B.nx += 0.08; B.nz *= 0.3; }
    },
    pose: {
      lacht: (s, c, T, K) => { if (s < 0) { K([-2.5, 18, 6.5], [0.8, 0.35, 0.1], [-0.1, 0, 1], [-1, -0.5, 0]); return 'flach'; } const w = sin(c.T * 16); K([14 + 1.2 * w, 31, 9], [-0.35 + 0.25 * w, 0.95, 0.1], [0.75, 0.1, -0.5], [1, -0.7, 0]); return 'offen'; },
      kichert: (s, c, T, K) => { if (s < 0) { K([-3, 17, 7], [0.85, 0.25, 0.1], [-0.1, 0.1, 1], [-1, -0.4, 0]); return 'ruhe'; } K([4.4, 30.6, 13.4], [-0.6, 0.78, -0.1], [0.3, 0.1, 1], [1, -0.7, 0.1]); return 'greift'; },
      nickt: (s, c, T, K) => { if (s < 0) return W.frida.pose.schade(-1, c, T, K); K([1.5, 19, 7], [-0.8, 0.4, 0.05], [0.1, 0.1, 1], [1, -0.5, 0]); return 'flach'; },      // Hand aufs Herz
      knurrt: (s, c, T, K) => { if (s < 0) { const h = auf(c.T, 11); T([-8, 1.3 + 0.8 * h, 13], [0.2, 0.05, 1], [0, 1, 0], [-1, 0.2, -0.3]); return h > 0.4 ? 'offen' : 'ruhe'; } K([12.5, 5, 1], [-0.7, -0.3, 0.6], [0.5, 0.7, 0.3], [1, 0.3, -0.5]); return 'faust'; },      // Hand in die Hüfte, die andere trommelt
      bangt: (s, c, T, K) => { K([s * 2.6, 25.5, 12.5], [-s * 0.45, 0.8, 0.15], [s * 0.6, 0.1, 0.7], [s, -0.7, 0]); return 'faust'; }      // drückt die Daumen
    }
  }
};
for (const w in NEU) for (const k of ['mood', 'pose']) Object.assign(WESEN[w][k], NEU[w][k]);

/* Ohren und Schwänze machen mit: [Neigung nach hinten, zur Seite] kommt zu dem dazu, was sie ohnehin tun */
const OHR = { knurrt: 0.55, bangt: 0.3, lacht: 0.12, kichert: 0.15 };
for (const w of ['baer', 'fuchs', 'katze', 'rentier']) { const alt = WESEN[w].ohr; WESEN[w].ohr = (c, q, i, n) => { const z = alt(c, q, i, n), h = OHR[c.mood] || 0; if (h) { z[0] -= h * 0.4; z[1] -= q.s * h * (w === 'rentier' ? 0.9 : 0.6); if (c.mood === 'lacht') z[1] += 0.1 * sin(c.T * 9) * q.s; } return z; }; }
{ const alt = WESEN.hase.ohr; WESEN.hase.ohr = (c, q, i, n) => {
  const s = q.s, m = c.mood; if (m === 'lacht') return [0.1, -s * (0.25 + 0.3 * abs(sin(c.T * 10 - i * 0.6)))]; if (m === 'kichert') return [[0.25, 0.3, 0.4, 0.3][i], -s * [0.3, 0.3, 0.2, 0.1][i]];
  if (m === 'knurrt') return [-[0.8, 0.3, 0.1, 0][i], -s * 0.15]; if (m === 'bangt') return [-[0.5, 0.2, 0.1, 0][i] + 0.03 * sin(c.T * 30 + i), -s * [0.6, 0.3, 0.1, 0][i]]; return alt(c, q, i, n); }; }
{ const f = WESEN.fuchs.schwanz, k = WESEN.katze.schwanz;
  WESEN.fuchs.schwanz = (c, q, i, n) => { const m = c.mood, z = f(c, q, i, n); if (m === 'lacht' || m === 'kichert') z[1] = 0.14 * sin(c.T * 8 - i * 0.7) * (0.4 + i / n); if (m === 'knurrt' || m === 'bangt') z[1] -= i < 3 ? 0.14 : 0.05; return z; };
  WESEN.katze.schwanz = (c, q, i, n) => { const m = c.mood, u = i / n; if (m === 'knurrt') return [0.04 * sin(c.T * 3), 0.24 * sin(c.T * 7 - i * 0.7) * (0.3 + u)]; if (m === 'bangt') return [0.03 * sin(c.T * 20 + i), 0.18 * u * sin(c.T * 8 - i)]; if (m === 'kichert') return [0, 0.16 * u * sin(c.T * 4 - i * 0.5)]; return k(c, q, i, n); }; }
{ const alt = WESEN.santa.eigen; WESEN.santa.eigen = (c, T, w) => { if (c.mood !== 'lacht' && c.mood !== 'kichert') return alt(c, T, w); const k = 1 + (c.mood === 'lacht' ? 0.05 : 0.025) * sin(c.T * 21) * (0.4 + 0.6 * auf(c.T, 10)); w[0].scale.set(k, 1, k); w[1].scale.set(1 / k, 1, 1 / k); }; }
export { WESEN };
