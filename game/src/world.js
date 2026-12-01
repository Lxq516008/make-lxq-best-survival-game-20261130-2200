// The island: a noise-shaped landmass with beaches, meadows, a dark pine forest and a pond,
// plus the resource nodes on it (trees, rocks, berry bushes, reeds) and what the player builds.

import { WORLD_SIZE, TILE, RESOURCE_NODES } from './config.js';
import { makeRng, noise2, clamp, dist } from './rng.js';

const SAND = [212, 190, 136];
const MEADOW = [96, 140, 70];
const FOREST = [52, 92, 54];
const SHALLOW = [64, 128, 150];
const DEEP = [30, 70, 104];

/** Height in [0,1] at a world point: high in the middle, sea at the rim, a pond to the north-east. */
export function heightAt(x, y, seed) {
  const c = WORLD_SIZE / 2;
  const d = Math.hypot(x - c, y - c) / (WORLD_SIZE * 0.5);
  let h = noise2(x, y, seed, 520, 4) * 0.9 + 0.55 - d * d * 0.95;
  const pond = Math.hypot(x - c * 1.34, y - c * 0.7) / 150;
  if (pond < 1) h -= (1 - pond) * 0.55;
  return h;
}

export const biomeAt = (h, f) =>
  h < 0.30 ? 'deep' : h < 0.38 ? 'water' : h < 0.44 ? 'sand' : f > 0.55 ? 'forest' : 'meadow';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const cols = WORLD_SIZE / TILE;
  const tiles = new Array(cols * cols);
  for (let ty = 0; ty < cols; ty++) {
    for (let tx = 0; tx < cols; tx++) {
      const x = tx * TILE + TILE / 2;
      const y = ty * TILE + TILE / 2;
      const h = heightAt(x, y, seed);
      const f = noise2(x, y, seed + 7, 380, 3);
      tiles[ty * cols + tx] = biomeAt(h, f);
    }
  }

  const world = {
    seed,
    cols,
    tiles,
    nodes: [],
    structures: [],
    drops: [],
    terrain: paintTerrain(tiles, cols, seed),
    spawn: { x: WORLD_SIZE / 2, y: WORLD_SIZE / 2 + 40 },
  };
  scatterNodes(world, rng);
  return world;
}

export function tileAt(world, x, y) {
  const tx = clamp(Math.floor(x / TILE), 0, world.cols - 1);
  const ty = clamp(Math.floor(y / TILE), 0, world.cols - 1);
  return world.tiles[ty * world.cols + tx];
}

export const isWalkable = (world, x, y) => {
  const t = tileAt(world, x, y);
  return t !== 'deep' && t !== 'water';
};

/** Would a circle at (x,y) overlap a tree trunk, rock or wall? Bushes and reeds are walked through. */
export function blockedAt(world, x, y, r) {
  if (!isWalkable(world, x, y)) return true;
  for (const n of world.nodes) {
    if (!n.alive || n.kind === 'bush' || n.kind === 'reeds') continue;
    const solid = n.kind === 'tree' ? 9 : n.radius - 3;
    if (dist(x, y, n.x, n.y) < solid + r) return true;
  }
  for (const s of world.structures) {
    if (s.kind === 'wall' && Math.abs(x - s.x) < 20 + r && Math.abs(y - s.y) < 20 + r) return true;
  }
  return false;
}

function scatterNodes(world, rng) {
  const wanted = (kind, t) =>
    kind === 'tree' ? t === 'forest' || (t === 'meadow' && rng.chance(0.25))
      : kind === 'rock' ? t !== 'deep' && t !== 'water'
      : kind === 'bush' ? t === 'meadow' || t === 'forest'
      : t === 'sand' || t === 'meadow';
  for (const [kind, spec] of Object.entries(RESOURCE_NODES)) {
    let placed = 0;
    let tries = 0;
    while (placed < spec.count && tries++ < spec.count * 60) {
      const x = rng.range(80, WORLD_SIZE - 80);
      const y = rng.range(80, WORLD_SIZE - 80);
      if (!wanted(kind, tileAt(world, x, y))) continue;
      if (dist(x, y, world.spawn.x, world.spawn.y) < 90) continue;
      if (world.nodes.some((n) => dist(x, y, n.x, n.y) < n.radius + spec.radius + 6)) continue;
      world.nodes.push({ kind, x, y, radius: spec.radius, hp: spec.hp, alive: true, regrow: 0, shake: 0, variant: rng.next() });
      placed++;
    }
  }
}

/** Fallen nodes grow back after their respawn time. */
export function updateWorld(world, dt) {
  for (const n of world.nodes) {
    if (n.shake > 0) n.shake = Math.max(0, n.shake - dt * 4);
    if (n.alive) continue;
    n.regrow -= dt;
    if (n.regrow <= 0) {
      n.alive = true;
      n.hp = RESOURCE_NODES[n.kind].hp;
    }
  }
  for (const d of world.drops) d.age += dt;
}

// ---- painting the ground once into an offscreen canvas ----

function shade(rgb, k) {
  return `rgb(${clamp(rgb[0] * k, 0, 255) | 0},${clamp(rgb[1] * k, 0, 255) | 0},${clamp(rgb[2] * k, 0, 255) | 0})`;
}

function paintTerrain(tiles, cols, seed) {
  const canvas = document.createElement('canvas');
  canvas.width = WORLD_SIZE;
  canvas.height = WORLD_SIZE;
  const g = canvas.getContext('2d');
  const rng = makeRng(seed ^ 0x5eed);
  const base = { deep: DEEP, water: SHALLOW, sand: SAND, meadow: MEADOW, forest: FOREST };
  for (let ty = 0; ty < cols; ty++) {
    for (let tx = 0; tx < cols; tx++) {
      const t = tiles[ty * cols + tx];
      const x = tx * TILE;
      const y = ty * TILE;
      const k = 0.92 + noise2(x, y, seed + 3, 120, 2) * 0.16;
      g.fillStyle = shade(base[t], k);
      g.fillRect(x, y, TILE + 1, TILE + 1);
    }
  }
  // soft speckle: grass blades, pebbles, ripples
  for (let i = 0; i < 26000; i++) {
    const x = rng.range(0, WORLD_SIZE);
    const y = rng.range(0, WORLD_SIZE);
    const t = tiles[Math.floor(y / TILE) * cols + Math.floor(x / TILE)];
    if (t === 'meadow' || t === 'forest') {
      g.strokeStyle = shade(base[t], rng.range(0.75, 1.3));
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + rng.range(-2, 2), y - rng.range(3, 7));
      g.stroke();
    } else if (t === 'sand') {
      g.fillStyle = shade(SAND, rng.range(0.82, 1.08));
      g.fillRect(x, y, 2, 2);
    } else if (rng.chance(0.08)) {
      g.strokeStyle = 'rgba(200,230,240,0.18)';
      g.lineWidth = 1;
      g.beginPath();
      g.arc(x, y, rng.range(4, 10), 0.2, 1.4);
      g.stroke();
    }
  }
  // meadow flowers
  for (let i = 0; i < 900; i++) {
    const x = rng.range(0, WORLD_SIZE);
    const y = rng.range(0, WORLD_SIZE);
    if (tiles[Math.floor(y / TILE) * cols + Math.floor(x / TILE)] !== 'meadow') continue;
    g.fillStyle = rng.pick(['#f2e27a', '#f5f1e6', '#d98fd0', '#f0a35e']);
    g.beginPath();
    g.arc(x, y, 1.8, 0, Math.PI * 2);
    g.fill();
  }
  return canvas;
}
