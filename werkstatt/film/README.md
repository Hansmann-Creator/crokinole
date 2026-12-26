# Figuren im Filmstil (Fips, Hannes)

Modelliert und belichtet wird in Blender (Python 3.13 mit `bpy`, dazu scipy, scikit-image, fast-simplification, matplotlib, Pillow).

1. `EXP=1 TEIL=gesicht MIENE=huelle python fips4.py 880 1100 10 x .6` legt die Kopfhülle in `/tmp/fg_fips/` ab.
2. `faden.sh fips4 gesicht:jubelt gesicht:staunt gesicht:zielt gesicht:autsch gesicht:weint gesicht:mault gesicht:zu voll:ruhig glieder:ruhig`
   rechnet die Gesichter, den Körper sowie Arme und Hände (je Lauf gut eine bis vier Minuten; `hannes4` genauso).
3. `python verpacken.py fips <Spielordner>` macht daraus `film-fuchs.js` und `film-fuchs.webp` (hannes: `film-oskar`).

Prüfen: `node figur.js <Spielordner> fuchs bild.jpg 420 520 ruhig:1 jubelt:1.2:30` (Stimmung:Sekunden:Winkel:nah), `griff.js` (Hand am Stein, Menü,
eigene Figur), `leist.js` (Zeichenaufrufe und Zeit).

## Fips als Puppe („Seebär“, seit 2026-12-26 im Spiel)

`seebaer4.py` (Bausteine aus `puppe.py`) ersetzt `fips4.py`. `TEIL=gesicht PROBE=nah python seebaer4.py …` gibt ein schnelles Vorschaubild.

1. `BR=1460 HO=1825 PR=14 DI=.85 bash faden.sh seebaer4 voll:ruhig gesicht:jubelt gesicht:staunt gesicht:zielt gesicht:autsch gesicht:weint gesicht:mault gesicht:zu`
   (10 bis 25 Minuten, Ergebnis in `/tmp/fg_seebaer`)
2. `python verpacken.py seebaer <Spielordner>` schreibt `film-fuchs.js` und `film-fuchs.webp`.

Das Fell am Umriss sind kleine Karten mit Haarbüscheln (`M.karten` im Netz, `haare()` und `bueschel()` in `filmfigur.js`): ein zweiter Zeichenaufruf,
ohne Tiefe geschrieben, je nach Bildstufe 100, 70 oder 45 % davon.

Prüfen: `flimmer.js` (stark flimmernde Bildpunkte), `hoch.js` (Scheitel für `HOCH` in `sitz.js`), `hf.js` (High Five auf zwei Geräten),
`stage.js` (Menü, Gegenüberstellung, Siegesfeier).

Hände prüfen: `node hand.js <Spielordner> fuchs bild.jpg 340 340 kuss:1:0:2` (Nahaufnahme der Hände), `stein.js` (Hand am Stein), `pet.js` (Streicheln an einem gedachten Rücken), `petkatze.js <Spielordner> <wer> <0 eigene Hand|1 Figur gegenüber> bild.jpg` (an der echten Katze).
