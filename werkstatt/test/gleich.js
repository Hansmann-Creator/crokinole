// Wie gleichzeitig spielen zwei Handys? Zwei Seiten über einen Vermittler mit künstlicher Verzögerung, in Echtzeit, mit echten Wischen.
// Gemessen wird bei jedem Schuss: Wann läuft der Stein hier und dort los, wann liegt alles still, wann ist der andere dran, liegen die Steine gleich.
// Aufruf: node werkstatt/test/gleich.js [Schüsse]. Umgebung: WEG = Verzögerung je Richtung in ms, ZITTERN = zufälliger Zuschlag in ms, DROP = Anteil
// verlorener Nachrichten, DIREKT = Verzögerung der direkten Leitung in ms (ohne Angabe: keine direkte Leitung), ABRISS=1 = sie reißt mitten in der
// Partie ab, UHR = Uhr des zweiten Handys geht so viele ms vor, ALT = Ordner mit einem älteren Stand für das zweite Handy, BEIDE = für beide, BILD = ms je Bild auf dem zweiten, HANDSCHLAG=1 = statt der Schüsse der High Five, LAUT=1 = alle Einzelwerte.
const { chromium } = require(process.env.PW || '/opt/node-tools/node_modules/playwright'), http = require('http'), fs = require('fs'), path = require('path');
const E = process.env, WEG = +E.WEG || 0, ZIT = +E.ZITTERN || 0, DROP = +E.DROP || 0, N = +process.argv[2] || 6, hier = path.resolve(__dirname, '../..'), TYP = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.woff2': 'font/woff2' };
const ordner = [E.BEIDE || hier, E.BEIDE || E.ALT || hier], warte = (n) => new Promise((r) => setTimeout(r, n));
const server = (root) => http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYP[path.extname(f)] || 'text/plain' }); r.end(fs.readFileSync(f)); });
const { WebSocketServer, createWebSocketStream } = require('../vendor/node_modules/ws'), aedes = require('../vendor/node_modules/aedes')();
const br = http.createServer(), wss = new WebSocketServer({ server: br });
wss.on('connection', (s) => {                  // die Reihenfolge bleibt, wie bei einer echten Leitung
  let frei = 0; const send = s.send.bind(s), schlange = [], raus = () => { while (schlange.length && schlange[0][0] <= Date.now()) { const [, b, o] = schlange.shift(); if (s.readyState === 1) send(b, o, () => {}); } };
  s.send = (d, o, cb) => { if (typeof o === 'function') { cb = o; o = undefined; } const jetzt = Date.now(), an = frei = Math.max(frei, jetzt + WEG + Math.random() * ZIT), b = Buffer.from(d); schlange.push([an, b, o]); setTimeout(raus, an - jetzt + 1); if (cb) cb(); };
  aedes.handle(createWebSocketStream(s));
});
if (DROP) aedes.authorizeForward = (c, p) => (Math.random() < DROP ? null : p);
const mitte = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? Math.round(s[Math.floor(s.length / 2)]) : NaN; }, groesst = (a) => Math.round(Math.max(...a));
(async () => {
  let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FEHLER', n, c ? '' : x); };
  const srv = ordner.map(server); for (const s of [...srv, br]) await new Promise((r) => s.listen(0, r));
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-features=WebRtcHideLocalIpsWithMdns', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] }), fehler = [];
  const seite = async (i) => {
    const c = await b.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', (e) => fehler.push(i + ': ' + e.message));
    await p.addInitScript(([port, direkt, uhr, bild]) => {
      window.__CROK_TEST = window.__CROK_MENU = true; window.__CROK_BROKERS = ['ws://localhost:' + port]; window.__CROK_STUN = []; window.__BILD = bild;
      if (uhr) { const D = Date.now.bind(Date); Date.now = () => D() + uhr; }
      if (direkt === null) delete window.RTCPeerConnection;
      else { const P = RTCDataChannel.prototype, s = P.send; P.send = function (x) { if (!window.__tot) setTimeout(() => { try { s.call(this, x); } catch (e) { /* zu */ } }, direkt); }; }
    }, [br.address().port, E.DIREKT === undefined ? null : +E.DIREKT, i ? +E.UHR || 0 : 0, i ? +E.BILD || 16 : 16]);
    await p.goto('http://localhost:' + srv[i].address().port + '/#spiel-abcdef'); await p.waitForFunction(() => window.__szene && window.__sitz && window.__crok, null, { timeout: 60000 });
    await p.evaluate(() => {                   // die Uhr des Spiels läuft in Echtzeit, gezeichnet wird nicht
      const k = window.__crok, jetzt = () => performance.timeOrigin + performance.now(), L = window.__log = []; let last = performance.now(), phase = '', v = -1, stein = null;
      const lauf = () => {
        const n = performance.now(), roh = (n - last) / 1000; last = n;  { const q = window.__bild = window.__bild || [0, 0, 0]; q[0]++; q[1] = Math.max(q[1], Math.round(roh * 1000)); if (roh > 0.1) q[2]++; }
        k.tick(Math.min(0.05, roh), Math.min(0.16, roh)); window.__sitz.schritt(n);
        const g = k.G.phase, m = k.M(); if (g !== phase) { L.push({ e: g, t: jetzt(), v: m ? m.v : -1 }); phase = g; }
        if (m && m.v !== v) { v = m.v; L.push({ e: 'stand', t: jetzt(), v }); }
        const d = k.G.aimDisc; if (d !== stein) { stein = d; if (d) L.push({ e: 'stein', t: jetzt(), v: m ? m.v : -1, neben: Math.abs(d.phi - k.K.freePhi(k.world(), d.owner, 0, d)) }); }
      };
      setInterval(lauf, window.__BILD);
    });
    return p;
  };
  const S = [await seite(0), await seite(1)], drin = () => Promise.all(S.map((p) => p.evaluate(() => !!(window.__crok.M() && window.__crok.net.opp && window.__crok.G.aimDisc))));
  for (let i = 0; i < 150 && !(await drin()).every(Boolean); i++) { if (i === 25) for (const p of S) await p.evaluate(() => { if (!window.__crok.M() && !window.__crok.net.on) document.getElementById('mOnline').click(); }); await warte(200); }
  ok('Partie steht', (await drin()).every(Boolean)); await warte(3500);
  const direkt = () => Promise.all(S.map((p) => p.evaluate(() => { const r = window.__crok.net.room, q = r.peers()[0]; return r.leitung && q ? r.leitung(q.peer) : null; })));
  console.log('Leitung', JSON.stringify(await direkt()));
  if (E.DIREKT !== undefined && !DROP && !E.ALT && !E.BEIDE) ok('direkte Leitung steht', (await direkt()).every((l) => l && l.direkt));
  if (E.HANDSCHLAG) {                          // High Five: abwechselnd bietet einer an, der andere nimmt an; am Ende drücken beide zugleich
    const ab = [], knall = (p) => p.evaluate(() => window.__knall), five = (p) => p.evaluate(() => { document.getElementById('btnEmo').click(); const q = [...document.querySelectorAll('#emoBar button')].find((x) => x.textContent === '✋'); if (!document.getElementById('emoBar').hidden) q.click(); });
    for (const p of S) await p.evaluate(() => { window.__knall = []; window.__crok.snd.klatsch = () => window.__knall.push(performance.timeOrigin + performance.now()); });
    for (let n = 0; n < N; n++) {
      const A = S[n % 2], B = S[1 - n % 2]; if (n === N - 1) await Promise.all(S.map(five)); else { await five(A); for (let k = 0; k < 30 && !(await B.evaluate(() => window.__schlag.offen())); k++) await warte(50); await five(B); }
      await warte(3300); const k = await Promise.all(S.map(knall)); ok('Handschlag ' + (n + 1) + ' auf beiden', k[0].length === n + 1 && k[1].length === n + 1, JSON.stringify(k.map((q) => q.length))); ab.push(Math.round(Math.abs(k[0][n] - k[1][n])));
    }
    console.log(`Weg ${WEG}+${ZIT} ms: Abstand der beiden Handschläge in ms`, ab.join(' ')); ok('keine Skriptfehler', !fehler.length, fehler.join('; ')); await b.close(); process.exit(bad ? 1 : 0);
  }
  const los = [], still = [], dran = [], abw = [], zieh = [], lauf = [];
  for (let n = 0; n < N; n++) {
    const sitz = await Promise.all(S.map((p) => p.evaluate(() => [window.__crok.seat(), window.__crok.M().turn, window.__crok.M().v]))), i = sitz[0][0] === sitz[0][1] ? 0 : 1, A = S[i], B = S[1 - i], v = sitz[i][2];
    if (E.ABRISS && n === Math.floor(N / 2)) for (const p of S) await p.evaluate(() => { window.__tot = true; });
    await warte(900);
    // Verschieben: der Stein wandert eine halbe Sekunde lang; wie weit hinkt er drüben hinterher?
    const spur = (p) => p.evaluate(() => new Promise((r) => { const s = [], t = setInterval(() => { const d = window.__crok.G.aimDisc; if (d) s.push([performance.timeOrigin + performance.now(), d.phi]); if (s.length > 130) { clearInterval(t); r(s); } }, 10); }));
    const [sa, sb] = await Promise.all([spur(A), spur(B), A.evaluate((r) => new Promise((f) => { const k = window.__crok; k.setMode('view'); const gl = document.getElementById('gl'), p0 = k.discPx(), ev = (t, x, y) => gl.dispatchEvent(new PointerEvent(t, { pointerId: 5, isPrimary: true, clientX: x, clientY: y, bubbles: true, pointerType: 'touch' })); let j = 0; ev('pointerdown', p0.x, p0.y); const t = setInterval(() => { j++; ev('pointermove', p0.x + r * j * 1.6, p0.y); if (j >= 30) { clearInterval(t); ev('pointerup', p0.x + r * j * 1.6, p0.y); k.setMode('flick'); f(); } }, 16); }), n % 4 < 2 ? 1 : -1)]);
    { const a0 = sa[0][1], a1 = sa[sa.length - 1][1], halb = (s) => { const h = (a0 + a1) / 2, q = s.find((e) => (a1 > a0 ? e[1] >= h : e[1] <= h)); return q ? q[0] : NaN; }; if (Math.abs(a1 - a0) > 0.05) zieh.push(halb(sb) - halb(sa)); }
    await warte(500);
    // Ein Wisch von etwa 0,2 Sekunden durch den Stein zur Mitte
    await A.evaluate((stark) => new Promise((f) => { const k = window.__crok, gl = document.getElementById('gl'), p = k.discPx(), m = k.toScreen(0, 0, 0), l = Math.hypot(m.x - p.x, m.y - p.y), ux = (m.x - p.x) / l, uy = (m.y - p.y) / l, ev = (t, s, ts) => { const e = new PointerEvent(t, { pointerId: 9, isPrimary: true, clientX: p.x + ux * s, clientY: p.y + uy * s, bubbles: true, pointerType: 'touch' }); Object.defineProperty(e, 'timeStamp', { value: ts }); gl.dispatchEvent(e); }; const t0 = performance.now(); let j = 0; ev('pointerdown', -55, t0); const t = setInterval(() => { j++; const u = j / 13, s = -55 + 150 * u * u * stark; ev('pointermove', s, t0 + j * 16); if (j >= 14) { clearInterval(t); ev('pointerup', s, t0 + j * 16 + 5); f(); } }, 16); }), 0.8 + 0.12 * (n % 3));
    const fertig = (p) => p.evaluate((v) => window.__crok.M().v > v && window.__crok.G.phase !== 'moving', v); let da = false;
    for (let k = 0; k < 120 && !da; k++) { await warte(100); da = await fertig(A) && await fertig(B); }
    if (!da) { ok('Schuss ' + (n + 1) + ' kommt auf beiden an', false, JSON.stringify(await Promise.all(S.map((p) => p.evaluate(() => [window.__crok.G.phase, window.__crok.M().v]))))); break; }
    await warte(1800);
    if (await A.evaluate(() => window.__crok.M().phase !== 'play')) { for (const p of S) await p.evaluate(() => document.getElementById('roundGo').click()); await warte(1500); }
    const [la, lb] = await Promise.all([A, B].map((p) => p.evaluate(() => window.__log.slice()))), t = (l, e, w) => { const q = l.filter((x) => x.e === e && x.v === w).pop(); return q ? q.t : NaN; };
    los.push(t(lb, 'moving', v) - t(la, 'moving', v)); const ruhe = (l) => { const m = t(l, 'moving', v), q = l.find((x) => x.e === 'wait' && x.t > m); return q ? q.t : NaN; };
    still.push(ruhe(lb) - ruhe(la)); lauf.push(ruhe(la) - t(la, 'moving', v)); dran.push(t(lb, 'stein', v + 1) - ruhe(la));
    const bretter = await Promise.all(S.map((p) => p.evaluate(() => JSON.stringify([window.__crok.packState().discs, window.__crok.M().tw, window.__crok.M().pts, window.__crok.M().turn])))); if (bretter[0] !== bretter[1]) ok('Brett nach Schuss ' + (n + 1) + ' gleich', false, bretter.join(' / '));
    abw.push(await B.evaluate(() => window.__crok.net.dev));
  }
  const zahl = (a) => { const g = a.filter(Number.isFinite); return mitte(g) + ' ms (höchstens ' + groesst(g) + ')'; };
  console.log(`Weg ${WEG}+${ZIT} ms, Verlust ${DROP}, direkt ${E.DIREKT ?? 'nein'}; ${los.length} Schüsse, Laufzeit im Mittel ${mitte(lauf)} ms`);
  console.log('  Stein verschieben, Rückstand:   ' + zahl(zieh)); console.log('  Schuss beginnt drüben später um: ' + zahl(los)); console.log('  Steine liegen drüben später um:  ' + zahl(still)); console.log('  Nächster Stein liegt bereit nach: ' + zahl(dran)); console.log('  größte Abweichung der eigenen Rechnung: ' + Math.max(...abw).toFixed(4) + ' cm');
  const neben = await Promise.all(S.map((p) => p.evaluate(() => Math.max(...window.__log.filter((x) => x.e === 'stein').map((x) => x.neben))))); ok('jeder Stein beginnt auf beiden in der Mitte', neben.every((x) => x < 1e-6), neben.join(' / '));
  ok('alle Schüsse gespielt', los.length === N); ok('keine Skriptfehler', !fehler.length, fehler.join(' | '));
  if (E.LAUT) console.log(JSON.stringify({ zieh, los, still, dran, lauf }, (k, x) => (typeof x === 'number' ? Math.round(x) : x)), JSON.stringify(await Promise.all(S.map((p) => p.evaluate(() => window.__bild)))));
  console.log('Leitung am Ende', JSON.stringify(await direkt()));
  await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
