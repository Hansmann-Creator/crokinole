// Namen statt Steinfarbe an einem Gerät: Frage vor der ersten Partie, Im Wechsel, Am Tisch, Rundenende, Partieende, Verlauf, ohne Namen.
// Aufbau wie run30. Aufruf: node run32.js [Bilder-Vorsatz]
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const N1 = 'Maximiliane', N2 = 'Lisa Wommmmm', vor = process.argv[2];
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FEHLER', n, x); };
  const lauf = async (name, w, h, store, tun) => {
    const c = await b.newContext({ viewport: { width: w, height: h } }); await c.route('**/fonts.g*/**', (r) => r.abort());
    await c.addInitScript((store) => { window.__CROK_TEST = window.__CROK_MENU = window.__CROK_NAME = true; window.__CROK_BROKERS = ['ws://localhost:1']; if (!localStorage.getItem('crokinole.settings.v5')) for (const k in store) localStorage.setItem(k, JSON.stringify(store[k])); }, store);
    const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', (e) => ok(name + ' Skript', false, e.message));
    await p.goto('http://localhost:8767/crokinole/'); await p.waitForFunction(() => window.__crok && window.__sitz && window.__tisch, null, { timeout: 60000 });
    await p.evaluate(() => { window.go = (s) => { for (let i = 0; i < s * 60; i++) __crok.tick(1 / 60); __sitz.schritt(performance.now()); __crok.render(); }; });
    const bild = async (t) => { if (vor) { await p.waitForTimeout(300); await p.evaluate(() => go(0.1)); await p.screenshot({ path: `${vor}-${name}-${t}.png` }); } };
    const ende = (phase, pts) => p.evaluate(([phase, pts]) => { const m = __crok.M(); m.phase = phase; m.pts = pts; m.res = { board: [20, 5], tw: [0, 0], tot: [20, 5], add: [2, 0], gw: -1 }; __crok.showRound(); go(0.2); }, [phase, pts]);
    try { await tun(p, bild, ende, (id) => p.evaluate((id) => document.querySelector(id).innerText.replace(/\s+/g, ' '), id)); } catch (e) { ok(name, false, String(e).split('\n')[0]); }
  };
  const S = (o) => ({ 'crokinole.settings.v5': { ver: 6, set: 2, ...o } });
  await Promise.all([lauf('wechsel', 360, 640, { ...S({ name: N1, nameGefragt: true }), 'crokinole.rooms.v1': [{ code: 'namen23', fig: 'fuchs', name: 'Lisa', t: 1 }] }, async (p, bild, ende, text) => {
    await p.click('#mNeu'); await p.click('#mDa'); await p.click('#mLocal'); await p.click('#mLos'); ok('vor der ersten Partie wird gefragt', await p.isVisible('#nameIn2')); ok('bekannter Name vorgeschlagen', await p.inputValue('#nameIn2') === 'Lisa'); await bild('frage');
    await p.fill('#nameIn2', N2); await p.click('#nameGo'); await p.evaluate(() => go(1.5)); ok('Leiste', (await text('#zPin .dran .name')).startsWith(N1), await text('#zPin')); await bild('eins');
    await p.evaluate(() => { const c = __crok, d = c.G.aimDisc; c.M().turn = 1; c.M().left[0]--; c.world().discs.length = 0; c.G.aimDisc = null; c.G.phase = 'wait'; }); await p.evaluate(() => { __crok.nextRound; });
    await ende('roundEnd', [2, 0]); ok('Rundenende', (await text('#round')).includes(N1 + ' gewinnt') && (await text('#roundTab')).includes(N2), await text('#roundTitle')); await bild('runde');
    await p.evaluate(() => { __crok.nextRound(); go(1); }); ok('Weitergeben', await text('#passTitle') === N2 + ' ist dran', await text('#passTitle')); await bild('weiter'); await p.click('#passGo'); await p.evaluate(() => go(1.5)); await bild('zwei'); ok('Leiste zweite Person', (await text('#zPin .dran .name')).startsWith(N2));
    await ende('matchEnd', [2, 6]); ok('Partieende', (await text('#roundTitle')).startsWith(N2), await text('#roundTitle'));
    await p.evaluate(() => __crok.showHist()); ok('Verlauf', (await text('#histList')).includes(N2 + ' gewinnt') && (await text('#histList')).includes(N1 + ' : ' + N2), await text('#histList')); await bild('verlauf');
    ok('nirgends eine Farbe', !/Silber|Gold|Blau|Rot\b/.test(await text('#histList')));
  }), lauf('tisch', 360, 640, S({ name: N1, name2: N2, name2Gefragt: true }), async (p, bild, ende, text) => {
    await p.click('#mNeu'); await p.click('#mDa'); await p.click('#mTisch'); await p.click('#mLos'); ok('Tisch: keine zweite Frage', !await p.isVisible('#nameKarte')); await p.evaluate(() => go(1.5)); await p.waitForTimeout(200); await p.evaluate(() => go(0.2));
    ok('Tisch: eigene und andere Seite', await text('.tS.s0 .tM strong') === 'Du bist dran' && await text('.tS.s1 .tM strong') === N1 + ' ist dran', await text('.tS.s1 .tM strong')); await bild('spiel');
    await ende('roundEnd', [2, 0]); await p.evaluate(() => go(0.2)); ok('Tisch: Ergebnis', (await text('.tS.s1 .tBlatt')).includes(N1 + ' gewinnt'), await text('.tS.s1 h3')); await bild('runde');
  }), lauf('leer', 800, 380, S({}), async (p, bild, ende, text) => {
    await p.click('#mNeu'); await p.click('#mDa'); await p.click('#mLocal'); await p.click('#mLos'); await bild('frage'); await p.click('#nameGo'); await p.evaluate(() => go(1.5)); ok('ohne Namen bleibt die Farbe', (await text('#zPin')).includes('Silber dran'), await text('#zPin'));
    await p.click('#glocke'); await p.click('#btnMenu'); await p.click('#mNameK'); await p.fill('#nameIn', 'Thomas'); await p.press('#nameIn', 'Enter'); await p.fill('#nameIn2', 'thomas'); await p.press('#nameIn2', 'Enter');
    ok('Ändern mitten in der Partie', await p.evaluate(() => document.querySelector('#scRow0 .nm').textContent === 'Thomas'));
    ok('zweimal derselbe Name: zweite Person nach Farbe', await p.evaluate(() => document.querySelector('#scRow1 .nm').textContent === 'Gold'));
    await p.click('#mResume'); await p.evaluate(() => go(1)); await bild('spiel');
  })]);
  console.log(bad ? 'FEHLER ' + bad : 'alles ok'); await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
