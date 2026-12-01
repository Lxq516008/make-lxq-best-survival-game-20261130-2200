// One run of Emberwild: the state of the island and the castaway, the per-frame rules that tie
// the systems together, and the events that turn into sound, sparks and messages.

import { PLAYER, CREATURES } from './config.js';
import { createWorld, updateWorld } from './world.js';
import { createPlayer, updatePlayer, swing } from './player.js';
import { createInventory, add, take, countOf, selectedItem, ITEMS } from './inventory.js';
import { RECIPES, craft } from './crafting.js';
import { createClock, advanceClock, isNight } from './daycycle.js';
import { createWeather, updateWeather } from './weather.js';
import { populate, updateCreatures } from './creatures.js';
import { updateStructures, lightsOf, place, tendFire, lightTorch } from './structures.js';
import { createParticles, updateParticles, burst, embers, floatText } from './particles.js';
import { updateCamera } from './render.js';
import { hitRect } from './hud.js';
import { makeRng, dist } from './rng.js';
import { sfx, setRainLevel } from './audio.js';

export function createGame(input, seed, best = 0) {
  const world = createWorld(seed);
  const rng = makeRng(seed * 31 + 7);
  const game = {
    input,
    seed,
    rng,
    world,
    player: createPlayer(world.spawn.x, world.spawn.y),
    inv: createInventory(),
    clock: createClock(),
    weather: createWeather(rng),
    creatures: [],
    fx: createParticles(),
    camera: { x: 0, y: 0, baseX: world.spawn.x - 640, baseY: world.spawn.y - 360, shake: 0 },
    events: [],
    toasts: [],
    hud: { craftRects: [], slotRects: [], hoverCraft: -1, flashCraft: -1 },
    mode: 'title',
    time: 0,
    spawnTimer: 3,
    best,
    stats: { gathered: 0, crafted: 0, slain: 0, meals: 0 },
    causeOfDeath: 'hunger',
    lastHurtBy: null,
  };
  game.lights = (includeTorch = true) => lightsOf(game, includeTorch);
  game.nearestLight = (from) => {
    let best = null;
    let bd = Infinity;
    for (const l of game.lights(true)) { const d = dist(from.x, from.y, l.x, l.y); if (d < bd) { bd = d; best = l; } }
    return best ?? from;
  };
  game.hitCreature = (c, dmg, angle) => hitCreature(game, c, dmg, angle);
  game.killCreature = (c) => killCreature(game, c);
  return game;
}

export function toast(game, text, color = '#f4e6c8', big = false) {
  game.toasts.unshift({ text, color, life: big ? 3 : 2.2, big });
  if (game.toasts.length > 4) game.toasts.pop();
}

function hitCreature(game, c, dmg, angle) {
  c.hp -= dmg;
  c.flash = 1;
  c.knockX = Math.cos(angle) * 260;
  c.knockY = Math.sin(angle) * 260;
  if (c.kind === 'boar') c.angry = true;
  burst(game.fx, c.x, c.y - 8, c.nocturnal ? '#8f7cff' : '#c94a4a', 8, 140, 0.45);
  floatText(game.fx, c.x, c.y - 30, `-${dmg}`, '#ffffff');
  game.camera.shake = Math.max(game.camera.shake, 4);
  sfx.hit();
  if (c.hp <= 0) killCreature(game, c);
}

function killCreature(game, c) {
  if (!c.alive) return;
  c.alive = false;
  game.stats.slain++;
  burst(game.fx, c.x, c.y - 8, c.nocturnal ? '#b9a8ff' : '#8a5a3a', 18, 180, 0.7, 4);
  for (const [item, n] of Object.entries(CREATURES[c.kind].drops)) {
    add(game.inv, item, n);
    floatText(game.fx, c.x, c.y - 44, `+${n} ${ITEMS[item].name}`, ITEMS[item].color);
  }
  if (c.nocturnal) sfx.shriek();
}

/** E: eat the best food you carry, roast first, then berries, raw boar last. */
function eat(game) {
  const p = game.player;
  for (const item of ['cooked', 'berries', 'meat']) {
    if (countOf(game.inv, item) === 0) continue;
    if (p.hunger > PLAYER.maxHunger - 4) { toast(game, 'Not hungry right now'); return; }
    take(game.inv, item, 1);
    const food = ITEMS[item];
    p.hunger = Math.min(PLAYER.maxHunger, p.hunger + food.food);
    if (food.heal) p.health = Math.min(PLAYER.maxHealth, p.health + food.heal);
    if (food.sick) { p.health -= food.sick; toast(game, 'Raw boar… your stomach turns', '#ff9a8a'); }
    floatText(game.fx, p.x, p.y - 40, `+${food.food} hunger`, '#ffd88a');
    game.stats.meals++;
    sfx.eat();
    return;
  }
  toast(game, 'Nothing to eat — find duskberries or hunt a boar', '#ff9a8a');
}

/** Left click in the world: place what is selected, heal, light a torch, or swing. */
function useSelected(game) {
  const item = selectedItem(game.inv);
  const mx = game.input.mouse.x + game.camera.x;
  const my = game.input.mouse.y + game.camera.y;
  if (item && ITEMS[item].placeable) {
    if (!place(game, item, mx, my)) toast(game, 'Cannot build there', '#ff9a8a');
    return;
  }
  if (item === 'bandage') {
    if (game.player.health >= PLAYER.maxHealth) { toast(game, 'Already at full health'); return; }
    take(game.inv, 'bandage', 1);
    game.player.health = Math.min(PLAYER.maxHealth, game.player.health + ITEMS.bandage.heal);
    floatText(game.fx, game.player.x, game.player.y - 40, `+${ITEMS.bandage.heal}`, '#9dff9d');
    sfx.eat();
    return;
  }
  if (item === 'torch' && game.inv.torchLeft <= 0) { lightTorch(game); return; }
  swing(game.player, game);
}

function handleClicks(game) {
  const m = game.input.mouse;
  const recipeHit = hitRect(game.hud.craftRects, m.x, m.y);
  game.hud.hoverCraft = recipeHit ? recipeHit.index : -1;
  if (m.wheel) game.inv.selected = (game.inv.selected + m.wheel + game.inv.hotbar.length) % game.inv.hotbar.length;
  for (let i = 1; i <= game.inv.hotbar.length; i++) if (game.input.wasPressed(String(i))) game.inv.selected = i - 1;
  if (!m.clicked) {
    if (m.down && game.player.swing <= 0 && !selectedItem(game.inv) && !recipeHit) swing(game.player, game);
    return;
  }
  if (recipeHit) {
    const recipe = RECIPES[recipeHit.index];
    if (craft(game.inv, recipe)) {
      game.stats.crafted++;
      game.hud.flashCraft = recipeHit.index;
      setTimeout(() => { game.hud.flashCraft = -1; }, 250);
      toast(game, `Crafted ${ITEMS[recipe.id].name}`, '#ffd88a');
      sfx.craft();
      const slot = game.inv.hotbar.indexOf(recipe.id);
      if (slot !== -1 && (ITEMS[recipe.id].placeable || recipe.id === 'torch')) game.inv.selected = slot;
    } else toast(game, 'Missing materials', '#ff9a8a');
    return;
  }
  const slot = hitRect(game.hud.slotRects, m.x, m.y);
  if (slot) { game.inv.selected = slot.index; return; }
  useSelected(game);
}

export function updateGame(game, dt) {
  game.time += dt;
  for (const t of game.toasts) t.life -= dt;
  game.toasts = game.toasts.filter((t) => t.life > 0);
  if (game.mode !== 'play') { updateParticles(game.fx, dt); return; }

  const { input } = game;
  handleClicks(game);
  if (input.wasPressed('e')) eat(game);
  if (input.wasPressed('f') && !tendFire(game)) toast(game, 'Stand by a campfire with driftwood or boar');
  if (input.wasPressed('q') && game.inv.torchLeft <= 0) lightTorch(game);

  updatePlayer(game.player, game, dt);
  advanceClock(game.clock, dt);
  updateWeather(game.weather, dt, game.events);
  updateWorld(game.world, dt);
  updateStructures(game, dt);
  populate(game, dt);
  updateCreatures(game, dt);
  updateParticles(game.fx, dt);
  updateCamera(game, dt);
  for (const s of game.world.structures) if (s.kind === 'campfire' && s.fuel > 0 && Math.random() < dt * 6) embers(game.fx, s.x, s.y - 8, 1);
  setRainLevel(game.weather.rain);

  if (game.clock.justFell) { toast(game, 'Night falls. Stay near the fire.', '#b9b4ff', true); sfx.nightfall(); }
  if (game.clock.justDawned) {
    toast(game, `Dawn of day ${game.clock.day}`, '#ffd88a', true);
    sfx.dawn();
    game.best = Math.max(game.best, game.clock.day - 1);
  }
  flushEvents(game);
}

function flushEvents(game) {
  for (const e of game.events) {
    switch (e.type) {
      case 'swing': sfx.swing(); break;
      case 'chip':
        if (e.kind === 'tree') { sfx.chopWood(); burst(game.fx, e.x, e.y - 20, '#7fbf5a', 5, 90, 0.6, 3); }
        else if (e.kind === 'rock') { sfx.chipStone(); burst(game.fx, e.x, e.y - 8, '#c8ccd2', 6, 150, 0.4, 2.5); }
        else { sfx.rustle(); burst(game.fx, e.x, e.y - 6, '#5aa05a', 4, 70, 0.5, 2.5); }
        break;
      case 'gather':
        game.stats.gathered += e.amount;
        floatText(game.fx, e.x, e.y - 34, `+${e.amount} ${e.label}`, ITEMS[e.item].color);
        sfx.pickup();
        break;
      case 'place': sfx.place(); burst(game.fx, e.x, e.y, '#c8a070', 10, 90, 0.5); toast(game, `Built ${ITEMS[e.kind].name}`, '#ffd88a'); break;
      case 'stoke': sfx.stoke(); embers(game.fx, e.x, e.y - 6, 10); break;
      case 'cook-start': toast(game, 'Roasting boar…', '#ffd88a'); break;
      case 'cooked': sfx.pickup(); floatText(game.fx, e.x, e.y - 40, '+1 Ember roast', '#ffb070'); break;
      case 'fire-out': toast(game, 'A campfire has burned out!', '#ff9a8a', true); break;
      case 'torch': toast(game, 'Torch lit', '#ffd88a'); sfx.stoke(); break;
      case 'hurt': sfx.hurt(); floatText(game.fx, e.x, e.y - 40, `-${Math.round(e.amount)}`, '#ff6a6a'); game.causeOfDeath = isNight(game.clock) ? 'taken by the dark' : 'gored by a boar'; break;
      case 'thunder': sfx.thunder(); break;
      case 'weather': toast(game, { clear: 'The sky clears', drizzle: 'A drizzle sets in', fog: 'Sea fog rolls in', storm: 'A storm is breaking!' }[e.kind], '#bfe2ff'); break;
      case 'death':
        if (game.player.hunger <= 0) game.causeOfDeath = 'starvation';
        game.mode = 'dead';
        game.best = Math.max(game.best, game.clock.day - 1);
        sfx.death();
        break;
    }
  }
  game.events.length = 0;
}
