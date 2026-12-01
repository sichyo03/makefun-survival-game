// The world of Emberwild: a seeded forest of trees, rocks and berry bushes around a
// pond, the structures the player builds, and the shared game state every other module
// reads and writes. This module builds the world and advances its slow systems
// (bush regrowth, campfire flames, floating popups); creatures and the player live in
// their own modules.
import { FOREST, RAIN, WORLD } from './config.js';
import { createClock } from './daynight.js';
import { createWeather } from './weather.js';
import { createInventory } from './crafting.js';
import { createBoar, createRabbit } from './creatures.js';
import { randomChance, randomInt, randomRange } from './random.js';

export const NODE_TREE = 'tree';
export const NODE_ROCK = 'rock';
export const NODE_BUSH = 'bush';
export const NODE_MUSHROOM = 'mushroom';
export const NODE_FISH = 'fish';

/** Hit points of a gather node before it gives up its yield. */
export function nodeHealth(kind) {
  if (kind === NODE_TREE) return 12;
  if (kind === NODE_ROCK) return 14;
  if (kind === NODE_MUSHROOM) return 2;
  if (kind === NODE_FISH) return 1;
  return 3;
}

/** Build the whole game state from a seed: forest, pond, player, clock, weather. */
export function createWorld(random) {
  const state = {
    random,
    nodes: [],
    structures: [],
    creatures: [],
    popups: [],
    particles: [],
    clock: createClock(),
    weather: createWeather(random),
    score: 0,
    gathered: 0,
    wolvesSlain: 0,
    over: false,
    won: false,
    pond: { x: WORLD.width * 0.68, y: WORLD.height * 0.62, rx: 230, ry: 150 },
    player: {
      x: WORLD.width / 2,
      y: WORLD.height / 2,
      vx: 0,
      vy: 0,
      facing: 0,
      walkPhase: 0,
      swing: 0,
      gatherTimer: 0,
      hurtFlash: 0,
      dustTimer: 0,
      health: 100,
      hunger: 100,
      inventory: createInventory(),
    },
  };
  generateForest(state);
  for (let i = 0; i < FOREST.rabbits; i += 1) {
    state.creatures.push(createRabbit(random, state));
  }
  for (let i = 0; i < FOREST.boars; i += 1) {
    state.creatures.push(createBoar(random, state));
  }
  return state;
}

/** Scatter trees, rocks and berry bushes, keeping the spawn clearing and pond free. */
export function generateForest(state) {
  const random = state.random;
  const spawnX = WORLD.width / 2;
  const spawnY = WORLD.height / 2;
  function clearSpot(x, y) {
    if (Math.hypot(x - spawnX, y - spawnY) < 190) return false;
    const pond = state.pond;
    const inPond = ((x - pond.x) ** 2) / (pond.rx ** 2) + ((y - pond.y) ** 2) / (pond.ry ** 2) < 1.15;
    return !inPond;
  }
  function scatter(kind, count) {
    let placed = 0;
    let guard = 0;
    while (placed < count && guard < count * 40) {
      guard += 1;
      const x = randomRange(random, 70, WORLD.width - 70);
      const y = randomRange(random, 90, WORLD.height - 70);
      if (!clearSpot(x, y)) continue;
      state.nodes.push({
        kind, x, y,
        hp: nodeHealth(kind),
        maxHp: nodeHealth(kind),
        size: randomRange(random, 0.85, 1.2),
        sway: randomRange(random, 0, Math.PI * 2),
        berries: kind === NODE_BUSH ? 3 : 0,
        caps: kind === NODE_MUSHROOM ? 2 : 0,
        fish: kind === NODE_FISH ? 1 : 0,
        regrow: 0,
        shake: 0,
      });
      placed += 1;
    }
  }
  scatter(NODE_TREE, FOREST.trees);
  scatter(NODE_ROCK, FOREST.rocks);
  scatter(NODE_BUSH, FOREST.bushes);
  scatter(NODE_MUSHROOM, FOREST.mushrooms);
  // Fish spots live in the pond near its shore, where a gather swing from
  // the bank can reach them; the pond is a food source, not just scenery.
  const pond = state.pond;
  for (let i = 0; i < FOREST.fish; i += 1) {
    const angle = (i / FOREST.fish) * Math.PI * 2 + randomRange(random, -0.25, 0.25);
    const inset = randomRange(random, 0.62, 0.8);
    state.nodes.push({
      kind: NODE_FISH,
      x: pond.x + Math.cos(angle) * pond.rx * inset,
      y: pond.y + Math.sin(angle) * pond.ry * inset,
      hp: nodeHealth(NODE_FISH),
      maxHp: nodeHealth(NODE_FISH),
      size: randomRange(random, 0.9, 1.15),
      sway: randomRange(random, 0, Math.PI * 2),
      berries: 0,
      caps: 0,
      fish: 1,
      regrow: 0,
      shake: 0,
    });
  }
}

/** True when a point is inside the pond (nothing spawns or walks there). */
export function inPond(state, x, y) {
  const pond = state.pond;
  return ((x - pond.x) ** 2) / (pond.rx ** 2) + ((y - pond.y) ** 2) / (pond.ry ** 2) < 1;
}

/** Keep a moving body inside the world and out of the pond and solid structures. */
export function collideWithWorld(state, body, radius) {
  body.x = Math.max(radius, Math.min(WORLD.width - radius, body.x));
  body.y = Math.max(radius, Math.min(WORLD.height - radius, body.y));
  if (inPond(state, body.x, body.y)) {
    const pond = state.pond;
    const angle = Math.atan2(body.y - pond.y, body.x - pond.x);
    body.x = pond.x + Math.cos(angle) * (pond.rx + radius * 0.4);
    body.y = pond.y + Math.sin(angle) * (pond.ry + radius * 0.4);
  }
  for (const structure of state.structures) {
    if (structure.kind === 'trap') continue; // traps are stepped on, not walked around
    const reach = structure.kind === 'wall' ? 26 : 16;
    const dx = body.x - structure.x;
    const dy = body.y - structure.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.001 && dist < reach + radius) {
      body.x = structure.x + (dx / dist) * (reach + radius);
      body.y = structure.y + (dy / dist) * (reach + radius);
    }
  }
  for (const node of state.nodes) {
    if (node.kind === NODE_BUSH || node.kind === NODE_MUSHROOM || node.kind === NODE_FISH) continue;
    const dx = body.x - node.x;
    const dy = body.y - node.y;
    const dist = Math.hypot(dx, dy);
    const reach = 10 * node.size;
    if (dist > 0.001 && dist < reach + radius) {
      body.x = node.x + (dx / dist) * (reach + radius);
      body.y = node.y + (dy / dist) * (reach + radius);
    }
  }
}

/** A floating text popup over a world position ("+2 Wood", "Cooked meat ready"). */
export function addPopup(state, x, y, text, colour) {
  state.popups.push({ x, y, text, colour: colour || '#ffe9a8', age: 0 });
}

/** A burst of flying chips (wood chips, stone shards, leaves) big enough to read at a glance. */
export function addParticles(state, x, y, count, colour, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = state.random() * Math.PI * 2;
    const v = speed * (0.4 + state.random() * 0.9);
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 30,
      age: 0,
      life: 0.5 + state.random() * 0.5,
      colour,
      size: 3 + state.random() * 4,
    });
  }
}

/** A soft puff of dust kicked up at the player's feet while walking. */
export function addDustPuff(state, x, y) {
  state.particles.push({
    x: x + (state.random() - 0.5) * 10,
    y: y + (state.random() - 0.5) * 4,
    vx: (state.random() - 0.5) * 16,
    vy: -6 - state.random() * 10,
    age: 0,
    life: 0.5 + state.random() * 0.4,
    colour: '#c9b18a',
    size: 5 + state.random() * 4,
    soft: true,
    float: true,
  });
}

/** One glowing ember rising off a campfire flame. */
export function addEmber(state, x, y) {
  state.particles.push({
    x: x + (state.random() - 0.5) * 8,
    y,
    vx: (state.random() - 0.5) * 14,
    vy: -26 - state.random() * 22,
    age: 0,
    life: 0.8 + state.random() * 0.8,
    colour: state.random() < 0.5 ? '#ffb347' : '#ff8c42',
    size: 2.5 + state.random() * 2,
    soft: true,
    float: true,
    glow: true,
  });
}

/** Advance the slow world systems: bush regrowth, flames, popups, particles. */
export function updateWorld(state, dt) {
  const regrowRate = state.weather.raining ? RAIN.regrowMultiplier : 1;
  for (const node of state.nodes) {
    if (node.shake > 0) node.shake = Math.max(0, node.shake - dt * 4);
    if (node.kind === NODE_BUSH && node.berries < 3) {
      node.regrow += dt * regrowRate;
      if (node.regrow > 14) {
        node.regrow = 0;
        node.berries += 1;
      }
    }
    if (node.kind === NODE_MUSHROOM && node.caps < 2) {
      node.regrow += dt * regrowRate;
      if (node.regrow > 16) {
        node.regrow = 0;
        node.caps += 1;
      }
    }
    if (node.kind === NODE_FISH && node.fish < 1) {
      node.regrow += dt;
      if (node.regrow > (state.player.inventory.hasRod ? 12 : 20)) {
        node.regrow = 0;
        node.fish += 1;
      }
    }
  }
  for (const structure of state.structures) {
    if (structure.kind === 'campfire') {
      structure.flame += dt * 7;
      if (randomChance(state.random, 0.45)) {
        addEmber(state, structure.x, structure.y - 8);
      }
    }
    if (structure.kind === 'trap' && structure.cooldown > 0) {
      structure.cooldown = Math.max(0, structure.cooldown - dt);
    }
    if (structure.kind === 'rack') {
      // The drying rack preserves raw meat while you stay near it: slower than
      // cooking and a smaller meal, but it needs no fire and never spoils.
      const player = state.player;
      const near = Math.hypot(structure.x - player.x, structure.y - player.y) < 95;
      if (near && player.inventory.rawMeat > 0) {
        structure.dryTimer += dt;
        if (structure.dryTimer >= 6) {
          structure.dryTimer = 0;
          player.inventory.rawMeat -= 1;
          player.inventory.driedMeat += 1;
          addPopup(state, structure.x, structure.y - 30, 'Meat dried', '#e8c898');
          addParticles(state, structure.x, structure.y - 10, 4, '#e8c898', 40);
        }
      } else {
        structure.dryTimer = 0;
      }
    }
  }
  for (const popup of state.popups) popup.age += dt;
  state.popups = state.popups.filter((popup) => popup.age < 1.4);
  for (const particle of state.particles) {
    particle.age += dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    if (particle.float) {
      particle.vy -= 26 * dt;
      particle.vx *= 1 - dt * 1.6;
    } else {
      particle.vy += 160 * dt;
    }
  }
  state.particles = state.particles.filter((particle) => particle.age < particle.life);
}

/** Respawn a felled tree or mined rock somewhere fresh, so the forest never empties. */
export function respawnNode(state, node) {
  node.hp = node.maxHp;
  node.berries = node.kind === NODE_BUSH ? 3 : 0;
  node.caps = node.kind === NODE_MUSHROOM ? 2 : 0;
  node.fish = node.kind === NODE_FISH ? 1 : 0;
  node.x = randomRange(state.random, 70, WORLD.width - 70);
  node.y = randomRange(state.random, 90, WORLD.height - 70);
  if (inPond(state, node.x, node.y)) node.y -= state.pond.ry + 40;
}

/** How many of one item kind the player holds, for score and HUD text. */
export function countItem(state, item) {
  return state.player.inventory[item] || 0;
}

export { randomInt };
