/* Das Menü ist die Stube selbst: Auf dem Tisch liegt, was man wählen kann.
   - Startbild: gegenüber sitzt die eigene Figur, vorn stehen eine Tischkarte (Spielen), eine Schale mit Steinen und das Spielbuch.
   - Neue Partie: Blick von oben aufs Brett, darauf vier Fotos. Der eigene Stein liegt auf dem Gegner, den man wählt: antippen
     oder den Stein hinschnipsen. Davor Holzmarken für den Modus und das Holzschild zum Anfangen.
   Alles sind echte Gegenstände der Szene. Darüber liegen je Bild neu ausgerichtet die gewöhnlichen Knöpfe aus index.html, unsichtbar:
   Sie nehmen die Berührung an, sind vorlesbar und bestimmen mit ihrem Text, was auf den Gegenständen steht.
   Braucht window.__szene aus game.js, das einmal je Bild takt() ruft; den Kamerablick übernimmt es aus S.view.pose. */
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
function tischkarte() {                          // ein gefaltetes Kärtchen, vorn beschriftet
  const f = flaeche(21, 9.5, 30), hinten = flaeche(21, 9.5, 4), w = 1.02, h = 9.5 / 2 * Math.sin(w), t = 9.5 / 2 * Math.cos(w), a = blatt(f), b = blatt(hinten); papierGrund(hinten);
  a.rotation.x = w; a.position.set(0, h, t); b.rotation.x = -w; b.position.set(0, h, -t);
  return ding(f, [a, b], (q, titel, unter) => { papierGrund(q); schreibe(q.x, titel, q.w / 2, q.h * (unter ? 0.38 : 0.52), 4.6, '#8f2a14', q.w - 3, RUND); if (unter) schreibe(q.x, unter, q.w / 2, q.h * 0.76, 2.3, '#2a1408', q.w - 2.4); });
}
const holzschild = (w, d) => { const f = flaeche(w, d, 26); return ding(f, [brettchen(f, 1.5, true)], (q, text, an, unter) => { holzGrund(q, an ? '#f5bd45' : '#9a5a28', an ? '#d08a1c' : '#713913'); const c = an ? '#2e0f04' : '#ffe9c4'; schreibe(q.x, text, q.w / 2, q.h * (unter ? 0.38 : 0.5), unter ? 3.7 : 2.9, c, q.w - 2, RUND); if (unter) schreibe(q.x, unter, q.w / 2, q.h * 0.76, 2, c, q.w - 2.4, RUND); }); };
const zettelchen = (w, d) => { const f = flaeche(w, d, 26); return ding(f, [blatt(f, 0.25)], (q, text, an) => { papierGrund(q, an ? '#ffdb7a' : '#fbf0d8'); schreibe(q.x, text, q.w / 2, q.h / 2, 2.9, '#2a1408', q.w - 1.6); }); };
const gold = new THREE.MeshStandardMaterial({ color: '#f7b52c', roughness: 0.6 });
function foto() {                                // ein Abzug mit weißem Rand, darunter steht, wer es ist
  const f = flaeche(15.5, 17.5, 30), rahmen = new THREE.Mesh(new THREE.BoxGeometry(17, 0.14, 19), gold); rahmen.position.y = -0.1;
  const q = ding(f, [blatt(f), rahmen], (f2, name, unter, bild) => {
    papierGrund(f2); const { x, w } = f2; x.fillStyle = '#6b3a20'; x.fillRect(1.2, 1.2, w - 2.4, 10.2); if (bild) x.drawImage(bild, (w - 10.2) / 2, 1.2, 10.2, 10.2);
    schreibe(x, name, w / 2, 12.9, 2.8, '#2a1408', w - 1.8); schreibe(x, unter, w / 2, 15.5, 2.15, '#2a1408', w - 1.6);
  }); q.rahmen = rahmen; return q;
}
function stein(i, x, y, z, m) { const o = new THREE.Mesh(S.discGeo, m || S.steinMat(i)); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; }

/* ---------- Startbild ---------- */
let schrift = 0; const start = new THREE.Group(), neu = new THREE.Group(); start.visible = neu.visible = false; scene.add(start, neu);
const karten = { mRuf: tischkarte(), mResume: tischkarte(), mNeu: tischkarte() }; for (const k in karten) start.add(karten[k].g);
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
const FOTOS = { mOnline: [0, -21.5, 0.03], mKi: [20.6, -1, -0.05], mDa: [-20.6, -1, 0.05], mSolo: [0, 20.5, -0.03] }, fotos = {};
for (const k in FOTOS) { const q = fotos[k] = foto(), [x, z, r] = FOTOS[k]; q.g.position.set(x, 0.35, z); q.g.rotation.y = r; neu.add(q.g); }
const marken = {}, zettel = {}, los = holzschild(42, 9);
for (const m of ['spiel', 'match', 'hundert']) neu.add((marken[m] = holzschild(16, 6)).g); for (const k of ['mTisch', 'mTeil', 'mLocal']) neu.add((zettel[k] = zettelchen(16, 5)).g); neu.add(los.g);
const tablett = (() => { const f = flaeche(62, 42, 12); holzGrund(f, '#4a2412', '#371808'); const o = brettchen(f, 1.6, true); o.castShadow = o.receiveShadow = true; o.position.set(75, TY + 7.6, 0); neu.add(o); return { g: o }; })();
const meiner = stein(0, 0, 1, 0); neu.add(meiner); const flug = { t: 1, von: [0, 0], zu: [0, 0] }, RUHT = { mOnline: [6.6, -13.6], mKi: [14, 7], mDa: [-14, 7], mSolo: [6.8, 13] };

/* ---------- was gewählt ist ---------- */
let gegner = ['mOnline', 'mKi', 'mDa', 'mSolo'].includes(S.settings.gegner) ? S.settings.gegner : 'mKi', art = ['mTisch', 'mTeil', 'mLocal'].includes(S.settings.zuZweit) ? S.settings.zuZweit : 'mTisch';
const merke = () => { S.settings.gegner = gegner; S.settings.zuZweit = art; S.saveSettings(); };
function waehle(k, still) { if (k !== gegner || flug.t >= 1 && still) { flug.von = [meiner.position.x, meiner.position.z]; flug.zu = RUHT[k]; flug.t = still ? 1 : 0; } gegner = k; if (!still) merke(); }
waehle(gegner, true);
const text = (id, was) => { const b = $(id).querySelector(was); return b ? b.textContent.trim() : ''; };
const partner = () => (S.partner() || { name: '' }).name, partnerFig = () => (S.partner() || {}).fig;      // mit wem dieses Gerät zuletzt verbunden war
const wort = () => ({ mOnline: partner() ? 'mit ' + partner() : 'zwei Geräte', mKi: 'gegen Computer', mDa: 'zu zweit', mSolo: 'üben' })[gegner];
for (const k in FOTOS) $(k).addEventListener('click', () => { S.snd.resume(); S.snd.ui(); waehle(k); });
for (const k in zettel) $(k).addEventListener('click', () => { S.snd.resume(); S.snd.ui(); art = k; merke(); });
$('mLos').addEventListener('click', () => { S.snd.resume(); S.snd.ui(); S.keepAwake(); merke(); S.los(gegner === 'mDa' ? art : gegner); });

/* Den Stein hinschnipsen: Wischt man irgendwo auf dem Brett, gleitet er zu dem Foto, in dessen Richtung es geht */
{ const F = D.querySelector('.mBlatt[data-b=neu]'); let von = null, wisch = false;
  F.addEventListener('pointerdown', (e) => { von = { x: e.clientX, y: e.clientY }; wisch = false; });
  addEventListener('pointercancel', () => { von = null; });
  F.addEventListener('pointerup', (e) => {
    if (!von) return; const dx = e.clientX - von.x, dy = e.clientY - von.y; von = null; if (Math.hypot(dx, dy) < 28) return; wisch = true; setTimeout(() => { wisch = false; }, 60);
    let best = null, wert = 0.5; for (const k in FOTOS) { if (k === gegner) continue; const x = RUHT[k][0] - meiner.position.x, y = RUHT[k][1] - meiner.position.z, c = (x * dx + y * dy) / Math.hypot(x, y) / Math.hypot(dx, dy); if (c > wert) { wert = c; best = k; } }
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
function blickNeu(W, H) {                        // von oben, mit langer Linse; quer liegt das Brett links, die Holzschilder rechts daneben
  const a = W / H; if (a > 1) { const h = Math.max(84, 156 / a); return { e: [32.5, 150, 0.5], t: [32.5, 0, 0], fov: 2 * Math.atan(h / 2 / 150) * grad }; }
  const hb = Math.max(30.5, 52.5 * a), mz = 65.6 - hb / a; return { e: [0, 150, mz + 0.5], t: [0, 0, mz], fov: 2 * Math.atan(hb / a / 150) * grad };
}
const setz = (q, x, z, s = 1, r = 0, y = TY) => { q.g.position.set(x, y, z); q.g.rotation.y = r; q.g.userData.s = s; };
let lage = '';
function anordnen(W, H) {
  const da = Object.keys(karten).filter((k) => !$(k).hidden), quer = W > H, zu = gegner === 'mDa', k = [W > H, da, zu].join(); if (k === lage) return da; lage = k;
  for (const n in karten) karten[n].g.visible = da.includes(n);
  if (quer) { setz(schale, -45, 35, 1.3, 0.1); setz(buch, 46, 33, 1.3, -0.2); [[0, 49, 1.15], [29, 47, 0.8], [-28, 49, 0.7]].forEach(([x, z, s], i) => da[i] && setz(karten[da[i]], x, z, s, -x * 0.004)); }
  else { setz(schale, -15, da.length > 1 ? 49.5 : 52); setz(buch, 16.5, 53, 1, -0.16); (da.length > 1 ? [[-3.4, 66, 0.92], [13.4, 66.5, 0.64], [1.5, 50, 0.6]] : [[2.2, 65, 1]]).forEach(([x, z, s], i) => da[i] && setz(karten[da[i]], x, z, s, -0.03)); }
  tablett.g.visible = quer; const TX = 75, TH = TY + 9.6;      // quer liegt dort sonst Schmuck: ein Tablett schafft Platz
  Object.values(marken).forEach((q, i) => (quer ? setz(q, TX + (i - 1) * 18.4, zu ? -1 : -8, 1, 0, TH) : setz(q, (i - 1) * 18.4, zu ? 50.6 : 47)));
  Object.values(zettel).forEach((q, i) => { q.g.visible = zu; if (quer) setz(q, TX + (i - 1) * 18.4, -10.5, 1, 0, TH); else setz(q, (i - 1) * 18.4, 43.2); });
  if (quer) setz(los, TX, 11, 1.25, 0, TH); else setz(los, 0, 60);
  S.dirty(); return da;
}
/* Die unsichtbaren Knöpfe liegen genau über ihren Gegenständen */
const box = new THREE.Box3(), P = new THREE.Vector3(), ORTE = [...Object.entries(karten), ['mStein', schale], ['mMehr', buch]], ORTEN = [...Object.entries(fotos), ...Object.entries(zettel), ['mLos', los]];
const markenKnopf = Object.fromEntries(Object.keys(marken).map((m) => [m, $('mModus').querySelector(`[data-m=${m}]`)]));
function lege(el, q) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; box.setFromObject(q.g);
  for (let i = 0; i < 8; i++) { P.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(S.cam); const x = (P.x + 1) / 2 * S.view.W, y = (1 - P.y) / 2 * S.view.H; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const s = el.style, w = `${x0.toFixed(0)}px`, h = `${y0.toFixed(0)}px`; if (s.left !== w) s.left = w; if (s.top !== h) s.top = h; s.width = (x1 - x0).toFixed(0) + 'px'; s.height = (y1 - y0).toFixed(0) + 'px';
  if (!q.hoert) { q.hoert = true; el.addEventListener('pointerdown', () => { q.druck = 1; }); }
}
function ort(id, x, y, z) { P.set(x, y, z).project(S.cam); const s = $(id).style; s.left = ((P.x + 1) / 2 * S.view.W).toFixed(0) + 'px'; s.top = ((1 - P.y) / 2 * S.view.H).toFixed(0) + 'px'; }

const bilder = {}; function bild(w) { if (!$('mFigur').querySelector(`[data-w="${w}"]`)) w = 'santa'; if (!bilder[w]) { const i = bilder[w] = new Image(); i.src = w + '.jpg'; } return bilder[w].complete && bilder[w].naturalWidth ? bilder[w] : null; }
const zweiSteine = D.createElement('canvas'); zweiSteine.width = zweiSteine.height = 180; let zweiKey = '';
function uebeBild() {                            // „Üben“ hat kein Gesicht, sondern die eigenen Steine
  const i = $('mSteinBild'); if (!i.complete || !i.naturalWidth) return null; const k = i.src; if (k !== zweiKey) { zweiKey = k; const x = zweiSteine.getContext('2d'); x.clearRect(0, 0, 180, 180); x.drawImage(i, 14, 34, 84, 84); x.drawImage(i, 84, 66, 84, 84); zweiSteine.src = k; } return zweiSteine;
}
function beschriften(da) {
  for (const k of da) { const unter = k === 'mNeu' ? (da.length > 1 ? '' : wort() + (gegner === 'mSolo' ? '' : ', ' + S.Modi.MODI[S.settings.modus].name)) : text(k, 'small'); karten[k].male(text(k, 'b'), unter); }
  schale.male('Steine, Brett'); buch.male('Spiel-', 'buch'); const m = S.steinMat(S.settings.stein); if (obenauf.material !== m) { obenauf.material = meiner.material = m; S.dirty(); }
  if (!neu.visible) return;
  const wahl = window.__sitz ? window.__sitz.wahl() : 'frida', er = window.__sitz ? window.__sitz.andere(wahl) : 'oskar', sonst = ['santa', 'oskar', 'frida', 'fuchs'].filter((w) => w !== er && w !== wahl && w !== partnerFig()), da2 = partnerFig() || sonst.pop(), da3 = sonst[0];
  fotos.mOnline.male(partner() || 'Zwei Geräte', S.net.waiting ? 'wartet schon' : partner() ? 'eigenes Gerät' : 'jemand einladen', bild(da2)); fotos.mKi.male('Computer', 'mittel', bild(er));
  fotos.mDa.male('Zu zweit', 'dieses Gerät', bild(da3)); fotos.mSolo.male('Üben', 'ganz für dich', uebeBild());
  for (const k in fotos) { fotos[k].rahmen.visible = k === gegner; $(k).setAttribute('aria-pressed', String(k === gegner)); }
  for (const k in zettel) { zettel[k].male(text(k, 'b'), k === art); $(k).setAttribute('aria-pressed', String(k === art)); $(k).hidden = gegner !== 'mDa'; }
  for (const n in marken) marken[n].male(S.Modi.MODI[n].name, n === S.settings.modus);
  const t = { mOnline: partner() ? 'Mit ' + partner() + ' anfangen' : 'Jemand einladen', mKi: 'Anfangen', mDa: 'Anfangen', mSolo: 'Üben' }[gegner], u = gegner === 'mSolo' ? 'ohne Gegner, ohne Punkte' : S.Modi.MODI[S.settings.modus].kurz;
  los.male(t, true, u); if ($('mLos').textContent !== t) $('mLos').textContent = t;
}

/* ---------- einmal je Bild ---------- */
const ZEIGT = ['lobby', 'help', 'hist', 'appInfo', 'nameKarte', 'info'], offen = (i) => $(i).classList.contains('open');
let im = null, k = 0, um = 0, warNeu = false;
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
  S.view.leeresBrett = zeigNeu;                  // laufende Partie: ihre Steine sind so lange weggeräumt
  if (k <= 0) { S.view.pose = null; return; }
  const a = blickStart(W, H), b = blickNeu(W, H), m = sanft(um); S.view.pose = { k: sanft(k), e: a.e.map((v, i) => mix(v, b.e[i], m)), t: a.t.map((v, i) => mix(v, b.t[i], m)), fov: mix(a.fov, b.fov, m) };
  if (!an) return;
  const da = anordnen(W, H); beschriften(da);
  if (flug.t < 1) { flug.t = Math.min(1, flug.t + dt / 0.45); const f = 1 - (1 - flug.t) ** 3; meiner.position.x = mix(flug.von[0], flug.zu[0], f); meiner.position.z = mix(flug.von[1], flug.zu[1], f); if (flug.t >= 1) S.snd.place(); S.dirty(); } else { meiner.position.x = flug.zu[0]; meiner.position.z = flug.zu[1]; }
  const auf = sanft(Math.min(1, Math.max(0, (um - 0.3) / 0.6)));
  for (const [L, s] of [[ORTE, 1], [ORTEN, 0.85 + 0.15 * auf], [Object.entries(marken), 1]]) for (const [, q] of L) { if (q.druck) { q.druck = Math.max(0, q.druck - dt * 5); S.dirty(); } q.g.scale.setScalar((q.g.userData.s || 1) * s * (1 - 0.05 * Math.sin(Math.PI * q.druck))); }
  if (!offen('menu')) return;
  if (zeigStart && um < 0.02) { for (const [id, q] of ORTE) if (q.g.visible) lege($(id), q); ort('mVor', -33, TY + 24, -58); ort('mNach', 41, TY + 24, -58); ort('mFigurZeile', 0, 3, -36); }
  if (zeigNeu && um > 0.5) { for (const [id, q] of ORTEN) if (q.g.visible) lege($(id), q); for (const n in marken) lege(markenKnopf[n], marken[n]); if (W > H) ort('mInfo', 101, TY + 9, gegner === 'mDa' ? -17.5 : -15); else ort('mInfo', 27.6, TY, gegner === 'mDa' ? 38 : 41.5); }
}
for (const b of Object.values(markenKnopf)) b.addEventListener('click', () => S.dirty());
if (D.fonts && D.fonts.load) Promise.all(['20px "Patrick Hand"', '600 20px Fredoka'].map((f) => D.fonts.load(f, 'Rü0'))).then(() => { schrift = 1; }, () => {});
window.__menue = { takt, waehle, stand: () => ({ gegner, art, um, k }) };
/* In den Tests läuft die Uhr nur auf Zuruf: Hier kommt das Menü sofort zur Ruhe, damit die Knöpfe an ihrem Platz liegen */
if (window.__CROK_TEST) { const ruhe = () => { if (!offen('menu') || window.__CROK_UHR) return; for (let i = 0; i < 5; i++) takt(0.4); S.placeCamera(); S.cam.updateMatrixWorld(); takt(0); }; setInterval(ruhe, 150); D.addEventListener('click', ruhe); }
