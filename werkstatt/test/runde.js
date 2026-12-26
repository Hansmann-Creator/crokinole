// Das Ende einer Runde bestätigen beide, dann erst geht es weiter. Zwei Geräte über einen Vermittler: warten, bereit, Neuladen auf beiden Seiten,
// Verbindung weg, schlafendes erstes Gerät, Revanche, älterer Stand gegenüber (ALT = dessen Ordner). BILD = Vorsatz für Bilder. Braucht werkstatt/vendor.
const { chromium } = require(process.env.PW || '/opt/node-tools/node_modules/playwright'), http = require('http'), fs = require('fs'), path = require('path');
const hier = path.resolve(__dirname, '../..'), TYP = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FEHLER', n, c ? '' : JSON.stringify(x)); };
const server = (root) => http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYP[path.extname(f)] || 'text/plain' }); r.end(fs.readFileSync(f)); });
const { WebSocketServer, createWebSocketStream } = require('../vendor/node_modules/ws'), aedes = require('../vendor/node_modules/aedes')(), br = http.createServer();
new WebSocketServer({ server: br }).on('connection', (s) => aedes.handle(createWebSocketStream(s)));
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-timer-throttling'] }), fehler = [];
  await new Promise((r) => br.listen(0, r)); let raum = 0;
  const bereit = (p) => p.waitForFunction(() => window.__szene && window.__sitz && window.__crok, null, { timeout: 60000 }).then(() => p.evaluate(() => { setInterval(() => window.__crok.tick(0.05), 25); }));
  const partie = async (ordner) => {
    const code = 'runde' + String.fromCharCode(97 + raum++), S = [];
    for (const [i, o] of ordner.entries()) {
      const srv = server(o); await new Promise((r) => srv.listen(0, r)); const c = await b.newContext({ viewport: { width: 360, height: 622 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', (e) => fehler.push(e.message));
      await p.addInitScript(([port, n]) => { window.__CROK_TEST = window.__CROK_MENU = true; window.__CROK_BROKERS = ['ws://localhost:' + port]; window.__CROK_STUN = []; if (!localStorage.getItem('crokinole.settings.v5')) localStorage.setItem('crokinole.settings.v5', JSON.stringify({ ver: 6, name: n, nameGefragt: true, katze: 0 })); }, [br.address().port, ['Thomas', 'Maximiliane'][i]]);
      await p.goto(`http://localhost:${srv.address().port}/#spiel-${code}`); await bereit(p); S.push(p);
    }
    await wart(S, (z) => z.every((q) => q.da && q.g === 'aim')); const z = await lage(S); return z[0].seat === 0 ? S : [S[1], S[0]];      // zuerst, wer auf Platz 0 sitzt
  };
  const lage = (S) => Promise.all(S.map((p) => p.evaluate(() => { const k = window.__crok, m = k.M(), t = (i) => { const e = document.getElementById(i); return e && !e.hidden ? e.textContent.trim() : ''; }; return { da: !!m && !!k.net.opp, seat: k.seat(), g: k.G.phase, v: m && m.v, ph: m && m.phase, rd: m && m.round, auf: document.getElementById('round').classList.contains('open'), knopf: t('roundGo'), zu: document.getElementById('roundGo').disabled, satz: t('roundWart'), menue: t('roundMenu') }; })));
  const wart = async (S, f, sek = 20) => { let z; for (let i = 0; i < sek * 10; i++) { z = await lage(S); if (f(z)) return true; await new Promise((r) => setTimeout(r, 100)); } console.log('  zuletzt', JSON.stringify(z)); return false; };
  const ruhe = (n) => new Promise((r) => setTimeout(r, n)), tipp = (p) => p.evaluate(() => document.getElementById('roundGo').click()), bild = async (p, n) => { if (!process.env.BILD) return; await p.evaluate(() => { for (let i = 0; i < 3; i++) window.__crok.render(); }); await p.screenshot({ path: process.env.BILD + n + '.png' }); };
  const ende = async (S, runde) => {           // der letzte Stein der Runde, wirklich geschossen
    await wart(S, (z) => z.every((q) => q.g === 'aim') && z[0].v === z[1].v);
    for (const p of S) await p.evaluate((r) => { const m = window.__crok.M(); m.left = [0, 0]; m.left[m.turn] = 1; if (r) { m.round = r; m.pts = [0, 6]; } }, runde);
    for (const p of S) await p.evaluate(() => { const k = window.__crok, d = k.G.aimDisc; if (d && d.owner === k.seat()) { const l = Math.hypot(d.x, d.z); k.launch(d, -d.x / l * 62, -d.z / l * 62, 0); } });
    return wart(S, (z) => z.every((q) => q.auf) && z[0].v === z[1].v);
  };
  const spielt = (S, v) => wart(S, (z) => z.every((q) => q.ph === 'play' && !q.auf && q.g === 'aim') && z[0].v === z[1].v && (!v || z[0].v === v));

  let S = await partie([hier, hier]), z;
  for (const [n, i] of [['erst Platz 0, dann Platz 1', 0], ['erst Platz 1, dann Platz 0', 1]]) {
    ok('Runde endet auf beiden', await ende(S)); const v = (await lage(S))[0].v; await tipp(S[i]); await wart(S, (q) => /bereit/.test(q[1 - i].satz), 5); await ruhe(2500); z = await lage(S);
    ok(n + ': einer allein geht nicht weiter', z.every((q) => q.auf && q.ph === 'roundEnd') && z[i].zu && /^Warte auf /.test(z[i].knopf) && !z[1 - i].zu && / ist bereit$/.test(z[1 - i].satz), z);
    if (!i) { await bild(S[0], 'wartet'); await bild(S[1], 'bereit'); }
    await tipp(S[1 - i]); ok(n + ': mit beiden geht es weiter', await spielt(S, v + 1));
  }
  ok('Runde endet', await ende(S)); await tipp(S[0]); await wart(S, (q) => /bereit/.test(q[1].satz), 5);
  await S[1].reload(); await bereit(S[1]); ok('neu geladen: das Ergebnis ist wieder da, der andere wartet weiter', await wart(S, (q) => q[1].auf && !q[1].zu && q[0].auf && q[0].zu && /bereit/.test(q[1].satz)));
  await tipp(S[1]); ok('und nach der Bestätigung geht es weiter', await spielt(S));
  ok('Runde endet', await ende(S)); await tipp(S[0]); await wart(S, (q) => /bereit/.test(q[1].satz), 5);
  await S[0].reload(); await bereit(S[0]); ok('wer schon bestätigt hatte und neu lädt, wird noch einmal gefragt', await wart(S, (q) => q[0].auf && !q[0].zu && q[1].auf && !q[1].zu && !/bereit/.test(q[1].satz)));
  await tipp(S[1]); await tipp(S[0]); ok('dann geht es weiter', await spielt(S));
  ok('Partie endet', await ende(S, 4)); z = await lage(S); ok('Revanche steht zur Wahl', z.every((q) => q.ph === 'matchEnd' && q.knopf === 'Revanche' && q.menue), z);
  await tipp(S[1]); await ruhe(1500); ok('Revanche: einer allein beginnt nicht', (await lage(S)).every((q) => q.ph === 'matchEnd')); await tipp(S[0]); ok('Revanche beginnt mit beiden', await spielt(S) && (await lage(S))[0].rd === 1);
  ok('Runde endet', await ende(S)); await S[0].evaluate(() => { window.__crok.net.beide = () => {}; }); await tipp(S[0]); await tipp(S[1]); ok('schläft das erste Gerät, macht das zweite weiter', await wart(S, (q) => q[1].ph === 'play', 6));
  await S[0].context().close(); await S[1].context().close();
  S = await partie([hier, hier]); ok('Runde endet', await ende(S)); await tipp(S[0]); await S[1].context().close();
  ok('Verbindung weg: das steht da, und es gibt einen Ausgang', await wart([S[0]], (q) => / nicht verbunden/.test(q[0].satz) && !!q[0].menue)); await bild(S[0], 'weg'); await S[0].context().close();
  if (process.env.ALT) for (const wer of [0, 1]) { S = await partie([hier, process.env.ALT]); const neu = await Promise.all(S.map((p) => p.evaluate(() => !!document.getElementById('roundWart')))); ok('Runde endet mit älterem Stand gegenüber', await ende(S)); await tipp(S[neu.indexOf(!wer)]); ok((wer ? 'älterer' : 'neuer') + ' Stand tippt: es geht weiter wie früher', await spielt(S)); for (const p of S) await p.context().close(); }
  ok('keine Skriptfehler', !fehler.length, fehler); console.log(bad ? 'FEHLER ' + bad : 'alles ok'); await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
