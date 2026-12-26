# Nightpass Drift

Offline-Driftspiel im Manga-Stil. Autos, Strecke, Bäume, Lautzeichen und Ton entstehen vollständig im Code.

- `nightpass.html`: das ganze Spiel in einer Datei, läuft ohne Internet in jedem aktuellen Browser
- `../public/drift/`: dieselbe Version als installierbare Web-App (nach dem Deploy unter `/drift/`)

Beides wird erzeugt, Änderungen gehören in `src/`:

```bash
npm install
npm test        # Testfahrer fährt alle Autos, trocken und nass, und jedes Duell
npm run build
```

Vier Spielarten: «Drift run» (Zeittore und Punkte; nach Ablauf der Zeit geht es weiter in die Stadt bis zum Parkplatz neben dem Laden, `src/shop.js`), «Infinite» (ohne Uhr und Zeittore, eigene Bestliste; Schluss ist über «Drive home» in der Pause oder wenn das Auto kaputt ist) und «Race» (eins gegen eins gegen einen Bot, Ziel in der Stadt).

«FuryRumble» (`src/rumble.js` Logik, `src/crowd.js` Zeichnen): volle Strasse mit bis zu 28 Autos zum Wegrammen, 90 Sekunden oder endlos. Die Auswahl setzt den MadTruck (`src/mad.js`, `ram` und `tow` in `CARS`), ausser es ist schon der MadDemon gewählt (`src/demon.js`, ohne Anhänger, Mauern schaden ihm ein Drittel weniger). Andere Autos gehen auch, nehmen aber Schaden. Treffer kurz hintereinander zählen bis x10. Der Anhänger hängt an der Kupplung und schleudert in Kurven gefedert nach aussen (`tow` in `src/physics.js`) und parkt am Schluss am Strassenrand (`Halt` in `src/shop.js`). Der MadTruck räumt auch im normalen Gegenverkehr ab und fährt selbst nie als Verkehr mit.

Fahrart unter «Settings / Drift» (`free` und `fixed` in `src/physics.js`, `c.fixed` am Auto des Spielers, Gegner fahren immer frei):

New (`free`): Solange Drift gedrückt ist, gibt der Daumen den Winkel stufenlos vor, von ganz links bis ganz rechts. Die Seite wechselt von selbst, sobald der Lenker über die Mitte geht. Das Heck ist träge wie ein Pendel (`turn`, `aim`), darum springt nichts. In die Kurve hinein zieht das Auto wie gewohnt (`pull`, Umkehrung `lock` für die Fahrer am Computer). Auf der Geraden und gegen die Kurve schiebt es nur sanft zur Seite (`soft`), nach einem Umschwung folgt der Weg 1.7 s lang der Strasse (`sway`, `manji`). Jeder weitere Umschwung in Folge (`flick`) zählt mehr Punkte. In der ersten Sekunde eines Drifts nähert sich das Auto der Mauer innen nur weich.

Lenker loslassen bei New (`glide`): Das Auto behält den Winkel und rutscht der Strasse nach, auf der Geraden schnurgerade. In längeren Kurven trägt es einen dabei hinaus. Gibt etwas weniger Punkte je Meter.

Spin (`twirl` in `src/physics.js`): ohne Drift den Lenker abrupt von einem Anschlag zum anderen reissen (höchstens `RIP` = 0,2 s) dreht das Auto einmal ganz herum (360 Grad). Wer den Lenker dort hält, rutscht bei 180 Grad rückwärts, beim Loslassen dreht es fertig. Kommt gleich nach dem Reissen Drift dazu, war es nur Schwung und der Spin bricht ab. Die Geste zählt nur mit Daumen oder Maus (`input.thumb`), auf der Tastatur ist es die Taste E. `spin` ist der Drehwinkel, `head(c)` die Richtung der Nase. Ein 360 dauert gut anderthalb Sekunden (`WHIRL`), dabei schleudert das Auto erst zur einen, dann zur anderen Seite (`fling`), und am Schluss schwingt das Heck nach. Braucht rund 40 km/h, der MadTruck kann es wegen des Anhängers nicht.

Der DeLorean (`src/delo.js`) fährt auf Rädern. Mit dem Knopf «Fly» (Taste F) hebt er auf `HOVER` Meter ab und gleitet über den Verkehr, mit «Land» setzt er wieder auf (`glide` in `src/physics.js`). In der Luft ist er etwas langsamer, dafür gibt es keine Mauern und Regen macht nichts aus.

Zeitsprung (`src/time.js`): Bei 88 Meilen pro Stunde (`JUMP`, 142 km/h) verschwindet er mit zwei Feuerspuren (`vanish` und `appear` in `src/main.js`) und taucht am gleichen Ort in einem anderen Jahr auf, der Reihe nach 1955, 2015, 1885 und 1985 (`ERAS`). Die Kurven bleiben, Landschaft und Himmel wechseln (`Track.shift`). Jeder Sprung gibt 880 Punkte. Danach lädt er 20 Sekunden auf, das zeigt der Balken unter der Jahreszahl neben dem Tacho, grün heisst bereit. Im Himmel-Level wechselt nur der Himmel, mit 40 Sekunden Pause.

Tempo: in den Einstellungen unter «Speed» km/h oder mph, lange Strecken stehen dann in Meilen (`tempo` und `weg` in `src/main.js`). Gerechnet und gespeichert wird immer in Metern.

Zurück in die Garage geht es immer: in der Pause mit «Return to garage» in jeder Spielart (die Punkte bis dahin zählen, ein Rennen verfällt) und beim Ausrollen oder Einparken mit dem gleichen Knopf oben rechts. «Drive home» fährt ausser im Rennen selbst zur Garage.

R32 (`src/r32.js`): schwarzes Allrad-Coupé mit vier runden Rückleuchten. Damit Schwarz bei Nacht lesbar bleibt, sind seine Fugen heller als der Lack (`seam`), und der Lack spiegelt (`lack` in `src/shell.js`, `carMat` in `src/shader.js`). Er fährt wie der dritte Stern vom Pass: knapp hinter AE86 und RX7, im Regen stark, dafür mit kleinem Driftwinkel.

Reihenfolge in der Garage: wie in `CARS` (`src/physics.js`), zuerst die Strassenautos, dann der Twingo, zuletzt die drei mit Special. Gespeichert wird die `id` des Autos, `carAt` übersetzt ältere Speicherstände mit Nummern.

Special: DeLorean, MadTruck und MadDemon haben in der Garage neben «Start run» einen zweiten Knopf «Special» mit einem eigenen Level.

Ödland (`src/waste.js`), Special von MadTruck und MadDemon (`ram` in `CARS`): Nach `STRIKE` Metern durch die Reisfelder schlägt in der Ferne eine Atombombe ein, `SHOCK` Sekunden später rollt die Druckwelle über das Auto und wirft den Verkehr weg (`blast` in `src/rumble.js`). Ab 600 m folgen fünf Zonen: Dead city, Dune sea, Sandstorm, Red canyon, Oil fields, danach in zufälliger Reihenfolge weiter. Die Zonen stehen in `WASTE` (`src/biome.js`) und sind in den Einstellungen nicht wählbar. Der Knopf öffnet eine Auswahl (`ARTS` in `src/main.js`): Drift run mit Uhr und Zeittoren, Infinite, Race (alle fünf Zonen in fester Reihenfolge, Ziel in der Stadt) oder FuryRumble mit weniger, dafür verrosteten Autos. Gegner, Länge des FuryRumble und Dichte des Gegenverkehrs kommen aus den Einstellungen, jede Art hat ihren eigenen Rekord. Nach der Druckwelle ist auch der Gegenverkehr verrostet (`rosten`). `Doom` zeichnet Himmel, Pilz, Windhosen, Sand und Blitze, `uHaze` im Shader ist die Dichte des Sturms. Bei reduzierter Bewegung sind Blitz und Wackeln schwach, Gewitterblitze aus. 

Skyway (`src/sky.js`), Special des DeLorean. Die ersten 500 m (`TAKE`) fährt er auf Rädern durch die Stadt, dann hebt er ab und fliegt über den Wolken. Die Knoten von `SkyTrack` bleiben am Boden, `lift(s)` ist die Höhe der Flugbahn. In der Luft gibt es keine Mauern und keinen Schaden, Daumen hoch und runter (Pfeiltasten) ändert die Höhe (`soar` in `src/physics.js`), Ringe geben Punkte (100, 200, ... bis 1000 am Stück). Kein Zeitlimit: Pause, «Drive home» geht im Sturzflug zurück in die Stadt zur Garage. Eigener Rekord (`-sky`).

Classic (`fixed`): Der Lenker wählt nur die Seite, das Auto stellt sich von selbst voll quer. Wer ihn in einem Zug hinüberzieht, schwingt das Heck herum (`sweep`, `flick`). Leicht gegenlenken, oder auf der Geraden loslassen, hält den Drift gerade. Voller Gegeneinschlag dreht ihn um.

Explosionen (`fireball`, `Brands` in `src/fx.js`): Blitz, Druckwelle, Feuerball, Feuersäule, schwarzer Rauch und brennende Trümmer. Die Teilchen sind kleine Flächen statt Punkte, weil das iPhone grosse Punkte abschneidet. Im Countdown schalten sich die Scheinwerfer richtig ein (`Flare`), der Schein sitzt in der Mitte der Lampen (`m.lens` in `src/car.js`).

Landschaften (`src/biome.js`, `src/flora.js`): Berg, Kirschblüten, Bambus, Stadt, Strand, Vorstadt (`src/suburb.js`: Häuser, Läden, Wohnblocks, Strommasten, Fussgängerbrücke) und Reisfelder. Jeder Ort geht am Tag und in der Nacht, geschrieben `strand:tag` oder `strand:nacht`. Unter «Settings / Place» schaltet die Liste (`#orte`) für jeden Ort Sonne und Mond einzeln, zuoberst alle auf einmal. Sonne und Mond in den Settings selbst stellen alle gewählten Orte auf Tag oder Nacht. Alle 600 m kommt der nächste (`zones`). In einer gemischten Auswahl kommen die Orte einer Zeit zusammen, mindestens drei am Stück (`BLOCK`), und Tag und Nacht dauern ähnlich lange. Kurven und Punkte sind überall gleich.

Tag (`src/day.js`, `uDay` in `src/shader.js`): `Track.sun(s)` sagt, wie hoch die Sonne steht. Bei gemischten Zeiten geht sie um die Grenze der beiden Orte herum auf oder unter (`DUSK`). Am Strand und ein Stück danach ist die Strecke eben (`Track.calm`), sonst läge das Meer in Kurven über der Strasse. Vor der Stadt am Ziel geht die Sonne unter, dort ist immer Nacht, und die Garage liegt in der Stadt. Am Tag sind Scheinwerfer und Strassenlampen aus, dafür haben die Autos Schatten. Auch 1955 und die Reisfelder vor der Atombombe liegen am Tag. Pixel Art hat dafür eigene Farben (`SUN` in `src/pixel.js`).

Strand (`src/beach.js`) im Stil Frutiger Aero: türkises Meer, Palmen, Sonnenschirme, Segelboote, Delfine, Riesenrad, Regenbogen, Glashäuser, glänzende Hügel und Seifenblasen (`Bubbles`). Dort regnet es nie (`dryBeach` in `src/weather.js`).

Pixel Art ist der Standard, der normale Look ist unter «Settings / Look» (`bild`).

Am Berg (`src/hill.js`) kann jeder 60-m-Abschnitt eine Szene haben: Weiler, Hof mit rot-weissen Tonnen, Rastplatz mit Teehaus, Steinschlag-Galerie oder Schrein (`hill`, `HILL` in `src/biome.js`). Dazu kommen Strommasten und in manchen Kurven erfundene Werbetafeln. Die Häuser kommen aus demselben Bausatz wie in der Vorstadt (`kit` in `src/suburb.js`).

Rastplatz (Berg) und Tankstelle (Vorstadt) liegen links und haben eine echte Einfahrt: `bay` in `src/biome.js` sagt, wie weit die Leitplanke dort zurückweicht, `Track.bay(s)` gibt es an Physik und Kulisse weiter. Wer auf dem Platz bis zum Stillstand bremst, parkt (`rest` in `src/physics.js`): die Uhr steht, an der Tankstelle wird das Auto in höchstens 3.5 s repariert. Lenken oder Drift fährt weiter. Beide kommen nur, wo die Strasse fast gerade ist, davor steht ein Schild.

An der Tankstelle bremst das Auto des Spielers von selbst (`valet`, `arrive` und `park` in `src/physics.js`): Wer auf den Platz fährt oder kurz davor ohne Drift nach links zieht, wird an der Leitplanke vorbei hineingeführt und steht am Schluss gerade vor den Zapfsäulen.

Wetter (`src/weather.js`): klar, Regen oder «Random». Im Wechsel kommt und geht der Regen entlang der Strecke, Tropfen, nasse Strasse, Geräusch und Grip ändern sich weich.

Fotomodus (`src/photo.js`, `shoot` in `src/main.js`): aus der Pause oder mit der Kamera in der Garage. Alles steht still, ein Finger dreht. Zwei Finger schieben die Kamera frei durch die ganze Welt, Auf- und Zuziehen zoomt und fliegt vor oder zurück (`Eye.roam`), am Computer auch WASD, Q und E. Die Strecke wird um die Kamera herum weitergebaut. Beim Auto bleibt sie vor Häusern und Felswand (`SPACE`), unterwegs gilt `ROAM`. Der Knopf mit dem Auto bringt sie zurück. Bäume drehen sich zur Kamera (`uFace`), und hinter dem Rand der Welt liegt Land (`stage`). Neben dem Gelände läuft der Boden weiter und fällt dann ab (`World.rim`), wo das Meer aufhört, liegt ein Damm (`World.coast`), und die Häuser der Stadt haben Rückwände und Dächer. So sieht die Kamera nie durch die Landschaft. Der Knopf mit Sonne oder Mond (`noon`) schaltet nur für das Foto auf Tag oder Nacht, danach gilt wieder die Zeit der Strecke. Das Bild wird gross gezeichnet und am Handy über das Teilen-Menü gesichert, sonst als Datei.

Perspektiven (`src/cabin.js`, `ride` in `src/main.js`): Der Kameraknopf neben dem Licht (Taste C) schaltet durch Verfolger, fest hinten über dem Auto, Motorhaube und Fahrer. Die Wahl bleibt gespeichert. `SEATS` sagt je Auto, wo Scheibe, Augen und Kameras sitzen. In der Fahrersicht zeigt `Cabin` ein Cockpit mit Lenkrad und Zeigern, vom eigenen Auto bleibt nur, was vor der Scheibe liegt (`strip`). Start, Ankunft, Garage und Fotomodus zeigen das Auto immer von aussen.

Lichtknopf (`flick`): neben der Pause, in der Garage und im Fotomodus, am Computer Taste L. Ohne Knopfdruck schaltet das Licht von selbst: nachts an, am Tag aus. Mit dem nächsten Start gilt wieder das.

Ton (`src/engine.js` rechnet, `src/audio.js` klingt): Jedes Auto hat seinen eigenen Motor (`ENGINES`: Zündfolge, Auspuff, Turbo, Kompressor), aus einzelnen Zündungen berechnet. `Motor` schaltet durch fünf Gänge und reagiert auf Gas, Steigung, Drift und Bremse, die Anzeige im Spiel zeigt dieselbe Drehzahl. `Tyres` macht aus Winkel, Tempo, Nässe und Untergrund Quietschen, Schaben, Zischen oder Knirschen. In der Stadt und in der Galerie hallt es, am Strand nicht.

Verkehr (`src/traffic.js`, Modelle in `src/truck.js`, Plakate auf dem Kastenwagen in `src/img/ads.webp`): Autos kommen rechts entgegen und fahren links langsamer in die gleiche Richtung, nicht im Rennen. Zwei von fünf sind weisse Kastenwagen, dazu blaue Mini-Pritschen (`FLEET` in `src/physics.js`) und die anderen Autos aus der Garage, MadTruck und MadDemon nur im Ödland, der DeLorean nie. Unter «Settings / Traffic» Off, Low (knapp 2 Autos pro Kilometer), Medium (gut 4) oder High (gut 7, bis zu fünf zugleich). Es bleibt immer eine Fahrbahn frei (`fair`). Nur bei High gibt es selten, etwa alle 4 km, einen Stau auf einer der beiden Fahrbahnen (`JAM`, gezeichnet von `src/crowd.js`), die Warnung oben sagt die freie Seite. Ein harter Zusammenstoss macht bis 42 % Schaden, danach raucht der Motor. Raucht er schon vorher, explodiert das Auto bei einem Frontalunfall und der Lauf ist zu Ende. Bei einem leichteren Unfall fängt es Feuer und fährt brennend zur Garage.

Schaden: Aufpralle summieren sich (`harm` in `src/physics.js`). Ab 40 % raucht der Motor, bei 100 % fährt das Auto im Notlauf zur Garage, im Rennen ins Ziel. Gefahren wird links, das Lenkrad ist rechts. Der Miata schliesst bei Regen das Verdeck.

Autowerte stehen in `src/physics.js` (`CARS`), Aussehen in `src/car.js` (jedes Auto in eigener Datei, z. B. `src/miata.js`, gemeinsamer Karosserie-Baukasten in `src/shell.js`, Schrift in `src/font/`), Streckenaufbau in `src/track.js`, Gegner und Rennablauf in `src/race.js`, die Stadt in `src/city.js`. `node test/duel.mjs` zeigt, wie ausgeglichen die Duelle sind.
