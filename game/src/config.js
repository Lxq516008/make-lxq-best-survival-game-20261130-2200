// Every tunable number of Emberwild in one place, so balance changes never hunt through the code.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const WORLD_SIZE = 2400;      // the island is a square of this many pixels
export const TILE = 40;              // terrain is painted on this grid

export const DAY_LENGTH = 150;       // seconds for one full day-night turn
export const DUSK_AT = 0.58;         // fraction of the day when dusk begins
export const NIGHT_AT = 0.68;
export const DAWN_AT = 0.95;

export const PLAYER = {
  speed: 170,
  sprintSpeed: 250,
  radius: 13,
  maxHealth: 100,
  maxHunger: 100,
  maxStamina: 100,
  hungerPerSecond: 0.9,
  starveDamage: 4,       // per second at zero hunger
  reach: 58,             // how far a swing lands
  swingTime: 0.32,
  invulnTime: 0.6,
};

export const RESOURCE_NODES = {
  tree:  { hp: 4, yields: { wood: 2 }, radius: 22, count: 140, respawn: 70 },
  rock:  { hp: 5, yields: { stone: 2 }, radius: 18, count: 70, respawn: 90 },
  bush:  { hp: 1, yields: { berries: 2 }, radius: 15, count: 55, respawn: 45 },
  reeds: { hp: 1, yields: { fiber: 2 }, radius: 12, count: 80, respawn: 35 },
};

export const CREATURES = {
  boar:     { hp: 6, speed: 95, damage: 9, radius: 15, drops: { meat: 2 }, nocturnal: false },
  gloomling:{ hp: 4, speed: 128, damage: 12, radius: 13, drops: { shard: 1 }, nocturnal: true },
  hollow:   { hp: 14, speed: 78, damage: 22, radius: 22, drops: { shard: 3 }, nocturnal: true },
};

export const FIRE = {
  maxFuel: 100,
  burnPerSecond: 1.1,
  rainBurnBonus: 1.2,    // rain burns fuel this much faster
  fuelPerWood: 22,
  lightRadius: 230,
  cookTime: 2.2,
};

export const TORCH = { burnSeconds: 55, lightRadius: 140 };

export const HOTBAR_SIZE = 6;
