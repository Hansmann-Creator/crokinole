// Der Ladebildschirm: geht erst weg, wenn alles im Menü da ist; hängt nie fest, wenn etwas fehlt; sagt Bescheid, wenn das Spiel nicht ankommt.
// Aufruf: node werkstatt/test/laden.js [normal|ruhe|nachbar|webgl|tot|gruss] (ohne Angabe alles, nacheinander). In Software-Grafik je 20 bis 40 Sekunden.
const L = require('../messen/lib.js'), path = require('path'); let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FEHLER', n, c ? '' : x); };
(async () => {
  const s = await L.serve(path.resolve(__dirname, '../..'), 0), url = `http://localhost:${s.address().port}/`, b = await L.launch();
  for (const art of process.argv[2] ? [process.argv[2]] : ['normal', 'ruhe', 'nachbar', 'webgl', 'tot', 'gruss']) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: art === 'ruhe' ? 'reduce' : 'no-preference' }), p = await c.newPage(), fehler = []; p.on('pageerror', (e) => fehler.push(e.message));
    if (art === 'tot') await p.route('**/game.js', (r) => r.abort());
    if (art === 'nachbar') await p.route('**/film-{oskar,katze,rentier,santa,hase,baer,fuchs}*', () => {});      // antwortet nie
    if (art === 'webgl') await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
    await p.addInitScript(() => { const z = window.__z = {}, o = () => { const S = window.__szene, F = window.__sitz, m = (k, v) => { if (v && !z[k]) z[k] = performance.now() | 0; }; m('figur', F && F.aktuell()); m('grafik', S && S.startklar()); m('nachbarn', F && F.nachbarnDa()); m('offen', window.__laden === false); setTimeout(o, 30); }; o(); });
    await p.goto(url, { waitUntil: 'commit' });
    if (art === 'gruss') {      // frischer Start: der Fuchs sitzt da und winkt, egal wer vorher gewählt war; nach dem Neuladen bleibt die neue Wahl
      const offen = () => p.waitForFunction(() => window.__laden === false, null, { timeout: 80000, polling: 100 }), wer = () => p.evaluate(() => [window.__sitz.wahl(), document.getElementById('nFigur').textContent, JSON.parse(localStorage.getItem('crokinole.settings.v5')).fig].join());
      await offen(); ok('gruss: der Fuchs sitzt da', await wer() === 'fuchs,Fips,fuchs', await wer()); ok('gruss: er winkt', await p.waitForFunction(() => window.__sitz.aktuell().mood === 'winkt', null, { timeout: 6000, polling: 50 }).then(() => true, () => false)); if (process.env.BILD) { await p.waitForTimeout(700); await p.screenshot({ path: process.env.BILD }); }
      await p.evaluate(() => document.querySelector('#mFigur [data-w=baer]').click()); await p.reload(); await offen(); ok('gruss: beim Neuladen bleibt die Wahl', await wer() === 'baer,Bruno,baer', await wer()); await p.waitForTimeout(700); ok('gruss: und niemand winkt', await p.evaluate(() => window.__frisch === null && window.__sitz.aktuell().mood !== 'winkt'));
      const q = await c.newPage(); await q.goto(url); await q.waitForFunction(() => window.__sitz && window.__szene, null, { timeout: 60000 }); ok('gruss: neuer Start, wieder der Fuchs', await q.evaluate(() => window.__sitz.wahl() === 'fuchs' && window.__szene.settings.figVorher === 'baer')); await q.close();
      ok('gruss: keine Skriptfehler', !fehler.length, fehler.join('|'));
    } else if (art === 'tot') {
      const h = () => p.evaluate(() => { const e = document.getElementById('lHinweis'), r = e.querySelector('span').getBoundingClientRect(); return [e.hidden, e.querySelector('span').textContent, e.querySelector('button').hidden, r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight]; });
      await p.waitForTimeout(13500); let q = await h(); ok('tot: nach 12 s ein Hinweis, ganz zu sehen', !q[0] && q[2] && q[3], q); await p.waitForTimeout(18000); q = await h(); ok('tot: nach 30 s „Neu laden“', !q[2] && q[3], q);
    } else {
      await p.waitForFunction(() => window.__z && window.__z.offen, null, { timeout: 80000, polling: 200 }); const z = await p.evaluate(() => window.__z); console.log(art, JSON.stringify(z)); await p.waitForTimeout(900);
      if (art === 'webgl') ok('webgl: Meldung ist zu sehen', await p.isVisible('#ovErr p'));
      else { ok(art + ': erst wenn Figur und Grafik da sind', z.figur <= z.offen && z.grafik <= z.offen, JSON.stringify(z)); if (art !== 'nachbar') ok(art + ': Nachbarfiguren sind da', z.nachbarn <= z.offen); ok(art + ': keine Skriptfehler', !fehler.length, fehler.join('|')); }
      ok(art + ': Ladebildschirm ist weg, Menü bedienbar', await p.evaluate(() => !document.getElementById('laden') && !document.getElementById('app').inert));
    }
    await c.close();
  }
  await b.close(); console.log(bad ? 'FEHLER ' + bad : 'alles ok'); process.exit(bad);
})().catch((e) => { console.error(e); process.exit(1); });
