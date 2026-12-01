// The player: movement, health and hunger, and the gather/attack swing. Gathering is
// the heart of the loop — chop trees for wood, mine rocks for stone, pick bushes for
// berries, hunt rabbits for meat — and everything gathered feeds the crafting recipes.
import { PLAYER, RAIN, SCORE } from './config.js';
import { NODE_BUSH, NODE_FISH, NODE_MUSHROOM, NODE_ROCK, NODE_TREE, addDustPuff, addParticles, addPopup, collideWithWorld, respawnNode } from './world.js';
import { randomChance, randomInt } from './random.js';

/** Move the player with the input vector; rain drags at the feet. */
export function movePlayer(state, vector, dt) {
  const player = state.player;
  const length = Math.hypot(vector.x, vector.y);
  let speed = PLAYER.speed;
  if (state.weather.raining) speed *= RAIN.speedMultiplier;
  if (length > 0) {
    const nx = vector.x / Math.max(1, length);
    const ny = vector.y / Math.max(1, length);
    player.x += nx * speed * dt;
    player.y += ny * speed * dt;
    player.facing = Math.atan2(nx, -ny);
    player.walkPhase += dt * 9;
    player.dustTimer -= dt;
    if (player.dustTimer <= 0) {
      player.dustTimer = 0.14;
      addDustPuff(state, player.x, player.y + 12);
    }
  }
  collideWithWorld(state, player, PLAYER.radius);
  if (player.swing > 0) player.swing = Math.max(0, player.swing - dt * 3.2);
  if (player.gatherTimer > 0) player.gatherTimer -= dt;
  if (player.hurtFlash > 0) player.hurtFlash -= dt;
}

/** Hunger drains with time (faster in rain); starving drains health; a full belly heals. */
export function updateVitals(state, dt) {
  const player = state.player;
  let drain = PLAYER.hungerPerSecond;
  if (state.weather.raining) drain *= RAIN.hungerMultiplier;
  player.hunger = Math.max(0, player.hunger - drain * dt);
  if (player.hunger <= 0) {
    player.health -= PLAYER.starveHealthPerSecond * dt;
  } else if (player.hunger > PLAYER.regenHungerAbove && player.health < PLAYER.maxHealth) {
    player.health = Math.min(PLAYER.maxHealth, player.health + PLAYER.regenHealthPerSecond * dt);
  }
  if (player.health <= 0) {
    player.health = 0;
    state.over = true;
  }
}

/** The nearest gatherable node or creature within reach, or null. */
export function nearestTarget(state) {
  const player = state.player;
  let best = null;
  let bestDist = PLAYER.gatherRange;
  for (const node of state.nodes) {
    if (node.kind === NODE_BUSH && node.berries <= 0) continue;
    if (node.kind === NODE_MUSHROOM && node.caps <= 0) continue;
    if (node.kind === NODE_FISH && node.fish <= 0) continue;
    const dist = Math.hypot(node.x - player.x, node.y - player.y);
    if (dist < bestDist) { bestDist = dist; best = { type: 'node', node }; }
  }
  for (const creature of state.creatures) {
    const dist = Math.hypot(creature.x - player.x, creature.y - player.y);
    if (dist < bestDist + 10) { bestDist = dist; best = { type: 'creature', creature }; }
  }
  return best;
}

/**
 * One swing of the gather/attack action. Hits the nearest target: nodes shed resources
 * (and fall, to respawn elsewhere), creatures take combat damage. Returns true when the
 * swing connected.
 */
export function swingGather(state) {
  const player = state.player;
  if (player.gatherTimer > 0) return false;
  player.gatherTimer = PLAYER.gatherCooldown;
  player.swing = 1;
  const target = nearestTarget(state);
  if (!target) return false;
  const inventory = player.inventory;
  if (target.type === 'creature') {
    const creature = target.creature;
    const damage = inventory.hasSpear ? PLAYER.spearDamage : PLAYER.handCombatDamage;
    creature.hp -= damage;
    creature.hurtFlash = 0.25;
    creature.knockX = (creature.x - player.x) * 2.2;
    creature.knockY = (creature.y - player.y) * 2.2;
    addParticles(state, creature.x, creature.y, 8, '#e8e3d5', 80);
    if (creature.hp <= 0) killCreature(state, creature);
    return true;
  }
  const node = target.node;
  node.shake = 1;
  player.facing = Math.atan2(node.x - player.x, -(node.y - player.y));
  if (node.kind === NODE_BUSH) {
    node.berries -= 1;
    inventory.berry += 1;
    state.gathered += 1;
    state.score += SCORE.perGather;
    addPopup(state, node.x, node.y - 24, '+1 Berry', '#ff9db0');
    addParticles(state, node.x, node.y, 6, '#7ec850', 60);
    return true;
  }
  if (node.kind === NODE_MUSHROOM) {
    node.caps -= 1;
    inventory.mushroom += 1;
    state.gathered += 1;
    state.score += SCORE.perGather;
    addPopup(state, node.x, node.y - 24, '+1 Mushroom', '#ffb0a0');
    addParticles(state, node.x, node.y, 6, '#e8dcc3', 60);
    return true;
  }
  if (node.kind === NODE_FISH) {
    node.fish -= 1;
    const caught = inventory.hasRod ? 2 : 1;
    inventory.rawFish += caught;
    state.gathered += caught;
    state.score += caught * SCORE.perGather;
    addPopup(state, node.x, node.y - 24, `+${caught} Raw Fish`, '#a8d8f0');
    addParticles(state, node.x, node.y, 8, '#bfe3f5', 70);
    return true;
  }
  const damage = inventory.hasAxe ? PLAYER.axeDamage : PLAYER.handDamage;
  node.hp -= damage;
  if (node.kind === NODE_TREE) {
    addParticles(state, node.x, node.y - 10, 9, '#9a6b3f', 95);
    if (node.hp <= 0) {
      const wood = randomInt(state.random, 2, 4);
      inventory.wood += wood;
      state.gathered += wood;
      state.score += wood * SCORE.perGather;
      addPopup(state, node.x, node.y - 30, `+${wood} Wood`, '#ffd98a');
      if (randomChance(state.random, 0.6)) {
        inventory.fiber += 1;
        addPopup(state, node.x, node.y - 48, '+1 Fiber', '#cfe8a8');
      }
      respawnNode(state, node);
    }
  } else if (node.kind === NODE_ROCK) {
    addParticles(state, node.x, node.y - 6, 9, '#b8bcc4', 95);
    if (node.hp <= 0) {
      const stone = randomInt(state.random, 2, 3);
      inventory.stone += stone;
      state.gathered += stone;
      state.score += stone * SCORE.perGather;
      addPopup(state, node.x, node.y - 30, `+${stone} Stone`, '#dfe6ee');
      respawnNode(state, node);
    }
  }
  return true;
}

/** A creature dies: prey and threats yield raw meat; wolves and boars score, the Alpha most. */
export function killCreature(state, creature) {
  const inventory = state.player.inventory;
  const meat = creature.kind === 'alpha' ? 3 : creature.kind === 'boar' ? 3 : creature.kind === 'wolf' ? 2 : 1;
  inventory.rawMeat += meat;
  state.gathered += meat;
  addPopup(state, creature.x, creature.y - 26, `+${meat} Raw Meat`, '#ffb0a0');
  addParticles(state, creature.x, creature.y, 14, '#e8e3d5', 100);
  if (creature.kind === 'wolf' || creature.kind === 'alpha') {
    state.wolvesSlain += 1;
    state.score += creature.kind === 'alpha' ? SCORE.perAlpha : SCORE.perWolf;
    if (creature.kind === 'alpha') {
      addPopup(state, creature.x, creature.y - 48, 'Alpha slain!', '#ff5a3c');
    }
  }
  if (creature.kind === 'boar') {
    state.score += SCORE.perBoar;
    addPopup(state, creature.x, creature.y - 48, 'Boar down!', '#ffb347');
  }
  state.creatures = state.creatures.filter((c) => c !== creature);
}

/** Hurt the player (a wolf bite), with knockback and a red flash. */
export function hurtPlayer(state, damage, fromX, fromY) {
  const player = state.player;
  player.health -= damage;
  player.hurtFlash = 0.35;
  const dx = player.x - fromX;
  const dy = player.y - fromY;
  const dist = Math.max(1, Math.hypot(dx, dy));
  player.x += (dx / dist) * 26;
  player.y += (dy / dist) * 26;
  collideWithWorld(state, player, PLAYER.radius);
  if (player.health <= 0) {
    player.health = 0;
    state.over = true;
  }
}
