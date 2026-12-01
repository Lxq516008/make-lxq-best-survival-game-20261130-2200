// Draws one frame of the island: the ground, everything standing on it sorted by depth, the
// night with its lights, the weather, and edge arrows that point at danger beyond the screen.

import { VIEW_W, VIEW_H, WORLD_SIZE } from './config.js';
import { darkness, skyTint } from './daycycle.js';
import { drawLighting, drawTint } from './lighting.js';
import { drawWeather } from './weather.js';
import { drawParticles, drawFloatTexts } from './particles.js';
import { placementAt } from './structures.js';
import { selectedItem, ITEMS } from './inventory.js';
import { clamp } from './rng.js';
import * as S from './sprites.js';

export function updateCamera(game, dt) {
  const cam = game.camera;
  const p = game.player;
  // lead the view a little toward the mouse, so you see what you are walking into
  const lookX = (game.input.mouse.x - VIEW_W / 2) * 0.18;
  const lookY = (game.input.mouse.y - VIEW_H / 2) * 0.18;
  const tx = clamp(p.x - VIEW_W / 2 + lookX, 0, WORLD_SIZE - VIEW_W);
  const ty = clamp(p.y - VIEW_H / 2 + lookY, 0, WORLD_SIZE - VIEW_H);
  const k = Math.min(1, dt * 6);
  cam.baseX += (tx - cam.baseX) * k;
  cam.baseY += (ty - cam.baseY) * k;
  cam.shake = Math.max(0, cam.shake - dt * 30);
  cam.x = cam.baseX + (Math.random() - 0.5) * cam.shake;
  cam.y = cam.baseY + (Math.random() - 0.5) * cam.shake;
}

function onScreen(x, y, cam, pad = 80) {
  return x > cam.x - pad && x < cam.x + VIEW_W + pad && y > cam.y - pad && y < cam.y + VIEW_H + pad;
}

export function renderWorld(g, game) {
  const { camera: cam, world, time } = game;
  const wind = game.weather.wind;
  g.drawImage(world.terrain, cam.x, cam.y, VIEW_W, VIEW_H, 0, 0, VIEW_W, VIEW_H);

  const things = [];
  for (const n of world.nodes) if (onScreen(n.x, n.y, cam)) things.push({ y: n.y, draw: () => drawNode(g, n, cam, time, wind) });
  for (const s of world.structures) if (onScreen(s.x, s.y, cam)) things.push({ y: s.y, draw: () => drawStructure(g, s, cam, time) });
  for (const c of game.creatures) if (c.alive && onScreen(c.x, c.y, cam)) things.push({ y: c.y, draw: () => drawCreature(g, c, cam, time) });
  if (game.player.alive) things.push({ y: game.player.y, draw: () => S.drawCastaway(g, game.player.x - cam.x, game.player.y - cam.y, game.player, time, game.inv.torchLeft > 0) });
  things.sort((a, b) => a.y - b.y);
  for (const t of things) t.draw();

  drawParticles(g, game.fx, cam, false);
  drawPlacementGhost(g, game);

  drawTint(g, skyTint(game.clock));
  const fogDark = game.weather.fog * 0.15 + game.weather.rain * 0.12;
  const dark = clamp(darkness(game.clock) + fogDark, 0, 0.93);
  drawLighting(g, dark, game.lights(true), cam, game.player, 70 + (1 - dark) * 60);

  // what glows reads through the dark: embers, fire tips, creature eyes
  g.save();
  g.globalCompositeOperation = 'lighter';
  drawParticles(g, game.fx, cam, true);
  g.restore();
  for (const c of game.creatures) if (c.alive && c.nocturnal && onScreen(c.x, c.y, cam)) S.drawEyes(g, c.x - cam.x, c.y - cam.y, c);

  drawWeather(g, game.weather, time);
  drawFloatTexts(g, game.fx, cam);
  drawThreatArrows(g, game);
  if (game.player.hurt > 0) {
    const v = g.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 200, VIEW_W / 2, VIEW_H / 2, 700);
    v.addColorStop(0, 'rgba(200,0,0,0)');
    v.addColorStop(1, `rgba(200,0,0,${0.45 * game.player.hurt})`);
    g.fillStyle = v;
    g.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function drawNode(g, n, cam, time, wind) {
  const x = n.x - cam.x;
  const y = n.y - cam.y;
  if (n.kind === 'tree') return n.alive ? S.drawTree(g, x, y, n, time, wind) : S.drawStump(g, x, y);
  if (n.kind === 'rock') return n.alive && S.drawRock(g, x, y, n);
  if (n.kind === 'bush') return S.drawBush(g, x, y, n, n.alive);
  if (n.kind === 'reeds') return n.alive && S.drawReeds(g, x, y, n, time, wind);
}

function drawStructure(g, s, cam, time) {
  const x = s.x - cam.x;
  const y = s.y - cam.y;
  if (s.kind === 'campfire') S.drawCampfire(g, x, y, s, time);
  else if (s.kind === 'wall') S.drawWall(g, x, y);
  else if (s.kind === 'lantern') S.drawLantern(g, x, y, time);
}

function drawCreature(g, c, cam, time) {
  const x = c.x - cam.x;
  const y = c.y - cam.y;
  if (c.kind === 'boar') S.drawBoar(g, x, y, c, time);
  else if (c.kind === 'gloomling') S.drawGloomling(g, x, y, c, time);
  else S.drawHollow(g, x, y, c, time);
  S.drawHealthPip(g, x, y - (c.kind === 'hollow' ? 58 : 30), c);
}

function drawPlacementGhost(g, game) {
  const item = selectedItem(game.inv);
  if (!item || !ITEMS[item].placeable || !game.player.alive) return;
  const mx = game.input.mouse.x + game.camera.x;
  const my = game.input.mouse.y + game.camera.y;
  const spot = placementAt(game, mx, my, item);
  g.globalAlpha = 0.55;
  const fake = { fuel: 60, cooking: 0, flicker: game.time };
  const x = spot.x - game.camera.x;
  const y = spot.y - game.camera.y;
  if (item === 'campfire') S.drawCampfire(g, x, y, fake, game.time);
  else if (item === 'wall') S.drawWall(g, x, y);
  else S.drawLantern(g, x, y, game.time);
  g.globalAlpha = 1;
  g.strokeStyle = spot.valid ? 'rgba(140,255,140,0.9)' : 'rgba(255,90,90,0.9)';
  g.lineWidth = 2;
  g.setLineDash([5, 4]);
  g.beginPath();
  g.ellipse(x, y, 24, 12, 0, 0, Math.PI * 2);
  g.stroke();
  g.setLineDash([]);
}

/** Red chevrons on the screen edge for every hostile thing within reach but out of view. */
function drawThreatArrows(g, game) {
  const cam = game.camera;
  const p = game.player;
  const cx = VIEW_W / 2;
  const cy = VIEW_H / 2;
  for (const c of game.creatures) {
    if (!c.alive || !(c.nocturnal || c.angry)) continue;
    const sx = c.x - cam.x;
    const sy = c.y - cam.y;
    if (sx > 0 && sx < VIEW_W && sy > 0 && sy < VIEW_H) continue;
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d > 950) continue;
    const a = Math.atan2(sy - cy, sx - cx);
    const ex = clamp(cx + Math.cos(a) * 2000, 26, VIEW_W - 26);
    const ey = clamp(cy + Math.sin(a) * 2000, 26, VIEW_H - 26);
    const pulse = 0.6 + Math.sin(game.time * 8) * 0.4;
    g.save();
    g.translate(ex, ey);
    g.rotate(a);
    g.fillStyle = c.kind === 'hollow' ? `rgba(255,80,50,${pulse})` : `rgba(170,255,110,${pulse})`;
    g.beginPath();
    g.moveTo(14, 0); g.lineTo(-8, -10); g.lineTo(-3, 0); g.lineTo(-8, 10);
    g.closePath();
    g.fill();
    g.restore();
  }
}
