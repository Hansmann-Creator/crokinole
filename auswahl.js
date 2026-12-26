/* „Wer setzt sich dazu?“: was dabei auf dem Tisch steht. Vier Baumscheiben auf dem Brett, darauf je ein Gegenstand, der zeigt, wie
   gespielt wird: zwei Handys, ein Tablet für beide, ein hölzerner Rechner, ein Stapel eigener Steine. Auf den Schirmen sind die Gesichter.
   Davor Lebkuchen für den Modus, Geschenkanhänger für die Art zu zweit und das Schild zum Anfangen.
   Alle Oberflächen sind matt: Von oben spiegelt sich sonst die Lampe. W sind die Bausteine aus stubenmenue.js. */
export function baueAuswahl(W) {
  const { S, flaeche, schreibe, papierGrund, holzGrund, ding, stein, RUND } = W, { THREE } = S;
  const matt = (o) => new THREE.MeshStandardMaterial({ roughness: 0.88, ...o }), netz = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
  const V = (...a) => new THREE.Vector3(...a);

  /* ---------- Formen ---------- */
  function umriss(w, h, r) { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return s; }
  /* Platte mit runden Ecken und weicher Kante; das Bild liegt über w mal h, die Dicke zeigt nach +z */
  function platte(form, w, h, dick, rund) {
    const g = new THREE.ExtrudeGeometry(form, { depth: Math.max(0.01, dick - 2 * rund), bevelEnabled: true, bevelSize: rund, bevelThickness: rund, bevelOffset: -rund, bevelSegments: 4, curveSegments: 8 }), uv = g.attributes.uv, p = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); g.translate(0, 0, rund); return g;
  }
  const liegend = (g) => g.rotateX(-Math.PI / 2);

  /* ---------- Baumscheibe mit Lichterkranz ---------- */
  const ringe = flaeche(19, 19, 14), rinde = flaeche(58, 1.6, 10);
  { const { x } = ringe, g = x.createRadialGradient(9.5, 9.5, 0, 9.5, 9.5, 9.5); g.addColorStop(0, '#b98245'); g.addColorStop(0.75, '#d5a665'); g.addColorStop(0.93, '#b9824a'); g.addColorStop(1, '#6b3f20'); x.fillStyle = g; x.fillRect(0, 0, 19, 19);
    for (let r = 0.5; r < 9; r += 0.42 + 0.3 * Math.random()) { x.strokeStyle = `rgba(104,58,22,${0.16 + 0.25 * Math.random()})`; x.lineWidth = 0.06 + 0.1 * Math.random(); x.beginPath(); for (let a = 0; a <= 6.4; a += 0.1) { const q = r + 0.13 * Math.sin(a * 3 + r) + 0.07 * Math.sin(a * 7 + r * 2); x[a ? 'lineTo' : 'moveTo'](9.5 + q * Math.cos(a), 9.5 + q * Math.sin(a)); } x.stroke(); }
    x.strokeStyle = 'rgba(70,34,12,.5)'; x.lineWidth = 0.12; for (const [a, l] of [[0.7, 6], [2.9, 4], [4.6, 5]]) { x.beginPath(); x.moveTo(9.5 + Math.cos(a) * 1.2, 9.5 + Math.sin(a) * 1.2); x.lineTo(9.5 + Math.cos(a + 0.05) * l, 9.5 + Math.sin(a + 0.05) * l); x.stroke(); }
    const q = rinde.x; q.fillStyle = '#4b2f1c'; q.fillRect(0, 0, 58, 2); for (let i = 0; i < 300; i++) { q.fillStyle = Math.random() < 0.5 ? 'rgba(20,9,3,.55)' : 'rgba(150,108,70,.4)'; q.fillRect(Math.random() * 58, Math.random() * 1.6, 0.15 + Math.random() * 0.5, 0.3 + Math.random()); } }
  const scheibeG = new THREE.CylinderGeometry(8.7, 9.1, 1.3, 44); { const p = scheibeG.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), r = Math.hypot(p.getX(i), p.getZ(i)); if (r > 1) { const f = 1 + 0.022 * Math.sin(a * 3 + 1) + 0.012 * Math.sin(a * 7); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); } } scheibeG.computeVertexNormals(); }
  const scheibeM = [matt({ map: rinde.t, roughness: 1 }), matt({ map: ringe.t }), matt({ color: '#4b2f1c' })];
  const birneG = new THREE.SphereGeometry(0.78, 12, 9), birneM = new THREE.MeshStandardMaterial({ color: '#ffdf9a', emissive: '#ffb640', emissiveIntensity: 1.5, roughness: 0.6 }), drahtM = matt({ color: '#2f5a34' });
  function kranz() {                             // brennt nur um die Wahl
    const g = new THREE.Group(), n = 14, L = [];
    for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2; L.push(V(Math.cos(a) * (10.3 + 0.2 * Math.sin(a * 7)), 0.3, Math.sin(a) * (10.3 + 0.2 * Math.sin(a * 7)))); }
    g.add(netz(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L, true), 96, 0.15, 5, true), drahtM)); const b = new THREE.InstancedMesh(birneG, birneM, n), m = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2, r = 10.3 + (i % 2 ? 0.4 : -0.35); b.setMatrixAt(i, m.makeTranslation(Math.cos(a) * r, 0.8, Math.sin(a) * r)); } g.add(b); return g;
  }

  /* ---------- Geschenkanhänger ---------- */
  const faden = matt({ color: '#b3231c' });
  function anhaengerForm(w, h) { const s = new THREE.Shape(), a = w / 2, b = h / 2, k = 1.35; s.moveTo(-a, -b + k); s.lineTo(-a + k, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a + k, b); s.lineTo(-a, b - k); s.closePath(); const l = new THREE.Path(); l.absarc(-a + 1.35, 0, 0.42, 0, Math.PI * 2, true); s.holes.push(l); return s; }
  function anhaenger(w, h, malen) {              // liegt flach, die Schrift schaut nach oben
    const f = flaeche(w, h, 32), o = netz(liegend(platte(anhaengerForm(w, h), w, h, 0.36, 0.05)), matt({ map: f.t, roughness: 0.95 })), a = -w / 2 + 1.35;
    const s = netz(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(a, 0.1, 0), V(a - 0.5, 0.75, -0.2), V(a - 1.7, 0.45, -0.9), V(a - 2.4, 0.25, 0.2), V(a - 1.6, 0.4, 0.8), V(a - 0.4, 0.7, 0.25), V(a, 0.1, 0)]), 24, 0.15, 5), faden);
    return ding(f, [o, s], malen);
  }

  /* ---------- Schirme ---------- */
  const glas = (f, hell = 0.5) => matt({ map: f.t, emissive: '#ffffff', emissiveMap: f.t, emissiveIntensity: hell, roughness: 0.7 });
  /* Das Porträt füllt sein Feld (x0, y0, b, h) ganz aus, angeschnitten wie im Videoanruf */
  const eck = new Map(), pr = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); pr.canvas.width = pr.canvas.height = 1;
  const grundVon = (i) => { if (!eck.has(i.src)) { pr.drawImage(i, 2, 2, 1, 1, 0, 0, 1, 1); eck.set(i.src, `rgb(${[...pr.getImageData(0, 0, 1, 1).data].slice(0, 3)})`); } return eck.get(i.src); };      // Hintergrund des Porträts, damit es ohne Kante ausläuft
  function gesicht(x, bild, x0, y0, b, h, farbe, mass = 1.02) { if (bild) farbe = grundVon(bild); x.save(); x.beginPath(); x.rect(x0, y0, b, h); x.clip(); x.fillStyle = farbe; x.fillRect(x0, y0, b, h); const d = Math.max(b, h) * mass; if (bild) x.drawImage(bild, x0 + (b - d) / 2, y0 + h - d, d, d); x.restore(); }
  const huelle = matt({ color: '#26211f', roughness: 0.7 }), knopfM = matt({ color: '#514742' });
  function handy(huelleM) {                      // steht auf der Kante, Schirm nach +z
    const f = flaeche(7.2, 13, 26), g = new THREE.Group(); g.add(netz(platte(umriss(8.2, 14.4, 1.35), 8.2, 14.4, 1.05, 0.28), huelleM), netz(platte(umriss(7.8, 14, 1.2), 7.8, 14, 0.1, 0.04), huelle, 0, 0, 1.02), netz(new THREE.PlaneGeometry(7.2, 13), glas(f), 0, 0, 1.15), netz(new THREE.BoxGeometry(0.25, 2, 0.4), knopfM, 4.12, 2.4, 0.5));
    return { g, f };
  }
  function funk(x, cx, cy, s, c) { x.strokeStyle = c; x.fillStyle = c; x.lineCap = 'round'; x.lineWidth = s * 0.17; for (const r of [0.45, 0.85]) { x.beginPath(); x.arc(cx, cy, r * s, Math.PI * 1.25, Math.PI * 1.75); x.stroke(); } x.beginPath(); x.arc(cx, cy, s * 0.14, 0, 7); x.fill(); }

  const klotz = matt({ color: '#8c4c22' }), bauten = {
    mOnline() {                                  // zwei Handys lehnen Schulter an Schulter an einem Klotz, jedes mit seinem Gesicht
      const a = handy(matt({ color: '#2f6fb8' })), b = handy(matt({ color: '#c23a2c' })), g = new THREE.Group();
      a.g.position.set(-4.5, 7.7, 0.4); a.g.rotation.set(-0.4, 0.2, 0.05, 'YXZ'); b.g.position.set(4.5, 7.7, 0.4); b.g.rotation.set(-0.4, -0.2, -0.05, 'YXZ');
      g.add(a.g, b.g, netz(new THREE.BoxGeometry(11, 5, 3), klotz, 0, 3.6, -3.4));
      return { g, zeichne(ich, du) { for (const [q, bild, c] of [[a, ich, '#24568f'], [b, du, '#a02a20']]) { const { x, w, h, t } = q.f; gesicht(x, bild, 0, 0, w, h, c, 0.74); funk(x, w / 2, 3.1, 1.9, '#fff'); t.needsUpdate = true; } } };
    },
    mDa() {                                      // ein Tablet auf einem Klotz, das Brett darauf und an jedem Ende jemand
      const f = flaeche(16.4, 10.6, 26), g = new THREE.Group(), t = new THREE.Group(); t.add(netz(platte(umriss(18, 12.2, 1.4), 18, 12.2, 1.1, 0.3), matt({ color: '#3f7a4d' })), netz(platte(umriss(17.5, 11.7, 1.25), 17.5, 11.7, 0.1, 0.04), huelle, 0, 0, 1.06), netz(new THREE.PlaneGeometry(16.4, 10.6), glas(f), 0, 0, 1.19));
      t.position.set(0, 5.3, 1.2); t.rotation.x = -0.72; g.add(t, netz(new THREE.BoxGeometry(12, 4.6, 5), klotz, 0, 3.2, -2.4));
      return { g, zeichne(ich, du) { const { x, w, h } = f; gesicht(x, ich, 0, 0, w / 2, h, '#24568f'); gesicht(x, du, w / 2, 0, w / 2, h, '#a02a20');
        x.fillStyle = '#fff2cf'; x.fillRect(w / 2 - 0.13, 0, 0.26, h); f.t.needsUpdate = true; } };
    },
    mKi() {                                      // ein Rechner aus Holz, wie ihn jemand als Spielzeug schnitzen würde
      const hf = flaeche(15, 12.4, 14); holzGrund(hf, '#cf8a45', '#a9622a'); const holz = matt({ map: hf.t }), dunkel = matt({ color: '#5d2d13' }), rot = matt({ color: '#c62d20' }), gold = matt({ color: '#d9a03a', roughness: 0.6 }), f = flaeche(9.6, 8.2, 28), g = new THREE.Group(), k = new THREE.Group();
      k.add(netz(platte(umriss(14.6, 12, 1.7), 14.6, 12, 7.6, 0.55), holz, 0, 0, -6.4), netz(platte(umriss(11.2, 9.6, 1.3), 11.2, 9.6, 0.7, 0.25), dunkel, -0.8, 0.3, 0.95), netz(platte(umriss(9.6, 8.2, 0.9), 9.6, 8.2, 0.12, 0.04), glas(f, 0.7), -0.8, 0.3, 1.6));
      for (const [y, m] of [[3.2, rot], [0.9, gold]]) { const q = netz(new THREE.CylinderGeometry(0.72, 0.8, 0.9, 18), m, 6, y, 1.5); q.rotation.x = Math.PI / 2; k.add(q); } for (let i = 0; i < 3; i++) k.add(netz(new THREE.BoxGeometry(1.5, 0.28, 0.2), dunkel, 6, -2 - i * 0.75, 1.25));
      const st = netz(new THREE.CylinderGeometry(0.16, 0.16, 3, 8), dunkel, 3.4, 7.2, -3); st.rotation.z = -0.22; k.add(st, netz(new THREE.SphereGeometry(0.85, 16, 12), rot, 3.75, 8.8, -3));
      k.position.set(0, 7.2, -0.8); k.rotation.x = -0.24; g.add(k);
      const tb = netz(liegend(platte(umriss(13, 4.4, 0.8), 13, 4.4, 1.1, 0.25)), holz, 0, 0.65, 5.6); tb.rotation.x = 0.14; g.add(tb); const tasten = new THREE.InstancedMesh(new THREE.BoxGeometry(1.05, 0.5, 0.85), matt({ color: '#f3dfb5' }), 27), m = new THREE.Matrix4(); for (let i = 0; i < 27; i++) tasten.setMatrixAt(i, m.makeTranslation((i % 9 - 4) * 1.34, 1.2, ((i / 9 | 0) - 1) * 1.15)); tb.add(tasten);
      return { g, zeichne(ich, du) { const { x, w, h } = f; gesicht(x, du, 0, 0, w, h, '#2c7a58'); x.fillStyle = 'rgba(8,48,34,.13)'; for (let y = 0; y < h; y += 0.42) x.fillRect(0, y, w, 0.17); f.t.needsUpdate = true; } };
    },
    mSolo() {                                    // die eigenen Steine: ein schiefer Stapel, einer lehnt daran
      const g = new THREE.Group(), L = [[0.2, 0.05], [-0.3, 0.2], [0.35, -0.2], [-0.1, 0.25], [0.3, 0]].map(([x, z], i) => { const q = stein(0, -2.4 + x, 1.35 + i * 1.62, -1.2 + z); q.scale.setScalar(1.45); return q; }), an = stein(0, 3.4, 3.0, 0.4), vorn = stein(0, 1.9, 1.35, 5.1);
      an.scale.setScalar(1.45); an.rotation.set(0.15, 0, -1.0); vorn.scale.setScalar(1.45); g.add(...L, an, vorn); return { g, steine: [...L, an, vorn], zeichne() {} };
    }
  };
  function platz(art) {                          // Scheibe, Gegenstand, Kranz und Namensschild
    const b = bauten[art](), licht = kranz(), s = netz(scheibeG, scheibeM, 0, 0.65, 0); s.rotation.y = art.length * 1.7; b.g.position.y = 0.65;
    const q = anhaenger(17.5, 6.6, (f, name, unter, an) => { const { x, w, h } = f; papierGrund(f, an ? '#a81f1a' : '#fbeccb', false); x.strokeStyle = an ? 'rgba(255,226,170,.85)' : 'rgba(179,35,28,.75)'; x.lineWidth = 0.14; x.setLineDash([0.55, 0.4]); x.strokeRect(2.55, 0.5, w - 3.05, h - 1); x.setLineDash([]); schreibe(x, name, w / 2 + 1.1, 2.45, 3.3, an ? '#fff6e2' : '#2a1408', w - 4); schreibe(x, unter, w / 2 + 1.1, 4.95, 2.15, an ? '#ffe9c4' : '#4a2410', w - 4); });
    const schild = new THREE.Group(); schild.add(...q.g.children); schild.position.set(0.6, 2.35, 10.4); schild.rotation.set(0.62, 0, art === 'mKi' ? -0.03 : 0.03); q.g.add(schild, s, b.g, licht);
    q.g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); licht.traverse((o) => { o.castShadow = false; });
    let alt = ''; return Object.assign(q, { licht, steine: b.steine, schirm(ich, du) { const k = [ich, du].map((i) => (i ? i.src : '-')).join(); if (k === alt) return; alt = k; b.zeichne(ich, du); S.dirty(); } });
  }

  /* ---------- Lebkuchen: der Zuckerguss steht über, dafür die Höhenkarte ---------- */
  function lebkuchen(w, h) {
    const f = flaeche(w, h, 30), hoch = flaeche(w, h, 30), perlen = new THREE.Group(), pm = [matt({ color: '#d8261c', roughness: 0.6 }), matt({ color: '#fff4dc', roughness: 0.7 })];
    const krume = [...Array(260)].map(() => [Math.random() * w, Math.random() * h, 0.05 + Math.random() * 0.16, Math.random()]);
    const o = netz(liegend(platte(umriss(w, h, 2.3), w, h, 1.9, 0.62)), matt({ map: f.t, bumpMap: hoch.t, bumpScale: 5, roughness: 0.95 }));
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const p = netz(new THREE.SphereGeometry(0.42, 12, 8), pm[(i + 1) % 2], s * (w / 2 - 1.15), 1.95, (i - 1) * 1.5); perlen.add(p); }
    const q = ding(f, [o, perlen], (f2, text, an) => {
      const { x } = f2, y = hoch.x, g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, an ? '#874519' : '#7d4119'); g.addColorStop(1, an ? '#6e3410' : '#65300f'); x.fillStyle = g; x.fillRect(0, 0, w, h); y.fillStyle = '#555'; y.fillRect(0, 0, w, h);
      for (const [a, b, r, d] of krume) { x.fillStyle = d < 0.55 ? 'rgba(60,24,6,.32)' : 'rgba(255,205,140,.2)'; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); y.fillStyle = d < 0.55 ? '#3c3c3c' : '#6b6b6b'; y.beginPath(); y.arc(a, b, r, 0, 7); y.fill(); }
      if (an) for (const [c, col, lw] of [[x, '#fff6e2', 0.36], [y, '#fff', 0.42]]) { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = c.lineJoin = 'round'; c.beginPath(); const n = Math.round((w - 5) / 1.3); for (const [z, d] of [[0.95, 1], [h - 0.95, -1]]) for (let i = 0; i <= n * 8; i++) { const a = 2.5 + (w - 5) * i / n / 8, b = z + d * 0.28 * Math.abs(Math.sin(Math.PI * i / 8)); c[i ? 'lineTo' : 'moveTo'](a, b); } c.stroke(); }
      schreibe(x, text, w / 2, h / 2 + 0.1, 3.15, an ? '#fffaf0' : '#efcf9f', w - 3.6, RUND); schreibe(y, text, w / 2, h / 2 + 0.1, 3.15, '#fff', w - 3.6, RUND); hoch.t.needsUpdate = true; perlen.visible = an;
    }); return q;
  }

  /* ---------- Zeichen für die drei Arten an einem Gerät ---------- */
  const mensch = (x, a, b, s) => { x.beginPath(); x.arc(a, b - s * 0.42, s * 0.36, 0, 7); x.fill(); x.beginPath(); x.arc(a, b + s * 0.72, s * 0.68, Math.PI, 0); x.fill(); };
  const zeichen = {
    mTisch(x) { x.strokeRect(-1.1, -1.55, 2.2, 3.1); x.beginPath(); x.arc(0, 0, 0.55, 0, 7); x.stroke(); mensch(x, -2.25, 0, 0.8); mensch(x, 2.25, 0, 0.8); },
    mTeil(x) { x.strokeRect(-2.5, -1.5, 5, 3); x.beginPath(); x.moveTo(0, -1.5); x.lineTo(0, 1.5); x.stroke(); mensch(x, -1.25, 0.1, 0.85); mensch(x, 1.25, 0.1, 0.85); },
    mLocal(x) { x.strokeRect(-0.8, -1.3, 1.6, 2.6); for (const s of [1, -1]) { x.beginPath(); x.arc(0, 0, 2.15, s > 0 ? -0.95 : Math.PI - 0.95, s > 0 ? 0.75 : Math.PI + 0.75); x.stroke(); const a = s > 0 ? 0.85 : Math.PI + 0.85, u = Math.cos(a) * 2.15, v = Math.sin(a) * 2.15; x.beginPath(); x.moveTo(u + 0.72 * s, v - 0.5 * s); x.lineTo(u - 0.5 * s, v + 0.75 * s); x.lineTo(u - 0.65 * s, v - 0.65 * s); x.fill(); } }
  };
  /* und für die Stärke des Computers: einer bis drei Sterne */
  ['kLeicht', 'kMittel', 'kSchwer'].forEach((k, n) => { zeichen[k] = (x) => { for (let i = 0; i <= n; i++) { x.beginPath(); for (let j = 0; j < 10; j++) { const a = j * Math.PI / 5 - Math.PI / 2, r = j % 2 ? 0.5 : 1.15; x[j ? 'lineTo' : 'moveTo']((i - n / 2) * 2.1 + r * Math.cos(a), r * Math.sin(a)); } x.closePath(); x.fill(); } }; });
  /* Wer für den Computer spielt: Spielsteine mit Gesicht. Der gewählte liegt erhöht in einem goldenen Ring. */
  const randM = matt({ color: '#e8c894' }), wahlM = matt({ color: '#c62d20' }), ringM = matt({ color: '#e2ad4a', roughness: 0.55, metalness: 0.25 });
  function kopfstein() {
    const f = flaeche(7, 7, 30), rand = netz(new THREE.CylinderGeometry(3.55, 3.55, 1.5, 40), randM, 0, 0.75), bild = netz(new THREE.CircleGeometry(3.15, 40).rotateX(-Math.PI / 2), matt({ map: f.t, emissive: '#ffffff', emissiveMap: f.t, emissiveIntensity: 0.25 }), 0, 1.53), ring = netz(new THREE.TorusGeometry(3.55, 0.34, 10, 48).rotateX(Math.PI / 2), ringM, 0, 1.5);
    { const p = bild.geometry.attributes.position, uv = bild.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 7 + 0.5, 0.5 - p.getZ(i) / 7); }
    const q = ding(f, [rand, bild, ring], (a, i, an) => { gesicht(a.x, i || null, 0, 0, 7, 7, '#7a4a2a', 0.94); rand.material = an ? wahlM : randM; ring.visible = an; }); return q;
  }
  const artSchild = (k) => anhaenger(17.4, 6.4, (f, text, an) => {
    papierGrund(f, an ? '#a81f1a' : '#f7e6c2', false); const { x, w, h } = f, c = an ? '#fff3da' : '#4a2410'; x.strokeStyle = an ? 'rgba(255,226,170,.8)' : 'rgba(120,70,30,.4)'; x.lineWidth = 0.12; x.strokeRect(2.55, 0.45, w - 3, h - 0.9);
    x.save(); x.translate(5.35, h / 2); x.scale(0.76, 0.76); x.strokeStyle = x.fillStyle = c; x.lineWidth = 0.34; x.lineJoin = x.lineCap = 'round'; zeichen[k](x); x.restore(); schreibe(x, text, 12.2, h / 2, 2.65, c, 8);
  });

  /* ---------- das Schild zum Anfangen: rot gestrichenes Holz, vier Messingschrauben ---------- */
  function schild(w, h) {
    const f = flaeche(w, h, 26), o = netz(liegend(platte(umriss(w, h, 2), w, h, 2.8, 0.5)), matt({ map: f.t })), messing = matt({ color: '#e2ad4a', roughness: 0.55, metalness: 0.25 }), L = [];
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const s = netz(new THREE.SphereGeometry(0.62, 14, 8, 0, 7, 0, Math.PI / 2), messing, a * (w / 2 - 1.75), 2.78, b * (h / 2 - 1.75)); s.scale.y = 0.6; L.push(s); }
    return ding(f, [o, ...L], (q, text, unter) => { holzGrund(q, '#ab211b', '#861611'); q.x.strokeStyle = '#ffe2ae'; q.x.lineWidth = 0.22; q.x.beginPath(); q.x.roundRect(0.85, 0.85, w - 1.7, h - 1.7, 1.4); q.x.stroke(); schreibe(q.x, text, w / 2, h * 0.38, 4.5, '#fff6e2', w - 7, RUND); schreibe(q.x, unter, w / 2, h * 0.72, 2.15, '#ffe9c4', w - 6, RUND); });
  }

  /* ---------- der Aufsteller „Neue Partie“ auf dem Startbild: rotes Holzschild zwischen zwei Zuckerstangen, oben Tannengrün mit Lichtern ---------- */
  function aufsteller(w = 24, h = 9.6) {
    const bogen = 2.1, oben = (x) => h / 2 + bogen * (1 - (2 * x / w) ** 2) - bogen / 2, form = new THREE.Shape(), a = w / 2, b = h / 2 + bogen / 2, r = 1.2; form.moveTo(-a + r, -b); form.lineTo(a - r, -b); form.quadraticCurveTo(a, -b, a, -b + r); for (let i = 0; i <= 24; i++) { const x = a - w * i / 24; form.lineTo(x, oben(x)); } form.lineTo(-a, -b + r); form.quadraticCurveTo(-a, -b, -a + r, -b);
    const H = h + bogen, f = flaeche(w, H, 40), g = new THREE.Group(), gold = matt({ color: '#e2ad4a', roughness: 0.55, metalness: 0.25 }), tafel = netz(platte(form, w, H, 1.7, 0.35), matt({ map: f.t }));
    const leiste = (rand) => { const L = [V(-a + rand, -b + rand, 1.7), V(a - rand, -b + rand, 1.7)]; for (let i = 0; i <= 16; i++) { const x = (a - rand) * (1 - i / 8); L.push(V(x, oben(x) - rand, 1.7)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L, true, 'catmullrom', 0.05), 120, 0.17, 6, true); };
    g.add(tafel, netz(leiste(0.85), gold));
    /* Zuckerstangen: die Streifen laufen schräg um das Rohr */
    const zf = flaeche(8, 8, 16); { const { x } = zf; x.fillStyle = '#fff3df'; x.fillRect(0, 0, 8, 8); x.fillStyle = '#c9241c'; for (let i = -1; i < 2; i++) { x.beginPath(); x.moveTo(i * 8, 0); x.lineTo(i * 8 + 4, 0); x.lineTo(i * 8 + 12, 8); x.lineTo(i * 8 + 8, 8); x.fill(); } zf.t.wrapS = zf.t.wrapT = THREE.RepeatWrapping; zf.t.repeat.set(9, 1); }
    const zucker = matt({ map: zf.t, roughness: 0.75 });
    for (const s of [-1, 1]) { const x = s * (a + 0.55), y = b + 0.6, L = [V(x, -b - 1.1, 0.8), V(x, 0, 0.8), V(x, y, 0.8)]; for (let i = 1; i <= 6; i++) { const q = i / 6 * Math.PI; L.push(V(x + s * 1.35 * (1 - Math.cos(q)), y + 1.35 * Math.sin(q), 0.8)); } L.push(V(x + s * 2.7, y - 0.8, 0.8)); g.add(netz(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L), 48, 0.72, 10), zucker), netz(new THREE.SphereGeometry(0.72, 10, 8), zucker, x + s * 2.7, y - 0.8, 0.8)); }
    /* Tannengrün: viele kurze Nadeln quer zum Bogen, dazwischen Beeren und Lichter */
    const n = 520, nadel = new THREE.InstancedMesh(new THREE.ConeGeometry(0.13, 1.9, 4), matt({ color: '#ffffff', roughness: 1 }), n), m = new THREE.Matrix4(), Q = new THREE.Quaternion(), hoch = V(0, 1, 0), eins = V(1, 1, 1), farbe = new THREE.Color();
    for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * (a - 0.3), q = i * 2.399, d = V(0.75 * (i % 2 ? 1 : -1) * Math.sign(x || 1), 0.55 * Math.sin(q) + 0.12, 0.8 * Math.cos(q)).normalize(); m.compose(V(x, oben(x) + 0.15, 0.95).addScaledVector(d, 0.8), Q.setFromUnitVectors(hoch, d), eins); nadel.setMatrixAt(i, m); nadel.setColorAt(i, farbe.set(['#2f6b36', '#24552c', '#3f7d3d', '#1f4a29'][i * 7 % 4])); }
    const beeren = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 12, 9), matt({ color: '#d8261c', roughness: 0.6 }), 12), licht = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 10, 8), birneM, 10);
    for (let i = 0; i < 12; i++) { const s = i < 6 ? -1 : 1, x = s * (3.4 + (i % 6 >> 1) * 3.1 + (i % 2) * 0.75); beeren.setMatrixAt(i, m.makeTranslation(x, oben(x) + (i % 2 ? 0.75 : 0.2), 2)); }
    for (let i = 0; i < 10; i++) { const x = (i < 5 ? -1 : 1) * (2.3 + (i % 5) * 2.15); licht.setMatrixAt(i, m.makeTranslation(x, oben(x) + (i % 2 ? -0.35 : 0.95), 2.15)); }
    const zacke = new THREE.Shape(); for (let i = 0; i < 10; i++) { const q = Math.PI / 2 + i * Math.PI / 5, l = i % 2 ? 0.95 : 2.1; zacke[i ? 'lineTo' : 'moveTo'](Math.cos(q) * l, Math.sin(q) * l); } zacke.closePath();
    g.add(nadel, beeren, licht, netz(platte(zacke, 4, 4, 0.9, 0.22), matt({ color: '#f0bd4c', roughness: 0.6 }), 0, oben(0) + 0.7, 1.7));
    const neige = -0.3; g.rotation.x = neige; g.position.y = (b + 1.6) * Math.cos(neige) + 0.2;
    const fuss = [-1, 1].map((s) => netz(new THREE.BoxGeometry(3, 1.5, 6), klotz, s * (a - 3.4), 0.75, 0.4)), q = ding(f, [g, ...fuss], (t, text) => { holzGrund(t, '#b9251d', '#8c1712'); schreibe(t.x, text, w / 2, H * 0.56, 5.3, '#5a0d08', w - 3.4, RUND); schreibe(t.x, text, w / 2, H * 0.56 - 0.16, 5.3, '#ffe9bd', w - 3.4, RUND); });
    licht.castShadow = false; return q;
  }
  return { platz, lebkuchen, artSchild, schild, aufsteller, kopfstein };
}
