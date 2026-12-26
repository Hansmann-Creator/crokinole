// Zoom mit zwei Fingern: geht gemächlich, setzt weich ein, läuft weich aus, schwingt nicht über. Alle Ansichten.
// Aufruf: node werkstatt/test/zoom.js [Ordner eines anderen Standes zum Vergleich, dann nur Messwerte], PW = Pfad zu playwright.
const { chromium } = require(process.env.PW || '/opt/node-tools/node_modules/playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(process.argv[2] || path.resolve(__dirname, '../..')), nur = !!process.argv[2], TYP = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
let bad = 0; const ok = (n, c, x = '') => { if (nur) return; if (!c) bad++; console.log(c ? 'ok  ' : 'FEHLER', n, c ? '' : x); };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYP[path.extname(f)] || 'text/plain' }); r.end(fs.readFileSync(f)); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  await Promise.all([['Sitz', 'startSolo'], ['Am Tisch', 'startLocal', true], ['Geteilt', 'startLocal', true, true]].map(async ([name, start, ...arg]) => {
    const c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }), p = await c.newPage(), fehler = []; p.on('pageerror', (e) => fehler.push(e.message));
    await p.addInitScript(() => { window.__CROK_TEST = window.__CROK_MENU = true; window.__CROK_BROKERS = ['ws://localhost:1']; });
    await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.__crok && window.__szene && window.__sitz && window.__tisch, null, { timeout: 50000 });
    const r = await p.evaluate(([start, arg]) => {
      const k = window.__crok, gl = document.getElementById('gl'), cs = k.cs, spur = [], tick = (n) => { for (let i = 0; i < n; i++) { k.tick(1 / 60); spur.push(cs.fw); } };
      k[start](...arg); tick(150); k.setMode('view'); tick(30);
      const y = 600, ev = (t, id, x, erst) => gl.dispatchEvent(new PointerEvent(t, { pointerId: id, isPrimary: erst, clientX: x, clientY: y, bubbles: true, pointerType: 'touch' }));
      const griff = (von, bis, n) => { ev('pointerdown', 11, 195 - von / 2, true); ev('pointerdown', 12, 195 + von / 2, false); for (let i = 1; i <= n; i++) { const d = von + (bis - von) * i / n; ev('pointermove', 11, 195 - d / 2, true); ev('pointermove', 12, 195 + d / 2, false); tick(1); } ev('pointerup', 11, 195, true); ev('pointerup', 12, 195, false); };
      const werte = () => { const v = spur.slice(1).map((x, i) => (x - spur[i]) * 60), a = v.slice(1).map((x, i) => Math.abs(x - v[i]) * 60); return { tempo: Math.max(...v.map(Math.abs)), ruck: Math.max(...a) }; };
      const f0 = cs.fw; spur.length = 0; spur.push(f0); griff(100, 200, 18); const los = cs.fw; tick(90); const rein = { von: f0, beimLoslassen: los, am: cs.fw, ziel: cs.fwT, hoechst: Math.max(...spur), ...werte() };
      griff(100, 300, 24); tick(90); griff(100, 300, 24); tick(90); const ganz = cs.fw;
      for (let i = 0; i < 4; i++) { griff(300, 90, 20); tick(60); } const raus = { fw: cs.fw, el: cs.el, elT: cs.elT };
      document.getElementById('btnView').click(); tick(120); return { rein, ganz, raus, heim: Math.abs(cs.fw - f0) };
    }, [start, arg]);
    console.log('    ' + name + ': ' + JSON.stringify(r, (q, x) => (typeof x === 'number' ? +x.toFixed(3) : x)));
    const z = r.rein; ok(name + ': Fingerabstand verdoppelt zoomt spürbar, aber nicht zu weit', z.am - z.von > 0.3 && z.am - z.von < 0.5, z.am - z.von); ok(name + ': läuft nach dem Loslassen aus', z.ziel - z.beimLoslassen > 0.05 && Math.abs(z.am - z.ziel) < 0.002); ok(name + ': schwingt nicht über', z.hoechst <= z.ziel + 0.001);
    ok(name + ': setzt weich ein', z.ruck < 25, z.ruck); ok(name + ': ganz hinein und ganz heraus geht', r.ganz > 0.98 && r.raus.fw < 0.02 && Math.abs(r.raus.el - r.raus.elT) < 0.005, JSON.stringify(r)); ok(name + ': Blick zurück', r.heim < 0.002, r.heim); ok(name + ': keine Skriptfehler', !fehler.length, fehler.join()); await c.close();
  }));
  await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
