/* Kurze Sprüche in Sprechblasen, je Figur eigene. Man löst sie wie ein Emote aus, und sie reisen auch wie eines: Nummer 0 bis 5 sind die
   Gesichter, ab AB kommen die Sprüche. Übertragen wird nur die Nummer, der Text steht hier; ein älterer Stand überhört sie einfach.
   Die Figur bewegt sich passend dazu (EMO in sitz.js, gleiche Reihenfolge): winkt, klatscht, kichert, staunt, knurrt, jubelt.
   - Die Blase des anderen steht neben dem Kopf der Figur gegenüber, nie auf ihr, nie über den Knöpfen und oberhalb des Bretts.
   - Die eigene steht neben der kleinen eigenen Figur (eigen.js) und macht wie sie beim Schnipsen Platz.
   - „Am Tisch“ steht der Spruch auf dem Zettel der anderen Person, für sie aufrecht (rufe in tisch.js).
   Neue Figur: hier eine Zeile. Höchstens etwa 20 Zeichen, kein Wort länger als 13, sonst wird die Blase zu breit. */
export const AB = 6;
export const SPRUECHE = {
  //         Gruß               Lob                 Necken               Knapp                 Ärger                 Jubel
  frida:   ['Auf geht’s!',      'Stark gespielt!',  'Trau dich!',        'Ui, war das knapp!', 'Och nööö!',          'Juhuuu!'],
  oskar:   ['Ran ans Holz!',    'Saubere Arbeit!',  'Na, zittert da wer?', 'Haarscharf!',      'Verflixte Axt!',     'Baum fällt!'],
  santa:   ['Ho, ho, ho!',      'Das war artig!',   'Rute oder Keks?',   'Heiliger Schlitten!', 'Schöne Bescherung!', 'Frohes Fest!'],
  fuchs:   ['Na, bereit?',      'Ganz schön schlau!', 'Reingefallen!',   'Um Haaresbreite!',   'Das war Absicht!',   'Köpfchen!'],
  baer:    ['Moin, moin.',      'Bärenstark!',      'Nur die Ruhe …',    'Brumm, war das eng!', 'Ich geh schlafen.', 'Honig für alle!'],
  hase:    ['Huhu!',            'Möhrenstark!',     'Na, Angsthase?',    'Huch!',              'Ach, du Möhre!',     'Hopp, hopp, hurra!'],
  katze:   ['Miau.',            'Ganz nett.',       'Gähn …',            'Beinahe, Mäuschen.', 'Fauch!',             'Schnurrrr!'],
  rentier: ['Röööhr!',          'Rasant!',          'Vorsicht, glatt!',  'Um Geweihbreite!',   'Ich seh rot!',       'Volle Fahrt!']
};
export const spruch = (wer, i) => (SPRUECHE[wer] || SPRUECHE.frida)[i - AB];
export const gibt = (i) => Number.isInteger(i) && i >= AB && i < AB + 6;

/* Der Computer sucht sich selbst aus, wann er etwas sagt: passend zu dem, was seine Figur gerade zeigt (Regung und Anlass aus reaktion.js),
   und nicht zu oft. Gibt die Nummer des Spruchs oder -1. */
const PAUSE = 15000, LUST = 0.55; let zuletzt = -1e9;
export function vonSelbst(regung, fall, jetzt, zufall = Math.random) {
  const i = regung === 'jubelt' ? 5 : regung === 'lacht' || regung === 'kichert' ? 2 : regung === 'klatscht' && fall.startsWith('du ') ? 1 : regung === 'staunt' && fall.includes('knapp') ? 3
    : (regung === 'autsch' || regung === 'knurrt' || regung === 'schade') && !fall.includes('weit zurück') ? 4 : -1;
  if (i < 0 || jetzt - zuletzt < PAUSE || zufall() > LUST) return -1;
  zuletzt = jetzt; return AB + i;
}

/* ---------- die Blasen ---------- */
const DAUER = 2900, RAND = 8, SPITZE = 11, $ = (i) => document.getElementById(i), eng = (v, a, b) => Math.max(a, Math.min(b, v));
const blase = (id) => { const el = document.createElement('div'); el.id = id; el.className = 'ruf'; el.hidden = true; $('app').appendChild(el); return { el, bis: 0, lage: '' }; };
let drueben = null, meine = null;
function auf(q, text, ort) {
  const { el } = q; el.hidden = false; el.className = 'ruf'; el.style.maxWidth = ''; el.textContent = text; q.bis = performance.now() + DAUER; q.lage = ''; q.rechts = undefined;
  stelle(q, ort); void el.offsetWidth; el.classList.add('an');
}
function zu(q) { if (q && !q.el.hidden) { q.el.hidden = true; q.bis = 0; } }
/* ort: links und rechts von l bis r steht der Kopf, m ist die Höhe des Mundes, frei die Rechtecke, die frei bleiben müssen; oben und unten die Grenzen */
function stelle(q, o) {
  const { el } = q, W = innerWidth;
  if (q.rechts === undefined) {
    q.rechts = o.rechts ?? W - o.r >= o.l; const platz = (q.rechts ? W - o.r : o.l) - RAND - SPITZE; el.style.maxWidth = Math.round(Math.max(76, Math.min(platz, 210 * o.g))) + 'px'; el.classList.toggle('li', !q.rechts);
    q.b = el.offsetWidth; q.h = el.offsetHeight;
  }
  const x = eng(q.rechts ? o.r + SPITZE : o.l - SPITZE - q.b, RAND, W - RAND - q.b); let y = eng(o.m - q.h * 0.6, o.oben, Math.max(o.oben, o.unten - q.h));
  for (const f of o.frei) if (f.left < x + q.b + 4 && f.right > x - 4 && f.top < y + q.h + 4 && f.bottom > y - 4) y = f.bottom + 6;
  const k = Math.round(x) + 'px,' + Math.round(y) + 'px'; if (k === q.lage) return;
  q.lage = k; el.style.translate = k.replace(',', ' '); el.style.setProperty('--sy', Math.round(eng(o.m - y, 16, q.h - 16)) + 'px');
}
const knoepfe = () => ['btnEmo', 'btnReplay', 'leiste'].map($).filter((b) => b && !b.hidden).map((b) => b.getBoundingClientRect());
function ortDrueben() {
  const S = window.__szene, k = window.__sitz && window.__sitz.kopfBild(), { W, H, oben, g } = S.view;
  return k ? { ...k, oben: oben + 8, frei: knoepfe(), g } : { l: 0, r: 0, m: oben + 40, oben: oben + 8, unten: H, frei: knoepfe(), g, rechts: true };      // sie ist noch unterwegs oder nicht im Bild
}
function ortMeine() {                                                 // links von der eigenen Figur: Rechts liegt der Zettel auf dem Tisch
  const S = window.__szene, l = window.__sitz ? window.__sitz.eigen.lage(0) : { x: S.view.W / 2, y: S.view.H, h: S.view.H * 0.25 }, o = $('modeBtn').getBoundingClientRect();
  return { l: l.x - l.h * 0.34, r: l.x + l.h * 0.34, m: l.y - l.h * 0.6, oben: 0, unten: o.top - 8, frei: [], g: S.view.g, rechts: false };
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
