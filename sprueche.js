/* Kurze Sprüche in Sprechblasen, je Figur eigene. Man löst sie wie ein Emote aus, und sie reisen auch wie eines: unter 100 sind die
   Gesichter, ab AB kommen die Sprüche (6 bis 11 waren die ersten und bleiben frei). Übertragen wird nur die Nummer, der Text steht hier; ein älterer Stand überhört sie einfach.
   Die Figur bewegt sich passend dazu (ANLASS).
   - Die Blase des anderen steht neben dem Kopf der Figur gegenüber, nie auf ihr, nie über den Knöpfen und oberhalb des Bretts.
   - Die eigene steht neben der kleinen eigenen Figur (eigen.js) und macht wie sie beim Schnipsen Platz.
   - „Am Tisch“ steht der Spruch auf dem Zettel der anderen Person, für sie aufrecht (rufe in tisch.js).
   Neue Figur: hier ein Block. Höchstens 33 Zeichen, kein Wort länger als 13, sonst wird die Blase zu groß. */
export const AB = 100;
/* Sechs Anlässe, immer in dieser Reihenfolge und auf demselben Platz in der Leiste, je Figur und Anlass drei Sprüche.
   Zeile, Zeichen, Bewegung der Figur, Sekunden */
export const ANLASS = [['Auslachen', '😂', 'lacht', 3], ['Ärgern', '😏', 'kichert', 3], ['Loben', '👏', 'klatscht', 3], ['Mitfreuen', '🥳', 'jubelt', 3], ['Fluchen', '😤', 'knurrt', 3], ['Angeben', '😎', 'bizeps', 3]];
export const SPRUECHE = {
  frida: [                                                           // frech, schnell, meint es gut
    ['War das Kunst oder kann das weg?', 'Ups! Und das mit Anlauf.', 'Den Stein sehen wir nie wieder.'],
    ['Na, kribbelt’s im Finger?', 'Kein Druck. Okay, bisschen.', 'Ich guck auch gar nicht hin.'],
    ['Boah, zeig mir den Trick!', 'Okay, der war richtig schön.', 'Dein Finger kann was!'],
    ['Jaaa! Komm, Freudentanz!', 'Hihi, du strahlst ja richtig!', 'Ich freu mich einfach mit!'],
    ['Mein Finger ist beleidigt.', 'Manno! Das war anders geplant.', 'Das war nur der Probeschuss!'],
    ['Locken sitzen, Stein sitzt.', 'Hast du das gesehen?! Ich auch!', 'Bitte ein Foto davon!']],
  oskar: [                                                           // Holzfäller, trocken, herzlich
    ['Ich hab Bäume, die zielen besser.', 'Sauber daneben gehobelt.', 'Da fällt mir ja der Bart ab!'],
    ['Zitterst du oder ist das Wind?', 'Nur Mut, Sägespänchen.', 'Ich schnitz derweil was.'],
    ['Hut ab. Na gut, Mütze ab.', 'Du bist aus gutem Holz!', 'Das war Maßarbeit.'],
    ['Darauf eine Runde Kakao!', 'Ha! Das gönn ich dir, ehrlich.', 'Da wird mir warm ums Holz!'],
    ['Himmel, Ast und Zwirn!', 'Da war ein Astloch im Weg!', 'Voll auf dem Holzweg.'],
    ['Baum fällt! Und du gleich mit.', 'So macht man Kleinholz.', 'Ein Hieb, ein Treffer.']],
  santa: [                                                           // gütig, sieht alles, führt Buch
    ['Dafür gibt’s nur Socken.', 'Ho, ho, oh … oje.', 'Das kommt auf die Liste.'],
    ['Rute oder Keks? Du entscheidest.', 'Ich seh alles. Auch das Zittern.', 'Warst du auch wirklich brav?'],
    ['Dafür gibt’s einen Extrakeks!', 'Ganz oben auf der Bravliste!', 'So ein Talent, ho, ho!'],
    ['Mein Bauch wackelt vor Freude!', 'Ach, da geht mir das Herz auf!', 'Das schönste Geschenk heute!'],
    ['Das waren die Wichtel!', 'Schöne Bescherung …', 'Da war Glühwein im Spiel.'],
    ['Geliefert wie bestellt!', 'Jahrhunderte Übung, mein Kind.', 'Volltreffer durch den Kamin!']],
  fuchs: [                                                           // alter Seebär, rau und schlau
    ['Mann über Bord!', 'Zielst du immer bei Seegang?', 'Und da geht er, der Stein. Ahoi!'],
    ['Na, weiche Knie, Landratte?', 'Riecht nach Angst. Oder Fisch.', 'Da braut sich was zusammen …'],
    ['Alle Achtung, Käpt’n!', 'Mit dir fahr ich zur See.', 'Das war kein Seemannsgarn.'],
    ['Leinen los, wir feiern dich!', 'Da hüpft das alte Fuchsherz!', 'Hoch die Buddel, auf dich!'],
    ['Heiliger Heringssalat!', 'Das war der Wellengang!', 'Potz Klabauter!'],
    ['Schlau wie ein Fuchs. Moment …', 'Alter Fuchs, ruhige Pfote.', 'So holt man Beute, Landratte.']],
  baer: [                                                            // gemütlich, verfressen, lieb
    ['Nicht weinen. Ich lach nur kurz.', 'Oh. Das tut ja mir schon weh.', 'Das kann ich sogar im Schlaf.'],
    ['Weck mich, wenn du triffst.', 'Brumm. Nervös, Honigschnute?', 'Ich drück dir alle Tatzen. Fast.'],
    ['Das war süßer als Honig.', 'Bärenstark, du!', 'Dafür gibt’s eine Tatze drauf!'],
    ['Umarmung! Und zwar die dicke.', 'Hach, ich freu mich ganz rund!', 'Ich teil meinen Honig mit dir!'],
    ['Ich brauch jetzt Honig.', 'Tatzen sind halt keine Finger.', 'Brummel, grummel, Mist.'],
    ['Huch, bin ich etwa gut?', 'Dicke Tatze, feines Händchen.', 'Sanft wie ein Bär. Also: rums!']],
  hase: [                                                            // schreckhaft, niedlich, überraschend frech
    ['Hihi! … ’tschuldigung. Hihi!', 'Hoppla, Stein weggehoppelt!', 'Das war wohl nix mit Möhre.'],
    ['Ich bin ganz leise … BUH!', 'Klopft dein Herz auch so laut?', 'Nicht wackeln! Jetzt wackelst du.'],
    ['Wow, mir stehen die Ohren!', 'Du kriegst meine beste Möhre!', 'Löffel hoch für dich!'],
    ['Ich hüpf mit! Boing, boing!', 'Kuschelalarm! Das war so toll!', 'Hopp, hopp, hurra für dich!'],
    ['Ach, du dicke Möhre!', 'Menno! Meine Pfote hat gezuckt.', 'Ich guck nie wieder hin!'],
    ['Klein, flauschig, gefährlich.', 'Huch! War das etwa ich?', 'Angsthase? Volltreffer-Hase!']],
  katze: [                                                           // hochnäsig, sparsam mit Gefühl
    ['Wie peinlich. Für dich.', 'Süß. Du hast es versucht.', 'Das hab ich gesehen. Leider.'],
    ['Gähn. Bist du schon dran?', 'Nur zu. Ich putz mir die Pfote.', 'Soll ich den Stein schubsen?'],
    ['Nicht schlecht. Für Personal.', 'Ich bin fast beeindruckt.', 'Du darfst mich jetzt kraulen.'],
    ['Ich schnurre. Erzähl’s keinem.', 'Na gut, komm her. Köpfchen!', 'Schnurr. Ganz fein gemacht.'],
    ['Das war so geplant. Geh weg.', 'Fauch! Keiner hat was gesehen.', 'Wer hat das Brett verrückt?'],
    ['Applaus bitte. Und Thunfisch.', 'Ich weiß. Ich bin großartig.', 'Samtpfote, Kralle, Treffer.']],
  rentier: [                                                         // laut, übermütig, mit leuchtender Nase
    ['Guter Flug! Falsche Richtung.', 'Da lacht ja der ganze Stall!', 'Zieh mal die Fäustlinge aus!'],
    ['Röhr! Na, erschrocken?', 'Vorsicht, hier ist’s glatt!', 'Meine Nase leuchtet: Gefahr!'],
    ['Mein Geweih verneigt sich!', 'Du darfst vorn am Schlitten!', 'Du ziehst ja voll durch!'],
    ['Ehrenrunde! Halt dich fest!', 'Röööhr! Auf dich!', 'Ich glüh vor Freude! Siehste?'],
    ['Jetzt seh ich echt rot!', 'Mist! Geweih im Weg.', 'Voll in die Schneewehe!'],
    ['Platz da, hier kommt der Chef!', 'Rote Nase, heißer Huf!', 'Vollgas, Volltreffer, Rudi!']]
};
const N = ANLASS.length, FASSUNGEN = 3, anlass = (i) => (i - AB) % N;
export const gibt = (i) => Number.isInteger(i) && i >= AB && i < AB + N * FASSUNGEN;
export const spruch = (wer, i) => (SPRUECHE[wer] || SPRUECHE.frida)[anlass(i)][Math.floor((i - AB) / N)];
export const geste = (i) => ANLASS[anlass(i)].slice(2);
export const zeile = (i) => anlass(i) * FASSUNGEN + Math.floor((i - AB) / N);      // der wievielte Spruch im Block der Figur, von oben gezählt

/* Was die Leiste gerade anbietet: je Anlass einen Spruch. Ist er gerufen, rückt dort der nächste nach; der Würfel tauscht alle. */
const dran = {}, reihe = (wer) => dran[wer] || (dran[wer] = ANLASS.map(() => 0));
export const nummer = (wer, k) => AB + reihe(wer)[k] * N + k;
export function gerufen(wer, i) { reihe(wer)[anlass(i)] = (Math.floor((i - AB) / N) + 1) % FASSUNGEN; }
export function wuerfle(wer) { reihe(wer).forEach((v, k, r) => { r[k] = (v + 1) % FASSUNGEN; }); }
/* Die Knöpfe der Leiste beschriften; el: die sechs Knöpfe */
export function beschrifte(el, wer) {
  el.forEach((b, k) => { const t = spruch(wer, nummer(wer, k)); if (b.lastChild && b.lastChild.textContent === t) return; const z = document.createElement('i'), w = document.createElement('span'); z.textContent = ANLASS[k][1]; z.setAttribute('aria-hidden', 'true'); w.textContent = t; b.replaceChildren(z, w); b.setAttribute('aria-label', ANLASS[k][0] + ': ' + t); });
}

/* Der Computer sucht sich selbst aus, wann er etwas sagt: passend zu dem, was seine Figur gerade zeigt (Regung und Anlass aus reaktion.js),
   und nicht zu oft. Gibt die Nummer des Spruchs oder -1. */
const PAUSE = 15000, LUST = 0.55; let zuletzt = -1e9;
export function vonSelbst(regung, fall, jetzt, zufall = Math.random, wer = 'frida') {
  const du = fall.startsWith('du ') || fall.startsWith('dein '), froh = regung === 'lacht' || regung === 'kichert' || regung === 'jubelt';
  const k = fall.includes('weit zurück') ? -1 : du && froh ? 0 : du && regung === 'klatscht' ? (zufall() < 0.5 ? 2 : 3) : !du && froh && fall.startsWith('ich ') ? 5 : (fall.startsWith('ich ver') || fall.startsWith('mein ')) && ['autsch', 'knurrt', 'schade'].includes(regung) ? 4 : -1;
  if (k < 0 || jetzt - zuletzt < PAUSE || zufall() > LUST) return -1;
  zuletzt = jetzt; const i = nummer(wer, k); gerufen(wer, i); return i;
}

/* ---------- die Blasen ---------- */
export const dauer = (text) => 2500 + text.length * 45;                 // lang genug zum Lesen
const RAND = 8, SPITZE = 11, $ = (i) => document.getElementById(i), eng = (v, a, b) => Math.max(a, Math.min(b, v));
const blase = (id) => { const el = document.createElement('div'); el.id = id; el.className = 'ruf'; el.hidden = true; $('app').appendChild(el); return { el, bis: 0, lage: '' }; };
let drueben = null, meine = null;
function auf(q, text, ort) {
  const { el } = q; el.hidden = false; el.className = 'ruf' + (text.length > 20 ? ' lang' : ''); el.style.maxWidth = ''; el.textContent = text; q.bis = performance.now() + dauer(text); q.lage = ''; q.rechts = undefined;
  stelle(q, ort); void el.offsetWidth; el.classList.add('an');
}
function zu(q) { if (q && !q.el.hidden) { q.el.hidden = true; q.bis = 0; } }
/* ort: links und rechts von l bis r steht der Kopf, m ist die Höhe des Mundes, frei die Rechtecke, die frei bleiben müssen; oben und unten die Grenzen */
function stelle(q, o) {
  const { el } = q, W = innerWidth;
  if (q.rechts === undefined) {
    q.rechts = o.rechts ?? W - o.r >= o.l; const platz = (q.rechts ? W - o.r : o.l) - RAND - SPITZE; el.style.maxWidth = Math.round(Math.max(q === meine ? 122 : 76, Math.min(platz, 210 * o.g))) + 'px'; el.classList.toggle('li', !q.rechts);
    q.b = el.offsetWidth; q.h = el.offsetHeight;
  }
  const x = eng(q.rechts ? o.r + SPITZE : o.l - SPITZE - q.b, RAND, W - RAND - q.b); let y = eng(o.m - q.h * 0.6, o.oben, Math.max(o.oben, o.unten - q.h));
  for (const f of o.frei) if (f.left < x + q.b + 4 && f.right > x - 4 && f.top < y + q.h + 4 && f.bottom > y - 4) y = f.bottom + 6;
  const k = Math.round(x) + 'px,' + Math.round(y) + 'px'; if (k === q.lage) return;
  q.lage = k; el.style.translate = k.replace(',', ' '); el.style.setProperty('--sy', Math.round(eng(o.m - y, 16, q.h - 16)) + 'px');
}
const knoepfe = () => ['btnEmo', 'glocke'].map($).filter((b) => b && !b.hidden).map((b) => b.getBoundingClientRect());
function ortDrueben() {
  const S = window.__szene, k = window.__sitz && window.__sitz.kopfBild(), { W, H, oben, g } = S.view;
  return k ? { ...k, oben: oben + 8, frei: knoepfe(), g } : { l: 0, r: 0, m: oben + 40, oben: oben + 8, unten: H, frei: knoepfe(), g, rechts: true };      // sie ist noch unterwegs oder nicht im Bild
}
function ortMeine() {                                                 // links von der eigenen Figur: Rechts liegt der Zettel auf dem Tisch
  const S = window.__szene, l = window.__sitz ? window.__sitz.eigen.lage(0) : { x: S.view.W / 2, y: S.view.H, h: S.view.H * 0.25 }, o = $('modeBtn').getBoundingClientRect();
  return { l: l.x - l.h * 0.34, r: l.x + l.h * 0.34, m: l.y - l.h * 0.72, oben: 0, unten: o.top - 8, frei: [], g: S.view.g, rechts: false };
}
export function ruftDrueben(text) { drueben = drueben || blase('rufDrueben'); drueben.el.setAttribute('role', 'status'); auf(drueben, text, ortDrueben()); }
export function rufeSelbst(text) { meine = meine || blase('rufMeine'); auf(meine, text, ortMeine()); }
export function stille() { zu(drueben); zu(meine); }
/* Einmal je Bild */
export function takt() {
  const an = [drueben, meine].filter((q) => q && !q.el.hidden); if (!an.length) return;
  const S = window.__szene, jetzt = performance.now(); if (document.querySelector('.ov.open') || S.replay() || S.tisch()) { stille(); return; }
  for (const q of an) {
    if (jetzt > q.bis || (q === meine && (S.ptr.mode === 'stroke' || S.ptr.mode === 'grab'))) { if (q.el.classList.contains('an')) { q.el.classList.remove('an'); q.bis = jetzt + 220; } else if (jetzt > q.bis) zu(q); continue; }
    stelle(q, q === drueben ? ortDrueben() : ortMeine());
  }
}
