// Things the player sets down: campfires that eat driftwood and cook boar, stake walls, and
// shard lanterns that glow forever. Placement snaps walls to the terrain grid.

import { FIRE, TORCH, TILE } from './config.js';
import { blockedAt } from './world.js';
import { take, countOf, add } from './inventory.js';
import { dist } from './rng.js';

const PLACE_RANGE = 120;

export function placementAt(game, worldX, worldY, kind) {
  const p = game.player;
  let x = worldX;
  let y = worldY;
  if (kind === 'wall') { x = Math.floor(x / TILE) * TILE + TILE / 2; y = Math.floor(y / TILE) * TILE + TILE / 2; }
  const far = dist(p.x, p.y, x, y) > PLACE_RANGE;
  const onPlayer = dist(p.x, p.y, x, y) < 30;
  const crowded = game.world.structures.some((s) => dist(s.x, s.y, x, y) < 34);
  const valid = !far && !onPlayer && !crowded && !blockedAt(game.world, x, y, 12);
  return { x, y, valid };
}

export function place(game, kind, worldX, worldY) {
  const spot = placementAt(game, worldX, worldY, kind);
  if (!spot.valid || !take(game.inv, kind, 1)) return false;
  const s = { kind, x: spot.x, y: spot.y, fuel: kind === 'campfire' ? FIRE.maxFuel * 0.7 : 0, cooking: 0, flicker: Math.random() * 10 };
  game.world.structures.push(s);
  game.events.push({ type: 'place', kind, x: s.x, y: s.y });
  return true;
}

export const nearestFire = (game, range = 70) =>
  game.world.structures.find((s) => s.kind === 'campfire' && dist(s.x, s.y, game.player.x, game.player.y) < range) ?? null;

/** F near a fire: cook a boar steak if there is one and the fire is lit, else feed it driftwood. */
export function tendFire(game) {
  const fire = nearestFire(game);
  if (!fire) return false;
  if (fire.fuel > 1 && countOf(game.inv, 'meat') > 0 && fire.cooking <= 0) {
    take(game.inv, 'meat', 1);
    fire.cooking = FIRE.cookTime;
    game.events.push({ type: 'cook-start', x: fire.x, y: fire.y });
    return true;
  }
  if (fire.fuel < FIRE.maxFuel - 5 && take(game.inv, 'wood', 1)) {
    fire.fuel = Math.min(FIRE.maxFuel, fire.fuel + FIRE.fuelPerWood);
    game.events.push({ type: 'stoke', x: fire.x, y: fire.y });
    return true;
  }
  return false;
}

export function updateStructures(game, dt) {
  const rainy = game.weather.rain;
  for (const s of game.world.structures) {
    s.flicker += dt;
    if (s.kind !== 'campfire') continue;
    if (s.fuel > 0) {
      s.fuel = Math.max(0, s.fuel - FIRE.burnPerSecond * (1 + rainy * FIRE.rainBurnBonus) * dt);
      if (s.fuel === 0) game.events.push({ type: 'fire-out', x: s.x, y: s.y });
    }
    if (s.cooking > 0) {
      s.cooking -= dt;
      if (s.cooking <= 0) {
        add(game.inv, 'cooked', 1);
        game.events.push({ type: 'cooked', x: s.x, y: s.y });
      }
    }
  }
  if (game.inv.torchLeft > 0) game.inv.torchLeft = Math.max(0, game.inv.torchLeft - dt);
}

/** Every light in the world, as circles; the carried torch is one when lit. */
export function lightsOf(game, includeTorch = true) {
  const list = [];
  for (const s of game.world.structures) {
    if (s.kind === 'campfire' && s.fuel > 0) {
      const strength = Math.min(1, 0.35 + s.fuel / 60);
      list.push({ x: s.x, y: s.y, r: FIRE.lightRadius * strength * (0.96 + Math.sin(s.flicker * 9) * 0.04), warm: true });
    }
    if (s.kind === 'lantern') list.push({ x: s.x, y: s.y, r: 170, warm: false });
  }
  if (includeTorch && game.inv.torchLeft > 0) list.push({ x: game.player.x, y: game.player.y, r: TORCH.lightRadius, warm: true });
  return list;
}

export function lightTorch(game) {
  if (game.inv.torchLeft > 0 || !take(game.inv, 'torch', 1)) return false;
  game.inv.torchLeft = TORCH.burnSeconds;
  game.events.push({ type: 'torch' });
  return true;
}
