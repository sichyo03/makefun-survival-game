// Crafting and eating: what gathered things become. Every recipe answers a danger —
// the campfire holds the night back and cooks meat, the wall blocks wolves, the torch
// carries light, the axe gathers faster, the spear fights back, the spike trap snaps
// at anything with teeth, the lantern widens the carried light, the bandage patches
// wounds, the fishing rod doubles the pond's yield, and the drying rack preserves
// meat without a fire. Twelve recipes in all (these ten plus two cooks at a fire).
// This module owns the recipes, the costs, and the actions that spend resources.
import { FOOD, SCORE, TRAP } from './config.js';

/** The ten things the player can make, in HUD order. */
export const RECIPES = [
  { id: 'campfire', name: 'Campfire', key: '4', cost: { wood: 5, stone: 3 }, blurb: 'Light, safety, cooking' },
  { id: 'wall', name: 'Wooden Wall', key: '5', cost: { wood: 4 }, blurb: 'Blocks wolves' },
  { id: 'torch', name: 'Torch', key: '6', cost: { wood: 2, fiber: 1 }, blurb: 'Carried light' },
  { id: 'axe', name: 'Stone Axe', key: '7', cost: { wood: 3, stone: 2, fiber: 1 }, blurb: 'Gather twice as fast' },
  { id: 'spear', name: 'Spear', key: '8', cost: { wood: 4, stone: 1, fiber: 2 }, blurb: 'Fight the wolves' },
  { id: 'trap', name: 'Spike Trap', key: 'Q', cost: { wood: 3, stone: 2 }, blurb: 'Snaps at wolves and boars' },
  { id: 'lantern', name: 'Lantern', key: 'F', cost: { wood: 2, fiber: 2, stone: 1 }, blurb: 'Wider carried light' },
  { id: 'bandage', name: 'Bandage', key: 'R', cost: { fiber: 3 }, blurb: 'Heal 28 (use with B)' },
  { id: 'rod', name: 'Fishing Rod', key: 'T', cost: { wood: 3, fiber: 2 }, blurb: 'Double fish from the pond' },
  { id: 'rack', name: 'Drying Rack', key: 'G', cost: { wood: 4, fiber: 2 }, blurb: 'Dries meat, no fire needed' },
];

/** A fresh, empty inventory. */
export function createInventory() {
  return {
    wood: 0, stone: 0, fiber: 0, berry: 0, mushroom: 0, rawMeat: 0, cookedMeat: 0,
    rawFish: 0, cookedFish: 0, driedMeat: 0, bandage: 0,
    hasTorch: false, hasAxe: false, hasSpear: false, hasLantern: false, hasRod: false,
  };
}

/** True when the inventory holds everything a recipe costs. */
export function canAfford(inventory, recipe) {
  for (const item of Object.keys(recipe.cost)) {
    if (inventory[item] < recipe.cost[item]) return false;
  }
  return true;
}

/** True when the player already owns a one-off tool recipe (torch, axe, spear, lantern, rod). */
export function alreadyOwns(inventory, recipe) {
  if (recipe.id === 'torch') return inventory.hasTorch;
  if (recipe.id === 'axe') return inventory.hasAxe;
  if (recipe.id === 'spear') return inventory.hasSpear;
  if (recipe.id === 'lantern') return inventory.hasLantern;
  if (recipe.id === 'rod') return inventory.hasRod;
  return false;
}

/**
 * Try to craft a recipe at the player's position. Spends the cost and returns a short
 * result string for the HUD popup, or null when it cannot be made.
 */
export function craftRecipe(state, recipe) {
  const inventory = state.player.inventory;
  if (alreadyOwns(inventory, recipe)) return null;
  if (!canAfford(inventory, recipe)) return null;
  for (const item of Object.keys(recipe.cost)) inventory[item] -= recipe.cost[item];
  state.score += SCORE.perCraft;
  const player = state.player;
  if (recipe.id === 'campfire') {
    state.structures.push({ kind: 'campfire', x: player.x, y: player.y + 26, hp: 999, flame: 0 });
    return 'Campfire built';
  }
  if (recipe.id === 'wall') {
    const dx = Math.sin(player.facing) * 44;
    const dy = -Math.cos(player.facing) * 44;
    state.structures.push({ kind: 'wall', x: player.x + dx, y: player.y + dy, hp: 60, flame: 0 });
    return 'Wall built';
  }
  if (recipe.id === 'torch') { inventory.hasTorch = true; return 'Torch lit'; }
  if (recipe.id === 'axe') { inventory.hasAxe = true; return 'Stone axe made'; }
  if (recipe.id === 'spear') { inventory.hasSpear = true; return 'Spear made'; }
  if (recipe.id === 'trap') {
    const dx = Math.sin(player.facing) * 40;
    const dy = -Math.cos(player.facing) * 40;
    state.structures.push({ kind: 'trap', x: player.x + dx, y: player.y + dy, hp: TRAP.uses, flame: 0, cooldown: 0 });
    return 'Spike trap set';
  }
  if (recipe.id === 'lantern') { inventory.hasLantern = true; return 'Lantern lit'; }
  if (recipe.id === 'bandage') { inventory.bandage += 1; return 'Bandage made'; }
  if (recipe.id === 'rod') { inventory.hasRod = true; return 'Fishing rod made'; }
  if (recipe.id === 'rack') {
    const dx = Math.sin(player.facing) * 46;
    const dy = -Math.cos(player.facing) * 46;
    state.structures.push({ kind: 'rack', x: player.x + dx, y: player.y + dy, hp: 999, flame: 0, dryTimer: 0 });
    return 'Drying rack built';
  }
  return null;
}

/** Eat one berry: a small top-up that costs a walk to a bush. */
export function eatBerry(state) {
  const player = state.player;
  if (player.inventory.berry <= 0) return null;
  player.inventory.berry -= 1;
  player.hunger = Math.min(100, player.hunger + FOOD.berry.hunger);
  return 'Ate berries';
}

/** Eat one mushroom: safe raw, and rain brings them back fast. */
export function eatMushroom(state) {
  const player = state.player;
  if (player.inventory.mushroom <= 0) return null;
  player.inventory.mushroom -= 1;
  player.hunger = Math.min(100, player.hunger + FOOD.mushroom.hunger);
  player.health = Math.min(100, player.health + FOOD.mushroom.health);
  return 'Ate mushroom';
}

/** Eat one cooked meat: the meal that really fills you. */
export function eatCookedMeat(state) {
  const player = state.player;
  if (player.inventory.cookedMeat <= 0) return null;
  player.inventory.cookedMeat -= 1;
  player.hunger = Math.min(100, player.hunger + FOOD.cookedMeat.hunger);
  player.health = Math.min(100, player.health + FOOD.cookedMeat.health);
  return 'Ate cooked meat';
}

/** Eat one cooked fish: a solid meal that costs a trip to the pond and a fire. */
export function eatCookedFish(state) {
  const player = state.player;
  if (player.inventory.cookedFish <= 0) return null;
  player.inventory.cookedFish -= 1;
  player.hunger = Math.min(100, player.hunger + FOOD.cookedFish.hunger);
  player.health = Math.min(100, player.health + FOOD.cookedFish.health);
  return 'Ate cooked fish';
}

/** Cook one raw fish, only while standing beside a campfire. */
export function cookFishAtCampfire(state) {
  const player = state.player;
  if (player.inventory.rawFish <= 0) return null;
  const nearFire = state.structures.some((s) => s.kind === 'campfire'
    && Math.hypot(s.x - player.x, s.y - player.y) < 80);
  if (!nearFire) return null;
  player.inventory.rawFish -= 1;
  player.inventory.cookedFish += 1;
  return 'Cooked fish ready';
}

/** Eat one dried meat: preserved on the rack, no fire needed, keeps forever. */
export function eatDriedMeat(state) {
  const player = state.player;
  if (player.inventory.driedMeat <= 0) return null;
  player.inventory.driedMeat -= 1;
  player.hunger = Math.min(100, player.hunger + FOOD.driedMeat.hunger);
  player.health = Math.min(100, player.health + FOOD.driedMeat.health);
  return 'Ate dried meat';
}

/** Use one bandage: patch up 28 health — fiber spent now to survive the night. */
export function useBandage(state) {
  const player = state.player;
  if (player.inventory.bandage <= 0 || player.health >= 100) return null;
  player.inventory.bandage -= 1;
  player.health = Math.min(100, player.health + 28);
  return 'Bandaged +28';
}

/** Cook one raw meat, only while standing beside a campfire. */
export function cookMeatAtCampfire(state) {
  const player = state.player;
  if (player.inventory.rawMeat <= 0) return null;
  const nearFire = state.structures.some((s) => s.kind === 'campfire'
    && Math.hypot(s.x - player.x, s.y - player.y) < 80);
  if (!nearFire) return null;
  player.inventory.rawMeat -= 1;
  player.inventory.cookedMeat += 1;
  return 'Cooked meat ready';
}
