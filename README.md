# TIDELOCK GP — 4,608 Races

[![make.fun best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![tidelock-gp-4608-races rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/anggadewa733/tidelock-gp-4608-races/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![tidelock-gp-4608-races reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/anggadewa733/tidelock-gp-4608-races/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

**The sea opens a shortcut every lap — then drowns it behind you.**

**4,608 races = 24 circuits × 4 tide states × 8 karts × 6 items.**

Every circuit is a lagoon island cut by a tide channel: a chord
across one loop that is either a flooded shortcut or a pale sandbar,
depending on the tide. The gate advances one state every lap —
**LOW** (gate closed, sandbar), **RISING** (gate open, flooded and
fast), **HIGH** (wide open, fastest water, almost no grip),
**FALLING** (closing, last chance through). The shortcut you took on
lap 2 is a river or a beach on lap 3. Taking the wet line is the
fastest way around and the easiest way to spin: the current carries
you, the water will not hold your drift, and spray blinds the pack
behind you. The HUD banner, the channel colour and the minimap all
announce the gate before you commit.

## The 4,608

- **24 circuits** — seeded procedural islands (Saltmarsh Loop, The
  Drowned Hairpin, King Tide Circuit…), each with its own channel
  entry, span and item rows. Same seed, same circuit, every player.
- **4 tide states** — pick the starting tide; the gate cycles from
  there, one state per lap, for the whole field at once.
- **8 karts** — distinct top speed, acceleration, grip, drift charge
  and hull: Captain Brine, Gully, Kelpie, Coral, Old Anchor, Foamy,
  Wrecker, and you. Pick yours; the other seven fill the grid.
- **6 items** — Tailwind Boost, Shell Shield (blocks one hit,
  exactly once), Oil Slick, Magnet Tow, Tide Bomb (splash spins a
  whole pack) and Drydock Repair. Draw odds favour the trailing
  karts, so comebacks are built in and the leader gets a shield and
  hope.

Race *n* of 4,608 decodes to one circuit/tide/kart/item-set
combination and back, so race 3,611 is the same race for everyone.

## Racing

Three laps, eight karts on a grid, a finish you can cross first.
Drift with intent: hold SHIFT through a bend to charge, release for
boost — gold sparks, then tide-blue when the boost is ready. Hits
cost hull; a limping kart is a slow kart until a Drydock Repair.
The minimap colours the channel by gate state, the banner calls
every tide change, and the podium shows all eight real times.

## Controls

| Input | Action |
| --- | --- |
| Arrows / WASD | drive |
| SHIFT / SPACE | drift (release for boost) |
| E / mouse click | use item |
| A/D, W/S, Q/E | menu: circuit, tide, kart |
| ENTER | start / race again |
| M | back to menu |

## Run it

Static files, no build step, no network: `node serve.ts`, then open
the printed address — or serve `game/` with any static server.
`node tests/tidelock.test.mjs` runs the headless checks (quantity
math, all 24 circuits, tide cycle, item effects, a full race).
`node main.ts` hands the game in: it copies `game/` and
`screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes
`dossier.json` with the vendored make.fun library.

Original idea, art, names and synthesized sound. MIT licensed.
