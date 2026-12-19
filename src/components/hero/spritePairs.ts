export type HeroPairId = 'banana-nasa' | 'duck-coding' | 'pigeon-fbi' | 'ghost-wifi';

export interface SpriteLayer { fill: string; d: string; }
export interface SpriteDef { name: string; base: SpriteLayer[]; legsA: SpriteLayer[]; legsB: SpriteLayer[]; }
export interface HeroPairDef {
  id: HeroPairId;
  leftWord: string;
  rightWord: string;
  leftSprite: string;
  rightSprite: string;
  lowWord: string;
  lowScore: number;
  highWord: string;
  highScore: number;
}

export const HERO_SPRITES: Record<string, SpriteDef> = {
  "banana": {
    "name": "Banana Buddy",
    "base": [
      {
        "fill": "#8a5a2b",
        "d": "M5 0h2v1h-2z"
      },
      {
        "fill": "#7a4a12",
        "d": "M3 1h6v1h-6zM2 2h1v7h-1zM9 2h1v7h-1zM3 9h6v1h-6z"
      },
      {
        "fill": "#ffd23f",
        "d": "M3 2h6v7h-6z"
      },
      {
        "fill": "#e0a800",
        "d": "M8 2h1v7h-1zM3 8h5v1h-5z"
      },
      {
        "fill": "#1a0836",
        "d": "M4 4h1v2h-1zM7 4h1v2h-1zM5 7h2v1h-2z"
      }
    ],
    "legsA": [
      {
        "fill": "#7a4a12",
        "d": "M4 10h1v1h-1zM7 10h1v1h-1zM3 11h2v1h-2zM7 11h2v1h-2z"
      }
    ],
    "legsB": [
      {
        "fill": "#7a4a12",
        "d": "M4 10h1v1h-1zM7 10h1v1h-1zM4 11h2v1h-2zM6 11h2v1h-2z"
      }
    ]
  },
  "astronaut": {
    "name": "Astronaut",
    "base": [
      {
        "fill": "#6b4fa8",
        "d": "M3 0h6v1h-6zM2 1h1v8h-1zM9 1h1v8h-1zM3 9h6v1h-6z"
      },
      {
        "fill": "#f3eaff",
        "d": "M3 1h6v8h-6z"
      },
      {
        "fill": "#cdbcf0",
        "d": "M8 6h1v3h-1zM3 5h6v1h-6z"
      },
      {
        "fill": "#3ccfcf",
        "d": "M3 2h6v3h-6z"
      },
      {
        "fill": "#ffffff",
        "d": "M3 2h2v1h-2z"
      },
      {
        "fill": "#1a0836",
        "d": "M4 3h1v1h-1zM7 3h1v1h-1z"
      },
      {
        "fill": "#ff2d8f",
        "d": "M4 7h1v1h-1z"
      },
      {
        "fill": "#ffc857",
        "d": "M6 7h2v1h-2z"
      }
    ],
    "legsA": [
      {
        "fill": "#cdbcf0",
        "d": "M4 10h1v1h-1zM7 10h1v1h-1z"
      },
      {
        "fill": "#ff2d8f",
        "d": "M3 11h2v1h-2zM7 11h2v1h-2z"
      }
    ],
    "legsB": [
      {
        "fill": "#cdbcf0",
        "d": "M4 10h1v1h-1zM7 10h1v1h-1z"
      },
      {
        "fill": "#ff2d8f",
        "d": "M4 11h2v1h-2zM6 11h2v1h-2z"
      }
    ]
  },
  "duck": {
    "name": "Rubber Duck",
    "base": [
      {
        "fill": "#7a4a12",
        "d": "M4 0h4v1h-4zM3 1h1v1h-1zM8 1h1v1h-1zM2 2h1v1h-1zM9 2h1v1h-1zM2 3h1v1h-1zM2 4h2v1h-2zM1 5h1v1h-1zM8 5h3v1h-3zM0 6h1v1h-1zM10 6h1v1h-1zM0 7h1v1h-1zM10 7h1v1h-1zM0 8h2v1h-2zM10 8h1v1h-1zM2 9h8v1h-8z"
      },
      {
        "fill": "#fff4b8",
        "d": "M4 1h2v1h-2z"
      },
      {
        "fill": "#ffd23f",
        "d": "M6 1h2v1h-2zM3 2h4v1h-4zM8 2h1v1h-1zM3 3h6v1h-6zM4 4h4v1h-4zM2 5h6v1h-6zM1 6h1v1h-1zM4 6h6v1h-6zM1 7h1v1h-1zM5 7h3v1h-3zM2 8h1v1h-1zM9 8h1v1h-1z"
      },
      {
        "fill": "#1a0836",
        "d": "M7 2h1v1h-1z"
      },
      {
        "fill": "#ff7a2f",
        "d": "M9 3h2v1h-2zM8 4h1v1h-1zM10 4h1v1h-1z"
      },
      {
        "fill": "#d45513",
        "d": "M9 4h1v1h-1z"
      },
      {
        "fill": "#e6a117",
        "d": "M2 6h2v1h-2zM2 7h3v1h-3zM8 7h2v1h-2zM3 8h6v1h-6z"
      }
    ],
    "legsA": [
      {
        "fill": "#ff7a2f",
        "d": "M4 10h1v1h-1zM7 10h1v1h-1zM3 11h2v1h-2zM7 11h2v1h-2z"
      }
    ],
    "legsB": [
      {
        "fill": "#ff7a2f",
        "d": "M4 10h1v1h-1zM7 10h1v1h-1zM4 11h2v1h-2zM7 11h2v1h-2z"
      }
    ]
  },
  "laptop": {
    "name": "Coder Terminal",
    "base": [
      {
        "fill": "#5d4399",
        "d": "M2 0h8v1h-8zM1 1h1v1h-1zM10 1h1v1h-1zM1 2h1v1h-1zM10 2h1v1h-1zM1 3h1v1h-1zM10 3h1v1h-1zM1 4h1v1h-1zM10 4h1v1h-1zM1 5h1v1h-1zM10 5h1v1h-1zM1 6h1v1h-1zM10 6h1v1h-1zM0 7h2v1h-2zM10 7h2v1h-2zM0 8h1v1h-1zM11 8h1v1h-1zM1 9h10v1h-10z"
      },
      {
        "fill": "#e2d8f7",
        "d": "M2 1h8v1h-8zM2 2h1v1h-1zM9 2h1v1h-1zM2 3h1v1h-1zM9 3h1v1h-1zM2 4h1v1h-1zM9 4h1v1h-1zM2 5h1v1h-1zM9 5h1v1h-1zM2 6h1v1h-1zM9 6h1v1h-1zM1 8h1v1h-1zM10 8h1v1h-1z"
      },
      {
        "fill": "#180b33",
        "d": "M3 2h6v1h-6zM3 3h1v1h-1zM5 3h1v1h-1zM8 3h1v1h-1zM3 4h2v1h-2zM6 4h2v1h-2zM3 5h6v1h-6z"
      },
      {
        "fill": "#3df0b0",
        "d": "M4 3h1v1h-1zM5 4h1v1h-1zM8 6h1v1h-1z"
      },
      {
        "fill": "#3ccfcf",
        "d": "M6 3h2v1h-2zM8 4h1v1h-1z"
      },
      {
        "fill": "#b8a6df",
        "d": "M3 6h2v1h-2zM6 6h2v1h-2zM2 7h8v1h-8zM2 8h8v1h-8z"
      },
      {
        "fill": "#ff2d8f",
        "d": "M5 6h1v1h-1z"
      }
    ],
    "legsA": [
      {
        "fill": "#b8a6df",
        "d": "M4 10h1v1h-1zM7 10h1v1h-1z"
      },
      {
        "fill": "#3df0b0",
        "d": "M3 11h2v1h-2zM7 11h2v1h-2z"
      }
    ],
    "legsB": [
      {
        "fill": "#b8a6df",
        "d": "M4 10h1v1h-1zM7 10h1v1h-1z"
      },
      {
        "fill": "#3df0b0",
        "d": "M4 11h2v1h-2zM7 11h2v1h-2z"
      }
    ]
  },
  "pigeon": {
    "name": "Pigeon",
    "base": [
      {
        "fill": "#3b2c59",
        "d": "M5 0h3v1h-3zM4 1h1v1h-1zM8 1h1v1h-1zM4 2h1v1h-1zM8 2h1v1h-1zM4 3h1v1h-1zM4 4h1v1h-1zM8 4h1v1h-1zM2 5h2v1h-2zM8 5h1v1h-1zM1 6h1v1h-1zM9 6h1v1h-1zM1 7h1v1h-1zM9 7h1v1h-1zM2 8h2v1h-2zM8 8h1v1h-1zM3 9h6v1h-6z"
      },
      {
        "fill": "#c2bad6",
        "d": "M5 1h2v1h-2zM5 2h2v1h-2zM5 3h3v1h-3zM5 5h3v1h-3zM3 6h1v1h-1zM6 6h1v1h-1zM8 6h1v1h-1zM7 7h1v1h-1z"
      },
      {
        "fill": "#ffffff",
        "d": "M7 1h1v1h-1z"
      },
      {
        "fill": "#1a0836",
        "d": "M7 2h1v1h-1z"
      },
      {
        "fill": "#ff9e5e",
        "d": "M8 3h2v1h-2z"
      },
      {
        "fill": "#3df0b0",
        "d": "M5 4h2v1h-2z"
      },
      {
        "fill": "#ff2d8f",
        "d": "M7 4h1v1h-1z"
      },
      {
        "fill": "#655a85",
        "d": "M4 5h1v1h-1zM4 6h2v1h-2zM3 7h4v1h-4z"
      },
      {
        "fill": "#9186ad",
        "d": "M2 6h1v1h-1zM7 6h1v1h-1zM2 7h1v1h-1zM8 7h1v1h-1zM4 8h4v1h-4z"
      }
    ],
    "legsA": [
      {
        "fill": "#ff9e5e",
        "d": "M4 10h1v1h-1zM7 10h1v1h-1zM3 11h2v1h-2zM7 11h2v1h-2z"
      }
    ],
    "legsB": [
      {
        "fill": "#ff9e5e",
        "d": "M4 10h1v1h-1zM7 10h1v1h-1zM4 11h2v1h-2zM7 11h2v1h-2z"
      }
    ]
  },
  "drone": {
    "name": "Spy Drone",
    "base": [
      {
        "fill": "#3ccfcf",
        "d": "M1 0h1v1h-1zM3 0h1v1h-1zM8 0h1v1h-1zM10 0h1v1h-1zM9 4h1v1h-1zM4 8h1v1h-1zM7 8h1v1h-1z"
      },
      {
        "fill": "#cdbcf0",
        "d": "M2 0h1v1h-1zM9 0h1v1h-1z"
      },
      {
        "fill": "#7558b8",
        "d": "M2 1h1v1h-1zM5 1h2v1h-2zM9 1h1v1h-1zM2 2h8v1h-8zM1 3h1v1h-1zM10 3h1v1h-1zM1 4h1v1h-1zM10 4h1v1h-1zM1 5h1v1h-1zM10 5h1v1h-1zM1 6h1v1h-1zM10 6h1v1h-1zM1 7h1v1h-1zM10 7h1v1h-1zM2 8h2v1h-2zM8 8h2v1h-2zM3 9h6v1h-6z"
      },
      {
        "fill": "#523a82",
        "d": "M2 3h8v1h-8z"
      },
      {
        "fill": "#24163d",
        "d": "M2 4h1v1h-1zM8 4h1v1h-1zM2 5h1v1h-1zM7 5h3v1h-3zM2 6h1v1h-1zM7 6h3v1h-3zM2 7h8v1h-8zM5 8h2v1h-2z"
      },
      {
        "fill": "#ff2d8f",
        "d": "M3 4h5v1h-5zM3 5h1v1h-1zM5 5h1v1h-1zM3 6h4v1h-4z"
      },
      {
        "fill": "#ffe0f0",
        "d": "M4 5h1v1h-1zM6 5h1v1h-1z"
      }
    ],
    "legsA": [
      {
        "fill": "#7558b8",
        "d": "M4 10h1v1h-1zM7 10h1v1h-1z"
      },
      {
        "fill": "#3ccfcf",
        "d": "M3 11h2v1h-2zM7 11h2v1h-2z"
      }
    ],
    "legsB": [
      {
        "fill": "#7558b8",
        "d": "M4 10h1v1h-1zM7 10h1v1h-1z"
      },
      {
        "fill": "#3ccfcf",
        "d": "M4 11h2v1h-2zM7 11h2v1h-2z"
      }
    ]
  },
  "ghost": {
    "name": "Ghost",
    "base": [
      {
        "fill": "#6b4fa8",
        "d": "M4 0h4v1h-4zM3 1h1v1h-1zM8 1h1v1h-1zM2 2h1v1h-1zM9 2h1v1h-1zM1 3h1v1h-1zM10 3h1v1h-1zM1 4h1v1h-1zM10 4h1v1h-1zM1 5h1v1h-1zM10 5h1v1h-1zM1 6h1v1h-1zM10 6h1v1h-1zM1 7h1v1h-1zM10 7h1v1h-1zM1 8h1v1h-1zM10 8h1v1h-1zM1 9h1v1h-1zM10 9h1v1h-1z"
      },
      {
        "fill": "#f6f0ff",
        "d": "M4 1h4v1h-4zM3 2h6v1h-6zM2 3h2v1h-2zM5 3h2v1h-2zM8 3h2v1h-2zM2 4h2v1h-2zM5 4h2v1h-2zM8 4h2v1h-2zM3 5h6v1h-6zM2 6h7v1h-7zM2 7h5v1h-5zM2 8h5v1h-5zM2 9h5v1h-5z"
      },
      {
        "fill": "#1a0836",
        "d": "M4 3h1v1h-1zM7 3h1v1h-1zM4 4h1v1h-1zM7 4h1v1h-1z"
      },
      {
        "fill": "#ff7eb6",
        "d": "M2 5h1v1h-1zM9 5h1v1h-1z"
      },
      {
        "fill": "#d1c1f5",
        "d": "M9 6h1v1h-1zM7 7h3v1h-3zM7 8h3v1h-3zM7 9h3v1h-3z"
      }
    ],
    "legsA": [
      {
        "fill": "#6b4fa8",
        "d": "M1 10h1v1h-1zM4 10h2v1h-2zM8 10h1v1h-1zM10 10h1v1h-1zM2 11h2v1h-2zM6 11h2v1h-2zM9 11h1v1h-1z"
      },
      {
        "fill": "#f6f0ff",
        "d": "M2 10h2v1h-2zM6 10h2v1h-2zM9 10h1v1h-1z"
      }
    ],
    "legsB": [
      {
        "fill": "#6b4fa8",
        "d": "M1 10h1v1h-1zM3 10h1v1h-1zM6 10h2v1h-2zM10 10h1v1h-1zM1 11h1v1h-1zM4 11h2v1h-2zM8 11h2v1h-2z"
      },
      {
        "fill": "#f6f0ff",
        "d": "M2 10h1v1h-1zM4 10h2v1h-2zM8 10h2v1h-2z"
      }
    ]
  },
  "wifi": {
    "name": "Wi-Fi Router",
    "base": [
      {
        "fill": "#3ccfcf",
        "d": "M3 0h6v1h-6zM4 1h4v1h-4zM5 2h2v1h-2zM7 6h2v1h-2z"
      },
      {
        "fill": "#7255b5",
        "d": "M2 1h1v1h-1zM9 1h1v1h-1zM2 2h1v1h-1zM9 2h1v1h-1zM2 3h1v1h-1zM9 3h1v1h-1zM1 4h10v1h-10zM0 5h1v1h-1zM11 5h1v1h-1zM0 6h1v1h-1zM11 6h1v1h-1zM0 7h1v1h-1zM11 7h1v1h-1zM0 8h1v1h-1zM11 8h1v1h-1zM1 9h10v1h-10z"
      },
      {
        "fill": "#e2d6fa",
        "d": "M1 5h10v1h-10z"
      },
      {
        "fill": "#27174d",
        "d": "M1 6h1v1h-1zM3 6h1v1h-1zM5 6h1v1h-1zM10 6h1v1h-1zM1 7h8v1h-8zM10 7h1v1h-1zM1 8h10v1h-10z"
      },
      {
        "fill": "#1a0836",
        "d": "M2 6h1v1h-1zM4 6h1v1h-1zM6 6h1v1h-1z"
      },
      {
        "fill": "#3df0b0",
        "d": "M9 6h1v1h-1z"
      },
      {
        "fill": "#ff2d8f",
        "d": "M9 7h1v1h-1z"
      }
    ],
    "legsA": [
      {
        "fill": "#7255b5",
        "d": "M4 10h1v1h-1zM7 10h1v1h-1z"
      },
      {
        "fill": "#3ccfcf",
        "d": "M3 11h2v1h-2zM7 11h2v1h-2z"
      }
    ],
    "legsB": [
      {
        "fill": "#7255b5",
        "d": "M4 10h1v1h-1zM7 10h1v1h-1z"
      },
      {
        "fill": "#3ccfcf",
        "d": "M4 11h2v1h-2zM7 11h2v1h-2z"
      }
    ]
  }
};

export const HERO_PAIRS: HeroPairDef[] = [
  {
    "id": "banana-nasa",
    "leftWord": "BANANA",
    "rightWord": "NASA",
    "leftSprite": "banana",
    "rightSprite": "astronaut",
    "lowWord": "Food",
    "lowScore": 15,
    "highWord": "Potassium-40",
    "highScore": 100
  },
  {
    "id": "duck-coding",
    "leftWord": "DUCK",
    "rightWord": "CODING",
    "leftSprite": "duck",
    "rightSprite": "laptop",
    "lowWord": "Bath toy",
    "lowScore": 15,
    "highWord": "Debugging",
    "highScore": 100
  },
  {
    "id": "pigeon-fbi",
    "leftWord": "PIGEON",
    "rightWord": "FBI",
    "leftSprite": "pigeon",
    "rightSprite": "drone",
    "lowWord": "Bird",
    "lowScore": 15,
    "highWord": "Surveillance",
    "highScore": 100
  },
  {
    "id": "ghost-wifi",
    "leftWord": "GHOST",
    "rightWord": "WIFI",
    "leftSprite": "ghost",
    "rightSprite": "wifi",
    "lowWord": "Invisible",
    "lowScore": 15,
    "highWord": "Dead zone",
    "highScore": 100
  }
];

export const RESERVED_HOME_PAIR_IDS = new Set(HERO_PAIRS.map((p) => p.id));
