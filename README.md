# Galactic Fortune

Classroom maths strategy game. Students open a web link, enter a PIN, and play on their own device. No accounts, nothing to install.

- `server.js` : web server (no dependencies, needs Node 18 or newer)
- `engine.js` : all game rules
- `public/` : the screens students and teachers see
- `test-engine.js`, `test-sim.js` : automated tests (`npm test` runs the rules tests)
- `render.yaml` : settings for free hosting on Render

Run it on one computer to try it: `node server.js` then open http://localhost:3000

Game state is saved to `data/games.json` while the server runs. On free hosting this file is lost if the server restarts.
