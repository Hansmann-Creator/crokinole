/* Wer sitzt gegenüber? Setzt die gewählte Figur an den Tisch, führt ihre Hand am Stein und lässt sie auf das Spiel antworten.
   Zwei Handys: gegenüber sitzt die Figur, die der andere gewählt hat. Ein Handy: die Figur dessen, der gerade wartet.
   Im Menü sitzt dort die eigene Wahl, damit man sie sieht. */
import { figur, lade, bereit, NAMEN } from './figuren.js';
const S = window.__szene, { THREE, scene, C } = S, KANTE = -64, SEITE = 4, GROSS = 0.92, KLEIN = 0.5, LUFT = 1.03, $ = (i) => document.getElementById(i);
const EMO = ['winkt', 'klatscht', 'staunt', 'verlegen', 'weint', 'jubelt'], DAUER = [2.4, 2.4, 2.4, 2.6, 3.2, 2.6];
const licht = new THREE.SpotLight(0xffe2c4, 1.5, 0, 0.42, 0.9, 0); licht.position.set(-34, 78, 40); licht.target.position.set(SEITE, 30, KANTE - 10); scene.add(licht, licht.target);

const cache = {}; let gruss = ''; let akt = null, wer = '', farbe = '', mass = GROSS, gegner = null, bis = 0;
const kennt = (w) => typeof w === 'string' && Object.hasOwn(NAMEN, w), wahl = () => (kennt(S.settings.fig) ? S.settings.fig : 'frida'), andere = (w) => (w === 'santa' ? 'rentier' : w === 'oskar' ? 'frida' : w === 'frida' ? 'oskar' : 'santa');
function setze(w, f) {
  if (w !== wer) {
    // Modellierte Figuren kommen erst bei Bedarf übers Netz; bis dahin bleibt sitzen, wer schon da ist
    if (!bereit(w)) { lade(w).then(() => S.dirty(), () => {}); return akt; }
    if (akt) scene.remove(akt.group);
    akt = cache[w] || (cache[w] = figur(THREE, w, f)); akt.group.position.set(SEITE, S.TABLE_Y, KANTE); akt.group.scale.setScalar(mass); scene.add(akt.group); akt.setMood('ruhig'); akt.setGreif(null); akt.setUmsehen(0, 0, 0); wer = w; farbe = ''; bis = 0; S.dirty(); if (gruss === w) { gruss = ''; zeige('winkt', 1.8); }
  }
  if (f !== farbe) { akt.setFarbe(f); farbe = f; }
  return akt;
}
function besetze() {
  const m = S.M(), s = S.seat(), f = S.farben(), menue = $('menu') && $('menu').classList.contains('open');
  if (menue && (!m || m.mode !== 'online')) setze(wahl(), f[0]);
  else if (!m) setze(andere(wahl()), f[1]);
  else if (m.mode === 'online') setze(gegner || andere(wahl()), f[1 - s]);
  else setze(s === 0 ? andere(wahl()) : wahl(), f[1 - s]);
}
/* Im Menü schon holen, was beim Blättern als Nächstes kommt */
function nachbarn() { const L = Object.keys(NAMEN), i = L.indexOf(wahl()); lade(L[i]).then(() => Promise.all([lade(L[(i + 1) % L.length]), lade(L[(i + L.length - 1) % L.length])])).catch(() => {}); }
function zeige(m, sek) { if (!akt) return; akt.setMood(m); bis = performance.now() + sek * 1000; }

/* So groß wie möglich, aber der Scheitel samt Ohren, Geweih oder Mütze bleibt unter der Leiste am oberen Rand (S.view.oben).
   Quer sitzt die Figur in der Lücke der Leiste (S.view.links bis rechts), dort reicht der Bildrand.
   Gerechnet für den normalen Sitz, neu bei jeder Figur und jeder Bildschirmgröße; kleine Figuren bleiben klein. */
const BREIT = 25;                         // halbe Breite samt Ohren und Schultern, bei Größe 1
const P3 = new THREE.Vector3(), sicht = new THREE.PerspectiveCamera(); let fuer = '';
const HOCH = { frida: 61, oskar: 74.5, santa: 72.5, fuchs: 69, baer: 61, hase: 67, katze: 58, rentier: 74.5 }, hoehe = () => HOCH[wer];      // Scheitel über dem Tisch bei Größe 1, in Ruhe, gemessen
const bild = (x, y) => { P3.set(SEITE + x, S.TABLE_Y + y, KANTE - 4).project(sicht); return { x: (P3.x + 1) / 2 * S.view.W, y: (1 - P3.y) / 2 * S.view.H }; };
function passe() {
  const k = wer + S.view.W + 'x' + S.view.H; if (k === fuer) return;
  fuer = k; S.heim(sicht); const h = hoehe() * LUFT;
  for (mass = GROSS; mass > KLEIN; mass -= 0.01) { if (bild(0, h * mass).y > (bild(-24 * mass, h * mass).x > S.view.links && bild(24 * mass, h * mass).x < S.view.rechts ? 4 : S.view.oben + 3)) break; }
  akt.group.scale.setScalar(mass); S.dirty();
}

/* ---------- die Hand am Stein ---------- */
const griff = { art: 'lauert', p: new THREE.Vector3(), hin: new THREE.Vector3() };
let stein = null, phi = 0, bewegt = 0, schuss = 0, holt = 0, ziel = null, fest = 0;
const HOLT = 0.42, LEGT = 0.85, FACH = [15, 1.6, 13];                    // Sekunden für Ausholen und Auflegen; hier liegen die eigenen Steine neben der Figur
/* Ein neuer Stein des Gegners fällt nicht vom Himmel: die Hand holt ihn vom Tisch und legt ihn auf die Linie. */
function legtAuf(d, m, fertig) {
  const sg = S.sg(), s = d.x * sg < 0 ? -1 : 1;
  d.anim = { t: 0, dur: LEGT, fx: SEITE + s * FACH[0], fy: S.TABLE_Y + FACH[1], fz: KANTE + FACH[2], tx: d.x * sg, ty: C.H_DISC / 2, tz: d.z * sg, arc: 7, done: fertig };
  m.position.set(d.anim.fx, d.anim.fy, d.anim.fz); m.rotation.set(0, 0, 0); return true;
}
/* Der andere hat geschossen: so lange (Sekunden) dauert es noch, bis die Hand hier ausgeholt hat. */
function holtAus(d, sh) {
  if (!akt || document.hidden) return 0;
  const v = Math.hypot(sh.vx, sh.vz) || 1, sg = S.sg(); ziel = [sh.vx * sg / v, sh.vz * sg / v]; holt = performance.now();
  const rest = d.anim ? d.anim.dur - d.anim.t : 0; holt += (rest + 0.25 * (griff.art === 'lauert' && !rest ? 0 : 1)) * 1000; return (holt - performance.now()) / 1000 + HOLT;
}
function hand(now) {
  const m = S.M(), G = S.G, d = G.aimDisc, dran = m && m.mode === 'online' && m.phase === 'play' && d && d.owner !== S.seat();
  if (S.replay()) { akt.setGreif(null); return; }
  if (dran) {
    const sg = S.sg(), r = Math.hypot(d.x, d.z) || 1;
    if (d !== stein) { stein = d; phi = d.phi; bewegt = now; }       // eben hingelegt: der Finger rückt ihn zurecht
    if (Math.abs(d.phi - phi) > 1e-4) { phi = d.phi; bewegt = now; }
    const zeit = performance.now(), a = d.anim;
    griff.p.set(d.x * sg, C.H_DISC / 2, d.z * sg); griff.hin.set(-d.x * sg / r, 0, -d.z * sg / r);
    if (a) { a.tx = d.x * sg; a.tz = d.z * sg; const k = Math.min(1, Math.max(0, a.t / a.dur)), e = k * k * (3 - 2 * k); griff.p.set(a.fx + (a.tx - a.fx) * e, a.fy + (a.ty - a.fy) * e + a.arc * Math.sin(Math.PI * k), a.fz + (a.tz - a.fz) * e); griff.art = 'traegt'; bewegt = now; }
    else if (holt && ziel) { griff.art = zeit >= holt ? 'spannt' : 'lauert'; griff.hin.set(ziel[0], 0, ziel[1]); }
    else griff.art = now - bewegt < 520 ? 'schiebt' : 'lauert';
    if (griff.art === 'lauert' || griff.art === 'spannt') { if (!fest) fest = now; if (now - fest > 500 && akt.mood === 'ruhig' && !bis) akt.setMood('zielt'); } else { fest = 0; if (akt.mood === 'zielt') akt.setMood('ruhig'); }
    akt.setGreif(griff); schuss = 0;
  } else if (stein) {
    if (!schuss) { schuss = now; holt = 0; ziel = null; fest = 0; const v = Math.hypot(stein.vx, stein.vz); if (G.phase !== 'moving' || v < 1) { stein = null; akt.setGreif(null); return; } const sg = S.sg(); griff.hin.set(stein.vx * sg / v, 0, stein.vz * sg / v); }
    griff.art = 'schnippt'; akt.setGreif({ ...griff });
    if (now - schuss > 520) { stein = null; schuss = 0; akt.setGreif(null); if (akt.mood === 'zielt') akt.setMood('ruhig'); }
  } else { akt.setGreif(null); holt = 0; ziel = null; if (akt.mood === 'zielt') akt.setMood('ruhig'); }
}

/* ---------- was gerade passiert ist ----------
   Fliegt ein Stein vom Brett oder ist der Schuss ungültig, freut sich hier niemand: Trifft es die Figur selbst, ärgert sie sich ('autsch'),
   trifft es den Mitspieler, bedauert sie ihn ('schade'). Freude gibt es erst, wenn der ganze Schuss gewertet ist. */
let raus = null, welt = null, schlecht = false, phase = '', freut = 0;
const ihr = () => (S.M() ? 1 - S.seat() : 1);                            // die Steine der Figur
function antworte(now) {
  const w = S.world(), m = S.M(), neu = [], P = S.G.phase;
  if (P === 'moving' && phase !== 'moving') { schlecht = false; if (akt.mood !== 'ruhig' && akt.mood !== 'zielt') bis = Math.min(bis || 1e12, now + 500); }
  phase = P;
  if (w !== welt || !raus) { welt = w; raus = new Set(w.discs.filter((d) => d.st >= 2)); }
  for (const d of w.discs) if (d.st === 2 && !raus.has(d)) { raus.add(d); if (P === 'moving') neu.push(d); }
  if (neu.length) { schlecht = true; zeige(neu.some((d) => d.owner === ihr()) ? 'autsch' : 'schade', 2.2); }
  // Runde oder Spiel vorbei
  const ph = m ? m.phase : ''; if (ph !== runde) { const war = runde; runde = ph; if (war === 'play' && m.res && (ph === 'roundEnd' || ph === 'matchEnd')) { const a = m.res.add, e = a[ihr()] - a[1 - ihr()]; if (e) freut = e > 0 ? now + (schlecht ? 2400 : 900) : -now - 900; } else freut = 0; }
  if (freut && now > Math.abs(freut)) { const f = freut; freut = 0; zeige(f > 0 ? 'jubelt' : ph === 'matchEnd' ? 'weint' : 'schade', 3); }
}
let runde = '';
/* Der Schuss ist gewertet. sum: s Schütze, valid, scored (im Loch), foul und line (vom Brett genommen), alles als uid */
function ergebnis(sum) {
  if (!akt) return; const f = ihr(), w = S.world(), wem = (l) => l.map((u) => { const d = w.discs.find((q) => q.uid === u); return d ? d.owner : sum.s; }), weg = wem([...sum.foul, ...sum.line]);
  if (!sum.valid) { schlecht = true; zeige(sum.s === f ? 'autsch' : 'schade', 2.6); return; }
  if (weg.length) { schlecht = true; zeige(weg.includes(f) ? 'autsch' : 'schade', 2.4); return; }
  if (schlecht || !sum.scored.length) return;
  if (wem(sum.scored).includes(f)) zeige('jubelt', 2.6); else zeige('staunt', 2);      // zwanzig für den Mitspieler: Respekt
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
function sageBlick(now) {
  const m = S.M(); if (!m || m.mode !== 'online' || now - gesagtT < 180) return;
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
  besetze(); if (!akt) return; passe(); hand(now); antworte(performance.now()); sageBlick(now); const sucht = umsehen(now);
  const G = S.G, sg = S.sg();
  let d = G.aimDisc; if (G.phase === 'moving') { let v = 4; for (const q of S.world().discs) if (q.st === 0) { const s = Math.hypot(q.vx, q.vz); if (s > v) { v = s; d = q; } } }
  if (d) blick.set(d.x * sg, 0, d.z * sg); else blick.set(0, 0, 0);
  if (sucht && !holt && G.phase !== 'moving') blick.set(-schau[3], 0, -schau[4]);
  else if (($('menu') && $('menu').classList.contains('open')) || (akt.mood !== 'ruhig' && akt.mood !== 'zielt') || (!stein && G.phase !== 'moving' && Math.floor(now / 2600) % 3 === 0)) blick.copy(S.cam.position);      // zwischendurch ein Blick zum Mitspieler
  if (bis && now > bis) { bis = 0; akt.setMood('ruhig'); }
  if (akt.update((now - t0) / 1000, blick)) S.dirty();
  schild();
}

/* ---------- der Name des anderen: klein neben der Figur, auf Schulterhöhe ----------
   Er wandert mit dem Blick mit und nimmt die Seite mit mehr Platz. Reicht der Platz auf keiner Seite, bleibt er weg: Über oder auf der
   Figur steht er nie, und der Punktestand oben nennt ihn ohnehin. */
const tafel = $('gegName'); let tText = '', tBreit = 0, tHoch = 0, tRechts = true, tLage = '';
const jetzt = (x, y) => { P3.set(SEITE + x * mass, S.TABLE_Y + y * mass, KANTE).project(S.cam); return { x: (P3.x + 1) / 2 * S.view.W, y: (1 - P3.y) / 2 * S.view.H, z: P3.z }; };
function schild() {
  const m = S.M(), name = m && m.mode === 'online' && S.net.opp ? S.net.oppName : '';
  if (!name || document.querySelector('.ov.open') || $('app').classList.contains('bare') || S.replay()) { if (!tafel.hidden) tafel.hidden = true; return; }
  if (name !== tText || tafel.hidden) { tafel.textContent = tText = name; tafel.hidden = false; tBreit = tafel.offsetWidth; tHoch = tafel.offsetHeight / 2; tLage = ''; }
  const neigt = schau ? eng(-schau[0] * 0.5, -17, 17) / mass : 0, W = S.view.W, RAND = 8, kn = [$('btnEmo'), $('btnReplay')].filter((b) => !b.hidden).map((b) => b.getBoundingClientRect());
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
    if (kennt(pr.fig)) gegner = pr.fig;
    const b = pr.bl; if (Array.isArray(b) && b.length === 5 && b.every(Number.isFinite)) { if (!schau || b.some((v, i) => v !== schau[i])) { if (schau) schauT = performance.now(); schau = b.slice(); } } else schau = null;
  },
  legtAuf, holtAus, ergebnis,
  emo(i) { if (!akt || !EMO[i]) return false; zeige(EMO[i], DAUER[i]); return true; },
  schritt, aktuell: () => akt, zeige
};
knoepfe(); besetze();
if (!window.__CROK_TEST) requestAnimationFrame(function lauf(now) { schritt(now); requestAnimationFrame(lauf); });
