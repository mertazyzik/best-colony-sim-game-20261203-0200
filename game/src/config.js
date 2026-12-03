// EMBERHOLD — Hearth of the Vale. Every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Top HUD bar height; the map sits below it, and a thin log bar at the bottom. */
export const HUD_H = 56;
export const LOG_H = 24;
export const TILE = 64;
export const COLS = 20;
export const ROWS = 10;
export const MAP_X = 0;
export const MAP_Y = HUD_H;
export const MAP_W = COLS * TILE;
export const MAP_H = ROWS * TILE;

/** Seconds of game time in one day at 1x speed. */
export const DAY_SECONDS = 60;
/** Days in each season; four seasons make the 12-day run to victory. */
export const SEASON_DAYS = 3;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
/** Survive to the dawn of this day to win. */
export const WIN_DAY = 13;
/** Population cap. */
export const MAX_POP = 8;

export const WALK_SPEED = 78; // px per second
export const WORK_SECONDS = 1.6; // seconds of work per gathering cycle
export const CARRY_MAX = 3; // units carried per trip (4 with a camp/quarry)
export const NODE_AMOUNT = { tree: 9, rock: 9, berry: 6 };
export const NODE_REGROW_DAYS = 2;
export const FARM_GROW_SECONDS = 45;
export const FARM_YIELD = 6;
export const BUILD_SECONDS = 6; // seconds a builder spends raising a building
export const HUNGER_LIMIT = 2; // hungry dawns in a row before a colonist leaves

export const START_RESOURCES = { wood: 40, stone: 25, food: 30, coin: 10 };

/** Building catalogue: key, name, cost, description, colour. */
export const BUILDINGS = {
  hut: { name: "Settler's Hut", cost: { wood: 20 }, desc: 'Houses 2 more settlers. A new settler arrives each dawn while there is room.', color: '#b07a45' },
  farm: { name: 'Farm Plot', cost: { wood: 15 }, desc: 'Farmers sow and harvest it. Each harvest brings 6 food. Farms rest in Winter.', color: '#c9a227' },
  lumber: { name: 'Lumber Camp', cost: { wood: 25, stone: 10 }, desc: 'Woodcutters carry 4 wood per trip instead of 3.', color: '#8a5a2b' },
  quarry: { name: 'Stone Quarry', cost: { wood: 10, stone: 20 }, desc: 'Miners carry 4 stone per trip instead of 3.', color: '#7d8590' },
  well: { name: 'Stone Well', cost: { stone: 15 }, desc: 'Fresh water: farms grow 25% faster, and colonists stay one extra hungry dawn.', color: '#5b8fa8' },
  torch: { name: 'Brazier Torch', cost: { wood: 5 }, desc: 'Lights the night and warms hearts: +1 morale for the whole colony.', color: '#e08a2e' },
};
export const BUILD_ORDER = ['hut', 'farm', 'lumber', 'quarry', 'well', 'torch'];

export const ROLES = {
  woodcutter: { name: 'Woodcutter', color: '#4caf50', verb: 'chopping', target: 'tree' },
  miner: { name: 'Miner', color: '#90a4ae', verb: 'mining', target: 'rock' },
  farmer: { name: 'Farmer', color: '#fdd835', verb: 'tending', target: 'farm' },
  builder: { name: 'Builder', color: '#ff8a65', verb: 'building', target: 'build' },
};
export const ROLE_ORDER = ['woodcutter', 'miner', 'farmer', 'builder'];

export const COLONIST_NAMES = ['Mara', 'Tobin', 'Selka', 'Orrin', 'Fenn', 'Ilse', 'Bram', 'Wren'];
export const COLONIST_COLORS = ['#e57373', '#64b5f6', '#81c784', '#ffb74d', '#ba68c8', '#4db6ac', '#f06292', '#aed581'];

export const PALETTE = {
  hud: '#2b2118',
  hudEdge: '#4a3624',
  text: '#f5ead6',
  muted: '#c9b48f',
  panel: '#3a2d1e',
  panelEdge: '#6b4f2e',
  grassA: '#5d8a48',
  grassB: '#557f42',
  grassSpring: '#69a04e',
  grassSummer: '#5d8a48',
  grassAutumn: '#8a7a3f',
  grassWinter: '#7d8a8a',
  dirt: '#9a7b4f',
  path: '#b59a6a',
  water: '#4a7d96',
  wood: '#8a5a2b',
  stone: '#8d9299',
  food: '#e8c33c',
  coin: '#f2c94c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
