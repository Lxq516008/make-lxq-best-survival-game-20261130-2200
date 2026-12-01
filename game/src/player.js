// The castaway: movement with sprint and stamina, hunger that drains into health, and the swing
// that gathers from nodes and strikes creatures in the direction of the mouse.

import { PLAYER, RESOURCE_NODES, WORLD_SIZE } from './config.js';
import { blockedAt } from './world.js';
import { add, countOf, ITEMS } from './inventory.js';
import { clamp, dist } from './rng.js';

export function createPlayer(x, y) {
  return {
    x, y,
    health: PLAYER.maxHealth,
    hunger: PLAYER.maxHunger,
    stamina: PLAYER.maxStamina,
    aim: 0,
    swing: 0,
    hurt: 0,
    invuln: 0,
    walkCycle: 0,
    moving: false,
    alive: true,
  };
}

/** Slide along walls: try the full step, then each axis on its own. */
export function moveCircle(world, body, dx, dy, r) {
  const nx = clamp(body.x + dx, 30, WORLD_SIZE - 30);
  const ny = clamp(body.y + dy, 30, WORLD_SIZE - 30);
  if (!blockedAt(world, nx, ny, r)) { body.x = nx; body.y = ny; return true; }
  if (!blockedAt(world, nx, body.y, r)) { body.x = nx; return true; }
  if (!blockedAt(world, body.x, ny, r)) { body.y = ny; return true; }
  return false;
}

export function updatePlayer(p, game, dt) {
  const { input, world } = game;
  const axis = input.moveAxis();
  const sprinting = axis.moving && input.isDown('shift') && p.stamina > 4;
  const speed = sprinting ? PLAYER.sprintSpeed : PLAYER.speed;
  p.moving = axis.moving;
  if (axis.moving) {
    moveCircle(world, p, axis.x * speed * dt, axis.y * speed * dt, PLAYER.radius);
    p.walkCycle += dt * (sprinting ? 14 : 9);
  }
  p.stamina = clamp(p.stamina + (sprinting ? -32 : 18) * dt, 0, PLAYER.maxStamina);

  const mouseWorldX = input.mouse.x + game.camera.x;
  const mouseWorldY = input.mouse.y + game.camera.y;
  p.aim = Math.atan2(mouseWorldY - p.y, mouseWorldX - p.x);

  // hunger: faster while sprinting, health drains when empty, regenerates when well fed
  p.hunger = clamp(p.hunger - PLAYER.hungerPerSecond * (sprinting ? 1.8 : 1) * dt, 0, PLAYER.maxHunger);
  if (p.hunger <= 0) hurtPlayer(p, game, PLAYER.starveDamage * dt, true);
  else if (p.hunger > 70 && p.health < PLAYER.maxHealth) p.health = Math.min(PLAYER.maxHealth, p.health + 1.2 * dt);

  p.swing = Math.max(0, p.swing - dt);
  p.hurt = Math.max(0, p.hurt - dt * 3);
  p.invuln = Math.max(0, p.invuln - dt);
}

export function hurtPlayer(p, game, amount, quiet = false) {
  if (!p.alive) return;
  if (!quiet) {
    if (p.invuln > 0) return;
    p.invuln = PLAYER.invulnTime;
    p.hurt = 1;
    game.camera.shake = 8;
    game.events.push({ type: 'hurt', x: p.x, y: p.y, amount });
  }
  p.health -= amount;
  if (p.health <= 0) {
    p.health = 0;
    p.alive = false;
    game.events.push({ type: 'death' });
  }
}

export function weaponStats(inv) {
  if (countOf(inv, 'spear') > 0) return { name: 'spear', damage: 3, reach: PLAYER.reach + 26, chop: countOf(inv, 'axe') > 0 ? 2 : 1, burns: true };
  if (countOf(inv, 'axe') > 0) return { name: 'axe', damage: 2, reach: PLAYER.reach, chop: 2, burns: false };
  return { name: 'fists', damage: 1, reach: PLAYER.reach - 8, chop: 1, burns: false };
}

/** Swing toward the mouse: the nearest creature in the arc takes the blow, else the nearest node. */
export function swing(p, game) {
  if (p.swing > 0) return;
  p.swing = PLAYER.swingTime;
  const w = weaponStats(game.inv);
  const hx = p.x + Math.cos(p.aim) * w.reach * 0.6;
  const hy = p.y + Math.sin(p.aim) * w.reach * 0.6;
  game.events.push({ type: 'swing' });

  let foe = null;
  let best = Infinity;
  for (const c of game.creatures) {
    if (!c.alive) continue;
    const d = dist(hx, hy, c.x, c.y) - c.radius;
    if (d < w.reach * 0.55 && d < best) { foe = c; best = d; }
  }
  if (foe) {
    const dmg = w.damage * (w.burns && foe.nocturnal ? 2 : 1);
    game.hitCreature(foe, dmg, p.aim);
    return;
  }

  let node = null;
  best = Infinity;
  for (const n of game.world.nodes) {
    if (!n.alive) continue;
    const d = dist(hx, hy, n.x, n.y) - n.radius;
    if (d < w.reach * 0.5 && d < best) { node = n; best = d; }
  }
  if (!node) return;
  const power = node.kind === 'tree' || node.kind === 'rock' ? w.chop : 1;
  node.hp -= power;
  node.shake = 1;
  game.events.push({ type: 'chip', kind: node.kind, x: node.x, y: node.y });
  if (node.hp <= 0) {
    node.alive = false;
    node.regrow = RESOURCE_NODES[node.kind].respawn;
    for (const [item, n] of Object.entries(RESOURCE_NODES[node.kind].yields)) {
      const amount = n + (node.kind === 'tree' && w.chop > 1 ? 1 : 0);
      add(game.inv, item, amount);
      game.events.push({ type: 'gather', item, amount, x: node.x, y: node.y, label: ITEMS[item].name });
    }
  }
}
