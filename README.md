# 💎 Jungle Treasure Quest

A complete, playable 2D top-down adventure puzzle game in the spirit of
classic Java mobile games — built with **HTML5, CSS3, Vanilla JavaScript and
the Canvas API**. No frameworks, no game engines, no external assets:
every sprite is drawn with code and every sound is synthesised with the
Web Audio API, so the whole game is original.

Explore jungle temples, underground caves and ancient ruins. Collect the
required diamonds, find keys, push stone blocks onto switches (or into
water), discover hidden passages, dodge traps and patrol enemies, outsmart
the **Jungle Troll**, and finally face **THE ANCIENT STONE GUARDIAN** in a
three-phase boss battle for the Ultimate Diamond.

## How to run

Just open `index.html` in a browser — or serve the folder:

```bash
cd jungle-treasure-quest
python3 -m http.server 8000
# then visit http://localhost:8000
```

Works on desktop and mobile (responsive layout, on-screen D-pad, swipe).

## Controls

| Action | Desktop | Mobile |
| --- | --- | --- |
| Move | Arrow keys / WASD | On-screen D-pad or swipe |
| Interact / examine | Space | ✋ Use button |
| Pause | Esc or P | ⏸ button |
| Restart level | R | ↻ button |

## The game

- **11 hand-designed levels** across 3 worlds + a final boss arena
  - 🌴 World 1 · Jungle Temple (levels 1–3) — basics, hidden passages, bridges, the Jungle Troll
  - 🦇 World 2 · Underground Cave (levels 4–6) — block/switch gates, water, falling rocks, swinging axes, poison plants
  - 🦂 World 3 · Ancient Ruins (levels 7–10) — twin keys, moving stone platforms, fire halls, secret vaults
  - 🗿 Level 11 · The Ancient Guardian — three-phase final boss battle
- **Mechanics:** diamonds + treasure chests (+3), gold/silver keys & doors,
  pushable blocks, floor switches & gates, blocks that fill water,
  spikes, timed fire jets, falling rocks, swinging axes, poison plants,
  moving stone platforms, lava, collapsing bridges, hidden cracked-wall
  passages, hearts, and patrol enemies (spiders, bats, scorpions)
- **👹 Jungle Troll:** patrols, spots you, chases with pathfinding, and
  performs a telegraphed ground smash. Dodge it, then strike with Space
  while it sits stunned — or bait its smash onto a trap. Three hits defeat
  it for +2 diamonds. (Levels 3 and 10.)
- **🗿 Final boss — The Ancient Stone Guardian:** intro cinematic, boss
  health bar, and three phases: Stone Smash (dodge the red circle), Rock
  Throw (rocks land as temporary rubble), and Ground Shockwave (hop it
  with Space). Light both ancient switches to expose its glowing core,
  then strike it. Victory opens the giant treasure door to the Ultimate
  Diamond and a full victory screen with your totals.
- **Graphics:** detailed pixel-art environments (grass, flowers, canopy,
  torches, glowing crystals, statues, carved symbols, lava), cinematic
  lighting, and a fully animated adventurer — 4-direction walk, idle,
  pushing, collecting, damage and death animations
- **Screens:** main menu (New Game / Continue / Level Select / How to Play /
  Settings), pause, level complete, game over, locked/completed level select
- **Save system:** unlocked & completed levels, best diamond counts, current
  level and sound/music settings persist in `localStorage`
- **Sound:** original synthesised effects (diamonds, keys, doors, gates,
  splashes, damage, fanfares) plus a gentle background music loop,
  both toggleable in Settings

## Project structure

```
jungle-treasure-quest/
├── index.html          page, HUD, menus and overlays
├── css/
│   ├── style.css       page, menus, panels, buttons
│   └── game.css        HUD, stage, canvas, touch controls
├── js/
│   ├── main.js         game loop, input, audio, screen flow
│   ├── player.js       movement rules: pushing, doors, switches, bridges
│   ├── map.js          canvas pixel-art rendering (all sprites in code)
│   ├── levels.js       the 10 hand-designed tile maps + legend
│   ├── enemies.js      patrol enemies, Jungle Troll AI, moving platforms
│   ├── boss.js         Ancient Stone Guardian boss fight
│   ├── traps.js        fire / falling-rock timing cycles
│   ├── collectibles.js diamonds, treasure, keys, hearts
│   ├── collision.js    grid collision rules
│   ├── ui.js           DOM screens, HUD, toasts, level select
│   └── storage.js      localStorage save system
├── assets/             reserved for future art/audio (none needed today)
├── tests/
│   └── run-tests.js    structure + mechanics tests and a level solver
└── README.md
```

## Tests

```bash
node tests/run-tests.js
```

This validates every level's structure, unit-tests the mechanics
(collision, pickups, doors, block pushing, switches, water filling,
hidden passages, collapsing bridges, enemy patrols, trap cycles, saving),
and — most importantly — **solves levels 1–10** with a best-first search
over the full puzzle state to prove each one is completable, plus simulated
troll and boss fights (detection, chase, smash, stun, phases, switches,
shockwaves) to prove the new AI works.

## Making your own levels

Levels are plain tile maps in `js/levels.js`. Legend:

```
# wall        . floor       P player start   X exit
* diamond     T treasure (+3 diamonds)        + heart
K gold key    D gold door   k silver key     d silver door
O pushable block            _ floor switch   G switch gate
S ancient switch (boss)     U ultimate diamond
! spikes      F fire trap   r falling-rock trap
A swinging axe              p poison plant   L lava
~ water (push a block in to fill it)
B collapsing bridge         H hidden passage (cracked wall)
```

Add a level object with `name`, `world`, `theme` (`jungle` / `cave` /
`ruins`), `required` diamonds, a `hint`, optional patrol `enemies`
(`{ path: [[x, y], …], speed }`) and the `map` rows, then run the tests —
the solver will tell you if your level can actually be finished.
