/* Am Tisch: Ein Gerät liegt flach zwischen zwei Leuten. Hier entsteht, was jeder an seinem Ende sieht und drückt; Kamera, Seitenwechsel und
   die Frage, wessen Finger zählt, stehen in game.js (tischPose, tischFremd).
   - Beide Hälften sind gleich gebaut und stehen füreinander auf dem Kopf. Links steht immer der eigene Stand.
   - Der Zettel liegt am äußersten Rand: Dort beginnt kein Schuss, und die Ränder des Geräts gehören ohnehin dem Betriebssystem.
   - Alles, was das Spiel zu sagen hat, steht auf diesem Zettel, für jeden aufrecht: Hinweise, Ergebnis der Runde, Pause.
   Braucht window.__szene aus game.js, das einmal je Bild takt() ruft. */
import { spruch, gibt, nummer, gerufen, wuerfle, beschrifte, dauer } from './sprueche.js';
const S = window.__szene, $ = (i) => document.getElementById(i), D = document, wurzel = $('tisch');
const ZCH = {
  flick: '<svg viewBox="0 0 24 24"><circle cx="16.5" cy="12" r="5"/><path d="M2.5 12H8M4.5 7.5h5M4.5 16.5h5"/></svg>',
  blick: '<svg viewBox="0 0 24 24"><path d="M12 3v18M3 12h18M9.5 5.5L12 3l2.5 2.5M9.5 18.5L12 21l2.5-2.5M5.5 9.5L3 12l2.5 2.5M18.5 9.5L21 12l-2.5 2.5"/></svg>',
  emo: document.querySelector('#btnEmo svg').outerHTML,      // dasselbe bunte Gesicht wie in den anderen Spielarten
  zu: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  teil: '<svg viewBox="0 0 24 24"><rect x="6" y="3" width="12" height="18" rx="2"/><path d="M6 12h12"/></svg>',
  menu: '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>'
};
/* offen: '' der Stand, 'emo' die Gesichter oder die sechs Sprüche der eigenen Figur, 'pause' Menü an diesem Ende */
const seiten = [0, 1].map((s) => {
  const el = D.createElement('div'); el.className = 'tS s' + s;
  el.innerHTML = `<div class="tFig" aria-hidden="true"><img alt=""><i></i></div><div class="tInnen">
    <div class="tK"><div><button type="button" class="tUm" aria-label="Umsehen und Stein verschieben" aria-pressed="false"><span>${ZCH.flick}</span><span>${ZCH.blick}</span></button></div>
      <div><button type="button" class="tR tKatze" aria-label="Katze streicheln" hidden><span aria-hidden="true">🐱</span><i aria-hidden="true">🤚</i></button><button type="button" class="tR tEmoAuf" aria-label="Emote zeigen" aria-expanded="false">${ZCH.emo}</button><button type="button" class="tR tMenu" aria-label="Pause und Menü">${ZCH.menu}</button></div></div>
    <div class="tEmo" hidden></div>
    <div class="tZ"><div class="tStand"><div class="tW"><img alt=""><div><b></b><i></i></div></div><div class="tM"><strong></strong><small class="stand" role="img"></small></div><div class="tW er"><img alt=""><div><b></b><i></i></div></div></div>
      <div class="tBlatt" hidden></div><div class="tSagt" role="status"></div></div></div>`;
  wurzel.append(el); const q = (c) => el.querySelector(c);
  return { s, el, q, offen: '', key: '', emoAt: -1e4, sagtT: 0, figT: 0 };
});
/* Ein Knopf zählt nicht, während gerade geschnipst wird: Dann war es der Handballen. */
function druck(knopf, fn) { knopf.addEventListener('click', () => { if (S.ptr.mode === 'stroke' && S.ptr.moved > 12) return; S.snd.resume(); S.snd.ui(); S.keepAwake(); fn(); }); }
const seite = (p, was) => { p.offen = p.offen === was ? '' : was; p.key = ''; stille(p); };
for (const p of seiten) {
  druck(p.q('.tUm'), () => { if (S.seat() === p.s) S.setMode(S.G.mode === 'view' ? 'flick' : 'view'); });
  druck(p.q('.tKatze'), () => S.katze.streichle(p.s));
  druck(p.q('.tEmoAuf'), () => { if (!p.offen && hand(1 - p.s)) emote(p, HIN); else seite(p, 'emo'); }); druck(p.q('.tMenu'), () => seite(p, 'pause'));
  S.EMO.forEach((e, i) => { const b = D.createElement('button'); b.type = 'button'; b.textContent = e; b.setAttribute('aria-label', S.EMO_NAME[i]); druck(b, () => emote(p, i)); p.q('.tEmo').append(b); });
  for (let i = 0; i < 6; i++) { const b = D.createElement('button'); b.type = 'button'; b.className = 'wort'; druck(b, () => emote(p, nummer(figur(p.s), i))); p.q('.tEmo').append(b); }
  { const b = D.createElement('button'); b.type = 'button'; b.className = 'tNeu'; b.textContent = '🎲'; b.setAttribute('aria-label', 'Andere Sprüche'); druck(b, () => { wuerfle(figur(p.s)); beschrifte([...p.q('.tEmo').querySelectorAll('.wort')], figur(p.s)); }); p.q('.tEmo').append(b); }
  { const b = D.createElement('button'); b.type = 'button'; b.className = 'tUmE'; b.innerHTML = S.UMZCH; b.setAttribute('aria-label', 'Sprüche zeigen'); druck(b, () => { const an = p.q('.tEmo').classList.toggle('worte'); b.setAttribute('aria-label', an ? 'Gesichter zeigen' : 'Sprüche zeigen'); }); p.q('.tEmo').append(b); }
  { const b = D.createElement('button'); b.type = 'button'; b.className = 'tZu'; b.innerHTML = ZCH.zu; b.setAttribute('aria-label', 'Schließen'); druck(b, () => seite(p, '')); p.q('.tEmo').append(b); }
}

$('gl').addEventListener('pointerdown', () => { for (const p of seiten) if (p.offen === 'emo') seite(p, ''); });          // wer weiterspielt, will keine Gesichter mehr

/* ---------- Figuren ---------- */
const figur = (s) => { const w = window.__sitz ? window.__sitz.wahl() : 'frida'; return s === 0 || !window.__sitz ? w : window.__sitz.andere(w); };
/* High Five: Wer die Hand hinhält, wartet. Drückt die andere Seite in der Zeit auch, schlagen beide Figuren ein. Eine eigene Hand kommt hier
   nicht ins Bild: Es gibt nur einen Bildschirm, und gegenüber sitzt ein echter Mensch. */
const HIN = 16, JA = 17, bis = [0, 0], hand = (s) => bis[s] > performance.now();
function ein() {
  const z = window.__sitz; bis[0] = bis[1] = 0; for (const p of seiten) p.q('.tFig').className = 'tFig'; if (!z) return;
  for (const s of [0, 1]) if (S.geteilt()) z.emoVon(s, JA); else z.eigenes(JA, s);
  setTimeout(() => { S.snd.klatsch(); S.buzz([24, 30, 10]); }, 450);
}
function emote(p, i) {
  const jetzt = performance.now(); p.offen = ''; p.key = ''; if (i === HIN && hand(1 - p.s)) { p.emoAt = jetzt; ein(); return; } if (jetzt - p.emoAt < S.EMO_PAUSE) return; p.emoAt = jetzt; S.katze.hoert(p.s); if (i === HIN) { bis[p.s] = jetzt + 6300; seiten[1 - p.s].key = ''; setTimeout(() => { seiten[1 - p.s].key = ''; }, 6400); }
  if (gibt(i)) { rufe(p, spruch(figur(p.s), i)); gerufen(figur(p.s), i); }
  if (S.geteilt() && window.__sitz && window.__sitz.emoVon(p.s, i)) return;                          // geteilter Bildschirm: Die Figur sitzt dem anderen immer gegenüber
  if (!S.geteilt() && S.platz() === 1 - p.s && S.cs.el < 1.35 && window.__sitz && window.__sitz.emo(i)) return;      // der andere sieht sich gerade um: Dann sitzt die Figur ihm wirklich gegenüber und spielt es selbst
  if (!S.geteilt() && window.__sitz && window.__sitz.eigenes(i, p.s)) return;                                        // sonst erscheint sie am Rand der Person, die getippt hat, für sie aufrecht
  if (gibt(i)) return;
  const f = p.q('.tFig'); f.firstElementChild.src = figur(p.s) + '.jpg'; f.lastElementChild.textContent = S.EMO[i];
  f.className = 'tFig'; void f.offsetWidth; f.className = 'tFig go e' + i; clearTimeout(p.figT); p.figT = setTimeout(() => { f.className = 'tFig'; }, 2500);
}

/* ---------- Hinweise ----------
   wem: 0 oder 1 nur für diese Seite, sonst für beide. Ein großes Wort („20!“) lässt der nächste Hinweis ausreden. */
let ruhe = 0;
function stille(p) { clearTimeout(p.sagtT); p.q('.tSagt').className = 'tSagt'; }
function sagt(text, dauer, wem = -1, gross = false) {
  const wart = gross ? 0 : Math.max(0, ruhe - performance.now()); if (gross) ruhe = performance.now() + dauer * 1000;
  for (const p of seiten) {
    if (wem >= 0 && wem !== p.s) continue;
    clearTimeout(p.sagtT);
    p.sagtT = setTimeout(() => { if (p.offen === 'pause' || S.TI.ende) return; const e = p.q('.tSagt'); e.textContent = text; e.className = 'tSagt an' + (gross ? ' gross' : ''); p.sagtT = setTimeout(() => { e.className = 'tSagt'; }, dauer * 1000); }, wart);
  }
}

/* Ein Spruch: Er steht als Sprechblase auf dem Zettel der anderen Person, neben dem Gesicht dessen, der ihn ruft */
function rufe(von, text) {
  const p = seiten[1 - von.s]; if (p.offen === 'pause' || S.TI.ende) return;
  clearTimeout(p.sagtT); const e = p.q('.tSagt'), im = D.createElement('img'), b = teil('span', 'ruf an' + (text.length > 20 ? ' lang' : ''), text); im.src = figur(von.s) + '.jpg'; im.alt = ''; im.style.setProperty('--per', `var(--p${von.s})`);
  e.replaceChildren(im, b); e.className = 'tSagt an ruft'; p.sagtT = setTimeout(() => { e.className = 'tSagt'; }, dauer(text));
}

/* ---------- was auf dem Zettel steht ---------- */
const name = (p, s) => (s === p.s ? 'Du' : S.nameOf(s)), verb = (p, s) => (s === p.s ? 'gewinnst' : 'gewinnt');
const knopf = (text, fn, cls = '') => { const b = D.createElement('button'); b.type = 'button'; b.textContent = text; b.className = cls; druck(b, fn); return b; };
const teil = (tag, cls, text) => { const e = D.createElement(tag); e.className = cls; if (text !== undefined) e.textContent = text; return e; };
function ergebnis(p, M) {
  const r = M.res, ich = p.s, er = 1 - ich, ende = M.phase === 'matchEnd', w = r.add[0] === r.add[1] ? -1 : r.add[0] > r.add[1] ? 0 : 1, gw = r.gw >= 0 ? r.gw : -1, sieger = ende ? S.Modi.sieger(M) : gw >= 0 ? gw : w;
  const titel = ende ? name(p, sieger) + ' ' + verb(p, sieger) + (M.modus === 'match' ? ' das Match!' : ' die Partie!') : gw >= 0 ? name(p, gw) + ' ' + verb(p, gw) + ' das ' + S.Modi.spielNr(M) + '. Spiel' : w < 0 ? 'Runde ' + M.round + ': unentschieden' : name(p, w) + ' ' + verb(p, w) + ' Runde ' + M.round;
  const erg = teil('div', 'tErg'); erg.append(teil('span', r.tot[ich] > r.tot[er] ? 'vorn' : '', r.tot[ich]), teil('small', '', 'zu'), teil('span', r.tot[er] > r.tot[ich] ? 'vorn' : '', r.tot[er]));
  const wahl = teil('div', 'tWahl'); if (ende) wahl.append(knopf('Zum Menü', () => $('roundMenu').click())); const ok = S.TI.ok, los = knopf(ok[ich] ? 'Warte auf ' + S.nameOf(er) : S.Modi.knopf(M), () => S.tischOk(ich), 'haupt'); los.disabled = ok[ich]; wahl.append(los);      // weiter geht es, wenn beide Enden zugestimmt haben
  const stand = M.modus === 'match' ? ' Zähler ' + M.pts[ich] + ' : ' + M.pts[er] + '.' : '';
  return [teil('h3', sieger < 0 ? '' : sieger === ich ? 'i' : 'e', titel), erg, teil('p', '', S.Modi.ergebnis(gedreht(M, ich), (s) => name(p, s ? er : ich)) + (ende || gw >= 0 ? '' : stand) + (ok[er] && !ok[ich] ? ' ' + S.nameOf(er) + ' ist bereit.' : '')), wahl];
}
/* Dieselbe Partie, vom Platz ich aus erzählt: das Eigene zuerst */
function gedreht(M, ich) { if (!ich) return M; const k = (a) => [a[1], a[0]]; return { ...M, pts: k(M.pts), games: k(M.games), res: { ...M.res, add: k(M.res.add), tot: k(M.res.tot), gw: M.res.gw >= 0 ? 1 - M.res.gw : -1 } }; }
function pause(p) {
  const wahl = teil('div', 'tWahl'), zu = () => { p.offen = ''; p.key = ''; }, nochmal = knopf('Letzter Schuss', () => { zu(); S.askReplay(); }); nochmal.disabled = !S.canReplay();
  const teilen = teil('button', 'tTeil'); teilen.type = 'button'; teilen.innerHTML = ZCH.teil; teilen.append(S.geteilt() ? 'Ein gemeinsames Bild' : 'Bildschirm teilen'); teilen.disabled = S.G.phase === 'moving' || !!S.replay(); druck(teilen, () => { zu(); S.teile(!S.geteilt()); });
  wahl.append(teilen, nochmal, knopf('Einstellungen', () => { zu(); $('sensPanel').style.setProperty('--tDreh', S.drehung(p.s) + 'deg'); $('sensPanel').hidden = false; }), knopf('Zum Menü', () => { zu(); $('btnMenu').click(); }), knopf('Weiterspielen', zu, 'haupt'));
  return [teil('h3', '', 'Pause'), wahl];
}
function male(p, M, brett) {
  const { q } = p, ich = p.s, er = 1 - ich, play = M.phase === 'play', dran = play && M.turn === ich, ende = S.TI.ende && !!M.res, blatt = p.offen === 'pause' ? 'pause' : ende ? 'ende' : '', frei = !S.replay();
  const jetzt = [0, 1].map((s) => (play || !M.res ? brett[s] + 20 * M.tw[s] : M.res.tot[s])), satt = performance.now() - p.emoAt < S.EMO_PAUSE;
  const an = S.Modi.anzeige(gedrehtStand(M, ich)), klein = an.mitte, k = JSON.stringify([jetzt, M.left, M.turn, M.phase, M.v, klein, p.offen, blatt, frei, S.G.mode, satt, S.canReplay(), S.geteilt(), S.G.phase === 'moving', figur(0), ende, S.TI.ok, S.nameOf(0), S.nameOf(1)]);
  if (k === p.key) return; const erst = p.key === ''; p.key = k;
  if (dran && !p.el.classList.contains('dran') && !erst) { p.el.classList.remove('wechsel'); void p.el.offsetWidth; p.el.classList.add('wechsel'); }
  p.el.classList.toggle('dran', dran);
  const wer = [[q('.tW:not(.er)'), ich], [q('.tW.er'), er]];
  for (const [e, s] of wer) { const bild = figur(s) + '.jpg', im = e.querySelector('img'); if (im.getAttribute('src') !== bild) im.src = bild; e.querySelector('b').textContent = jetzt[s]; e.querySelector('i').style.setProperty('--n', M.left[s]); }
  const zeile = q('.tM strong'), text = !frei ? 'Wiederholung' : !play ? 'Runde aus' : dran ? 'Du bist dran' : S.nameOf(M.turn) + ' ist dran';
  zeile.textContent = text; zeile.style.fontSize = text.length > 14 ? (280 / text.length).toFixed(1) + 'px' : '';      // ein langer Name rückt nicht an die Zahlen
q('.tM small').innerHTML = klein; q('.tM small').setAttribute('aria-label', an.sagt);
  const um = q('.tUm'); um.setAttribute('aria-pressed', String(S.G.mode === 'view')); um.disabled = !dran;
  q('.tK').hidden = p.offen === 'emo' || !!blatt; q('.tEmo').hidden = p.offen !== 'emo' || !!blatt; beschrifte([...q('.tEmo').querySelectorAll('.wort')], figur(ich)); q('.tEmoAuf').disabled = satt && !hand(1 - p.s); q('.tEmoAuf').classList.toggle('schlagEin', hand(1 - p.s)); q('.tEmoAuf').setAttribute('aria-label', hand(1 - p.s) ? 'High Five annehmen' : 'Emote zeigen'); q('.tEmoAuf').setAttribute('aria-expanded', String(p.offen === 'emo'));
  q('.tStand').hidden = !!blatt; const b = q('.tBlatt'); b.hidden = !blatt;
  if (blatt) { stille(p); b.replaceChildren(...(blatt === 'pause' ? pause(p) : ergebnis(p, M))); } else b.textContent = '';
}
const gedrehtStand = (M, ich) => (ich ? { ...M, pts: [M.pts[1], M.pts[0]], games: [M.games[1], M.games[0]], won: (M.won || []).map((w) => (w === 2 ? 2 : 1 - w)) } : M);

/* ---------- wo es liegt ---------- */
const probe = D.createElement('div'); probe.style.cssText = 'position:absolute;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; wurzel.append(probe);
const strich = D.createElement('div'); strich.className = 'tStrich'; wurzel.prepend(strich);
let lage = '', n = 0;
function legen() {
  const { W, H, g } = S.view, k = [W, H, g, S.TI.dreh].join(); if (k === lage) return; lage = k;
  const c = getComputedStyle(probe), rand = { 0: c.paddingBottom, 90: c.paddingLeft, 180: c.paddingTop, 270: c.paddingRight }, breit = Math.min(W, H) / g, hoch = Math.max(W, H) / 2 / g;
  strich.style.cssText = W > H ? 'left:50%;top:0;bottom:0;width:6px;translate:-50% 0;--ri:90deg' : 'top:50%;left:0;right:0;height:6px;translate:0 -50%;--ri:180deg';
  for (const p of seiten) { const d = S.drehung(p.s); p.el.style.cssText = `left:${W / 2 - breit / 2}px;top:${H / 2}px;width:${breit}px;height:${hoch}px;transform:rotate(${d}deg) scale(${g});--rand:${(parseFloat(rand[d]) || 0) / g}px`; }
}
let da = false;
function takt() {
  const M = S.M(); if (!S.tisch() || !M) { if (da) { da = false; for (const p of seiten) { p.offen = ''; stille(p); } } return; }
  if (!da) { da = true; lage = ''; for (const p of seiten) p.key = ''; }
  legen(); { const kz = S.katze.da() && M.phase === 'play'; for (const p of seiten) { const b = p.q('.tKatze'); if (b.hidden === kz) b.hidden = !kz; } } if (n++ % 3) return;
  const brett = S.K.boardScore(S.world()); for (const p of seiten) male(p, M, brett);
}
window.__tisch = { takt, sagt, emote: (s, i) => emote(seiten[s], i) };
