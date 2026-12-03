// EMBERHOLD — pointer and keyboard input. Mouse clicks hit, in order: the HUD
// buttons, the build-menu cards, a colonist's role buttons, a map tile (place a
// building, or select a colonist). Keyboard: B build menu, Space pause, 1/2/3
// speed, M mute, Enter start, R restart, Esc close/deselect.
import { BUILD_ORDER, HUD_H, MAP_Y } from './config.js';
import { canPlace, colonistAt, placeBuilding, setRole, tileAt } from './world.js';

function inside(b, x, y) {
  return b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}

export function createInput(world, hooks) {
  const state = { mouseX: -1, mouseY: -1 };
  return {
    state,
    onPointerMove(x, y) {
      state.mouseX = x;
      state.mouseY = y;
      if (world.buildMenuOpen && y >= MAP_Y) {
        const t = tileAt(x, y);
        world.ghost = t ? { col: t.col, row: t.row, valid: canPlace(world, world.buildSelected, t.col, t.row) } : null;
      } else world.ghost = null;
    },
    onPointerDown(x, y) {
      hooks.ensureAudio();
      if (y < HUD_H) {
        for (const b of world._hudButtons || []) {
          if (inside(b, x, y)) { hooks.hudButton(b.id); return; }
        }
        return;
      }
      if (world.buildMenuOpen) {
        for (const card of world._menuCards || []) {
          if (inside(card, x, y)) { world.buildSelected = card.key; hooks.click(); return; }
        }
        const t = tileAt(x, y);
        if (t && world.buildSelected) {
          if (placeBuilding(world, world.buildSelected, t.col, t.row)) hooks.click();
          return;
        }
      }
      if (world.selected) {
        for (const b of world._roleButtons || []) {
          if (inside(b, x, y)) { setRole(world, world.selected, b.role); hooks.click(); return; }
        }
      }
      const c = colonistAt(world, x, y);
      if (c) { world.selected = c.id; hooks.click(); return; }
      world.selected = null;
    },
    onKey(key) {
      hooks.ensureAudio();
      if (key === 'Enter') { hooks.confirm(); return; }
      if (key === ' ') { hooks.togglePause(); return; }
      if (key === 'b' || key === 'B') { world.buildMenuOpen = !world.buildMenuOpen; hooks.click(); return; }
      if (key === 'Escape') { world.buildMenuOpen = false; world.selected = null; return; }
      if (key === 'm' || key === 'M') { hooks.toggleMute(); return; }
      if (key === 'r' || key === 'R') { hooks.restart(); return; }
      if (key === '1') { world.speed = 1; return; }
      if (key === '2') { world.speed = 2; return; }
      if (key === '3') { world.speed = 3; return; }
    },
  };
}

export { BUILD_ORDER };
