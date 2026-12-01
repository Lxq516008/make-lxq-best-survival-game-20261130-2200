// Recipes: what each craft costs, what it gives and why you would want it. Crafting is instant
// from the pack; placeables are then set down in the world with the mouse.

import { add, take, countOf } from './inventory.js';

export const RECIPES = [
  { id: 'axe',      cost: { wood: 3, stone: 2 },          note: 'Chops twice as fast, hits harder' },
  { id: 'campfire', cost: { wood: 5, stone: 3 },          note: 'Light the dark, cook meat, scare gloom' },
  { id: 'torch',    cost: { wood: 1, fiber: 2 },          note: 'Carried light for a minute' },
  { id: 'spear',    cost: { wood: 2, stone: 1, fiber: 3 }, note: 'Long reach, burns night creatures' },
  { id: 'wall',     cost: { wood: 3 },                    note: 'A stake wall that blocks a path' },
  { id: 'bandage',  cost: { fiber: 4 },                   note: 'Heals 28 health' },
  { id: 'lantern',  cost: { shard: 3, stone: 2 },         note: 'A light that never needs fuel' },
];

export const canAfford = (inv, recipe) =>
  Object.entries(recipe.cost).every(([item, n]) => countOf(inv, item) >= n);

/** Tools are crafted once; everything else stacks. */
export function canCraft(inv, recipe) {
  if (!canAfford(inv, recipe)) return false;
  if ((recipe.id === 'axe' || recipe.id === 'spear') && countOf(inv, recipe.id) > 0) return false;
  return true;
}

export function craft(inv, recipe) {
  if (!canCraft(inv, recipe)) return false;
  for (const [item, n] of Object.entries(recipe.cost)) take(inv, item, n);
  add(inv, recipe.id, 1);
  return true;
}
