// The screenshot scenes behind ?shot=start|play|night|end. Each one plays the real
// rules forward from a fresh world for a fixed amount of game time, steered by a
// simple autopilot that spends resources on buildings in a sensible order, so the
// frame is what a real game looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { createWorld, fastForward, placeBuilding, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

// Where the autopilot builds, in priority order: food first, then homes, then camps.
const BUILD_PLAN = [
  ['farm', 7, 7],
  ['hut', 13, 7],
  ['lumber', 6, 6],
  ['quarry', 14, 4],
  ['farm', 8, 8],
  ['torch', 9, 4],
  ['well', 13, 3],
  ['torch', 11, 4],
  ['hut', 6, 3],
];

function autopilotStep(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.over) break;
    if (i % 60 === 0) {
      for (const [key, col, row] of BUILD_PLAN) {
        if (placeBuilding(world, key, col, row)) break;
      }
    }
    stepWorld(world, STEP);
  }
}

/**
 * Set `world` to the named scene (start, play, night or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  if (name === 'play') {
    autopilotStep(world, 150);
    world.buildMenuOpen = true;
    world.buildSelected = 'farm';
    world.ghost = { col: 7, row: 8, valid: true };
    world.speed = 1;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'night') {
    autopilotStep(world, 560); // into Day 10, Winter
    // Step on until it is properly dark.
    let guard = 0;
    while (world.time < 0.9 && guard < 6000 && !world.over) { stepWorld(world, STEP); guard += 1; }
    world.buildMenuOpen = false;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    autopilotStep(world, 760); // through Day 13's dawn if the colony holds
    return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY };
  }
  fastForward(world, 4);
  return { screen: SCREEN_TITLE };
}

export { createWorld };
