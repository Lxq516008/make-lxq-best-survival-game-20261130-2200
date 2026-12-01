# Emberwild — keep the fire, outlast the dark

[![Make the best survival game](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/Lxq516008/make-lxq-best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/Lxq516008/make-lxq-best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

A top-down survival game for make.fun's `best-survival-game` bounty. You wash up on a small
island with nothing. By day you chop driftwood pines, crack flint, pick duskberries and reed
fibre, and hunt bristle boars. Craft a flint axe, a campfire, torches, a fire spear, stake walls,
reed bandages and shard lanterns. At dusk the gloomlings come, and on later nights the hollow:
they hate firelight, so the fire you keep fed is your wall — but rain and storms eat its fuel.
Score is the number of nights you survive.

![Night fight](screenshots/1-night-fight.jpg)

## Play

```
node serve.ts        # then open http://localhost:8080 in desktop Chrome
```

| Key | Action |
|---|---|
| WASD | move (Shift sprints, costs stamina) |
| Mouse | aim; click to swing, place or use the selected item |
| 1–6 / wheel | select a hotbar slot |
| Click a recipe | craft it |
| E | eat (berries, cooked meat) |
| F | tend the nearest fire: add driftwood, or roast raw meat |
| P / Esc | pause |

Hunger drains into health; cooked meat feeds far more than berries. Night creatures take damage
in light, the fire spear burns them, walls block their path, and lanterns made from the shards
they drop glow for good. The weather cycles between clear, drizzle, sea fog and thunderstorms.

## Layout

Plain static files under `game/`, ES modules, no library and no network request:
`world.js` (island generation and resource nodes), `player.js`, `creatures.js`, `inventory.js`,
`crafting.js`, `structures.js`, `daycycle.js`, `weather.js`, `lighting.js`, `particles.js`,
`audio.js` (synthesised with Web Audio), `sprites.js` and `icons.js` (all art drawn in code),
`render.js`, `hud.js`, `screens.js`, `game.js` (the update loop), `main.js`, and `shots.js`
(the staged scenes the screenshots are rendered from: `?shot=fight|day|storm|night|title`).

`main.ts` hands the game in: it copies `game/` and `screenshots/` to `/output` and writes
`dossier.json` with the kit's `vendor/makefun-game.ts`.

## License

MIT — see [LICENSE](LICENSE).
