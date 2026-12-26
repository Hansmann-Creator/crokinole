/* node aufnahme.js AUS [Größe]   fotografiert im echten Spiel, was der Ladebildschirm zeigt: das Brett von der eigenen Seite mit einer
   Lichterkette um die Stifte, einmal ohne (aus.png) und einmal mit Licht (an.png), dazu jede Steinsorte freigestellt (stein0.png …)
   und die Lage der Lämpchen im Bild (lampen.json). mische.py macht daraus ui/laden/. Kamera und Kette hier ändern, danach
   lampen.json in index.html übertragen (mische.py druckt die Zeile). */
const L = require('../messen/lib.js'), fs = require('fs'), path = require('path');
const AUS = process.argv[2], N = +process.argv[3] || 1800;
(async () => {
  const s = await L.serve(path.resolve(__dirname, '../..'), 8911), b = await L.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 600 }, deviceScaleFactor: 1 }), p = await c.newPage(); p.on('pageerror', (e) => console.log(e.message));
  await p.addInitScript(() => { window.__CROK_TEST = true; window.__CROK_BROKERS = ['ws://localhost:1']; });
  await p.goto('http://localhost:8911/'); await p.waitForFunction(() => window.__crok && window.__szene && window.__sitz);
  const bild = await p.evaluate((N) => {
    const S = window.__szene, T = S.THREE, R = S.renderer, sc = S.scene, V = (x, y, z) => new T.Vector3(x, y, z);
    for (let i = 0; i < 40; i++) window.__crok.tick(1 / 60);
    for (let i = 0; i < 400 && !S.ofen.fertig(); i++) S.ofen.schritt();
    sc.traverse((o) => { if (o.isMesh && (o.geometry === S.discGeo || o.geometry === S.shadowGeo)) o.visible = false; });
    /* Die Kette: von Stift zu Stift einmal herum, vorn eine Lücke für den Stein, die Enden laufen beiderseits der Bahn nach vorn aus dem Bild */
    const r = window.CrokCore.C.R_15, stift = (k) => { const a = Math.PI / 2 + Math.PI / 8 + k * Math.PI / 4; return V(Math.cos(a) * (r + 0.55), 1.15, Math.sin(a) * (r + 0.55)); };
    const punkte = [V(-9.5, 0.12, 40), V(-7.6, 0.12, 34), V(-10.2, 0.12, 28), V(-7.4, 0.12, 22), V(-9.6, 0.12, 16.5), V(-6.6, 0.14, 12.6)], bogen = [0.16, 0.13, 0.18, 0.12, 0.15, 0.13, 0.17];
    for (let k = 0; k < 8; k++) { const a = stift(k); punkte.push(a); if (k < 7) { const n = stift(k + 1), aus = [0.9, 0.5, 1.2, 0.7, 1.1, 0.4, 0.9][k]; for (const [u, h] of [[0.27, 0.3], [0.5, bogen[k]], [0.74, 0.28]]) { const q = a.clone().lerp(n, u), l = Math.hypot(q.x, q.z), f = (l + aus * Math.sin(u * Math.PI)) / l; punkte.push(V(q.x * f, h, q.z * f)); } } }
    punkte.push(V(7.4, 0.14, 12.8), V(10, 0.12, 17.4), V(7.2, 0.12, 23), V(9.6, 0.12, 28.5), V(7.8, 0.12, 34.5), V(10, 0.12, 41));
    const kurve = new T.CatmullRomCurve3(punkte, false, 'centripetal'), g = new T.Group(); sc.add(g);
    const draht = new T.MeshStandardMaterial({ color: 0x1d3a22, roughness: 0.6 }), fass = new T.MeshStandardMaterial({ color: 0x16301b, roughness: 0.5 });
    for (const d of [0, Math.PI]) { const pts = []; for (let i = 0; i <= 900; i++) { const u = i / 900, q = kurve.getPointAt(u), t = kurve.getTangentAt(u), n = V(-t.z, 0, t.x).normalize(), w = u * 260 + d; pts.push(q.addScaledVector(n, Math.cos(w) * 0.07).add(V(0, Math.sin(w) * 0.07, 0))); }
      const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 1800, 0.06, 6), draht); m.castShadow = m.receiveShadow = true; g.add(m); }
    const glas = new T.LatheGeometry([[0, 0.98], [0.07, 0.95], [0.15, 0.82], [0.23, 0.6], [0.27, 0.38], [0.25, 0.16], [0.17, 0]].map(([x, y]) => new T.Vector2(x, y)), 20), lampen = [], lichter = [];
    const kalt = new T.MeshPhysicalMaterial({ color: 0xe8b765, roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.85 }), heiss = new T.MeshBasicMaterial({ color: new T.Color(34, 17, 5.5), fog: false }), birnen = [];
    const lang = kurve.getLength(), LAMPEN = 40;
    for (let i = 0; i < LAMPEN; i++) {
      const u = (i + 0.5) / LAMPEN, q = kurve.getPointAt(u), t = kurve.getTangentAt(u), seite = i % 2 ? 1 : -1, n = V(-t.z, 0, t.x).normalize().multiplyScalar(seite).addScaledVector(t, 0.55 * Math.sin(i * 2.4)).normalize(), tief = q.y > 0.6 ? -0.35 : 0;
      const d = V(n.x, tief, n.z).normalize(), o = new T.Group(); o.quaternion.setFromUnitVectors(V(0, 1, 0), d); o.position.copy(q); o.position.y = Math.max(0.29, q.y); 
      const f = new T.Mesh(new T.CylinderGeometry(0.17, 0.15, 0.42, 14), fass); f.position.y = 0.2; const gl = new T.Mesh(glas, kalt); gl.position.y = 0.4; f.castShadow = gl.castShadow = true; o.add(f, gl); g.add(o); birnen.push(gl);
      const m = o.position.clone().addScaledVector(d, 0.8); lampen.push(m); const li = new T.PointLight(0xffa148, 0, 11, 2); li.position.copy(m).add(V(0, 0.75, 0)); lichter.push(li); sc.add(li);
    }
    const cam = new T.PerspectiveCamera(35, 1, 5, 900), ziel = V(0, 0, 0.4); cam.position.set(0, 74, 64).multiplyScalar(0.98); cam.lookAt(ziel); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    R.setPixelRatio(1); R.setSize(N, N, false); S.nach.stufe = 3; S.nach.linse = false; const sitz = window.__sitz.aktuell && window.__sitz.aktuell(); if (sitz) sitz.group.visible = false;
    const auf = () => { R.shadowMap.needsUpdate = true; for (let i = 0; i < 2; i++) S.nach.zeichne(sc, cam, 1 / 60, [], null); return R.domElement.toDataURL(); };
    R.toneMappingExposure *= 0.17;                  // die Lampe über dem Tisch ist noch fast aus
    const aus = auf(); for (const l of lichter) l.intensity = 95; for (const q of birnen) q.material = heiss; const an = auf();
    const ort = (v) => { const q = v.clone().project(cam); return [(q.x + 1) / 2, (1 - q.y) / 2]; };
    /* die Steine: einzeln, dort wo sie am Ende über dem Loch stehen, ohne alles andere */
    const allein = new T.Scene(); allein.environment = sc.environment; allein.environmentIntensity = sc.environmentIntensity * 0.75; const key = new T.DirectionalLight(0xffd2a0, 2.4); key.position.set(-20, 60, 15); const fuell = new T.HemisphereLight(0xffe0b8, 0x8a4a20, 1.6); allein.add(key, fuell);
    const q = new T.Mesh(S.discGeo, S.steinMat(0)); q.position.y = 0.5; allein.add(q); const M = 320, k2 = cam.clone(), breite = 0.09; const [mx, my] = ort(q.position);
    k2.setViewOffset(1, 1, mx - breite / 2, my - breite / 2, breite, breite); k2.updateProjectionMatrix(); R.toneMappingExposure *= 4.2; R.setSize(M, M, false); R.setClearColor(0, 0); const steine = [];
    for (let i = 0; i < S.STEINE.length; i++) { q.material = S.steinMat(i); R.setRenderTarget(null); R.clear(); R.render(allein, k2); steine.push(R.domElement.toDataURL()); }
    return { aus, an, steine, lage: { lampen: lampen.map(ort), loch: [mx, my], stein: breite, start: ort(V(0, 0.5, 24)), stifte: [...Array(8)].map((_, k) => ort(stift(k))) } };
  }, N);
  fs.mkdirSync(AUS, { recursive: true }); const w = (n, d) => fs.writeFileSync(path.join(AUS, n + '.png'), Buffer.from(d.split(',')[1], 'base64'));
  w('aus', bild.aus); w('an', bild.an); bild.steine.forEach((d, i) => w('stein' + i, d)); fs.writeFileSync(path.join(AUS, 'lampen.json'), JSON.stringify(bild.lage));
  await b.close(); process.exit();
})().catch((e) => { console.error(e); process.exit(1); });
