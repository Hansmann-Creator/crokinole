// Flicking is the normal state; one button leads to aligning and back. Default seat view. The cue when it is your turn.
const { open, step, shot } = require('./browser2.js');
(async () => {
  const { browser, page, errs } = await open({ width: 360, height: 635 });
  let ok = true; const need = (c, m) => { if (!c) { ok = false; console.log('FAIL', m); } };
  const until = async (ph) => { for (let i = 0; i < 400; i++) { if (await page.evaluate(() => window.__crok.G.phase) === ph) return; await step(page, 6); } };
  const st = () => page.evaluate(() => { const c = window.__crok, b = null; return { mode: c.G.mode, pressed: 'false', label: '', shots: c.G.shots, sx: c.cs.sxT, el: c.cs.elT, fw: c.cs.fwT, phi: c.G.aimDisc ? c.G.aimDisc.phi : null, cue: document.getElementById('cue').classList.contains('show'), cueText: document.getElementById('cueText').textContent }; });
  const stroke = (o) => page.evaluate((o) => {
    const c = window.__crok, gl = document.getElementById('gl'), p = c.discPx(), id = 11;
    const ev = (type, x, y, t) => { const e = new PointerEvent(type, { pointerId: id, isPrimary: true, clientX: x, clientY: y, bubbles: true, pointerType: 'touch' }); Object.defineProperty(e, 'timeStamp', { value: t }); gl.dispatchEvent(e); };
    const base = performance.now() + 5, x0 = p.x, y0 = p.y + o.D;
    ev('pointerdown', x0, y0, base);
    for (let i = 1; i <= o.n; i++) ev('pointermove', x0, y0 - o.v * i / 60, base + i * 1000 / 60);
    ev('pointerup', x0, y0 - o.v * o.n / 60, base + (o.n + 0.5) * 1000 / 60);
    c.tick(1 / 60);
  }, o);
  await until('aim'); await step(page, 2); await shot(page, 'w1-cue');
  let s = await st(); console.log('start', s);
  need(s.mode === 'view' && await page.evaluate(() => { const r = document.getElementById('modeBtn').getBoundingClientRect(); return r.left < 30 && r.bottom > innerHeight - 40 && r.bottom <= innerHeight; }), 'every turn starts with looking around, the switch is at the bottom left');
  need(s.cue && s.cueText === 'Schnipsen', 'the flick cue shows with the first disc');
  need(Math.abs(s.sx + 0.45) < 0.01 && Math.abs(s.el - 0.3) < 0.01 && Math.abs(s.fw - 0.5) < 0.01, 'default seat is the view from the screenshot');
  await step(page, 40); await shot(page, 'w2-default-view');
  const fit = await page.evaluate(() => { const c = window.__crok, h = c.toScreen(0, 0, 0), p = c.discPx(), btn = { top: innerHeight }; return { hole: [h.x, h.y], disc: [p.x, p.y], btnTop: btn.top, W: innerWidth, H: innerHeight }; });
  console.log('on screen', JSON.stringify(fit, (k, v) => typeof v === 'number' ? Math.round(v) : v));
  need(fit.disc[0] > 20 && fit.disc[0] < fit.W - 20 && fit.disc[1] + 50 < fit.btnTop, 'the disc is on screen with room below it for the finger');
  // a flick shoots straight away, no button needed; afterwards it is still flicking
  await stroke({ D: 60, v: 3000, n: 5 }); s = await st(); need(s.shots === 0, 'looking around never shoots');
  await page.click('#modeBtn'); await stroke({ D: 60, v: 3000, n: 5 }); s = await st(); need(s.shots === 1, 'one tap on the switch, and a flick shoots');
  await until('aim'); await step(page, 5);
  // looking around, a finger that lands on the disc slides it
  const p1 = await page.evaluate(() => window.__crok.discPx());
  await page.mouse.move(p1.x, p1.y); await page.mouse.down(); for (let i = 1; i <= 6; i++) await page.mouse.move(p1.x - i * 9, p1.y); await page.mouse.up(); await step(page, 3);
  s = await st(); need(Math.abs(s.phi) > 0.03 && s.shots === 1, 'a finger on the disc slides it along the line and does not shoot: ' + s.phi);
  await page.click('#modeBtn'); await stroke({ D: 60, v: 3000, n: 5 }); s = await st(); need(s.shots === 2, 'and after switching the next finger beside it flicks');
  await until('aim'); await step(page, 5);
  // at the bottom of the screen there are only the switch, the bell and the one place for messages
  const low = await page.evaluate(() => [...document.querySelectorAll('#app > *')].filter((e) => { if (e.tagName === 'CANVAS' || e.id === 'vig' || e.id === 'labels') return false; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.opacity !== '0' && r.top > innerHeight * 0.55 && !e.classList.contains('ov'); }).map((e) => e.id || e.className));
  need(low.every((k) => /modeBtn|modus|glocke|leiste|toast|cue|unten/.test(k)), 'the lower half of the screen is free: ' + low.join(' '));
  // quick strength control still there
  await page.click('#glocke'); await page.click('#btnSens'); const kv = await page.evaluate(() => !document.getElementById('sensPanel').hidden && document.getElementById('sens').getBoundingClientRect().width > 100); need(kv, 'the strength slider is one tap away');
  await page.evaluate(() => { const g = document.getElementById('gl'), r = g.getBoundingClientRect(); g.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 3, isPrimary: true, clientX: 40, clientY: r.height * 0.6, bubbles: true, pointerType: 'touch' })); g.dispatchEvent(new PointerEvent('pointerup', { pointerId: 3, isPrimary: true, clientX: 40, clientY: r.height * 0.6, bubbles: true, pointerType: 'touch' })); });
  need(await page.evaluate(() => document.getElementById('sensPanel').hidden), 'a tap on the board closes the settings');
  console.log('errors', errs.filter((e) => !/ERR_FAILED/.test(e))); need(errs.filter((e) => !/ERR_FAILED/.test(e)).length === 0, 'no errors');
  console.log(ok ? 'ok' : 'FAILED'); await browser.close(); process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
