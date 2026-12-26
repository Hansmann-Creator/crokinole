// Installierte App im Vollbild: erster Tipp auf Android, Knopf in den Einstellungen, nichts davon im Browser oder auf dem iPad;
// Ränder für Kamera und Gestenleiste; Name und Mitspieler bleiben. Server mit der Seite auf 8767/crokinole/ (wie run29).
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FEHLER', n, x); };
  const AND = 'Mozilla/5.0 (Linux; Android 15; SM-S921B) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36', PAD = 'Mozilla/5.0 (iPad; CPU OS 26_1 like Mac OS X) AppleWebKit/605.1.15 Version/26.1 Safari/604.1';
  const lauf = async (ua, modus) => {
    const c = await b.newContext({ viewport: { width: 390, height: 780 }, userAgent: ua }); await c.route('**/fonts.g*/**', (r) => r.abort());
    await c.addInitScript((modus) => {
      window.__CROK_TEST = true; window.__CROK_MENU = true; window.__CROK_BROKERS = ['ws://localhost:1886'];
      if (!localStorage.getItem('crokinole.rooms.v1')) { localStorage.setItem('crokinole.rooms.v1', JSON.stringify([{ code: 'voll23', fig: 'fuchs', name: 'Lisa', t: 1 }])); localStorage.setItem('crokinole.settings.v5', JSON.stringify({ ver: 6, name: 'Thomas' })); }
      const mm = window.matchMedia.bind(window); window.matchMedia = (q) => (/display-mode/.test(q) ? { matches: q.includes(modus), addEventListener() {}, addListener() {} } : mm(q));
    }, modus);
    const p = await c.newPage(); p.on('pageerror', (e) => ok('Skript', false, e.message)); await p.goto('http://localhost:8767/crokinole/'); await p.waitForFunction(() => !!window.__crok, null, { timeout: 60000 }); return p;
  };
  const voll = (p) => p.evaluate(() => !!document.fullscreenElement), ruhe = (p) => p.waitForTimeout(500);
  await Promise.all([(async () => {
    const p = await lauf(AND, 'standalone'); ok('App: vor dem ersten Tipp noch nicht', !await voll(p));
    await p.click('#mMehr'); await p.click('#mHelp'); await ruhe(p); ok('App: erster Tipp macht Vollbild', await voll(p));
    ok('Name und Mitspieler sind da', await p.evaluate(() => document.getElementById('mName').textContent === 'Thomas' && window.__crok.net.code === 'voll23'));
    await p.click('#helpBack'); await p.click('#mNeu'); await p.click('#mSolo'); await p.click('#mLos'); await p.click('#glocke'); await p.click('#btnSens'); await p.click('#btnFull'); await ruhe(p); ok('Knopf beendet es', !await voll(p));
    await p.click('#glocke'); await p.click('#btnMenu'); await ruhe(p); ok('und es bleibt aus', !await voll(p));
    await p.click('#mNeu'); await p.click('#mSolo'); await p.click('#mLos'); if (await p.isHidden('#sensPanel')) await p.click('#glocke'); await p.click('#btnSens'); await p.click('#btnFull'); await ruhe(p); ok('Knopf holt es zurück', await voll(p));
  })(), (async () => { const p = await lauf(AND, 'browser'); await p.click('#mMehr'); await p.click('#mHelp'); await ruhe(p); ok('im Browser unverändert', !await voll(p)); })(),
  (async () => { const p = await lauf(PAD, 'standalone'); await p.click('#mMehr'); await p.click('#mHelp'); await ruhe(p); ok('iPad: kein erzwungenes Vollbild', !await voll(p)); })(),
  (async () => {
    const p = await lauf(AND, 'fullscreen'); ok('Manifest-Vollbild: Knopf ausgeblendet', await p.evaluate(() => document.getElementById('btnFull').parentNode.hidden));
    const s = await p.context().newCDPSession(p); await s.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 40, bottom: 24 } });
    await p.click('#mNeu'); await p.click('#mSolo'); await p.click('#mLos'); await ruhe(p); await p.evaluate(() => { window.dispatchEvent(new Event('fullscreenchange')); });
    const r = await p.evaluate(() => { const q = (i) => document.getElementById(i).getBoundingClientRect(); return { oben: Math.min(q('zPin').top, q('btnEmo').top || 99), unten: innerHeight - Math.max(q('modeBtn').bottom, q('glocke').bottom) }; });
    ok('Kamera und Gestenleiste bleiben frei', r.oben >= 40 && r.unten >= 24, JSON.stringify(r)); if (process.argv[2]) { await p.evaluate(() => { for (let i = 0; i < 40; i++) window.__crok.tick(1 / 60); if (window.__sitz) window.__sitz.schritt(performance.now()); window.__crok.render(); }); await p.screenshot({ path: process.argv[2] }); }
  })()]);
  console.log(bad ? 'FEHLER ' + bad : 'alles ok'); await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
