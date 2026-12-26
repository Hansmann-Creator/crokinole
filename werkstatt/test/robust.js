// Was eine App aushalten muss: Neuladen mitten in der Partie an einem Gerät, verlorener Grafikspeicher, ein Fehler im Bildtakt, kaputte
// Einstellungen, tote Leitung zum Vermittler, sparsames Zeichnen. Aufruf: node werkstatt/test/robust.js [partie|grafik|treiber|optionen|stufen|takt|netz] (ohne Angabe alles).
// PW = Pfad zu playwright. Der Teil netz braucht werkstatt/vendor (siehe README).
const { chromium } = require(process.env.PW || '/opt/node-tools/node_modules/playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../..'), TYP = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FEHLER', n, c ? '' : x); };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYP[path.extname(f)] || 'text/plain' }); r.end(fs.readFileSync(f)); });
const kontext = (b) => b.newContext({ viewport: { width: 300, height: 600 }, hasTouch: true, isMobile: true });
async function seite(c, { test = true, broker = ['ws://localhost:1'], hash = '' } = {}) {
  const p = await c.newPage(); p.fehler = []; p.on('pageerror', (e) => p.fehler.push(e.message));
  await p.addInitScript(([t, br]) => { if (t) window.__CROK_TEST = window.__CROK_MENU = true; window.__CROK_BROKERS = br; }, [test, broker]);
  await p.goto(`http://localhost:${srv.address().port}/${hash}`); await p.waitForFunction(() => window.__szene && window.__sitz && window.__tisch, null, { timeout: 40000 }); return p;
}
const lauf = (p, n) => p.evaluate((n) => { for (let i = 0; i < n; i++) window.__crok.tick(1 / 60); }, n);
const teile = {
  async partie(b) {
    for (const knopf of ['#mLocal', '#mTisch']) {
      const c = await kontext(b); let p = await seite(c); ok(knopf + ': anfangs nichts zum Weiterspielen', await p.evaluate(() => document.getElementById('mResume').hidden));
      await p.evaluate(() => document.getElementById('menu').click()); ok('Tipp neben das Menü lässt es ohne laufendes Spiel offen', await p.evaluate(() => document.getElementById('menu').classList.contains('open')));
      await p.click('#mNeu'); await p.click('#mDa'); await p.click(knopf); await p.click('#mLos'); await lauf(p, 60);
      for (let i = 0; i < 3; i++) { await p.evaluate(() => { const k = window.__crok, d = k.G.aimDisc, l = Math.hypot(d.x, d.z); k.launch(d, -d.x / l * 100, -d.z / l * 100, 0); }); await lauf(p, 700); await p.evaluate(() => { if (document.getElementById('pass').classList.contains('open')) document.getElementById('passGo').click(); }); await lauf(p, 60); }
      const bild = () => p.evaluate(() => { const k = window.__crok, m = k.M(); return JSON.stringify([m.v, m.turn, m.left, m.tw, m.pts, !!m.tisch, k.packState().discs]); });
      const vor = await bild(); await p.close(); p = await seite(c);
      ok('nach dem Neuladen steht „Weiterspielen“ im Menü', await p.evaluate(() => !document.getElementById('mResume').hidden)); await p.click('#mResume'); await lauf(p, 60);
      const nach = await bild(); ok('gleicher Stand, gleiche Steine', vor === nach, vor + nach); ok('es kann geschossen werden', await p.evaluate(() => window.__crok.G.phase === 'aim' && window.__crok.G.aimDisc.owner === window.__crok.M().turn && !document.querySelector('.ov.open')));
      await p.evaluate(() => { const k = window.__crok, m = k.M(); k.world().discs.length = 0; k.G.aimDisc = null; m.tw = [2, 1]; m.left = [0, 0]; m.round = 4; k.finishRound(); k.showRound(); }); await p.evaluate(() => document.getElementById('roundMenu').click());
      ok('beendete Partie wird nicht mehr angeboten', await p.evaluate(() => document.getElementById('mResume').hidden)); ok('keine Skriptfehler', !p.fehler.length, p.fehler.join()); await c.close();
    }
    const c = await kontext(b); await c.addInitScript(() => localStorage.setItem('crokinole.settings.v5', JSON.stringify({ ver: 6, set: 77, sens: 'x', mu: null, e: 80, modus: 'quatsch', fig: 'constructor' })));
    const p = await seite(c); await p.click('#mNeu'); await p.click('#mSolo'); await p.click('#mLos'); await lauf(p, 60); ok('kaputte Einstellungen: Spiel läuft trotzdem', await p.evaluate(() => window.__crok.settings.stein === 0 && window.__crok.settings.sens === 100 && window.__crok.G.phase === 'aim') && !p.fehler.length, p.fehler.join()); await c.close();
  },
  async grafik(b) {
    const c = await kontext(b), p = await seite(c); await p.click('#mNeu'); await p.click('#mSolo'); await p.click('#mLos');
    const hell = () => p.evaluate(async () => { const k = window.__crok; for (let i = 0; i < 45; i++) { k.tick(1 / 60); k.render(); } const gl = document.getElementById('gl').getContext('webgl2'), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, a = new Uint8Array(W * H * 4); k.render(); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, a); let s = 0; for (let i = 0; i < a.length; i += 4) s += a[i] + a[i + 1] + a[i + 2]; return s / W / H / 3; });
    const vor = await hell(); await p.evaluate(async () => { const x = document.getElementById('gl').getContext('webgl2').getExtension('WEBGL_lose_context'); x.loseContext(); await new Promise((r) => setTimeout(r, 300)); x.restoreContext(); await new Promise((r) => setTimeout(r, 500)); });
    const nach = await hell(); ok('Bild nach verlorenem Grafikspeicher wie vorher', vor > 10 && Math.abs(vor - nach) < vor * 0.03, vor.toFixed(1) + ' / ' + nach.toFixed(1)); ok('keine Skriptfehler', !p.fehler.length, p.fehler.join()); await c.close();
  },
  /* Grafiktreiber, die die Tiefe des Bildes nicht herausgeben oder gar kein geglättetes Bild können: Unschärfe muss trotzdem da sein. */
  async treiber(b) {
    for (const [art, tiefe, glatt] of [['', 1, true], ['tiefe', 2, true], ['schwarz', 2, false]]) {
      const c = await kontext(b), p = await seite(c); await p.click('#mNeu'); await p.click('#mDa'); await p.click('#mTeil'); await p.click('#mLos');
      const z = await p.evaluate((art) => { const k = window.__crok, S = window.__szene, gl = S.renderer.getContext(), o = gl.blitFramebuffer.bind(gl);
        gl.blitFramebuffer = (...a) => { if (art === 'tiefe') a[8] &= ~gl.DEPTH_BUFFER_BIT; if (art !== 'schwarz' && a[8]) o(...a); }; S.nach.neu();
        for (let i = 0; i < 10; i++) { k.tick(1 / 60); k.render(); } return { ...S.nach.zustand(), ok: S.nach.ok(), err: gl.getError() }; }, art);
      ok('Treiber ' + (art || 'heil') + ': Unschärfe und Bild sind da', z.ok && z.tiefe === tiefe && z.glatt === glatt && !z.err, JSON.stringify(z)); ok('keine Skriptfehler', !p.fehler.length, p.fehler.join()); await c.close();
    }
  },
  /* Die Auswahl unter „Mehr“, „Grafik“: wirkt sofort, hält die Bildstufen in ihren Grenzen und ist nach dem Neuladen noch da. */
  async optionen(b) {
    const c = await kontext(b); let p = await seite(c); const zu = async () => { await p.click('#mMehr'); await p.click('#mGrafik'); };
    const st = () => p.evaluate(() => { const S = window.__szene; S.pace.neu(); return { st: S.nach.stufe, l: S.nach.linse, g: S.nach.glanz, i: S.pace.stand().i, px: S.renderer.getPixelRatio() }; });
    const zeit = (d, n) => p.evaluate(([d, n]) => { for (let i = 0; i < n; i++) window.__szene.pace.miss(d); }, [d, n]);
    await zu(); const vor = await st(); await p.click('[data-g=schoen]'); await zeit(0.05, 3000); let s = await st(); ok('Schön bleibt auch bei Ruckeln voll', s.i === 0 && s.st === 3 && s.px === vor.px, JSON.stringify(s));
    await p.click('[data-g=fluessig]'); s = await st(); ok('Flüssig: noch mit Unschärfe, ohne Eckenschatten', s.st === 2 && s.i > 0, JSON.stringify(s)); const i = s.i; await zeit(1 / 60, 9000); ok('Flüssig steigt nicht von selbst', (await st()).i === i);
    await p.click('[data-gs=linse]'); await p.click('[data-gs=glanz]'); await p.click('[data-gs=spar]'); s = await st(); ok('Schalter wirken', !s.l && !s.g, JSON.stringify(s));
    const e = await p.evaluate(() => { for (let i = 0; i < 4; i++) { window.__crok.tick(1 / 60); window.__crok.render(); } return window.__szene.renderer.getContext().getError(); }); ok('Bild ohne Effekte fehlerfrei', e === 0, e);
    await p.close(); p = await seite(c); await zu(); s = await st(); ok('nach dem Neuladen noch da', !s.l && !s.g && s.i === i && await p.evaluate(() => window.__crok.settings.spar && document.querySelector('[data-g=fluessig]').getAttribute('aria-pressed') === 'true'), JSON.stringify(s));
    await p.click('[data-g=auto]'); await zeit(1 / 60, 9000); ok('Automatisch steigt wieder bis oben', (await st()).i === 0); ok('keine Skriptfehler', !p.fehler.length, p.fehler.join()); await c.close();
  },
  async stufen(b) {
    const c = await kontext(b), p = await seite(c), r = await p.evaluate(async () => { const { tempo } = await import('./optik.js'), aus = {};
      const lauf = (name, sek, f) => { let i = 0, T = 0, n = 0; const t = tempo([0, 1, 2, 3, 4, 5], (x) => { i = x; }, () => true); while (T < sek) { const d = f(i, T, n++); t.miss(d); T += d; } aus[name] = i; }, q = (x) => Math.max(1 / 60, x);
      lauf('laden', 60, (i, T, n) => T < 10 && n % 3 === 0 ? 0.08 : 1 / 60); lauf('sparen', 120, () => 1 / 30); lauf('langsam', 60, (i) => q([0.027, 0.018, 0.015, 0.012, 0.011, 0.01][i])); lauf('heiss', 300, (i, T) => T > 60 && T < 120 ? q([0.04, 0.03, 0.022, 0.017, 0.016, 0.01][i]) : 1 / 60); return aus; });
    ok('Bildstufen: nach Laderucklern, Stromsparen und Hitze wieder voll, langsames Gerät eine Stufe tiefer', r.laden === 0 && r.sparen === 0 && r.heiss === 0 && r.langsam === 1, JSON.stringify(r)); await c.close();
  },
  async takt(b) {
    const c = await kontext(b), p = await seite(c, { test: false });
    const r = await p.evaluate(async () => { const S = window.__szene, w = (n) => new Promise((r) => setTimeout(r, n)), z = window.__zettel, alt = z.takt; let n = 0; z.takt = (dt) => { n++; if (n === 2) throw new Error('Absicht'); return alt(dt); }; for (let i = 0; i < 60 && n < 5; i++) await w(200); z.takt = alt; return n; });
    ok('ein Fehler im Bildtakt hält das Spiel nicht an', r >= 5, r); await c.close();
    const c2 = await kontext(b), q = await seite(c2);
    const s = await q.evaluate(() => { const k = window.__crok, S = window.__szene, sm = S.renderer.shadowMap, o = sm.render; let jetzt = performance.now(), n = 0; sm.render = function (...a) { if (sm.needsUpdate) n++; return o.apply(this, a); }; const geh = (m, bild) => { for (let i = 0; i < m; i++) { k.tick(1 / 60); jetzt += 16.7; window.__sitz.schritt(jetzt); if (bild) k.render(); } }; k.startLocal(); geh(200); geh(40, true); n = 0; geh(24, true); const ruhig = n; const d = k.G.aimDisc; k.launch(d, 0, -90, 0); n = 0; geh(12, true); sm.render = o; return { ruhig, bewegt: n, fx: getComputedStyle(document.getElementById('fx')).visibility }; });
    ok('Schatten: in Ruhe selten, bei laufendem Stein in jedem Bild', s.ruhig <= 7 && s.bewegt === 12, JSON.stringify(s)); await c2.close();
  },
  async netz(b) {
    const { WebSocketServer, createWebSocketStream } = require('../vendor/node_modules/ws');
    const a = require('../vendor/node_modules/aedes')(), h = http.createServer(), w = new WebSocketServer({ server: h }), leitungen = []; w.on('connection', (s) => { leitungen.push(s); a.handle(createWebSocketStream(s)); }); await new Promise((r) => h.listen(0, r));
    const br = ['ws://localhost:' + h.address().port], c1 = await kontext(b), c2 = await kontext(b), [p, q] = await Promise.all([seite(c1, { broker: br, hash: '#spiel-abcdef' }), seite(c2, { broker: br })]);
    await q.evaluate(() => { window.L = window.CrokLink.join('abcdef', 'zweiter'); window.L.presence({ on: false }); });
    const da = () => p.evaluate(() => window.__crok.net.room && window.__crok.net.room.peers().length), warte = async (f, s) => { for (let i = 0; i < s * 5; i++) { if (await f()) return i / 5; await new Promise((r) => setTimeout(r, 200)); } return -1; };
    ok('zwei Geräte sehen sich', await warte(async () => await da() === 1, 10) >= 0);
    const n = leitungen.length; for (const s of leitungen) s._socket.pause(), s.send = () => {};      // die Leitungen sind tot, sehen aber offen aus
    ok('tote Leitung wird bemerkt und neu gewählt', await warte(async () => leitungen.length >= n + 2, 25) >= 0, leitungen.length); const t = await warte(async () => await da() === 1, 15); ok('danach sehen sie sich wieder', t >= 0);
    await q.evaluate(() => { for (let i = 0; i < 30; i++) window.CrokLink.join('abcdef', 'x' + i).presence({ on: false }); }); await new Promise((r) => setTimeout(r, 2500)); ok('ein überlaufener Raum bleibt begrenzt', await da() <= 8, await da());
    ok('keine Skriptfehler', !p.fehler.length && !q.fehler.length, p.fehler.concat(q.fehler).join()); await c1.close(); await c2.close(); h.close(); h.closeAllConnections();
  }
};
(async () => {
  await new Promise((r) => srv.listen(0, r)); const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const t of process.argv[2] ? [process.argv[2]] : Object.keys(teile)) await teile[t](b);
  console.log(bad ? 'FEHLER ' + bad : 'alles ok'); await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
