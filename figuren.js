/* Die acht Figuren am Brett. Ihre Netze sind gross und kommen darum erst übers Netz, wenn jemand sie wählt:
   erst lade(wer) abwarten, dann figur(THREE, wer, farbe). Aussehen: filmfigur.js (neu, FILM) oder sammelfigur.js, Bewegung: bewegung.js. */
import { sammelfigur } from './sammelfigur.js';
import { filmfigur, FILM } from './filmfigur.js';
export const NAMEN = { frida: 'Frida', oskar: 'Hannes', santa: 'Weihnachtsmann', fuchs: 'Fips', baer: 'Bruno', hase: 'Hanni', katze: 'Minka', rentier: 'Rudi' };
const MODELL = {}, HOLT = {}, BILD = {};
export const bereit = (wer) => !!MODELL[wer];
const holeBild = (wer) => new Promise((gut, schlecht) => { const b = new Image(); b.onload = () => (b.decode ? b.decode().then(() => gut(b), () => gut(b)) : gut(b)); b.onerror = schlecht; b.src = new URL(`./film-${wer}.webp`, import.meta.url).href; });
const hole = (wer) => (FILM.includes(wer) ? Promise.all([import(`./film-${wer}.js`), holeBild(wer)]).then(([m, b]) => { BILD[wer] = b; MODELL[wer] = m.default; }) : import(`./modell-${wer}.js`).then((m) => { MODELL[wer] = m.default; }));
export const lade = (wer) => HOLT[wer] || (HOLT[wer] = hole(wer).catch((e) => { setTimeout(() => { delete HOLT[wer]; }, 4000); throw e; }));
function textur(THREE, wer) {                                          // eine je Figur, auch wenn sie zweimal am Tisch sitzt
  if (BILD[wer].isTexture) return BILD[wer]; const t = new THREE.Texture(BILD[wer]); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; return (BILD[wer] = t);
}
export const figur = (THREE, wer, farbe = '#3277e0') => (FILM.includes(wer) ? filmfigur(THREE, wer, farbe, MODELL[wer], textur(THREE, wer)) : sammelfigur(THREE, wer, farbe, MODELL[wer]));
