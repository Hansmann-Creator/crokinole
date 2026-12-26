/* Das Triebwerk der Figuren: Federn, Wirbelsäule, Arme, Hand am Stein, Ohren und Schwänze, Blick und Blinzeln.
   Wie sich jemand bewegt, steht nicht hier, sondern je Figur in wesen.js; das Skelett kommt aus sammelfigur.js. */
export const MOODS = ['ruhig', 'zielt', 'jubelt', 'autsch', 'staunt', 'weint', 'mault', 'kuss', 'zunge'];      // Gesichter
export const GES = { winkt: 'jubelt', klatscht: 'jubelt', verlegen: 'jubelt', schade: 'weint', lacht: 'jubelt', kichert: 'ruhig', nickt: 'ruhig', knurrt: 'mault', bangt: 'autsch', duda: 'jubelt', bizeps: 'autsch', five: 'jubelt', schlag: 'jubelt', ichschlag: 'ruhig' };       // Stimmungen, die sich ein Gesicht leihen
/* Eine Haltung je Hand: für kleinen Finger, Ringfinger, Mittelfinger, Zeigefinger [Spreizung, Grund-, Mittel-, Endgelenk], dann Daumen [seitlich, tief, beugen, beugen] */
export const HALTUNG = {
  ruhe:    [[-0.1, 0.2, 0.42, 0.3], [-0.03, 0.14, 0.4, 0.28], [0.03, 0.12, 0.4, 0.28], [0.1, 0.14, 0.36, 0.25], [0.75, 0.15, -0.2, -0.1]],
  offen:   [[-0.3, 0, 0.06, 0.05], [-0.1, -0.03, 0.05, 0.05], [0.08, -0.03, 0.05, 0.05], [0.26, 0, 0.05, 0.05], [0.95, 0, -0.1, -0.05]],
  flach:   [[-0.06, 0, 0.08, 0.05], [-0.02, 0, 0.06, 0.05], [0.02, 0, 0.06, 0.05], [0.06, 0, 0.08, 0.05], [0.45, 0.1, -0.1, 0]],
  faust:   [[0, 1.35, 1.6, 0.9], [0, 1.35, 1.6, 0.9], [0, 1.35, 1.6, 0.9], [0, 1.3, 1.6, 0.9], [0.45, 0.8, -0.5, -0.5]],
  zeigt:   [[-0.04, 0.85, 1.35, 0.8], [0, 0.8, 1.35, 0.8], [0.02, 0.7, 1.3, 0.8], [-0.12, 0.5, 0.22, 0.12], [0.55, 0.5, -0.35, -0.3]],
  daumen:  [[0, 1.35, 1.6, 0.9], [0, 1.35, 1.6, 0.9], [0, 1.35, 1.6, 0.9], [0, 1.3, 1.6, 0.9], [1.25, 0, -0.1, -0.05]],
  pistole: [[0, 1.3, 1.55, 0.9], [0, 1.3, 1.55, 0.9], [0, 1.25, 1.5, 0.9], [0, 0.02, 0.05, 0.03], [1.2, 0, -0.1, -0.05]],
  lauert:  [[-0.12, 0.75, 1.25, 0.8], [-0.05, 0.7, 1.2, 0.8], [0, 0.62, 1.2, 0.8], [-0.12, 0.2, 1.75, 0.95], [0.34, 0.62, -0.5, -0.45]],
  spannt:  [[-0.12, 0.8, 1.3, 0.85], [-0.05, 0.75, 1.25, 0.85], [0, 0.7, 1.25, 0.85], [-0.12, 0.12, 1.95, 1.1], [0.26, 0.7, -0.62, -0.6]],
  greift:  [[-0.05, 0.7, 1.2, 0.75], [0, 0.62, 1.1, 0.7], [0.02, 0.45, 0.75, 0.45], [-0.12, 0.42, 0.5, 0.35], [0.3, 0.95, -0.35, -0.25]],
  schnippt:[[-0.14, 0.75, 1.2, 0.8], [-0.06, 0.68, 1.15, 0.75], [0, 0.55, 1.05, 0.7], [-0.12, -0.02, 0.04, 0.02], [0.6, 0.55, -0.3, -0.2]]
};
/* Fingergelenke einer Hand. s: +1 Daumen bei +x; FING: je Finger [x, Dicke, Länge]; HK: Grösse der Hand */
export function gelenke(THREE, finger, s, FING, GLIED, HK) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), UPY = V(0, 1, 0);
  const w = HALTUNG.ruhe.map((q) => q.slice());
  function form(ziel, k) {
    ziel.forEach((q, i) => q.forEach((a, j) => { w[i][j] += (a - w[i][j]) * k; }));
    for (let i = 0; i < 4; i++) { finger[i][0].rotation.set(w[i][1], s * w[i][0], 0, 'YXZ'); finger[i][1].rotation.x = w[i][2]; finger[i][2].rotation.x = w[i][3]; }
    finger[4][0].rotation.set(w[4][1], s * w[4][0], 0, 'YXZ'); finger[4][1].rotation.y = s * w[4][2]; finger[4][2].rotation.y = s * w[4][3];
  }
  form(HALTUNG.ruhe, 1);
  // Ort eines Punkts am Zeigefinger im Raum der Hand, für eine Haltung ausgerechnet
  function spitze(h, glieder = 3, fi = 3) { const q = h[fi], [x, , l] = FING[fi], o = V(s * x, 0.1, 5.7); let a = 0; const d = V(0, 0, 0); for (let i = 0; i < glieder; i++) { a += q[i + 1]; d.set(0, -Math.sin(a), Math.cos(a)).applyAxisAngle(UPY, s * q[0]); o.addScaledVector(d, GLIED[i] * l); } return o.multiplyScalar(HK); }
  return { form, spitze };
}

const LID = { ruhig: [-0.62, 0.62], zielt: [-0.56, 0.5], jubelt: [-0.16, -0.18], autsch: [-1.0, 0.95], winkt: [-0.7, 0.6], klatscht: [-0.16, -0.18], staunt: [-1.05, 0.95], verlegen: [-0.16, -0.18], weint: [0.3, 0.28], schade: [-0.44, 0.56], lacht: [-0.16, -0.18], kichert: [-0.16, -0.18], nickt: [-0.5, 0.52], knurrt: [-0.3, 0.44], bangt: [-1.0, 0.85], kuss: [-0.16, -0.18], zunge: [-0.3, 0.3], duda: [-0.66, 0.5], bizeps: [-0.46, 0.34], five: [-0.85, 0.7], schlag: [-0.7, 0.3], ichschlag: [-0.6, 0.6] };
/* Zuletzt gehört ein Zwinkern dazu */
const ZWINKERT = { zielt: 1, duda: 1 };
export function belebe(THREE, o) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), UPY = V(0, 1, 0), M4 = () => new THREE.Matrix4(), { group, wurzel, knochen, orte, kopf, arme, augen, ketten, stimm, tropfen, HK, L1, L2, gesicht, flaeche, wesen: W } = o;
  const wirbel = knochen.slice(0, o.wirbel), hals = knochen.slice(o.wirbel), brust = wirbel[wirbel.length - 1], bo = orte[o.wirbel - 1], G = W.griff, HAND = {}; for (const k in HALTUNG) HAND[k] = (W.haltung && W.haltung[k]) || HALTUNG[k];
  const SCH = V(0, 0, 0), HG = V(0, 0, 0), DI = V(0, 0, 0), PO = V(0, 0, 0), gInv = M4(), BM = M4(), BD = M4(), RUHE = M4().makeTranslation(-bo[0], -bo[1], -bo[2]), QB = new THREE.Quaternion(), WEG = V(0, 0, 0), GR = V(0, 0, 0);
  const schulter = (s, out) => out.set(s * o.schulter[0], o.schulter[1], o.schulter[2]).applyMatrix4(BD), steckt = (p, q) => HG.set(0, 0, -4.4 * HK).applyQuaternion(q).add(p);
  const ICH = [-29, 0, -7];
  function stelleArm(a) {
    if (mood !== 'ichschlag') schulter(a.s, SCH); else if (a.s < 0) SCH.set(...ICH); else SCH.copy(a.p).x += 9;      // der eigene Arm beim High Five läuft unten rechts aus dem Bild
    a.hand.m.position.copy(a.p); a.hand.m.quaternion.copy(a.q);
    steckt(a.p, a.q);                                                // hier steckt die Hand im Ärmel
    DI.copy(HG).sub(SCH); let d = DI.length(); const k = Math.max(1, d / ((L1 + L2) * 0.985)), l1 = L1 * k, l2 = L2 * k; DI.divideScalar(d); d = Math.max(d, Math.abs(l1 - l2) + 0.5);
    const e = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - e * e));
    PO.copy(a.pol).addScaledVector(DI, -a.pol.dot(DI)).normalize(); a.E.copy(SCH).addScaledVector(DI, e).addScaledVector(PO, h); a.stoff(SCH, a.E, HG, PO);
  }
  // Blickrichtung der Finger, dazu Richtung des Handrückens -> Drehung der Hand
  const MX = M4(), X3 = V(0, 0, 0), Y3 = V(0, 0, 0), Z3 = V(0, 0, 0);
  const dreh = (q, fx, fy, fz, ux, uy, uz) => { Z3.set(fx, fy, fz).normalize(); Y3.set(ux, uy, uz); X3.crossVectors(Y3, Z3).normalize(); Y3.crossVectors(Z3, X3); return q.setFromRotationMatrix(MX.makeBasis(X3, Y3, Z3)); };
  const ZP = V(0, 0, 0), ZQ = new THREE.Quaternion(), ZPOL = V(0, 0, 0); let anKoerper = false;
  /* Was eine Pose sagt: Ort, Fingerrichtung, Handrücken, Ellbogen. tisch: im Raum; koerper: bewegt sich mit der Brust */
  const tisch = (p, f, r, e) => { ZP.set(...p); dreh(ZQ, ...f, ...r); ZPOL.set(...e); anKoerper = false; }, koerper = (p, f, r, e) => { tisch(p, f, r, e); anKoerper = true; };

  /* ---------- Federn: jede Figur hat ihre eigene Trägheit ---------- */
  const F = {}; let dt = 0, sofort = false;
  function feder(k, z, f, d) { const s = F[k] || (F[k] = { x: z, v: 0 }); if (sofort) { s.x = z; s.v = 0; return z; } const n = Math.max(1, Math.ceil(dt / 0.011)), h = dt / n; for (let i = 0; i < n; i++) { s.v += (f * f * (z - s.x) - 2 * d * f * s.v) * h; s.x += s.v * h; } return s.x; }
  const nah = (r) => (sofort ? 1 : 1 - Math.exp(-dt * r));

  let mood = 'ruhig', stark = 1, seit = 0, zeit = 0, greif = null, greifSeit = 0, seite = -1, reck = 0; const um = { x: 0, y: 0, z: 0 }, STEIN = V(0, 0, 0), HIN = V(0, 0, 0), SP = V(0, 0, 0), Q = V(0, 0, 0), QUER = V(0, 0, 0);
  const lidTafel = {}; for (const m in LID) lidTafel[m] = (W.lid && W.lid[m]) || (o.lid && (m === 'ruhig' || m === 'winkt') ? o.lid : LID[m]);
  /* k: wie heftig, 1 ist normal. Schwächer heißt kleinere Bewegung aus Rumpf und Kopf */
  function setMood(m, k = 1) { if (!lidTafel[m]) return; if (m !== mood) seit = zeit; stark = k; mood = m; const f = GES[m] || m; for (const k of MOODS) stimm[k].visible = k === f; }
  /* Umschauen: wohin der Kopf vom normalen Sitz aus rückt, in cm (x zur Seite, y aufstehen, z übers Brett beugen) */
  function setUmsehen(x, y, z) { um.x = x; um.y = y; um.z = z; }
  /* Die Hand am Stein. g: { art: 'traegt' | 'schiebt' | 'lauert' | 'spannt' | 'schnippt', p: Mitte des Steins, hin: Richtung zur Brettmitte } in Weltkoordinaten, oder null */
  function setGreif(g) { if ((g && g.art) !== (greif && greif.art)) greifSeit = zeit; greif = g; }
  const c = { t: 0, T: 0, mood: 'ruhig', art: null, lang: 0, nah: 0, tief: 0, x: 0, seite: -1, ux: 0, uy: 0, uz: 0, vx: 0, schuss: 0 }, B = {}, VOR = {}, LEER = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, nx: 0, ny: 0, nz: 0, s: 1 }, spitzeR = {};
  const fi = G.finger ?? 3;

  /* ---------- Hand am Stein ---------- */
  function amStein(a, t) {
    const art = greif.art, lang = Math.min(0.6, zeit - greifSeit), sk = group.scale.x, zug = Math.max(-0.35, Math.min(0.35, c.vx * 0.012)), quer = G.beide ? a.s * G.beide : 0; let h, r, rf = G.rf || 14;
    ZPOL.set(a.s * (G.pol ? G.pol[0] : 1), G.pol ? G.pol[1] : 0.25, G.pol ? G.pol[2] : -0.35);
    if (art === 'schiebt' || art === 'traegt') {                     // von oben auf den Stein
      const tr = art === 'traegt', w = Math.atan2(STEIN.x - a.s * (G.von ?? 16), STEIN.z + 6); h = tr ? HAND.greift : HAND.zeigt; dreh(ZQ, Math.sin(w - zug) * 0.93, tr ? G.neig[0] - 0.14 : G.neig[0], Math.cos(w - zug) * 0.93, -zug * 0.6 + a.s * (G.kipp || 0), 1, 0);
      SP.copy(a.hand.spitze(h, 3, fi)).applyQuaternion(ZQ); ZP.copy(STEIN).sub(SP); ZP.x += quer; ZP.y += 0.5 / sk + G.dick * HK; r = tr ? 22 : lang < 0.25 ? 14 : 40;
    } else {                                                         // hinter dem Stein, zielt zur Mitte
      const sp = art === 'spannt', sn = art === 'schnippt', auf = Math.min(1, lang / 0.32), e = auf * auf * (3 - 2 * auf); h = HAND[art]; QUER.set(HIN.z, 0, -HIN.x);
      if (G.hieb) {                                                  // Pranke, Pfote, Huf: die ganze Hand holt aus und schlägt
        const [zur, hoch, durch, kn] = G.hieb, sch = sn ? Math.min(1, lang / 0.09) : 0, neig = G.neig[1] + (sp ? kn * e : sn ? kn * (1 - 2.1 * sch) * Math.exp(-lang * 5) : 0);
        dreh(ZQ, HIN.x * 0.95, neig, HIN.z * 0.95, a.s * (G.kipp || 0), 1, 0); SP.copy(a.hand.spitze(HAND.lauert, 3, fi)).applyQuaternion(ZQ); ZP.copy(STEIN).sub(SP).addScaledVector(HIN, -(1.75 / sk + G.dick * HK)).addScaledVector(QUER, quer); ZP.y += G.hub || 0.4; r = 13;
        if (art === 'lauert') { W.lauert && W.lauert(c, ZP, HIN, a); } if (sp) { ZP.addScaledVector(HIN, -zur * e); ZP.y += hoch * e; r = 20; } if (sn) { ZP.addScaledVector(HIN, durch * sch * Math.exp(-Math.max(0, lang - 0.12) * 4)); ZP.y += Math.max(0, lang - 0.16) * 8; r = lang < 0.12 ? 48 : 12; rf = 60; }
      } else {                                                       // ein Finger schnellt vor
        dreh(ZQ, HIN.x * 0.95, sp ? G.neig[1] - 0.12 * auf : sn ? G.neig[1] + 0.06 + Math.max(0, lang - 0.12) * 0.9 : G.neig[1], HIN.z * 0.95, a.s * (G.kipp ?? -0.25), 1, 0); SP.copy(a.hand.spitze(HAND.lauert, 1, fi)).applyQuaternion(ZQ); ZP.copy(STEIN).sub(SP).addScaledVector(HIN, -(1.6 / sk + (G.dick + 0.4) * HK)); ZP.y += 0.75; r = 12;
        if (art === 'lauert') { const mm = W.lauert ? W.lauert(c, ZP, HIN, a) : 0; if (mm > 0.05) h = HAND.spannt; } if (sp) { ZP.addScaledVector(HIN, -2.1 * e); ZP.y += 0.5 * auf; r = 20; } if (sn) { rf = 90; ZP.addScaledVector(HIN, 1.3); ZP.y += Math.max(0, lang - 0.12) * 7; r = lang < 0.1 ? 45 : 14; }
      }
    }
    ZP.y = Math.max(ZP.y, 7.0 / sk * 0.92 + (G.dick + 0.2) * HK);    // nicht durchs Brett
    return [h, r, rf];
  }

  function update(t, blick, jetzt) {                                 // t in Sekunden, blick: Punkt in Weltkoordinaten
    sofort = !!jetzt; dt = Math.min(0.05, Math.max(0, t - zeit)); zeit = t; const T = Math.max(0, t - seit), k = nah(9); let unruhig = T < 0.8 || !['ruhig', 'zielt'].includes(mood);
    group.updateWorldMatrix(true, false); gInv.copy(group.matrixWorld).invert();
    if (greif) { STEIN.copy(greif.p).applyMatrix4(gInv); HIN.copy(greif.hin).normalize(); if (greif.art === 'traegt' && seite * STEIN.x > -9) { /* unterwegs bleibt der Stein in derselben Hand */ } else if (STEIN.x > 5) seite = 1; else if (STEIN.x < -5) seite = -1; }
    if (greif && dt > 0) { const v = (STEIN.x - (c.sx ?? STEIN.x)) / dt; c.vx += (Math.max(-60, Math.min(60, v)) - c.vx) * nah(9); c.sx = STEIN.x; } else { c.vx = 0; c.sx = undefined; }
    const art = greif ? greif.art : null, zielend = art === 'lauert' || art === 'spannt' || art === 'schnippt', [ff, fd] = W.feder.leib, [kf, kd] = W.feder.kopf;
    Object.assign(c, { t, T, mood, art, lang: zeit - greifSeit, seite, nah: feder('nah', greif ? 1 : 0, 6, 1), tief: feder('tief', zielend ? 1 : 0, 5, 1), x: feder('sx', greif ? STEIN.x : 0, 6, 1), schuss: art === 'schnippt' ? Math.exp(-(zeit - greifSeit) * 5) : 0, holt: art === 'spannt' ? Math.min(1, (zeit - greifSeit) / 0.35) : 0 });
    c.ux = feder('ux', um.x, W.feder.um || 5, 0.9); c.uy = feder('uy', um.y, W.feder.um || 5, 0.9); c.uz = feder('uz', um.z, W.feder.um || 5, 0.9); if (Math.abs(um.x - c.ux) + Math.abs(um.y - c.uy) + Math.abs(um.z - c.uz) > 0.15) unruhig = true;

    /* Körper: erst sagt das Wesen, wohin es will, dann ziehen die Federn */
    Object.assign(B, LEER); W.leib(c, B); if (W.mood[mood]) { Object.assign(VOR, B); W.mood[mood](c, B); if (stark !== 1) for (const q in LEER) B[q] = VOR[q] + (B[q] - VOR[q]) * stark; }
    if ((mood === 'jubelt' || mood === 'staunt') && T < 1 / ff) { B.y = -3.2; B.s = 0.94; B.nx += 0.12; }      // erst sammeln, dann hoch; Schwere brauchen länger
    B.z += reck * 0.62; B.rx += reck * (W.reck || 0.018); const p = {}; for (const q of ['x', 'y', 'z', 'rx', 'ry', 'rz', 's']) p[q] = feder('b' + q, B[q], ff, fd); for (const q of ['nx', 'ny', 'nz']) p[q] = feder('b' + q, B[q], kf, kd);
    wurzel.position.set(p.x, p.y + (W.sitz || 0), p.z); const st = Math.max(0.7, Math.min(1.3, p.s)); wurzel.scale.set(1 / Math.sqrt(st), st, 1 / Math.sqrt(st));
    wirbel.forEach((b, i) => { const a = W.teilung[i]; b.rotation.set(p.rx * a, p.ry * a, p.rz * a); });
    let gx = 0, gy = -0.1; if (blick) { kopf.parent.updateWorldMatrix(true, false); Q.copy(blick); kopf.parent.worldToLocal(Q).sub(kopf.position); gx = Math.max(-0.7, Math.min(0.7, Math.atan2(Q.x, Q.z))); gy = Math.max(-0.6, Math.min(0.35, Math.atan2(Q.y - 1.7, Math.hypot(Q.x, Q.z)))); }
    const [bf, bd] = W.feder.blick || [9, 1]; gx = feder('gx', gx, bf, bd); gy = feder('gy', gy, bf, bd); const [g1, g2] = W.dreht || [0.45, 0.35];
    { const X = p.nx - gy * g2 - p.rx * (W.gerade ?? 0.5), Y = p.ny + gx * g1, Z = p.nz - p.rz * 0.4, H = W.halsteilung; hals.forEach((b, i) => b.rotation.set(X * H[i], Y * H[i], Z * H[i])); const e = 1 - H.slice(0, hals.length).reduce((a, b) => a + b, 0); kopf.rotation.set(X * e, Y * e, Z * e); }
    brust.updateWorldMatrix(true, false); BM.multiplyMatrices(gInv, brust.matrixWorld); BD.multiplyMatrices(BM, RUHE); QB.setFromRotationMatrix(MX.extractRotation(BD));

    /* Ohren und Schwänze: Ketten von Gelenken, die der Bewegung hinterherschwingen */
    for (const q of ketten) {
      const [f, d, traege] = W.feder[q.art] || [8, 0.5, 0.01]; q.g.updateWorldMatrix(true, false); WEG.setFromMatrixPosition(q.g.matrixWorld); if (!q.p || sofort) { q.p = WEG.clone(); q.v = V(0, 0, 0); q.z = q.kn.map(() => [0, 0, 0, 0]); }
      GR.copy(WEG).sub(q.p); q.p.copy(WEG); if (dt > 0) GR.divideScalar(dt); DI.copy(GR).sub(q.v); q.v.copy(GR); DI.clampLength(0, 40).applyQuaternion(PQ.setFromRotationMatrix(MX.extractRotation(q.g.matrixWorld)).invert());
      q.kn.forEach((b, i) => { const n = q.kn.length, z = W[q.art] ? W[q.art](c, q, i, n) : [0, 0], w = q.z[i], m = (i + 1) / n * traege; if (sofort) { w[0] = z[0]; w[2] = z[1]; w[1] = w[3] = 0; } else { w[1] += -DI.z * m; w[3] += DI.x * m; const N = Math.max(1, Math.ceil(dt / 0.011)), h = dt / N; for (let j = 0; j < N; j++) { w[1] += (f * f * (z[0] - w[0]) - 2 * d * f * w[1]) * h; w[0] += w[1] * h; w[3] += (f * f * (z[1] - w[2]) - 2 * d * f * w[3]) * h; w[2] += w[3] * h; } } b.rotation.set(w[0], z[2] || 0, w[2]); });
    }
    if (W.eigen) W.eigen(c, o.teile, wirbel);

    const L = lidTafel[mood], [bt, bl] = W.blinzelt || [4.3, 0.16], bz = (t + o.blinzel) % bt, zu = L[1] < 0.3 ? 0 : bz < bl ? Math.sin(bz / bl * Math.PI) : 0;
    for (const a of augen) {
      const wink = (mood === 'zielt' || (ZWINKERT[mood] && T > 0.7 && T < 1.3)) && a.s === (W.zielauge ?? 1), ob = wink ? 0.16 : L[0], u = wink ? 0.14 : L[1]; a.o += (ob - a.o) * k; a.u += (u - a.u) * k;
      a.oben.rotation.x = a.o + (a.u + 0.03 - a.o) * zu; a.unten.rotation.x = a.u; a.gl.visible = a.u - a.oben.rotation.x > 0.55; a.oben.zu.visible = a.u - a.oben.rotation.x < 0.12; // geschlossen: kräftiger Lidstrich, sonst wirkt das Auge leer
      a.ball.rotation.set(-gy * 0.65, gx * 0.55, 0);
    }
    if (o.mimik) o.mimik(k, mood, GES[mood] || mood, t, T);
    if (o.beiwerk) o.beiwerk(mood, T);
    const kraft = Math.max(0, feder('kraft', mood === 'bizeps' ? 1 + 0.35 * Math.sin(T * 5) : 0, 9, 0.6));

    let fehlt = 0; const [af, ad] = W.feder.arm;
    for (const a of arme) {
      const da = greif && (G.beide || a.s === seite); let h, r = 9, rf = 14; anKoerper = false;
      if (da) { unruhig = true; [h, r, rf] = amStein(a, t); }
      else { c.d = null; h = HAND[(greif && W.stuetzt ? W.stuetzt(a.s, c, tisch, koerper) : (W.pose[mood] || W.pose.ruhig)(a.s, c, tisch, koerper)) || 'ruhe']; if (anKoerper) { ZP.applyMatrix4(BD); ZQ.premultiply(QB); ZPOL.applyQuaternion(QB); } }
      /* c.d: schnelle Zugabe (Klatschen, Zittern), die nicht durch die träge Feder geht, sonst träfen sich die Hände nie */
      if (!a.d) a.d = V(0, 0, 0); DI.set(0, 0, 0); if (!da && c.d) { DI.set(...c.d); if (anKoerper) DI.applyQuaternion(QB); DI.multiplyScalar(Math.min(1, T * 4)); } if (sofort) a.d.copy(DI); else a.d.lerp(DI, nah(!da && c.d ? 45 : 12));
      if (da) { schulter(a.s, SCH); steckt(ZP, ZQ); fehlt = Math.max(fehlt, HG.distanceTo(SCH) - (L1 + L2) * 0.95); }
      if (!a.v) a.v = V(0, 0, 0);
      if (sofort) { a.p.copy(ZP); a.q.copy(ZQ); a.pol.copy(ZPOL); a.v.set(0, 0, 0); a.hand.form(h, 1); }
      else {
        if (a.p.distanceToSquared(ZP) > 0.02) unruhig = true;
        if (da) { if (!a.dran) a.dran = t; if (!G.hieb || greif.art !== 'schnippt') r = Math.min(r, 5 + (t - a.dran) * 55); a.p.lerp(ZP, nah(r)); a.v.set(0, 0, 0); a.q.slerp(ZQ, nah(r)); }      // greift zu, statt an den Stein zu springen
        else { a.dran = 0; const n = Math.max(1, Math.ceil(dt / 0.011)), hh = dt / n; for (let i = 0; i < n; i++) { a.v.addScaledVector(a.v, -Math.min(0.9, 2 * ad * af * hh)).addScaledVector(DI.copy(ZP).sub(a.p), af * af * hh); a.p.addScaledVector(a.v, hh); } a.q.slerp(ZQ, nah(af)); }
        a.pol.lerp(ZPOL, nah(8)); a.hand.form(h, nah(rf));
      }
      // unterwegs über Bande und Kranz heben, nicht hindurch
      if (!sofort && a.p.z > 16 && a.p.z < 34 && !(da && a.p.distanceToSquared(ZP) < 9)) a.p.y = Math.max(a.p.y, 8.5); if (a.p.z > 2) a.p.y = Math.max(a.p.y, W.auflage ?? 1.6);
    }
    reck = Math.max(0, Math.min(W.reckMax || 24, reck + (greif ? Math.max(-6, fehlt) * (sofort ? 1.2 : dt * 7) : -reck * nah(5)))); if (greif && fehlt < -1) reck = Math.max(0, reck);
    for (const a of arme) { a.p.add(a.d); a.prall = kraft; stelleArm(a); a.p.sub(a.d); }
    tropfen.forEach((m, i) => {
      m.visible = false;
      if (mood === 'weint') { const u = (T * 1.1 + i * 0.17 + (i % 2) * 0.09) % 1, s = i % 2 ? 1 : -1, x = o.traene + 0.35 + u * 2.6, y = -0.8 - u * 11; m.visible = T > 0.25; m.position.set(s * x, y, flaeche(x, Math.max(-10, y)) + 0.7); m.scale.setScalar(1.1 + 0.45 * Math.sin(u * 3)); }
      else if ((mood === 'verlegen' || mood === 'bangt') && i === 0) { m.visible = true; m.position.set(-o.stirn[0], o.stirn[1] + 1.5 - Math.min(1, T * 0.5) * 3.5, gesicht(...o.stirn) + 1); m.scale.setScalar(1.15); }
    });
    return unruhig || c.nah > 0.01 && c.nah < 0.99;
  }
  const PQ = new THREE.Quaternion();
  setMood('ruhig'); update(0, null, true);
  return { setMood, setGreif, setUmsehen, update, get mood() { return mood; } };
}
