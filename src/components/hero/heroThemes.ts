export type SkySlot = 'midnight' | 'dawn' | 'dusk' | 'evening';

export interface HeroTheme {
  id: SkySlot;
  label: string;
  hours: string;
  bgStops: Array<[number, string]>;
  hillFar: string;
  hillNear: string;
  towerFill: string;
  towerStroke: string;
  cableColor: string;
  stayColor: string;
  deckFill: string;
  deckTop: string;
  beaconColor: string;
  waterGlint: string;
  cloudFill: string;
  cloudHi: string;
  celestialType: 'crescent' | 'sun_low' | 'sun_mid' | 'orb_full';
  celestialColor: string;
  haloColor: string;
  hasComet: boolean;
  hasLanterns: boolean;
  hasArches: boolean;
  hasCableBeacons: boolean;
  starsMode: SkySlot;
  panelBg: string;
  border: string;
  titleShadow: string;
}

export const HERO_THEMES: Record<SkySlot, HeroTheme> = {
  "midnight": {
    "id": "midnight",
    "label": "Midnight",
    "hours": "00:00\u201305:59",
    "bgStops": [
      [
        0.0,
        "#080312"
      ],
      [
        0.28,
        "#100626"
      ],
      [
        0.47,
        "#200d47"
      ],
      [
        0.555,
        "#4c1c5d"
      ],
      [
        0.562,
        "#120728"
      ],
      [
        0.68,
        "#0c051c"
      ],
      [
        1.0,
        "#06020e"
      ]
    ],
    "hillFar": "#180a33",
    "hillNear": "#0e0620",
    "towerFill": "#14082b",
    "towerStroke": "#563890",
    "cableColor": "#5e43a0",
    "stayColor": "#3c2670",
    "deckFill": "#22114a",
    "deckTop": "#6243a4",
    "beaconColor": "#ff2d8f",
    "waterGlint": "#e8d2ff",
    "cloudFill": "#331654",
    "cloudHi": "#5d2a75",
    "celestialType": "crescent",
    "celestialColor": "#fff2cc",
    "haloColor": "#d596e0",
    "hasComet": false,
    "hasLanterns": false,
    "hasArches": false,
    "hasCableBeacons": true,
    "starsMode": "midnight",
    "panelBg": "rgba(11, 5, 24, 0.76)",
    "border": "#4a2f86",
    "titleShadow": "#3c2270"
  },
  "dawn": {
    "id": "dawn",
    "label": "Dawn",
    "hours": "06:00\u201311:59",
    "bgStops": [
      [
        0.0,
        "#120624"
      ],
      [
        0.26,
        "#240e46"
      ],
      [
        0.42,
        "#511c63"
      ],
      [
        0.51,
        "#b83e82"
      ],
      [
        0.558,
        "#f29d96"
      ],
      [
        0.563,
        "#2a1247"
      ],
      [
        0.67,
        "#16082c"
      ],
      [
        1.0,
        "#090416"
      ]
    ],
    "hillFar": "#3e1854",
    "hillNear": "#230e36",
    "towerFill": "#190b30",
    "towerStroke": "#70428a",
    "cableColor": "#7b4c96",
    "stayColor": "#4f2c6b",
    "deckFill": "#2d144a",
    "deckTop": "#8d55a0",
    "beaconColor": "#ffd27a",
    "waterGlint": "#f9baa3",
    "cloudFill": "#6e2b6b",
    "cloudHi": "#de7798",
    "celestialType": "sun_low",
    "celestialColor": "#fff4d4",
    "haloColor": "#ff9eb0",
    "hasComet": false,
    "hasLanterns": false,
    "hasArches": false,
    "hasCableBeacons": false,
    "starsMode": "dawn",
    "panelBg": "rgba(18, 8, 36, 0.72)",
    "border": "#5b3688",
    "titleShadow": "#59267a"
  },
  "dusk": {
    "id": "dusk",
    "label": "Dusk",
    "hours": "12:00\u201317:59",
    "bgStops": [
      [
        0.0,
        "#12081f"
      ],
      [
        0.3,
        "#241152"
      ],
      [
        0.46,
        "#421b6d"
      ],
      [
        0.555,
        "#a03177"
      ],
      [
        0.562,
        "#1a0b3c"
      ],
      [
        0.68,
        "#130829"
      ],
      [
        1.0,
        "#0b0516"
      ]
    ],
    "hillFar": "#2c1452",
    "hillNear": "#1b0b38",
    "towerFill": "#201048",
    "towerStroke": "#6b4fa8",
    "cableColor": "#6b4fa8",
    "stayColor": "#4a2f86",
    "deckFill": "#37206e",
    "deckTop": "#7658ba",
    "beaconColor": "#ffd27a",
    "waterGlint": "#f5d3a2",
    "cloudFill": "#482166",
    "cloudHi": "#8a3e7f",
    "celestialType": "sun_mid",
    "celestialColor": "#fff2c6",
    "haloColor": "#ec86b4",
    "hasComet": false,
    "hasLanterns": false,
    "hasArches": false,
    "hasCableBeacons": false,
    "starsMode": "dusk",
    "panelBg": "rgba(14, 6, 32, 0.72)",
    "border": "#4a2f86",
    "titleShadow": "#4a2f86"
  },
  "evening": {
    "id": "evening",
    "label": "Evening",
    "hours": "18:00\u201323:59",
    "bgStops": [
      [
        0.0,
        "#0d051d"
      ],
      [
        0.28,
        "#1e0c42"
      ],
      [
        0.46,
        "#3b175c"
      ],
      [
        0.555,
        "#802969"
      ],
      [
        0.562,
        "#15092b"
      ],
      [
        0.68,
        "#0f0721"
      ],
      [
        1.0,
        "#090414"
      ]
    ],
    "hillFar": "#251147",
    "hillNear": "#16092e",
    "towerFill": "#190b33",
    "towerStroke": "#5e4394",
    "cableColor": "#66489e",
    "stayColor": "#432975",
    "deckFill": "#281352",
    "deckTop": "#6d4ca8",
    "beaconColor": "#ffdf8c",
    "waterGlint": "#f0c994",
    "cloudFill": "#3a1959",
    "cloudHi": "#6e2f73",
    "celestialType": "orb_full",
    "celestialColor": "#fff0c2",
    "haloColor": "#cb7aa8",
    "hasComet": true,
    "hasLanterns": true,
    "hasArches": true,
    "hasCableBeacons": false,
    "starsMode": "evening",
    "panelBg": "rgba(12, 5, 28, 0.74)",
    "border": "#4d308a",
    "titleShadow": "#43267a"
  }
};

export function getSkySlotByHour(hour: number = new Date().getHours()): SkySlot {
  if (hour >= 0 && hour < 6) return 'midnight';
  if (hour >= 6 && hour < 12) return 'dawn';
  if (hour >= 12 && hour < 18) return 'dusk';
  return 'evening';
}
