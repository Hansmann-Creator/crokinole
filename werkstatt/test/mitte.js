// Jeder Stein beginnt in der Mitte der Abschusslinie, auch wenn der vorige verschoben wurde: alle Modi an einem Gerät. Zwei Geräte prüft gleich.js.
// Aufruf: node werkstatt/test/mitte.js, PW = Pfad zu playwright.
const { chromium } = require(process.env.PW || '/opt/node-tools/node_modules/playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../..'), TYP = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FEHLER', n, c ? '' : x); };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYP[path.extname(f)] || 'text/plain' }); r.end(fs.readFileSync(f)); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  await Promise.all([['Üben', 'startSolo'], ['Im Wechsel', 'startLocal'], ['Am Tisch', 'startLocal', true], ['Geteilt', 'startLocal', true, true], ['Gegen Computer', 'startKi']].map(async ([name, start, ...arg]) => {
    const c = await b.newContext({ viewport: { width: 300, height: 600 }, hasTouch: true, isMobile: true }), p = await c.newPage(), fehler = []; p.on('pageerror', (e) => fehler.push(e.message));
    await p.addInitScript(() => { window.__CROK_TEST = window.__CROK_MENU = true; window.__CROK_BROKERS = ['ws://localhost:1']; });
    await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.__crok && window.__szene && window.__sitz && window.__tisch, null, { timeout: 50000 });
    const r = await p.evaluate(async ([start, arg]) => {
      const k = window.__crok, neben = [], verschoben = [], seiten = []; let stein = null, t = performance.now();
      const lauf = async (n, bis) => { for (let i = 0; i < n && !(bis && bis()); i++) { k.tick(1 / 60); t += 16.7; window.__sitz.schritt(t); if (document.getElementById('pass').classList.contains('open')) document.getElementById('passGo').click(); if (i % 60 === 0) await new Promise((r) => setTimeout(r, 0)); const d = k.G.aimDisc; if (d && d !== stein) { stein = d; seiten.push(d.owner); neben.push(Math.abs(d.phi - k.K.freePhi(k.world(), d.owner, 0, d))); } } };
      k[start](...arg);
      for (let n = 0; n < 5; n++) {
        await lauf(1500, () => k.G.phase === 'aim' && k.G.aimDisc && !(k.M() && k.M().ki && k.M().turn !== k.seat())); const d = k.G.aimDisc; if (!d || k.G.phase !== 'aim') break;
        const phi = (n % 2 ? -1 : 1) * 0.5, q = k.K.shotPos(d.owner, phi); d.phi = phi; d.x = q.x; d.z = q.z; verschoben.push(phi);
        const l = Math.hypot(d.x, d.z); k.launch(d, -d.x / l * 90, -d.z / l * 90, 0); await lauf(1500, () => k.G.phase !== 'moving');
      }
      await lauf(200); return { neben, verschoben, seiten };
    }, [start, arg]);
    ok(name + ': jeder Stein beginnt in der Mitte', r.verschoben.length === 5 && r.neben.length >= 6 && r.neben.every((x) => x < 1e-6), JSON.stringify(r)); console.log('    ' + name + ': ' + r.neben.length + ' Steine, Seiten ' + r.seiten.join('')); ok(name + ': keine Skriptfehler', !fehler.length, fehler.join()); await c.close();
  }));
  await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
