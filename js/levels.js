/* Jungle Treasure Quest - hand-designed tile levels.
   Legend:
     # wall        . floor       P player start   X exit
     * diamond     T treasure (+3 diamonds)        + heart
     K gold key    D gold door   k silver key     d silver door
     O pushable block            _ floor switch   G switch gate
     ! spikes      F fire trap   r falling-rock trap
     ~ water (push a block in to fill it)
     B collapsing bridge         H hidden passage (looks like a cracked wall)
   Every level below was verified completable by an automated solver
   (see tests/level-solver.test.js). */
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
    "hint": "Old bridges collapse behind you. There is always another way back.",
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
    "hint": "Cross the water, find the key, and check the cracked wall in the south-west.",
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
      "#....!..F...*.#",
      "#.....*.......#",
      "#~~~B~~~~~~B~~#",
      "#.........#..*#",
      "#..*...!..#.*.#",
      "#H#...*...D...#",
      "#T#.....*.#..X#",
      "###############"
    ]
  },
  {
    "name": "Twin Doors",
    "world": "World 3 \u00b7 Ancient Ruins",
    "theme": "ruins",
    "required": 7,
    "hint": "Gold key first, then silver. Each key opens only its own door.",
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
      "#........#....#",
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
      "#.*.!..~....*.#",
      "#....*.~.*..r*#",
      "#......~..#####",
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
  }
];
if (typeof module !== "undefined" && module.exports) module.exports = LEVELS;
