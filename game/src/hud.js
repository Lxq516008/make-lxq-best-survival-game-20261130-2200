// The heads-up display, painted in the same driftwood-and-ember palette as the island: vitals,
// the clock and weather, a minimap that shows what hunts you, the crafting board, the hotbar
// and the pack. It also records where its buttons are, so clicks can find them.

import { VIEW_W, VIEW_H, WORLD_SIZE, PLAYER, FIRE, TORCH } from './config.js';
import { ITEMS, PACK_ORDER, countOf } from './inventory.js';
import { RECIPES, canCraft, canAfford } from './crafting.js';
import { clockLabel, phaseName, isNight } from './daycycle.js';
import { weatherLabel } from './weather.js';
import { nearestFire } from './structures.js';
import { drawItemIcon, drawHeart, drawDrumstick, drawBolt } from './icons.js';

const WOOD = 'rgba(38,26,18,0.82)';
const EDGE = '#a8743f';
const TEXT = '#f4e6c8';
const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';

function panel(g, x, y, w, h) {
  g.fillStyle = WOOD;
  roundRect(g, x, y, w, h, 10);
  g.fill();
  g.strokeStyle = EDGE;
  g.lineWidth = 2;
  roundRect(g, x + 1, y + 1, w - 2, h - 2, 9);
  g.stroke();
}

export function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function bar(g, x, y, w, h, frac, fill, back = 'rgba(0,0,0,0.5)', pulse = false) {
  g.fillStyle = back;
  roundRect(g, x, y, w, h, h / 2);
  g.fill();
  if (frac > 0) {
    g.fillStyle = fill;
    roundRect(g, x, y, Math.max(h, w * frac), h, h / 2);
    g.fill();
  }
  if (pulse) {
    g.strokeStyle = 'rgba(255,80,80,0.9)';
    g.lineWidth = 2;
    roundRect(g, x - 1, y - 1, w + 2, h + 2, h / 2 + 1);
    g.stroke();
  }
}

function drawVitals(g, game) {
  const p = game.player;
  panel(g, 14, 14, 300, 104);
  g.font = `bold 15px ${FONT}`;
  g.textAlign = 'left';
  const rows = [
    { icon: drawHeart, label: 'Health', v: p.health, max: PLAYER.maxHealth, color: '#e8484a', warn: p.health < 30 },
    { icon: drawDrumstick, label: 'Hunger', v: p.hunger, max: PLAYER.maxHunger, color: '#e09a3a', warn: p.hunger < 20 },
    { icon: drawBolt, label: 'Stamina', v: p.stamina, max: PLAYER.maxStamina, color: '#7fd3ff', warn: false },
  ];
  rows.forEach((r, i) => {
    const y = 36 + i * 28;
    r.icon(g, 34, y, 1.3);
    const pulse = r.warn && Math.floor(game.time * 4) % 2 === 0;
    bar(g, 54, y - 8, 190, i === 2 ? 10 : 16, r.v / r.max, r.color, 'rgba(0,0,0,0.5)', pulse);
    g.fillStyle = TEXT;
    g.fillText(`${Math.ceil(r.v)}`, 254, y + 5);
  });
}

function drawClock(g, game) {
  const w = 330;
  const x = VIEW_W / 2 - w / 2;
  panel(g, x, 14, w, 58);
  // a dial: the sun or moon rides an arc across the day
  const cx = x + 36;
  const cy = 50;
  g.strokeStyle = 'rgba(244,230,200,0.35)';
  g.lineWidth = 2;
  g.beginPath(); g.arc(cx, cy, 18, Math.PI, 0); g.stroke();
  const a = Math.PI + game.clock.phase * Math.PI * 2;
  const night = isNight(game.clock);
  g.fillStyle = night ? '#d8dcff' : '#ffd24a';
  g.beginPath(); g.arc(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18 * (Math.sin(a) < 0 ? 1 : 0.2), 6, 0, Math.PI * 2); g.fill();
  g.textAlign = 'left';
  g.fillStyle = TEXT;
  g.font = `bold 22px ${FONT}`;
  g.fillText(`Day ${game.clock.day}`, x + 66, 42);
  g.font = `15px ${FONT}`;
  g.fillStyle = night ? '#b9b4ff' : '#ffd88a';
  g.fillText(`${phaseName(game.clock)} · ${clockLabel(game.clock)}`, x + 66, 62);
  g.textAlign = 'right';
  g.fillStyle = '#bfe2ff';
  g.font = `bold 15px ${FONT}`;
  g.fillText(weatherLabel(game.weather), x + w - 16, 42);
  g.font = `13px ${FONT}`;
  g.fillStyle = 'rgba(244,230,200,0.7)';
  g.fillText(game.best > 0 ? `best: day ${game.best}` : `${Math.max(0, game.clock.day - 1)} nights survived`, x + w - 16, 62);
}

let miniCache = null;
function minimapBase(world) {
  if (miniCache && miniCache.world === world) return miniCache.canvas;
  const c = document.createElement('canvas');
  c.width = 170;
  c.height = 170;
  c.getContext('2d').drawImage(world.terrain, 0, 0, 170, 170);
  miniCache = { world, canvas: c };
  return c;
}

function drawMinimap(g, game) {
  const x = VIEW_W - 196;
  const y = 14;
  const size = 170;
  panel(g, x, y, size + 12, size + 12);
  const k = size / WORLD_SIZE;
  g.save();
  roundRect(g, x + 6, y + 6, size, size, 6);
  g.clip();
  g.drawImage(minimapBase(game.world), x + 6, y + 6);
  if (isNight(game.clock)) { g.fillStyle = 'rgba(6,8,30,0.45)'; g.fillRect(x + 6, y + 6, size, size); }
  g.strokeStyle = 'rgba(255,255,255,0.5)';
  g.lineWidth = 1;
  g.strokeRect(x + 6 + game.camera.x * k, y + 6 + game.camera.y * k, VIEW_W * k, VIEW_H * k);
  for (const s of game.world.structures) {
    g.fillStyle = s.kind === 'campfire' ? (s.fuel > 0 ? '#ff8a2a' : '#555') : s.kind === 'lantern' ? '#a99bff' : '#8a5a32';
    g.fillRect(x + 6 + s.x * k - 2, y + 6 + s.y * k - 2, 4, 4);
  }
  for (const c of game.creatures) {
    if (!c.alive) continue;
    g.fillStyle = c.kind === 'boar' ? (c.angry ? '#ff7050' : '#d9b48a') : c.kind === 'hollow' ? '#ff4030' : '#a8ff70';
    g.beginPath(); g.arc(x + 6 + c.x * k, y + 6 + c.y * k, c.nocturnal ? 2.6 : 2, 0, Math.PI * 2); g.fill();
  }
  const p = game.player;
  g.fillStyle = '#ffffff';
  g.save();
  g.translate(x + 6 + p.x * k, y + 6 + p.y * k);
  g.rotate(p.aim);
  g.beginPath(); g.moveTo(5, 0); g.lineTo(-3, -3.5); g.lineTo(-3, 3.5); g.closePath(); g.fill();
  g.restore();
  g.restore();
}

function drawCrafting(g, game) {
  const x = VIEW_W - 196;
  const y = 200;
  const w = 182;
  const rowH = 42;
  panel(g, x, y, w, 34 + RECIPES.length * rowH);
  g.fillStyle = '#ffd88a';
  g.font = `bold 15px ${FONT}`;
  g.textAlign = 'left';
  g.fillText('Craft  (click a recipe)', x + 12, y + 22);
  game.hud.craftRects = [];
  RECIPES.forEach((r, i) => {
    const ry = y + 32 + i * rowH;
    const ok = canCraft(game.inv, r);
    const afford = canAfford(game.inv, r);
    const hover = game.hud.hoverCraft === i;
    g.fillStyle = ok ? (hover ? 'rgba(255,190,90,0.32)' : 'rgba(255,190,90,0.16)') : 'rgba(0,0,0,0.25)';
    roundRect(g, x + 6, ry, w - 12, rowH - 4, 7);
    g.fill();
    if (game.hud.flashCraft === i) {
      g.strokeStyle = '#ffe27a';
      g.lineWidth = 2;
      roundRect(g, x + 6, ry, w - 12, rowH - 4, 7);
      g.stroke();
    }
    g.globalAlpha = ok ? 1 : 0.45;
    drawItemIcon(g, r.id, x + 26, ry + 19, 1);
    g.fillStyle = TEXT;
    g.font = `bold 13px ${FONT}`;
    g.fillText(ITEMS[r.id].name, x + 44, ry + 15);
    let cx = x + 46;
    g.font = `12px ${FONT}`;
    for (const [item, n] of Object.entries(r.cost)) {
      drawItemIcon(g, item, cx + 5, ry + 27, 0.55);
      g.fillStyle = countOf(game.inv, item) >= n ? '#cfe8a8' : '#ff9a8a';
      g.fillText(`${n}`, cx + 12, ry + 31);
      cx += 32;
    }
    g.globalAlpha = 1;
    if (afford && !ok) { g.fillStyle = 'rgba(244,230,200,0.6)'; g.fillText('owned', x + w - 50, ry + 15); }
    game.hud.craftRects.push({ x: x + 6, y: ry, w: w - 12, h: rowH - 4, index: i });
  });
}

function drawHotbar(g, game) {
  const n = game.inv.hotbar.length;
  const size = 58;
  const gap = 8;
  const total = n * size + (n - 1) * gap;
  const x0 = VIEW_W / 2 - total / 2;
  const y = VIEW_H - size - 18;
  panel(g, x0 - 10, y - 10, total + 20, size + 20);
  game.hud.slotRects = [];
  game.inv.hotbar.forEach((item, i) => {
    const x = x0 + i * (size + gap);
    const sel = i === game.inv.selected;
    g.fillStyle = sel ? 'rgba(255,200,110,0.35)' : 'rgba(0,0,0,0.35)';
    roundRect(g, x, y, size, size, 8);
    g.fill();
    g.strokeStyle = sel ? '#ffd88a' : 'rgba(168,116,63,0.7)';
    g.lineWidth = sel ? 3 : 1.5;
    roundRect(g, x, y, size, size, 8);
    g.stroke();
    g.fillStyle = 'rgba(244,230,200,0.6)';
    g.font = `11px ${FONT}`;
    g.textAlign = 'left';
    g.fillText(`${i + 1}`, x + 5, y + 13);
    if (item) {
      drawItemIcon(g, item, x + size / 2, y + size / 2, 1.5);
      const count = countOf(game.inv, item);
      if (!ITEMS[item].tool || item === 'torch') {
        g.textAlign = 'right';
        g.font = `bold 14px ${FONT}`;
        g.fillStyle = count > 0 ? TEXT : '#ff9a8a';
        g.fillText(`${count}`, x + size - 5, y + size - 6);
      }
    }
    game.hud.slotRects.push({ x, y, w: size, h: size, index: i });
  });
  const item = game.inv.hotbar[game.inv.selected];
  g.textAlign = 'center';
  g.font = `bold 14px ${FONT}`;
  g.fillStyle = TEXT;
  if (item) g.fillText(ITEMS[item].name + (ITEMS[item].placeable ? '  — click to place' : item === 'bandage' ? '  — click to heal' : item === 'torch' ? '  — click to light' : ''), VIEW_W / 2, y - 18);
}

function drawPack(g, game) {
  const items = PACK_ORDER;
  const w = 46;
  const x0 = 14;
  const y = VIEW_H - 86;
  panel(g, x0, y, items.length * w + 12, 72);
  g.fillStyle = '#ffd88a';
  g.font = `bold 12px ${FONT}`;
  g.textAlign = 'left';
  g.fillText('PACK', x0 + 10, y + 16);
  items.forEach((item, i) => {
    const x = x0 + 6 + i * w + w / 2;
    const n = countOf(game.inv, item);
    g.globalAlpha = n > 0 ? 1 : 0.35;
    drawItemIcon(g, item, x, y + 38, 1.2);
    g.fillStyle = TEXT;
    g.font = `bold 14px ${FONT}`;
    g.textAlign = 'center';
    g.fillText(`${n}`, x, y + 64);
    g.globalAlpha = 1;
  });
}

function drawFireGauge(g, game) {
  const fire = nearestFire(game, 140);
  if (!fire) return;
  const x = fire.x - game.camera.x;
  const y = fire.y - game.camera.y + 22;
  bar(g, x - 30, y, 60, 7, fire.fuel / FIRE.maxFuel, fire.fuel < 25 ? '#ff5a3a' : '#ffb230');
  g.textAlign = 'center';
  g.font = `12px ${FONT}`;
  g.fillStyle = TEXT;
  const hint = countOf(game.inv, 'meat') > 0 && fire.fuel > 1 ? 'F: cook boar' : 'F: add driftwood';
  g.fillText(fire.cooking > 0 ? 'roasting…' : hint, x, y + 22);
}

function drawTorchGauge(g, game) {
  if (game.inv.torchLeft <= 0) return;
  bar(g, 54, 124, 190, 6, game.inv.torchLeft / TORCH.burnSeconds, '#ffb347');
}

function drawToasts(g, game) {
  g.textAlign = 'center';
  game.toasts.forEach((t, i) => {
    g.globalAlpha = Math.min(1, t.life);
    g.font = `bold ${t.big ? 30 : 17}px ${FONT}`;
    const y = 112 + i * 30;
    g.fillStyle = 'rgba(0,0,0,0.55)';
    g.fillText(t.text, VIEW_W / 2 + 2, y + 2);
    g.fillStyle = t.color;
    g.fillText(t.text, VIEW_W / 2, y);
  });
  g.globalAlpha = 1;
}

function drawHints(g) {
  g.textAlign = 'right';
  g.font = `12px ${FONT}`;
  g.fillStyle = 'rgba(244,230,200,0.75)';
  g.fillText('WASD move · Shift sprint · Click use · E eat · F fire · P pause', VIEW_W - 14, VIEW_H - 8);
}

export function drawHud(g, game) {
  drawFireGauge(g, game);
  drawVitals(g, game);
  drawTorchGauge(g, game);
  drawClock(g, game);
  drawMinimap(g, game);
  drawCrafting(g, game);
  drawHotbar(g, game);
  drawPack(g, game);
  drawToasts(g, game);
  drawHints(g);
}

export function hitRect(rects, x, y) {
  return (rects ?? []).find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) ?? null;
}
