# 💎 Jungle Treasure Quest

A complete, playable 2D top-down adventure puzzle game in the spirit of
classic Java mobile games — built with **HTML5, CSS3, Vanilla JavaScript and
the Canvas API**. No frameworks, no game engines, no external assets:
every sprite is drawn with code and every sound is synthesised with the
Web Audio API, so the whole game is original.

Explore jungle temples, underground caves and ancient ruins. Collect the
required diamonds, find keys, push stone blocks onto switches (or into
water), discover hidden passages, dodge traps and patrol enemies, and
reach the exit to unlock the next level.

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

- **10 hand-designed levels** across 3 worlds
  - 🌴 World 1 · Jungle Temple (levels 1–3) — basics, hidden passages, bridges
  - 🦇 World 2 · Underground Cave (levels 4–6) — block/switch gates, water, falling rocks
  - 🦂 World 3 · Ancient Ruins (levels 7–10) — twin keys, fire halls, secret vaults, final combo
- **Mechanics:** diamonds + treasure chests (+3), gold/silver keys & doors,
  pushable blocks, floor switches & gates, blocks that fill water,
  spikes, timed fire jets, falling rocks, collapsing bridges, hidden
  cracked-wall passages, hearts, and patrol enemies (spiders, bats, scorpions)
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
│   ├── enemies.js      patrol enemy movement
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
and — most importantly — **solves all 10 levels** with a best-first search
over the full puzzle state to prove each one is completable.

## Making your own levels

Levels are plain tile maps in `js/levels.js`. Legend:

```
# wall        . floor       P player start   X exit
* diamond     T treasure (+3 diamonds)        + heart
K gold key    D gold door   k silver key     d silver door
O pushable block            _ floor switch   G switch gate
! spikes      F fire trap   r falling-rock trap
~ water (push a block in to fill it)
B collapsing bridge         H hidden passage (cracked wall)
```

Add a level object with `name`, `world`, `theme` (`jungle` / `cave` /
`ruins`), `required` diamonds, a `hint`, optional patrol `enemies`
(`{ path: [[x, y], …], speed }`) and the `map` rows, then run the tests —
the solver will tell you if your level can actually be finished.
