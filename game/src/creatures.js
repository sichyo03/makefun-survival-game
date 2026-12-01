// Creatures: rabbits by day (gentle prey that hops away from you) and wolves by night
// (the threat). Wolves hunt the player, but campfire light holds them at its edge —
// they circle, slow and wary, and only lunge when you stray from the fire. That one
// rule is what the whole day of gathering is for.
import { LIGHT, RABBIT, WOLF, WORLD } from './config.js';
import { collideWithWorld, inPond } from './world.js';
import { hurtPlayer } from './player.js';
import { randomRange } from './random.js';

/** A rabbit at a random meadow spot, with its own hop rhythm. */
export function createRabbit(random, state) {
  let x = WORLD.width / 2;
  let y = WORLD.height / 2;
  for (let tries = 0; tries < 30; tries += 1) {
    x = randomRange(random, 120, WORLD.width - 120);
    y = randomRange(random, 140, WORLD.height - 120);
    if (!inPond(state, x, y)) break;
  }
  return {
    kind: 'rabbit', x, y, hp: RABBIT.health, maxHp: RABBIT.health,
    hopPhase: random() * Math.PI * 2, hopTimer: random() * 2,
    dirX: 0, dirY: 0, hurtFlash: 0, knockX: 0, knockY: 0, facing: 1,
  };
}

/** A wolf at the dark edge of the world, already scenting the player. */
export function createWolf(random, state) {
  const player = state.player;
  const angle = random() * Math.PI * 2;
  const dist = randomRange(random, 520, 720);
  const x = Math.max(40, Math.min(WORLD.width - 40, player.x + Math.cos(angle) * dist));
  const y = Math.max(40, Math.min(WORLD.height - 40, player.y + Math.sin(angle) * dist));
  return {
    kind: 'wolf', x, y, hp: WOLF.health, maxHp: WOLF.health,
    biteTimer: 0, lungeTimer: 0, hurtFlash: 0, knockX: 0, knockY: 0, facing: 1,
    circleDir: random() < 0.5 ? -1 : 1,
  };
}

/** How many wolves tonight brings: more as the days pass. */
export function wolvesForNight(day) {
  return 1 + day;
}

/** The nearest campfire's light radius around a point, or 0 in the open dark. */
export function lightAtPoint(state, x, y) {
  let light = 0;
  for (const structure of state.structures) {
    if (structure.kind !== 'campfire') continue;
    const dist = Math.hypot(structure.x - x, structure.y - y);
    if (dist < LIGHT.campfire) light = Math.max(light, 1 - dist / LIGHT.campfire);
  }
  return light;
}

/** Advance every creature one step: rabbits wander and flee, wolves hunt. */
export function updateCreatures(state, dt) {
  const player = state.player;
  for (const creature of state.creatures) {
    if (creature.hurtFlash > 0) creature.hurtFlash -= dt;
    if (creature.knockX || creature.knockY) {
      creature.x += creature.knockX * dt * 6;
      creature.y += creature.knockY * dt * 6;
      creature.knockX *= 0.8;
      creature.knockY *= 0.8;
      if (Math.abs(creature.knockX) < 1) creature.knockX = 0;
      if (Math.abs(creature.knockY) < 1) creature.knockY = 0;
    }
    if (creature.kind === 'rabbit') updateRabbit(state, creature, dt);
    else updateWolf(state, creature, dt);
    const radius = creature.kind === 'wolf' ? WOLF.radius : RABBIT.radius;
    collideWithWorld(state, creature, radius);
  }
  void player;
}

/** A rabbit hops in short bursts, and bolts directly away from a close player. */
export function updateRabbit(state, rabbit, dt) {
  const player = state.player;
  rabbit.hopPhase += dt * 6;
  rabbit.hopTimer -= dt;
  const distToPlayer = Math.hypot(player.x - rabbit.x, player.y - rabbit.y);
  if (distToPlayer < 110) {
    rabbit.dirX = (rabbit.x - player.x) / Math.max(1, distToPlayer);
    rabbit.dirY = (rabbit.y - player.y) / Math.max(1, distToPlayer);
    rabbit.hopTimer = 0.4;
  } else if (rabbit.hopTimer <= 0) {
    const angle = state.random() * Math.PI * 2;
    rabbit.dirX = Math.cos(angle);
    rabbit.dirY = Math.sin(angle);
    rabbit.hopTimer = randomRange(state.random, 0.7, 2.2);
  }
  const hopping = Math.sin(rabbit.hopPhase) > 0.2;
  if (hopping) {
    rabbit.x += rabbit.dirX * RABBIT.speed * dt;
    rabbit.y += rabbit.dirY * RABBIT.speed * dt;
    if (rabbit.dirX !== 0) rabbit.facing = rabbit.dirX > 0 ? 1 : -1;
  }
}

/**
 * A wolf hunts the player. Inside campfire light it slows to a wary circle at the
 * fire's edge; in the open dark it closes fast and bites. Walls block it like anyone.
 */
export function updateWolf(state, wolf, dt) {
  const player = state.player;
  if (wolf.biteTimer > 0) wolf.biteTimer -= dt;
  const dx = player.x - wolf.x;
  const dy = player.y - wolf.y;
  const dist = Math.max(1, Math.hypot(dx, dy));
  const inLight = lightAtPoint(state, wolf.x, wolf.y) > 0.15;
  const playerInLight = lightAtPoint(state, player.x, player.y) > 0.15;
  let speed = WOLF.speed;
  let moveX = dx / dist;
  let moveY = dy / dist;
  if (playerInLight && dist < LIGHT.campfire + 60) {
    // Circle the fire's edge instead of charging into the light.
    speed = WOLF.speed * 0.45;
    const tangent = wolf.circleDir;
    moveX = (-dy / dist) * tangent;
    moveY = (dx / dist) * tangent;
    if (dist < LIGHT.campfire - 30) {
      moveX = -dx / dist;
      moveY = -dy / dist;
    }
  } else if (inLight) {
    speed = WOLF.speed * 0.6;
  }
  if (state.weather.raining) speed *= 0.92;
  wolf.x += moveX * speed * dt;
  wolf.y += moveY * speed * dt;
  if (moveX !== 0) wolf.facing = moveX > 0 ? 1 : -1;
  if (dist < WOLF.radius + 16 && wolf.biteTimer <= 0 && !playerInLight) {
    wolf.biteTimer = WOLF.biteCooldown;
    hurtPlayer(state, WOLF.biteDamage, wolf.x, wolf.y);
  }
}

/** At dawn the wolves slip away into the trees. */
export function dismissWolves(state) {
  state.creatures = state.creatures.filter((c) => c.kind !== 'wolf');
}
