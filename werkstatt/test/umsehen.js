// Jeder Zug beginnt mit Umsehen; geschnipst wird erst nach dem Umschalten. Mit echten Wischern und dem echten Umschalter, dazu Hinweise,
// ausgeblendete Knöpfe und das Tutorial. Am Tisch: tisch.js, geteilt.js. Aufruf: node werkstatt/test/umsehen.js, PW = Pfad zu playwright, BILDER = Ordner.
const { chromium } = require(process.env.PW || '/opt/node-tools/node_modules/playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../..'), TYP = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FEHLER', n, c ? '' : x); };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYP[path.extname(f)] || 'text/plain' }); r.end(fs.readFileSync(f)); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const seite = async () => {
    const c = await b.newContext({ viewport: { width: 360, height: 622 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await c.newPage(); p.fehler = []; p.on('pageerror', (e) => p.fehler.push(e.message));
    await p.addInitScript(() => { window.__CROK_TEST = window.__CROK_MENU = true; window.__CROK_BROKERS = ['ws://localhost:1']; });
    await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.__crok && window.__szene && window.__sitz && window.__tisch, null, { timeout: 50000 });
    await p.evaluate(() => {
      const k = window.__crok, $ = (i) => document.getElementById(i); let uhr = performance.now(); window.gelesen = [];
      window.lauf = async (s, bis) => { for (let i = 0; i < s * 60 && !(bis && bis()); i++) { k.tick(1 / 60); uhr += 16.7; window.__sitz.schritt(uhr); if ($('pass').classList.contains('open')) $('passGo').click(); const t = $('toast').textContent; if (t && window.gelesen[window.gelesen.length - 1] !== t) window.gelesen.push(t); if (i % 60 === 0) await new Promise((r) => setTimeout(r)); } };
      window.meins = () => k.G.phase === 'aim' && k.G.aimDisc && !(k.M() && k.M().ki && k.M().turn !== k.seat());
      window.wisch = () => { const gl = $('gl'), d = k.discPx(), m = k.toScreen(0, 0, 0), l = Math.hypot(m.x - d.x, m.y - d.y), ux = (m.x - d.x) / l, uy = (m.y - d.y) / l, t0 = performance.now(), ev = (t, s, dt) => { const e = new PointerEvent(t, { pointerId: 9, isPrimary: true, clientX: d.x + ux * s, clientY: d.y + uy * s, bubbles: true, pointerType: 'touch' }); Object.defineProperty(e, 'timeStamp', { value: t0 + dt }); gl.dispatchEvent(e); }; ev('pointerdown', -45, 0); for (let j = 1; j <= 8; j++) ev('pointermove', -45 + j * 15, j * 16); ev('pointerup', 75, 133); return k.G.phase === 'moving'; };
      window.schieb = () => { const gl = $('gl'), d = k.discPx(), ev = (t, x) => gl.dispatchEvent(new PointerEvent(t, { pointerId: 9, isPrimary: true, clientX: d.x + x, clientY: d.y, bubbles: true, pointerType: 'touch' })); ev('pointerdown', 0); for (let j = 1; j <= 10; j++) ev('pointermove', j * 5); ev('pointerup', 50); };
    });
    return p;
  };
  const bild = async (p, n) => { if (process.env.BILDER) { await p.evaluate(() => window.__crok.render()); await p.waitForTimeout(400); await p.screenshot({ path: path.join(process.env.BILDER, n + '.png') }); } };
  await Promise.all([...[['Üben', 'startSolo'], ['Im Wechsel', 'startLocal'], ['Gegen Computer', 'startKi']].map(async ([name, start]) => {
    const p = await seite(), z = []; await p.evaluate((s) => window.__crok[s](), start);
    for (let n = 0; n < 3; n++) {
      const a = await p.evaluate(async () => { await window.lauf(25, window.meins); return { modus: window.__crok.G.mode, gedrueckt: document.getElementById('modeBtn').getAttribute('aria-pressed'), zuFrueh: window.wisch() }; });
      if (!n) { await p.evaluate(() => window.lauf(7)); await bild(p, start); }
      await p.click('#modeBtn'); z.push({ ...a, schuss: await p.evaluate(async () => { const r = window.wisch(); await window.lauf(25, () => window.__crok.G.phase !== 'moving'); return r; }) });
    }
    ok(name + ': jeder Zug beginnt mit Umsehen', z.every((a) => a.modus === 'view' && a.gedrueckt === 'true'), JSON.stringify(z)); ok(name + ': Wischen beim Umsehen schießt nicht', z.every((a) => !a.zuFrueh), JSON.stringify(z)); ok(name + ': nach dem Umschalten geht der Schuss', z.every((a) => a.schuss), JSON.stringify(z));
    const t = await p.evaluate(() => window.gelesen); ok(name + ': Hinweis zum Umschalten', t.some((x) => /unten links umschalten/.test(x)), JSON.stringify(t)); console.log('    ' + name + ': ' + JSON.stringify(t));
    ok(name + ': keine Skriptfehler', !p.fehler.length, p.fehler.join());
  }), (async () => {
    const p = await seite(); await p.evaluate(async () => { window.__crok.startSolo(); await window.lauf(5, window.meins); document.getElementById('btnBare').click(); });
    const r = await p.evaluate(async () => { const z = []; for (let n = 0; n < 2; n++) { await window.lauf(25, window.meins); z.push(window.__crok.G.mode, window.wisch()); await window.lauf(25, () => window.__crok.G.phase !== 'moving'); } document.getElementById('bareBack').click(); await window.lauf(25, window.meins); z.push(window.__crok.G.mode); return z; });
    ok('Knöpfe ausgeblendet: der Finger schnipst, danach wieder Umsehen', r.join() === 'flick,true,flick,true,view', r.join());
  })(), (async () => {
    const p = await seite(), titel = () => p.evaluate(() => document.getElementById('tutStep').textContent), z = []; await p.evaluate(async () => { window.__crok.startTutorial(); await window.lauf(5, window.meins); });
    z.push(await titel()); await bild(p, 'tutorial1'); const schuss = async () => { await p.click('#modeBtn'); await p.evaluate(async () => { window.wisch(); await window.lauf(25, () => window.__crok.G.phase !== 'moving'); await window.lauf(25, window.meins); }); };
    await schuss(); z.push(await titel()); await bild(p, 'tutorial2'); for (let n = 0; n < 4 && /2 von/.test(await titel()); n++) await schuss();
    z.push(await titel()); await bild(p, 'tutorial3'); await p.evaluate(async () => { window.schieb(); await window.lauf(1); }); z.push(await p.evaluate(() => document.getElementById('tutText').textContent)); await p.click('#modeBtn'); await p.evaluate(() => window.lauf(1)); z.push(await titel());
    const nichtUm = await p.evaluate(() => window.__crok.G.mode); await p.evaluate(async () => { window.wisch(); await window.lauf(25, () => window.__crok.G.phase !== 'moving'); await window.lauf(25, window.meins); }); for (let n = 0; n < 4 && await p.evaluate(() => !document.getElementById('tut').hidden); n++) await schuss();
    ok('Tutorial von vorn bis hinten', /1 von/.test(z[0]) && /2 von/.test(z[1]) && /3 von/.test(z[2]) && /^Gut\./.test(z[3]) && /4 von/.test(z[4]) && nichtUm === 'flick' && await p.evaluate(() => document.getElementById('tut').hidden), JSON.stringify([z, nichtUm])); ok('Tutorial: keine Skriptfehler', !p.fehler.length, p.fehler.join());
  })()]);
  await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
