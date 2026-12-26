// Everybody plays with the discs they chose: on two devices, on one, against the computer. Lookalikes get a ring.
// Usage: node serve.js .. 8766 &   then   node steine.js [einzel|zwei]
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
  const sagt = (p) => p.evaluate(() => { const c = __crok, M = c.M(), css = getComputedStyle(document.documentElement), d = [0, 1].map((o) => __szene.discMat(o)); return { st: M ? M.steine.join() : null, seat: c.seat(), p: ['--p0', '--p1'].map((k) => css.getPropertyValue(k).trim()), hud: __szene.farben().join(), zwei: d[0] !== d[1], aim: !!c.G.aimDisc, wer: [...document.querySelectorAll('#score .nm')].map((e) => e.textContent) }; });
  const waehle = async (p, i, wer = 0) => { await p.click('#mStein'); await p.click(`#mWessen [data-wer="${wer}"]`); await p.click(`#mSets [data-stein="${i}"]`); await p.click('.mBlatt:not([hidden]) .mZu'); };
  const einzel = async () => {
    const c = await browser.newContext({ viewport: { width: 360, height: 622 } }), P = await mk(c, { ver: 6, set: 2 }); let s;
    s = await P.evaluate(() => [__crok.settings.stein, 'set' in __crok.settings]); ok('alte Einstellung: aus dem Paar Silber gegen Gold wird Silber', s[0] === 4 && !s[1], s);
    await P.evaluate(() => __crok.startLocal()); await step(P, 60); s = await sagt(P); ok('ein Gerät, nichts weiter gewählt: Silber, zweite Person Gold', s.st === '4,5' && s.wer.join() === 'Silber,Gold' && s.p[1] === '#ecbb4c', s);
    await P.click('#glocke'); await P.click('#btnMenu'); await waehle(P, 8, 1); s = await sagt(P); ok('mitten in der Partie gewählt: gilt noch nicht', s.st === '4,5', s);
    await P.evaluate(() => __crok.startLocal(true)); await step(P, 60); s = await sagt(P); ok('Am Tisch: jede Seite ihre Wahl', s.st === '4,8' && s.p[1] === '#45d898' && s.hud === s.p.join(), s);
    await P.evaluate(() => { const c = __crok, M = c.M(); M.phase = 'matchEnd'; M.res = { board: [0, 0], tw: [0, 0], tot: [0, 0], add: [0, 0] }; c.settings.stein2 = 3; c.nextRound(); }); await step(P, 60); s = await sagt(P); ok('nächste Partie: neue Wahl gilt', s.st === '4,3', s);
    await P.evaluate(() => { __crok.settings.stein2 = 6; __crok.startLocal(); }); await step(P, 60); s = await sagt(P); ok('Silber und Weiß ähneln sich: die zweite Seite hat einen blauen Ring', s.st === '4,6' && s.wer.join() === 'Silber,Ring-Weiß' && s.p[1] === '#4c9bff', s);
    await P.evaluate(() => { __crok.settings.stein = 0; __crok.startKi(); }); await step(P, 60); s = await sagt(P); ok('Computer nimmt den Gegenpart, nicht die Wahl der zweiten Person', s.st === '0,1' && s.wer[1] === 'Computer', s);
    s = await P.evaluate(() => { const c = __crok, a = { ...c.packState(), seats: ['a', 'b'] }, alt = { ...a }; delete alt.steine; return [c.validState(a), c.validState(alt), c.validState({ ...a, steine: [0, 10] }), c.validState({ ...a, steine: [1] }), c.validState({ ...a, steine: 'x' }), c.validState({ ...a, set: 7 })]; });
    ok('fremde Angaben werden geprüft', s.join() === 'true,true,false,false,false,false', s);
    s = await P.evaluate(async () => { const o = { ...__crok.packState(), seats: ['seite0', 'seite1'] }; delete o.steine; o.set = 3; localStorage.setItem('crokinole.lokal.v1', JSON.stringify(o)); return !!o.id; });
    await P.reload(); await P.waitForFunction(() => !!window.__crok); await P.click('#mResume'); await step(P, 60); s = await sagt(P); ok('angefangene Partie von früher behält ihr Paar', s.st === '6,7', s);
    await P.evaluate(() => { for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) { const M = __crok.M(); M.steine = [i, j]; __crok.tick(1 / 60); const [a, b] = __szene.farben(); if (a === b || __szene.discMat(0) === __szene.discMat(1)) throw new Error('gleich ' + i + ' ' + j); } __crok.render(); });
    ok('alle 100 Paarungen: Stein und Farbe beider Seiten verschieden', true); await c.close();
  };
  const paar = async (x, y, was) => {
    const c = await browser.newContext({ viewport: { width: 390, height: 700 } }), A = await mk(c), B = await mk(c); let a, b;
    await waehle(A, x); await A.evaluate(() => { __crok.settings.stein2 = 9; }); await B.evaluate((y) => { __crok.settings.stein = y; }, y); await A.click('#mNeu'); await A.click('#mOnline'); await A.click('#mLos');
    for (let i = 0; i < 60; i++) { await step(A, 6); await step(B, 6); a = await sagt(A); b = await sagt(B); if (a.aim && b.aim) break; }
    const soll = a.seat ? [y, x] : [x, y];
    ok(was + ': jeder hat seine Steine, beide Geräte zeigen dasselbe', a.st === soll.join() && b.st === a.st && a.p.join() === b.p.join() && a.p[0] !== a.p[1] && a.zwei && b.zwei && a.seat !== b.seat, [a, b]);
    if (x !== y) {                               // one of them changes their mind: from the next match on, also on the other phone
      await A.click('#glocke'); await A.click('#btnMenu'); await waehle(A, 7); await A.click('#mResume'); await step(B, 30);
      ok(was + ': neue Wahl ändert die laufende Partie nicht', (await sagt(B)).st === a.st);
      await A.evaluate(() => { const M = __crok.M(); M.phase = 'matchEnd'; M.res = { board: [0, 0], tw: [0, 0], tot: [0, 0], add: [0, 0] }; }); await B.evaluate(() => { const M = __crok.M(); M.phase = 'matchEnd'; M.res = { board: [0, 0], tw: [0, 0], tot: [0, 0], add: [0, 0] }; });
      await B.evaluate(() => __crok.nextRound()); for (let i = 0; i < 12; i++) { await step(A, 10); await step(B, 10); }
      const s2 = (a.seat ? [y, 7] : [7, y]).join(), q = await sagt(A), w = await sagt(B); ok(was + ': nächste Partie mit der neuen Wahl, auf beiden Geräten', q.st === s2 && w.st === s2, [q, w, s2]);
    }
    await c.close();
  };
  const teil = process.argv[2];
  if (!teil || teil === 'einzel') await einzel();
  if (!teil || teil === 'zwei') { await paar(2, 8, 'Ahorn und Glasgrün'); await paar(0, 0, 'zweimal Blau'); }
  ok('keine Fehler', !errs.length, errs); console.log(bad ? 'FAIL ' + bad : 'alles gut', n); await browser.close(); process.exit(bad ? 1 : 0);
})();
