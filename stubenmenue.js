/* Das Menü ist die Stube selbst: Auf dem Tisch liegt, was man wählen kann.
   - Startbild: gegenüber sitzt die eigene Figur, vorn steht der Aufsteller „Neue Partie“, rechts daneben das
     Kärtchen zum Weiterspielen, darunter eine Schale mit Steinen und das Spielbuch.
   - Neue Partie: Blick schräg aufs Brett, darauf vier Baumscheiben mit je einem Gegenstand (auswahl.js). Der eigene Stein liegt bei dem,
     was man wählt: antippen oder den Stein hinschnipsen. Gegenüber setzt sich dann hin, mit wem man spielt (S.view.gast). Davor
     Lebkuchen für den Modus und das Schild zum Anfangen. Gegen den Computer kommen Steine mit Gesicht (wer für ihn spielt) und
     Anhänger mit Sternen (wie stark er ist) dazu.
   Alles sind echte Gegenstände der Szene. Darüber liegen je Bild neu ausgerichtet die gewöhnlichen Knöpfe aus index.html, unsichtbar:
   Sie nehmen die Berührung an, sind vorlesbar und bestimmen mit ihrem Text, was auf den Gegenständen steht.
   Braucht window.__szene aus game.js, das einmal je Bild takt() ruft; den Kamerablick übernimmt es aus S.view.pose. */
import { baueAuswahl } from './auswahl.js';
const S = window.__szene, { THREE, scene } = S, D = document, $ = (i) => D.getElementById(i), TY = S.TABLE_Y;
const HAND = '"Patrick Hand","Comic Sans MS",cursive', RUND = '"Fredoka","Arial Rounded MT Bold",sans-serif';

/* ---------- Bausteine ---------- */
const flaeche = (w, h, px) => {                  // eine beschriftbare Fläche, w mal h Zentimeter
  const c = D.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px); const x = c.getContext('2d'); x.scale(px, px);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { x, w, h, t };
};
function schreibe(x, t, px, py, s, c, breit = 99, schrift = HAND) {
  const dick = schrift === RUND ? '600 ' : ''; x.font = dick + s + 'px ' + schrift; const b = x.measureText(t).width; if (b > breit) x.font = dick + s * breit / b + 'px ' + schrift;
  x.fillStyle = c; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, px, py); if (schrift === HAND) { x.strokeStyle = c; x.lineWidth = s * 0.028; x.lineJoin = 'round'; x.strokeText(t, px, py); }
}
const koerner = [...Array(300)].map(() => [Math.random(), Math.random(), Math.random() * 1.2, Math.random() * 0.09]);
function papierGrund({ x, w, h }, c = '#fbf0d8', rand = true) {
  x.fillStyle = c; x.fillRect(0, 0, w, h); x.fillStyle = '#7a5020'; for (const [a, b, l, k] of koerner) { x.globalAlpha = k; x.fillRect(a * w, b * h, l, 0.07); } x.globalAlpha = 1;
  if (rand) { x.strokeStyle = 'rgba(150,100,45,.55)'; x.lineWidth = 0.12; x.strokeRect(0.55, 0.55, w - 1.1, h - 1.1); }
}
const fasern = [...Array(70)].map(() => [...Array(6)].map(Math.random));
function holzGrund({ x, w, h }, a, b) {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, w, h);
  fasern.forEach(([y, d, e, f, i, l], k) => { x.strokeStyle = k % 2 ? 'rgba(40,14,4,.18)' : 'rgba(255,205,140,.10)'; x.lineWidth = 0.05 + l * 0.1; y *= h; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(w * 0.3, y + d * 0.6 - 0.3, w * 0.6, y + e * 0.6 - 0.3, w, y + f * 0.8 - 0.4); x.stroke(); });
}
const kante = new THREE.MeshStandardMaterial({ color: '#e9d8b4', roughness: 0.9 });
/* Ein Ding: Gruppe, beschriftete Fläche und male(text…), das nur zeichnet, wenn sich der Text geändert hat */
function ding(f, netz, malen) {
  const g = new THREE.Group(); g.add(...netz); g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  let alt = null; return { g, druck: 0, male(...a) { const k = JSON.stringify(a.map((q) => (q && q.src) || q)) + schrift; if (k === alt) return; alt = k; malen(f, ...a); f.t.needsUpdate = true; S.dirty(); } };
}
const blatt = (f, dick = 0.18) => { const oben = new THREE.MeshStandardMaterial({ map: f.t, roughness: 0.9 }); return new THREE.Mesh(new THREE.BoxGeometry(f.w, dick, f.h), [0, 1, 2, 3, 4, 5].map((i) => (i === 2 ? oben : kante))); };
function brettchen(f, hoch, matt) {
  const { w, h: d } = f, s = new THREE.Shape(), r = 1.1, a = w / 2, b = d / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
  const g = new THREE.ExtrudeGeometry(s, { depth: hoch, bevelEnabled: true, bevelSize: 0.18, bevelThickness: 0.18, bevelSegments: 2 }), uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / d + 0.5); g.rotateX(-Math.PI / 2);
  return new THREE.Mesh(g, matt ? new THREE.MeshStandardMaterial({ map: f.t, roughness: 0.85 }) : new THREE.MeshPhysicalMaterial({ map: f.t, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.4 }));
}
function tischkarte() {                          // ein gefaltetes Kärtchen, vorn beschriftet, der Name notfalls auf zwei Zeilen
  const W = 13, H = 10.4, f = flaeche(W, H, 40), hinten = flaeche(W, H, 4), w = 1.1, h = H / 2 * Math.sin(w), t = H / 2 * Math.cos(w), a = blatt(f), b = blatt(hinten); papierGrund(hinten);
  a.rotation.x = w; a.position.set(0, h, t); b.rotation.x = -w; b.position.set(0, h, -t);
  return ding(f, [a, b], (q, titel, unter) => {
    const { x } = q; papierGrund(q, '#fbf0d8', false); x.strokeStyle = 'rgba(179,35,28,.75)'; x.lineWidth = 0.15; x.setLineDash([0.55, 0.4]); x.strokeRect(0.6, 0.6, W - 1.2, H - 1.2); x.setLineDash([]);
    const T = titel.replace('Weiterspielen', 'Weiter-|spielen').split('|'), u = ['']; for (const z of unter.replace(',', '').split(' ')) { if ((u[u.length - 1] + z).length > 14) u.push(''); u[u.length - 1] += (u[u.length - 1] ? ' ' : '') + z; }
    T.forEach((z, i) => schreibe(x, z, W / 2, (T.length > 1 ? 2.35 : 3.2) + i * 2.6, 3.1, '#8f2a14', W - 2, RUND)); u.forEach((z, i) => schreibe(x, z, W / 2, (T.length > 1 ? 7.4 : 6.4) + i * 1.65, 1.75, '#2a1408', W - 1.8)); });
}
function stein(i, x, y, z, m) { const o = new THREE.Mesh(S.discGeo, m || S.steinMat(i)); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; }

/* ---------- Startbild ---------- */
let schrift = 0; const start = new THREE.Group(), neu = new THREE.Group(); start.visible = neu.visible = false; scene.add(start, neu);
const A = baueAuswahl({ S, flaeche, schreibe, papierGrund, holzGrund, ding, stein, RUND });
const karten = { mNeu: A.aufsteller(), mResume: tischkarte(), mRuf: tischkarte() }; for (const k in karten) start.add(karten[k].g);
const obenauf = stein(0, -1.8, 3, 1.2);
const schale = (() => {
  const f = flaeche(20, 6, 16); holzGrund(f, '#a5642f', '#6d3614');
  const o = new THREE.Mesh(new THREE.LatheGeometry([[0, 0.3], [4.6, 0.3], [6.6, 2.6], [7.4, 4.4], [7, 4.5], [6, 2.9], [4.2, 1], [0, 0.9]].map((q) => new THREE.Vector2(...q)), 40), new THREE.MeshPhysicalMaterial({ map: f.t, roughness: 0.45, clearcoat: 0.5, side: THREE.DoubleSide })); o.scale.setScalar(0.95);
  const L = [[5, 1.4, 1.8, -1.4], [1, 0, 1.7, 2.6], [8, 2.4, 2.8, 1.4], [3, -2.4, 1.8, -2.2]].map(([i, x, y, z]) => stein(i, x, y, z)); [...L, obenauf].forEach((m, k) => m.rotation.set(0.25 * Math.sin(k * 2), 0, 0.3 * Math.cos(k * 3)));
  const zf = flaeche(12, 3.6, 30), z = blatt(zf); z.position.set(-0.6, 1.6, 8); z.rotation.set(0.6, 0.08, 0);
  const q = ding(zf, [o, ...L, obenauf, z], (a, t) => { papierGrund(a); schreibe(a.x, t, a.w / 2, a.h / 2, 2.2, '#2a1408', a.w - 1.4); }); start.add(q.g); return q;
})();
const buch = (() => {
  const f = flaeche(10.5, 13, 26), q = ding(f, [brettchen(f, 2)], (a, t, u) => { holzGrund(a, '#7c2318', '#5a140d'); a.x.strokeStyle = '#e0b45a'; a.x.lineWidth = 0.22; a.x.strokeRect(1, 1, a.w - 2, a.h - 2); schreibe(a.x, t, a.w / 2, a.h * 0.38, 2.7, '#f2cf7c'); schreibe(a.x, u, a.w / 2, a.h * 0.6, 2.7, '#f2cf7c'); }); start.add(q.g); return q;
})();

/* ---------- Neue Partie ---------- */
const PLATZ = { mOnline: [0, -20], mKi: [21.5, -0.5], mDa: [-21.5, -0.5], mSolo: [0, 19.5] }, orte = {};
for (const k in PLATZ) { const q = orte[k] = A.platz(k), [x, z] = PLATZ[k]; q.g.position.set(x, 0, z); neu.add(q.g); }
const marken = {}, zettel = {}, stufen = {}, koepfe = {}, los = A.schild(44, 11);
for (const m of ['spiel', 'match', 'hundert']) neu.add((marken[m] = A.lebkuchen(18, 7.6)).g); for (const k of ['mTisch', 'mTeil', 'mLocal']) neu.add((zettel[k] = A.artSchild(k)).g); for (const k of ['kLeicht', 'kMittel', 'kSchwer']) neu.add((stufen[k] = A.artSchild(k)).g); neu.add(los.g);
for (const b of $('mFigur').querySelectorAll('[data-w]')) {      // je Figur ein Stein mit ihrem Gesicht und ein Knopf dazu
  const w = b.dataset.w, k = 'g-' + w, q = koepfe[k] = A.kopfstein(), t = D.createElement('button'); q.wer = w; neu.add(q.g); t.type = 'button'; t.id = k; t.textContent = 'Gegen ' + b.textContent.trim(); $('mModus').before(t);
  t.addEventListener('click', () => { S.snd.resume(); S.snd.ui(); S.settings.kiFig = w; merke(); S.dirty(); });
}
const tablett = (() => { const f = flaeche(62, 42, 12); holzGrund(f, '#4a2412', '#371808'); const o = brettchen(f, 1.6, true); o.castShadow = o.receiveShadow = true; o.position.set(75, TY + 7.6, 0); neu.add(o); return { g: o }; })();
const meiner = stein(0, 0, 1, 0); neu.add(meiner); const flug = { t: 1, von: [0, 0], zu: [0, 0] }, RUHT = { mOnline: [11.6, -13], mKi: [10.2, 6.6], mDa: [-10.2, 6.6], mSolo: [11.8, 13.5] };

/* ---------- was gewählt ist ---------- */
let gegner = ['mOnline', 'mKi', 'mDa', 'mSolo'].includes(S.settings.gegner) ? S.settings.gegner : 'mKi', art = ['mTisch', 'mTeil', 'mLocal'].includes(S.settings.zuZweit) ? S.settings.zuZweit : 'mTisch';
const staerke = () => (['leicht', 'mittel', 'schwer'].includes(S.settings.kiStaerke) ? S.settings.kiStaerke : 'mittel');
const merke = () => { S.settings.gegner = gegner; S.settings.zuZweit = art; S.saveSettings(); };
function waehle(k, still) { if (k !== gegner || flug.t >= 1 && still) { flug.von = [meiner.position.x, meiner.position.z]; flug.zu = RUHT[k]; flug.t = still ? 1 : 0; } gegner = k; if (!still) merke(); }
waehle(gegner, true);
const text = (id, was) => { const b = $(id).querySelector(was); return b ? b.textContent.trim() : ''; };
const partner = () => (S.partner() || { name: '' }).name, partnerFig = () => (S.partner() || {}).fig;      // mit wem dieses Gerät zuletzt verbunden war
for (const k in PLATZ) $(k).addEventListener('click', () => { S.snd.resume(); S.snd.ui(); waehle(k); });
for (const k in zettel) $(k).addEventListener('click', () => { S.snd.resume(); S.snd.ui(); art = k; merke(); });
for (const k in stufen) $(k).addEventListener('click', () => { S.snd.resume(); S.snd.ui(); S.settings.kiStaerke = k.slice(1).toLowerCase(); merke(); });
$('mLos').addEventListener('click', () => { S.snd.resume(); S.snd.ui(); S.keepAwake(); merke(); S.los(gegner === 'mDa' ? art : gegner); });

/* Den Stein hinschnipsen: Wischt man irgendwo auf dem Brett, gleitet er zu dem Platz, in dessen Richtung es geht */
{ const F = D.querySelector('.mBlatt[data-b=neu]'); let von = null, wisch = false;
  F.addEventListener('pointerdown', (e) => { von = { x: e.clientX, y: e.clientY }; wisch = false; });
  addEventListener('pointercancel', () => { von = null; });
  F.addEventListener('pointerup', (e) => {
    if (!von) return; const dx = e.clientX - von.x, dy = e.clientY - von.y; von = null; if (Math.hypot(dx, dy) < 28) return; wisch = true; setTimeout(() => { wisch = false; }, 60);
    let best = null, wert = 0.5; for (const k in PLATZ) { if (k === gegner) continue; const x = RUHT[k][0] - meiner.position.x, y = RUHT[k][1] - meiner.position.z, c = (x * dx + y * dy) / Math.hypot(x, y) / Math.hypot(dx, dy); if (c > wert) { wert = c; best = k; } }
    if (best) { S.snd.resume(); waehle(best); } });
  F.addEventListener('click', (e) => { if (wisch) { e.stopPropagation(); e.preventDefault(); } }, true); }

/* ---------- Figuren wechseln: Pfeile oder wischen ---------- */
function blaettern(um) { const L = [...$('mFigur').querySelectorAll('[data-w]')].filter((b) => !b.hidden), i = L.findIndex((b) => b.getAttribute('aria-pressed') === 'true'); L[(i + um + L.length) % L.length].click(); }
$('mVor').addEventListener('click', () => blaettern(-1)); $('mNach').addEventListener('click', () => blaettern(1));
{ let x0 = null; $('mBuehne').addEventListener('pointerdown', (e) => { x0 = e.clientX; }); addEventListener('pointercancel', () => { x0 = null; });
  addEventListener('pointerup', (e) => { if (x0 === null) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) > 36) blaettern(d < 0 ? 1 : -1); }); }
/* Name der Wahl unter der Figur und unter den Steinen */
for (const [reihe, name] of [['mFigur', 'nFigur'], ['mSets', 'nSteine']]) {
  const zeig = () => { const b = $(reihe).querySelector('[aria-pressed=true]'), t = b ? b.textContent.trim() || b.title || b.getAttribute('aria-label') || '' : ''; if ($(name).textContent !== t) $(name).textContent = t; };
  new MutationObserver(zeig).observe($(reihe), { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-pressed'] }); zeig();
}

/* ---------- Blick und Anordnung ---------- */
const mix = (a, b, k) => a + (b - a) * k, sanft = (k) => k * k * (3 - 2 * k), grad = 180 / Math.PI;
function blickStart(W, H) { const a = W / H; if (a > 1) return { e: [0, 50, 112], t: [0, 12.5, 0], fov: 52 }; const kurz = H < 600 && a < 1, f = Math.tan((kurz ? 27.5 : 28) / grad) * Math.max(1, 0.579 / a); return { e: kurz ? [0, 62, 113] : [0, 58, 112], t: [0, 0, kurz ? 16 : 15], fov: 2 * Math.atan(f) * grad }; }
/* Schräg von vorn, mit ruhiger Linse: So nah, dass alles aus RAHMEN ins Bild passt, und im Hochformat unten bündig mit dem Schild. Was an Höhe
   übrig bleibt, zeigt den Platz gegenüber. Quer liegt rechts neben dem Brett ein Tablett mit allem, was sonst davor liegt. */
const probe = new THREE.PerspectiveCamera(), RAHMEN = { hoch: [[-33, 0, 6], [33, 0, 6], [-28.6, TY, 54], [28.6, TY, 54], [-23, TY, 69], [23, TY, 69], [0, 15, -22]], quer: [[-36, 2, 0], [106, 9, 0], [106, 9, 20], [0, 0, 36], [0, 16, -22]] };
const blicke = new Map(), VORN = 6;             // gegen den Computer liegt eine Reihe mehr vor dem Brett
function blickNeu(W, H, ki) {
  const key = W + 'x' + H + ki; if (blicke.has(key)) return blicke.get(key); if (blicke.size > 8) blicke.clear();
  const quer = W > H, x = quer ? 35 : 0, R = quer ? RAHMEN.quer : RAHMEN.hoch.map(([a, b, c]) => [a, b, ki && c > 60 ? c + VORN : c]), v = new THREE.Vector3(), rand = 1 - 2 * 58 / H; let w = 0, z = 0;
  probe.aspect = W / H;
  const stell = (d, z) => { probe.position.set(x, d * Math.sin(w), z + d * Math.cos(w)); probe.lookAt(x, 0, z); probe.updateMatrixWorld(); probe.matrixWorldInverse.copy(probe.matrixWorld).invert(); };
  const passt = (d) => { let a = -60, b = 90; for (let i = 0; i < 24; i++) { z = (a + b) / 2; stell(d, z); let unten = 1; for (const q of R) unten = Math.min(unten, v.set(...q).project(probe).y); if (unten < -0.965) a = z; else b = z; } return R.every((q) => { v.set(...q).project(probe); return Math.abs(v.x) < 0.985 && v.y < rand; }); };
  const nah = () => { let d0 = 60, d1 = 600; for (let i = 0; i < 24; i++) { const d = (d0 + d1) / 2; if (passt(d)) d1 = d; else d0 = d; } passt(d1); return d1; };
  const versuch = (fov, g) => { probe.fov = fov; probe.updateProjectionMatrix(); w = g / grad; return nah(); }, wo = (y, z) => v.set(0, y, z).project(probe).y; let d1 = 0;
  /* Auf hohen Schirmen so, dass gegenüber das ganze Gesicht zu sehen ist; die Überschrift hängt dann links daneben. Sonst so steil, dass sie nicht halb im Bild sitzt.
     Quer auf dem Tablet reicht die Höhe dafür nur mit etwas Abstand (weit) */
  let hoch = false; if (quer) { if (H >= 600) for (const weit of [1, 1.1, 1.2, 1.3]) for (let g = 50; g >= 34 && !d1; g -= 2) { const d = versuch(46, g) * weit; passt(d); if (wo(64, -66) < 0.97) { d1 = d; hoch = true; } } if (!d1) d1 = versuch(30, 56); } else { for (const f of [36, 42, 48, 54]) for (let g = 52; g >= 42 && !d1; g -= 2) { const d = versuch(f, g); if (wo(56, -66) < 0.99) { d1 = d; hoch = true; } } for (let g = 54; !d1; g += 2) { const d = versuch(34, g); if (g >= 68 || wo(TY, -56) > 0.86) d1 = d; } }
  const da = { e: [x, d1 * Math.sin(w), z + d1 * Math.cos(w)], t: [x, 0, z], fov: probe.fov, hoch }; blicke.set(key, da); return da;
}
const setz = (q, x, z, s = 1, r = 0, y = TY) => { q.g.position.set(x, y, z); q.g.rotation.y = r; q.g.userData.s = s; };
let lage = '';
function anordnen(W, H, ich) {
  const da = Object.keys(karten).filter((k) => !$(k).hidden), quer = W > H, zu = gegner === 'mDa', ki = gegner === 'mKi', ohne = gegner === 'mSolo', k = [W, H, da, zu, ki, ohne, ich].join(); if (k === lage) return da; lage = k;
  for (const n in karten) karten[n].g.visible = da.includes(n);
  /* Startbild: der Aufsteller in der Mitte, Weiterspielen rechts daneben, wer ruft, links; darunter Steine und Spielbuch (quer daneben) */
  const viel = da.length > 1, ruf = da.includes('mRuf'), tief = Math.min(1, Math.max(0, (0.562 - W / H) / 0.11));      // hohe Schirme zeigen vorn mehr Tisch
  if (quer) { setz(schale, ruf ? -51 : -45, 35, 1.3, 0.1); setz(buch, 46, 33, 1.3, -0.2); setz(karten.mNeu, 0, 52, 1.2); setz(karten.mResume, 27, 49.5, 1.1, -0.12); setz(karten.mRuf, -27, 49.5, 1.1, 0.12); }
  else {
    const v = mix(53, 57, tief), n = mix(67, 74, tief); setz(schale, -10.5, n, mix(0.86, 0.95, tief)); setz(buch, 11, n + 1, mix(0.8, 0.9, tief), -0.16);
    setz(karten.mNeu, viel && !ruf ? -4.6 : 0, v, ruf ? 0.76 : viel ? 0.93 : 1.05); setz(karten.mResume, 15.2, v + 2.5, ruf ? 0.84 : 0.95, -0.14); setz(karten.mRuf, -15.2, v + 2.5, 0.84, 0.14);
  }
  tablett.g.visible = quer; const TX = 75, TH = TY + 9.6;      // quer liegt dort sonst Schmuck: ein Tablett schafft Platz
  $('mModus').hidden = ohne; for (const n in marken) marken[n].g.visible = !ohne;      // beim Üben gibt es nichts zu gewinnen
  Object.values(marken).forEach((q, i) => (quer ? setz(q, TX + (i - 1) * 18.4, ki ? 1.6 : zu ? 0.5 : -7, 1, 0, TH) : setz(q, (i - 1) * (ki ? 18.2 : 19.2), ki ? 59.2 : zu ? 52.4 : 49.5, ki ? 0.95 : 1)));
  Object.values(zettel).forEach((q, i) => { q.g.visible = zu; if (quer) setz(q, TX + (i - 1) * 18.4, -9.5, 1, 0, TH); else setz(q, (i - 1) * 19.2, 43); });
  Object.values(stufen).forEach((q, i) => { q.g.visible = ki; if (quer) setz(q, TX + (i - 1) * 18.4, -6.8, 1, 0, TH); else setz(q, (i - 1) * 18.4, 50.6, 0.96); });
  for (const n in koepfe) koepfe[n].g.visible = ki && koepfe[n].wer !== ich;
  Object.values(koepfe).filter((q) => q.wer !== ich).forEach((q, i) => (quer ? setz(q, TX + (i - 3) * 8.2, -15.2, 1, 0, TH) : setz(q, (i - 3) * 8.2, 42.6)));
  if (quer) setz(los, TX, 12.5, 1.22, 0, TH); else setz(los, 0, ki ? 63.8 + VORN : 63.8);
  S.dirty(); return da;
}
/* Die unsichtbaren Knöpfe liegen genau über ihren Gegenständen */
const box = new THREE.Box3(), P = new THREE.Vector3(), ORTE = [...Object.entries(karten), ['mStein', schale], ['mMehr', buch]], ORTEN = [...Object.entries(orte), ...Object.entries(zettel), ...Object.entries(stufen), ...Object.entries(koepfe), ['mLos', los]];
const markenKnopf = Object.fromEntries(Object.keys(marken).map((m) => [m, $('mModus').querySelector(`[data-m=${m}]`)]));
function lege(el, q) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; box.setFromObject(q.g);
  for (let i = 0; i < 8; i++) { P.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(S.cam); const x = (P.x + 1) / 2 * S.view.W, y = (1 - P.y) / 2 * S.view.H; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const s = el.style, w = `${x0.toFixed(0)}px`, h = `${y0.toFixed(0)}px`; if (s.left !== w) s.left = w; if (s.top !== h) s.top = h; s.width = (x1 - x0).toFixed(0) + 'px'; s.height = (y1 - y0).toFixed(0) + 'px';
  if (!q.hoert) { q.hoert = true; el.addEventListener('pointerdown', () => { q.druck = 1; }); }
}
function ort(id, x, y, z) { P.set(x, y, z).project(S.cam); const s = $(id).style; s.left = ((P.x + 1) / 2 * S.view.W).toFixed(0) + 'px'; s.top = ((1 - P.y) / 2 * S.view.H).toFixed(0) + 'px'; }

const bilder = {}; function bild(w) { if (!$('mFigur').querySelector(`[data-w="${w}"]`)) w = 'santa'; if (!bilder[w]) { const i = bilder[w] = new Image(); i.src = w + '.jpg'; } return bilder[w].complete && bilder[w].naturalWidth ? bilder[w] : null; }
function beschriften(da) {
  for (const k of da) karten[k].male(text(k, 'b'), text(k, 'small'));
  schale.male('Steine, Brett'); buch.male('Spiel-', 'buch'); const m = S.steinMat(S.settings.stein); if (obenauf.material !== m) { obenauf.material = meiner.material = m; S.dirty(); }
  if (!neu.visible) return;
  const ich = window.__sitz ? window.__sitz.wahl() : 'frida', er = window.__sitz ? window.__sitz.andere(ich) : 'oskar', kf = window.__sitz ? window.__sitz.kiWahl() : er, st = staerke(), gast = { mOnline: partnerFig() || er, mKi: kf, mDa: er, mSolo: null };
  S.view.gast = gast[gegner];
  orte.mOnline.male(partner() || 'Zwei Geräte', S.net.waiting ? 'wartet schon' : partner() ? 'eigenes Gerät' : 'jemand einladen', gegner === 'mOnline'); orte.mKi.male('Computer', $('mFigur').querySelector(`[data-w="${kf}"]`).textContent.trim(), gegner === 'mKi'); orte.mDa.male('Zu zweit', 'an diesem Gerät', gegner === 'mDa'); orte.mSolo.male('Üben', 'ganz für dich', gegner === 'mSolo');
  for (const k in orte) { const q = orte[k]; q.schirm(bild(ich), gast[k] && bild(gast[k])); q.licht.visible = k === gegner; $(k).setAttribute('aria-pressed', String(k === gegner)); if (q.steine && q.steine[0].material !== m) for (const o of q.steine) o.material = m; }
  for (const k in zettel) { zettel[k].male(text(k, 'b'), k === art); $(k).setAttribute('aria-pressed', String(k === art)); $(k).hidden = gegner !== 'mDa'; }
  for (const k in stufen) { const an = k.slice(1).toLowerCase() === st; stufen[k].male(text(k, 'b'), an); $(k).setAttribute('aria-pressed', String(an)); $(k).hidden = gegner !== 'mKi'; }
  for (const k in koepfe) { const q = koepfe[k], an = q.wer === kf; $(k).hidden = gegner !== 'mKi' || q.wer === ich; if (!$(k).hidden) { q.male(bild(q.wer), an); $(k).setAttribute('aria-pressed', String(an)); } }
  for (const n in marken) marken[n].male(S.Modi.MODI[n].name, n === S.settings.modus);
  const t = { mOnline: partner() ? 'Mit ' + partner() + ' anfangen' : 'Jemand einladen', mKi: 'Anfangen', mDa: 'Anfangen', mSolo: 'Üben' }[gegner], u = gegner === 'mSolo' ? 'ohne Gegner, ohne Punkte' : S.Modi.MODI[S.settings.modus].kurz;
  los.male(t, u); if ($('mLos').textContent !== t) $('mLos').textContent = t;
}

/* ---------- einmal je Bild ---------- */
const ZEIGT = ['lobby', 'help', 'hist', 'appInfo', 'nameKarte', 'info'], offen = (i) => $(i).classList.contains('open');
let im = null, k = 0, um = 0, vorn = -1, warNeu = false;
function takt(dt) {
  const an = offen('menu') || (im && ZEIGT.some(offen)), { W, H } = S.view;
  if (an !== im) {
    const erst = im === null; im = an; if (an && erst) k = 1;
    if (!an && !erst && !offen('round')) S.resetView(); D.getElementById('app').classList.toggle('imMenue', !!an); S.dirty();
  }
  const ziel = an ? 1 : 0; k = Math.abs(ziel - k) < 0.004 ? ziel : k + (ziel - k) * (1 - Math.exp(-dt * 6));
  const N = an && offen('menu') && !$('mBlaetter').hidden && !D.querySelector('.mBlatt[data-b=neu]').hidden;
  if (N !== warNeu) { warNeu = N; if (N) { if (S.net.waiting) waehle('mOnline', true); else waehle(gegner, true); } S.dirty(); }
  um = Math.min(1, Math.max(0, um + (N ? dt : -dt) / 0.55));
  const zeigStart = k > 0.02 && um < 0.7 && (an || k > 0.5), zeigNeu = k > 0.02 && um > 0.3 && an;
  if (start.visible !== zeigStart) { start.visible = zeigStart; S.dirty(); } if (neu.visible !== zeigNeu) { neu.visible = zeigNeu; S.dirty(); }
  if (!N) S.view.gast = undefined;
  S.view.leeresBrett = zeigNeu;                  // laufende Partie: ihre Steine sind so lange weggeräumt
  if (k <= 0) { S.view.pose = null; return; }
  const vz = gegner === 'mKi' ? 1 : 0; if (vorn < 0 || um < 0.05) vorn = vz; else if (vorn !== vz) { vorn = Math.abs(vz - vorn) < dt / 0.4 ? vz : vorn + Math.sign(vz - vorn) * dt / 0.4; S.dirty(); }
  const a = blickStart(W, H), b0 = blickNeu(W, H, 0), b1 = blickNeu(W, H, 1), v = sanft(vorn), b = v <= 0 ? b0 : v >= 1 ? b1 : { e: b0.e.map((q, i) => mix(q, b1.e[i], v)), t: b0.t.map((q, i) => mix(q, b1.t[i], v)), fov: mix(b0.fov, b1.fov, v), hoch: vz ? b1.hoch : b0.hoch }, m = sanft(um); S.view.pose = { k: sanft(k), e: a.e.map((v, i) => mix(v, b.e[i], m)), t: a.t.map((v, i) => mix(v, b.t[i], m)), fov: mix(a.fov, b.fov, m) };
  if (!an) return;
  const da = anordnen(W, H, window.__sitz ? window.__sitz.wahl() : 'frida'); beschriften(da);
  if (flug.t < 1) { flug.t = Math.min(1, flug.t + dt / 0.45); const f = 1 - (1 - flug.t) ** 3; meiner.position.x = mix(flug.von[0], flug.zu[0], f); meiner.position.z = mix(flug.von[1], flug.zu[1], f); if (flug.t >= 1) S.snd.place(); S.dirty(); } else { meiner.position.x = flug.zu[0]; meiner.position.z = flug.zu[1]; }
  const auf = sanft(Math.min(1, Math.max(0, (um - 0.3) / 0.6)));
  for (const [L, s] of [[ORTE, 1], [ORTEN, 0.85 + 0.15 * auf], [Object.entries(marken), 1]]) for (const [, q] of L) { if (q.druck) { q.druck = Math.max(0, q.druck - dt * 5); S.dirty(); } q.g.scale.setScalar((q.g.userData.s || 1) * s * (1 - 0.05 * Math.sin(Math.PI * q.druck))); }
  if (!offen('menu')) return;
  if (zeigStart && um < 0.02) { for (const [id, q] of ORTE) if (q.g.visible) lege($(id), q); ort('mVor', -33, TY + 24, -58); ort('mNach', 41, TY + 24, -58); ort('mFigurZeile', 0, 3, -36); }
  if (N) D.querySelector('.mBlatt[data-b=neu]').classList.toggle('hoch', b.hoch);
  if (zeigNeu && um > 0.5) { for (const [id, q] of ORTEN) if (q.g.visible) lege($(id), q); for (const n in marken) lege(markenKnopf[n], marken[n]); if (W > H) ort('mInfo', 102, TY + 9, gegner === 'mDa' ? -23 : gegner === 'mKi' ? -30 : -16); else ort('mInfo', 26.5, TY, gegner === 'mDa' ? 36.5 : gegner === 'mKi' ? 35 : 42); }
}
for (const b of Object.values(markenKnopf)) b.addEventListener('click', () => S.dirty());
if (D.fonts && D.fonts.load) Promise.all(['20px "Patrick Hand"', '600 20px Fredoka'].map((f) => D.fonts.load(f, 'Rü0'))).then(() => { schrift = 1; }, () => { schrift = schrift || 1; });
window.__menue = { schrift: () => !!schrift, takt, waehle, stand: () => ({ gegner, art, um, k }) };
/* In den Tests läuft die Uhr nur auf Zuruf: Hier kommt das Menü sofort zur Ruhe, damit die Knöpfe an ihrem Platz liegen */
if (window.__CROK_TEST) { const ruhe = () => { if (!offen('menu') || window.__CROK_UHR) return; for (let i = 0; i < 5; i++) takt(0.4); S.placeCamera(); S.cam.updateMatrixWorld(); takt(0); }; setInterval(ruhe, 150); D.addEventListener('click', ruhe); }
