/* The boards one can play on. They differ in wood, colour and ornament only: measures, lines, numbers and the way discs run are the
   same on all of them. Every board has the same number of pictures of the same size, so none costs more than another; game.js
   (legeBrett) keeps only the one in use.
   A new board: an entry here and a picture ui/brett<n>.webp (werkstatt/bretter/bild.js). All ten kinds of disc must show up well
   on it, and the numbers of the entries travel between two devices: append, never reorder. */
const AHORN = { along: 3, across: 64, rings: 19, warp: 1.1, warpF: 2.2, wobble: 0.7, ringMix: 0.42, pore: 0.14 };
const NUSS = { along: 2.4, across: 52, rings: 13, warp: 1.9, warpF: 1.7, wobble: 1.1, ringMix: 0.5, pore: 0.26 };
export const BRETTER = [
  { name: 'Ahorn', art: 'heller Klassiker mit Rand aus Mahagoni', saat: 1876, maser: AHORN, holz: ['#c79a5c', '#efd09a'], leim: ['#b98a4c', '#f6dcae', '#7a5226'], haar: ['#9a6c34', '#7d5226', '#f7e2b8'],
    linie: '#1d1008', aussen: 'rgba(92,52,20,.3)', zahl: 'rgba(46,24,8,.62)', z20: 3.9,
    rinne: ['#1c0f08', '#4a2a17'], rand: ['#3f1a0c', '#8f4a28'], kante: ['#e2bd82', '#b98a50', '#e6c48c', '#a87a44', '#dcb67c', '#b08048', '#e2bd82'], loch: [0x8a5d30, 0x3a2110], stift: 0xe6c06a },
  { name: 'Nussbaum', art: 'dunkles Holz mit eingelegtem Stern', saat: 4711, maser: NUSS, holz: ['#76502f', '#bb9061'], leim: ['#50331d', '#c39a6b', '#2c1509'], haar: ['#3d2010', '#2c1509', '#c08a55'],
    linie: '#f2dcab', aussen: 'rgba(24,9,2,.46)', zahl: 'rgba(250,230,188,.85)', z20: 5, zier: stern, ring: '#f2dcab',
    rinne: ['#0d0806', '#2b1a10'], rand: ['#120b08', '#3a261b'], ader: '#d9b36a', kante: ['#8a5a34', '#5a341c', '#93623a', '#4e2c17', '#855630', '#54301a', '#8a5a34'], loch: [0xb98a50, 0x24130a], stift: 0xe6c06a },
  { name: 'Tannengrün', art: 'bemalt, mit Eisblumen und Rand aus Eiche', saat: 1876, maser: AHORN, holz: ['#17473a', '#2f7560'], leim: ['#0f382c', '#3d8a72', '#082219'], haar: ['#0e3529', '#0a281f', '#63a78f'],
    linie: '#f6ead0', aussen: 'rgba(3,24,17,.5)', zahl: 'rgba(250,240,214,.86)', z20: 3.9, zier: eisblumen, ring: '#f6ead0',
    rinne: ['#0a1c16', '#1d3d32'], rand: ['#9a6a35', '#dcae6c'], ader: '#17473a', kante: ['#e2bd82', '#b98a50', '#e6c48c', '#a87a44', '#dcb67c', '#b08048', '#e2bd82'], loch: [0xc79a5c, 0x0c2019], stift: 0xe8edf2 }];
export const gibtBrett = (i) => Number.isInteger(i) && i >= 0 && i < BRETTER.length;

/* Ornaments. They are drawn below the lines and the numbers; p is the number of dots per centimetre, the middle is at 0, 0. */
function stern(ctx, p, C) {                      // a compass rose of light and dark veneer; its points show to the posts, the numbers stand between them
  const zack = (w, r, b, br, hell, dunkel) => {
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(w + s * br) * b * p, Math.cos(w + s * br) * b * p); ctx.lineTo(Math.sin(w) * r * p, Math.cos(w) * r * p); ctx.closePath();
      ctx.fillStyle = s < 0 ? hell : dunkel; ctx.fill(); ctx.stroke();
    }
  };
  ctx.lineWidth = 0.05 * p; ctx.strokeStyle = 'rgba(30,12,3,.75)'; ctx.lineJoin = 'round';
  for (let k = 0; k < 8; k++) zack((k + 0.5) * Math.PI / 4, C.R_15 - 1.1, 3.1, Math.PI / 8, 'rgba(236,204,146,.9)', 'rgba(150,86,38,.92)');
  for (let k = 0; k < 72; k++) {                 // the band outside the outer line: a string of small lozenges
    const w = (k + 0.5) * Math.PI / 36, r = (C.R_LINE + C.R_SURF) / 2 + 0.05; ctx.save(); ctx.rotate(w); ctx.translate(0, r * p); ctx.scale(1, 0.62); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = k % 2 ? 'rgba(236,204,146,.62)' : 'rgba(170,100,48,.75)'; ctx.fillRect(-0.42 * p, -0.42 * p, 0.84 * p, 0.84 * p); ctx.restore();
  }
}
function eisblumen(ctx, p, C) {                  // frost flowers, painted thinly enough for the grain to show through
  const blume = (r, dick, arme) => {
    ctx.lineWidth = dick * p; ctx.beginPath();
    for (let k = 0; k < arme; k++) {
      const w = (k + 0.5) * 2 * Math.PI / arme, sx = Math.sin(w), cz = Math.cos(w), an = (q, s, l) => { ctx.moveTo(sx * q * p, cz * q * p); ctx.lineTo((sx * q + Math.sin(w + s * 0.8) * l) * p, (cz * q + Math.cos(w + s * 0.8) * l) * p); };
      ctx.moveTo(sx * r * 0.22 * p, cz * r * 0.22 * p); ctx.lineTo(sx * r * p, cz * r * p);
      for (const s of [-1, 1]) { an(r * 0.42, s, r * 0.2); an(r * 0.6, s, r * 0.24); an(r * 0.79, s, r * 0.14); }
    }
    ctx.stroke();
  };
  ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(238,246,236,.42)'; blume(C.R_15 - 1.2, 0.17, 8);
  ctx.strokeStyle = 'rgba(238,246,236,.3)';
  const r = (C.R_10 + C.R_LINE) / 2; for (let k = 0; k < 8; k++) { const w = (k + 0.5) * Math.PI / 4; ctx.save(); ctx.translate(Math.sin(w) * r * p, Math.cos(w) * r * p); ctx.rotate(-w); blume(2.5, 0.12, 6); ctx.restore(); }
  ctx.fillStyle = 'rgba(246,234,208,.7)';
  for (let k = 0; k < 96; k++) { const w = (k + 0.5) * Math.PI / 48, r = (C.R_LINE + C.R_SURF) / 2 + 0.05; ctx.beginPath(); ctx.arc(Math.sin(w) * r * p, Math.cos(w) * r * p, (k % 4 ? 0.16 : 0.36) * p, 0, 6.2832); ctx.fill(); }
}

export function brettBilder(i, { K, canvasOf, texOf, woodField, paintWood, grain }) {
  const B = BRETTER[i], C = K.C, feld = woodField(1024, 1024, B.saat, B.maser);
  /* The playing surface: one piece of maple, as on a real board. All three scoring fields are the same wood and their
     numbers are equally strong: a disc may come to rest in any of them. Only the narrow band outside the outer line is
     stained a shade darker, because a disc touching that line is out. */
  const flaeche = () => {
    const S = 2048, c = canvasOf(S, S), ctx = c.getContext('2d'), rnd = K.mulberry(77), pp = S / (2 * C.R_SURF), m = S / 2;
    const ring = (r) => { ctx.beginPath(); ctx.arc(m, m, r * pp, 0, 6.2832); };
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(paintWood(feld, 1024, 1024, B.holz[0], B.holz[1]), 0, 0, S, S);
    let y = 0;                                                    // the boards the surface is glued from
    while (y < S) {
      const h = S * (0.1 + rnd() * 0.08);
      ctx.fillStyle = B.leim[rnd() < 0.5 ? 0 : 1]; ctx.globalAlpha = 0.05 + rnd() * 0.1; ctx.fillRect(0, y, S, h);
      ctx.globalAlpha = 0.16; ctx.fillStyle = B.leim[2]; ctx.fillRect(0, y, S, 1.5);
      y += h;
    }
    ctx.globalAlpha = 1;
    grain(ctx, S, rnd, 520, B.haar, 0.04, 0.16, 1.8, 7);
    ctx.save(); ring(C.R_SURF + 1); ring(C.R_LINE + C.LINE_W / 2); ctx.clip('evenodd'); ctx.fillStyle = B.aussen; ctx.fillRect(0, 0, S, S); ctx.restore();      // outside the outer line
    let g = ctx.createRadialGradient(m, m, (C.R_SURF - 1.6) * pp, m, m, C.R_SURF * pp);        // the surface darkens a little towards its edge
    g.addColorStop(0, 'rgba(40,20,6,0)'); g.addColorStop(1, 'rgba(40,20,6,.3)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    if (B.zier) { ctx.save(); ctx.translate(m, m); B.zier(ctx, pp, C); ctx.restore(); }
    ctx.strokeStyle = B.linie; ctx.lineCap = 'butt';
    ctx.lineWidth = Math.max(4, C.LINE_W * pp);
    for (const r of [C.R_15, C.R_10, C.R_LINE]) { ring(r); ctx.stroke(); }
    for (let k = 0; k < 4; k++) {
      const a = (45 + 90 * k) * Math.PI / 180, sx = Math.sin(a), cz = Math.cos(a);
      ctx.beginPath(); ctx.moveTo(m + C.R_10 * pp * sx, m + C.R_10 * pp * cz); ctx.lineTo(m + C.R_LINE * pp * sx, m + C.R_LINE * pp * cz); ctx.stroke();
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = B.zahl;
    ctx.font = '700 ' + (2.1 * pp).toFixed(0) + 'px Georgia, "Times New Roman", serif';
    for (const [t, r] of [['5', (C.R_10 + C.R_LINE) / 2], ['10', (C.R_15 + C.R_10) / 2], ['15', 6.1]]) for (const s of [-1, 1]) ctx.fillText(t, m + s * r * pp, m);
    ctx.font = '700 ' + (1.5 * pp).toFixed(0) + 'px Georgia, "Times New Roman", serif';
    for (const s of [-1, 1]) ctx.fillText('20', m, m + s * B.z20 * pp);          // above and below the hole
    for (const p of K.PEGS) {                                      // each post stands in a soft shadow of its own
      const px = m + p.x * pp, pz = m + p.z * pp;
      g = ctx.createRadialGradient(px, pz, C.R_PEG * pp * 0.8, px, pz, C.R_PEG * pp * 3.2);
      g.addColorStop(0, 'rgba(20,9,2,.6)'); g.addColorStop(1, 'rgba(20,9,2,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, pz, C.R_PEG * pp * 3.2, 0, 6.2832); ctx.fill();
    }
    g = ctx.createRadialGradient(m, m, C.R_HOLE * pp, m, m, (C.R_HOLE + 1.1) * pp);              // and the rim of the hole is worn a little darker
    g.addColorStop(0, 'rgba(30,14,4,.55)'); g.addColorStop(1, 'rgba(30,14,4,0)');
    ctx.fillStyle = g; ring(C.R_HOLE + 1.1); ctx.fill();
    if (B.ring) { ring(C.R_HOLE + 0.17); ctx.lineWidth = 0.34 * pp; ctx.strokeStyle = B.ring; ctx.stroke(); }       // on dark wood an inlaid ring shows where the hole is
    return texOf(c);
  };
  const relief = () => {               // the grain can be felt under the lacquer: light catches it at a low angle
    const c = canvasOf(1024, 1024), ctx = c.getContext('2d'), im = ctx.createImageData(1024, 1024), p = im.data;
    for (let i = 0, j = 0; i < feld.length; i++, j += 4) { const v = 255 * feld[i]; p[j] = p[j + 1] = p[j + 2] = v; p[j + 3] = 255; }
    ctx.putImageData(im, 0, 0);
    return texOf(c, { data: true });
  };
  const rinne = () => {
    const S = 512, c = paintWood(woodField(S, S, 11, { along: 3, across: 40, rings: 12, warp: 1, warpF: 2, wobble: 0.7, ringMix: 0.45, pore: 0.2 }), S, S, B.rinne[0], B.rinne[1]);
    const ctx = c.getContext('2d'), m = S / 2, pp = S / (2 * (C.R_DITCH + 0.4));
    for (const [r, w] of [[C.R_SURF, 2.2], [C.R_DITCH, 2.2]]) {     // darker where floor meets wall
      const g = ctx.createRadialGradient(m, m, (r - w) * pp, m, m, (r + w) * pp);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    }
    return texOf(c);
  };
  const kante = () => {                // the edge of the playing surface shows its layers
    const c = canvasOf(8, 64), ctx = c.getContext('2d');
    B.kante.forEach((col, i, a) => { ctx.fillStyle = col; ctx.fillRect(0, i * 64 / a.length, 8, 64 / a.length + 1); });
    return texOf(c, { repeat: [1, 1] });
  };
  const rand = () => {
    const c = paintWood(woodField(1024, 128, 23, { along: 2.2, across: 15, rings: 5.5, warp: 0.9, warpF: 1.6, wobble: 0.8, ringMix: 0.45, pore: 0.26 }), 1024, 128, B.rand[0], B.rand[1], 1.25);
    if (B.ader) { const x = c.getContext('2d'); x.fillStyle = B.ader; x.fillRect(0, 58, 1024, 3); }        // a string of inlay along the middle of the rail's top
    return texOf(c, { repeat: [4, 1], mirror: true });
  };
  return { feld: flaeche(), relief: relief(), rinne: rinne(), kante: kante(), rand: rand() };
}
