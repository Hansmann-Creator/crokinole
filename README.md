# Cozy Crokinole

Aufruf: https://hansmann-creator.github.io/crokinole/ (auch als App installierbar, siehe „Als App“ im Startmenü)

## Es gibt nur eine Fassung

Der Zweig `main` ist der maßgebliche Stand. Jeder Push veröffentlicht ihn von selbst: `.github/workflows/seite.yml` ruft
`.github/bau.sh` auf. Jeder Commit bekommt dabei einen eigenen Ordner `s/<commit>/`; `index.html` zeigt per `<base>` dorthin und
fragt beim Öffnen `stand.json`, ob es etwas Neueres gibt. Adressen mit `#` deshalb immer aus `location.href` bilden. Es gibt
bewusst keinen Service Worker: Eine installierte App soll nie einen alten Stand festhalten.

Das Spiel in Claude besteht aus denselben Dateien (alle außer dieser hier, `.github/` und `werkstatt/`). Das Spiel erkennt selbst,
wo es läuft, und verbindet zwei Handys in Claude über den Claude-Raum, sonst über `link.js`. Jede Änderung kommt zuerst hierher
und danach mit denselben Dateien in Claude, nie nur an eine der beiden Stellen.

- `game.js` Spiel, Kamera, Partie · `physics.js` Steine und Regeln · `sound.js` Klang
- `computer.js` der Computergegner: sucht seinen Schuss mit derselben Physik in einer Kopie des Bretts, drei Stärken in `STAERKEN` (Leicht, Mittel, Schwer: Streuung von Richtung und Tempo, Gründlichkeit der Suche). Ablauf seines Zuges: `ki` in `game.js`; die Partie ist `local` mit `M.ki`, ob jemand anders gegenüber spielt, sagt `gegenueber()`. Tests: `werkstatt/test/computer.test.mjs` (Stärke, ohne Browser) und `computer.js`
- `katze.js` die Katze, die sich ab und zu aufs Brett setzt: Häufigkeit in `STUFEN`, Platz, Laute. Überlegt jemand lange, kommt sie (`DENKT`); bleibt sie unbeachtet, spielt sie mit den Steinen (`spiel`, Zeiten `ERST`, `NOCH`, `MAL`). Erst wenn sie kommen darf, laden `katzenleben.js` (was sie tut: `TUN`, `GENUSS`, Kommen, Gehen, Fliehen), `katzenkoerper.js` (ein Netz, ein Skelett, Beine über feste Längen gerechnet, Tigerstreifen je Bildpunkt) und `modell-brettkatze.js`; deshalb stehen die drei bewusst nicht bei `modulepreload`. Ablauf in `game.js`, Abschnitt „the cat“; Abprallen und Regel in `physics.js` (`world.katze`). Zu zweit entscheidet der Schütze, wo sie sitzt (`k` am Schuss, `kz` im Stand); die Häufigkeit gilt nach der Wahl der einladenden Person (`kw`, `kf`)
- `bretter.js` die drei Bretter (Ahorn, Nussbaum, Tannengrün), nur im Aussehen verschieden. `legeBrett()` in `game.js` malt nur das gewählte und tauscht es in denselben Materialien aus. Auf zwei Geräten gilt die Wahl der einladenden Person (`M.kb`, Feld `brett`). Neues Brett: hinten anfügen, Bild mit `werkstatt/bretter/bild.js`. Test: `werkstatt/test/brett.js`
- Ladebildschirm: Block `#laden` oben in `index.html`, Bilder in `ui/laden/` (im Spiel aufgenommen, `werkstatt/laden/`), Logo ist `ui/logo.webp` wie im Menü. Er geht erst weg, wenn Figur, Shader, Licht, Schrift, Bilder und die beiden Nachbarfiguren da sind. In Tests aus, außer mit `window.__CROK_LADEN`
- `modi.js` die drei Spielmodi: Wertung, Ende der Partie, Texte
- `stube.js` Tisch, Weihnachtsschmuck, Zimmer · `suedseite.js` die zweite Raumhälfte · `optik.js` Licht und Nachbearbeitung
- `stubenmenue.js` das Menü: Dinge auf dem Tisch (Karten, Steinschale, Spielbuch) und „Neue Partie“ als Blick von oben aufs Brett. Unsichtbare HTML-Knöpfe liegen je Bild über den Gegenständen, der Blick kommt über `view.pose`
- `auswahl.js` die Gegenstände für „Neue Partie“ (Handys, Tablet, Holzrechner, Steinstapel, Lebkuchen, Anhänger, Schild); `S.view.gast` sagt `sitz.js`, wer sich dabei gegenüber hinsetzt (`null`: leerer Stuhl)
- `auftritt.js` die Bühne: beide Figuren vor der Partie einander gegenüber, am Ende der Sieger. In Tests aus, außer mit `window.__CROK_AUFTRITT`
- `zettel.js` die eigenen Steine auf dem Tuch, Farben der Tafel, Werte am Rundenende · `ui/`, Porträts (`frida.jpg` und so weiter), Bilder der Oberfläche
- `tisch.js` der Modus „Am Tisch“: ein Gerät liegt flach zwischen beiden, jeder hat an seinem Ende eigenen Zettel und eigene Knöpfe. Kamera, Seitenwechsel und wessen Finger zählt: `TI`, `tischPose`, `tischFremd` in `game.js`. Dazu der geteilte Bildschirm („Geteilt“, `M.geteilt`): eine Kamera, je Bild für jede Hälfte einmal gestellt (`vonSeite`, `haelften` in `game.js`), die zweite Figur ist `neben` in `sitz.js`; Test `werkstatt/test/geteilt.js`
- `figuren.js` die acht Figuren · `sitz.js` ihr Platz am Brett, Hand am Stein, Reaktionen, Auswahl im Menü
- Jede der acht Figuren hat eigenen Körperbau, eigenes Skelett und eigene Bewegungen. `filmfigur.js` setzt sie zusammen (Abweichungen je Figur in `ART`), die Knochen stehen im Netz. `bewegung.js` ist nur das Triebwerk (Federn, Arme, Hand am Stein, Ohren, Schwänze); WIE sich jemand bewegt, steht je Figur in `wesen.js` (Haltung, Zielen, Emotes) und `regung.js` (lachen, kichern, nicken, brummen, bangen). WANN die Figur von selbst reagiert, steht in `reaktion.js`: reine Regeln aus Schütze, Punkteverschiebung, Spielstand, Rundenphase und Gemüt der Figur · Netz (`film-*.js`) und Bild (`film-*.webp`) lädt das Spiel erst bei Bedarf
- Alle acht sind seit 2026-12-26 Puppen wie in einem Stop-Motion-Film, jede aus eigenem Material: Fips Fell und Wolle, Bruno Mohair und Cord, Hanni Wollfilz und Blümchenstoff, Minka Samt, Rudi Rohwolle, Weihnachtsmann Filz und Wollbart, Frida Knete und Garnlocken, Hannes geschnitztes Holz. Fell und Licht sind vorab gerechnet, jede Figur ist zwei Zeichenaufrufe (der zweite ist das Fell am Umriss). Verhalten in `wesen.js`, `regung.js` und `haende.js`. Erzeugt in `werkstatt/film`, Bildchen fürs Menü mit `bildnis.js` dort. `modell.js` (Netz und Fell zur Laufzeit) braucht nur noch die Katze auf dem Brett; `werkstatt/figuren` enthält ihr Modell und Werkzeug, das auch `werkstatt/film` benutzt
- Wer ein Emote auslöst, sieht kurz die eigene Figur am eigenen Bildrand: `eigen.js` zeichnet dieselbe Figur auf einer eigenen Ebene in ein kleines Bild mit durchsichtigem Grund. Neue Modelle kommen von selbst mit; ihre Höhe steht in `HOCH` in `sitz.js`.
- `haende.js` was die Finger und Hände jeder Figur von sich aus tun: `finger` (Tempo, Laune, Lieblingsspiele der Finger) und `gesten` (kleine Handlungen in Ruhe). Der Schwung je Gelenk, das Auflegen auf Tisch und Fell und das Auseinanderhalten der Hände stehen in `bewegung.js` (`gelenke`, `fingerzug`, `trenne`). Streicheln: `__sitz.streichel(s, fn)` in `sitz.js`.
- `gesten.js` fünf Emotes, die sich an den anderen richten (Kuss, Zunge, zeigen, Bizeps, High Five), je Figur eigene Haltungen, dazu Zunge, Kussmund und Herzen am Kopf. Nummern im Feld `emo`: 0 bis 5 Gesichter, 6 bis 11 frei (die ersten Sprüche), ab 100 Sprüche, 12 bis 16 diese fünf, 17 = High Five angenommen. `handschlag.js` regelt das High Five: anbieten, annehmen (der Emote-Knopf wird so lange zur Hand), gemeinsamer Augenblick auf beiden Geräten über die Uhr der Leitung (Feld `fz`), Knall und Stern. Die eigene Hand zeichnet `hand` in `eigen.js` mit dem Arm der eigenen Figur. Test: `HANDSCHLAG=1 WEG=150 node werkstatt/test/gleich.js`.
- `sprueche.js` kurze Sprüche in Sprechblasen, je Figur sechs Anlässe (`ANLASS`: Auslachen, Ärgern, Loben, Mitfreuen, Fluchen, Angeben) mit je drei Sprüchen, Auswahl in der Emote-Leiste (Taste unten wechselt zwischen Gesichtern und Sprüchen, der Würfel tauscht die Sprüche, ein gerufener macht dem nächsten Platz). Übertragen wird nur die Nummer im Feld `emo` (ab 100), der Text steht hier. Der Computer spricht selbst (`vonSelbst`). Test: `werkstatt/test/sprueche.js`
- Reaktionen: `ergebnis()` und `antworte()` in `sitz.js`. Fliegt ein Stein raus oder ist ein Schuss ungültig, freut sich keine Figur
- `link.js`, `mqtt.min.js`, `qrcode.js`, `verbindung.html` Verbindung und QR-Code auf der Webseite. Gespielte Räume merkt sich `rooms` in `game.js`, der letzte wird beim Öffnen von selbst betreten
- Gleichlauf zweier Handys: `link.js` öffnet zusätzlich eine direkte Leitung (WebRTC), die Vermittler bleiben Ersatzweg, und misst den Unterschied der Uhren (`uhr()`). Eiliges geht sofort raus (`net.set(…, true)`). Setzt der Schütze den Finger auf, holt die Figur drüben schon aus (`hol`, `holtVor` in `sitz.js`); was dem Schuss trotzdem fehlt, holen die Steine drüben etwas schneller laufend auf (`net.alter`, `G.rueck`). Neue Felder immer optional, ein älterer Stand muss mitspielen können
- Rundenende: Auf zwei Geräten bestätigen beide (`net.bestaetige`, Feld `ok`), am Tisch beide Enden (`tischOk`), sonst genügt ein Tipp. Gibt es drüben das Feld `bs` nicht, ist dort ein älterer Stand, und ein Tipp genügt
- Bildtakt: `frame()` in `game.js` ruft Spiel, Figur (`sitz.js`) und Zeichnen nacheinander auf, höchstens gut 60- bis 90-mal je Sekunde, nach 45 Sekunden Ruhe 30-mal. Schatten werden nur neu gezeichnet, wenn sich etwas bewegt (`shadowFrames`, `figurRegt`)
- Eine Partie an einem Gerät steht in `lokal` (`game.js`, localStorage) und lässt sich nach dem Neuladen mit „Weiterspielen“ fortsetzen
- Neue Moduldatei: auch oben in `index.html` bei `modulepreload` eintragen, sonst lädt das Spiel langsamer · Schriften liegen in `ui/schrift/`
- `manifest.json`, `ui/app-*.png` App-Name und Symbole

## Werkstatt

Der Ordner `werkstatt/` gehört nicht zum Spiel und kommt nicht mit in Claude: Tests und Hilfsprogramme aus dem
früheren Chat (zwei Seiten gegeneinander, lokaler Vermittler, Physik und Regeln) und in `werkstatt/README.md` die
Übergabe mit dem, was nicht im Code steht, darunter das ungelöste Problem beim Start zu zweit über die Webseite.
Jener Chat ist stillgelegt; gearbeitet wird nur noch im Projekt.
