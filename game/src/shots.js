// Screenshot scenes. `?shot=<name>` builds a real run in a known state (a camp, a pack, the
// time of day and the weather), lets the game's own systems run for a moment, then holds the
// frame, so the maker's screenshots are exact renders of this game's code.

import { add } from './inventory.js';
import { spawnCreature } from './creatures.js';
import { setWeather } from './weather.js';
import { floatText, burst, embers } from './particles.js';
import { toast } from './game.js';
import { FIRE } from './config.js';

function stockPack(game, extra = {}) {
  const base = { wood: 7, stone: 4, fiber: 5, berries: 3, meat: 1, cooked: 2, shard: 2 };
  for (const [item, n] of Object.entries({ ...base, ...extra })) add(game.inv, item, n);
}

function camp(game, cx, cy) {
  const s = game.world.structures;
  s.push({ kind: 'campfire', x: cx, y: cy, fuel: FIRE.maxFuel * 0.8, cooking: 0, flicker: 0 });
  for (const [dx, dy] of [[-80, -40], [-80, 0], [-80, 40], [-40, -80], [0, -80]]) s.push({ kind: 'wall', x: cx + dx, y: cy + dy, fuel: 0, cooking: 0, flicker: 0 });
}

/** Clear nodes from a patch so a staged camp has room. */
function clearPatch(game, x, y, r) {
  for (const n of game.world.nodes) if (Math.hypot(n.x - x, n.y - y) < r) n.alive = n.kind === 'tree' ? n.alive && Math.hypot(n.x - x, n.y - y) > r * 0.8 : false;
}

export const SHOTS = {
  night(game) {
    const p = game.player;
    p.x += 0; p.y += 0;
    clearPatch(game, p.x, p.y, 130);
    camp(game, p.x + 46, p.y + 14);
    stockPack(game);
    add(game.inv, 'axe', 1);
    add(game.inv, 'spear', 1);
    add(game.inv, 'wall', 2);
    add(game.inv, 'torch', 1);
    add(game.inv, 'bandage', 1);
    game.inv.selected = 1;
    game.clock.phase = 0.76;
    game.clock.day = 3;
    setWeather(game.weather, 'drizzle');
    game.weather.rain = 0.45;
    p.health = 64;
    p.hunger = 48;
    p.stamina = 72;
    spawnCreature(game, 'gloomling', p.x - 235, p.y - 95);
    spawnCreature(game, 'gloomling', p.x + 255, p.y - 135);
    spawnCreature(game, 'gloomling', p.x - 190, p.y + 165);
    spawnCreature(game, 'hollow', p.x + 250, p.y + 150);
    spawnCreature(game, 'gloomling', p.x + 820, p.y + 40);
    for (const c of game.creatures) c.fade = 1;
    game.mouseAt = { x: 640 - 230, y: 360 - 90 };
    game.after = () => {
      floatText(game.fx, p.x - 140, p.y - 80, '-6', '#ffffff');
      toast(game, 'Night falls. Stay near the fire.', '#b9b4ff', true);
    };
  },

  day(game) {
    const p = game.player;
    stockPack(game, { wood: 3, stone: 2, cooked: 1, shard: 0, meat: 0 });
    add(game.inv, 'axe', 1);
    add(game.inv, 'campfire', 1);
    game.inv.selected = 0;
    game.clock.phase = 0.3;
    game.clock.day = 2;
    setWeather(game.weather, 'clear');
    game.weather.rain = 0; game.weather.fog = 0;
    p.health = 88; p.hunger = 71;
    const tree = game.world.nodes.filter((n) => n.kind === 'tree' && n.alive).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    p.x = tree.x - 34; p.y = tree.y + 6;
    game.camera.baseX = p.x - 640; game.camera.baseY = p.y - 360;
    const boar = spawnCreature(game, 'boar', p.x + 230, p.y + 120);
    boar.angry = true; boar.hp = 4;
    spawnCreature(game, 'boar', p.x - 380, p.y - 200);
    game.mouseAt = { x: 640 + 60, y: 360 - 10 };
    game.after = () => {
      tree.shake = 1;
      game.player.swing = 0.16;
      burst(game.fx, tree.x, tree.y - 20, '#7fbf5a', 10, 100, 0.8, 3);
      floatText(game.fx, tree.x, tree.y - 50, '+3 Driftwood', '#d8a060');
      toast(game, 'Crafted Flint axe', '#ffd88a');
      game.hud.flashCraft = 1;
    };
  },

  storm(game) {
    const p = game.player;
    clearPatch(game, p.x, p.y, 120);
    camp(game, p.x - 50, p.y + 10);
    game.world.structures.push({ kind: 'lantern', x: p.x + 120, y: p.y - 60, fuel: 0, cooking: 0, flicker: 0 });
    game.world.structures[0].cooking = 1.4;
    game.world.structures[0].fuel = 22;
    stockPack(game, { meat: 2, cooked: 1, shard: 1 });
    add(game.inv, 'axe', 1); add(game.inv, 'spear', 1); add(game.inv, 'lantern', 1); add(game.inv, 'bandage', 2);
    game.inv.selected = 2;
    game.clock.phase = 0.625;
    game.clock.day = 4;
    setWeather(game.weather, 'storm');
    game.weather.rain = 1; game.weather.wind = 1; game.weather.fog = 0.2;
    p.health = 41; p.hunger = 33;
    clearPatch(game, p.x + 200, p.y + 110, 90);
    const boar = spawnCreature(game, 'boar', p.x + 190, p.y + 105);
    boar.angry = true; boar.hp = 3;
    game.mouseAt = { x: 640 + 150, y: 360 + 80 };
    game.after = () => {
      game.weather.flash = 0.35;
      toast(game, 'A storm is breaking!', '#bfe2ff', true);
      toast(game, 'Rain is eating your fire — add driftwood (F)', '#ff9a8a');
      embers(game.fx, p.x - 50, p.y, 8);
    };
  },

  fight(game) {
    const p = game.player;
    clearPatch(game, p.x, p.y, 150);
    camp(game, p.x - 120, p.y - 10);
    game.world.structures.push({ kind: 'lantern', x: p.x + 60, y: p.y + 110, fuel: 0, cooking: 0, flicker: 0 });
    stockPack(game, { wood: 2, shard: 4, cooked: 1, meat: 0 });
    add(game.inv, 'axe', 1); add(game.inv, 'spear', 1); add(game.inv, 'wall', 3); add(game.inv, 'torch', 1); add(game.inv, 'bandage', 1);
    game.inv.selected = 2;
    game.clock.phase = 0.9;
    game.clock.day = 5;
    setWeather(game.weather, 'fog');
    game.weather.fog = 0.35;
    p.health = 52; p.hunger = 61; p.stamina = 40;
    const foe = spawnCreature(game, 'gloomling', p.x + 62, p.y - 18);
    spawnCreature(game, 'hollow', p.x + 230, p.y - 120);
    spawnCreature(game, 'gloomling', p.x + 200, p.y + 120);
    spawnCreature(game, 'gloomling', p.x - 300, p.y + 170);
    game.mouseAt = { x: 640 + 62, y: 360 - 18 };
    game.after = () => {
      p.aim = Math.atan2(foe.y - p.y, foe.x - p.x);
      game.hitCreature(foe, 3, p.aim);
      p.swing = 0.14;
      burst(game.fx, foe.x, foe.y - 10, '#ffb050', 14, 160, 0.6, 3);
      toast(game, 'Fire spear burns the gloomling!', '#ffd88a');
      toast(game, 'Night 5 — the hollow walks.', '#ff8a7a', true);
    };
  },

  title(game) {
    clearPatch(game, game.player.x, game.player.y, 110);
    camp(game, game.player.x + 40, game.player.y + 10);
    game.clock.phase = 0.8;
    setWeather(game.weather, 'fog');
    game.weather.fog = 0.5;
    spawnCreature(game, 'gloomling', game.player.x + 260, game.player.y + 120).fade = 1;
    spawnCreature(game, 'hollow', game.player.x - 330, game.player.y - 40).fade = 1;
    game.mouseAt = { x: 640, y: 360 };
    game.keepTitle = true;
  },
};

/** Run the staged scene for a short beat with the game's own update, then freeze it. */
export function stageShot(game, name, step) {
  const scene = SHOTS[name];
  if (!scene) return false;
  scene(game);
  game.mode = 'play';
  game.input.mouse.x = game.mouseAt.x;
  game.input.mouse.y = game.mouseAt.y;
  game.spawnTimer = 1e9;
  for (let i = 0; i < 40; i++) step(1 / 60);
  for (const c of game.creatures) c.fade = 1;
  game.after?.();
  for (let i = 0; i < 3; i++) step(1 / 60);
  if (game.keepTitle) game.mode = 'title';
  game.frozen = true;
  return true;
}
