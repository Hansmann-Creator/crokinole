// Gegen den Computer im Browser. Aufruf: node werkstatt/test/computer.js [partie|laden|figur] (ohne Angabe alles nacheinander).
// PW = Pfad zu playwright, BILDER = Ordner für Bilder (sonst keine).
const { chromium } = require(process.env.PW || '/opt/node-tools/node_modules/playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../..'), TYP = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FEHLER', n, c ? '' : x); };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYP[path.extname(f)] || 'text/plain' }); r.end(fs.readFileSync(f)); });
async function seite(c) {
  const p = await c.newPage(); p.fehler = []; p.on('pageerror', (e) => p.fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/WebSocket|404/.test(m.text())) p.fehler.push(m.text()); });
  await p.addInitScript(() => { window.__CROK_TEST = window.__CROK_MENU = true; window.__CROK_BROKERS = ['ws://localhost:1'];
    /* der Mensch: schießt auf den nächsten fremden Stein, sonst in die Mitte */
    window.mensch = () => { const k = window.__crok, d = k.G.aimDisc, o = k.world().discs.filter((q) => q.st === 0 && q.owner !== d.owner).sort((a, b) => Math.hypot(a.x - d.x, a.z - d.z) - Math.hypot(b.x - d.x, b.z - d.z))[0] || { x: 0, z: 0 }, l = Math.hypot(o.x - d.x, o.z - d.z); k.launch(d, (o.x - d.x) / l * 120, (o.z - d.z) / l * 120, 0); };
    window.dran = () => { const k = window.__crok, d = k.G.aimDisc; return k.G.phase === 'aim' && d ? d.owner : -1; }; });
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.__szene && window.__sitz && window.__tisch, null, { timeout: 40000 }); return p;
}
const teile = {
  async partie(c) {
    const p = await seite(c); await p.evaluate(() => { const b = document.getElementById('mKi'); if (b) { b.click(); for (const i of ['g-baer', 'kSchwer', 'mLos']) document.getElementById(i).click(); } else window.__crok.startKi(); });
    const r = await p.evaluate(async () => {
      const k = window.__crok, z = { ich: 0, ki: 0, pass: 0, titel: [], turn: new Set(), zeit: 0, hud: '' }; let warten = 0, wart = 0, letzte = -1;
      for (let i = 0; i < 400000 && z.titel.length < 12; i++) {
        k.tick(1 / 60); if (i % 200 === 0) await new Promise((r) => setTimeout(r));
        if (document.getElementById('pass').classList.contains('open')) z.pass++;
        const w = window.dran(); if (w === 0 && w !== letzte) warten = 0;
        if (w === 0 && ++warten > 30) { z.ich++; window.mensch(); warten = 0; }
        if (w === 1) { wart++; z.zeit = Math.max(z.zeit, wart / 60); z.turn.add(document.getElementById('turn').textContent); } else { if (letzte === 1 && k.G.phase === 'moving') z.ki++; wart = 0; } letzte = w;
        if (document.getElementById('round').classList.contains('open')) { z.titel.push(document.getElementById('roundTitle').textContent); if (k.M().phase === 'matchEnd') break; document.getElementById('roundGo').click(); }
      }
      z.turn = [...z.turn]; z.runden = k.M().nr; z.ende = k.M().phase; k.showHist(); z.verlauf = document.getElementById('histSum').textContent + ' / ' + document.querySelector('.hEntry').textContent; z.sitzt = window.__sitz.werIst(1); z.eintrag = k.hist().list[0]; return z;
    });
    console.log(JSON.stringify(r)); ok('Partie kommt zu Ende', r.ende === 'matchEnd'); ok('beide schießen je 8 Steine in jeder Runde', r.ich === r.runden * 8 && r.ki === r.runden * 8); ok('gegenüber sitzt Bruno', r.sitzt === 'baer', r.sitzt); ok('nie Gerät weitergeben', r.pass === 0);
    ok('Hinweis nennt die gewählte Figur', r.turn.includes('Bruno ist dran'), r.turn.join()); ok('Zug dauert höchstens 6 s', r.zeit < 6, r.zeit); ok('Verlauf', /Computer: /.test(r.verlauf) && r.eintrag.ki === 'schwer' && /Bruno \(Computer, schwer\)/.test(r.verlauf), r.verlauf);
    await p.reload(); await p.waitForFunction(() => window.__szene && window.__sitz); ok('Verlauf übersteht das Neuladen', await p.evaluate(() => window.__crok.hist().list.length === 1 && window.__crok.hist().list[0].ki === 'schwer'));
    ok('keine Skriptfehler', !p.fehler.length, p.fehler.join());
  },
  async laden(c) {
    let p = await seite(c); await p.evaluate(() => window.__crok.startKi());
    const bis = (w) => p.evaluate(async (w) => { for (let i = 0; i < 3000 && window.dran() !== w; i++) { window.__crok.tick(1 / 60); if (i % 100 === 0) await new Promise((r) => setTimeout(r)); } return window.dran(); }, w);
    await bis(0); ok('Computer schießt nicht für mich', await p.evaluate(() => { for (let i = 0; i < 600; i++) window.__crok.tick(1 / 60); return window.dran() === 0; }));
    await p.evaluate(() => window.mensch()); await bis(1);
    ok('mein Finger bewegt seinen Stein nicht', await p.evaluate(() => { const k = window.__crok, q = k.discPx && k.G.aimDisc && k.toScreen(k.G.aimDisc.x, 0, k.G.aimDisc.z), gl = document.getElementById('gl'), e = (t, y) => gl.dispatchEvent(new PointerEvent(t, { pointerId: 5, isPrimary: true, clientX: q.x, clientY: y, bubbles: true })); e('pointerdown', q.y + 40); for (let i = 1; i < 8; i++) e('pointermove', q.y + 40 - i * 20); e('pointerup', q.y - 120); return k.G.phase === 'aim'; }));
    ok('offenes Fenster hält ihn an', await p.evaluate(() => { document.getElementById('btnMenu').click(); for (let i = 0; i < 900; i++) window.__crok.tick(1 / 60); const r = window.dran() === 1; document.getElementById('mResume').click(); return r; }));
    const vor = await p.evaluate(() => JSON.stringify([window.__crok.M().left, window.__crok.packState().discs])); await p.close(); p = await seite(c);
    ok('Weiterspielen nennt Figur und Stärke', /gegen \S+, mittel/.test(await p.evaluate(() => document.getElementById('mResumeSub').textContent))); await p.evaluate(() => document.getElementById('mResume').click());
    ok('gleicher Stand nach dem Neuladen', vor === await p.evaluate(() => JSON.stringify([window.__crok.M().left, window.__crok.packState().discs]))); ok('ich sitze auf meiner Seite', await p.evaluate(() => window.__crok.seat() === 0 && window.__crok.M().ki === 'mittel'));
    await bis(1); await bis(0); ok('Computer macht seinen Zug, dann bin ich dran', await p.evaluate(() => window.dran() === 0 && window.__crok.M().left.join() === '7,7'), await p.evaluate(() => window.__crok.M().left.join()));
    await p.evaluate(() => window.__crok.startLocal()); await bis(0); await p.evaluate(() => window.mensch()); await p.evaluate(() => { for (let i = 0; i < 700; i++) window.__crok.tick(1 / 60); });
    ok('Im Wechsel bleibt wie es war', await p.evaluate(() => document.getElementById('pass').classList.contains('open') && !window.__crok.M().ki)); ok('keine Skriptfehler', !p.fehler.length, p.fehler.join());
  },
  async figur(c) {      // die Figur gegenüber spielt den Zug: auflegen, schieben, lauern, ausholen, schnippen
    const p = await seite(c); await p.evaluate(() => { window.__crok.startKi(); }); await p.waitForFunction(() => { window.__sitz.schritt(performance.now()); const f = window.__sitz.aktuell(); return !!f && !document.querySelector('.ov.open'); }, null, { timeout: 40000 });
    const z = await p.evaluate(async () => {      // Bilder werden nur dort gezeichnet, wo eins gebraucht wird
      const k = window.__crok, f = window.__sitz.aktuell(), g = f.setGreif, arten = []; let an = false; f.setGreif = (q) => { const a = q ? q.art : ''; if (an && a && arten[arten.length - 1] !== a) arten.push(a); return g.call(f, q); };
      window.schritt = (n, halt) => new Promise((fertig) => { let i = 0; const s = () => { k.tick(1 / 60); window.__sitz.schritt(performance.now()); if (++i >= n || (halt && halt())) fertig(i); else setTimeout(s, 15); }; s(); });
      await window.schritt(400, () => window.dran() === 0); window.mensch(); await window.schritt(900, () => window.dran() === 1); an = true; window.arten = arten;
      await window.schritt(900, () => arten.includes('spannt') || window.dran() !== 1); return arten; });
    if (process.env.BILDER) { await p.evaluate(() => { for (let i = 0; i < 3; i++) window.__crok.render(); }); await p.screenshot({ path: path.join(process.env.BILDER, 'zug.png') }); }
    await p.evaluate(() => window.schritt(60, () => window.arten.includes('schnippt'))); const a = await p.evaluate(() => window.arten.join()); ok('Hand: trägt, schiebt, lauert, spannt, schnippt', a === 'traegt,schiebt,lauert,spannt,schnippt', a);
    ok('keine Skriptfehler', !p.fehler.length, p.fehler.join());
  }
};
(async () => {
  await new Promise((r) => srv.listen(0, r)); const wahl = process.argv[2];
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const n of Object.keys(teile)) if (!wahl || wahl === n) { console.log('--', n); const c = await b.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }); await teile[n](c); await c.close(); }
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
