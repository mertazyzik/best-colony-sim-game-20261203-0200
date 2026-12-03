// EMBERHOLD — all drawing. One canvas, 1280x720 logical pixels, scaled to the
// window by main.js. No images: every tile, building and colonist is drawn.
import {
  BUILDINGS, BUILD_ORDER, COLS, FIELD, FONT, HUD_H, LOG_H, MAP_X, MAP_Y, PALETTE,
  ROLES, ROLE_ORDER, ROWS, SEASONS, TILE,
} from './config.js';
import { hash2 } from './random.js';
import { daylight, hasBuilding, isNight, seasonOf, tileCentre } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const MENU_X = 972;
const MENU_W = 296;
const MENU_Y = 64;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function grassColor(world) {
  const s = seasonOf(world);
  if (s === 'Spring') return PALETTE.grassSpring;
  if (s === 'Summer') return PALETTE.grassSummer;
  if (s === 'Autumn') return PALETTE.grassAutumn;
  return PALETTE.grassWinter;
}

function drawResourceIcon(ctx, kind, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'wood') {
    ctx.fillStyle = '#a4713a';
    ctx.fillRect(-s, -s * 0.45, s * 2, s * 0.9);
    ctx.fillStyle = '#d9a05b';
    ctx.beginPath();
    ctx.arc(s, 0, s * 0.45, 0, Math.PI * 2);
    ctx.arc(-s, 0, s * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7a4d20';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(s, 0, s * 0.22, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'stone') {
    ctx.fillStyle = '#9aa0a8';
    ctx.beginPath();
    ctx.moveTo(-s, s * 0.6);
    ctx.lineTo(-s * 0.4, -s * 0.7);
    ctx.lineTo(s * 0.5, -s * 0.5);
    ctx.lineTo(s, s * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c7ccd2';
    ctx.beginPath();
    ctx.moveTo(-s * 0.4, -s * 0.7);
    ctx.lineTo(s * 0.5, -s * 0.5);
    ctx.lineTo(s * 0.1, -s * 0.1);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'food') {
    ctx.strokeStyle = '#e8c33c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, s);
    ctx.lineTo(0, -s);
    ctx.stroke();
    ctx.fillStyle = '#f2d95c';
    for (let i = 0; i < 3; i += 1) {
      const yy = -s + i * s * 0.7;
      ctx.beginPath();
      ctx.ellipse(-s * 0.45, yy, s * 0.35, s * 0.22, -0.6, 0, Math.PI * 2);
      ctx.ellipse(s * 0.45, yy, s * 0.35, s * 0.22, 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'coin') {
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath();
    ctx.arc(0, 0, s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b8912a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#b8912a';
    ctx.font = `bold ${Math.round(s * 1.1)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('¢', 0, 1);
  }
  ctx.restore();
}

function drawTree(ctx, x, y, amount, t) {
  const sway = Math.sin(t * 1.2 + x * 0.05) * 2;
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(x - 3, y - 6, 6, 16);
  ctx.fillStyle = '#3f7a33';
  ctx.beginPath();
  ctx.arc(x + sway, y - 14, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4c8a3d';
  ctx.beginPath();
  ctx.arc(x - 8 + sway, y - 8, 11, 0, Math.PI * 2);
  ctx.arc(x + 9 + sway, y - 9, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5da24a';
  ctx.beginPath();
  ctx.arc(x - 3 + sway, y - 20, 8, 0, Math.PI * 2);
  ctx.fill();
  if (amount <= 4) { // nearly felled: a stump
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(x, y + 8, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRock(ctx, x, y) {
  ctx.fillStyle = '#7d838c';
  ctx.beginPath();
  ctx.moveTo(x - 16, y + 8);
  ctx.lineTo(x - 10, y - 12);
  ctx.lineTo(x + 6, y - 14);
  ctx.lineTo(x + 16, y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a7adb5';
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 12);
  ctx.lineTo(x + 6, y - 14);
  ctx.lineTo(x + 2, y - 2);
  ctx.lineTo(x - 6, y - 2);
  ctx.closePath();
  ctx.fill();
}

function drawBerry(ctx, x, y, t) {
  ctx.fillStyle = '#3f7a33';
  ctx.beginPath();
  ctx.arc(x - 8, y + 4, 11, 0, Math.PI * 2);
  ctx.arc(x + 8, y + 4, 11, 0, Math.PI * 2);
  ctx.arc(x, y - 4, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  const bob = Math.sin(t * 2 + x) * 0.5;
  for (const [dx, dy] of [[-6, -2], [5, 2], [0, -8]]) {
    ctx.beginPath();
    ctx.arc(x + dx, y + dy + bob, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBuilding(ctx, world, key, b, cx, cy, t) {
  ctx.save();
  ctx.translate(cx, cy);
  if (key === 'hearth') {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 22, 30, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8d9299';
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6e747c';
    ctx.beginPath();
    ctx.arc(0, 0, 26, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a4713a';
    ctx.fillRect(-14, -30, 28, 12);
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(-14, -30, 28, 4);
    const fl = Math.sin(t * 9) * 2;
    ctx.fillStyle = '#ff9d2e';
    ctx.beginPath();
    ctx.moveTo(-8, -18);
    ctx.quadraticCurveTo(-12, -30 - fl, 0, -34 - fl);
    ctx.quadraticCurveTo(12, -30 - fl, 8, -18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(-4, -18);
    ctx.quadraticCurveTo(-6, -26, 0, -28);
    ctx.quadraticCurveTo(6, -26, 4, -18);
    ctx.closePath();
    ctx.fill();
  } else if (key === 'hut') {
    ctx.fillStyle = '#c9a06a';
    ctx.fillRect(-20, -8, 40, 26);
    ctx.fillStyle = '#a4713a';
    ctx.beginPath();
    ctx.moveTo(-24, -8);
    ctx.lineTo(0, -28);
    ctx.lineTo(24, -8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(-6, 4, 12, 14);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(-16, -2, 8, 8);
    ctx.fillRect(8, -2, 8, 8);
  } else if (key === 'farm') {
    ctx.fillStyle = '#7a5230';
    rr(ctx, -26, -18, 52, 40, 4);
    ctx.fill();
    const stage = b.farmStage || 0;
    ctx.strokeStyle = '#5a3a1a';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-22, i * 11);
      ctx.lineTo(22, i * 11);
      ctx.stroke();
    }
    if (stage === 0) {
      ctx.fillStyle = '#e8c33c';
      for (let i = 0; i < 6; i += 1) { ctx.beginPath(); ctx.arc(-18 + i * 7, -11 + (i % 3) * 11, 1.8, 0, Math.PI * 2); ctx.fill(); }
    } else {
      const h = stage === 1 ? 8 : 15;
      const col = stage === 1 ? '#6fae4e' : '#e8c33c';
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 6; i += 1) {
        const x = -18 + i * 7;
        const y = -11 + (i % 3) * 11;
        ctx.beginPath();
        ctx.moveTo(x, y + 4);
        ctx.quadraticCurveTo(x - 3, y - h / 2, x, y - h);
        ctx.moveTo(x, y + 4);
        ctx.quadraticCurveTo(x + 3, y - h / 2, x, y - h);
        ctx.stroke();
      }
    }
  } else if (key === 'lumber') {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-22, 2, 44, 8);
    ctx.fillRect(-20, -6, 40, 8);
    ctx.fillStyle = '#d9a05b';
    ctx.beginPath();
    ctx.arc(22, 6, 4, 0, Math.PI * 2);
    ctx.arc(20, -2, 4, 0, Math.PI * 2);
    ctx.arc(-22, 6, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5a3a1a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-14, -8);
    ctx.lineTo(14, -22);
    ctx.stroke();
    ctx.fillStyle = '#c7ccd2';
    ctx.beginPath();
    ctx.moveTo(14, -22);
    ctx.lineTo(20, -14);
    ctx.lineTo(10, -12);
    ctx.closePath();
    ctx.fill();
  } else if (key === 'quarry') {
    drawRock(ctx, -8, 4);
    drawRock(ctx, 12, 8);
    ctx.fillStyle = '#5a3a1a';
    ctx.save();
    ctx.translate(-2, -14);
    ctx.rotate(-0.6);
    ctx.fillRect(-2, -12, 4, 24);
    ctx.restore();
    ctx.fillStyle = '#c7ccd2';
    ctx.beginPath();
    ctx.moveTo(-8, -26);
    ctx.lineTo(4, -26);
    ctx.lineTo(0, -18);
    ctx.closePath();
    ctx.fill();
  } else if (key === 'well') {
    ctx.fillStyle = '#8d9299';
    ctx.beginPath();
    ctx.arc(0, 6, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2f6d8a';
    ctx.beginPath();
    ctx.arc(0, 6, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-16, -22, 4, 26);
    ctx.fillRect(12, -22, 4, 26);
    ctx.fillStyle = '#a4713a';
    ctx.beginPath();
    ctx.moveTo(-20, -20);
    ctx.lineTo(0, -32);
    ctx.lineTo(20, -20);
    ctx.closePath();
    ctx.fill();
  } else if (key === 'torch') {
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(-2, -6, 4, 24);
    const fl = Math.sin(t * 11 + cx) * 2;
    ctx.fillStyle = '#ff9d2e';
    ctx.beginPath();
    ctx.moveTo(-7, -6);
    ctx.quadraticCurveTo(-10, -20 - fl, 0, -24 - fl);
    ctx.quadraticCurveTo(10, -20 - fl, 7, -6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.arc(0, -12, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (b.progress < 1) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(-26, -34, 52, 7);
    ctx.fillStyle = '#f2c94c';
    ctx.fillRect(-25, -33, 50 * Math.max(0, b.progress), 5);
  }
  ctx.restore();
}

function drawColonist(ctx, world, c, t) {
  const bob = c.state === 'walk' || c.state === 'return' ? Math.abs(Math.sin(c.bob)) * 2 : 0;
  ctx.save();
  ctx.translate(c.x, c.y - bob);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 14 + bob, 11, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: role-coloured tunic.
  ctx.fillStyle = ROLES[c.role].color;
  ctx.beginPath();
  ctx.arc(0, 4, 10, 0, Math.PI * 2);
  ctx.fill();
  // Head.
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath();
  ctx.arc(0, -8, 7, 0, Math.PI * 2);
  ctx.fill();
  // Hat.
  ctx.fillStyle = c.color;
  ctx.beginPath();
  ctx.arc(0, -10, 7, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-7, -11, 14, 2.5);
  // Tool in hand while working.
  if (c.state === 'work') {
    const swing = Math.sin(t * 10 + c.id) * 0.5;
    ctx.save();
    ctx.translate(10, 0);
    ctx.rotate(swing);
    ctx.strokeStyle = '#5a3a1a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(8, -8);
    ctx.stroke();
    ctx.fillStyle = '#c7ccd2';
    ctx.beginPath();
    ctx.arc(9, -9, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Work progress ring.
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -2, 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * c.progress);
    ctx.stroke();
  }
  // Carried goods.
  if (c.carry > 0 && c.carryKind) {
    drawResourceIcon(ctx, c.carryKind, 12, -14, 7);
    ctx.fillStyle = '#fff';
    ctx.font = `bold 10px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(c.carry), 20, -14);
  }
  // Name label.
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.strokeText(c.name, 0, -20);
  ctx.fillStyle = c.hungry > 0 ? '#ff9d7a' : '#fff';
  ctx.fillText(c.name, 0, -20);
  if (world.selected === c.id) {
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHud(ctx, world) {
  ctx.fillStyle = PALETTE.hud;
  ctx.fillRect(0, 0, FIELD.width, HUD_H);
  ctx.fillStyle = PALETTE.hudEdge;
  ctx.fillRect(0, HUD_H - 2, FIELD.width, 2);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 20px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('EMBERHOLD', 14, HUD_H / 2 - 1);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${FONT}`;
  ctx.fillText('Hearth of the Vale', 14, HUD_H - 12);
  // Resource chips.
  const res = [['wood', world.resources.wood], ['stone', world.resources.stone], ['food', world.resources.food], ['coin', world.resources.coin]];
  let x = 206;
  for (const [kind, val] of res) {
    ctx.fillStyle = '#241a10';
    rr(ctx, x, 10, 100, 36, 8);
    ctx.fill();
    ctx.strokeStyle = '#6b4f2e';
    ctx.lineWidth = 1;
    ctx.stroke();
    drawResourceIcon(ctx, kind, x + 20, 28, 10);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 17px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(String(val), x + 36, 29);
    x += 108;
  }
  // Day / season chip.
  const season = seasonOf(world);
  ctx.fillStyle = '#241a10';
  rr(ctx, x, 10, 180, 36, 8);
  ctx.fill();
  ctx.strokeStyle = '#6b4f2e';
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 16px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`Day ${world.day} · ${season}`, x + 90, 29);
  x += 188;
  // Clock: sun arc across the day.
  ctx.fillStyle = '#241a10';
  rr(ctx, x, 10, 56, 36, 8);
  ctx.fill();
  ctx.strokeStyle = '#6b4f2e';
  ctx.stroke();
  const ang = Math.PI * (1 - world.time);
  const cx = x + 28;
  const cy = 38;
  ctx.strokeStyle = '#6b4f2e';
  ctx.beginPath();
  ctx.arc(cx, cy, 12, Math.PI, Math.PI * 2);
  ctx.stroke();
  const sx = cx + Math.cos(ang) * 12;
  const sy = cy - Math.sin(ang) * 12;
  ctx.fillStyle = isNight(world) ? '#cfd8dc' : '#ffd23e';
  ctx.beginPath();
  ctx.arc(sx, sy, 5, 0, Math.PI * 2);
  ctx.fill();
  x += 64;
  // Buttons: pause, speed, sound, build.
  const buttons = [
    { label: world.paused ? '▶' : '❚❚', active: world.paused, id: 'pause' },
    { label: '1×', active: world.speed === 1, id: 'speed1' },
    { label: '2×', active: world.speed === 2, id: 'speed2' },
    { label: '3×', active: world.speed === 3, id: 'speed3' },
    { label: world.muted ? '🔇' : '♪', active: false, id: 'mute' },
    { label: '🔨 Build', active: world.buildMenuOpen, id: 'build' },
  ];
  world._hudButtons = [];
  for (const b of buttons) {
    const w = b.id === 'build' ? 88 : 40;
    ctx.fillStyle = b.active ? '#6b4f2e' : '#241a10';
    rr(ctx, x, 10, w, 36, 8);
    ctx.fill();
    ctx.strokeStyle = b.active ? '#f2c94c' : '#6b4f2e';
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(b.label, x + w / 2, 29);
    world._hudButtons.push({ id: b.id, x, y: 10, w, h: 36 });
    x += w + 5;
  }
  // Log bar.
  ctx.fillStyle = '#1d150d';
  ctx.fillRect(0, FIELD.height - LOG_H, FIELD.width, LOG_H);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const last = world.log[world.log.length - 1] || '';
  ctx.fillText(last, 14, FIELD.height - LOG_H / 2);
  ctx.textAlign = 'right';
  ctx.fillText(`${world.colonists.length} settlers · ${world.stats.harvested} harvests · goal: survive to Day 13`, FIELD.width - 14, FIELD.height - LOG_H / 2);
}

function drawBuildMenu(ctx, world) {
  const x = MENU_X;
  const w = MENU_W;
  let y = MENU_Y;
  ctx.fillStyle = 'rgba(20,14,8,0.92)';
  rr(ctx, x, y, w, 612, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 18px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🔨 Build Menu', x + 16, y + 26);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${FONT}`;
  ctx.fillText('B to close · click a building, then a tile', x + 16, y + 46);
  y += 58;
  world._menuCards = [];
  for (const key of BUILD_ORDER) {
    const def = BUILDINGS[key];
    const h = 80;
    const afford = Object.entries(def.cost).every(([k, v]) => world.resources[k] >= v);
    const selected = world.buildSelected === key;
    ctx.fillStyle = selected ? '#5a4122' : afford ? '#3a2d1e' : '#2e2418';
    rr(ctx, x + 10, y, w - 20, h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#f2c94c' : '#6b4f2e';
    ctx.lineWidth = selected ? 2.5 : 1;
    ctx.stroke();
    ctx.fillStyle = afford ? PALETTE.text : '#8a7a5f';
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(def.name, x + 22, y + 18);
    let cx = x + 22;
    const cy = y + 40;
    for (const [k, v] of Object.entries(def.cost)) {
      drawResourceIcon(ctx, k, cx + 8, cy, 8);
      ctx.fillStyle = world.resources[k] >= v ? PALETTE.text : '#e57373';
      ctx.font = `bold 13px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(String(v), cx + 20, cy + 1);
      cx += 52;
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `11px ${FONT}`;
    wrapText(ctx, def.desc, x + 22, y + 56, w - 44, 12);
    world._menuCards.push({ key, x: x + 10, y, w: w - 20, h });
    y += h + 6;
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('Click a grass tile to place it.', x + 16, y + 8);
  ctx.fillText('A builder will raise it for you.', x + 16, y + 26);
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineH;
    } else line = test;
  }
  ctx.fillText(line, x, yy);
}

function drawSelectionPanel(ctx, world) {
  const c = world.colonists.find((x) => x.id === world.selected);
  if (!c) return;
  const x = 14;
  const y = FIELD.height - LOG_H - 118;
  ctx.fillStyle = 'rgba(20,14,8,0.92)';
  rr(ctx, x, y, 300, 108, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = c.color;
  ctx.beginPath();
  ctx.arc(x + 26, y + 26, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 16px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(c.name, x + 46, y + 22);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${FONT}`;
  const stateText = c.state === 'work' ? `${ROLES[c.role].verb}…` : c.state === 'return' ? 'hauling home' : c.state === 'walk' ? 'on the move' : 'idle';
  ctx.fillText(`${ROLES[c.role].name} · ${stateText}${c.hungry > 0 ? ' · hungry!' : ''}`, x + 46, y + 42);
  world._roleButtons = [];
  let bx = x + 14;
  for (const role of ROLE_ORDER) {
    const w = 64;
    ctx.fillStyle = c.role === role ? ROLES[role].color : '#241a10';
    rr(ctx, bx, y + 62, w, 30, 7);
    ctx.fill();
    ctx.strokeStyle = '#6b4f2e';
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(ROLES[role].name.slice(0, 6), bx + w / 2, y + 78);
    world._roleButtons.push({ role, x: bx, y: y + 62, w, h: 30 });
    bx += w + 6;
  }
}

function drawGhost(ctx, world) {
  const g = world.ghost;
  if (!g || !world.buildMenuOpen) return;
  const cx = MAP_X + g.col * TILE + TILE / 2;
  const cy = MAP_Y + g.row * TILE + TILE / 2;
  ctx.save();
  ctx.globalAlpha = 0.55;
  drawBuilding(ctx, world, world.buildSelected, { key: world.buildSelected, progress: 1 }, cx, cy, 0);
  ctx.restore();
  ctx.strokeStyle = g.valid ? '#7ee787' : '#ff7b72';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 4]);
  ctx.strokeRect(MAP_X + g.col * TILE + 2, MAP_Y + g.row * TILE + 2, TILE - 4, TILE - 4);
  ctx.setLineDash([]);
}

function drawMap(ctx, world, t) {
  const grass = grassColor(world);
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const tile = world.tiles[row][col];
      const x = MAP_X + col * TILE;
      const y = MAP_Y + row * TILE;
      ctx.fillStyle = (col + row) % 2 === 0 ? grass : shade(grass, -6);
      ctx.fillRect(x, y, TILE, TILE);
      if (tile.path) {
        ctx.fillStyle = PALETTE.path;
        ctx.fillRect(x + 4, y + 4, TILE - 8, TILE - 8);
      }
      const h = hash2(col, row);
      if (h < 0.3) {
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        ctx.beginPath();
        ctx.arc(x + 12 + h * 40, y + 14 + hash2(row, col) * 36, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      if (h > 0.92) {
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.beginPath();
        ctx.arc(x + 20 + hash2(col * 3, row) * 24, y + 20, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Winter snow dusting.
  if (seasonOf(world) === 'Winter') {
    ctx.fillStyle = 'rgba(230,238,240,0.18)';
    for (let row = 0; row < ROWS; row += 1) {
      for (let col = 0; col < COLS; col += 1) {
        if (hash2(col, row) > 0.6) ctx.fillRect(MAP_X + col * TILE, MAP_Y + row * TILE, TILE, TILE);
      }
    }
  }
  // Nodes, then buildings, then colonists (sorted by y so nearer ones overlap).
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const n = world.tiles[row][col].node;
      if (!n || n.amount <= 0) continue;
      const c = tileCentre(col, row);
      if (n.type === 'tree') drawTree(ctx, c.x, c.y + 6, n.amount, t);
      else if (n.type === 'rock') drawRock(ctx, c.x, c.y + 6);
      else drawBerry(ctx, c.x, c.y + 2, t);
    }
  }
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const b = world.tiles[row][col].building;
      if (!b) continue;
      const c = tileCentre(col, row);
      drawBuilding(ctx, world, b.key, b, c.x, c.y + 4, t);
    }
  }
  const sorted = [...world.colonists].sort((a, b) => a.y - b.y);
  for (const c of sorted) drawColonist(ctx, world, c, t);
  drawGhost(ctx, world);
  // Night tint + torch glow.
  const dark = 1 - daylight(world);
  if (dark > 0.05) {
    ctx.fillStyle = `rgba(8,12,38,${(dark * 0.42).toFixed(3)})`;
    ctx.fillRect(MAP_X, MAP_Y, COLS * TILE, ROWS * TILE);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = (x, y, r, a) => {
      const g = ctx.createRadialGradient(x, y, 4, x, y, r);
      g.addColorStop(0, `rgba(255,170,60,${a})`);
      g.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };
    const h = tileCentre(10, 5);
    glow(h.x, h.y - 10, 130, 0.35 * dark);
    for (let row = 0; row < ROWS; row += 1) {
      for (let col = 0; col < COLS; col += 1) {
        const b = world.tiles[row][col].building;
        if (b && b.key === 'torch' && b.progress >= 1) {
          const c = tileCentre(col, row);
          glow(c.x, c.y - 12, 90, 0.5 * dark);
        }
      }
    }
    ctx.restore();
  }
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt));
  return `rgb(${r},${g},${b})`;
}

function overlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(12,9,5,0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = accent;
  ctx.font = `bold 64px ${FONT}`;
  ctx.fillText(title, FIELD.width / 2, 210);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `20px ${FONT}`;
  let y = 290;
  for (const line of lines) {
    ctx.fillText(line, FIELD.width / 2, y);
    y += 32;
  }
}

export function render(ctx, world, screen, t, best) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = '#1d150d';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawMap(ctx, world, t);
  drawHud(ctx, world);
  if (world.buildMenuOpen && screen === SCREEN_PLAY) drawBuildMenu(ctx, world);
  if (screen === SCREEN_PLAY) drawSelectionPanel(ctx, world);
  if (screen === SCREEN_TITLE) {
    overlay(ctx, 'EMBERHOLD', [
      'A hearth colony in the Vale — five settlers, one fire, twelve days.',
      'Gather wood, stone and food. Raise huts, farms and camps.',
      'Keep every belly full at dawn. Survive to Day 13 and the Vale endures.',
      '',
      'Click or press Enter to found your colony · B opens the build menu',
      'Space pauses · 1 / 2 / 3 set the speed · click a settler to give orders',
    ], '#ffd23e');
  } else if (screen === SCREEN_OVER) {
    if (world.over === 'win') {
      overlay(ctx, 'THE VALE ENDURES', [
        `Twelve days, ${world.colonists.length} settlers, and the hearth still burns.`,
        `Score ${world.score} · ${world.stats.harvested} harvests · ${world.stats.built} buildings raised · ${world.stats.gathered} goods hauled home.`,
        '',
        'Press R to found a new colony.',
      ], '#7ee787');
    } else {
      overlay(ctx, 'THE HEARTH HAS GONE COLD', [
        `Emberhold fell on Day ${world.day} — the Vale forgets quickly.`,
        `Score ${world.score} · press R to try again.`,
      ], '#ff7b72');
    }
  }
}
