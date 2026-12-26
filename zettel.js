/* Was man vom Stand der Partie sieht:
   - Oben hängt die Schiefertafel (#zPin): Namen, Punkte, gewonnene Runden und Spiele, und wer dran ist.
   - Vorn auf dem Tuch liegen die eigenen Steine, die man noch hat, als echte Steine.
   - Am Rundenende blickt man von oben aufs Brett, und an jedem Stein steht sein Wert.
   Braucht window.__szene aus game.js, das seinerseits einmal je Bild takt() ruft. */
const S = window.__szene, { THREE, scene } = S, D = document, $ = (i) => D.getElementById(i);

/* ---------- Farben aus den Steinen: --i dunkel genug für Papier, --h hell genug für die Schiefertafel, --b satt für einen Hintergrund ---------- */
const farbe = new THREE.Color(), hsl = {};
const css = (n) => getComputedStyle(D.documentElement).getPropertyValue(n).trim();
function farben() {
  [css('--p0') || '#4c9bff', css('--p1') || '#ff6455'].forEach((h, i) => {
    farbe.set(h).getHSL(hsl); const matt = hsl.s < 0.35, setz = (n, s, l) => D.documentElement.style.setProperty(n + i, '#' + farbe.setHSL(hsl.h, Math.min(1, s), l).getHexString());
    const { s, l } = hsl; setz('--i', s * (s < 0.2 ? 1 : 1.15), matt ? (l > 0.75 ? 0.36 : 0.16) : 0.27); farbe.set(h).getHSL(hsl); setz('--h', s, Math.max(l, matt ? 0.78 : 0.72)); farbe.set(h).getHSL(hsl); setz('--b', s * 0.8, matt ? 0.3 : 0.36);
  });
}

function stand() {                              // was die laufende Runde ergäbe, wenn sie jetzt endete, und der Stand der Partie im jeweiligen Modus (modi.js)
  const M = S.M(); if (!M) return null;
  const play = M.phase === 'play', brett = S.K.boardScore(S.world());
  return { play, jetzt: play || !M.res ? [0, 1].map((s) => brett[s] + 20 * M.tw[s]) : M.res.tot.slice(), an: S.Modi.anzeige(M), pts: M.pts.slice(), left: M.left.slice(), tw: M.tw.slice(), turn: play ? M.turn : -1, namen: [0, 1].map(S.nameOf), weg: M.mode === 'online' && !S.net.opp };
}
/* ---------- die Schiefertafel oben (#zPin) ---------- */
const pin = $('zPin'); let pinDran = -1;
function pinne(z, u) {
  const t = z ? z.turn : -1; pin.classList.toggle('ueben', !z); pin.classList.toggle('zug', t >= 0); pin.disabled = !z;
  if (!z) { pinDran = -1; pin.innerHTML = [['im Loch', u[0]], ['Schüsse', u[1]], ['Serie', u[2]]].map(([n, w], i) => `<div class="${i === 1 ? 'mitte' : ''}"><b>${w}</b><small>${n}</small></div>`).join(''); return; }
  /* Am Zug: der ganze Satz, wenn er hineinpasst, sonst der Name allein; Farbe und goldener Rand sagen es ohnehin */
  const wer = (s) => { const n = z.namen[s]; return t !== s ? n : [n + (n === 'Du' ? ' bist dran' : ' ist dran'), n + ' dran', n].find((q) => q.length <= 13) || n; };
  const seite = (s) => { const w = wer(s); return `<div class="i${s}${t === s ? ' dran' : ''}"><span class="name" style="--l:${Math.max(4, w.length)}">${w}</span><b>${z.jetzt[s]}</b><i style="--n:${z.left[s]}"></i></div>`; };
  pin.innerHTML = seite(0) + `<div class="mitte${z.weg ? ' weg' : ''}">${z.weg ? '<span>nicht</span><span>verbunden</span>' : `<span class="stand" role="img" aria-label="${z.an.sagt}">${z.an.mitte}</span>`}</div>` + seite(1);
  if (t !== pinDran) { pinDran = t; pin.classList.remove('wechsel'); if (t >= 0) { void pin.offsetWidth; pin.classList.add('wechsel'); } }
}

/* ---------- der eigene Vorrat: die Steine, die man noch hat, liegen vorn auf dem Tuch ----------
   Einmal je Bildschirmgröße wird gemessen, wo sie vom normalen Sitz aus zwischen Umschalter und Glocke liegen; dort bleiben sie. Höchstens zwei
   übereinander. Der Stein, der gerade gespielt wird, liegt schon auf der Linie und fehlt hier. */
const vorrat = new THREE.Group(); vorrat.visible = false; scene.add(vorrat);
const stapel = [...Array(8)].map(() => { const m = new THREE.Mesh(S.discGeo); m.castShadow = m.receiveShadow = true; m.visible = false; vorrat.add(m); return m; });
const auge = new THREE.PerspectiveCamera(), v = new THREE.Vector3(); let fuer = '', plaetze = [], vKey = '';
function auflegen() {
  const { W, H } = S.view, k = W + 'x' + H + ':' + S.view.shift.toFixed(1) + $('glocke').hidden; if (k === fuer) return; fuer = k; vKey = ''; plaetze = [];
  S.heim(auge); const y = S.TABLE_Y + S.C.H_DISC / 2, links = $('modeBtn').getBoundingClientRect(), rechts = $('glocke').getBoundingClientRect(), quer = W > H;
  const punkt = (px, py) => { v.set(px / W * 2 - 1, 1 - py / H * 2, 0.5).unproject(auge).sub(auge.position); const t = (y - auge.position.y) / v.y; return [auge.position.x + v.x * t, auge.position.z + v.z * t]; };
  const gross = (x, z) => { const a = v.set(x - S.C.R_DISC, y, z).project(auge).x; return (v.set(x + S.C.R_DISC, y, z).project(auge).x - a) / 2 * W; };
  let py = links.top + links.height * 0.56, [mx, mz] = punkt((links.right + rechts.left) / 2, py); const b = gross(mx, mz), frei = rechts.left - links.right - 14, s = Math.min(0.9, frei / 4 / (b * 1.06)); vorrat.userData.s = s;
  for (let i = 0; i < 4; i++) { const px = quer ? rechts.left - 12 - b * s * (0.5 + 1.06 * (3 - i)) : (links.right + rechts.left) / 2 + (i - 1.5) * b * s * 1.06, [x, z] = punkt(px, py); if (Math.hypot(x, z) > S.R_OUT + S.C.R_DISC * s) plaetze.push([x, z]); }
}
function lege(M) {
  const seite = S.seat(), d = S.G.aimDisc, n = M ? Math.max(0, M.left[seite] - (d && d.owner === seite || S.G.phase === 'moving' && M.turn === seite ? 1 : 0)) : 0, da = !!M && M.phase === 'play' && plaetze.length > 1;
  const k = [n, seite, M && M.steine, da].join(); if (k === vKey) return; vKey = k; const m = plaetze.length, s = vorrat.userData.s;
  stapel.forEach((o, i) => { o.visible = da && i < Math.min(n, 2 * m); if (!o.visible) return; const oben = i >= m, [x, z] = plaetze[i % m]; o.material = S.discMat(seite); o.scale.setScalar(s); o.rotation.y = i * 1.7; o.position.set(x + (oben ? 0.25 : 0), S.TABLE_Y + S.C.H_DISC * s * (oben ? 1.5 : 0.5), z + (oben ? -0.2 : 0)); });
  S.dirty();
}

/* ---------- die Werte an den Steinen ---------- */
const marken = $('zMarken');
function markenBauen(mal = 1) {                 // mal 2: jede Hälfte des geteilten Bildschirms bekommt ihre eigenen
  marken.textContent = ''; const L = [];
  for (const d of S.world().discs) { if (d.st !== S.K.BOARD || d === S.G.aimDisc) continue; const w = S.K.zoneValue(d); if (!w) continue; for (let s = 0; s < mal; s++) { const e = D.createElement('b'); e.className = 'i' + d.owner; e.textContent = w; e.style.setProperty('--r', ((d.x * 7) % 9) + 'deg'); marken.append(e); L.push([e, d, s]); } }
  return L;
}

/* ---------- einmal je Bild ---------- */
let n = 0, key = '', cKey = '', ende = '', liste = [];
function takt(dt) {
  if (n++ % 10 === 0) { const ck = css('--p0') + css('--p1'); if (ck !== cKey) { cKey = ck; farben(); } }
  const tisch = S.tisch(), M = S.M(), z = stand(), menu = $('menu').classList.contains('open');
  const rund = !!z && !z.play && ($('round').classList.contains('open') || (tisch && S.TI.ende)), da = !tisch && !!M && !rund && !menu && !$('app').classList.contains('bare');
  const rk = rund ? S.view.W + 'x' + S.view.H + (tisch ? 'T' + S.TI.dreh + S.geteilt() : '') : '';      // auch neu, wenn das Handy dabei gedreht wird
  if (rk !== ende) {                          // Rundenende: aufstehen und von oben schauen; danach wieder hinsetzen
    ende = rk;
    if (rund && tisch) { S.resetView(); liste = markenBauen(S.geteilt() ? 2 : 1); for (const [e, d, s] of liste) e.style.setProperty('--r', S.drehung(S.geteilt() ? s : d.owner) + ((d.x * 7) % 9) + 'deg'); }      // jeder liest die Werte seiner Steine aufrecht
    else if (rund) { Object.assign(S.cs, { sxT: 0, elT: 1.2, fwT: S.view.W > S.view.H ? 0.36 : 0, fx: 0, fz: 0, pxT: 0, pzT: S.view.W > S.view.H ? 0 : 20 }); liste = markenBauen(); }
    else { liste = []; marken.textContent = ''; S.resetView(); }
  }
  /* Quer liegt die Tafel mit dem Ergebnis rechts: Brett und Figur rücken so lange nach links. */
  { const ziel = S.view.W > S.view.H && (S.view.H < 600 || S.view.W >= 900) && rund && !tisch ? S.view.W * 0.23 : 0, v0 = S.view.seit || 0; S.view.seit = Math.abs(ziel - v0) < 0.5 ? ziel : v0 + (ziel - v0) * (1 - Math.exp(-dt * 9)); }
  if (ende) for (const [e, d, s] of liste) { const p = tisch && S.geteilt() ? S.vonSeite(s, () => S.toScreen(d.x, 1, d.z)) : S.toScreen(d.x, 1, d.z); e.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%) rotate(var(--r))`; }
  if (vorrat.visible !== da) { vorrat.visible = da; S.dirty(); } if (da) { auflegen(); lege(M); }
  const u = [S.G.tw, S.G.shots, S.G.streak], k = z ? JSON.stringify(z) : 'u' + u;
  if (!tisch && !menu && k !== key) { key = k; pinne(z, u); }
}
window.__zettel = { takt, vorrat };
