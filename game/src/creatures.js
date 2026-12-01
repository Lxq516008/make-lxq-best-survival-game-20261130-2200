// Island creatures: bristle boars that graze by day and charge when struck, and two things that
// come with the dark: quick gloomlings and the slow, heavy hollow. Night creatures hate firelight.

import { CREATURES, WORLD_SIZE } from './config.js';
import { moveCircle, hurtPlayer } from './player.js';
import { isWalkable } from './world.js';
import { isNight } from './daycycle.js';
import { dist } from './rng.js';

export function spawnCreature(game, kind, x, y) {
  const spec = CREATURES[kind];
  const c = {
    kind, x, y,
    hp: spec.hp,
    maxHp: spec.hp,
    radius: spec.radius,
    speed: spec.speed,
    damage: spec.damage,
    nocturnal: spec.nocturnal,
    alive: true,
    angry: false,
    heading: Math.random() * Math.PI * 2,
    wander: 0,
    attackCd: 0,
    flash: 0,
    knockX: 0,
    knockY: 0,
    fade: kind === 'boar' ? 1 : 0,
    phase: Math.random() * 10,
  };
  game.creatures.push(c);
  return c;
}

/** Light at a point: 1 inside the brightest fire or lantern, fading to 0 at its edge. */
export function lightAt(game, x, y, includeTorch = true) {
  let best = 0;
  for (const l of game.lights(includeTorch)) {
    const d = dist(x, y, l.x, l.y);
    if (d < l.r) best = Math.max(best, 1 - d / l.r);
  }
  return best;
}

function findSpawnPoint(game, near, minR, maxR) {
  const rng = game.rng;
  for (let i = 0; i < 30; i++) {
    const a = rng.range(0, Math.PI * 2);
    const r = rng.range(minR, maxR);
    const x = near.x + Math.cos(a) * r;
    const y = near.y + Math.sin(a) * r;
    if (x < 60 || y < 60 || x > WORLD_SIZE - 60 || y > WORLD_SIZE - 60) continue;
    if (!isWalkable(game.world, x, y)) continue;
    if (lightAt(game, x, y) > 0) continue;
    return { x, y };
  }
  return null;
}

/** Keep a few boars around by day; send the dark's creatures in waves that grow each night. */
export function populate(game, dt) {
  const p = game.player;
  const boars = game.creatures.filter((c) => c.kind === 'boar' && c.alive).length;
  if (boars < 7 && game.rng.chance(dt * 0.25)) {
    const at = findSpawnPoint(game, p, 500, 900);
    if (at) spawnCreature(game, 'boar', at.x, at.y);
  }
  if (!isNight(game.clock)) return;
  const night = game.clock.day;
  const gloom = game.creatures.filter((c) => c.nocturnal && c.alive).length;
  const cap = 3 + night * 2;
  game.spawnTimer -= dt;
  if (gloom < cap && game.spawnTimer <= 0) {
    game.spawnTimer = Math.max(1.6, 5 - night * 0.6);
    const kind = night >= 2 && game.rng.chance(0.25) ? 'hollow' : 'gloomling';
    const at = findSpawnPoint(game, p, 420, 620);
    if (at) spawnCreature(game, kind, at.x, at.y);
  }
}

export function updateCreatures(game, dt) {
  const p = game.player;
  const night = isNight(game.clock);
  for (const c of game.creatures) {
    if (!c.alive) continue;
    c.phase += dt;
    c.flash = Math.max(0, c.flash - dt * 4);
    c.attackCd = Math.max(0, c.attackCd - dt);
    if (c.knockX || c.knockY) {
      moveCircle(game.world, c, c.knockX * dt, c.knockY * dt, c.radius);
      c.knockX *= 1 - dt * 8;
      c.knockY *= 1 - dt * 8;
      if (Math.hypot(c.knockX, c.knockY) < 5) { c.knockX = 0; c.knockY = 0; }
    }

    if (c.nocturnal) {
      // dawn burns them away; firelight hurts and repels them
      if (!night) { c.fade -= dt * 0.8; if (c.fade <= 0) c.alive = false; continue; }
      c.fade = Math.min(1, c.fade + dt * 1.5);
      const light = lightAt(game, c.x, c.y, c.kind === 'gloomling');
      if (light > 0.05) {
        c.hp -= dt * (c.kind === 'hollow' ? 1.2 : 2.5) * light;
        c.flash = Math.max(c.flash, 0.3);
        const away = Math.atan2(c.y - game.nearestLight(c).y, c.x - game.nearestLight(c).x);
        moveCircle(game.world, c, Math.cos(away) * c.speed * 1.2 * dt, Math.sin(away) * c.speed * 1.2 * dt, c.radius);
        if (c.hp <= 0) game.killCreature(c);
        continue;
      }
      const toward = Math.atan2(p.y - c.y, p.x - c.x);
      // creep around the rim of a light instead of walking into it
      const ahead = lightAt(game, c.x + Math.cos(toward) * 40, c.y + Math.sin(toward) * 40, c.kind === 'gloomling');
      const dir = ahead > 0 ? toward + Math.PI / 2 * Math.sign(Math.sin(c.phase * 0.7) || 1) : toward;
      const wobble = c.kind === 'gloomling' ? Math.sin(c.phase * 6) * 0.35 : 0;
      c.heading = dir + wobble;
      moveCircle(game.world, c, Math.cos(c.heading) * c.speed * dt, Math.sin(c.heading) * c.speed * dt, c.radius);
    } else {
      const d = dist(c.x, c.y, p.x, p.y);
      if (c.angry && d < 520) {
        c.heading = Math.atan2(p.y - c.y, p.x - c.x);
        moveCircle(game.world, c, Math.cos(c.heading) * c.speed * 1.25 * dt, Math.sin(c.heading) * c.speed * 1.25 * dt, c.radius);
      } else {
        c.angry = c.angry && d < 520;
        c.wander -= dt;
        if (c.wander <= 0) { c.wander = 1.5 + Math.random() * 3; c.heading += (Math.random() - 0.5) * 2.4; c.grazing = Math.random() < 0.4; }
        if (!c.grazing && !moveCircle(game.world, c, Math.cos(c.heading) * c.speed * 0.35 * dt, Math.sin(c.heading) * c.speed * 0.35 * dt, c.radius)) c.heading += Math.PI * 0.6;
      }
    }

    if ((c.nocturnal || c.angry) && c.attackCd <= 0 && dist(c.x, c.y, p.x, p.y) < c.radius + 18) {
      c.attackCd = 1.1;
      hurtPlayer(p, game, c.damage);
      const back = Math.atan2(p.y - c.y, p.x - c.x);
      moveCircle(game.world, p, Math.cos(back) * 18, Math.sin(back) * 18, 13);
    }
  }
  game.creatures = game.creatures.filter((c) => c.alive || c.deathTime > 0);
}
