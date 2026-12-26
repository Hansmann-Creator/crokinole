/* High Five: Einer hält die Hand hin (Emote HIN), der andere drückt dasselbe und schlägt damit ein (gesendet wird JA). Dann schlägt die Figur gegenüber
   zu, und von unten kommt die eigene Hand ins Bild, so wie man sie selbst sieht: der Arm der eigenen Figur (hand in eigen.js, Bewegung in gesten.js).
   - Zwei Geräte: Beide rechnen denselben Augenblick aus, in dem die Hände sich treffen. Wer annimmt, schickt die Uhrzeit mit; so lange, wie die
     Nachricht unterwegs war, ist drüben einfach die Vorbereitung kürzer.
   - Ein Gerät im Wechsel: Das Angebot wartet wie jedes Emote, bis das Gerät weitergegeben ist. Computer und Üben: gegenüber schlägt immer ein.
   - Am Tisch und Geteilt sitzen sich zwei echte Menschen gegenüber: Dort schlagen nur die Figuren ein.
   - Nimmt niemand an, klatscht die Figur nach WARTET Sekunden mit sich selbst ab.
   Ein Schuss geht immer vor: Wer gerade zielt, bekommt keine Hand vors Brett. */
import { TREFF, WARTET } from './gesten.js';
const HIN = 16, JA = 17;
const S = window.__szene, { THREE } = S, $ = (i) => document.getElementById(i), VOR = 0.95, P = new THREE.Vector3();
let er = 0, ich = 0, treffer = 0, beugt = 0, uhr = 0, stern = null;
const jetzt = () => performance.now(), knopf = $('btnEmo');
function zeichen() { const an = er > jetzt() && !S.tisch(); knopf.classList.toggle('schlagEin', an); knopf.setAttribute('aria-label', an ? 'High Five annehmen' : 'Emote zeigen'); clearTimeout(uhr); if (an) uhr = setTimeout(zeichen, er - jetzt() + 20); }
const offen = () => er > jetzt();
function weg() { er = ich = 0; zeichen(); }
/* Ich halte hin. selbst: gegenüber sitzt niemand, der tippen könnte, also schlägt die Figur von sich aus ein */
function biete(selbst) { ich = jetzt() + 3000; if (selbst) setTimeout(() => { if (ich) schlage(0); }, 900); }
/* Drüben wird hingehalten. Haben gerade beide zugleich gedrückt, gilt das als angenommen. */
function angeboten() { if (ich > jetzt()) { schlage(0.1); return true; } er = jetzt() + WARTET * 1000 + 300; zeichen(); return false; }
/* alter: so viele Sekunden ist es her, dass angenommen wurde */
/* Für den Schlag beugt man sich vor: Die Kamera geht nah an die Figur heran, dadurch treffen sich die Hände groß in der Mitte des Bildes und vom eigenen Arm ist nur
   das vordere Stück zu sehen. Setzt jemand den Finger an, geht es sofort zurück. */
const BLICK = { e: [-9, 47, 12], t: [-8, 33, -64], fov: 40 }, NAH = { k: 0, ...BLICK }, weich = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * u * (u * (u * 6 - 15) + 10); };
function takt() {
  if (!beugt) return; const t = (jetzt() - treffer) / 1000; if (S.ptr.mode === 'stroke' || S.ptr.mode === 'grab') { beugt = 0; S.view.nah = null; S.dirty(); return; }
  const hin = weich((t + beugt) / (beugt - 0.12)), her = 1 - weich((t - 0.55) / 0.75), wucht = t > 0 ? 0.05 * Math.sin(t * 19) * Math.exp(-t * 7) : 0; NAH.k = Math.min(hin, her) * (1 + wucht); if (t > 1.3) { beugt = 0; S.view.nah = null; } else S.view.nah = NAH; S.dirty();
}
function schlage(alter) {
  const sitz = window.__sitz; er = ich = 0; zeichen(); $('emoOut').className = ''; if (!sitz) return;
  const f = sitz.aktuell(), rest = Math.max(0.5, VOR - alter); treffer = jetzt() + rest * 1000;
  if (f && f.mood !== 'five') sitz.emo(HIN);
  setTimeout(() => sitz.emo(JA), (rest - TREFF) * 1000);
  if (S.ptr.mode !== 'stroke' && S.ptr.mode !== 'grab' && sitz.eigeneHand(treffer, ziel)) beugt = rest;
  setTimeout(klatsch, rest * 1000);
}
/* Wo die Handfläche gegenüber auf dem Bildschirm ist (-1 bis 1) und wie groß dort ein Zentimeter erscheint */
function ziel(aus) {
  const f = window.__sitz && window.__sitz.aktuell(); if (!f || !f.group.visible) return false;
  const a = f.arme[0], g = f.group; g.updateWorldMatrix(true, false); P.set(0, 0, 5).applyQuaternion(a.q).add(a.p); if (a.d) P.add(a.d);
  g.localToWorld(P); const y = P.y, x = P.x, z = P.z; P.project(S.cam); aus.x = P.x; aus.y = P.y; if (P.z > 1) return false;
  P.set(x, y + 1, z).project(S.cam); aus.cm = Math.abs(P.y - aus.y) * g.scale.x; return true;
}
/* Der Augenblick selbst: Knall, kleiner Stern, kurzes Zittern des Telefons */
function klatsch() {
  S.snd.klatsch(); S.buzz([24, 30, 10]); const o = {}; if (S.tisch() || !ziel(o)) return;
  if (!stern) { stern = document.createElement('i'); stern.id = 'schlagStern'; stern.setAttribute('aria-hidden', 'true'); stern.innerHTML = '<svg viewBox="-50 -50 100 100"><g stroke="#fff3c4" stroke-width="5" stroke-linecap="round">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `<path d="M0 ${i % 2 ? -27 : -24}V${i % 2 ? -36 : -46}" transform="rotate(${i * 36 + 8})"/>`).join('') + '</g></svg>'; $('app').appendChild(stern); }
  stern.style.left = (o.x + 1) / 2 * S.view.W + 'px'; stern.style.top = (1 - o.y) / 2 * S.view.H + 'px'; stern.className = ''; void stern.offsetWidth; stern.className = 'an';
}
window.__schlag = { offen, weg, biete, angeboten, schlage, takt };
