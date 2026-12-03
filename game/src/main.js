// EMBERHOLD — entry point. Fixed-step loop, letterboxed canvas, screenshot mode
// behind ?shot=start|play|night|end (with ?seed= for repeatability), and the
// window.__GAME handle the playtest drives.
import { FIELD, STEP } from './config.js';
import { createWorld, stepWorld } from './world.js';
import { render, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createInput } from './input.js';
import { ensureAudio, playEvent, setMuted } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '7') || 7;
const shotName = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

let world = createWorld(seed);
let screen = SCREEN_TITLE;
let t = 0;

function resize() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale);
  canvas.height = Math.round(FIELD.height * scale);
  canvas.style.width = `${canvas.width}px`;
  canvas.style.height = `${canvas.height}px`;
}
window.addEventListener('resize', resize);
resize();

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = FIELD.width / rect.width;
  const scaleY = FIELD.height / rect.height;
  return { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
}

function restart() {
  // Mutate the live world object in place: the input handlers and the render
  // loop all hold a reference to this same object.
  const next = createWorld((Date.now() % 100000) + 1);
  Object.keys(world).forEach((k) => delete world[k]);
  Object.assign(world, next);
  screen = SCREEN_TITLE;
  announce();
}

function announce() {
  if (!statusEl) return;
  statusEl.textContent = screen === SCREEN_TITLE
    ? 'Emberhold. Press Enter to found your colony.'
    : `Day ${world.day}, ${world.colonists.length} settlers, wood ${world.resources.wood}, stone ${world.resources.stone}, food ${world.resources.food}.`;
}

const input = createInput(world, {
  ensureAudio,
  click: () => playEvent('click'),
  confirm: () => {
    if (screen === SCREEN_TITLE) { screen = SCREEN_PLAY; announce(); }
    else if (screen === SCREEN_OVER) restart();
  },
  togglePause: () => { world.paused = !world.paused; },
  toggleMute: () => { world.muted = !world.muted; setMuted(world.muted); },
  restart,
  hudButton: (id) => {
    if (id === 'pause') world.paused = !world.paused;
    else if (id === 'speed1') world.speed = 1;
    else if (id === 'speed2') world.speed = 2;
    else if (id === 'speed3') world.speed = 3;
    else if (id === 'mute') { world.muted = !world.muted; setMuted(world.muted); }
    else if (id === 'build') world.buildMenuOpen = !world.buildMenuOpen;
    playEvent('click');
  },
});

canvas.addEventListener('pointermove', (e) => { const p = toLogical(e); input.onPointerMove(p.x, p.y); });
canvas.addEventListener('pointerdown', (e) => { const p = toLogical(e); input.onPointerDown(p.x, p.y); });
window.addEventListener('keydown', (e) => {
  if ([' ', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault();
  input.onKey(e.key);
});

// The input closures above capture the first world; restart mutates that same
// object in place, so no re-pointing is needed.
if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  render(ctx, world, screen, 4.2, 0);
  window.__SHOT_READY = true;
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    t += dt;
    if (screen === SCREEN_PLAY && !world.paused) {
      acc += dt;
      while (acc >= STEP) {
        stepWorld(world, STEP);
        for (const ev of world.events.splice(0)) playEvent(ev);
        acc -= STEP;
        if (world.over) { screen = SCREEN_OVER; announce(); break; }
      }
    }
    render(ctx, world, screen, t, 0);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

window.__GAME = {
  get world() { return world; },
  get screen() { return screen; },
  set screen(s) { screen = s; },
  restart,
};
announce();
