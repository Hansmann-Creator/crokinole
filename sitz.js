/* Wer sitzt gegenüber? Setzt die gewählte Figur an den Tisch, führt ihre Hand am Stein und lässt sie auf das Spiel antworten.
   Zwei Handys: gegenüber sitzt die Figur, die der andere gewählt hat. Ein Handy: die Figur dessen, der gerade wartet.
   Im Menü sitzt dort die eigene Wahl, damit man sie sieht. */
import { figur, lade, bereit, NAMEN } from './figuren.js';
import * as R from './reaktion.js';
import { spiegel } from './eigen.js';
import { WARTET } from './gesten.js';
import { vonSelbst, spruch, ruftDrueben, gibt, geste, zeile } from './sprueche.js';
const S = window.__szene, { THREE, scene, C } = S, KANTE = -64, SEITE = 4, GROSS = 0.92, KLEIN = 0.5, LUFT = 1.03, $ = (i) => document.getElementById(i);
const EMO = ['winkt', 'klatscht', 'staunt', 'verlegen', 'weint', 'jubelt', , , , , , , 'kuss', 'zunge', 'duda', 'bizeps', 'five', 'schlag'], DAUER = [2.4, 2.4, 2.4, 2.6, 3.2, 2.6, , , , , , , 2.6, 2.6, 2.6, 2.8, WARTET + 1.6, 2.4];      // 6 bis 11 sind frei, Sprüche ab 100 bringen ihre Bewegung mit (sprueche.js); ab 12: gesten.js, die letzten beiden gehören zum High Five (handschlag.js)
const licht = new THREE.SpotLight(0xffe2c4, 1.5, 0, 0.42, 0.9, 0); licht.position.set(-34, 78, 40); licht.target.position.set(SEITE, 30, KANTE - 10);
const halter = new THREE.Group(); halter.add(licht, licht.target); scene.add(halter);      // liegt das Gerät zwischen beiden, geht die Kamera um den Tisch, und die Figur setzt sich ihr gegenüber

const eigen = spiegel(S, halter, { x: SEITE, z: KANTE, gross: GROSS });
const cache = {}, zweit = {}; let gruss = ''; let akt = null, wer = '', farbe = '', mass = GROSS, gegner = null, bis = 0;
let vorrang = 0, plan = [], zuletzt = [];                                // bis wann ein selbst gewähltes Emote läuft; was noch kommt; was zuletzt zu sehen war
const kennt = (w) => typeof w === 'string' && Object.hasOwn(NAMEN, w), wahl = () => (kennt(S.settings.fig) ? S.settings.fig : 'frida'), andere = (w) => (w === 'santa' ? 'rentier' : w === 'oskar' ? 'frida' : w === 'frida' ? 'oskar' : 'santa');
/* Wer für den Computer spielt: im Menü die gemerkte Wahl, solange man es nicht selbst ist; in der Partie, wer sich zu Beginn hingesetzt hat. */
const kiWahl = () => (kennt(S.settings.kiFig) && S.settings.kiFig !== wahl() ? S.settings.kiFig : andere(wahl())), drueben = () => { const m = S.M(); return m && m.ki && kennt(m.kiFig) ? m.kiFig : andere(wahl()); };
/* Geteilter Bildschirm: Jeder sieht sein Gegenüber, also sitzen beide Figuren am Tisch, jede nur für die andere Hälfte sichtbar
   (fuerBlick, je Bild zweimal). akt ist wie immer die Figur der Person, die wartet; neben ist die der Person am Zug. Wechselt der
   Zug, tauschen nur die Rollen, keine setzt sich um. */
let neben = null, nebenWer = '', nebenFarbe = '', nebenBis = 0, nebenEmo = 0, nebenMass = '';
function setzeNeben(w, f) {
  if (w !== nebenWer) {
    if (!bereit(w)) { lade(w).then(() => S.dirty(), () => {}); return; }
    raeumeNeben(); if (cache[w]) eigen.ende(cache[w]);
    neben = cache[w] || (cache[w] = figur(THREE, w, f)); nebenWer = w; nebenFarbe = nebenMass = ''; neben.group.position.set(SEITE, S.TABLE_Y, KANTE); halter.add(neben.group); neben.setMood('ruhig'); neben.setGreif(null); neben.setUmsehen(0, 0, 0); S.dirty();
  }
  if (f !== nebenFarbe) { neben.setFarbe(f); nebenFarbe = f; }
  const k = w + S.view.W + 'x' + S.view.H; if (k !== nebenMass) { nebenMass = k; neben.group.scale.setScalar(tischMass(w, 1 - S.platz())); S.dirty(); }
}
function raeumeNeben() { if (!neben) return; neben.group.visible = true; if (neben !== akt) halter.remove(neben.group); neben = null; nebenWer = ''; nebenBis = nebenEmo = 0; S.dirty(); }
function tauscheNeben() { [akt, neben, wer, nebenWer, farbe, nebenFarbe, bis, nebenBis, vorrang, nebenEmo] = [neben, akt, nebenWer, wer, nebenFarbe, farbe, nebenBis, bis, nebenEmo, vorrang]; fuer = nebenMass = ''; plan = []; zuletzt = []; }
function zeigeNeben(m, sek, stark = 1) { if (!neben) return false; if (neben.mood === m) neben.setMood('ruhig'); neben.setMood(m, stark); nebenBis = performance.now() + sek * 1000; return true; }
function setze(w, f) {
  if (neben && w === nebenWer) tauscheNeben();
  if (w !== wer) {
    // Modellierte Figuren kommen erst bei Bedarf übers Netz; bis dahin bleibt sitzen, wer schon da ist
    if (!bereit(w)) { lade(w).then(() => S.dirty(), () => {}); return akt; }
    if (akt) halter.remove(akt.group);
    if (cache[w]) eigen.ende(cache[w]);
    akt = cache[w] || (cache[w] = figur(THREE, w, f)); akt.group.position.set(SEITE, S.TABLE_Y, KANTE); akt.group.scale.setScalar(mass); halter.add(akt.group); akt.setMood('ruhig'); akt.setGreif(null); akt.setUmsehen(0, 0, 0); wer = w; farbe = ''; bis = vorrang = 0; plan = []; zuletzt = []; S.dirty(); if (gruss === w) { gruss = ''; zeige('winkt', 1.8); }
  }
  if (f !== farbe) { akt.setFarbe(f); farbe = f; }
  return akt;
}
function besetze() {
  if (S.tisch() && !S.geteilt() && S.cs.el >= 1.4 && eigen.laeuft()) return;            // von oben sieht niemand, wer dort sitzt: erst das Emote zu Ende
  const m = S.M(), s = S.platz(), f = S.farben(), menue = $('menu') && $('menu').classList.contains('open');
  if (menue && S.view.gast !== undefined) { if (S.view.gast) { if (S.view.gast !== wer) gruss = S.view.gast; setze(S.view.gast, f[1]); } }      // „Neue Partie“: Hier sitzt schon, mit wem man spielen wird
  else if (menue && (!m || m.mode !== 'online')) setze(wahl(), f[0]);
  else if (!m) setze(andere(wahl()), f[1]);
  else if (m.mode === 'online') setze(gegner || andere(wahl()), f[1 - s]);
  else setze(s === 0 ? drueben() : wahl(), f[1 - s]);
  if (S.geteilt()) setzeNeben(s === 0 ? wahl() : andere(wahl()), f[s]); else raeumeNeben();
}
/* Das Emote der Person s an ihrem eigenen Rand: ihre Figur, wie der andere sie sieht. Meist gibt es sie schon, aus dem Menü oder weil sie
   abwechselnd gegenüber sitzt. Nur wenn sie gerade selbst dort zu sehen ist (beide haben dieselbe gewählt), braucht es eine zweite. */
const meine = (s) => { const m = S.M(); return m && m.mode !== 'online' && s === 1 ? drueben() : wahl(); };
function zweite(w) { return zweit[w] || (zweit[w] = figur(THREE, w)); }
function leihe(s) {                         // ihre Figur, und was zu tun ist, wenn sie wieder frei ist
  const w = meine(s); if (!bereit(w)) { lade(w).catch(() => {}); return null; }
  const geliehen = w === wer && akt && !akt.group.visible, f = w === wer && !geliehen ? zweite(w) : cache[w] || (cache[w] = figur(THREE, w));
  f.setFarbe(S.farben()[S.M() ? s : 0]);
  return [f, () => { if (geliehen && f === akt) { halter.add(f.group); f.group.scale.setScalar(mass); f.group.visible = false; } S.dirty(); }, HOCH[w] || 70];
}
/* Die Figur der Person s für die Bühne: Wer gegenüber sitzt, steht dafür kurz auf. o wie in eigen.js. Gibt false zurück, solange das Modell noch lädt. */
const werIst = (s) => { const m = S.M(); return s !== S.seat() && m && m.mode === 'online' ? gegner || andere(wahl()) : meine(s); };
function buehne(s, stimmung, o) {
  const w = werIst(s); if (!bereit(w)) { lade(w).catch(() => {}); return false; }
  const da = w === wer && akt, frei = da && !eigen.laeuft(akt), f = da ? (frei ? akt : zweite(w)) : cache[w] || (cache[w] = figur(THREE, w)); f.setFarbe(S.farben()[s]);
  return eigen.buehne(f, stimmung, HOCH[w] || 70, () => { if (f === akt) { halter.add(f.group); f.group.scale.setScalar(mass); farbe = ''; bis = 0; } S.dirty(); }, o) && f;
}
/* In einem ruhigen Moment die Figuren bereit machen, die bald freigestellt zu sehen sind (waerme in eigen.js): im Menü die beiden für die Bühne,
   in der Partie die eigene für ihr erstes Emote. Eine nach der anderen. */
const ruhig = () => S.G.phase !== 'moving' && !S.ptr.mode && !S.replay(); let waermeAb = performance.now() + 4000;
function vorwaermen(now) {
  if (now < waermeAb || !akt || !ruhig()) return; waermeAb = now + 1500;
  for (const s of S.M() ? [S.seat(), 1 - S.seat()] : [0, 1]) {
    const w = S.M() ? werIst(s) : s ? (S.settings.gegner === 'mKi' ? kiWahl() : andere(wahl())) : wahl(); if (!bereit(w)) { lade(w).catch(() => {}); return; }
    const f = S.M() && s === S.seat() && w === wer ? zweite(w) : cache[w] || (cache[w] = figur(THREE, w)); if (!eigen.warm(f)) { eigen.waerme(f, ruhig); return; }
  }
}
const regt = (i) => (gibt(i) ? geste(i) : EMO[i] ? [EMO[i], DAUER[i]] : null);      // Nummer eines Emotes oder Spruchs: Bewegung und Sekunden
/* Bei einem Spruch redet sie: Mund, Kopf und Hände passen zu den Worten (szenen.js) */
const redet = (f, w, i) => { if (f && gibt(i)) f.redet(spruch(w, i), zeile(i)); };
function eigenes(i, s = S.seat()) { const g = regt(i), q = g && leihe(s); if (!q || !eigen.zeige(q[0], g[0], g[1], s, q[2], q[1])) return false; redet(q[0], meine(s), i); return true; }
/* Im Menü schon holen, was beim Blättern als Nächstes kommt */
function nachbarn() { const L = Object.keys(NAMEN), i = L.indexOf(wahl()); lade(L[i]).then(() => Promise.all([lade(L[(i + 1) % L.length]), lade(L[(i + L.length - 1) % L.length])])).catch(() => {}); }
const nachbarnDa = () => { const L = Object.keys(NAMEN), i = L.indexOf(wahl()); return [L[(i + 1) % L.length], L[(i + L.length - 1) % L.length]].every(bereit); };      // für den Ladebildschirm
function zeige(m, sek, stark = 1) { if (!akt) return; if (akt.mood === m) akt.setMood('ruhig'); akt.setMood(m, stark); bis = performance.now() + sek * 1000; }

/* So groß wie möglich, aber der Scheitel samt Ohren, Geweih oder Mütze bleibt unter der Leiste am oberen Rand (S.view.oben).
   Quer sitzt die Figur in der Lücke der Leiste (S.view.links bis rechts), dort reicht der Bildrand.
   Gerechnet für den normalen Sitz, neu bei jeder Figur und jeder Bildschirmgröße; kleine Figuren bleiben klein. */
const BREIT = 25;                         // halbe Breite samt Ohren und Schultern, bei Größe 1
const P3 = new THREE.Vector3(), sicht = new THREE.PerspectiveCamera(); let fuer = '';
const HOCH = { frida: 60.5, oskar: 69.5, santa: 74, fuchs: 72, baer: 62.5, hase: 63, katze: 57.5, rentier: 78 }, hoehe = () => HOCH[wer];      // Scheitel über dem Tisch bei Größe 1, in Ruhe, gemessen
const bild = (x, y) => { P3.set(SEITE + x, S.TABLE_Y + y, KANTE - 4).project(sicht); return { x: (P3.x + 1) / 2 * S.view.W, y: (1 - P3.y) / 2 * S.view.H }; };
/* Am Tisch bleibt der Scheitel unter dem Zettel gegenüber; mit geteiltem Bildschirm liegt dort keiner, nur die Trennlinie. */
const HINTER = 16;                       // von der anderen Seite gesehen ist der Tisch so viel länger (stube.js, TISCH)
function tischMass(w, s) { const teil = S.geteilt(), rand = (teil ? 6 : 78) * S.view.g; let m = teil ? 0.62 : 0.8; while (m > (teil ? 0.32 : 0.42) && S.tischLuft(S.TABLE_Y + HOCH[w] * LUFT * m, KANTE - 4 - (s ? HINTER : 0), teil && !S.TI.fig ? 0.36 : undefined) < rand) m -= 0.01; return m; }
function passe() {
  const k = wer + S.view.W + 'x' + S.view.H + S.tisch() + S.geteilt() + (S.tisch() ? S.platz() : ''); if (k === fuer) return;
  fuer = k; if (S.tisch()) { mass = tischMass(wer, S.platz()); akt.group.scale.setScalar(mass); S.dirty(); return; } S.heim(sicht); const h = hoehe() * LUFT;
  for (mass = GROSS; mass > KLEIN; mass -= 0.01) { if (bild(0, h * mass).y > (bild(-24 * mass, h * mass).x > S.view.links && bild(24 * mass, h * mass).x < S.view.rechts ? 4 : S.view.oben + 3)) break; }
  akt.group.scale.setScalar(mass); S.dirty();
}

/* ---------- die Hand am Stein ---------- */
const griff = { art: 'lauert', p: new THREE.Vector3(), hin: new THREE.Vector3() };
let stein = null, phi = 0, bewegt = 0, schuss = 0, holt = 0, ziel = null, fest = 0, vor = false;
const HOLT = 0.24, LEGT = 0.85, FACH = [15, 1.6, 13];                    // Sekunden für Ausholen und Auflegen; hier liegen die eigenen Steine neben der Figur
/* Ein neuer Stein des Gegners fällt nicht vom Himmel: die Hand holt ihn vom Tisch und legt ihn auf die Linie. */
function legtAuf(d, m, fertig) {
  const sg = S.sg(), s = d.x * sg < 0 ? -1 : 1;
  d.anim = { t: 0, dur: LEGT, fx: SEITE + s * FACH[0], fy: S.TABLE_Y + FACH[1], fz: KANTE + FACH[2], tx: d.x * sg, ty: C.H_DISC / 2, tz: d.z * sg, arc: 7, done: fertig };
  m.position.set(d.anim.fx, d.anim.fy, d.anim.fz); m.rotation.set(0, 0, 0); return true;
}
/* Der andere hat geschossen: so lange (Sekunden) dauert es noch, bis die Hand hier ausgeholt hat. */
function holtAus(d, sh) {
  if (!akt || document.hidden) return 0;
  const v = Math.hypot(sh.vx, sh.vz) || 1, sg = S.sg(), war = holt; ziel = [sh.vx * sg / v, sh.vz * sg / v];
  const jetzt = performance.now(), schon = vor && war ? Math.max(0, jetzt - war) / 1000 : 0, a = d.anim; let rest = 0; vor = false;
  if (a && a.t < a.dur) { rest = Math.min(0.16, a.dur - a.t); const k = Math.max(0, a.t) / a.dur; a.dur = rest / (1 - k); a.t = k * a.dur; }      // noch beim Auflegen: jetzt zügig
  holt = schon ? war : jetzt + (rest + (griff.art === 'lauert' && !rest ? 0 : 0.06)) * 1000; return rest || !schon ? (holt - jetzt) / 1000 + HOLT : Math.max(0, HOLT - schon);
}
/* Der Finger drüben liegt schon zum Schnipsen auf (an) oder ist ohne Schuss wieder weg: die Hand holt vorab aus und entspannt sich wieder.
   So kommt der Schuss selbst ohne Wartezeit. */
function holtVor(d, an) {
  if (an === vor || !akt || (an && holt)) return;
  vor = an; if (!an) { holt = 0; ziel = null; return; }
  const sg = S.sg(), r = Math.hypot(d.x, d.z) || 1; ziel = [-d.x * sg / r, -d.z * sg / r]; holt = performance.now() + (d.anim ? Math.max(0, d.anim.dur - d.anim.t) * 1000 : 0);
}
function hand(now) {
  if (eigen.laeuft(akt) || streichelt(akt)) return;
  const m = S.M(), G = S.G, d = G.aimDisc, dran = m && (m.mode === 'online' || m.ki) && m.phase === 'play' && d && d.owner !== S.seat();
  if (S.replay()) { akt.setGreif(null); return; }
  if (dran) {
    const sg = S.sg(), r = Math.hypot(d.x, d.z) || 1;
    if (d !== stein) { stein = d; phi = d.phi; bewegt = now; }       // eben hingelegt: der Finger rückt ihn zurecht
    if (Math.abs(d.phi - phi) > 1e-4) { phi = d.phi; bewegt = now; }
    const zeit = performance.now(), a = d.anim;
    /* Ein Emote mitten im eigenen Zug: Es gehört beiden Händen, also lässt sie den Stein so lange los. Setzt drüben der Finger an oder kommt der Schuss, greift sie wieder zu. */
    if (zeit < vorrang && !a && !holt && !vor) { bewegt = now; akt.setGreif(null); return; }
    griff.p.set(d.x * sg, C.H_DISC / 2, d.z * sg); griff.hin.set(-d.x * sg / r, 0, -d.z * sg / r);
    if (a) { a.tx = d.x * sg; a.tz = d.z * sg; const k = Math.min(1, Math.max(0, a.t / a.dur)), e = k * k * (3 - 2 * k); griff.p.set(a.fx + (a.tx - a.fx) * e, a.fy + (a.ty - a.fy) * e + a.arc * Math.sin(Math.PI * k), a.fz + (a.tz - a.fz) * e); griff.art = 'traegt'; bewegt = now; }
    else if (holt && ziel) { griff.art = zeit >= holt ? 'spannt' : 'lauert'; griff.hin.set(ziel[0], 0, ziel[1]); }
    else griff.art = now - bewegt < 520 ? 'schiebt' : 'lauert';
    if (griff.art === 'lauert' || griff.art === 'spannt') { if (!fest) fest = now; if (now - fest > 500 && akt.mood === 'ruhig' && !bis) akt.setMood('zielt'); } else { fest = 0; if (akt.mood === 'zielt') akt.setMood('ruhig'); }
    akt.setGreif(griff); schuss = 0;
  } else if (stein) {
    if (!schuss) { schuss = now; holt = 0; vor = false; ziel = null; fest = 0; const v = Math.hypot(stein.vx, stein.vz); if (G.phase !== 'moving' || v < 1) { stein = null; akt.setGreif(null); return; } const sg = S.sg(); griff.hin.set(stein.vx * sg / v, 0, stein.vz * sg / v); }
    griff.art = 'schnippt'; akt.setGreif({ ...griff });
    if (now - schuss > 520) { stein = null; schuss = 0; akt.setGreif(null); if (akt.mood === 'zielt') akt.setMood('ruhig'); }
  } else { akt.setGreif(null); holt = 0; vor = false; ziel = null; if (akt.mood === 'zielt') akt.setMood('ruhig'); }
}

/* ---------- die Katze streicheln ----------
   streichel(s, fn): Die Person s streichelt. Wer gegenüber sitzt, tut es mit seiner Figur; die eigene Hand kommt vom eigenen Rand ins Bild, so wie man sie selbst
   sieht: der Arm der eigenen Figur, mitten in der Szene, damit Hand und Katze sich richtig verdecken. fn(o, t) füllt je Bild in Weltkoordinaten: p Punkt auf dem
   Fell, n aus dem Fell heraus, hin Strichrichtung, druck und kraul (0 bis 1); false heißt fertig. Ein Schuss geht immer vor. */
const pet = [null, null], PETAB = 0.55, petMass = (f) => 0.8 / Math.max(0.86, Math.min(1.24, f.handmass || 1)), WEGIN = 0.5, V1 = new THREE.Vector3();
function streichel(s, fn) {
  besetze(); if (S.G.phase === 'moving' || S.replay() || eigen.fest()) return false; const teil = S.geteilt(), ich = !teil && (S.tisch() || s === S.seat()); if (pet[s]) schlussPet(pet[s]);
  let f = null; const w = ich ? (S.tisch() ? werIst(s) : meine(s)) : '';
  if (ich) { if (!bereit(w)) { lade(w).catch(() => {}); return false; } f = w === wer || w === nebenWer ? zweite(w) : cache[w] || (cache[w] = figur(THREE, w)); if (pet[1 - s] && pet[1 - s].f === f) return false; if (eigen.laeuft(f)) eigen.ende(f); f.setFarbe(S.farben()[S.M() ? s : 0]); }
  else { f = s === S.platz() && neben ? neben : akt; if (!f || (!teil && s === S.seat())) return false; }
  const q = pet[s] = { s, f, fn, ich, t0: performance.now(), t: 0, weg: 0, o: { art: 'streichelt', p: new THREE.Vector3(), n: new THREE.Vector3(0, 1, 0), hin: new THREE.Vector3(0, 0, 1), druck: 1, kraul: 0, rund: 5, tief: 0.6, t0: PETAB }, g: { art: 'streichelt', p: new THREE.Vector3(), n: new THREE.Vector3(), hin: new THREE.Vector3(), druck: 0, kraul: 0 }, von: new THREE.Vector3() };
   if (fn(q.o, 0) === false) { pet[s] = null; return false; }
  q.anfang = q.o.p.clone(); if (ich) { q.halter = new THREE.Group(); scene.add(q.halter); q.halter.add(f.group); f.group.position.set(0, S.TABLE_Y, KANTE); f.group.scale.setScalar(GROSS * petMass(f)); f.group.visible = true; f.setMood('ruhig'); f.setGreif(null); f.nurArm(true); q.halter.rotation.y = Math.PI + (S.tisch() ? -S.drehung(s) * Math.PI / 180 : 0); woher(q); f.setIch(q.von); }
  S.dirty(); return true;
}
/* Woher der eigene Arm kommt: von unten rechts, genau eine Armlänge entfernt und nur wenig auf die Augen zu. So bleibt er so dick wie die Hand, statt vor der Kamera
   zum Rüssel zu werden, und die Hand selbst ist zu sehen. Weil sich der Blick zur Katze vorbeugt (game.js), liegt fast nur Hand und Ärmelsaum im Bild. */
const HANDORT = new THREE.Vector3(), RX = new THREE.Vector3(), RY = new THREE.Vector3(), RZ = new THREE.Vector3();
function woher(q) {
  const lang = q.f.armlang * GROSS * petMass(q.f) * 0.95; HANDORT.copy(q.mitte || (q.mitte = q.o.p.clone())).lerp(q.o.p, 0.4);      // die Schulter geht nur ein Stück mit, den Rest macht der Arm
  if (S.tisch()) {                                                     // von oben: vom eigenen Rand her, flach über dem Brett; reicht der Arm nicht bis zum Bildrand, wird er länger
    const { W, H } = S.view, w = S.drehung(q.s) * Math.PI / 180, r = Math.max(W, H) * 0.62, b = Math.min(W, H) * 0.24, x = -Math.sin(w) * r + Math.cos(w) * b, y = Math.cos(w) * r + Math.sin(w) * b, c = S.cam.position;
    V1.set(x / W * 2, -y / H * 2, 0.5).unproject(S.cam).sub(c).normalize(); q.von.copy(c).addScaledVector(V1, V1.y < -0.05 ? (12 - c.y) / V1.y : 60);
  } else { S.cam.matrixWorld.extractBasis(RX, RY, RZ); V1.copy(RX).multiplyScalar(0.62).addScaledVector(RY, -0.66).addScaledVector(RZ, 0.42).normalize(); q.von.copy(HANDORT).addScaledVector(V1, lang); q.von.y = Math.max(q.von.y, 4); }
  q.f.group.updateWorldMatrix(true, false); q.f.group.worldToLocal(q.von);
}
function schlussPet(q) { if (pet[q.s] === q) pet[q.s] = null; q.f.setGreif(null); if (q.ich) { q.f.setIch(null); q.f.nurArm(false); scene.remove(q.halter); q.halter.remove(q.f.group); q.f.setMood('ruhig'); } S.dirty(); }
function petTakt(now) {
  for (const q of pet) if (q) {
    const t = (now - q.t0) / 1000, dt = Math.min(0.05, Math.max(0, t - q.t)), g = q.g; q.t = t;
    if (!q.weg && (S.G.phase === 'moving' || S.replay() || (!q.ich && (holt || vor)) || q.fn(q.o, t) === false)) q.weg = t || 1e-3;
    if (!q.ich) { if (q.weg || (q.f !== akt && q.f !== neben)) { schlussPet(q); continue; } }
    else { woher(q); if (q.weg && t - q.weg > WEGIN) { schlussPet(q); continue; } }
    const auf = Math.min(1, Math.max(0, (t - 0.32) / 0.28)); g.p.copy(q.o.p); g.n.copy(q.o.n); g.hin.copy(q.o.hin); g.druck = q.o.druck * auf * auf * (3 - 2 * auf); g.kraul = q.o.kraul; g.rund = q.o.rund; g.tief = q.o.tief; g.kopf = q.o.kopf ?? Math.max(0, 1 - q.o.p.distanceTo(q.anfang) / 5);
    /* Solange sie sich noch zurechtsetzt, wartet die eigene Hand ein Stück entfernt, statt das Bild zu verdecken */
    if (q.ich) { const z = q.o.kommt ?? (q.o.druck > 0.01 || q.da > 0.5 ? 0 : 1); q.da = q.da === undefined ? 0 : q.da + ((1 - z) - q.da) * (1 - Math.exp(-dt * 9)); V1.copy(q.von); q.f.group.localToWorld(V1); g.p.lerp(V1, 0.52 * (1 - q.da)); g.p.y -= 2.5 * (1 - q.da); }
    if (q.weg) { const k = (t - q.weg) / WEGIN; g.druck = 0; V1.copy(q.von); q.f.group.localToWorld(V1); g.p.lerp(V1, k * k * 0.9); }
    /* Geteilt: Die Figur wird im Stand des zuletzt gezeichneten Blicks bewegt, aber vielleicht im anderen gezeigt (fuerBlick dreht den Halter) */
    if (!q.ich && S.geteilt() && (halter.rotation.y !== 0) !== ((q.f === akt ? S.platz() : 1 - S.platz()) === 1)) { g.p.set(-g.p.x, g.p.y, HINTER - g.p.z); for (const v of [g.n, g.hin]) { v.x = -v.x; v.z = -v.z; } }
    q.f.setGreif(g); if (q.ich) { q.f.update((q.uhr = (q.uhr || now / 1000) + dt), g.p); S.figurRegt(1); S.dirty(); }
  }
}
const streichelt = (f) => pet.find((q) => q && !q.ich && q.f === f);

/* ---------- was gerade passiert ist ----------
   Welche Regung zu welchem Ereignis passt, steht in reaktion.js. Hier wird nur beobachtet, was auf dem Brett geschieht, und abgespielt.
   Nichts davon hält einen Zug auf. Ein selbst gewähltes Emote geht immer vor. */
const ihr = () => (S.M() ? 1 - S.seat() : 1), K = S.K;                   // die Steine der Figur
let ruhe = null, raus = null, welt = null, phase = '', runde = '', geschossen = null, nahe = 99, ort = null, geruehrt = 0, gebangt = '', partie = '', serie = [{ patzer: 0, zwanzig: 0 }, { patzer: 0, zwanzig: 0 }], protokoll = null;
const punkte = () => { const m = S.M(), b = K.boardScore(S.world()), f = ihr(), t = [0, 1].map((s) => b[s] + (m ? 20 * m.tw[s] : 0)); return [t[f], t[1 - f]]; };
const liegt = () => S.world().discs.filter((d) => d.st === K.BOARD && d !== S.G.aimDisc).map((d) => [d.uid, d.owner]);
function ruehre(liste, stark, fall) {
  if (!akt || performance.now() < vorrang || eigen.laeuft(akt)) return;
  const m = R.waehle(liste, wer, zuletzt), k = Math.min(1.4, stark * R.laut(wer)); zuletzt = [m, zuletzt[0]]; geruehrt = performance.now();
  zeige(m, R.dauer(m, k), k); if (S.M() && S.M().ki) { const i = vonSelbst(m, fall, geruehrt, Math.random, wer); if (i >= 0) { ruftDrueben(spruch(wer, i)); redet(akt, wer, i); bis = Math.max(bis, performance.now() + 2600); } }      // der Computer hat niemanden, der für ihn tippt
  if (protokoll) protokoll.push({ fall, m, k: +k.toFixed(2), wer });
}
function antworte(now) {
  const w = S.world(), m = S.M(), P = S.G.phase, f = ihr();
  if (P === 'moving' && phase !== 'moving') { if (now > vorrang && akt.mood !== 'ruhig' && akt.mood !== 'zielt') bis = Math.min(bis || 1e12, now + 500); plan = []; nahe = 99; ort = null; }
  phase = P;
  if (w !== welt || !raus) { welt = w; raus = new Set(w.discs.filter((d) => d.st === K.DITCH)); ruhe = null; geschossen = null; }
  // Während die Steine laufen: ein kurzes Zucken, sobald einer vom Brett fliegt; das Urteil kommt, wenn gewertet ist
  if (w.shot) {
    const d = w.shot.disc; geschossen = { s: w.shot.shooter, disc: d };
    if (d.st === K.BOARD) { const [x, z] = ort || [d.x, d.z], ux = d.x - x, uz = d.z - z, l = ux * ux + uz * uz, t = l ? Math.min(1, Math.max(0, -(x * ux + z * uz) / l)) : 0; nahe = Math.min(nahe, Math.hypot(x + ux * t, z + uz * t)); ort = [d.x, d.z]; }
    for (const q of w.discs) if (q.st === K.DITCH && !raus.has(q)) { raus.add(q); if (P === 'moving' && now - geruehrt > 700 && m) ruehre(q.owner === f ? { autsch: 1 } : { staunt: 1 }, 0.7, q.owner === f ? 'mein Stein fliegt raus' : 'dein Stein fliegt raus'); }
  } else {
    for (const q of w.discs) if (q.st === K.DITCH) raus.add(q);
    if (!m && geschossen && !S.G.demo) uebung(geschossen); geschossen = null; if (P !== 'moving') ruhe = { stand: punkte(), liegt: liegt(), tw: S.G.tw, f, w };
  }
  // Partie, Spiel oder Runde vorbei
  if (m && m.id + '/' + m.nr !== partie) { partie = m.id + '/' + m.nr; serie = [0, 1].map(() => ({ patzer: 0, zwanzig: 0 })); }
  const ph = m ? m.phase : ''; if (ph !== runde) {
    const war = runde; runde = ph; plan = [];
    if (war === 'play' && m && m.res && (ph === 'roundEnd' || ph === 'matchEnd')) {
      const t = m.res.tot, g = m.res.gw, si = ph === 'matchEnd' ? S.Modi.sieger(m) : -1, e = R.rundenende({ tot: [t[f], t[1 - f]], spiel: g < 0 || g === undefined ? 0 : g === f ? 1 : -1, ende: ph === 'matchEnd', sieg: si < 0 ? 0 : si === f ? 1 : -1, hoch: klar(m) });
      let an = now + (now - geruehrt < 1500 ? 2100 : 900); for (const [liste, stark] of e.folge) { plan.push({ an, liste, stark, fall: e.fall }); an += 2700; }      // erst die Antwort auf den letzten Schuss, dann die auf die Runde
    }
  }
  if (plan.length && now > plan[0].an && now > vorrang) { const q = plan.shift(); ruehre(q.liste, q.stark, q.fall); }
  // Der Mitspieler zielt, und es geht um viel
  if (m && ph === 'play' && P === 'aim' && m.turn !== f && ruhe && !w.shot) {
    const v = m.id + '/' + m.v; if (!gebangt.startsWith(v + ':')) gebangt = v + ':' + (now + 1800);
    if (now > +gebangt.slice(v.length + 1) && akt.mood === 'ruhig' && !bis) { gebangt = v + ':' + (now + 11000); if (R.bangt(ruhe.stand, m.left[0] + m.left[1], wichtig(ruhe.stand))) ruehre({ bangt: 1 }, 0.9, 'dein Schuss kann alles entscheiden'); }
  }
}
const klar = (m) => { const e = S.Modi.endstand(m); return Math.abs(e[0] - e[1]) >= (m.modus === 'hundert' ? 50 : m.modus === 'match' ? 2 : 4); };
const wichtig = (stand) => R.entscheidend(S.M(), stand, ihr(), S.Modi.RUNDEN, S.Modi.SPIELE, S.Modi.ZIEL);
/* Der Schuss ist gewertet. sum: s Schütze, valid, scored (im Loch), foul und line (vom Brett genommen), alles als uid */
function ergebnis(sum) {
  const m = S.M(); if (!akt || !m || !ruhe || ruhe.f !== ihr() || ruhe.w !== S.world()) return;
  const f = ruhe.f, vor = ruhe.stand, nach = punkte(), da = new Set(liegt().map((q) => q[0])), loch = new Set(sum.scored), d = geschossen && geschossen.disc, war = ruhe.liegt.slice();
  if (d && !war.some((q) => q[0] === d.uid)) war.push([d.uid, d.owner]);
  const weg = war.filter((q) => !da.has(q[0]) && !loch.has(q[0])), zahl = [0, 0]; for (const u of sum.scored) { const q = war.find((e) => e[0] === u); zahl[q ? q[1] : sum.s]++; }
  const eigen = weg.filter((q) => q[1] === sum.s).length, z = serie[sum.s], patzer = !sum.valid || eigen > 0 || zahl[1 - sum.s] > 0;
  z.patzer = patzer ? z.patzer + 1 : 0; z.zwanzig = zahl[sum.s] && !patzer ? z.zwanzig + 1 : 0;
  const lage = { ich: sum.s === f, gueltig: sum.valid, vor, nach, eigen, fremd: weg.length - eigen, loch: [zahl[f], zahl[1 - f]], knapp: !zahl[sum.s] && sum.valid && !!d && (nahe < 2.3 || (da.has(d.uid) && Math.hypot(d.x, d.z) < 5.5)), rest: Math.max(0, m.left[0] + m.left[1] - 1), wichtig: wichtig(vor), serie: { ...z } };
  if (neben && now_() > nebenEmo) {                                    // wer geschossen hat, sitzt der wartenden Person ebenfalls gegenüber und antwortet auf seine Weise
    const um = ([a, b]) => [b, a], v = R.beurteile({ ...lage, ich: !lage.ich, vor: um(vor), nach: um(nach), loch: um(lage.loch) });
    if (v && Math.random() <= v.oft) { const g = R.waehle(v.liste, nebenWer), k = Math.min(1.4, v.stark * R.laut(nebenWer)); zeigeNeben(g, R.dauer(g, k), k); }
  }
  const u = R.beurteile(lage); if (protokoll) protokoll.push({ lage, fall: u && u.fall });
  if (!u) { if (now_() > vorrang && bis && akt.mood !== 'ruhig') bis = Math.min(bis, now_() + 900); return; }
  if (Math.random() > u.oft * (!patzer && !zahl[0] && !zahl[1] && Math.abs(u.plus) <= R.traut(wer) ? 0.5 : 1)) return;      // Kleinigkeiten lässt sie oft auf sich beruhen
  ruehre(u.liste, u.stark, u.fall);
}
const now_ = () => performance.now();
/* Üben: die Figur schaut nur zu */
function uebung({ disc: d }) {
  if ($('menu') && $('menu').classList.contains('open') || !ruhe) return;
  const n = S.G.tw - ruhe.tw;
  if (n > 0) ruehre(S.G.streak >= 3 ? { jubelt: 2, klatscht: 1 } : { klatscht: 2, staunt: 1, nickt: 1 }, n > 1 || S.G.streak >= 3 ? 1.15 : 0.95, 'Üben: Zwanziger');
  else if (d.st !== K.BOARD) ruehre({ kichert: 2, schade: 1 }, 0.75, 'Üben: Stein weg');
  else if (Math.hypot(d.x, d.z) < 5.5 || nahe < 2.3) ruehre({ staunt: 1.5, nickt: 1 }, 0.75, 'Üben: knapp');
}

/* ---------- Auswahl im Menü ---------- */
function knoepfe() { const b = $('mFigur'); if (b) for (const q of b.querySelectorAll('[data-w]')) q.setAttribute('aria-pressed', String(q.dataset.w === wahl())); }
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('#mFigur [data-w]'); if (!b) return;
  S.settings.fig = kennt(b.dataset.w) ? b.dataset.w : 'frida'; S.saveSettings(); knoepfe(); gruss = wahl(); besetze(); nachbarn(); if (S.net.on) S.net.set({ fig: S.settings.fig });
});

/* ---------- Umschauen: jedes Handy sagt dem anderen, wo sein Kopf ist (Versatz vom normalen Sitz) und wohin er schaut ---------- */
let schau = null, schauT = 0, gesagt = '', gesagtT = 0;
const rund = (v) => Math.round(v * 2) / 2, eng = (v, a, b) => Math.min(b, Math.max(a, v));
const takt = () => { const l = S.net.leitung(); return !l ? 180 : l.direkt ? 50 : 120; };      // über die direkte Leitung öfter
function sageBlick(now) {
  const m = S.M(); if (!m || m.mode !== 'online' || now - gesagtT < takt()) return;
  const p = S.kopf(), h = S.heimKopf(), b = [p[0] - h[0], p[1] - h[1], p[2] - h[2], p[3], p[4]].map(rund), k = b.join(); if (k === gesagt) return;
  gesagt = k; gesagtT = now; S.net.set({ bl: b });
}
function umsehen(now) {
  const m = S.M();
  if (!schau || !m || m.mode !== 'online') { akt.setUmsehen(0, 0, 0); return false; }
  akt.setUmsehen(eng(-schau[0] * 0.5, -17, 17), eng(schau[1] * 0.24, -2, 13), eng(-schau[2] * 0.4, -5, 15));      // gegenüber ist alles gespiegelt
  return now - schauT < 1600;
}

const blick = new THREE.Vector3(), t0 = performance.now();
function schritt(now) {
  if (window.__schlag) window.__schlag.takt(); eigen.takt(performance.now()); if (eigen.fest()) return;      // auf der Bühne (auftritt.js) stehen gerade beide Figuren
  besetze(); vorwaermen(performance.now()); if (!akt) return; passe(); petTakt(performance.now()); hand(now); antworte(performance.now()); sageBlick(now); const sucht = umsehen(now);
  const G = S.G, sg = S.sg();
  let d = G.aimDisc; if (G.phase === 'moving') { let v = 4; for (const q of S.world().discs) if (q.st === 0) { const s = Math.hypot(q.vx, q.vz); if (s > v) { v = s; d = q; } } }
  if (d) blick.set(d.x * sg, 0, d.z * sg); else blick.set(0, 0, 0); const kz = streichelt(akt);
  if (sucht && !holt && G.phase !== 'moving') blick.set(-schau[3], 0, -schau[4]);
  else if (($('menu') && $('menu').classList.contains('open')) || (akt.mood !== 'ruhig' && akt.mood !== 'zielt') || (!stein && G.phase !== 'moving' && Math.floor(now / 2600) % 3 === 0)) blick.copy(S.cam.position);      // zwischendurch ein Blick zum Mitspieler
  if (kz) blick.copy(kz.g.p); if (bis && now > bis) { bis = 0; akt.setMood('ruhig'); }
  if (S.geteilt() && neben) return beide(now);
  /* Am Tisch: von ganz oben ist sie nicht im Bild, erst wenn sich jemand umsieht. */
  const um = S.tisch() && S.platz() === 1, da = S.view.gast !== null && (!S.tisch() || S.cs.el < 1.4); if (eigen.laeuft(akt)) { if (!da) return; eigen.ende(akt); } if (akt.group.visible !== da) { akt.group.visible = da; S.dirty(); } halter.rotation.y = um ? Math.PI : 0; halter.position.z = um ? HINTER : 0; if (um) { blick.x *= -1; blick.z *= -1; } if (!da) return;
  if (akt.update((now - t0) / 1000, blick)) S.figurRegt(akt.mood === 'ruhig' && !stein ? 4 : 2);      // ihr weicher Schatten braucht nicht jedes Bild, beim Atmen noch weniger
  schild();
}

/* blick steht in Weltkoordinaten; jede Figur rechnet, als säße sie bei -z. Die eigene Hälfte des anderen ist immer bei +z. */
const blickN = new THREE.Vector3(), AUGE = [0, 70, 90];
function beide(now) {
  const um = S.platz() === 1 ? -1 : 1, z = Math.floor(now / 2600) % 3 === 0, t = (now - t0) / 1000;
  if (nebenBis && now > nebenBis) { nebenBis = 0; neben.setMood('ruhig'); }
  if (blick.y > 1) blick.set(...AUGE); else blick.set(blick.x * um, 0, blick.z * um);
  if (neben.mood !== 'ruhig' || (!z && S.G.phase !== 'moving' && Math.floor(now / 2600) % 5 === 1)) blickN.set(...AUGE); else { const d = S.G.aimDisc; if (S.G.phase !== 'moving') blickN.set(d ? -d.x * um : 0, 0, d ? -d.z * um : 0); else blickN.set(-blick.x, blick.y > 1 ? 0 : blick.y, blick.y > 1 ? 0 : -blick.z); }
  akt.group.visible = neben.group.visible = true;
  const a = akt.update(t, blick), b = neben.update(t, blickN); if (a || b) S.figurRegt(4);
}
/* Bevor die Hälfte der Person s gezeichnet wird: Nur ihr Gegenüber ist da, und das Licht darauf kommt von der richtigen Seite. */
function fuerBlick(s) {
  halter.rotation.y = s === 1 ? Math.PI : 0; halter.position.z = s === 1 ? HINTER : 0; if (!neben || !akt) return;
  const dran = s === S.platz(), el = dran ? S.cs.el : S.TI.ander.el, f = dran ? akt : neben, da = el < 1.4 && (S.TI.fig || S.tischLuft(S.TABLE_Y + HOCH[dran ? wer : nebenWer] * f.group.scale.x, KANTE - (s ? HINTER : 0), el) > -8);      // auf kurzen Handys ist im normalen Blick kein Platz für sie: lieber gar nicht als ohne Kopf
  akt.group.visible = dran && da; neben.group.visible = !dran && da;
}
/* Ein Emote der Person s: Ihre Figur sitzt der anderen gegenüber und spielt es sofort. */
function emoVon(s, i) {
  besetze(); const g = regt(i); if (!g || (s === S.platz() ? S.TI.ander : S.cs).elT > (S.TI.fig ? 0.62 : 0.42)) return false;      // die andere Person schaut gerade steil aufs Brett und sieht sie nicht
  if (s !== S.platz()) return window.__sitz.emo(i);
  if (!zeigeNeben(g[0], g[1])) return false; redet(neben, nebenWer, i); nebenEmo = nebenBis; return true;
}

/* ---------- der Name des anderen: klein neben der Figur, auf Schulterhöhe ----------
   Er wandert mit dem Blick mit und nimmt die Seite mit mehr Platz. Reicht der Platz auf keiner Seite, bleibt er weg: Über oder auf der
   Figur steht er nie, und der Punktestand oben nennt ihn ohnehin. */
const tafel = $('gegName'); let tText = '', tBreit = 0, tHoch = 0, tRechts = true, tLage = '';
const jetzt = (x, y) => { P3.set(SEITE + x * mass, S.TABLE_Y + y * mass, KANTE).project(S.cam); return { x: (P3.x + 1) / 2 * S.view.W, y: (1 - P3.y) / 2 * S.view.H, z: P3.z }; };
let orte = [], orteN = 0;                 // wo die runden Knöpfe stehen: nur ab und zu nachgemessen, denn jedes Messen lässt den Browser die Seite neu ausrechnen
const knopfOrte = () => (orteN-- > 0 ? orte : (orteN = 20, orte = [$('btnEmo'), $('btnReplay')].filter((b) => !b.hidden).map((b) => b.getBoundingClientRect())));
function schild() {
  const m = S.M(), name = !m ? '' : m.ki ? S.nameOf(1 - S.seat()) : m.mode !== 'online' ? S.lokalName(1 - S.seat()) : S.net.opp ? S.net.oppName : '';
  if (!name || document.querySelector('.ov.open') || $('app').classList.contains('bare') || S.replay()) { if (!tafel.hidden) tafel.hidden = true; return; }
  if (name !== tText || tafel.hidden) { tafel.textContent = tText = name; tafel.hidden = false; tBreit = tafel.offsetWidth; tHoch = tafel.offsetHeight / 2; tLage = ''; }
  const neigt = schau ? eng(-schau[0] * 0.5, -17, 17) / mass : 0, W = S.view.W, RAND = 8, kn = knopfOrte();
  /* Schulterhöhe zuerst, dann etwas tiefer, wo die Arme breiter sind; die runden Knöpfe am rechten Rand bleiben frei */
  let ok = false, x = 0, y = 0;
  for (const [hh, b] of [[0.6, BREIT], [0.42, BREIT + 8]]) {
    const l = jetzt(-b + Math.min(0, neigt), hoehe() * hh), r = jetzt(b + Math.max(0, neigt), hoehe() * hh); y = r.y;
    if (y < S.view.oben + 14 || y > S.view.H * 0.8 || r.z >= 1) continue;
    const ende = Math.min(W, ...kn.filter((q) => q.top < y + tHoch && q.bottom > y - tHoch).map((q) => q.left)), rechts = ende - r.x - RAND >= tBreit, links = l.x - RAND >= tBreit;
    if (!rechts && !links) continue;
    if (!(tRechts ? rechts : links)) tRechts = !tRechts;
    ok = true; x = tRechts ? r.x : l.x - tBreit; break;
  }
  tafel.classList.toggle('fort', akt.mood !== 'ruhig' && akt.mood !== 'zielt');      // jubelt oder winkt sie, gehört ihr der Platz
  const k = ok ? Math.round(x) + 'px,' + Math.round(y) + 'px' : 'weg';
  if (k !== tLage) { tLage = k; tafel.style.visibility = ok ? '' : 'hidden'; if (ok) tafel.style.transform = 'translate(' + k + ') translateY(-50%)'; }
}
window.__sitz = {
  hoert(pr) {
    if (kennt(pr.fig) && pr.fig !== gegner) { gegner = pr.fig; if (gegner === wahl()) lade(gegner).then(() => setTimeout(() => { if (gegner === wahl()) zweite(gegner); }, 600)).catch(() => {}); }
    const b = pr.bl; if (Array.isArray(b) && b.length === 5 && b.every(Number.isFinite)) { if (!schau || b.some((v, i) => v !== schau[i])) { if (schau) schauT = performance.now(); schau = b.slice(); } } else schau = null;
  },
  legtAuf, holtAus, holtVor, ergebnis,
  /* Ein selbst gewähltes Emote: löst ab, was gerade läuft, und bis es fertig ist, kommt keine eigene Regung dazwischen */
  emo(i) { besetze(); const g = regt(i); if (!akt || !g) return false; zeige(g[0], g[1]); redet(akt, wer, i); vorrang = bis; return true; },
  /* High Five: die eigene Hand, wie man sie selbst sieht; trifft um treffer (performance.now) auf den Ort, den ziel nennt */
  eigeneHand(treffer, ziel) { const s = S.seat(), q = leihe(s); return !!q && eigen.hand(q[0], treffer, ziel, s, q[1]); },
  streichel, streichelt: (s) => !!pet[s],
  nachbarn, nachbarnDa, eigenes, eigen, buehne, werIst, fuerBlick, emoVon, meine,
  /* Für die Sprechblase: wessen Spruch, und wo auf dem Bildschirm der Kopf gegenüber gerade ist (null: nicht zu sehen) */
  werDrueben: () => { const m = S.M(); return m && m.mode === 'online' && gegner ? gegner : wer || wahl(); },
  kopfBild() {
    if (!akt || !akt.group.visible) return null;
    const n = schau ? eng(-schau[0] * 0.5, -17, 17) / mass : 0, l = jetzt(-BREIT + Math.min(0, n), hoehe() * 0.7), r = jetzt(BREIT + Math.max(0, n), hoehe() * 0.7), u = jetzt(0, 4);
    return r.z >= 1 || r.y < 0 || r.y > S.view.H ? null : { l: l.x, r: r.x, m: r.y, unten: u.y };
  },
  protokoll(an) { return an === undefined ? protokoll : (protokoll = an ? [] : null); },
  nebenDa: () => !!neben && !!akt && akt !== neben, moods: () => { const a = [akt, neben].map((f) => f && f.mood); return S.platz() ? a : a.reverse(); },
  schritt, aktuell: () => akt, scheitel: () => akt ? hoehe() * akt.group.scale.x : 62, zeige, wahl, andere, kiWahl, knoepfe,
  /* Nach dem Start: Wer im Menü sitzt, winkt; kommt das Modell erst später an, dann bei der Ankunft */
  gruesse() { if (akt && wer === wahl()) this.emo(0); else gruss = wahl(); }
};
knoepfe(); besetze();      // schritt() ruft game.js einmal je Bild
