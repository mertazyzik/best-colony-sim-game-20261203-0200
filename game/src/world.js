// EMBERHOLD — the colony simulation. A top-down settlement on a 20x10 tile map:
// named colonists walk to trees, rocks, berry bushes and farm plots, work, carry
// the yield back to the hearth and deposit it; the player spends resources on
// buildings from the build menu. Days tick by, seasons change, and at each dawn
// the colony eats, grows, and — if it is hungry too often — shrinks. Survive to
// the dawn of day 13 and the Vale endures.
import {
  BUILDINGS, BUILD_SECONDS, CARRY_MAX, COLONIST_COLORS, COLONIST_NAMES,
  COLS, DAY_SECONDS, FARM_GROW_SECONDS, FARM_YIELD, HUNGER_LIMIT, MAP_X, MAP_Y,
  MAX_POP, NODE_AMOUNT, NODE_REGROW_DAYS, ROLE_ORDER, ROWS, SEASONS, SEASON_DAYS,
  START_RESOURCES, TILE, WALK_SPEED, WIN_DAY, WORK_SECONDS,
} from './config.js';
import { createRandom } from './random.js';

export const HEARTH = { col: 10, row: 5 };

/** Fresh world for a seed. */
export function createWorld(seed) {
  const rng = createRandom(seed);
  const world = {
    seed,
    day: 1,
    time: 0.08, // just after dawn
    resources: { ...START_RESOURCES },
    tiles: [],
    colonists: [],
    log: [],
    events: [],
    over: null,
    score: 0,
    stats: { gathered: 0, built: 0, harvested: 0, meals: 0, settlers: 0 },
    speed: 1,
    paused: false,
    buildMenuOpen: false,
    buildSelected: 'hut',
    ghost: null,
    selected: null,
    muted: false,
  };
  for (let row = 0; row < ROWS; row += 1) {
    const line = [];
    for (let col = 0; col < COLS; col += 1) line.push({ node: null, building: null, path: false });
    world.tiles.push(line);
  }
  // Dirt paths around the hearth.
  for (let col = 7; col <= 13; col += 1) world.tiles[5][col].path = true;
  for (let row = 3; row <= 7; row += 1) world.tiles[row][10].path = true;
  // The hearth hall, one hut and one farm plot are already standing.
  world.tiles[HEARTH.row][HEARTH.col].building = { key: 'hearth', progress: 1 };
  world.tiles[3][8].building = { key: 'hut', progress: 1 };
  world.tiles[6][12].building = { key: 'farm', progress: 1, farmStage: 0, farmTimer: 0 };
  // Scatter resource nodes, keeping the middle clear.
  const spots = [];
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      if (Math.abs(col - 10) + Math.abs(row - 5) < 4) continue;
      if (world.tiles[row][col].building) continue;
      spots.push([col, row]);
    }
  }
  const shuffle = (arr) => { for (let i = arr.length - 1; i > 0; i -= 1) { const j = Math.floor(rng() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
  shuffle(spots);
  const put = (type, n) => {
    for (let i = 0; i < n && spots.length > 0; i += 1) {
      const [col, row] = spots.pop();
      world.tiles[row][col].node = { type, amount: NODE_AMOUNT[type], regrow: 0 };
    }
  };
  put('tree', 9);
  put('rock', 6);
  put('berry', 5);
  // Five founders, each with a role.
  const founders = ['woodcutter', 'woodcutter', 'miner', 'farmer', 'builder'];
  for (let i = 0; i < 5; i += 1) {
    world.colonists.push(makeColonist(world, i, founders[i], HEARTH.col * TILE + TILE / 2 + (i - 2) * 26, HEARTH.row * TILE + TILE / 2 + 18));
  }
  say(world, 'Five settlers light the hearth of Emberhold.');
  return world;
}

function makeColonist(world, index, role, x, y, nameOverride) {
  return {
    id: index + 1,
    name: nameOverride || COLONIST_NAMES[index % COLONIST_NAMES.length],
    color: COLONIST_COLORS[index % COLONIST_COLORS.length],
    role,
    x, y,
    state: 'idle', // idle | walk | work | return
    tx: x, ty: y,
    target: null, // {kind:'node'|'farm'|'build'|'hearth', col, row}
    progress: 0,
    carry: 0,
    carryKind: null,
    hungry: 0,
    bob: Math.random() * 6.28,
  };
}

export function seasonOf(world) {
  return SEASONS[Math.min(3, Math.floor((world.day - 1) / SEASON_DAYS))];
}

export function isWinter(world) { return seasonOf(world) === 'Winter'; }

export function isNight(world) { return world.time < 0.12 || world.time > 0.88; }

/** Daylight 0..1: full at noon, dark at midnight. */
export function daylight(world) {
  const t = world.time;
  if (t < 0.12) return t / 0.12 * 0.45;
  if (t < 0.5) return 0.45 + (t - 0.12) / 0.38 * 0.55;
  if (t < 0.88) return 1 - (t - 0.5) / 0.38 * 0.55;
  return 0.45 - (t - 0.88) / 0.12 * 0.45;
}

export function housingCapacity(world) {
  let huts = 0;
  forEachBuilding(world, (b) => { if (b.key === 'hut' && b.progress >= 1) huts += 1; });
  return 4 + huts * 2;
}

export function hasBuilding(world, key) {
  let found = false;
  forEachBuilding(world, (b) => { if (b.key === key && b.progress >= 1) found = true; });
  return found;
}

export function forEachBuilding(world, fn) {
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const b = world.tiles[row][col].building;
      if (b) fn(b, col, row);
    }
  }
}

export function tileCentre(col, row) {
  return { x: MAP_X + col * TILE + TILE / 2, y: MAP_Y + row * TILE + TILE / 2 };
}

export function tileAt(px, py) {
  const col = Math.floor((px - MAP_X) / TILE);
  const row = Math.floor((py - MAP_Y) / TILE);
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return null;
  return { col, row };
}

function say(world, text) {
  world.log.push(text);
  if (world.log.length > 3) world.log.shift();
}

function affords(world, cost) {
  return Object.entries(cost).every(([k, v]) => world.resources[k] >= v);
}

export function canPlace(world, key, col, row) {
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return false;
  const tile = world.tiles[row][col];
  if (tile.building || tile.node) return false;
  if (!affords(world, BUILDINGS[key].cost)) return false;
  return true;
}

export function placeBuilding(world, key, col, row) {
  if (!canPlace(world, key, col, row)) return false;
  const cost = BUILDINGS[key].cost;
  for (const [k, v] of Object.entries(cost)) world.resources[k] -= v;
  const b = { key, progress: 0 };
  if (key === 'farm') { b.farmStage = 0; b.farmTimer = 0; }
  world.tiles[row][col].building = b;
  world.events.push('build-start');
  say(world, `${BUILDINGS[key].name} staked out — a builder is on the way.`);
  return true;
}

export function setRole(world, id, role) {
  const c = world.colonists.find((x) => x.id === id);
  if (!c || !ROLE_ORDER.includes(role)) return;
  c.role = role;
  c.state = 'idle';
  c.target = null;
  c.progress = 0;
  say(world, `${c.name} is now a ${role}.`);
}

export function colonistAt(world, px, py) {
  let best = null;
  let bestD = 30;
  for (const c of world.colonists) {
    const d = Math.hypot(c.x - px, c.y - py);
    if (d < bestD) { best = c; bestD = d; }
  }
  return best;
}

/** Nearest node of a type with anything left to gather. */
function nearestNode(world, type, x, y) {
  let best = null;
  let bestD = Infinity;
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const n = world.tiles[row][col].node;
      if (!n || n.type !== type || n.amount <= 0) continue;
      if (type === 'berry' && isWinter(world)) continue;
      const c = tileCentre(col, row);
      const d = Math.hypot(c.x - x, c.y - y);
      if (d < bestD) { best = { col, row, node: n }; bestD = d; }
    }
  }
  return best;
}

function nearestFarm(world, readyOnly, x, y) {
  let best = null;
  let bestD = Infinity;
  forEachBuilding(world, (b, col, row) => {
    if (b.key !== 'farm' || b.progress < 1) return;
    if (readyOnly && b.farmStage < 2) return;
    if (!readyOnly && b.farmStage >= 2) return;
    const c = tileCentre(col, row);
    const d = Math.hypot(c.x - x, c.y - y);
    if (d < bestD) { best = { col, row, building: b }; bestD = d; }
  });
  return best;
}

function nearestBuild(world, x, y) {
  let best = null;
  let bestD = Infinity;
  forEachBuilding(world, (b, col, row) => {
    if (b.progress >= 1) return;
    const c = tileCentre(col, row);
    const d = Math.hypot(c.x - x, c.y - y);
    if (d < bestD) { best = { col, row, building: b }; bestD = d; }
  });
  return best;
}

function assign(c, world) {
  const go = (kind, col, row) => {
    const c0 = tileCentre(col, row);
    c.target = { kind, col, row };
    c.tx = c0.x;
    c.ty = c0.y;
    c.state = 'walk';
    c.progress = 0;
  };
  if (c.role === 'builder') {
    const site = nearestBuild(world, c.x, c.y);
    if (site) { go('build', site.col, site.row); return; }
  }
  if (c.role === 'farmer') {
    const ready = nearestFarm(world, true, c.x, c.y);
    if (ready) { go('farm', ready.col, ready.row); return; }
    const growing = nearestFarm(world, false, c.x, c.y);
    if (growing) { go('farm', growing.col, growing.row); return; }
    const berry = nearestNode(world, 'berry', c.x, c.y);
    if (berry) { go('node', berry.col, berry.row); return; }
  }
  if (c.role === 'woodcutter') {
    const tree = nearestNode(world, 'tree', c.x, c.y);
    if (tree) { go('node', tree.col, tree.row); return; }
  }
  if (c.role === 'miner') {
    const rock = nearestNode(world, 'rock', c.x, c.y);
    if (rock) { go('node', rock.col, rock.row); return; }
  }
  // Fallback: any work at all, so nobody stands idle while the colony needs hands.
  const tree = nearestNode(world, 'tree', c.x, c.y);
  if (tree) { go('node', tree.col, tree.row); return; }
  const berry = nearestNode(world, 'berry', c.x, c.y);
  if (berry) { go('node', berry.col, berry.row); return; }
  const rock = nearestNode(world, 'rock', c.x, c.y);
  if (rock) { go('node', rock.col, rock.row); return; }
  c.state = 'idle';
  c.target = null;
}

function stepColonist(c, world, dt) {
  c.bob += dt * 6;
  if (c.state === 'idle') { assign(c, world); return; }
  if (c.state === 'walk' || c.state === 'return') {
    const dx = c.tx - c.x;
    const dy = c.ty - c.y;
    const d = Math.hypot(dx, dy);
    const step = WALK_SPEED * dt;
    if (d <= step + 2) {
      c.x = c.tx;
      c.y = c.ty;
      if (c.state === 'return') {
        if (c.carry > 0 && c.carryKind) {
          world.resources[c.carryKind] += c.carry;
          world.stats.gathered += c.carry;
          world.events.push(c.carryKind === 'food' ? 'harvest' : c.carryKind === 'stone' ? 'pick' : 'chop');
          c.carry = 0;
          c.carryKind = null;
        }
        c.state = 'idle';
        c.target = null;
      } else {
        c.state = 'work';
        c.progress = 0;
      }
    } else {
      c.x += (dx / d) * step;
      c.y += (dy / d) * step;
    }
    return;
  }
  if (c.state === 'work') {
    const t = c.target;
    if (!t) { c.state = 'idle'; return; }
    if (t.kind === 'node') {
      const tile = world.tiles[t.row][t.col];
      const n = tile.node;
      if (!n || n.amount <= 0) { c.state = 'idle'; c.target = null; return; }
      c.progress += dt / WORK_SECONDS;
      if (c.progress >= 1) {
        const boost = (n.type === 'tree' && hasBuilding(world, 'lumber')) || (n.type === 'rock' && hasBuilding(world, 'quarry'));
        const yield_ = boost ? CARRY_MAX + 1 : CARRY_MAX;
        const got = Math.min(yield_, n.amount);
        n.amount -= got;
        if (n.amount <= 0) n.regrow = NODE_REGROW_DAYS;
        c.carry = got;
        c.carryKind = n.type === 'tree' ? 'wood' : n.type === 'rock' ? 'stone' : 'food';
        c.progress = 0;
        headHome(c);
      }
      return;
    }
    if (t.kind === 'farm') {
      const b = world.tiles[t.row][t.col].building;
      if (!b || b.key !== 'farm' || b.progress < 1) { c.state = 'idle'; c.target = null; return; }
      c.progress += dt / WORK_SECONDS;
      if (c.progress >= 1) {
        c.progress = 0;
        if (b.farmStage >= 2) {
          world.resources.food += FARM_YIELD;
          world.stats.harvested += 1;
          world.events.push('harvest');
          say(world, `${c.name} harvested ${FARM_YIELD} food.`);
          b.farmStage = 0;
          b.farmTimer = 0;
          c.state = 'idle';
          c.target = null;
        } else {
          b.farmTimer += FARM_GROW_SECONDS * 0.5; // a tended plot jumps ahead
        }
      }
      return;
    }
    if (t.kind === 'build') {
      const b = world.tiles[t.row][t.col].building;
      if (!b || b.progress >= 1) { c.state = 'idle'; c.target = null; return; }
      c.progress += dt / BUILD_SECONDS;
      if (Math.floor(c.progress * 4) !== Math.floor((c.progress - dt / BUILD_SECONDS) * 4)) world.events.push('hammer');
      if (c.progress >= 1) {
        b.progress = 1;
        world.stats.built += 1;
        world.events.push('build-done');
        say(world, `${BUILDINGS[b.key].name} finished — ${c.name} did fine work.`);
        c.state = 'idle';
        c.target = null;
      }
      return;
    }
    c.state = 'idle';
    c.target = null;
  }
}

function headHome(c) {
  const h = tileCentre(HEARTH.col, HEARTH.row);
  c.tx = h.x;
  c.ty = h.y;
  c.target = { kind: 'hearth', col: HEARTH.col, row: HEARTH.row };
  c.state = 'return';
}

/** One dawn: eat, grow, shrink, and check the end of the run. */
function dawn(world) {
  world.day += 1;
  world.events.push('dawn');
  // Regrow depleted nodes.
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const n = world.tiles[row][col].node;
      if (n && n.amount <= 0 && n.regrow > 0) {
        n.regrow -= 1;
        if (n.regrow === 0) n.amount = NODE_AMOUNT[n.type];
      }
    }
  }
  // Eat.
  const pop = world.colonists.length;
  const eaten = Math.min(pop, world.resources.food);
  world.resources.food -= eaten;
  world.stats.meals += eaten;
  let fed = eaten;
  for (const c of world.colonists) {
    if (fed > 0) { c.hungry = 0; fed -= 1; }
    else c.hungry += 1;
  }
  const limit = HUNGER_LIMIT + (hasBuilding(world, 'well') ? 1 : 0);
  const leaving = world.colonists.filter((c) => c.hungry >= limit);
  for (const c of leaving) {
    world.colonists = world.colonists.filter((x) => x !== c);
    world.events.push('leave');
    say(world, `${c.name} left the Vale, hungry and cold.`);
  }
  // A new settler arrives while there is room — always a name nobody here has.
  if (world.colonists.length < Math.min(MAX_POP, housingCapacity(world))) {
    const index = world.colonists.length + world.stats.settlers;
    const role = ROLE_ORDER[world.stats.settlers % ROLE_ORDER.length];
    const used = new Set(world.colonists.map((c) => c.name));
    const name = COLONIST_NAMES.find((n) => !used.has(n)) || `Settler ${index + 1}`;
    const h = tileCentre(HEARTH.col, HEARTH.row);
    const c = makeColonist(world, index, role, h.x, h.y + 30, name);
    world.colonists.push(c);
    world.stats.settlers += 1;
    world.events.push('arrive');
    say(world, `A new settler, ${c.name} the ${role}, joins Emberhold.`);
  }
  say(world, `Day ${world.day} dawns — ${seasonOf(world)}.`);
  if (world.day >= WIN_DAY) {
    world.over = 'win';
    world.events.push('win');
    world.score = world.day * 10 + world.colonists.length * 25 + world.resources.wood + world.resources.stone + world.resources.food;
    say(world, 'The Vale endures — twelve days, and the hearth still burns.');
    return;
  }
  if (world.colonists.length === 0) {
    world.over = 'lose';
    world.events.push('lose');
    say(world, 'The hearth has gone cold.');
  }
}

/** Advance the world by dt seconds (call with the fixed STEP). */
export function stepWorld(world, dt) {
  if (world.over || world.paused) return;
  world.time += (dt * world.speed) / DAY_SECONDS;
  // Farms grow on their own; faster with a well; never in Winter.
  if (!isWinter(world)) {
    const rate = hasBuilding(world, 'well') ? 1.25 : 1;
    forEachBuilding(world, (b) => {
      if (b.key === 'farm' && b.progress >= 1 && b.farmStage < 2) {
        b.farmTimer += dt * world.speed * rate;
        while (b.farmTimer >= FARM_GROW_SECONDS && b.farmStage < 2) {
          b.farmTimer -= FARM_GROW_SECONDS;
          b.farmStage += 1;
        }
      }
    });
  }
  for (const c of [...world.colonists]) stepColonist(c, world, dt * world.speed);
  if (world.time >= 1) {
    world.time -= 1;
    dawn(world);
  }
}

/** Run the sim forward `seconds` of game time in fixed steps. */
export function fastForward(world, seconds) {
  const steps = Math.round(seconds / (1 / 60));
  for (let i = 0; i < steps && !world.over; i += 1) stepWorld(world, 1 / 60);
}
