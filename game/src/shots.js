// The screenshot scenes behind ?shot=start|play|night|end. Each one builds a real
// game state from the seed — a campfire really built, an inventory really gathered,
// wolves really circling the light — then steps the simulation a few seconds so the
// frame is alive (flames flicker, wolves move) yet identical on every load.
import { STEP, WORLD } from './config.js';
import { NODE_MUSHROOM, createWorld, updateWorld, addDustPuff, addEmber, addParticles, addPopup } from './world.js';
import { updateCreatures, createWolf, createAlphaWolf, createBoar, createRabbit } from './creatures.js';
import { updateWeather } from './weather.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_WIN } from './hud.js';

/** Give the staged player a believable mid-game inventory. */
function stockInventory(state) {
  const inventory = state.player.inventory;
  inventory.wood = 14;
  inventory.stone = 8;
  inventory.fiber = 5;
  inventory.berry = 4;
  inventory.mushroom = 3;
  inventory.rawMeat = 2;
  inventory.cookedMeat = 3;
  inventory.rawFish = 2;
  inventory.cookedFish = 2;
  inventory.driedMeat = 2;
  inventory.bandage = 2;
  inventory.hasTorch = true;
  inventory.hasAxe = true;
  inventory.hasSpear = true;
  inventory.hasLantern = true;
  inventory.hasRod = true;
}

/** Build a campfire, walls, a spike trap and a drying rack beside the player. */
function buildCamp(state) {
  const player = state.player;
  state.structures.push({ kind: 'campfire', x: player.x + 40, y: player.y + 30, hp: 999, flame: 2.5 });
  state.structures.push({ kind: 'wall', x: player.x - 60, y: player.y + 44, hp: 60, flame: 0 });
  state.structures.push({ kind: 'wall', x: player.x - 14, y: player.y + 52, hp: 60, flame: 0 });
  state.structures.push({ kind: 'trap', x: player.x + 108, y: player.y + 62, hp: 3, flame: 0, cooldown: 0 });
  state.structures.push({ kind: 'rack', x: player.x - 104, y: player.y - 48, hp: 999, flame: 0, dryTimer: 0 });
}

/** Step the world without player input, so staged scenes breathe. */
function settle(state, seconds) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    updateWorld(state, STEP);
    updateCreatures(state, STEP);
    updateWeather(state.weather, state.random, STEP, 1280, 720);
  }
}

/**
 * Set up the named scene and return the state plus the screen to draw.
 * start: a settled camp in late afternoon, wolves at the tree line and a boar
 * pawing the ground for a charge — all three threats on the cover.
 * play: gathering at dusk in the rain — the weather trade-off on screen.
 * night: deep night on day seven, wolves and the Alpha at the campfire light.
 * end: the victory screen after seven dawns.
 */
export function stageShot(name, random) {
  const state = createWorld(random);
  // Only staged boars appear in shots: a wandering one could charge mid-settle.
  state.creatures = state.creatures.filter((c) => c.kind !== 'boar');
  const player = state.player;
  player.x = WORLD.width / 2;
  player.y = WORLD.height / 2;
  if (name === 'play') {
    state.clock.time = 0.56;
    state.clock.day = 2;
    state.weather.raining = true;
    state.weather.untilChange = 30;
    stockInventory(state);
    const tree = state.nodes.find((n) => n.kind === 'tree');
    if (tree) {
      tree.x = player.x + 52;
      tree.y = player.y - 6;
      tree.hp = 6;
      tree.shake = 0.8;
    }
    player.swing = 0.65;
    player.facing = Math.atan2(52, 6);
    const rabbit = createRabbit(random, state);
    rabbit.x = player.x + 150;
    rabbit.y = player.y + 60;
    rabbit.dirX = 1;
    rabbit.dirY = 0.4;
    state.creatures.push(rabbit);
    const boar = createBoar(random, state);
    boar.x = player.x + 235;
    boar.y = player.y + 175;
    boar.anchorX = boar.x;
    boar.anchorY = boar.y;
    boar.mode = 'root';
    boar.modeTimer = 9;
    state.creatures.push(boar);
    const shrooms = state.nodes.filter((n) => n.kind === NODE_MUSHROOM);
    if (shrooms[0]) { shrooms[0].x = player.x + 125; shrooms[0].y = player.y + 95; shrooms[0].caps = 2; }
    if (shrooms[1]) { shrooms[1].x = player.x - 105; shrooms[1].y = player.y + 130; shrooms[1].caps = 2; }
    settle(state, 1.15);
    addPopup(state, player.x + 52, player.y - 40, '+2 Wood', '#ffd98a');
    if (tree) addParticles(state, tree.x, tree.y - 10, 12, '#9a6b3f', 95);
    addDustPuff(state, player.x - 6, player.y + 12);
    addDustPuff(state, player.x + 8, player.y + 14);
    addDustPuff(state, player.x - 16, player.y + 10);
    for (let i = 0; i < 4; i += 1) updateWorld(state, STEP);
    return { state, screen: SCREEN_PLAY };
  }
  if (name === 'night') {
    // The final night: wolves at the light's edge and the Alpha pressing closer.
    state.clock.time = 0.78;
    state.clock.day = 7;
    stockInventory(state);
    buildCamp(state);
    player.health = 82;
    player.hunger = 58;
    for (let i = 0; i < 2; i += 1) {
      const wolf = createWolf(random, state);
      const angle = -0.7 + i * 0.75;
      wolf.x = player.x + Math.cos(angle) * 200;
      wolf.y = player.y + Math.sin(angle) * 150;
      state.creatures.push(wolf);
    }
    const alpha = createAlphaWolf(random, state);
    alpha.x = player.x + Math.cos(0.85) * 175;
    alpha.y = player.y + Math.sin(0.85) * 175;
    state.creatures.push(alpha);
    settle(state, 1.4);
    for (let i = 0; i < 10; i += 1) {
      addEmber(state, player.x + 40 + (random() - 0.5) * 10, player.y + 22 - i * 6);
    }
    return { state, screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    state.clock.day = 7;
    state.clock.time = 0.1;
    state.won = true;
    state.gathered = 212;
    state.wolvesSlain = 9;
    state.score = 7 * 100 + 212 + 9 * 40 + 150 + 60;
    stockInventory(state);
    buildCamp(state);
    settle(state, 1);
    return { state, screen: SCREEN_WIN };
  }
  // start: the cover — a settled camp, full HUD, a threat at the tree line.
  state.clock.time = 0.46;
  state.clock.day = 2;
  stockInventory(state);
  buildCamp(state);
  player.health = 92;
  player.hunger = 74;
  const wolf = createWolf(random, state);
  wolf.x = player.x + 235;
  wolf.y = player.y - 85;
  state.creatures.push(wolf);
  const secondWolf = createWolf(random, state);
  secondWolf.x = player.x + 290;
  secondWolf.y = player.y + 165;
  state.creatures.push(secondWolf);
  // The boar, pawing the ground for a charge at the camp's edge — held in its
  // telegraph so the cover shows the third threat mid-threat, not mid-hit.
  const boar = createBoar(random, state);
  boar.x = player.x + 172;
  boar.y = player.y + 112;
  boar.anchorX = boar.x;
  boar.anchorY = boar.y;
  boar.mode = 'telegraph';
  boar.modeTimer = 4;
  boar.facing = -1;
  state.creatures.push(boar);
  const shroom = state.nodes.find((n) => n.kind === NODE_MUSHROOM);
  if (shroom) { shroom.x = player.x - 150; shroom.y = player.y - 70; shroom.caps = 2; }
  const rabbit = createRabbit(random, state);
  rabbit.x = player.x - 180;
  rabbit.y = player.y + 90;
  state.creatures.push(rabbit);
  settle(state, 1.5);
  for (let i = 0; i < 8; i += 1) {
    addEmber(state, player.x + 40 + (random() - 0.5) * 10, player.y + 22 - i * 6);
  }
  return { state, screen: SCREEN_PLAY };
}

export { SCREEN_OVER };
