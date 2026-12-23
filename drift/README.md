# Nightpass Drift

Offline-Driftspiel im Manga-Stil. Autos, Strecke, Bäume, Lautzeichen und Ton entstehen vollständig im Code.

- `nightpass.html`: das ganze Spiel in einer Datei, läuft ohne Internet in jedem aktuellen Browser
- `../public/drift/`: dieselbe Version als installierbare Web-App (nach dem Deploy unter `/drift/`)

Beides wird erzeugt, Änderungen gehören in `src/`:

```bash
npm install
npm test        # Testfahrer fährt alle Autos, trocken und nass
npm run build
```

Autowerte stehen in `src/physics.js` (`CARS`), Aussehen in `src/car.js` (jedes Auto in eigener Datei, z. B. `src/miata.js`, gemeinsamer Karosserie-Baukasten in `src/shell.js`, Schrift in `src/font/`), Streckenaufbau in `src/track.js`.
