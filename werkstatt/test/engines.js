// Rechnen Chrome (V8) und Safari (JavaScriptCore) denselben Schuss bis auf die letzte Stelle gleich, auch bei verschiedener Bildrate?
// Aufruf: node werkstatt/test/engines.js. Braucht jsc (Ubuntu: apt install libjavascriptcoregtk-bin).
const probe = function (bild) {
  const K = globalThis.CrokCore, r = K.mulberry(7), r2 = K.mulberry(bild), aus = [];
  for (let n = 0; n < 400; n++) {
    const w = K.makeWorld(), zahl = Math.floor(r() * 12), s = n % 2;
    for (let i = 0; i < zahl; i++) { const x = Math.round((r() * 40 - 20) * 1e4) / 1e4, z = Math.round((r() * 40 - 20) * 1e4) / 1e4; if (!w.discs.some((d) => (d.x - x) * (d.x - x) + (d.z - z) * (d.z - z) < 14)) K.addDisc(w, i % 2, x, z); }
    const u = r() * 1.4 - 0.7, q = Math.sqrt(1 - u * u), v = 60 + r() * 400, z0 = (s ? -1 : 1) * q * K.C.R_LINE, x0 = u * K.C.R_LINE, tx = r() * 12 - 6 - x0, tz = r() * 12 - 6 - z0, l = Math.sqrt(tx * tx + tz * tz), d = K.addDisc(w, s, x0, z0);
    d.vx = tx / l * v; d.vz = tz / l * v; d.w = r() * 4 - 2; K.beginShot(w, d);
    for (let k = 0; k < 4000 && !K.atRest(w); k++) K.advance(w, bild * (0.5 + r2()));
    aus.push(w.discs.map((e) => [e.st, e.x, e.z].join()).join(';'));
  }
  return aus.join('\n');
};
if (typeof require === 'function') {
  const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process'), phys = path.resolve(__dirname, '../../physics.js');
  (0, eval)(fs.readFileSync(phys, 'utf8')); const chrome = probe(1 / 60).split('\n');
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'jsc-')), 'lauf.js'); fs.writeFileSync(f, fs.readFileSync(phys, 'utf8') + '\nprint((' + probe + ')(1/27));');
  const safari = execFileSync('jsc', [f], { maxBuffer: 1e8 }).toString().trim().split('\n'), anders = chrome.filter((z, i) => z !== safari[i]).length;
  console.log(anders ? 'FEHLER ' + anders + ' von ' + chrome.length + ' Schüssen verschieden' : 'ok   ' + chrome.length + ' Schüsse in V8 bei 60 und JavaScriptCore bei etwa 27 Bildern je Sekunde Ziffer für Ziffer gleich'); process.exit(anders ? 1 : 0);
}
