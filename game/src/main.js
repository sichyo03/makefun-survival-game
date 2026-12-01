// Boot and the one loop of Emberwild. Input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves between
// five screens: title, play, paused, game over and victory.
//
// ?seed=N fixes the forest. ?shot=start|play|night|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady.
import { DAYS_TO_SURVIVE, FOREST, SCORE, STEP, VIEW } from './config.js';
import { createRandom } from './random.js';
import { createWorld, updateWorld, addPopup } from './world.js';
import { movePlayer, updateVitals, swingGather } from './player.js';
import { updateCreatures, createWolf, createAlphaWolf, wolvesForNight, alphaForNight, dismissWolves, ensureBoars } from './creatures.js';
import { advanceClock, isNight } from './daynight.js';
import { updateWeather, drawRain } from './weather.js';
import {
  RECIPES, craftRecipe, eatBerry, eatCookedFish, eatCookedMeat, eatDriedMeat, eatMushroom, useBandage, cookFishAtCampfire, cookMeatAtCampfire,
} from './crafting.js';
import {
  ACTION_CONFIRM, ACTION_COOK, ACTION_CRAFT_AXE, ACTION_CRAFT_BANDAGE, ACTION_CRAFT_FIRE, ACTION_CRAFT_LANTERN,
  ACTION_CRAFT_RACK, ACTION_CRAFT_ROD, ACTION_CRAFT_SPEAR, ACTION_CRAFT_TORCH, ACTION_CRAFT_TRAP, ACTION_CRAFT_WALL,
  ACTION_EAT_BERRY, ACTION_EAT_DRIED, ACTION_EAT_FISH, ACTION_EAT_MEAT, ACTION_EAT_MUSHROOM,
  ACTION_GATHER, ACTION_PAUSE, ACTION_USE_BANDAGE, createInput,
} from './input.js';
import { cameraFor, drawWorld, drawDarkness, drawHurtVignette, paintGround } from './render.js';
import {
  SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN,
  drawHud, drawTitleScreen, drawPausedScreen, drawEndScreen,
} from './hud.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;
const BEST_KEY = 'emberwild-best-days';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const overlay = document.createElement('canvas');
overlay.width = VIEW.width;
overlay.height = VIEW.height;

/** The best run (days survived) this browser remembers. */
function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best run then lasts this visit only.
  }
}

/** Paint one frame of a staged screenshot scene. */
function paintScene(state, ground, screen, best) {
  const camera = cameraFor(state);
  const timeNow = performance.now() / 1000;
  drawWorld(ctx, state, ground, camera, timeNow);
  drawDarkness(ctx, state, camera, overlay, timeNow);
  drawRain(ctx, state.weather);
  drawHurtVignette(ctx, state);
  if (screen === SCREEN_TITLE) drawTitleScreen(ctx, state, best);
  else if (screen === SCREEN_PAUSED) drawPausedScreen(ctx);
  else if (screen === SCREEN_OVER || screen === SCREEN_WIN) {
    drawHud(ctx, state);
    drawEndScreen(ctx, state, best);
  } else {
    drawHud(ctx, state);
  }
}

function runShot(name) {
  const scene = stageShot(name, createRandom(seed));
  const ground = paintGround(scene.state);
  let painted = 0;
  function paint() {
    paintScene(scene.state, ground, scene.screen, 3);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let state = createWorld(createRandom(seed));
  let ground = paintGround(state);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    state = createWorld(createRandom(Math.floor(Math.random() * 4294967296)));
    ground = paintGround(state);
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Day 1. Gather wood and stone, and build a campfire before dark.');
  }

  function endRun(won) {
    state.won = won;
    screen = won ? SCREEN_WIN : SCREEN_OVER;
    const days = won ? DAYS_TO_SURVIVE : Math.max(0, state.clock.day - 1);
    if (days > best) {
      best = days;
      saveBest(best);
    }
    announce(won ? 'You survived seven days in Emberwild.' : `Game over on day ${state.clock.day}.`);
  }

  function popupResult(text) {
    if (text) addPopup(state, state.player.x, state.player.y - 34, text, '#ffe9a8');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN)) {
      startGame();
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_EAT_BERRY) popupResult(eatBerry(state));
    if (actions & ACTION_EAT_MEAT) popupResult(eatCookedMeat(state));
    if (actions & ACTION_EAT_MUSHROOM) popupResult(eatMushroom(state));
    if (actions & ACTION_EAT_FISH) popupResult(eatCookedFish(state));
    if (actions & ACTION_EAT_DRIED) popupResult(eatDriedMeat(state));
    if (actions & ACTION_USE_BANDAGE) popupResult(useBandage(state));
    if (actions & ACTION_COOK) popupResult(cookMeatAtCampfire(state) || cookFishAtCampfire(state));
    const craftKeys = [
      [ACTION_CRAFT_FIRE, 'campfire'],
      [ACTION_CRAFT_WALL, 'wall'],
      [ACTION_CRAFT_TORCH, 'torch'],
      [ACTION_CRAFT_AXE, 'axe'],
      [ACTION_CRAFT_SPEAR, 'spear'],
      [ACTION_CRAFT_TRAP, 'trap'],
      [ACTION_CRAFT_LANTERN, 'lantern'],
      [ACTION_CRAFT_BANDAGE, 'bandage'],
      [ACTION_CRAFT_ROD, 'rod'],
      [ACTION_CRAFT_RACK, 'rack'],
    ];
    for (const [bit, id] of craftKeys) {
      if (actions & bit) {
        const recipe = RECIPES.find((r) => r.id === id);
        popupResult(craftRecipe(state, recipe));
      }
    }
    if (actions & ACTION_GATHER) swingGather(state);
  }

  /** One fixed simulation step of the living world. */
  function step() {
    movePlayer(state, input.moveVector(), STEP);
    if (input.gatherHeld()) swingGather(state);
    updateVitals(state, STEP);
    const clockEvent = advanceClock(state.clock, STEP);
    if (clockEvent === 'night' && !state.clock.nightSpawned) {
      state.clock.nightSpawned = true;
      const count = wolvesForNight(state.clock.day);
      for (let i = 0; i < count; i += 1) state.creatures.push(createWolf(state.random, state));
      if (alphaForNight(state.clock.day)) {
        state.creatures.push(createAlphaWolf(state.random, state));
        addPopup(state, state.player.x, state.player.y - 60, 'The Alpha hunts tonight!', '#ff5a3c');
        announce('The final night. The Alpha is hunting — the fire alone will not hold it.');
      } else {
        addPopup(state, state.player.x, state.player.y - 60, 'Night falls — wolves!', '#ff8a7a');
        announce('Night falls. Wolves are hunting.');
      }
    }
    if (clockEvent === 'dawn') {
      dismissWolves(state);
      ensureBoars(state, FOREST.boars);
      state.score += SCORE.perDay;
      if (state.clock.day > DAYS_TO_SURVIVE) {
        endRun(true);
        return;
      }
      addPopup(state, state.player.x, state.player.y - 60, `Day ${state.clock.day}`, '#ffd98a');
      announce(`Day ${state.clock.day}. The wolves have gone.`);
    }
    if (isNight(state.clock) && !state.clock.nightSpawned) {
      state.clock.nightSpawned = true;
      const count = wolvesForNight(state.clock.day);
      for (let i = 0; i < count; i += 1) state.creatures.push(createWolf(state.random, state));
      if (alphaForNight(state.clock.day)) state.creatures.push(createAlphaWolf(state.random, state));
    }
    updateWorld(state, STEP);
    updateCreatures(state, STEP);
    updateWeather(state.weather, state.random, STEP, VIEW.width, VIEW.height);
    if (state.over) endRun(false);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    paintScene(state, ground, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Emberwild. Press Enter or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
