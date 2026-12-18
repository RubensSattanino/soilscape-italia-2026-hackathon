<p align="center"><img src="media/cover.png" alt="Radici – Keeper of the Soil" width="630"></p>

<h1 align="center">🌳 Radici – Keeper of the Soil</h1>

<p align="center"><b>🥇 1st place at the <a href="https://itch.io/jam/soilscape-italia-2026">SOILSCAPE Italia 2026</a> hackathon</b></p>

<p align="center">🎮 <b><a href="https://rubenssattanino.github.io/soilscape-italia-2026/">Play it in your browser</a></b> · works on desktop and on phones (landscape)</p>

---

## 🏆 The competition

**[SOILSCAPE Italia 2026](https://itch.io/jam/soilscape-italia-2026)** is a game jam / hackathon hosted on itch.io, dedicated to the protection of the soil: participants had to create a game, playable on Windows, Android or the web, in Italian and/or English, about soil and its importance.

**Radici** (Italian for *roots*) was made for this hackathon and **won first place**.

## 🎮 The game

The oil company **OLEUM Corp.** wants to drill the forest, led by an **AI that learns from your moves**. Play as **Daphnis**, a young faun, or **Chloe**, a wood nymph — named after the lovers of Longus' ancient novel — and protect the soil for as long as you can.

The **soil is the heart of the game**: the cleaner it is, the more colourful the world. As it gets polluted the colours fade, at 75% the world turns grey and at 100% the forest is lost.

- **Surface:** throw seeds at drills, bulldozers and drones; seeds that miss grow into flowers that clean the soil. Endless waves, ponds, and OLEUM bosses whose attacks you must dodge.
- **The learning AI:** it maps where you patrol, predicts your movements, keeps out of your range and learns to dodge your seeds.
- **Underground:** dig into ever-changing platform levels with bouncy mushrooms, flipped gravity, moss you can climb and walk upside down on, water with jumping fish, hot springs, steam vents, stalactites, poisonous spiders and **8 bosses**. The underground creatures aren't evil: they are defending their home from invaders.
- **Progression:** abilities in 5 rarities, animal allies (white wolf, boar, owl), the **5 nature spirits**, and a Mole Merchant who trades acorns for powers.
- English and Italian, gentle generated background music, guide and manual built in.

### Controls

| | Phone | Keyboard |
|---|---|---|
| Move | left thumb on the screen | WASD / arrows |
| Throw seeds | 🌰 | Space |
| Dig / come back up | ⛏️ / 🌳 | E |
| Jump (underground) | ⬆️ | W / ↑ |
| Pause | ⏸️ | P / Esc |

## 📸 Screenshots

| | |
|---|---|
| ![Fighting the Oil Titan](media/screenshot-surface.png) | ![The polluted forest turns grey](media/screenshot-pollution.png) |
| ![The Spider Queen](media/screenshot-spider-queen.png) | ![Walking upside down on moss](media/screenshot-moss.png) |

## 🛠️ Tech

- Plain HTML5 + JavaScript, no build step and no dependencies to install.
- Hand-drawn watercolour look generated in code on a 2D canvas; realistic 3D enemies with [three.js](https://threejs.org/) r160 (bundled in `lib/`).
- Music and sound effects generated with the Web Audio API.

## ▶️ Run locally

The game uses JavaScript modules, so it must be served over HTTP (double-clicking `index.html` won't work):

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.
