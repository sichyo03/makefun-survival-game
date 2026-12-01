// Creatures: rabbits by day (gentle prey that hops away from you), boars by day
// (a heavy threat that paws the ground and charges anyone who crowds its bushes),
// and wolves by night. Wolves hunt the player, but campfire light holds them at
// its edge — they circle, slow and wary, and only lunge when you stray from the
// fire. That one rule is what the whole day of gathering is for. On the final
// night the Alpha comes: a huge wolf the fire alone will not hold, answered by
// walls and a spear. Spike traps snap at any of the three threats.
import { ALPHA, BOAR, DAYS_TO_SURVIVE, LIGHT, RABBIT, TRAP, WOLF, WORLD } from './config.js';
import { addParticles, addPopup, collideWithWorld, inPond } from './world.js';
import { hurtPlayer, killCreature } from './player.js';
import { darknessAt } from './daynight.js';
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

/** The Alpha at the dark edge of the world, closer than a wolf dares to start. */
export function createAlphaWolf(random, state) {
  const player = state.player;
  const angle = random() * Math.PI * 2;
  const dist = randomRange(random, 480, 640);
  const x = Math.max(40, Math.min(WORLD.width - 40, player.x + Math.cos(angle) * dist));
  const y = Math.max(40, Math.min(WORLD.height - 40, player.y + Math.sin(angle) * dist));
  return {
    kind: 'alpha', x, y, hp: ALPHA.health, maxHp: ALPHA.health,
    biteTimer: 0, lungeTimer: 0, hurtFlash: 0, knockX: 0, knockY: 0, facing: 1,
    circleDir: random() < 0.5 ? -1 : 1,
  };
}

/** A boar rooting near a berry bush or the pond shore, ready to defend its patch. */
export function createBoar(random, state) {
  const bushes = state.nodes.filter((n) => n.kind === 'bush');
  const anchor = bushes.length > 0
    ? bushes[Math.floor(random() * bushes.length)]
    : { x: state.pond.x, y: state.pond.y - state.pond.ry - 60 };
  let x = anchor.x + randomRange(random, -60, 60);
  let y = anchor.y + randomRange(random, -60, 60);
  for (let tries = 0; tries < 20 && inPond(state, x, y); tries += 1) {
    x = anchor.x + randomRange(random, -90, 90);
    y = anchor.y + randomRange(random, -90, 90);
  }
  return {
    kind: 'boar', x, y, hp: BOAR.health, maxHp: BOAR.health,
    anchorX: anchor.x, anchorY: anchor.y,
    mode: 'root', modeTimer: randomRange(random, 1, 3),
    dirX: 1, dirY: 0, chargeX: 0, chargeY: 0,
    hurtFlash: 0, knockX: 0, knockY: 0, facing: 1,
  };
}

/** Top the forest's boars back up at dawn: the day threat never fully leaves. */
export function ensureBoars(state, count) {
  const alive = state.creatures.filter((c) => c.kind === 'boar').length;
  for (let i = alive; i < count; i += 1) state.creatures.push(createBoar(state.random, state));
}

/** How many wolves tonight brings: more as the days pass. */
export function wolvesForNight(day) {
  return 1 + day;
}

/** The Alpha hunts on the final night only: the last test of everything you built. */
export function alphaForNight(day) {
  return day >= DAYS_TO_SURVIVE;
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

/** Advance every creature one step: rabbits wander and flee, boars charge, wolves hunt. */
export function updateCreatures(state, dt) {
  const player = state.player;
  for (const creature of [...state.creatures]) {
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
    else if (creature.kind === 'boar') updateBoar(state, creature, dt);
    else updateWolf(state, creature, dt);
    const radius = creature.kind === 'alpha' ? ALPHA.radius
      : creature.kind === 'wolf' ? WOLF.radius
        : creature.kind === 'boar' ? BOAR.radius : RABBIT.radius;
    collideWithWorld(state, creature, radius);
    if (creature.kind === 'wolf' || creature.kind === 'alpha' || creature.kind === 'boar') {
      springTraps(state, creature);
    }
  }
  void player;
}

/**
 * A spike trap snaps shut on the first threat that steps on it: fixed damage,
 * a hard knockback, and one of its uses spent. The trap is the answer that
 * works while you are busy elsewhere — wood and stone traded for safety.
 */
export function springTraps(state, creature) {
  for (const trap of state.structures) {
    if (trap.kind !== 'trap' || trap.cooldown > 0) continue;
    const dist = Math.hypot(creature.x - trap.x, creature.y - trap.y);
    if (dist > TRAP.triggerRange) continue;
    trap.cooldown = TRAP.cooldown;
    trap.hp -= 1;
    creature.hp -= TRAP.damage;
    creature.hurtFlash = 0.3;
    const dx = creature.x - trap.x;
    const dy = creature.y - trap.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    creature.knockX = (dx / len) * 60;
    creature.knockY = (dy / len) * 60;
    addParticles(state, trap.x, trap.y, 10, '#c9a06a', 110);
    addPopup(state, trap.x, trap.y - 26, 'Trap sprung!', '#ffd98a');
    if (creature.hp <= 0) killCreature(state, creature);
    if (trap.hp <= 0) {
      state.structures = state.structures.filter((s) => s !== trap);
      addPopup(state, trap.x, trap.y - 44, 'Trap broken', '#ff8a7a');
    }
    break;
  }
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
 * A boar roots around its anchor bush by day. Crowd it and it paws the ground —
 * the telegraph — then charges in a straight line at locked direction, fast
 * enough that sidestepping matters. After the charge it needs a moment to
 * recover. At night it sleeps where it stands; the wolves own the dark.
 */
export function updateBoar(state, boar, dt) {
  const player = state.player;
  const dx = player.x - boar.x;
  const dy = player.y - boar.y;
  const dist = Math.max(1, Math.hypot(dx, dy));
  const asleep = darknessAt(state.clock.time) >= 0.55;
  boar.modeTimer -= dt;
  if (asleep) {
    boar.mode = 'sleep';
    return;
  }
  if (boar.mode === 'sleep') boar.mode = 'root';
  if (boar.mode === 'root') {
    if (boar.modeTimer <= 0) {
      const angle = state.random() * Math.PI * 2;
      boar.dirX = Math.cos(angle);
      boar.dirY = Math.sin(angle);
      boar.modeTimer = randomRange(state.random, 1.2, 3);
    }
    // Drift back toward the anchor bush so the patch stays defended.
    const toAnchor = Math.hypot(boar.anchorX - boar.x, boar.anchorY - boar.y);
    if (toAnchor > 170) {
      boar.dirX = (boar.anchorX - boar.x) / toAnchor;
      boar.dirY = (boar.anchorY - boar.y) / toAnchor;
    }
    boar.x += boar.dirX * BOAR.wanderSpeed * dt;
    boar.y += boar.dirY * BOAR.wanderSpeed * dt;
    if (boar.dirX !== 0) boar.facing = boar.dirX > 0 ? 1 : -1;
    if (dist < BOAR.sightRange) {
      boar.mode = 'telegraph';
      boar.modeTimer = BOAR.telegraphTime;
    }
  } else if (boar.mode === 'telegraph') {
    boar.facing = dx > 0 ? 1 : -1;
    if (state.random() < 0.35) {
      addParticles(state, boar.x + boar.facing * 14, boar.y + 8, 1, '#c9b18a', 40);
    }
    if (boar.modeTimer <= 0) {
      boar.mode = 'charge';
      boar.modeTimer = BOAR.chargeTime;
      boar.chargeX = dx / dist;
      boar.chargeY = dy / dist;
    }
  } else if (boar.mode === 'charge') {
    boar.x += boar.chargeX * BOAR.chargeSpeed * dt;
    boar.y += boar.chargeY * BOAR.chargeSpeed * dt;
    if (boar.chargeX !== 0) boar.facing = boar.chargeX > 0 ? 1 : -1;
    if (state.random() < 0.5) addParticles(state, boar.x, boar.y + 10, 1, '#c9b18a', 30);
    if (dist < BOAR.radius + 16) {
      hurtPlayer(state, BOAR.chargeDamage, boar.x, boar.y);
      boar.mode = 'recover';
      boar.modeTimer = BOAR.recoverTime;
    } else if (boar.modeTimer <= 0) {
      boar.mode = 'recover';
      boar.modeTimer = BOAR.recoverTime;
    }
  } else if (boar.mode === 'recover') {
    if (boar.modeTimer <= 0) {
      boar.mode = 'root';
      boar.modeTimer = randomRange(state.random, 0.8, 2);
    }
  }
}

/**
 * A wolf hunts the player. Inside campfire light it slows to a wary circle at the
 * fire's edge; in the open dark it closes fast and bites. Walls block it like anyone.
 * The Alpha is bolder: it circles deep inside the light's edge and bites even a
 * player standing by the fire, so on the final night walls and a spear — not the
 * fire alone — are what keep you alive.
 */
export function updateWolf(state, wolf, dt) {
  const player = state.player;
  const alpha = wolf.kind === 'alpha';
  const stats = alpha ? ALPHA : WOLF;
  if (wolf.biteTimer > 0) wolf.biteTimer -= dt;
  const dx = player.x - wolf.x;
  const dy = player.y - wolf.y;
  const dist = Math.max(1, Math.hypot(dx, dy));
  const inLight = lightAtPoint(state, wolf.x, wolf.y) > 0.15;
  const playerInLight = lightAtPoint(state, player.x, player.y) > 0.15;
  let speed = stats.speed;
  let moveX = dx / dist;
  let moveY = dy / dist;
  if (playerInLight && dist < LIGHT.campfire + 60) {
    // Circle the fire's edge instead of charging into the light. The Alpha
    // presses much closer before the light turns it back.
    speed = stats.speed * (alpha ? 0.55 : 0.45);
    const tangent = wolf.circleDir;
    moveX = (-dy / dist) * tangent;
    moveY = (dx / dist) * tangent;
    if (dist < LIGHT.campfire - (alpha ? 95 : 30)) {
      moveX = -dx / dist;
      moveY = -dy / dist;
    }
  } else if (inLight) {
    speed = stats.speed * 0.6;
  }
  if (state.weather.raining) speed *= 0.92;
  wolf.x += moveX * speed * dt;
  wolf.y += moveY * speed * dt;
  if (moveX !== 0) wolf.facing = moveX > 0 ? 1 : -1;
  if (dist < stats.radius + 16 && wolf.biteTimer <= 0 && (alpha || !playerInLight)) {
    wolf.biteTimer = stats.biteCooldown;
    hurtPlayer(state, stats.biteDamage, wolf.x, wolf.y);
  }
}

/** At dawn the wolves — and the Alpha — slip away into the trees. */
export function dismissWolves(state) {
  state.creatures = state.creatures.filter((c) => c.kind !== 'wolf' && c.kind !== 'alpha');
}
