/* Die Katze vom Sofa: Ab und zu setzt sie sich mitten aufs Brett und will Aufmerksamkeit.
   Hier stehen, ohne Bezug auf die Partie: wie oft und wohin sie kommt (zug, platz), wie sie aussieht und sich bewegt (katzenbild) und ihre
   Laute (laut). Wann etwas geschieht und was zwei Geräte einander sagen, steht bei „the cat“ in game.js; dass Steine an ihr abprallen, in physics.js.
   Das Netz modell-brettkatze.js (erzeugt in werkstatt/figuren/brettkatze.py) kommt erst übers Netz, wenn die Katze überhaupt kommen darf. */
import { netz, fell, skelett, gewichte, anbinden, bindung } from './modell.js';

/* Stufen des Reglers. oft: Wahrscheinlichkeit nach jedem Schuss, solange sie nicht da ist. */
export const STUFEN = [{ name: 'Aus', oft: 0 }, { name: 'Selten', oft: 0.05 }, { name: 'Manchmal', oft: 0.12 }, { name: 'Oft', oft: 0.28 }, { name: 'Sehr oft', oft: 0.7 }];
const BLEIBT = 4, PAUSE = 2;                     // nach so vielen Schüssen wird ihr langweilig; so viele Schüsse kommt sie danach sicher nicht
/* Ein freier Platz in der Mitte: meist innerhalb der Pfosten, manchmal zwischen Pfosten und 10er-Linie. null: alles belegt. */
export function platz(K, steine, rnd) {
  const C = K.C, R = C.R_KATZE, innen = C.R_15 - C.R_PEG - R - 0.2, a0 = C.R_15 + C.R_PEG + R + 0.2;
  for (let i = 0; i < 60; i++) {
    const r = rnd() < 0.7 ? innen * Math.sqrt(rnd()) : a0 + rnd() * 3.5, a = rnd() * 6.283185, x = Math.round(Math.cos(a) * r * 100) / 100, z = Math.round(Math.sin(a) * r * 100) / 100;
    if (steine.every((d) => d.st !== K.BOARD || Math.hypot(d.x - x, d.z - z) > R + C.R_DISC + 0.25)) return { x, z };
  }
  return null;
}
/* Nach einem Schuss: Wer sitzt jetzt da? kz: bisher ({ x, z, n: Schuss, seit dem sie da ist, p: gestreichelt }) oder null; n: laufende Nummer des
   Schusses; weg: Nummer, bei der sie zuletzt ging. */
export function zug(K, kz, n, weg, stufe, steine, rnd) {
  if (kz) return kz.p || n - kz.n >= BLEIBT ? null : kz;
  if (!(stufe > 0) || n - weg < PAUSE || rnd() >= STUFEN[stufe].oft) return null;
  const p = platz(K, steine, rnd); return p && { ...p, n, p: false };
}

/* ---------- Laute ---------- */
export function laut(snd, art, pan = 0) {
  const ctx = snd.ctx; if (!ctx || !snd.out || ctx.state !== 'running') return;
  const t = ctx.currentTime, g = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; g.gain.value = 0; if (p) { p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); p.connect(snd.out); } else g.connect(snd.out);
  if (art === 'schnurrt') {                      // gefiltertes Rauschen, 25-mal je Sekunde an- und abschwellend, beim Einatmen etwas heller
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), am = ctx.createGain(), o = ctx.createOscillator(), og = ctx.createGain(); s.buffer = snd.noiseBuf; s.loop = true; f.type = 'lowpass'; f.frequency.value = 330; f.Q.value = 2;
    f.frequency.setValueAtTime(260, t); for (let i = 0; i < 4; i++) f.frequency.linearRampToValueAtTime(i % 2 ? 260 : 420, t + 0.7 * (i + 1));
    am.gain.value = 0.5; o.type = 'triangle'; o.frequency.value = 25; og.gain.value = 0.5; o.connect(og); og.connect(am.gain); s.connect(f); f.connect(am); am.connect(g);
    g.gain.linearRampToValueAtTime(0.75, t + 0.3); g.gain.setValueAtTime(0.75, t + 2.1); g.gain.linearRampToValueAtTime(0, t + 2.8); s.start(t); o.start(t); s.stop(t + 2.9); o.stop(t + 2.9); return;
  }
  const schreck = art === 'schreck', d = schreck ? 0.34 : 0.62, o = ctx.createOscillator(), h = ctx.createOscillator(), a = ctx.createBiquadFilter(), b = ctx.createBiquadFilter(); o.type = 'sawtooth'; h.type = 'triangle';
  for (const [q, k] of [[o, 1], [h, 2]]) { q.frequency.setValueAtTime((schreck ? 700 : 480) * k, t); q.frequency.linearRampToValueAtTime((schreck ? 1050 : 690) * k, t + d * 0.35); q.frequency.linearRampToValueAtTime((schreck ? 620 : 430) * k, t + d); }
  a.type = b.type = 'bandpass'; a.Q.value = 4; b.Q.value = 6; a.frequency.setValueAtTime(700, t); a.frequency.linearRampToValueAtTime(1500, t + d * 0.4); a.frequency.linearRampToValueAtTime(800, t + d); b.frequency.setValueAtTime(2300, t); b.frequency.linearRampToValueAtTime(2900, t + d * 0.4); b.frequency.linearRampToValueAtTime(2100, t + d);
  for (const q of [o, h]) { q.connect(a); q.connect(b); } a.connect(g); b.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(schreck ? 0.3 : 0.2, t + 0.07); g.gain.setValueAtTime(schreck ? 0.3 : 0.2, t + d * 0.55); g.gain.linearRampToValueAtTime(0, t + d); for (const q of [o, h]) { q.start(t); q.stop(t + d + 0.02); }
}

/* ---------- Aussehen ---------- */
function baue(THREE, M, schattenGeo, schattenMat) {
  const T = M.teile, V = (x, y, z) => new THREE.Vector3(x, y, z), gruppe = new THREE.Group(), leib = new THREE.Group(), kopf = new THREE.Group(); gruppe.add(leib);
  const haut = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.82, sheen: 0.4, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffe2c4') }), glatt = (o) => new THREE.MeshPhysicalMaterial(o);
  const FELL = { lagen: 8, laenge: 0.62, dichte: 8.5, kamm: 0.85, glanz: 0.45, tiefe: 0.62 };
  const teil = (name, ziel, x, y, z, spiegel = false) => { const g = new THREE.Group(), m = new THREE.Mesh(netz(THREE, T[name], spiegel, 0.45), haut); m.castShadow = m.receiveShadow = true; g.add(m, fell(THREE, netz(THREE, T[name + 'F'], spiegel, 0.45), FELL)); g.position.set(x, y, z); ziel.add(g); return g; };
  teil('leib', leib, 0, 0, 0); kopf.position.set(0, 11.5, 1.5); leib.add(kopf); const schaedel = teil('kopf', kopf, 0, 0, 0).children[0];
  const ohren = [-1, 1].map((s) => { const g = teil('ohr', kopf, s * 2.05, 2.05, -0.1, s < 0); g.rotation.z = -s * 0.24; return g; }), beine = [-1, 1].map((s) => teil('bein', leib, s * 1.22, 5.95, 1.3, s < 0)), fuesse = [-1, 1].map((s) => teil('fuss', leib, s * 2.25, 3, -0.2, s < 0));
  /* Schwanz: gerade modelliert, sieben Knochen machen die Kurve */
  const wurzel = new THREE.Group(); wurzel.position.set(0, 2.3, -4.2); leib.add(wurzel); const orte = Array.from({ length: 7 }, (_, i) => [0, i * 1.55, 0]), kn = skelett(THREE, wurzel, orte), linie = Array.from({ length: 30 }, (_, i) => V(0, i / 29 * 11, 0)), sk = bindung(THREE, kn, orte);
  { const a = new THREE.Mesh(gewichte(THREE, netz(THREE, T.schwanz, false, 0.45), orte, { linie }), haut); a.castShadow = a.receiveShadow = true; anbinden(THREE, a, sk, wurzel); anbinden(THREE, fell(THREE, gewichte(THREE, netz(THREE, T.schwanzF, false, 0.45), orte, { linie }), { ...FELL, laenge: 0.85 }), sk, wurzel); }

  /* Augen: Die Pupille ist auf eine kleine Leinwand gemalt, weit bei Aufregung, schmal in Ruhe; der Blick verschiebt das Bild auf der Kugel */
  const lw = document.createElement('canvas'); lw.width = lw.height = 128; const lc = lw.getContext('2d'), bild = new THREE.CanvasTexture(lw); bild.colorSpace = THREE.SRGBColorSpace; let gemalt = -1;
  function pupille(w) {
    if (Math.abs(w - gemalt) < 0.04) return; gemalt = w; lc.fillStyle = '#3a1c08'; lc.fillRect(0, 0, 128, 128); const g = lc.createRadialGradient(64, 74, 6, 64, 64, 58); g.addColorStop(0, '#e9f58a'); g.addColorStop(0.5, '#a8c63c'); g.addColorStop(0.86, '#5f8a22'); g.addColorStop(1, '#2c3f0c');
    lc.fillStyle = g; lc.beginPath(); lc.arc(64, 64, 57, 0, 7); lc.fill(); lc.strokeStyle = 'rgba(60,80,10,.35)'; lc.lineWidth = 1.2; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; lc.beginPath(); lc.moveTo(64 + Math.cos(a) * 24, 64 + Math.sin(a) * 24); lc.lineTo(64 + Math.cos(a) * 54, 64 + Math.sin(a) * 54); lc.stroke(); }
    lc.fillStyle = '#0c0705'; lc.beginPath(); lc.ellipse(64, 64, 9 + 30 * w, 42, 0, 0, 7); lc.fill(); lc.fillStyle = 'rgba(255,255,255,.95)'; lc.beginPath(); lc.arc(46, 42, 11, 0, 7); lc.fill(); lc.fillStyle = 'rgba(255,255,255,.6)'; lc.beginPath(); lc.arc(82, 86, 5, 0, 7); lc.fill(); bild.needsUpdate = true;
  }
  const RA = 1.0, kugel = new THREE.SphereGeometry(RA, 28, 20); { const p = kugel.attributes.position, u = kugel.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / (2 * RA) + 0.5, p.getY(i) / (2 * RA) + 0.5); }
  const augM = glatt({ map: bild, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04 }), lidM = glatt({ color: '#cf7430', roughness: 0.85 }), randM = glatt({ color: '#2c1206', roughness: 0.6 }), halbe = new THREE.SphereGeometry(RA * 1.05, 24, 10, 0, 6.2832, 0, Math.PI / 2), rand = new THREE.TorusGeometry(RA * 1.05, 0.07, 6, 28).rotateX(Math.PI / 2);
  const lider = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(s * 1.5, 0.35, 2.36); a.rotation.y = s * 0.2; a.scale.set(1, 1.04, 0.72); const o = new THREE.Group(), u = new THREE.Group(); o.add(new THREE.Mesh(halbe, lidM), new THREE.Mesh(rand, randM)); const uh = new THREE.Mesh(halbe, lidM); uh.rotation.x = Math.PI; u.add(uh); a.add(new THREE.Mesh(kugel, augM), o, u); kopf.add(a); return [o, u, s]; });
  /* Nase, Mund und Schnurrhaare liegen auf der modellierten Fläche */
  schaedel.updateMatrixWorld(true); const strahl = new THREE.Raycaster(); kopf.updateMatrixWorld(true); const vorn = (x, y) => { strahl.set(kopf.localToWorld(V(x, y, 9)), V(0, 0, -1)); const h = strahl.intersectObject(schaedel, false)[0]; return h ? kopf.worldToLocal(h.point.clone()).z : 2.6; };
  const rohr = (pts, r, mat, n = 14) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), n, r, 5), mat); kopf.add(m); return m; };
  { const n = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), glatt({ color: '#e8808a', roughness: 0.35, clearcoat: 0.6 })), q = n.geometry.attributes.position; for (let i = 0; i < q.count; i++) if (q.getY(i) < 0) q.setX(i, q.getX(i) * (1 + 0.62 * q.getY(i))); n.geometry.computeVertexNormals(); n.scale.set(0.46, 0.3, 0.26); n.position.set(0, -0.78, vorn(0, -0.78) + 0.05); kopf.add(n); }
  const auf = (x, y) => [x, y, vorn(x, y) + 0.02]; rohr([auf(0, -1.02), auf(0, -1.22), auf(0, -1.42)], 0.05, randM, 6); for (const s of [-1, 1]) rohr([auf(0, -1.42), auf(s * 0.24, -1.66), auf(s * 0.56, -1.72), auf(s * 0.86, -1.55)], 0.055, randM);
  const bart = glatt({ color: '#fffaf0', roughness: 0.4 }); for (const s of [-1, 1]) for (const [y, dy] of [[-1.05, 0.45], [-1.3, 0], [-1.52, -0.5]]) { const z = vorn(s * 1.0, y); rohr([[s * 1.0, y, z], [s * 2.6, y + dy * 0.6 + 0.12, z - 0.1], [s * 4.3, y + dy * 1.2 - 0.1, z - 1.0]], 0.022, bart, 10); }
  /* Rotes Halsband mit Glöckchen */
  { const b = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.3, 10, 36).rotateX(Math.PI / 2), glatt({ color: '#b3161c', roughness: 0.55, sheen: 0.6 })); b.position.set(0, 9.0, 0.75); b.rotation.x = 0.34; b.scale.set(1, 1, 1.06); b.castShadow = true; leib.add(b); }
  const glocke = new THREE.Group(); glocke.position.set(0, 8.2, 3.15); leib.add(glocke); { const g = new THREE.Mesh(new THREE.SphereGeometry(0.52, 20, 14), new THREE.MeshStandardMaterial({ color: 0xe8b84a, metalness: 0.95, roughness: 0.25, envMapIntensity: 2.4 })), s = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.07, 0.2), randM); g.position.y = s.position.y = -0.4; s.position.set(0, -0.62, 0.42); g.castShadow = true; glocke.add(g, s); }
  const boden = new THREE.Mesh(schattenGeo, schattenMat); boden.scale.set(12.4, 1, 12.4); boden.renderOrder = 1; boden.position.y = 0.03;
  pupille(0.6); return { gruppe, leib, kopf, ohren, beine, fuesse, kn, lider, bild, glocke, boden, pupille };
}

/* ---------- Bewegung ----------
   katzenbild(S) führt, was man sieht. Orte sind Orte im Bild (S.sg schon eingerechnet). dreh: wohin sie sich setzt, 0 = zur Person bei +z. */
const weich = (k) => k * k * (3 - 2 * k), eng = (v, a, b) => Math.min(b, Math.max(a, v)), sin = Math.sin;
export function katzenbild(THREE, scene, schattenGeo, schattenMat, regt) {
  let f = null, holt = null, art = 'weg', t = 0, T = 0, ort = { x: 0, z: 0 }, sprung = null, dreh = 0, blinz = 2, zuck = [0, 0], schaut = 0, naechst = 1, kopfZ = 0, wunsch = null; const p = { nick: 0, wend: 0, neig: 0, lid: 0, pup: 0.5, streck: 0, ohr: 0, seit: 0, puff: 0 }, z3 = new THREE.Vector3();
  const lade = () => holt || (holt = import('./modell-brettkatze.js').then((m) => { f = baue(THREE, m.default, schattenGeo, schattenMat); f.gruppe.visible = f.boden.visible = false; scene.add(f.gruppe, f.boden); if (wunsch) { const w = wunsch; wunsch = null; w(); } }, () => { setTimeout(() => { holt = null; if (wunsch) lade(); }, 4000); }));
  const erst = (fn) => { if (f) fn(); else { wunsch = fn; lade(); } }, seite = () => (ort.x >= 0 ? 1 : -1), WEIT = 130, TIEF = -34;
  const zeig = (an) => { if (f) f.gruppe.visible = f.boden.visible = an; regt(true); };
  const los = (a) => { art = a; t = 0; };
  const hin = (von, nach, dauer, hoch, warte = 0) => { sprung = { von, nach, dauer, hoch, warte, gier: Math.atan2(nach[0] - von[0], nach[2] - von[2]) }; };
  return {
    lade, art: () => art, figur: () => f, dreh: (d) => { dreh = d; },
    sitz(x, z) { ort = { x, z }; erst(() => { sprung = null; zeig(true); los('sitzt'); t = 9; }); },
    kommt(x, z) { ort = { x, z }; erst(() => { zeig(true); los('kommt'); hin([seite() * WEIT, TIEF, z - 14], [x, 0, z], 0.95, 34); }); },
    genuss() { if (f && art !== 'weg') los('genuss'); },
    geht() { if (!f || art === 'weg' || art === 'geht' || art === 'flieht') { if (!f) wunsch = null; return; } los('geht'); hin([ort.x, 0, ort.z], [seite() * WEIT, TIEF, ort.z - 14], 1.0, 32, 0.45); },
    flieht() { if (!f || art === 'weg' || art === 'flieht') { if (!f) wunsch = null; return; } los('flieht'); hin([ort.x, 0, ort.z], [seite() * WEIT, TIEF, ort.z - 22], 0.8, 30, 0.5); },
    weg() { wunsch = null; if (art === 'weg') return; los('weg'); zeig(false); },
    /* ziel: worauf sie schaut (Ort im Bild) */
    takt(dt, ziel) {
      if (!f || art === 'weg') return; t += dt; T += dt;
      const z = { nick: 0, wend: 0, neig: 0, lid: 0, pup: 0.5, streck: 0, ohr: 0, seit: 0, puff: 0 }; let x = ort.x, y = 0, zz = ort.z, gier = dreh, kipp = 0, bein = 0, fuss = 0, flug = 0;
      const s = sprung; let k = 0;
      if (s) {
        k = eng((t - s.warte) / s.dauer, 0, 1);
        if (k > 0 && k < 1) { x = s.von[0] + (s.nach[0] - s.von[0]) * k; zz = s.von[2] + (s.nach[2] - s.von[2]) * k; y = s.von[1] + (s.nach[1] - s.von[1]) * k + s.hoch * 4 * k * (1 - k); flug = Math.min(1, k * 7, (1 - k) * 7); gier = s.gier; kipp = (0.95 - 1.1 * (0.5 - k)) * flug; bein = -1.5 * flug * (1 - 0.35 * k); fuss = 1.25 * flug * (1 - k * 0.7); }
        else if (k >= 1) { if (art === 'kommt') { sprung = null; los('sitzt'); } else { sprung = null; los('weg'); zeig(false); return; } }
        else if (art === 'geht') { const w = weich(eng(t / s.warte, 0, 1)); let d = s.gier - dreh; d -= Math.round(d / 6.2832) * 6.2832; gier = dreh + d * w; z.streck = -0.16 * w; z.wend = 0; }
        else if (art === 'flieht') { const w = eng(t / 0.36, 0, 1); y = 6.5 * 4 * w * (1 - w); let d = s.gier - dreh; d -= Math.round(d / 6.2832) * 6.2832; gier = dreh + d * weich(w); z.streck = t < 0.36 ? 0.14 : -0.2; z.puff = 1; }
        if (k > 0) { z.pup = 0.9; z.ohr = 0.2; if (art === 'flieht') { z.puff = 1; z.ohr = 0.8; } } else if (art === 'flieht') { z.pup = 1; z.ohr = 0.9; kipp = -0.1; bein = -0.5 * Math.min(1, t * 8); }
      }
      const sitzt = art === 'sitzt' || art === 'genuss';
      if (art === 'sitzt') {
        if (t < 0.32) z.streck = -0.2 * sin(t / 0.32 * 3.14);                          // sie landet und federt nach
        if (t < 0.6 && s === null) { const w = weich(eng((t - 0.1) / 0.5, 0, 1)), von = ort.von === undefined ? dreh : ort.von; let d = dreh - von; d -= Math.round(d / 6.2832) * 6.2832; gier = von + d * w; }
        if ((naechst -= dt) < 0) { naechst = 1.6 + Math.random() * 3; schaut = Math.random(); kopfZ = Math.random() < 0.4 ? (Math.random() - 0.5) * 0.6 : 0; if (Math.random() < 0.5) zuck[Math.random() < 0.5 ? 0 : 1] = 1; }
        const zielt = ziel && schaut < 0.55; if (zielt) { z3.set(ziel.x - x, 0, ziel.z - zz); const a = Math.atan2(z3.x, z3.z) - gier, w = a - Math.round(a / 6.2832) * 6.2832; z.wend = eng(w, -1.1, 1.1); z.nick = 0.28; z.pup = 0.95; } else if (schaut < 0.8) { z.nick = -0.16; z.neig = kopfZ; } else { z.wend = kopfZ * 2; z.lid = 0.35; z.pup = 0.25; }
      } else if (art === 'genuss') { const w = sin(T * 5.2); z.lid = 1; z.nick = -0.3 + 0.07 * sin(T * 10.4); z.neig = 0.24 * w; z.wend = 0.16 * w; z.streck = 0.05; z.seit = 0.07 * w; z.ohr = 0.35; }
      if (s && k > 0) ort.von = s.gier; else if (sitzt && t > 0.7) ort.von = undefined;
      const e = 1 - Math.exp(-dt * (art === 'flieht' || art === 'kommt' ? 26 : 8)); for (const q in p) p[q] += (z[q] - p[q]) * e;
      if ((blinz -= dt) < -0.16) blinz = 2 + Math.random() * 3.5; const zu = Math.max(p.lid, blinz < 0 ? sin(-blinz / 0.16 * 3.14) : 0), atem = sin(T * (art === 'genuss' ? 3.4 : 2.4)) * 0.012;
      f.gruppe.position.set(x, y, zz); f.gruppe.rotation.y = gier; const st = p.streck + atem; f.leib.scale.set(1 - st * 0.45, 1 + st, 1 - st * 0.45);
      f.leib.rotation.set(kipp, 0, p.seit); f.leib.position.set(0, flug * 1.5, -flug * 2);
      f.kopf.rotation.set(p.nick - kipp * 0.8, p.wend, p.neig, 'YXZ'); f.kopf.position.y = 11.5 + (art === 'genuss' ? 0.2 * sin(T * 10.4) : 0);
      f.beine.forEach((b, i) => { b.rotation.x = bein + (i ? 0.12 * flug : 0); }); f.fuesse.forEach((b, i) => { b.rotation.x = fuss + (i ? -0.12 * flug : 0); });
      f.ohren.forEach((o, i) => { zuck[i] = Math.max(0, zuck[i] - dt * 4); const m = i ? 1 : -1; o.rotation.set(-p.ohr * 0.75, m * (p.ohr * 0.5 + 0.35 * sin(zuck[i] * 12) * zuck[i]), -m * (0.24 + p.ohr * 0.55)); });
      f.kn.forEach((b, i) => { const u = i / 6, ruh = [-1.15, 0.42, 0.5, 0.36, 0.05, -0.3, -0.4][i], tip = sin(T * (art === 'genuss' ? 2 : 1.5) - i * 0.75) * (0.06 + 0.22 * u * u); b.rotation.set(ruh * (1 - flug) + (i ? 0.06 : -1.3) * flug, 0, tip * (1 - p.puff)); const d = 1 + p.puff * (i ? 0.12 : 0.35); b.scale.set(d, 1, d); });
      f.lider.forEach(([o, u, s]) => { o.rotation.x = -1.2 + zu * 1.52; o.rotation.z = -s * 0.1; u.rotation.x = 1.1 - zu * 1.1; }); f.bild.offset.set(eng(-p.wend * 0.05, -0.05, 0.05), eng(p.nick * 0.12, -0.05, 0.05)); f.pupille(Math.round(p.pup * 8) / 8);
      f.glocke.rotation.z = sin(T * 13) * 0.3 * Math.min(1, flug + Math.abs(p.seit) * 6 + (art === 'sitzt' && t < 0.8 ? 0.8 - t : 0)); f.boden.position.set(x, 0.03, zz); f.boden.visible = y > -0.1 && y < 3 && Math.hypot(x, zz) < 30;
      regt(!!s || t < 0.7);
    }
  };
}
