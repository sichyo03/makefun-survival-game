// Keyboard and mouse, turned into game actions. Movement keys are polled every frame;
// presses (gather, eat, craft, pause) are queued as action bits and consumed once.

export const ACTION_GATHER = 1;
export const ACTION_EAT_BERRY = 2;
export const ACTION_EAT_MEAT = 4;
export const ACTION_CRAFT_FIRE = 8;
export const ACTION_CRAFT_WALL = 16;
export const ACTION_CRAFT_TORCH = 32;
export const ACTION_CRAFT_AXE = 64;
export const ACTION_CRAFT_SPEAR = 128;
export const ACTION_CONFIRM = 256;
export const ACTION_PAUSE = 512;
export const ACTION_COOK = 1024;
export const ACTION_EAT_MUSHROOM = 2048;
export const ACTION_EAT_FISH = 4096;
export const ACTION_CRAFT_TRAP = 8192;
export const ACTION_CRAFT_LANTERN = 16384;
export const ACTION_CRAFT_BANDAGE = 32768;
export const ACTION_CRAFT_ROD = 65536;
export const ACTION_CRAFT_RACK = 131072;
export const ACTION_USE_BANDAGE = 262144;
export const ACTION_EAT_DRIED = 524288;

const KEY_ACTIONS = {
  KeyE: ACTION_GATHER,
  Space: ACTION_GATHER,
  Digit1: ACTION_EAT_BERRY,
  Digit2: ACTION_EAT_MEAT,
  Digit3: ACTION_COOK,
  Digit4: ACTION_CRAFT_FIRE,
  Digit5: ACTION_CRAFT_WALL,
  Digit6: ACTION_CRAFT_TORCH,
  Digit7: ACTION_CRAFT_AXE,
  Digit8: ACTION_CRAFT_SPEAR,
  Digit9: ACTION_EAT_MUSHROOM,
  Digit0: ACTION_EAT_FISH,
  KeyQ: ACTION_CRAFT_TRAP,
  KeyF: ACTION_CRAFT_LANTERN,
  KeyR: ACTION_CRAFT_BANDAGE,
  KeyT: ACTION_CRAFT_ROD,
  KeyG: ACTION_CRAFT_RACK,
  KeyB: ACTION_USE_BANDAGE,
  KeyC: ACTION_EAT_DRIED,
  Enter: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
};

/** Track held keys and mouse position on the canvas; queue one-shot actions. */
export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  const mouse = { x: 0, y: 0, down: false, clicked: false };

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    held.add(event.code);
    const action = KEY_ACTIONS[event.code];
    if (action) {
      queued |= action;
      if (event.code === 'Space') event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (event) => {
    mouse.down = true;
    mouse.clicked = true;
    queued |= ACTION_CONFIRM;
    event.preventDefault();
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });

  return {
    mouse,
    /** Movement vector from WASD / arrow keys, not normalised (the caller clamps it). */
    moveVector() {
      let x = 0;
      let y = 0;
      if (held.has('KeyA') || held.has('ArrowLeft')) x -= 1;
      if (held.has('KeyD') || held.has('ArrowRight')) x += 1;
      if (held.has('KeyW') || held.has('ArrowUp')) y -= 1;
      if (held.has('KeyS') || held.has('ArrowDown')) y += 1;
      return { x, y };
    },
    /** True while the gather key or mouse button is held down (swing repeatedly). */
    gatherHeld() {
      return held.has('KeyE') || held.has('Space') || mouse.down;
    },
    /** Take the queued one-shot actions, clearing them. */
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    /** True once per click; used by HUD buttons. */
    takeClick() {
      const clicked = mouse.clicked;
      mouse.clicked = false;
      return clicked;
    },
  };
}
