/* Was die Figur zu dem sagt, was auf dem Brett passiert. Reine Funktionen, ohne Brett und Bildschirm; sitz.js füttert sie und spielt das Ergebnis ab.
   Alles aus Sicht der Figur: „ich“ ist die Figur, „du“ der Mitspieler, den sie ansieht.

   Grundregel: Gemessen wird, um wie viele Punkte sich der Abstand verschoben hat, für die Figur (plus) oder gegen sie (minus).
   Feste Grenzen, die keine Gewichtung aufhebt:
   - Hat die Figur selbst geschossen und dabei gepatzt (ungültig, eigener Stein vom Brett, Stein des Gegners versenkt), zeigt sie nichts aus FROH.
   - Hat sich der Abstand gegen sie verschoben, lacht, kichert, nickt oder jubelt sie nicht. Beifall für einen Zwanziger des Mitspielers bleibt erlaubt.
   - Hat er sich für sie verschoben, ist sie nicht betrübt, außer nach einem eigenen Patzer oder aus Mitgefühl, wenn sie ohnehin weit führt. */
export const FROH = ['jubelt', 'lacht', 'kichert', 'nickt', 'klatscht'], TRUEB = ['autsch', 'knurrt', 'schade', 'weint', 'verlegen'];

/* Wer wozu neigt: Faktor je Regung, ohne Angabe 1. traut: wie viel es braucht, bis sie überhaupt reagiert (Punkte); laut: wie heftig */
export const GEMUET = {
  baer:    { lacht: 0.8, kichert: 1.2, schade: 1.6, klatscht: 1.4, knurrt: 0.7, traut: 8, laut: 0.95 },      // gutmütig, hat eher Mitleid
  hase:    { lacht: 0.7, kichert: 1.6, bangt: 1.6, verlegen: 1.5, staunt: 1.3, knurrt: 0.7, traut: 5, laut: 1.1 },      // schreckhaft, reagiert auf alles
  fuchs:   { lacht: 1.8, kichert: 1.4, schade: 0.3, klatscht: 0.5, knurrt: 1.3, traut: 5, laut: 1.05 },      // schadenfroh
  katze:   { lacht: 0.5, kichert: 1.6, nickt: 1.7, jubelt: 0.7, klatscht: 0.6, knurrt: 1.6, staunt: 0.7, schade: 0.6, traut: 10, laut: 0.9 },      // lässt sich wenig anmerken
  rentier: { lacht: 1.5, jubelt: 1.3, staunt: 1.3, verlegen: 1.2, traut: 5, laut: 1.1 },      // laut und herzlich
  santa:   { lacht: 1.2, schade: 1.5, klatscht: 1.7, nickt: 1.2, knurrt: 0.6, traut: 8, laut: 1 },      // gönnt jedem etwas
  oskar:   { lacht: 1.5, knurrt: 1.4, nickt: 1.4, kichert: 0.7, verlegen: 0.6, traut: 8, laut: 1 },      // geradeheraus
  frida:   { kichert: 1.4, klatscht: 1.4, jubelt: 1.2, bangt: 1.2, knurrt: 0.8, traut: 5, laut: 1 }      // lebhaft und fair
};
const DAUER = { jubelt: 2.7, lacht: 2.6, kichert: 2.1, nickt: 1.7, klatscht: 2.3, staunt: 1.9, autsch: 2.4, knurrt: 2.1, schade: 2.2, weint: 3, verlegen: 2.4, bangt: 3.2 };

/* Gewichtet wählen; was eben erst zu sehen war, kommt seltener wieder. liste: { Regung: Gewicht } */
export function waehle(liste, wer, zuletzt = [], zufall = Math.random) {
  const g = GEMUET[wer] || {}, L = Object.entries(liste).map(([m, w]) => [m, w * (g[m] ?? 1) * (m === zuletzt[0] ? 0.2 : m === zuletzt[1] ? 0.55 : 1)]);
  let z = zufall() * L.reduce((a, q) => a + q[1], 0); for (const [m, w] of L) if ((z -= w) <= 0) return m; return L[L.length - 1][0];
}

/* Ein Schuss ist gewertet. l:
   ich        hat die Figur geschossen?
   gueltig    galt der Schuss?
   vor, nach  Punkte der Runde [Figur, Mitspieler] vorher und nachher
   eigen      Steine des Schützen, die dabei verloren gingen;  fremd: Steine des anderen, die verloren gingen
   loch       Zwanziger [für die Figur, für den Mitspieler]
   knapp      der geschossene Stein lief haarscharf am Loch vorbei
   rest       Steine, die danach noch zu schießen sind;  wichtig: diese Runde kann die Partie entscheiden
   serie      { patzer: wie viele Schüsse nacheinander der Schütze schon verpatzt hat, zwanzig: wie viele Zwanziger nacheinander }
   kippt: die Führung wechselt; am Anfang der Runde heißt das noch nichts
   Rückgabe: { fall, liste, stark, oft } oder null, wenn der Schuss keine Regung wert ist; oft: mit welcher Wahrscheinlichkeit sie es zeigt */
export function beurteile(l) {
  const plus = (l.nach[0] - l.vor[0]) - (l.nach[1] - l.vor[1]), davor = l.vor[0] - l.vor[1], danach = l.nach[0] - l.nach[1], weit = Math.abs(plus);
  const kippt = (davor * danach < 0 || (davor !== 0 && danach === 0)) && (l.rest <= 7 || weit >= 25), patzer = !l.gueltig || l.eigen > 0 || l.loch[l.ich ? 1 : 0] > 0;
  const end = l.rest <= 3 && Math.min(Math.abs(davor), Math.abs(danach)) <= 25;                        // die letzten Steine, und es ist eng
  let stark = 0.7 + Math.min(0.45, weit / 90) + (kippt && weit >= 5 ? 0.15 : 0) + (end ? 0.12 : 0) + (l.wichtig ? 0.08 : 0);
  const R = (fall, liste, mal = 1, oft = 1) => ({ fall, liste, stark: Math.min(1.35, stark * mal), oft: end || l.wichtig ? Math.max(oft, 0.8) : oft, plus, danach });

  if (l.ich) {                                                       // ---- die Figur selbst hat geschossen
    if (patzer) {
      if (l.loch[1] > 0) return R('ich versenke deinen Stein', { autsch: 1, verlegen: 2 }, 1.1);
      if (plus <= -15 || (end && plus < 0)) return R('ich verpatze teuer', { autsch: 3, knurrt: 1, schade: 1 }, 1.1);
      if (l.serie.patzer >= 2) return R('ich verpatze schon wieder', { knurrt: 2, verlegen: 1, autsch: 1 });
      return R('ich verpatze', { knurrt: 1.5, verlegen: 1.5, autsch: 1 }, 0.9);
    }
    if (l.loch[0] > 1) return R('ich hole zwei Zwanziger', { jubelt: 3, lacht: 1 }, 1.25);
    if (l.loch[0]) return danach <= -40 ? R('ich hole 20, liege aber weit zurück', { nickt: 3, jubelt: 1 }, 0.8) : l.serie.zwanzig >= 2 ? R('ich hole wieder 20', { jubelt: 2, lacht: 2, nickt: 1 }, 1.1) : R('ich hole 20', { jubelt: 5, nickt: 0.6 });
    if (plus >= 20 || (kippt && plus >= 10)) return danach > 0 && davor <= 0 ? R('ich drehe die Runde', { jubelt: 4, lacht: 1 }, 1.1) : R('ich räume ab', { jubelt: 2, lacht: 2, nickt: 1 });
    if (plus <= -10) return R('mein Schuss hilft dir', { knurrt: 2, schade: 1, verlegen: 1 }, 0.9);
    if (l.knapp && plus < 15) return R('ich verfehle das Loch knapp', plus > 0 ? { knurrt: 1, schade: 0.6 } : { knurrt: 1.5, schade: 1.2, autsch: 0.4 }, 0.8);
    if (plus >= 10) return R('ich treffe gut', { nickt: 3, kichert: 1 }, 0.9, 0.55);
    return null;
  }
  // ---- der Mitspieler hat geschossen
  if (l.loch[0] > 0 && plus > 0) return R('du versenkst meinen Stein', { lacht: 3, jubelt: 1 }, 1.15);
  if (patzer && plus > 0) {
    const teuer = plus >= 20 || (plus >= 10 && kippt);
    if (davor >= 45) return R(teuer ? 'du verpatzt teuer, liegst aber weit zurück' : 'du verpatzt, liegst aber weit zurück', { schade: 3, kichert: teuer ? 1 : 0.6 }, 0.85);      // nicht nachtreten
    if (danach <= -25) return R('du verpatzt, führst aber noch klar', { nickt: 2, kichert: 1.5 }, 0.85);
    if (end && danach > 0 && davor <= 0) return R('du verspielst am Ende die Führung', { jubelt: 3, lacht: 2 }, 1.1);
    if (teuer) return R('du verpatzt teuer', { lacht: 5, kichert: 1 }, 1.1);
    return R('du verpatzt', { kichert: 3, lacht: 1.2 });
  }
  if (patzer && plus === 0) return l.serie.patzer >= 2 ? R('du verpatzt schon wieder', { lacht: 2, kichert: 2 }) : R('du verpatzt folgenlos', davor >= 45 ? { schade: 1 } : { kichert: 3, schade: 1, lacht: 0.5 }, 0.8, 0.8);
  if (l.loch[1] > 1) return R('du holst zwei Zwanziger', { staunt: 3, autsch: 1 }, 1.2);
  if (l.loch[1]) {
    if (l.serie.zwanzig >= 3) return R('du triffst immer wieder', { klatscht: 2, autsch: 1, knurrt: 1 }, 1.05);
    if (kippt || end) return R('du holst 20 im falschen Moment', { autsch: 2, staunt: 1.5, knurrt: 1 }, 1.05);
    return davor >= 40 ? R('du holst 20, ich führe weit', { klatscht: 3, staunt: 1 }, 0.9) : R('du holst 20', { staunt: 3, klatscht: 2.4, schade: 0.6 });
  }
  if (plus <= -30 || (kippt && plus <= -10)) return R(kippt && danach < 0 ? 'du drehst die Runde' : 'du räumst ab', { autsch: 3, staunt: 1.5, knurrt: 1 }, 1.05);
  if (plus <= -15) return l.fremd ? R('du triffst mich', { knurrt: 2, schade: 1.5, staunt: 1 }) : R('du legst stark vor', { staunt: 2, knurrt: 1.5 }, 0.85, 0.55);
  if (l.knapp) return R('du verfehlst das Loch knapp', plus < 0 ? { staunt: 1 } : { staunt: 1.5, kichert: 1.5 }, 0.7);
  if (plus >= 10) return R('dein Schuss hilft mir', { kichert: 2, nickt: 1.5 }, 0.9, 0.8);
  if (plus <= -10) return R('du punktest', { knurrt: 1, staunt: 0.7 }, 0.7, 0.35);
  return null;
}

/* Die Runde ist ausgezählt. l: tot [Figur, Mitspieler], spiel: 1 die Figur hat damit ein Spiel gewonnen, -1 verloren, 0 keins; ende: die Partie ist aus, sieg: 1, -1 oder 0, hoch: mit großem Abstand
   Rückgabe: Folge von Regungen [Liste, Stärke] */
export function rundenende(l) {
  const d = l.tot[0] - l.tot[1];
  if (l.ende) {
    if (l.sieg > 0) return { fall: 'ich gewinne die Partie', folge: [[{ jubelt: 1 }, 1.35], [{ lacht: 1.5, klatscht: 1 }, 1]] };
    if (l.sieg < 0) return l.hoch ? { fall: 'ich verliere die Partie deutlich', folge: [[{ weint: 2, schade: 1 }, 1], [{ klatscht: 1 }, 0.8]] } : { fall: 'ich verliere die Partie knapp', folge: [[{ autsch: 1 }, 1.2], [{ weint: 1 }, 1]] };
    return { fall: 'die Partie endet gleich', folge: [[{ staunt: 1, nickt: 1 }, 0.9]] };
  }
  if (l.spiel) return l.spiel > 0 ? { fall: 'ich gewinne das Spiel', folge: [[{ jubelt: 1 }, 1.2]] } : { fall: 'ich verliere das Spiel', folge: [[{ weint: 1, autsch: 1 }, 1]] };
  if (!d) return { fall: 'die Runde endet gleich', folge: [[{ staunt: 1, verlegen: 1, nickt: 1 }, 0.8]] };
  if (d > 0) return d <= 10 ? { fall: 'ich gewinne die Runde hauchdünn', folge: [[{ jubelt: 1 }, 1.1]] } : d >= 50 ? { fall: 'ich gewinne die Runde hoch', folge: [[{ lacht: 1, jubelt: 1 }, 1.1]] } : { fall: 'ich gewinne die Runde', folge: [[{ jubelt: 3, nickt: 1 }, 0.95]] };
  return d >= -10 ? { fall: 'ich verliere die Runde hauchdünn', folge: [[{ autsch: 2, knurrt: 1 }, 1.05]] } : d <= -50 ? { fall: 'ich verliere die Runde hoch', folge: [[{ schade: 1, weint: 1, verlegen: 1 }, 1]] } : { fall: 'ich verliere die Runde', folge: [[{ schade: 2, knurrt: 1 }, 0.95]] };
}

/* Kann die laufende Runde die Partie entscheiden? s: Platz der Figur; stand: Punkte der Runde [Figur, Mitspieler] */
export function entscheidend(M, stand, s, RUNDEN = 4, SPIELE = 2, ZIEL = 100) {
  if (M.modus === 'hundert') return M.pts.some((p, q) => p + Math.max(20, (stand[0] - stand[1]) * (q === s ? 1 : -1)) >= ZIEL);
  if (M.round < RUNDEN) return M.modus === 'spiel' && M.round === RUNDEN - 1 && Math.abs(M.pts[0] - M.pts[1]) >= 2;
  return M.modus !== 'match' || Math.max(...M.games) >= SPIELE - 1;
}
/* Zittert die Figur, während der Mitspieler zielt? rest: Steine, die noch zu schießen sind */
export const bangt = (stand, rest, wichtig) => rest >= 1 && rest <= (wichtig ? 4 : 2) && Math.abs(stand[0] - stand[1]) <= 25;
export const dauer = (m, stark = 1) => DAUER[m] * (0.8 + 0.2 * stark);
export const traut = (wer) => (GEMUET[wer] || {}).traut ?? 6, laut = (wer) => (GEMUET[wer] || {}).laut ?? 1;
