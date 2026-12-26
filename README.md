# Nightpass Drift

Offline-Driftspiel im Manga-Stil für Handy und Computer.

- Spielen: https://joenuv.github.io/Kleider-App/drift/
- `drift/`: Quellcode, Tests und ausführliche Anleitung ([drift/README.md](drift/README.md))
- `public/`: die fertige Webseite. `public/drift/` wird erzeugt, `public/index.html` leitet auf das Spiel weiter, `public/sw.js` räumt den Offline-Speicher der App auf, die früher hier lief

Jeder Push läuft durch Tests und Bau, der Stand auf `main` kommt auf GitHub Pages (`.github/workflows/deploy.yml`).
