[![make.fun · best-colony-sim-game-20261203-0200](https://make.fun/badge/best-colony-sim-game-20261203-0200.svg)](https://make.fun/bounty/best-colony-sim-game-20261203-0200?utm_source=github&utm_medium=readme&utm_campaign=best-colony-sim-game-20261203-0200)
[![rank](https://make.fun/badge/best-colony-sim-game-20261203-0200/mertazyzik/best-colony-sim-game-20261203-0200/rank.svg)](https://make.fun/bounty/best-colony-sim-game-20261203-0200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-colony-sim-game-20261203-0200)
[![reward](https://make.fun/badge/best-colony-sim-game-20261203-0200/mertazyzik/best-colony-sim-game-20261203-0200/reward.svg)](https://make.fun/bounty/best-colony-sim-game-20261203-0200?utm_source=github&utm_medium=readme&utm_campaign=best-colony-sim-game-20261203-0200)

# EMBERHOLD — Hearth of the Vale

A complete top-down colony sim for the [make.fun bounty](https://make.fun/bounty/best-colony-sim-game-20261203-0200): five named settlers light a hearth in an empty vale, and you grow it into a colony that survives twelve days — four seasons, hungry dawns, and one long winter. No network, no libraries, all art and sound drawn and synthesised in code.

## How to play

Open `game/index.html` in desktop Chrome, or run `node serve.ts` and open http://localhost:8080.

- **Mouse** — click a settler to see their job and reassign it; click the Build button (or press B) to open the build menu, pick a building, then click a grass tile to stake it out
- **B** — build menu · **Space** — pause · **1 / 2 / 3** — game speed · **M** — mute · **Esc** — close menu / deselect · **R** — new colony · **Enter** — start

## The game

- **Named settlers doing visible work**: Mara, Tobin, Selka, Orrin and Fenn chop trees, mine rock, pick berries, tend farm plots and raise buildings — walking there, working, and hauling the yield back to the hearth. Click any of them to change their role.
- **Resources with counts**: wood, stone, food and coin in the top bar, earned trip by trip and spent on buildings.- **Build menu over the map**: Settler's Hut (room for more settlers, one arrives each dawn), Farm Plot, Lumber Camp, Stone Quarry, Stone Well and Brazier Torch — each with its own cost and effect.
- **Day and season readout**: Day 1–12 across Spring, Summer, Autumn and Winter, with a sun arc, day/night light and winter snow. Farms rest in winter and berries go dormant, so stockpile in autumn.
- **Dawns that matter**: every dawn each settler eats one food. Go hungry twice in a row and they leave the Vale. Lose everyone and the hearth goes cold; reach the dawn of Day 13 and the Vale endures.
- **Sound**: WebAudio chops, picks, harvest plucks, hammering, dawn chimes and a victory fanfare. Mute with M.

## Structure

```
main.ts            Node 22 program: copies game/ + screenshots/ to /output, writes dossier.json
game/index.html    the playable game (static files, no network request)
game/src/config.js tuning, building catalogue, roles, palette
game/src/world.js  the simulation: colonists, jobs, farms, dawns, seasons, win/lose
game/src/render.js all drawing: map, buildings, settlers, HUD, build menu, overlays
game/src/input.js  mouse + keyboard
game/src/audio.js  synthesised sounds
game/src/shots.js  the four screenshot scenes (?shot=start|play|night|end)
serve.ts           local static server for game/ on http://localhost:8080
screenshots/       1-cover.jpg (build menu open mid-game), 2-title.jpg, 3-night.jpg, 4-victory.jpg
vendor/makefun-game.ts  the kit's dossier library, copied unchanged
```

## Screenshots

The cover shows the build menu open over the settlement on Day 3 — settlers chopping, mining and hauling while the farm grows. The night shot is a Winter evening lit by the hearth and braziers; the victory shot is the dawn of Day 13.
