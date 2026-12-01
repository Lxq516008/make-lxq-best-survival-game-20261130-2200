// What the player carries: a stack per item kind, a hotbar of tools and placeables to choose from,
// and the names, colours and glyph shapes the HUD draws for each item.

import { HOTBAR_SIZE } from './config.js';

export const ITEMS = {
  wood:    { name: 'Driftwood', color: '#a8743f' },
  stone:   { name: 'Flint',     color: '#a3a7ad' },
  berries: { name: 'Duskberry', color: '#c2365a', food: 14 },
  fiber:   { name: 'Reed fibre', color: '#c9c06a' },
  meat:    { name: 'Raw boar',  color: '#d46a6a', food: 6, sick: 6 },
  cooked:  { name: 'Ember roast', color: '#b05a2a', food: 32, heal: 6 },
  shard:   { name: 'Gloom shard', color: '#8f7cff' },
  axe:     { name: 'Flint axe',  color: '#c9c9d1', tool: true },
  spear:   { name: 'Fire spear', color: '#e0a050', tool: true },
  torch:   { name: 'Torch',      color: '#ffb347', tool: true },
  campfire:{ name: 'Campfire',   color: '#ff7a2a', placeable: true },
  wall:    { name: 'Stake wall', color: '#8a5a32', placeable: true },
  bandage: { name: 'Reed bandage', color: '#efe6c8', heal: 28 },
  lantern: { name: 'Shard lantern', color: '#a99bff', placeable: true },
};

export function createInventory() {
  return {
    counts: { wood: 0, stone: 0, berries: 0, fiber: 0, meat: 0, cooked: 0, shard: 0 },
    hotbar: new Array(HOTBAR_SIZE).fill(null),
    selected: 0,
    torchLeft: 0,
  };
}

export const countOf = (inv, item) => inv.counts[item] ?? 0;

export function add(inv, item, n = 1) {
  inv.counts[item] = countOf(inv, item) + n;
  if ((ITEMS[item].tool || ITEMS[item].placeable || ITEMS[item].heal) && !inv.hotbar.includes(item)) {
    const free = inv.hotbar.indexOf(null);
    if (free !== -1) inv.hotbar[free] = item;
  }
}

export function take(inv, item, n = 1) {
  if (countOf(inv, item) < n) return false;
  inv.counts[item] -= n;
  if (inv.counts[item] === 0 && !ITEMS[item].tool) {
    const slot = inv.hotbar.indexOf(item);
    if (slot !== -1) inv.hotbar[slot] = null;
  }
  return true;
}

export const selectedItem = (inv) => inv.hotbar[inv.selected];

/** The resources the HUD lists on its pack strip, in a fixed order. */
export const PACK_ORDER = ['wood', 'stone', 'fiber', 'berries', 'meat', 'cooked', 'shard'];
