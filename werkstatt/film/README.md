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

## Die sieben anderen Puppen (`p_baer`, `p_hase`, `p_katze`, `p_rentier`, `p_santa`, `p_frida`, `p_oskar`)

Gemeinsames in `bau.py` (Gesicht, Mienen, Arme, Hände, Licht) und `menschen.py`; jede `p_*.py` bringt Formen und Stoffe mit. Was beim Packen je Figur
anders ist (Skelett, Dreiecke, Haarbüschel), steht in `angaben.py`.

1. Vorschau: `TEIL=gesicht MIENE=ruhig PROBE=nah python p_baer.py 560 700 12 bild.png .28`, Arm und Hand mit `TEIL=glieder PROBE=1`.
2. Grob rechnen, um Packen und Bewegung zu prüfen (gut zwei Minuten je Figur, nach `/tmp/eg_<figur>`): `bash entwurf.sh baer`,
   dann `QUELLE=/tmp/eg_baer python packen.py baer <Spielordner>`.
3. Fein rechnen (etwa 10 bis 15 Minuten je Figur, nach `/tmp/fg_<figur>`): `bash backen.sh baer:gesicht:huelle:560:700:3 baer:voll:ruhig:1240:1550:12
   baer:glieder:ruhig:1240:1550:12 baer:gesicht:jubelt:1240:1550:12 …` für jubelt, staunt, zielt, autsch, weint, mault, zu. Größe innerhalb einer Figur gleich lassen.
4. `python packen.py baer <Spielordner>` schreibt `film-baer.js` und `film-baer.webp`. Fingermaße, Kiefer und Mund stehen in den Daten, der Rest in `ART` (`filmfigur.js`).
   Was ein anderes Teil verdeckt, kommt schwarz aus dem Rechner; `packen.py` führt dort die Farbe von nebenan weiter.

Finger im Modell brauchen Luft dazwischen (Radius kleiner als der halbe Abstand), sonst wachsen sie zu Schwimmhäuten zusammen.

## Schauspiel (regie.js)

`regie.js` im Spielordner enthält je Figur und Stimmung ein Blatt: `k` Körperposen über die Zeit, `h` Hände, `m` Gesichter, `l` Lider, `b` Blick, `w` stetige Bewegung, `rund` Schleife, `alt` Anteil der Grundbewegung aus wesen.js. `bewegung.js` zieht die Federn dorthin. Alles ansehen mit
`node streifen.js <Spielordner> <Figur> aus.jpg jubelt schade ...` (Bildfolge je Stimmung, `schuss` zeigt den ganzen Schuss). `hfkurz.js` zeigt den High Five, `petkatze.js` das Streicheln.
`hub` (so hoch reicht der Körper, ohne dass sein unterer Rand über den Tisch steigt) und `eifer` (Mitfiebern beim eigenen Schuss) stehen am Ende von regie.js.

`szenen.js` baut darauf auf: Mimik zu den kleinen Handgesten der Ruhe, je Figur zwei eigene Szenen und zu jedem Spruch, was die Hände tun (`REDE`, Reihenfolge wie in sprueche.js; bei einem neuen Spruch dort mit ändern). `leben`: wie sie stillsitzt. Ansehen mit streifen.js: `g0` bis `g5` für die Ruhegesten, `r0` bis `r17` für die Sprüche (mit ENDE=9).
