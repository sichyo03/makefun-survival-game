// The heads-up display, drawn in the same carved-wood art as the world: health and
// hunger bars, the day counter with its sun-and-moon dial, the inventory strip, the
// crafting panel with costs, a minimap, and the title, pause and end screens.
import { DAYS_TO_SURVIVE, VIEW, WORLD } from './config.js';
import { RECIPES, alreadyOwns, canAfford } from './crafting.js';
import { phaseAt } from './daynight.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const WOOD_DARK = '#5e3f1c';
const WOOD = '#7a5327';
const WOOD_LIGHT = '#a67c44';
const PARCHMENT = '#f3e5c3';

/** A carved wooden panel with a lighter rim, the HUD's one building block. */
export function drawWoodPanel(ctx, x, y, width, height) {
  ctx.fillStyle = WOOD_DARK;
  ctx.fillRect(x - 3, y - 3, width + 6, height + 6);
  ctx.fillStyle = WOOD;
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = WOOD_LIGHT;
  ctx.fillRect(x, y, width, 3);
  ctx.fillRect(x, y, 3, height);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(x, y + height - 3, width, 3);
  ctx.fillRect(x + width - 3, y, 3, height);
}

/** One labelled bar (health red, hunger amber) with a notched wooden frame. */
export function drawVitalBar(ctx, x, y, width, label, value, colour) {
  ctx.fillStyle = PARCHMENT;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y + 4);
  const barX = x + 62;
  const barWidth = width - 62;
  ctx.fillStyle = '#2c1e0e';
  ctx.fillRect(barX, y - 8, barWidth, 13);
  ctx.fillStyle = colour;
  ctx.fillRect(barX + 2, y - 6, (barWidth - 4) * Math.max(0, Math.min(1, value / 100)), 9);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(barX + 2, y - 6, (barWidth - 4) * Math.max(0, Math.min(1, value / 100)), 3);
}

/** Health and hunger readouts, top-left, with the objective line under them. */
export function drawHealthAndHungerBars(ctx, state) {
  drawWoodPanel(ctx, 14, 12, 300, 86);
  drawVitalBar(ctx, 26, 36, 276, 'Health', state.player.health, '#d64541');
  drawVitalBar(ctx, 26, 62, 276, 'Hunger', state.player.hunger, '#e89b3c');
  ctx.fillStyle = PARCHMENT;
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`Survive ${DAYS_TO_SURVIVE} days — Day ${Math.min(state.clock.day, DAYS_TO_SURVIVE)} of ${DAYS_TO_SURVIVE}`, 26, 88);
  if (state.player.hunger <= 0) {
    ctx.fillStyle = '#ff8a7a';
    ctx.fillText('Starving! Eat berries (1) or cooked meat (2)', 26, 112);
  }
}

/** The day counter and sun-moon dial, top-centre: the sun arcs by day, the moon by night. */
export function drawDayDial(ctx, state) {
  const cx = VIEW.width / 2;
  const cy = 58;
  drawWoodPanel(ctx, cx - 136, 12, 272, 92);
  ctx.fillStyle = PARCHMENT;
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  const phase = phaseAt(state.clock.time);
  const phaseName = phase[0].toUpperCase() + phase.slice(1);
  ctx.fillText(`Day ${state.clock.day} — ${phaseName}`, cx, 34);
  ctx.strokeStyle = 'rgba(243,229,195,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy + 18, 40, Math.PI, 0);
  ctx.stroke();
  const t = state.clock.time;
  const daySpan = t < 0.64 ? t / 0.64 : 0;
  const nightSpan = t >= 0.64 ? (t - 0.64) / 0.36 : 0;
  const sunAngle = Math.PI - daySpan * Math.PI;
  const sunX = cx + Math.cos(sunAngle) * 40;
  const sunY = cy + 18 - Math.sin(sunAngle) * 40;
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 7, 0, Math.PI * 2);
  ctx.fill();
  if (t >= 0.64) {
    const moonAngle = Math.PI - nightSpan * Math.PI;
    const moonX = cx + Math.cos(moonAngle) * 40;
    const moonY = cy + 18 - Math.sin(moonAngle) * 40;
    ctx.fillStyle = '#dfe6f2';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = WOOD;
    ctx.beginPath();
    ctx.arc(moonX + 3, moonY - 2, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(243,229,195,0.85)';
  ctx.font = '11px Georgia, serif';
  ctx.fillText(state.weather.raining ? 'Rain — berries & mushrooms fast, hunger faster' : 'Clear skies', cx, 98);
  ctx.textAlign = 'left';
}

/** One inventory slot: a small wooden square, an icon, and the count. */
export function drawInventorySlot(ctx, x, y, icon, count, owned) {
  ctx.fillStyle = owned ? '#8a6134' : '#6e4a26';
  ctx.fillRect(x, y, 46, 46);
  ctx.strokeStyle = WOOD_DARK;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, 46, 46);
  icon(ctx, x + 23, y + 20);
  ctx.fillStyle = PARCHMENT;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(count), x + 23, y + 42);
  ctx.textAlign = 'left';
}

function iconWood(ctx, x, y) {
  ctx.fillStyle = '#9a6b3f';
  ctx.fillRect(x - 9, y - 4, 18, 7);
  ctx.fillStyle = '#c9a06a';
  ctx.beginPath();
  ctx.arc(x + 9, y, 3.5, 0, Math.PI * 2);
  ctx.fill();
}
function iconStone(ctx, x, y) {
  ctx.fillStyle = '#9aa1ab';
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 4);
  ctx.lineTo(x - 4, y - 6);
  ctx.lineTo(x + 5, y - 7);
  ctx.lineTo(x + 9, y + 4);
  ctx.closePath();
  ctx.fill();
}
function iconFiber(ctx, x, y) {
  ctx.strokeStyle = '#a8c686';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 6, y + 7);
  ctx.quadraticCurveTo(x, y - 9, x + 6, y + 7);
  ctx.stroke();
}
function iconBerry(ctx, x, y) {
  ctx.fillStyle = '#d6455e';
  ctx.beginPath();
  ctx.arc(x - 4, y + 2, 4.5, 0, Math.PI * 2);
  ctx.arc(x + 5, y + 3, 4, 0, Math.PI * 2);
  ctx.arc(x, y - 4, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4c7f3a';
  ctx.fillRect(x - 1, y - 10, 3, 5);
}
function iconRawMeat(ctx, x, y) {
  ctx.fillStyle = '#c45a6e';
  ctx.beginPath();
  ctx.ellipse(x, y, 9, 6, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ece7dc';
  ctx.fillRect(x + 6, y - 2, 6, 3);
}
function iconCookedMeat(ctx, x, y) {
  ctx.fillStyle = '#8a4a2b';
  ctx.beginPath();
  ctx.ellipse(x, y, 9, 6, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ece7dc';
  ctx.fillRect(x + 6, y - 2, 6, 3);
}
function iconMushroom(ctx, x, y) {
  ctx.fillStyle = '#ece0c3';
  ctx.fillRect(x - 3, y - 1, 6, 8);
  ctx.fillStyle = '#c93a3a';
  ctx.beginPath();
  ctx.arc(x, y - 1, 9, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f5efe0';
  ctx.beginPath();
  ctx.arc(x - 3, y - 5, 1.6, 0, Math.PI * 2);
  ctx.arc(x + 3, y - 6, 1.2, 0, Math.PI * 2);
  ctx.fill();
}
function iconRawFish(ctx, x, y) {
  ctx.fillStyle = '#9fc6d8';
  ctx.beginPath();
  ctx.ellipse(x, y, 9, 4.5, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7fb0c9';
  ctx.beginPath();
  ctx.moveTo(x - 8, y);
  ctx.lineTo(x - 13, y - 5);
  ctx.lineTo(x - 13, y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c3e4a';
  ctx.beginPath();
  ctx.arc(x + 5, y - 1, 1.3, 0, Math.PI * 2);
  ctx.fill();
}
function iconCookedFish(ctx, x, y) {
  ctx.fillStyle = '#d8a86a';
  ctx.beginPath();
  ctx.ellipse(x, y, 9, 4.5, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b9824a';
  ctx.beginPath();
  ctx.moveTo(x - 8, y);
  ctx.lineTo(x - 13, y - 5);
  ctx.lineTo(x - 13, y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,55,25,0.6)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x - 2, y - 3);
  ctx.lineTo(x - 1, y + 3);
  ctx.moveTo(x + 2, y - 3);
  ctx.lineTo(x + 3, y + 3);
  ctx.stroke();
}
function iconTorch(ctx, x, y) {
  ctx.strokeStyle = '#6e4a26';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y + 8);
  ctx.lineTo(x, y - 3);
  ctx.stroke();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.ellipse(x, y - 7, 4, 6, 0, 0, Math.PI * 2);
  ctx.fill();
}
function iconAxe(ctx, x, y) {
  ctx.strokeStyle = '#6e4a26';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 6, y + 8);
  ctx.lineTo(x + 5, y - 7);
  ctx.stroke();
  ctx.fillStyle = '#9aa1ab';
  ctx.fillRect(x + 1, y - 9, 8, 6);
}
function iconSpear(ctx, x, y) {
  ctx.strokeStyle = '#6e4a26';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 7, y + 8);
  ctx.lineTo(x + 6, y - 6);
  ctx.stroke();
  ctx.fillStyle = '#cfd6de';
  ctx.beginPath();
  ctx.moveTo(x + 6, y - 6);
  ctx.lineTo(x + 10, y - 10);
  ctx.lineTo(x + 4, y - 2);
  ctx.closePath();
  ctx.fill();
}
function iconDriedMeat(ctx, x, y) {
  ctx.fillStyle = '#a86a4a';
  ctx.beginPath();
  ctx.ellipse(x, y, 9, 5, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,40,20,0.7)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x - 5, y - 3);
  ctx.lineTo(x - 4, y + 3);
  ctx.moveTo(x, y - 4);
  ctx.lineTo(x + 1, y + 3);
  ctx.moveTo(x + 5, y - 3);
  ctx.lineTo(x + 6, y + 2);
  ctx.stroke();
}
function iconBandage(ctx, x, y) {
  ctx.fillStyle = '#f3e5c3';
  ctx.fillRect(x - 9, y - 4, 18, 8);
  ctx.fillStyle = '#d64541';
  ctx.fillRect(x - 1.5, y - 3, 3, 6);
  ctx.fillRect(x - 3, y - 1.5, 6, 3);
}
function iconLantern(ctx, x, y) {
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(x - 4, y - 6, 8, 11);
  ctx.strokeStyle = '#3a2c18';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(x - 4, y - 6, 8, 11);
  ctx.beginPath();
  ctx.arc(x, y - 8, 3.4, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#3a2c18';
  ctx.fillRect(x - 5, y - 8, 10, 2.5);
  ctx.fillRect(x - 5, y + 5, 10, 2.5);
}
function iconRod(ctx, x, y) {
  ctx.strokeStyle = '#8a6134';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x - 9, y + 8);
  ctx.lineTo(x + 8, y - 9);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240,240,230,0.8)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x + 8, y - 9);
  ctx.quadraticCurveTo(x + 11, y - 2, x + 9, y + 5);
  ctx.stroke();
  ctx.fillStyle = '#d64541';
  ctx.beginPath();
  ctx.arc(x + 9, y + 5, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

/** The inventory strip along the bottom-left: everything gathered, with counts. */
export function drawInventory(ctx, state) {
  const inventory = state.player.inventory;
  const items = [
    { icon: iconWood, count: inventory.wood, owned: false },
    { icon: iconStone, count: inventory.stone, owned: false },
    { icon: iconFiber, count: inventory.fiber, owned: false },
    { icon: iconBerry, count: inventory.berry, owned: false },
    { icon: iconRawMeat, count: inventory.rawMeat, owned: false },
    { icon: iconCookedMeat, count: inventory.cookedMeat, owned: false },
    { icon: iconMushroom, count: inventory.mushroom, owned: false },
    { icon: iconRawFish, count: inventory.rawFish, owned: false },
    { icon: iconCookedFish, count: inventory.cookedFish, owned: false },
    { icon: iconDriedMeat, count: inventory.driedMeat, owned: false },
    { icon: iconBandage, count: inventory.bandage, owned: false },
    { icon: iconTorch, count: inventory.hasTorch ? 1 : 0, owned: inventory.hasTorch },
    { icon: iconAxe, count: inventory.hasAxe ? 1 : 0, owned: inventory.hasAxe },
    { icon: iconSpear, count: inventory.hasSpear ? 1 : 0, owned: inventory.hasSpear },
    { icon: iconLantern, count: inventory.hasLantern ? 1 : 0, owned: inventory.hasLantern },
    { icon: iconRod, count: inventory.hasRod ? 1 : 0, owned: inventory.hasRod },
  ];
  const startX = 14;
  const startY = VIEW.height - 66;
  drawWoodPanel(ctx, startX - 6, startY - 6, items.length * 50 + 8, 58);
  items.forEach((item, index) => {
    drawInventorySlot(ctx, startX + index * 50, startY, item.icon, item.count, item.owned);
  });
  ctx.fillStyle = 'rgba(243,229,195,0.9)';
  ctx.font = '12px Georgia, serif';
  ctx.fillText('1 berry · 2 meat · 0 fish · 9 mushroom · C dried · B bandage · 3 cook at fire', startX, startY - 14);
}

/** The crafting panel, bottom-right: each recipe with its key, cost and state. */
export function drawCraftPanel(ctx, state) {
  const width = 252;
  const x = VIEW.width - width - 14;
  const y = VIEW.height - 66 - RECIPES.length * 30 - 30;
  drawWoodPanel(ctx, x, y, width, RECIPES.length * 30 + 38);
  ctx.fillStyle = PARCHMENT;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('Craft', x + 10, y + 20);
  RECIPES.forEach((recipe, index) => {
    const rowY = y + 30 + index * 30;
    const owned = alreadyOwns(state.player.inventory, recipe);
    const affordable = canAfford(state.player.inventory, recipe);
    ctx.fillStyle = owned ? 'rgba(168,198,134,0.25)' : affordable ? 'rgba(255,217,138,0.18)' : 'rgba(0,0,0,0.15)';
    ctx.fillRect(x + 6, rowY - 14, width - 12, 24);
    ctx.fillStyle = owned ? '#a8c686' : affordable ? PARCHMENT : 'rgba(243,229,195,0.55)';
    ctx.font = '13px Georgia, serif';
    const cost = Object.entries(recipe.cost).map(([item, n]) => `${n} ${item}`).join(' + ');
    ctx.fillText(`[${recipe.key}] ${recipe.name}`, x + 12, rowY + 2);
    ctx.font = '11px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(owned ? 'made' : cost, x + width - 12, rowY + 2);
    ctx.textAlign = 'left';
  });
}

/** A small map, top-right: the player, campfires, and wolves as red dots of danger. */
export function drawMinimap(ctx, state) {
  const width = 170;
  const height = 118;
  const x = VIEW.width - width - 14;
  const y = 12;
  drawWoodPanel(ctx, x, y, width, height);
  ctx.fillStyle = '#4c7038';
  ctx.fillRect(x + 5, y + 5, width - 10, height - 10);
  const sx = (width - 10) / WORLD.width;
  const sy = (height - 10) / WORLD.height;
  ctx.fillStyle = '#3f7fbf';
  ctx.beginPath();
  ctx.ellipse(x + 5 + state.pond.x * sx, y + 5 + state.pond.y * sy, state.pond.rx * sx, state.pond.ry * sy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  for (const structure of state.structures) {
    if (structure.kind !== 'campfire') continue;
    ctx.fillRect(x + 5 + structure.x * sx - 2, y + 5 + structure.y * sy - 2, 4, 4);
  }
  ctx.fillStyle = '#ff5a4e';
  for (const creature of state.creatures) {
    if (creature.kind !== 'wolf') continue;
    ctx.beginPath();
    ctx.arc(x + 5 + creature.x * sx, y + 5 + creature.y * sy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#e89b3c';
  for (const creature of state.creatures) {
    if (creature.kind !== 'boar') continue;
    ctx.beginPath();
    ctx.arc(x + 5 + creature.x * sx, y + 5 + creature.y * sy, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ff2e1f';
  for (const creature of state.creatures) {
    if (creature.kind !== 'alpha') continue;
    ctx.beginPath();
    ctx.arc(x + 5 + creature.x * sx, y + 5 + creature.y * sy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + 5 + state.player.x * sx, y + 5 + state.player.y * sy, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2c1e0e';
  ctx.stroke();
}

/** The whole in-game HUD. */
export function drawHud(ctx, state) {
  drawHealthAndHungerBars(ctx, state);
  drawDayDial(ctx, state);
  drawMinimap(ctx, state);
  drawInventory(ctx, state);
  drawCraftPanel(ctx, state);
  ctx.fillStyle = 'rgba(243,229,195,0.85)';
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD move · E / click gather & fight · P pause', VIEW.width / 2, VIEW.height - 12);
  ctx.textAlign = 'left';
}

/** A dark veil behind title and end screens. */
function drawVeil(ctx) {
  ctx.fillStyle = 'rgba(8, 10, 6, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

/** The title screen: the game's name, how to play, and the goal. */
export function drawTitleScreen(ctx, state, best) {
  drawVeil(ctx);
  const cx = VIEW.width / 2;
  drawWoodPanel(ctx, cx - 330, 120, 660, 420);
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBERWILD', cx, 210);
  ctx.fillStyle = PARCHMENT;
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Gather by day. Build a fire. Survive seven nights of wolves and boars.', cx, 248);
  ctx.font = '15px Georgia, serif';
  const lines = [
    'WASD or arrows — move        E or click — gather and fight',
    'Chop trees, mine rocks, pick berries and mushrooms, hunt rabbits, fish the pond.',
    'Craft [4] campfire [5] wall [6] torch [7] axe [8] spear [Q] trap [F] lantern.',
    'Craft [R] bandage [T] fishing rod [G] drying rack. Eat [1][2][9][0][C], cook [3], bandage [B].',
    'Wolves hunt at night; firelight holds them. Boars charge by day. Night seven: the Alpha.',
    'Rain: berries and mushrooms regrow fast, but hunger drains faster too.',
  ];
  lines.forEach((line, index) => ctx.fillText(line, cx, 296 + index * 26));
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Press Enter or click to begin', cx, 492);
  if (best > 0) {
    ctx.fillStyle = PARCHMENT;
    ctx.font = '14px Georgia, serif';
    ctx.fillText(`Best so far: survived ${best} day${best === 1 ? '' : 's'}`, cx, 522);
  }
  ctx.textAlign = 'left';
  void state;
}

/** The pause screen. */
export function drawPausedScreen(ctx) {
  drawVeil(ctx);
  ctx.fillStyle = PARCHMENT;
  ctx.font = 'bold 36px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Paused', VIEW.width / 2, VIEW.height / 2);
  ctx.font = '16px Georgia, serif';
  ctx.fillText('Press P to keep surviving', VIEW.width / 2, VIEW.height / 2 + 34);
  ctx.textAlign = 'left';
}

/** The end screen: victory after seven dawns, or the wilds' verdict, with the run's numbers. */
export function drawEndScreen(ctx, state, best) {
  drawVeil(ctx);
  const cx = VIEW.width / 2;
  drawWoodPanel(ctx, cx - 300, 150, 600, 380);
  ctx.textAlign = 'center';
  ctx.fillStyle = state.won ? '#ffd98a' : '#ff8a7a';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText(state.won ? 'YOU SURVIVED!' : 'THE WILDS TOOK YOU', cx, 228);
  ctx.fillStyle = PARCHMENT;
  ctx.font = '17px Georgia, serif';
  const daysSurvived = state.won ? DAYS_TO_SURVIVE : Math.max(0, state.clock.day - 1);
  ctx.fillText(state.won
    ? 'Seven dawns in Emberwild, and the fire still burns.'
    : `The night of day ${state.clock.day} was one too many.`, cx, 266);
  ctx.font = '16px Georgia, serif';
  const stats = [
    `Days survived: ${daysSurvived}`,
    `Things gathered: ${state.gathered}`,
    `Wolves slain: ${state.wolvesSlain}`,
    `Score: ${state.score}`,
    `Best run: ${best} day${best === 1 ? '' : 's'}`,
  ];
  stats.forEach((line, index) => ctx.fillText(line, cx, 316 + index * 28));
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText('Press Enter or click to try again', cx, 492);
  ctx.textAlign = 'left';
}
