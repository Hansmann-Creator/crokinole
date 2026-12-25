/* node backe.mjs [Name …]   fotografiert die Gegenstände aus formen.js nach AUS/*.png; webp.py macht daraus ui/schmuck/*.webp.
   Braucht puppeteer-core und three neben sich (NODE_PATH-Ordner als MODULE). */
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const MOD = process.env.MODULE, req = createRequire(MOD + '/x.js'), p = (await import(req.resolve('puppeteer-core'))).default, HIER = path.dirname(new URL(import.meta.url).pathname), AUS = process.env.AUS;
const seite = `<script type="importmap">{"imports":{"three":"/three.js"}}</script><script type="module">
import * as THREE from 'three'; import { DINGE } from '/formen.js';
const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.setClearColor(0, 0);
/* das Licht der Stube: warm von links oben, ein kühler Hauch vom Fenster, dunkles Holz ringsum */
const u = new THREE.Scene(); u.background = new THREE.Color(0x6a452a); const feld = (x, y, z, w, h, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); u.add(m); };
feld(-6, 7, 6, 5, 4, 0xffd9a0, 9); feld(7, 3, 5, 2, 4, 0x9dbbff, 3); feld(0, -7, 3, 10, 4, 0xb06a34, 1.2); feld(-2, 2, 9, 1, 1, 0xffc070, 12); feld(3, -1, 9, 0.7, 0.7, 0xffc070, 9);
const env = new THREE.PMREMGenerator(r).fromScene(u, 0.02).texture;
window.mach = (name) => { const D = DINGE[name], M = D.mal || 3, s = new THREE.Scene(), birnen = []; s.environment = env; s.environmentIntensity = 1.05; const g = new THREE.Group(); D.bau(g, birnen); s.add(g);
  const l = new THREE.DirectionalLight(0xffe2b8, 2.3); l.position.set(D.w / 2 - 60, 90, 130); l.target.position.set(D.w / 2, -D.h / 2, 0); l.castShadow = true; l.shadow.mapSize.set(4096, 2048); const c = l.shadow.camera, R = Math.max(D.w, D.h) / 2 + 20; c.left = -R; c.right = R; c.top = 70; c.bottom = -70; c.far = 400; l.shadow.bias = -0.0006; l.shadow.normalBias = 0.3; l.shadow.radius = 3; s.add(l, l.target);
  const k = new THREE.OrthographicCamera(0, D.w, 0, -D.h, 0.1, 500); k.position.z = 200; r.setPixelRatio(1); r.setSize(D.w * M * 2, D.h * M * 2); r.render(s, k);
  const klein = document.createElement('canvas'); klein.width = D.w * M; klein.height = D.h * M; const x = klein.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(r.domElement, 0, 0, klein.width, klein.height); const aus = { [name]: klein.toDataURL() };
  if (D.licht) for (const t of [0, 1]) { const q = document.createElement('canvas'); q.width = D.w; q.height = D.h; const y = q.getContext('2d'); for (const [a, b, i] of birnen) if (i % 2 === t) { const R = name === 'kettelang' ? 17 : 11, v = y.createRadialGradient(a, -b, 0, a, -b, R); v.addColorStop(0, 'rgba(255,236,180,.95)'); v.addColorStop(0.2, 'rgba(255,205,110,.55)'); v.addColorStop(1, 'rgba(255,170,60,0)'); y.fillStyle = v; y.fillRect(a - R, -b - R, 2 * R, 2 * R); } if (t) { x.drawImage(q, 0, 0, klein.width, klein.height); aus[name] = klein.toDataURL(); } else aus[name + '-licht'] = q.toDataURL(); }
  return aus; }; window.namen = Object.keys(DINGE);
</script>`;
const srv = http.createServer((q, r) => { const f = { '/three.js': path.join(MOD, 'node_modules/three/build/three.module.min.js'), '/formen.js': HIER + '/formen.js' }[q.url]; r.writeHead(200, { 'content-type': f ? 'text/javascript' : 'text/html' }); r.end(f ? fs.readFileSync(f) : seite); }).listen(0);
const b = await p.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', headless: 'new', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), g = await b.newPage();
g.on('pageerror', (e) => console.log('ERR', e.message)); g.on('console', (m) => m.type() === 'error' && console.log(m.text()));
await g.goto('http://localhost:' + srv.address().port); await g.waitForFunction('window.namen'); fs.mkdirSync(AUS, { recursive: true });
for (const n of process.argv.length > 2 ? process.argv.slice(2) : await g.evaluate('namen')) { const o = await g.evaluate((n) => window.mach(n), n); for (const k in o) fs.writeFileSync(`${AUS}/${k}.png`, Buffer.from(o[k].split(',')[1], 'base64')); }
await b.close(); process.exit(0);
