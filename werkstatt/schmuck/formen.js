/* Der Weihnachtsschmuck der Bedienoberfläche als kleine 3D-Gegenstände. backe.mjs fotografiert sie von vorn und legt die
   Bilder nach ui/schmuck/. Eine Einheit ist ein CSS-Pixel, y zeigt nach oben, 0/0 ist die linke obere Ecke des Bildes (y also negativ). */
import * as THREE from 'three';
let saat = 7; const rnd = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; }, um = (a) => (rnd() - 0.5) * 2 * a;
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z), kurve = (p) => new THREE.CatmullRomCurve3(p.map((q) => V(...q)));
const std = (color, roughness = 0.7, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const HOLZ = std(0x5d3a1f, 0.9), GOLD = std(0xf2bb4e, 0.36, { metalness: 0.82 }), ROT = std(0xd0161c, 0.5, { sheen: 0.35, sheenColor: new THREE.Color(0xff6a50), sheenRoughness: 0.5, side: THREE.DoubleSide }), BEERE = std(0xc4141a, 0.22, { clearcoat: 1 });

function nadeln(pfad, laenge, dichte, breit = 1) {                  // ein Tannenzweig entlang der Kurve
  const g = new THREE.Group(), n = Math.round(pfad.getLength() * dichte), geo = new THREE.ConeGeometry(0.62 * breit, 1, 5).translate(0, 0.5, 0), im = new THREE.InstancedMesh(geo, std(0xffffff, 0.62), n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const u = Math.min(1, i / n + um(0.01)), p = pfad.getPoint(Math.max(0, u)), t = pfad.getTangent(Math.max(0, u)), s = i % 2 ? 1 : -1, quer = V(-t.y, t.x).multiplyScalar(s * (0.75 + rnd() * 0.35));
    const d = t.clone().multiplyScalar(0.75 + u * 0.7).add(quer).add(V(0, 0, um(0.95) + 0.25)).normalize(), l = laenge * (0.75 + rnd() * 0.4) * (1 - 0.35 * u ** 4) * Math.min(1, 0.55 + u * 4);
    m.compose(p, q.setFromUnitVectors(V(0, 1), d), V(1, l, 1)); im.setMatrixAt(i, m); im.setColorAt(i, c.setHSL(0.35 + um(0.035), 0.42 + um(0.1), 0.13 + rnd() * 0.11));
  }
  im.castShadow = im.receiveShadow = true; g.add(im, mesh(new THREE.TubeGeometry(pfad, 24, 0.9 * breit, 6), HOLZ)); return g;
}
const beeren = (x, y, r = 3.1) => { const g = new THREE.Group(); for (const [a, b, z] of [[0, 0, 5], [r * 1.7, -r * 0.5, 4], [r * 0.6, -r * 1.7, 5.5]]) { g.add(mesh(new THREE.SphereGeometry(r, 24, 16), BEERE, x + a, y + b, z)); g.add(mesh(new THREE.SphereGeometry(r * 0.2, 8, 6), HOLZ, x + a + r * 0.25, y + b - r * 0.3, z + r * 0.93)); } return g; };
function schnur(pfad, r = 0.75) {                                   // rot-weißes Bäckergarn, gedreht
  const n = Math.round(pfad.getLength() * 2.2), g = new THREE.Group();
  for (const [k, c] of [[0, 0xf3e7d0], [1, 0xb8202a]]) { const p = []; for (let i = 0; i <= n; i++) { const u = i / n, a = i * 0.95 + k * Math.PI; p.push(pfad.getPoint(u).add(V(Math.cos(a) * r * 0.55, 0, Math.sin(a) * r * 0.55))); } g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), n * 2, r * 0.62, 6), std(c, 0.85))); }
  return g;
}
function kissen(shape, tief, rund, mat) { const g = new THREE.ExtrudeGeometry(shape, { depth: tief, bevelEnabled: true, bevelThickness: rund, bevelSize: rund, bevelSegments: 5, curveSegments: 20 }); return mesh(g, mat); }
function sternform(R, k = 0.56, n = 5, weich = 0.3) {
  const s = new THREE.Shape(), P = []; for (let i = 0; i < 2 * n; i++) { const a = Math.PI / 2 + i * Math.PI / n, r = i % 2 ? R * k : R; P.push([Math.cos(a) * r, Math.sin(a) * r]); }
  for (let i = 0; i <= P.length; i++) { const p = P[i % P.length], q = P[(i + 1) % P.length], o = P[(i + P.length - 1) % P.length], w = i % 2 ? 0.02 : weich, a = [p[0] + (o[0] - p[0]) * w, p[1] + (o[1] - p[1]) * w], b = [p[0] + (q[0] - p[0]) * w, p[1] + (q[1] - p[1]) * w]; if (!i) s.moveTo(...b); else { s.lineTo(...a); s.quadraticCurveTo(p[0], p[1], ...b); } }
  return s;
}
const TEIG = std(0xa65a24, 0.88), GUSS = std(0xfff4e2, 0.5);
const guss = (p, r = 0.75, zu = false) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => V(...q)), zu), 90, r, 8, zu), GUSS);
function lebstern(x, y, R, dreh) {
  const g = new THREE.Group(); g.add(kissen(sternform(R), 1.6, 1.3, TEIG)); const p = []; for (let i = 0; i < 40; i++) { const a = Math.PI / 2 + i / 40 * 6.2832, k = 0.5 + 0.5 * Math.cos(i / 40 * 6.2832 * 5); p.push([Math.cos(a) * R * (0.5 + 0.3 * k) + um(0.12), Math.sin(a) * R * (0.5 + 0.3 * k) + um(0.12), 3.1]); }
  g.add(guss(p, R * 0.055, true)); for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + i * 1.2566; g.add(mesh(new THREE.SphereGeometry(R * 0.075, 12, 8), GUSS, Math.cos(a) * R * 0.32, Math.sin(a) * R * 0.32, 3)); } g.add(mesh(new THREE.SphereGeometry(R * 0.1, 14, 10), BEERE, 0, 0, 3.1));
  g.position.set(x, y, 0); g.rotation.z = dreh; g.rotation.y = 0.22; return g;
}
function schleife(x, y, k, dreh = 0) {
  const g = new THREE.Group(), band = (p, w) => { const c = kurve(p), n = 40, geo = new THREE.PlaneGeometry(1, 1, n, 6), a = geo.attributes.position; for (let i = 0; i <= n; i++) { const u = i / n, q = c.getPoint(u), t = c.getTangent(u), l = Math.hypot(t.x, t.y) || 1, ww = w * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, 0.1 + u * 0.92))); for (let j = 0; j <= 6; j++) { const e = j / 6 - 0.5; a.setXYZ(j * (n + 1) + i, q.x - t.y / l * e * ww * 0.35, q.y + t.x / l * e * ww * 0.35 + e * ww * 0.65, q.z + e * ww * 0.75 + Math.cos(e * 5) * 0.8); } } geo.computeVertexNormals(); g.add(mesh(geo, ROT)); };
  for (const s of [-1, 1]) { band([[0, 0, 2], [s * 6, 6.5, 6], [s * 13, 6 + s, 4], [s * 13.5, -1, 0], [s * 6, -2, 0], [0, 0, 1]], 9); band([[0, 0, 1], [s * 3.5, -6, 3], [s * 7, -13, 1], [s * (9 + s), -20, 2]], 7); }
  const kn = mesh(new THREE.SphereGeometry(3.4, 20, 14), ROT, 0, 0, 5); kn.scale.set(1, 1.05, 0.8); g.add(kn); g.position.set(x, y, 6); g.scale.setScalar(k); g.rotation.z = dreh; return g;
}
function kugel(x, y, r, farbe) {
  const g = new THREE.Group(), m = std(farbe, 0.13, { metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.05 }); g.add(mesh(new THREE.SphereGeometry(r, 48, 32), m), mesh(new THREE.CylinderGeometry(r * 0.25, r * 0.28, r * 0.28, 20), GOLD, 0, r * 1.08)); const o = mesh(new THREE.TorusGeometry(r * 0.15, r * 0.04, 8, 20), GOLD, 0, r * 1.32); g.add(o);
  const band = mesh(new THREE.TorusGeometry(r * 1.0, r * 0.035, 8, 60), GOLD); band.rotation.x = 1.45; g.add(band); g.position.set(x, y, 0); return g;
}
function zimt(x, y, l, r, dreh, z = 0) { const g = new THREE.Group(), m = std(0x8b5c38, 0.9); const c = mesh(new THREE.CylinderGeometry(r, r, l, 18), m); g.add(c); for (const s of [-1, 1]) for (const k of [0, 1]) { const p = []; for (let i = 0; i < 22; i++) { const a = i * 0.42, q = r * 0.95 * (1 - i / 26); p.push([Math.cos(a) * q, s * l / 2, Math.sin(a) * q]); } if (!k) g.add(mesh(new THREE.TubeGeometry(kurve(p), 40, r * 0.13, 5), std(0x5a2c10, 0.9))); } g.position.set(x, y, z); g.rotation.z = dreh; g.rotation.x = 0.35; return g; }
function orange(x, y, r, dreh) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.translate(128, 128); g.fillStyle = '#c4560c'; g.beginPath(); g.arc(0, 0, 128, 0, 7); g.fill(); g.fillStyle = '#f6c878'; g.beginPath(); g.arc(0, 0, 113, 0, 7); g.fill();
  for (let i = 0; i < 9; i++) { g.save(); g.rotate(i * Math.PI * 2 / 9); const v = g.createRadialGradient(0, 0, 10, 0, 0, 108); v.addColorStop(0, '#f5a63a'); v.addColorStop(0.7, '#e97a12'); v.addColorStop(1, '#cf5c08'); g.fillStyle = v; g.beginPath(); g.moveTo(0, -12); g.quadraticCurveTo(-36, -70, -30, -100); g.quadraticCurveTo(0, -110, 30, -100); g.quadraticCurveTo(36, -70, 0, -12); g.fill(); g.strokeStyle = 'rgba(255,225,150,.5)'; g.lineWidth = 2; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * 3, -30); g.lineTo(k * 10, -94); g.stroke(); } g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 2.2, 48), [std(0xc4560c, 0.6), std(0xffffff, 0.45, { map: t }), std(0xc4560c, 0.6)]); m.castShadow = m.receiveShadow = true; m.rotation.set(Math.PI / 2 - 0.12, dreh, 0); m.position.set(x, y, 0); return m;
}
function zapfen(x, y, k, dreh) { const g = new THREE.Group(), geo = new THREE.SphereGeometry(1, 10, 6), a = std(0x6b4425, 0.85), b = std(0x8d6238, 0.85); for (let i = 0; i < 74; i++) { const u = i / 74, w = i * 2.39996, R = 6.2 * Math.sin(Math.PI * (0.12 + 0.8 * u)) ** 0.8, s = mesh(geo, i % 3 ? a : b, Math.cos(w) * R, 9 - u * 18, Math.sin(w) * R); s.scale.set(2, 0.9, 1.7); s.lookAt(g.localToWorld(V(Math.cos(w) * 40, 9 - u * 18 - 16, Math.sin(w) * 40))); g.add(s); } g.position.set(x, y, 4); g.scale.setScalar(k); g.rotation.z = dreh; return g; }
/* Lichterkette: zwei verdrillte Kabel, warmweiße Birnchen in dunklen Fassungen, jedes hängt ein wenig anders. */
function kette(P, abstand, r, birnen) {
  const c = kurve(P), L = c.getLength(), n = Math.round(L * 0.9), g = new THREE.Group(), kabel = std(0x23401f, 0.6), n2 = Math.floor(L / abstand);
  for (const k of [0, 1]) { const p = []; for (let i = 0; i <= n; i++) { const a = i * 0.8 + k * Math.PI; p.push(c.getPointAt(i / n).add(V(0, Math.cos(a) * 0.55, Math.sin(a) * 0.55))); } g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), n * 2, 0.55, 5), kabel)); }
  for (let i = 0; i < n2; i++) {
    const p = c.getPointAt((i + 0.5 + um(0.12)) / n2), w = um(0.55), b = new THREE.Group(); b.add(mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.62, r * 1.3, 12), kabel, 0, -r * 0.5));
    const q = mesh(new THREE.LatheGeometry([[0, -2.5], [0.35, -2.3], [0.78, -1.6], [0.95, -0.9], [0.82, -0.25], [0.5, 0.1]].map((a) => new THREE.Vector2(a[0] * r, a[1] * r)), 20), new THREE.MeshPhysicalMaterial({ color: 0xffe3a6, roughness: 0.2, emissive: 0xffb84a, emissiveIntensity: 0.95, clearcoat: 1 }), 0, -r * 1.05); q.castShadow = false; b.add(q);
    b.position.copy(p); b.rotation.z = w; g.add(b); birnen.push([p.x + Math.sin(w) * r * 2.3, p.y - Math.cos(w) * r * 2.3, i]);
  }
  return g;
}

export const DINGE = {
  /* am angepinnten Stand: ein Zweig mit Beeren, daran an Bäckergarn ein Lebkuchenstern */
  zweig: { w: 62, h: 34, bau: (g) => { g.add(nadeln(kurve([[6, -21], [24, -14], [42, -12], [56, -15]]), 9, 5.2), nadeln(kurve([[10, -19], [18, -24], [28, -28]]), 7.5, 5)); g.add(beeren(11, -14, 3.2)); } },
  stern: { w: 30, h: 52, bau: (g) => { g.add(schnur(kurve([[13, 2], [13.6, -9], [14.6, -20], [15, -25]]), 0.8), lebstern(15.4, -36, 12, 0.16)); } },
  /* an der Leiste: die kleine Lichterkette, links festgebunden, rechts baumelt das Ende */
  kette: { w: 106, h: 46, licht: 1, bau: (g, b) => { g.add(kette([[8, -7], [14, -13], [26, -18.5], [40, -18], [52, -11], [58, -7.500], [66, -11], [75, -13], [83, -9], [87, -8], [90, -16], [88.500, -27]], 12.5, 2.3, b)); } },
  /* Rundenende: über die Oberkante des Zettels gelegt, rechts hängt sie an der Seite herunter */
  kettekarte: { w: 398, h: 96, licht: 1, bau: (g, b) => { g.add(kette([[4, -24], [9, -12], [40, -17], [84, -20], [128, -11], [170, -18], [216, -21], [258, -12], [300, -18], [340, -19], [370, -10], [381, -18], [383, -42], [380, -72]], 19, 2.7, b)); } },
  muetze: { w: 40, h: 34, bau: (g) => { const rot = std(0xc0141a, 0.8), p = kurve([[17, -23], [18, -14], [23, -8], [30, -9], [34.500, -15]]), n = 40, geo = new THREE.CylinderGeometry(1, 1, 1, 28, n, true), a = geo.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getY(i) + 0.5, w = Math.atan2(a.getZ(i), a.getX(i)), q = p.getPoint(u), t = p.getTangent(u), R = 12.5 * (1 - u) ** 0.8 + 1.8 + 0.5 * Math.sin(u * 22 + w * 2) * (1 - u); a.setXYZ(i, q.x + t.y * Math.cos(w) * R, q.y - t.x * Math.cos(w) * R, Math.sin(w) * R); } geo.computeVertexNormals(); rot.side = THREE.DoubleSide; g.add(mesh(geo, rot)); const fell = std(0xfff6ea, 1), f = new THREE.IcosahedronGeometry(1, 1); for (let i = 0; i < 620; i++) { const w = rnd() * 6.283, v = rnd() * 6.283; const s = mesh(f, fell, 17 + Math.cos(w) * 13.2 + um(0.6), -24 + Math.sin(v) * 2.5 + Math.cos(w) * 1.2, Math.sin(w) * 12 + Math.cos(v) * 2.5); s.scale.setScalar(0.8 + rnd() * 0.5); g.add(s); } for (let i = 0; i < 260; i++) { const d = V(um(1), um(1), um(1)).normalize().multiplyScalar(3.1); const s = mesh(f, fell, 34.500 + d.x, -18 + d.y, d.z); s.scale.setScalar(0.7 + rnd() * 0.4); g.add(s); } } },
  orange: { w: 46, h: 36, bau: (g) => { g.add(orange(25, -15, 11.5, 0.3), zimt(21, -21, 30, 2.7, 1.25, 8), zimt(23, -24.500, 29, 2.5, 1.42, 10)); g.add(schnur(kurve([[21, -16, 12], [23, -21, 15], [24, -28, 13]]), 0.9)); } },
  /* Startmenü: die lange Kette von Rand zu Rand, mit ungleichen Bögen */
  kettelang: { w: 1400, h: 84, licht: 1, mal: 2, bau: (g, b) => { const P = [], pins = [[-10, -30], [118, -10], [262, -16], [415, -6], [528, -13], [700, -5], [842, -15], [985, -7], [1120, -14], [1262, -5], [1410, -26]], tief = [24, 34, 29, 40, 25, 42, 31, 36, 27, 38]; for (let i = 0; i < pins.length - 1; i++) { const [x, y] = pins[i], [x2, y2] = pins[i + 1]; for (const u of [0, 0.16, 0.36, 0.6, 0.82]) P.push([x + (x2 - x) * u, y + (y2 - y) * u - tief[i] * 4 * u * (1 - u), 0]); } P.push([...pins.at(-1), 0]); g.add(kette(P, 25, 3.4, b)); } },
  schleife: { w: 58, h: 46, bau: (g) => g.add(schleife(29, -16, 1.35, -0.12)) },
  /* Ecke der Zettel: Zweige, Zapfen, eine goldene Kugel */
  gesteck: { w: 128, h: 74, bau: (g) => { g.add(nadeln(kurve([[22, -40], [52, -26], [84, -19], [118, -24]]), 14, 4.6, 1.3), nadeln(kurve([[24, -38], [20, -50], [22, -66]]), 11, 4.6, 1.25), nadeln(kurve([[28, -40], [52, -44], [74, -53]]), 12, 4.6, 1.25)); g.add(zapfen(46, -36, 1.05, 1.1)); g.add(kugel(24, -34, 9.500, 0xc8181e)); g.add(beeren(62, -27, 3.6)); } },
  strohstern: { w: 60, h: 84, bau: (g) => { g.add(schnur(kurve([[29, 2], [30, -14], [30, -27]]), 0.8)); const halm = std(0xe2b95c, 0.42), s = new THREE.Group(); for (let i = 0; i < 8; i++) for (const o of [-1.7, 0, 1.7]) { const m = mesh(new THREE.CylinderGeometry(0.8, 0.8, o ? 42 : 50, 8), halm, 0, 0, i * 0.25); m.scale.z = 0.6; m.rotation.z = i * Math.PI / 8; m.position.x = Math.cos(m.rotation.z) * o; m.position.y = Math.sin(m.rotation.z) * o; s.add(m); } const f = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * 6.2832; f.push([Math.cos(a) * (8 + (i % 4 < 2 ? 0.7 : -0.7)), Math.sin(a) * (8 + (i % 4 < 2 ? 0.7 : -0.7)), i % 4 < 2 ? 4 : 1]); } s.add(mesh(new THREE.TubeGeometry(kurve(f), 160, 0.6, 6), std(0xb8202a, 0.8))); s.position.set(30, -53, 0); s.rotation.z = 0.1; g.add(s); } },
  herz: { w: 56, h: 74, bau: (g) => { const s = new THREE.Shape(); s.moveTo(0, -17); s.bezierCurveTo(-9, -9, -20, -2, -19, 8); s.bezierCurveTo(-18, 18, -5, 19, 0, 9); s.bezierCurveTo(5, 19, 18, 18, 19, 8); s.bezierCurveTo(20, -2, 9, -9, 0, -17); const h = new THREE.Group(); h.add(kissen(s, 2, 1.8, TEIG)); const p = s.getSpacedPoints(60).slice(0, 60).map((q, i) => { const k = 0.8 + (i % 4 < 2 ? 0.045 : -0.045); return [q.x * k, (q.y - 1) * k + 1, 4]; }); h.add(guss(p, 0.95, true)); for (const [x, y] of [[-7, 6], [7, 6], [0, -5]]) h.add(mesh(new THREE.SphereGeometry(1.5, 12, 8), BEERE, x, y, 4)); for (let i = 0; i < 9; i++) h.add(mesh(new THREE.SphereGeometry(0.8, 10, 6), GUSS, um(9), 3 + um(5), 4)); h.position.set(28, -50, 0); h.rotation.set(0, -0.2, -0.1); g.add(schnur(kurve([[27, 2], [28, -16], [28, -40]]), 0.8), h); } },
  glocke: { w: 52, h: 62, bau: (g) => { for (const [x, y, k, z] of [[19, -37, 0.95, 0.22], [34, -40, 0.85, -0.25]]) { const m = mesh(new THREE.LatheGeometry([[0, 15], [4, 14], [7, 10], [8.500, 3], [10, -4], [13.500, -8], [13.500, -9.500], [11.500, -9]].map((a) => new THREE.Vector2(...a)), 40), GOLD, x, y, 0); m.material = GOLD.clone(); m.material.side = THREE.DoubleSide; m.scale.setScalar(k); m.rotation.set(-0.25, 0, z); g.add(m, mesh(new THREE.SphereGeometry(3, 16, 12), GOLD, x + z * 11, y - 10.500 * k, 2)); } g.add(schleife(27, -15, 1.05, 0.08)); } },
  /* die Tischglocke unten rechts: antippen öffnet das Menü. Etwas von oben gesehen. */
  tischglocke: { w: 64, h: 60, bau: (g) => { const d = new THREE.Group(), me = new THREE.MeshPhysicalMaterial({ color: 0xe8ad3c, metalness: 1, roughness: 0.2, envMapIntensity: 1.3 }), dreh = (p, m) => mesh(new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(...q)), 72), m);
    d.add(dreh([[0, 0], [27, 0], [28, 2], [28, 6], [26.5, 8], [0, 8]], std(0x5a230f, 0.35, { clearcoat: 0.6 })), dreh([[23, 9], [25.5, 10], [25, 12], [23.6, 19], [19.5, 27], [13, 32.5], [6, 34.5], [0, 35]], me), dreh([[2.4, 34], [2.4, 39], [0, 39]], me), mesh(new THREE.SphereGeometry(4.6, 32, 24), me, 0, 41.5, 0)); d.rotation.x = 0.42; d.position.set(32, -47, 0); g.add(d); } }
};
