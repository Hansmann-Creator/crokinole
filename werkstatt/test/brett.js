// The boards: chosen in the menu, kept, and the same one on both devices (that of whoever invited).
// Usage: node serve.js .. 8766 &   then   node brett.js
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const fake = require('./fakeroom.js');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errs = [];
  const mk = async (ctx, einst) => { const page = await ctx.newPage(); page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (/THREE|shader/i.test(m.text()) && m.type() === 'error') errs.push(m.text().slice(0, 300)); });
    await page.addInitScript(() => { window.__CROK_TEST = true; window.__CROK_MENU = true; }); await page.addInitScript(fake);
    if (einst) await page.addInitScript((e) => { if (!localStorage.getItem('crokinole.settings.v5')) localStorage.setItem('crokinole.settings.v5', JSON.stringify(e)); }, einst);
    await page.goto('http://localhost:8766/'); await page.waitForFunction(() => !!window.__crok); return page; };
  let n = 0, bad = 0; const ok = (m, c, x) => { n++; if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', m, c ? '' : JSON.stringify(x)); };
  const step = (p, k) => p.evaluate((k) => { for (let i = 0; i < k; i++) window.__crok.tick(1 / 60); }, k);
  const liegt = (p) => p.evaluate(() => __crok.brett()[0]), kennung = (p) => p.evaluate(() => { const M = __crok.M(); return [M.kw, M.kb, __crok.seat()]; });
  const waehle = async (p, i) => { await p.click('#mStein'); await p.click(`[data-brett="${i}"]`); const an = await p.getAttribute(`[data-brett="${i}"]`, 'aria-pressed'); await p.click('.mBlatt:not([hidden]) .mZu'); await step(p, 12); return an; };
  const einzel = async () => {
    const c = await browser.newContext({ viewport: { width: 360, height: 622 } }), P = await mk(c, { ver: 6, brett: 99, katze: 0 }); let s;
    ok('unbrauchbare Einstellung: Ahorn', await liegt(P) === 0);
    await P.evaluate(() => { __crok.startLocal(); for (let i = 0; i < 30; i++) __crok.tick(1 / 60); __crok.render(); }); let vor; const zaehl = async () => { vor = await P.evaluate(() => [__szene.renderer.info.memory.textures, __szene.renderer.info.programs.length]); };
    await P.click('#glocke'); await P.click('#btnMenu'); s = await waehle(P, 1); ok('gewählt und gleich zu sehen, auch in der Partie', s === 'true' && await liegt(P) === 1, s);
    for (const i of [2, 0, 1]) { await waehle(P, i); await P.evaluate(() => __crok.render()); } await zaehl();      // ab hier war das Menü und jedes Brett einmal zu sehen
    for (const i of [2, 0, 1, 2]) { await waehle(P, i); await P.evaluate(() => __crok.render()); }
    s = await P.evaluate(() => [__szene.renderer.info.memory.textures, __szene.renderer.info.programs.length]); ok('Wechsel kostet weder Bildspeicher noch neue Shader', s[0] <= vor[0] && s[1] <= vor[1], [vor, s]);
    s = await P.evaluate(() => { const c = __crok; c.G.phase = 'moving'; c.settings.brett = 0; for (let i = 0; i < 8; i++) { c.G.movingT = 0; c.G.phase = 'moving'; c.tick(1 / 600); } const a = c.brett(); c.settings.brett = 2; return a; }); ok('kein Wechsel, solange Steine laufen', s[0] === 2 && s[1] === 0, s);
    s = await P.evaluate(() => { const c = __crok, a = { ...c.packState(), seats: ['a', 'b'] }; return [c.validState(a), c.validState({ ...a, kb: 2 }), c.validState({ ...a, kb: 'x' }), c.validState({ ...a, kb: -1 })]; }); ok('fremde Angaben werden geprüft', s.join() === 'true,true,false,false', s);
    await P.reload(); await P.waitForFunction(() => !!window.__crok); ok('nach dem Neuladen dasselbe Brett', await liegt(P) === 2); await c.close();
  };
  const paar = async () => {
    const c = await browser.newContext({ viewport: { width: 390, height: 700 } }), A = await mk(c), B = await mk(c); let a, b;
    await waehle(A, 1); await B.evaluate(() => { __crok.settings.brett = 2; }); await A.click('#mNeu'); await A.click('#mOnline'); await A.click('#mLos');
    for (let i = 0; i < 60; i++) { await step(A, 6); await step(B, 6); if (await A.evaluate(() => !!__crok.G.aimDisc) && await B.evaluate(() => !!__crok.G.aimDisc)) break; }
    await step(A, 12); await step(B, 12); a = await liegt(A); b = await liegt(B); const k = await kennung(A), wirt = k[0] === k[2] ? A : B, gast = wirt === A ? B : A, soll = wirt === A ? 1 : 2;
    ok('zwei Geräte: beide sehen das Brett der einladenden Person', a === soll && b === soll, [a, b, k]);
    await gast.click('#glocke'); await gast.click('#btnMenu'); await gast.click('#mStein'); await gast.click('[data-brett="0"]'); await step(gast, 12); await step(wirt, 12);
    ok('Wahl des Gastes ändert diese Partie nicht, und das steht da', await liegt(gast) === soll && await liegt(wirt) === soll && /eingeladen hat/.test(await gast.textContent('#mBrettSatz')));
    await gast.click('.mBlatt:not([hidden]) .mZu'); await gast.click('#mResume');
    await wirt.click('#glocke'); await wirt.click('#btnMenu'); await waehle(wirt, 0); for (let i = 0; i < 4; i++) { await wirt.waitForTimeout(150); await step(wirt, 12); await step(gast, 12); }
    ok('wechselt die einladende Person, wechseln beide', await liegt(gast) === 0 && await liegt(wirt) === 0, [await liegt(gast), await liegt(wirt)]); await c.close();
  };
  await Promise.all([einzel(), paar()]);
  ok('keine Fehler', !errs.length, errs); console.log(bad ? 'FAIL ' + bad : 'alles gut', n); await browser.close(); process.exit(bad ? 1 : 0);
})();
