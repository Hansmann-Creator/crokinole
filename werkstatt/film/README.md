# Figuren im Filmstil (Fips, Hannes)

Modelliert und belichtet wird in Blender (Python 3.13 mit `bpy`, dazu scipy, scikit-image, fast-simplification, matplotlib, Pillow).

1. `EXP=1 TEIL=gesicht MIENE=huelle python fips4.py 880 1100 10 x .6` legt die Kopfhülle in `/tmp/fg_fips/` ab.
2. `faden.sh fips4 gesicht:jubelt gesicht:staunt gesicht:zielt gesicht:autsch gesicht:weint gesicht:mault gesicht:zu voll:ruhig glieder:ruhig`
   rechnet die Gesichter, den Körper sowie Arme und Hände (je Lauf gut eine bis vier Minuten; `hannes4` genauso).
3. `python verpacken.py fips <Spielordner>` macht daraus `film-fuchs.js` und `film-fuchs.webp` (hannes: `film-oskar`).

Prüfen: `node figur.js <Spielordner> fuchs bild.jpg 420 520 ruhig:1 jubelt:1.2:30` (Stimmung:Sekunden:Winkel:nah), `griff.js` (Hand am Stein, Menü,
eigene Figur), `leist.js` (Zeichenaufrufe und Zeit).
