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

«FuryRumble» (`src/rumble.js` Logik, `src/crowd.js` Zeichnen): volle Strasse mit bis zu 28 Autos zum Wegrammen, 90 Sekunden oder endlos. Die Auswahl setzt den MadTruck (`src/mad.js`, `ram` und `tow` in `CARS`), andere Autos gehen auch, nehmen aber Schaden. Treffer kurz hintereinander zählen bis x10. Der Anhänger hängt an der Kupplung und schleudert in Kurven gefedert nach aussen (`tow` in `src/physics.js`) und parkt am Schluss am Strassenrand (`Halt` in `src/shop.js`). Der MadTruck räumt auch im normalen Gegenverkehr ab und fährt selbst nie als Verkehr mit.

Hin und her driften (`flick`, `manji` in `src/physics.js`): Wer im Drift den Lenker in einem Zug von einer Seite auf die andere zieht, weich oder schnell, schwingt das Heck hinüber. Es kommt schon mit, während der Lenker wandert (`sweep`), und ist träge wie ein Pendel (`turn`, `aim`), darum springt nichts. Danach folgt das Auto 1.7 s lang der Strasse, nur die Karosserie schwingt. Bleibt der Lenker unterwegs stehen, wird es ein gerader Drift. In der ersten Sekunde eines Drifts nähert sich das Auto der Mauer innen nur weich, damit der erste Schwung Platz hat. Langsames Gegenlenken macht wie bisher den Bogen weiter. Jeder weitere Umschwung in Folge zählt mehr Punkte.

Gerade driften (`glide` in `src/physics.js`): Leicht gegenlenken, oder auf gerader Strasse den Lenker loslassen, und das Auto bleibt quer und rutscht geradeaus. Voller Gegeneinschlag dreht den Drift um. Auf der Geraden gibt es dafür etwas weniger Punkte je Meter.

Explosionen (`fireball`, `Brands` in `src/fx.js`): Blitz, Druckwelle, Feuerball, Feuersäule, schwarzer Rauch und brennende Trümmer. Die Teilchen sind kleine Flächen statt Punkte, weil das iPhone grosse Punkte abschneidet. Im Countdown schalten sich die Scheinwerfer richtig ein (`Flare`), der Schein sitzt in der Mitte der Lampen (`m.lens` in `src/car.js`).

Landschaften (`src/biome.js`, `src/flora.js`): Berg, Kirschblüten, Bambus, Reisfelder, Vorstadt (`src/suburb.js`: Häuser, Läden, Wohnblocks, Strommasten, Fussgängerbrücke), Stadt. Unter «Settings / Place» zufällig wechselnd (alle 600 m) oder eine einzelne. Kurven und Punkte sind überall gleich.

Am Berg (`src/hill.js`) kann jeder 60-m-Abschnitt eine Szene haben: Weiler, Hof mit rot-weissen Tonnen, Rastplatz mit Teehaus, Steinschlag-Galerie oder Schrein (`hill`, `HILL` in `src/biome.js`). Dazu kommen Strommasten und in manchen Kurven erfundene Werbetafeln. Die Häuser kommen aus demselben Bausatz wie in der Vorstadt (`kit` in `src/suburb.js`).

Rastplatz (Berg) und Tankstelle (Vorstadt) liegen links und haben eine echte Einfahrt: `bay` in `src/biome.js` sagt, wie weit die Leitplanke dort zurückweicht, `Track.bay(s)` gibt es an Physik und Kulisse weiter. Wer auf dem Platz bis zum Stillstand bremst, parkt (`rest` in `src/physics.js`): die Uhr steht, an der Tankstelle wird das Auto in höchstens 3.5 s repariert. Lenken oder Drift fährt weiter. Beide kommen nur, wo die Strasse fast gerade ist, davor steht ein Schild.

Wetter (`src/weather.js`): klar, Regen oder «Random». Im Wechsel kommt und geht der Regen entlang der Strecke, Tropfen, nasse Strasse, Geräusch und Grip ändern sich weich.

Gegenverkehr (`src/traffic.js`, Modelle in `src/truck.js`, Plakate auf dem Kastenwagen in `src/img/ads.webp`): weisse Kastenwagen und blaue Mini-Pritschen (`FLEET` in `src/physics.js`), dazu die anderen Autos aus der Garage, nicht im Rennen, unter «Settings / Traffic» Off, Low (knapp 1 Auto pro Kilometer), Medium (gut 2) oder High (etwa 6, bis zu drei zugleich). Ein harter Zusammenstoss macht bis 42 % Schaden, danach raucht der Motor. Raucht er schon vorher, explodiert das Auto bei einem Frontalunfall und der Lauf ist zu Ende. Bei einem leichteren Unfall fängt es Feuer und fährt brennend zur Garage.

Schaden: Aufpralle summieren sich (`harm` in `src/physics.js`). Ab 40 % raucht der Motor, bei 100 % fährt das Auto im Notlauf zur Garage, im Rennen ins Ziel. Gefahren wird links, das Lenkrad ist rechts. Der Miata schliesst bei Regen das Verdeck.

Autowerte stehen in `src/physics.js` (`CARS`), Aussehen in `src/car.js` (jedes Auto in eigener Datei, z. B. `src/miata.js`, gemeinsamer Karosserie-Baukasten in `src/shell.js`, Schrift in `src/font/`), Streckenaufbau in `src/track.js`, Gegner und Rennablauf in `src/race.js`, die Stadt in `src/city.js`. `node test/duel.mjs` zeigt, wie ausgeglichen die Duelle sind.
