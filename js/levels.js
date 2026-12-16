/* Jungle Treasure Quest - hand-designed tile levels.
   Legend:
     # wall        . floor       P player start   X exit
     * diamond     T treasure (+3 diamonds)        + heart
     U ultimate diamond (boss reward)
     K gold key    D gold door   k silver key     d silver door
     O pushable block            _ floor switch   G switch gate
     S ancient switch (boss arena - light both to expose the weak point)
     ! spikes      F fire trap   r falling-rock trap
     A swinging axe              p poison plant   L lava
     ~ water (push a block in to fill it)
     B collapsing bridge         H hidden passage (looks like a cracked wall)
   Enemy definitions may carry a type: "troll" (Jungle Troll mini-boss),
   "platform" (moving stone platform trap), or none (patrol enemy).
   Levels 1-10 are verified completable by an automated solver
   (see tests/run-tests.js); level 11 is the scripted boss arena. */
"use strict";
const LEVELS = [
  {
    "name": "Temple Entrance",
    "world": "World 1 \u00b7 Jungle Temple",
    "theme": "jungle",
    "required": 6,
    "hint": "Collect 6 diamonds. The gold key opens the gold door.",
    "enemies": [],
    "map": [
      "###############",
      "#P..*.....#..X#",
      "#....##...#.*.#",
      "#.*..##.*.D...#",
      "#....##...#...#",
      "#......*..#*..#",
      "#...####..#...#",
      "#.*.......#..*#",
      "#....*....#...#",
      "#.K.......#.*.#",
      "###############"
    ]
  },
  {
    "name": "Hidden Garden",
    "world": "World 1 \u00b7 Jungle Temple",
    "theme": "jungle",
    "required": 7,
    "hint": "Some walls are not what they seem. Look for cracks.",
    "enemies": [],
    "map": [
      "###############",
      "#P.*.....#...T#",
      "#...##.*.H.*..#",
      "#.*.##...#..*.#",
      "#...##...######",
      "#.....!.....*.#",
      "#...*.........#",
      "#.........#####",
      "#.K....*..D.*.#",
      "#.....*...#..X#",
      "###############"
    ]
  },
  {
    "name": "River Crossing",
    "world": "World 1 \u00b7 Jungle Temple",
    "theme": "jungle",
    "required": 7,
    "hint": "Old bridges collapse behind you. Beware the Jungle Troll \u2014 bait its smash, then strike while it is stunned (Space)!",
    "enemies": [
      {
        "path": [
          [
            9,
            5
          ],
          [
            12,
            5
          ]
        ],
        "speed": 1.0
      },
      {
        "type": "troll",
        "path": [
          [
            10,
            8
          ],
          [
            12,
            8
          ]
        ],
        "speed": 1.0
      }
    ],
    "map": [
      "###############",
      "#P.*...~.....X#",
      "#....*.~.*....#",
      "#..##..B..!...#",
      "#......~....*.#",
      "#.*..!.~......#",
      "#......~..##..#",
      "#......B......#",
      "#....*.~.*....#",
      "#+*....~...*.*#",
      "###############"
    ]
  },
  {
    "name": "Stone Switch",
    "world": "World 2 \u00b7 Underground Cave",
    "theme": "cave",
    "required": 6,
    "hint": "Push the stone block onto the round switch to open the gate.",
    "enemies": [],
    "map": [
      "###############",
      "#P.*......#...#",
      "#..##...*.#.*.#",
      "#.........#...#",
      "#....*.!..#...#",
      "#.*.......G*.X#",
      "#...!.....#...#",
      "#.....##..#...#",
      "#....O.._.#..*#",
      "#.*.......#.*.#",
      "###############"
    ]
  },
  {
    "name": "Sunken Crossing",
    "world": "World 2 \u00b7 Underground Cave",
    "theme": "cave",
    "required": 6,
    "hint": "A stone block pushed into water makes a stepping stone. Watch for falling rocks!",
    "enemies": [
      {
        "path": [
          [
            9,
            9
          ],
          [
            13,
            9
          ]
        ],
        "speed": 1.0
      }
    ],
    "map": [
      "###############",
      "#..*...~.*....#",
      "#.O....~..##..#",
      "#....*.~......#",
      "#...!..~.r..*.#",
      "#P...O.~.....X#",
      "#......~...r..#",
      "#..##..~.*..F.#",
      "#.*....~...*..#",
      "#....*.~.....*#",
      "###############"
    ]
  },
  {
    "name": "Deep Cavern",
    "world": "World 2 \u00b7 Underground Cave",
    "theme": "cave",
    "required": 7,
    "hint": "Cross the water, find the key, and mind the swinging axe and poison plants. Check the cracked wall!",
    "enemies": [
      {
        "path": [
          [
            3,
            6
          ],
          [
            8,
            6
          ]
        ],
        "speed": 1.1
      }
    ],
    "map": [
      "###############",
      "#P.*........K.#",
      "#..##..*......#",
      "#....!.AF...*.#",
      "#.....*.......#",
      "#~~~B~~~~~~B~~#",
      "#.........#..*#",
      "#..*...!..#.*.#",
      "#H#..p*...D...#",
      "#T#.....*.#..X#",
      "###############"
    ]
  },
  {
    "name": "Twin Doors",
    "world": "World 3 \u00b7 Ancient Ruins",
    "theme": "ruins",
    "required": 7,
    "hint": "Gold key first, then silver. Watch the moving stone platform in the middle chamber!",
    "enemies": [
      {
        "path": [
          [
            11,
            3
          ],
          [
            13,
            3
          ]
        ],
        "speed": 1.1
      },
      {
        "type": "platform",
        "path": [
          [
            6,
            3
          ],
          [
            8,
            3
          ]
        ],
        "speed": 1.3
      }
    ],
    "map": [
      "###############",
      "#.K..#.k..#...#",
      "#....#*...#.*.#",
      "#..*.#....#...#",
      "#....#.##.#...#",
      "#P...D....d.*X#",
      "#..!.#..!.#...#",
      "#....#.*..#*..#",
      "#.*..#....#.F.#",
      "#...*#..*.#..*#",
      "###############"
    ]
  },
  {
    "name": "Hall of Flames",
    "world": "World 3 \u00b7 Ancient Ruins",
    "theme": "ruins",
    "required": 6,
    "hint": "Open the gate with the block, grab the silver key, then head south.",
    "enemies": [
      {
        "path": [
          [
            2,
            9
          ],
          [
            7,
            9
          ]
        ],
        "speed": 1.0
      },
      {
        "path": [
          [
            10,
            3
          ],
          [
            13,
            3
          ]
        ],
        "speed": 1.2
      }
    ],
    "map": [
      "###############",
      "#P.*.....#.*..#",
      "#.....*..G..k.#",
      "#..##....#...*#",
      "#.p...A..#....#",
      "#....*F..##d###",
      "#.*...F..#....#",
      "#....!...#*...#",
      "#...O.._.#.!.X#",
      "#......*.#..*.#",
      "###############"
    ]
  },
  {
    "name": "Flooded Vault",
    "world": "World 3 \u00b7 Ancient Ruins",
    "theme": "ruins",
    "required": 7,
    "hint": "Fill the water with a block. A secret vault hides in the north-east.",
    "enemies": [
      {
        "path": [
          [
            8,
            9
          ],
          [
            9,
            9
          ]
        ],
        "speed": 1.2
      }
    ],
    "map": [
      "###############",
      "#P.....~...#.T#",
      "#..*...~.*.H..#",
      "#....O.~...#..#",
      "#......~.r.####",
      "#.*.!..~.A..*.#",
      "#....*.~.*..r*#",
      "#...p..~..#####",
      "#..O...~.!D.*.#",
      "#.K....~..#..X#",
      "###############"
    ]
  },
  {
    "name": "Heart of the Ruins",
    "world": "World 3 \u00b7 Ancient Ruins",
    "theme": "ruins",
    "required": 8,
    "hint": "Everything you have learned: keys, blocks, switches, secrets and traps.",
    "enemies": [
      {
        "path": [
          [
            6,
            5
          ],
          [
            9,
            5
          ]
        ],
        "speed": 1.2
      },
      {
        "path": [
          [
            11,
            8
          ],
          [
            13,
            8
          ]
        ],
        "speed": 1.1
      },
      {
        "type": "troll",
        "path": [
          [
            7,
            9
          ],
          [
            9,
            9
          ]
        ],
        "speed": 1.1
      }
    ],
    "map": [
      "###############",
      "#.K..#._.*#*.X#",
      "#..*.#...r#...#",
      "#....D.O..d...#",
      "#T#.!#...*#...#",
      "#H#..#*...#.!*#",
      "#....###G######",
      "#...*#.....*..#",
      "#.*..#F..!....#",
      "#P...#*..+..k.#",
      "###############"
    ]
  },
  {
    "name": "The Ancient Guardian",
    "world": "World 3 \u00b7 Ancient Ruins \u2014 Final Boss",
    "theme": "ruins",
    "required": 0,
    "hint": "Light both ancient switches to expose the Guardian's weak point, then strike it (Space). Space also hops over shockwaves!",
    "boss": true,
    "enemies": [],
    "map": [
      "###############",
      "#.....#U#.....#",
      "#.....#G#.....#",
      "#..#.......#..#",
      "#.....*.*.....#",
      "#.S...###...S.#",
      "#..#.......#..#",
      "#....L...L....#",
      "#..#.......#..#",
      "#......P......#",
      "###############"
    ]
  }
];
if (typeof module !== "undefined" && module.exports) module.exports = LEVELS;
