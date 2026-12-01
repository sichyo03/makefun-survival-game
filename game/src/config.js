// Every tunable number of Emberwild in one place: sizes, speeds, the length of a day,
// how fast hunger drains, and what each creature can do. Change a number here and the
// whole game follows; nothing else hard-codes a balance value.

/** The canvas the game is drawn on; CSS stretches it to the window. */
export const VIEW = { width: 1280, height: 720 };

/** The world is bigger than the screen; the camera follows the player across it. */
export const WORLD = { width: 2600, height: 1800 };

/** Fixed simulation step, in seconds. */
export const STEP = 1 / 60;

/** One full day-night cycle, in seconds of play. */
export const DAY_LENGTH = 200;

/** Fractions of the cycle: dawn, day, dusk, night. */
export const PHASES = { dawnEnd: 0.06, dayEnd: 0.52, duskEnd: 0.64 };

/** Survive this many dawns to win: seven nights, each harder than the last. */
export const DAYS_TO_SURVIVE = 7;

export const PLAYER = {
  radius: 14,
  speed: 195,
  maxHealth: 100,
  maxHunger: 100,
  hungerPerSecond: 0.55,
  starveHealthPerSecond: 2.2,
  regenHealthPerSecond: 0.9,
  regenHungerAbove: 65,
  gatherRange: 62,
  gatherCooldown: 0.32,
  handDamage: 3,
  axeDamage: 7,
  spearDamage: 13,
  handCombatDamage: 4,
};

export const WOLF = {
  radius: 15,
  speed: 128,
  health: 30,
  biteDamage: 9,
  biteCooldown: 0.9,
  sightRange: 900,
};

/** The Alpha: a huge wolf that hunts on the final night and is not held by firelight. */
export const ALPHA = {
  radius: 20,
  speed: 142,
  health: 75,
  biteDamage: 14,
  biteCooldown: 1.0,
  sightRange: 1100,
};

export const RABBIT = {
  radius: 10,
  speed: 150,
  health: 6,
  wanderRange: 140,
};

/**
 * The boar: a heavy daytime threat that roots around the berry bushes and the pond
 * shore. Get close and it paws the ground, then charges in a straight line — the
 * day is no longer safe just because the wolves are gone. At night it sleeps.
 */
export const BOAR = {
  radius: 16,
  wanderSpeed: 55,
  chargeSpeed: 268,
  health: 48,
  chargeDamage: 12,
  sightRange: 260,
  telegraphTime: 0.65,
  chargeTime: 0.8,
  recoverTime: 1.3,
};

/** A spike trap: snaps shut on wolves, the Alpha and boars, then needs rebuilding. */
export const TRAP = { damage: 26, uses: 3, triggerRange: 27, cooldown: 1.1 };

/** How many trees, rocks, bushes, mushrooms, pond fish, rabbits and boars a fresh forest holds. */
export const FOREST = { trees: 110, rocks: 46, bushes: 34, mushrooms: 22, fish: 7, rabbits: 9, boars: 4 };

/** Light radii, in pixels: the campfire's safe circle, a carried torch or lantern, the player's own glow. */
export const LIGHT = { campfire: 190, torch: 130, lantern: 205, player: 60 };

/** Rain: hunger drains faster and feet drag, but berries and mushrooms regrow twice as fast. */
export const RAIN = { hungerMultiplier: 1.35, speedMultiplier: 0.84, regrowMultiplier: 2 };

/** Food values: hunger restored, and health restored, per bite. */
export const FOOD = {
  berry: { hunger: 16, health: 0 },
  mushroom: { hunger: 22, health: 2 },
  driedMeat: { hunger: 30, health: 3 },
  cookedFish: { hunger: 34, health: 4 },
  cookedMeat: { hunger: 48, health: 6 },
};

/** Score for the end screens. */
export const SCORE = { perDay: 100, perGather: 1, perWolf: 40, perAlpha: 150, perBoar: 60, perCraft: 10 };
