// Stillwater's tuning: every number, colour, species, spot and price in one place. The
// playfield is a fixed 1280x720 logical area; the renderer scales it to the window, so no
// rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, horizon: 250 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

// ---- time of day ----

/** The day runs from first light to last light, in minutes since midnight. */
export const DAY = {
  start: 5 * 60 + 20, // 05:20
  end: 20 * 60 + 10, // 20:10
  /** Game minutes that pass per real second while you fish (not while a panel is open). */
  minutePerSecond: 1.1,
  /** The clock a fresh day begins at. */
  startClock: 5 * 60 + 50,
};

/** The three phases fish key on. */
export const PHASES = ['dawn', 'day', 'dusk'];

// ---- palette, per phase ----

export const PALETTE = {
  phases: {
    dawn: {
      skyTop: '#2c3b54',
      skyBottom: '#9fb8cf',
      water: '#5a7d92',
      waterDeep: '#35536a',
      waterShine: '#cfe0ec',
      mist: '#d8e6ef',
      sun: '#f2c08b',
      shore: '#33414a',
      pine: '#28343c',
      hud: 'rgba(18, 26, 34, 0.72)',
      ink: '#e8eef4',
      inkMuted: '#a8bcc9',
    },
    day: {
      skyTop: '#6fa3c9',
      skyBottom: '#d7e9f2',
      water: '#6f9db4',
      waterDeep: '#41657c',
      waterShine: '#eaf4f9',
      mist: '#e6f0f4',
      sun: '#f7e3a6',
      shore: '#3d4a50',
      pine: '#2c3a3e',
      hud: 'rgba(16, 30, 40, 0.72)',
      ink: '#f3f8fb',
      inkMuted: '#b7cfdc',
    },
    dusk: {
      skyTop: '#3d3352',
      skyBottom: '#c9907d',
      water: '#5e5d80',
      waterDeep: '#3a3a58',
      waterShine: '#e7c8a8',
      mist: '#c9b3c0',
      sun: '#eab58a',
      shore: '#2e2c3a',
      pine: '#26242f',
      hud: 'rgba(20, 16, 28, 0.72)',
      ink: '#f5edf2',
      inkMuted: '#c3b6cc',
    },
  },
  // fixed accents
  dock: '#6a4f35',
  dockDark: '#4e3a28',
  reed: '#7c8f4e',
  reedDark: '#5c6b39',
  bobber: '#e5484d',
  bobberTop: '#f2f6f7',
  lineIdle: 'rgba(240, 244, 246, 0.75)',
  angler: '#33322f',
  anglerHat: '#c8a15a',
  good: '#3ecf7a',
  warn: '#e8c257',
  bad: '#e5484d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

// ---- spots: where the bobber can land, and what lives there ----

/** Each spot is a band of water, left to right, with a depth label the species key on. */
export const SPOTS = [
  { id: 'shallows', label: 'Shallows', x0: 300, x1: 470, depth: 'shallow' },
  { id: 'reedbed', label: 'Reed Bed', x0: 470, x1: 640, depth: 'shallow' },
  { id: 'open', label: 'Open Water', x0: 640, x1: 880, depth: 'mid' },
  { id: 'dropoff', label: 'The Drop-off', x0: 880, x1: 1080, depth: 'deep' },
  { id: 'deephole', label: 'Deep Hole', x0: 1080, x1: 1230, depth: 'deep' },
];

/** The band of water a cast may land in, for aim clamping. */
export const CAST = { x0: 300, x1: 1220, y0: 330, y1: 640 };

// ---- species ----

export const SPECIES = [
  {
    id: 'bluegill', name: 'Bluegill', shape: 'round',
    color: '#7f9fb5', belly: '#cfe0e8', accent: '#3e6b8a',
    minKg: 0.2, maxKg: 0.9, valuePerKg: 6, rarity: 0.26,
    spots: ['shallows', 'open'], times: ['dawn', 'day', 'dusk'], depth: 'any',
  },
  {
    id: 'perch', name: 'Perch', shape: 'stocky',
    color: '#b9a53c', belly: '#e8d98a', accent: '#4a5a24',
    minKg: 0.3, maxKg: 1.4, valuePerKg: 9, rarity: 0.20,
    spots: ['reedbed', 'shallows'], times: ['dawn', 'day'], depth: 'shallow',
  },
  {
    id: 'bass', name: 'Largemouth Bass', shape: 'stocky',
    color: '#4f7a3a', belly: '#cfd8a8', accent: '#2c4a22',
    minKg: 0.6, maxKg: 2.6, valuePerKg: 12, rarity: 0.16,
    spots: ['reedbed', 'open'], times: ['day'], depth: 'any',
  },
  {
    id: 'brown', name: 'Brown Trout', shape: 'slender',
    color: '#a06a35', belly: '#e6c98a', accent: '#7a2f2a',
    minKg: 0.5, maxKg: 3.2, valuePerKg: 15, rarity: 0.13,
    spots: ['open', 'dropoff'], times: ['dawn', 'dusk'], depth: 'mid',
  },
  {
    id: 'rainbow', name: 'Rainbow Trout', shape: 'slender',
    color: '#7a8a5c', belly: '#e8e6c8', accent: '#c9506a',
    minKg: 0.7, maxKg: 4.0, valuePerKg: 20, rarity: 0.07,
    spots: ['open', 'dropoff'], times: ['dawn'], depth: 'mid',
  },
  {
    id: 'walleye', name: 'Walleye', shape: 'slender',
    color: '#7a7a3a', belly: '#d8d8a8', accent: '#2c2c1a',
    minKg: 0.6, maxKg: 3.6, valuePerKg: 14, rarity: 0.10,
    spots: ['dropoff', 'deephole'], times: ['dusk'], depth: 'deep',
  },
  {
    id: 'pike', name: 'Northern Pike', shape: 'long',
    color: '#5a7a48', belly: '#d8e0b8', accent: '#24381c',
    minKg: 1.2, maxKg: 6.5, valuePerKg: 16, rarity: 0.05,
    spots: ['dropoff', 'deephole'], times: ['day'], depth: 'deep',
  },
  {
    id: 'catfish', name: 'Channel Catfish', shape: 'long',
    color: '#4a4a54', belly: '#8a8a92', accent: '#20202a',
    minKg: 1.0, maxKg: 8.0, valuePerKg: 11, rarity: 0.08,
    spots: ['deephole'], times: ['dusk'], depth: 'deep',
  },
  {
    id: 'ghost', name: 'Ghost Carp', shape: 'wide',
    color: '#d8b86a', belly: '#f2e6b8', accent: '#a07820',
    minKg: 3.0, maxKg: 9.5, valuePerKg: 30, rarity: 0.012,
    spots: ['deephole', 'dropoff'], times: ['dawn', 'dusk'], depth: 'deep',
  },
];

// ---- gear (the shop) ----

export const RODS = [
  { id: 'reed', name: 'Reed Rod', cost: 0, castPower: 0.62, castRange: 0.55 },
  { id: 'willow', name: 'Willow Rod', cost: 24, castPower: 0.78, castRange: 0.72 },
  { id: 'graphite', name: 'Graphite Rod', cost: 60, castPower: 0.95, castRange: 0.92 },
];

export const LINES = [
  { id: 'three', name: '3 lb Line', cost: 0, tolerance: 0.62 },
  { id: 'six', name: '6 lb Line', cost: 30, tolerance: 0.80 },
  { id: 'ten', name: '10 lb Line', cost: 72, tolerance: 1.0 },
];

export const LURES = [
  { id: 'worm', name: 'Dew Worm', cost: 0, lureLevel: 0 },
  { id: 'minnow', name: 'Live Minnow', cost: 18, lureLevel: 1 },
  { id: 'spoon', name: 'Copper Spoon', cost: 42, lureLevel: 2 },
  { id: 'crank', name: 'Diving Crank', cost: 78, lureLevel: 3 },
];

// ---- the cast and the fight ----

export const CASTING = {
  powerChargePerSec: 0.9,
  flySeconds: 0.85,
  /** How far a full-power cast travels (pixels), before the rod's own castRange scales it. */
  rangeMax: 840,
  /** The throw distance of a quick tap, as a share of the full cast. */
  minPower: 0.18,
  /** A cast charged below this power drifts a little on landing. */
  steadyPower: 0.45,
  /** How far a weak cast can drift off the aimed spot. */
  scatterPerMiss: 26,
};

export const BITE = {
  /** Seconds a bobber waits before the first possible nibble. */
  baseWait: 3.0,
  /** Extra random wait, sampled once per cast (seeded). */
  waitJitter: 4.5,
  /** Seconds the bobber sits before a fish considers the lure; lureLevel shortens it. */
  lureDelay: [0.9, 0.55, 0.3, 0.15],
  nibbleCount: 2,
  nibbleInterval: 0.55,
  /** How long the bobber stays under for the hook (seconds). */
  dunkSeconds: 0.72,
};

export const FIGHT = {
  /** Reel rate as a share of distance per second when the line is free. */
  reelPerSec: 0.32,
  /** Tension gained per second of reeling against a full pull. */
  tensionPerSec: 0.9,
  /** Tension lost per second while you ease off. */
  relaxPerSec: 1.1,
  /** Share of distance the fish runs back out per second while it pulls hard. */
  runPerSec: 0.20,
  /** Fish stamina drains this much per second while pulling. */
  staminaDrain: 0.16,
  /** Fish stamina recovers this much per second while resting (easing off). */
  staminaRecover: 0.05,
  /** Below this stamina the fish can be lifted. */
  liftStamina: 0.22,
  /** Below this distance the fish is beside the dock and lands. */
  landDistance: 0.16,
};

export const ECONOMY = { startCash: 0 };

// ---- scene geometry (shared by the world and the renderer) ----

export const SCENE = {
  dockX0: 56, // left edge of the dock, on the shore
  dockEndX: 476, // the end over the water
  deckY: 250, // the dock's walking surface (at the waterline)
  anglerFeetX: 404,
  anglerFeetY: 250,
  rodTipX: 452,
  rodTipY: 236,
};
