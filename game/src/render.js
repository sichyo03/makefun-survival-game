// Rendering the world: the pre-painted meadow, the pond, trees and rocks, the player
// and creatures drawn as little canvas figures, campfire flames, and the darkness of
// night with light cut out around every flame. The camera follows the player and is
// clamped to the world, so danger walks into view before it reaches you.
import { LIGHT, VIEW, WORLD } from './config.js';
import { NODE_BUSH, NODE_ROCK, NODE_TREE } from './world.js';
import { darknessAt, skyTintAt } from './daynight.js';
import { createRandom } from './random.js';

/** Camera position (top-left of the view) centred on the player, clamped to the world. */
export function cameraFor(state) {
  const player = state.player;
  return {
    x: Math.max(0, Math.min(WORLD.width - VIEW.width, player.x - VIEW.width / 2)),
    y: Math.max(0, Math.min(WORLD.height - VIEW.height, player.y - VIEW.height / 2)),
  };
}

/** Paint the whole meadow once onto an offscreen canvas: grass, dirt, flowers, pond. */
export function paintGround(state) {
  const ground = document.createElement('canvas');
  ground.width = WORLD.width;
  ground.height = WORLD.height;
  const ctx = ground.getContext('2d');
  const random = createRandom(777);
  ctx.fillStyle = '#5d8a3c';
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  for (let i = 0; i < 900; i += 1) {
    const x = random() * WORLD.width;
    const y = random() * WORLD.height;
    const shade = random();
    ctx.fillStyle = shade < 0.5 ? '#649344' : '#567f38';
    ctx.beginPath();
    ctx.ellipse(x, y, 20 + random() * 60, 12 + random() * 34, random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 90; i += 1) {
    const x = random() * WORLD.width;
    const y = random() * WORLD.height;
    ctx.fillStyle = '#7a5c38';
    ctx.beginPath();
    ctx.ellipse(x, y, 14 + random() * 26, 8 + random() * 16, random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 420; i += 1) {
    const x = random() * WORLD.width;
    const y = random() * WORLD.height;
    ctx.fillStyle = ['#e8e6a0', '#f2f2f2', '#e8a0c0'][Math.floor(random() * 3)];
    ctx.fillRect(x, y, 3, 3);
  }
  for (let i = 0; i < 1400; i += 1) {
    const x = random() * WORLD.width;
    const y = random() * WORLD.height;
    ctx.strokeStyle = '#4e7731';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (random() * 4 - 2), y - 5 - random() * 4);
    ctx.stroke();
  }
  const pond = state.pond;
  ctx.fillStyle = '#c9b078';
  ctx.beginPath();
  ctx.ellipse(pond.x, pond.y, pond.rx + 16, pond.ry + 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f7fbf';
  ctx.beginPath();
  ctx.ellipse(pond.x, pond.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5796d4';
  ctx.beginPath();
  ctx.ellipse(pond.x - 30, pond.y - 22, pond.rx * 0.55, pond.ry * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 8; i += 1) {
    ctx.beginPath();
    ctx.ellipse(pond.x + (random() - 0.5) * pond.rx, pond.y + (random() - 0.5) * pond.ry, 14 + random() * 18, 4 + random() * 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  return ground;
}

/** Draw the visible slice of the world: ground, then everything sorted by depth. */
export function drawWorld(ctx, state, ground, camera, timeNow) {
  ctx.drawImage(ground, camera.x, camera.y, VIEW.width, VIEW.height, 0, 0, VIEW.width, VIEW.height);
  const drawables = [];
  for (const node of state.nodes) drawables.push({ y: node.y, draw: () => drawNode(ctx, node, camera, timeNow) });
  for (const structure of state.structures) drawables.push({ y: structure.y, draw: () => drawStructure(ctx, structure, camera, timeNow) });
  for (const creature of state.creatures) drawables.push({ y: creature.y, draw: () => drawCreature(ctx, creature, camera, timeNow) });
  drawables.push({ y: state.player.y, draw: () => drawPlayer(ctx, state, camera, timeNow) });
  drawables.sort((a, b) => a.y - b.y);
  for (const item of drawables) item.draw();
  drawParticles(ctx, state, camera);
  drawPopups(ctx, state, camera);
}

/** One gather node: a pine tree, a grey rock, or a berry bush with its berries. */
export function drawNode(ctx, node, camera, timeNow) {
  const x = node.x - camera.x;
  const y = node.y - camera.y;
  if (x < -80 || y < -120 || x > VIEW.width + 80 || y > VIEW.height + 80) return;
  const shake = node.shake > 0 ? Math.sin(timeNow * 40) * node.shake * 2 : 0;
  ctx.save();
  ctx.translate(x + shake, y);
  ctx.scale(node.size, node.size);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  if (node.kind === NODE_TREE) {
    const sway = Math.sin(timeNow * 0.9 + node.sway) * 1.6;
    ctx.fillStyle = '#6e4a26';
    ctx.fillRect(-4, -16, 8, 18);
    ctx.fillStyle = '#2f5d2a';
    ctx.beginPath();
    ctx.moveTo(sway, -66);
    ctx.lineTo(22, -26);
    ctx.lineTo(-22, -26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#386b31';
    ctx.beginPath();
    ctx.moveTo(sway, -52);
    ctx.lineTo(17, -20);
    ctx.lineTo(-17, -20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#437a39';
    ctx.beginPath();
    ctx.moveTo(sway, -40);
    ctx.lineTo(12, -14);
    ctx.lineTo(-12, -14);
    ctx.closePath();
    ctx.fill();
  } else if (node.kind === NODE_ROCK) {
    ctx.fillStyle = '#8d929c';
    ctx.beginPath();
    ctx.moveTo(-18, 2);
    ctx.lineTo(-12, -16);
    ctx.lineTo(2, -22);
    ctx.lineTo(16, -12);
    ctx.lineTo(19, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a7adb8';
    ctx.beginPath();
    ctx.moveTo(-12, -16);
    ctx.lineTo(2, -22);
    ctx.lineTo(8, -8);
    ctx.lineTo(-4, -4);
    ctx.closePath();
    ctx.fill();
  } else if (node.kind === NODE_BUSH) {
    ctx.fillStyle = '#3d6b2f';
    ctx.beginPath();
    ctx.ellipse(0, -8, 20, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4c7f3a';
    ctx.beginPath();
    ctx.ellipse(-6, -12, 12, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d6455e';
    for (let i = 0; i < node.berries; i += 1) {
      const bx = [-10, 2, 11][i];
      const by = [-10, -15, -7][i];
      ctx.beginPath();
      ctx.arc(bx, by, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (node.hp < node.maxHp && node.kind !== NODE_BUSH) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(-14, -34, 28, 4);
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(-14, -34, 28 * (node.hp / node.maxHp), 4);
  }
  ctx.restore();
}

/** A built thing: a campfire with dancing flames, or a wooden wall of logs. */
export function drawStructure(ctx, structure, camera, timeNow) {
  const x = structure.x - camera.x;
  const y = structure.y - camera.y;
  if (x < -90 || y < -90 || x > VIEW.width + 90 || y > VIEW.height + 90) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 24, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  if (structure.kind === 'wall') {
    ctx.fillStyle = '#7a5327';
    ctx.fillRect(-26, -22, 52, 26);
    ctx.fillStyle = '#96683a';
    ctx.fillRect(-26, -22, 52, 7);
    ctx.fillRect(-26, -8, 52, 5);
    ctx.fillStyle = '#5e3f1c';
    ctx.fillRect(-26, -22, 4, 26);
    ctx.fillRect(22, -22, 4, 26);
    ctx.fillRect(-2, -22, 4, 26);
  } else {
    ctx.fillStyle = '#8d929c';
    for (let i = 0; i < 7; i += 1) {
      const angle = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * 17, Math.sin(angle) * 8 + 2, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6e4a26';
    ctx.save();
    ctx.rotate(0.5);
    ctx.fillRect(-13, -2, 26, 5);
    ctx.restore();
    ctx.save();
    ctx.rotate(-0.4);
    ctx.fillRect(-13, -2, 26, 5);
    ctx.restore();
    const flicker = 1 + Math.sin(structure.flame * 2.1) * 0.12 + Math.sin(structure.flame * 5.3) * 0.07;
    ctx.fillStyle = '#e86a17';
    ctx.beginPath();
    ctx.ellipse(0, -8, 9 * flicker, 15 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.ellipse(0, -6, 6 * flicker, 10 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.ellipse(0, -4, 3 * flicker, 6 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  void timeNow;
}

/** The player: a little hooded wanderer with a backpack, swinging when gathering. */
export function drawPlayer(ctx, state, camera, timeNow) {
  const player = state.player;
  const x = player.x - camera.x;
  const y = player.y - camera.y;
  const bob = Math.abs(Math.sin(player.walkPhase)) * 2.4;
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 14 + bob, 13, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  const flash = player.hurtFlash > 0;
  ctx.fillStyle = flash ? '#e86a5e' : '#7a4a8c';
  ctx.beginPath();
  ctx.moveTo(-9, 12);
  ctx.lineTo(-7, -4);
  ctx.lineTo(7, -4);
  ctx.lineTo(9, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = flash ? '#f2a49c' : '#f0c8a0';
  ctx.beginPath();
  ctx.arc(0, -10, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = flash ? '#e86a5e' : '#5d376e';
  ctx.beginPath();
  ctx.arc(0, -12, 8, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-8, -13, 16, 3);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(-11, -2, 5, 9);
  const swingAngle = player.swing > 0 ? Math.sin((1 - player.swing) * Math.PI) * 1.5 : 0.25;
  ctx.save();
  ctx.translate(8, -2);
  ctx.rotate(swingAngle);
  ctx.strokeStyle = '#6e4a26';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -13);
  ctx.stroke();
  if (player.inventory.hasSpear) {
    ctx.strokeStyle = '#cfd6de';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(0, -21);
    ctx.stroke();
  } else if (player.inventory.hasAxe) {
    ctx.fillStyle = '#9aa1ab';
    ctx.fillRect(-1, -16, 8, 6);
  }
  ctx.restore();
  if (player.inventory.hasTorch) {
    ctx.save();
    ctx.translate(-9, 0);
    const flicker = 1 + Math.sin(timeNow * 9) * 0.15;
    ctx.strokeStyle = '#6e4a26';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(0, -8);
    ctx.stroke();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.ellipse(0, -11, 4 * flicker, 6 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** A creature: a hopping white rabbit, or a grey wolf with glowing eyes. */
export function drawCreature(ctx, creature, camera, timeNow) {
  const x = creature.x - camera.x;
  const y = creature.y - camera.y;
  if (x < -70 || y < -70 || x > VIEW.width + 70 || y > VIEW.height + 70) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(creature.facing || 1, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 8, 13, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const flash = creature.hurtFlash > 0;
  if (creature.kind === 'rabbit') {
    const hop = Math.max(0, Math.sin(creature.hopPhase)) * 5;
    ctx.translate(0, -hop);
    ctx.fillStyle = flash ? '#f2a49c' : '#ece7dc';
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(9, -4, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(6, -16, 3, 9);
    ctx.fillRect(10, -15, 3, 8);
    ctx.fillStyle = '#2b2b2b';
    ctx.beginPath();
    ctx.arc(11, -5, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-11, -1, 3.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.scale(1.5, 1.5);
    ctx.fillStyle = flash ? '#c96a5e' : '#6e747e';
    ctx.beginPath();
    ctx.ellipse(0, -2, 17, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash ? '#d98a7e' : '#9aa1ab';
    ctx.beginPath();
    ctx.ellipse(1, 1, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash ? '#c96a5e' : '#6e747e';
    ctx.beginPath();
    ctx.arc(15, -7, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#565c66';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-16, -4);
    ctx.quadraticCurveTo(-23, -8, -21, -14);
    ctx.stroke();
    ctx.fillStyle = flash ? '#c96a5e' : '#565c66';
    ctx.beginPath();
    ctx.moveTo(10, -13);
    ctx.lineTo(13, -19);
    ctx.lineTo(15, -13);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(17, -13);
    ctx.lineTo(20, -19);
    ctx.lineTo(22, -13);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-14, -14, 4, 10);
    ctx.fillStyle = 'rgba(255, 210, 62, 0.35)';
    ctx.beginPath();
    ctx.arc(18, -8, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.arc(18, -8, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(21, -5, 4, 3);
    const legSwing = Math.sin(timeNow * 10 + creature.x) * 3;
    ctx.strokeStyle = '#565c66';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, 6);
    ctx.lineTo(-10 + legSwing, 12);
    ctx.moveTo(10, 6);
    ctx.lineTo(10 - legSwing, 12);
    ctx.stroke();
  }
  ctx.restore();
  if (creature.hp < creature.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x - 13, y - 26, 26, 4);
    ctx.fillStyle = creature.kind === 'wolf' ? '#e86a5e' : '#ffd98a';
    ctx.fillRect(x - 13, y - 26, 26 * Math.max(0, creature.hp / creature.maxHp), 4);
  }
}

/** Small flying chips and sparks. */
export function drawParticles(ctx, state, camera) {
  for (const particle of state.particles) {
    ctx.globalAlpha = 1 - particle.age / particle.life;
    ctx.fillStyle = particle.colour;
    ctx.fillRect(particle.x - camera.x, particle.y - camera.y, particle.size, particle.size);
  }
  ctx.globalAlpha = 1;
}

/** Floating "+2 Wood" style popups that rise and fade. */
export function drawPopups(ctx, state, camera) {
  ctx.save();
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  for (const popup of state.popups) {
    const alpha = 1 - popup.age / 1.4;
    ctx.globalAlpha = alpha;
    const x = popup.x - camera.x;
    const y = popup.y - camera.y - popup.age * 26;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillText(popup.text, x + 1, y + 1);
    ctx.fillStyle = popup.colour;
    ctx.fillText(popup.text, x, y);
  }
  ctx.restore();
}

/**
 * Night darkness: a tinted overlay with soft holes of light punched out around the
 * player, a carried torch, and every campfire. Drawn last over the world.
 */
export function drawDarkness(ctx, state, camera, overlay) {
  const darkness = darknessAt(state.clock.time);
  if (darkness <= 0.01) return;
  const octx = overlay.getContext('2d');
  const [r, g, b] = skyTintAt(state.clock.time);
  octx.clearRect(0, 0, VIEW.width, VIEW.height);
  octx.globalCompositeOperation = 'source-over';
  octx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.82 * darkness})`;
  octx.fillRect(0, 0, VIEW.width, VIEW.height);
  octx.globalCompositeOperation = 'destination-out';
  function punchLight(worldX, worldY, radius, strength) {
    const x = worldX - camera.x;
    const y = worldY - camera.y;
    const gradient = octx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, `rgba(0,0,0,${strength})`);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    octx.fillStyle = gradient;
    octx.beginPath();
    octx.arc(x, y, radius, 0, Math.PI * 2);
    octx.fill();
  }
  const player = state.player;
  punchLight(player.x, player.y, LIGHT.player + (player.inventory.hasTorch ? LIGHT.torch : 0), 0.95);
  for (const structure of state.structures) {
    if (structure.kind === 'campfire') punchLight(structure.x, structure.y, LIGHT.campfire, 1);
  }
  ctx.drawImage(overlay, 0, 0);
  ctx.save();
  for (const structure of state.structures) {
    if (structure.kind !== 'campfire') continue;
    const x = structure.x - camera.x;
    const y = structure.y - camera.y;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, LIGHT.campfire);
    gradient.addColorStop(0, 'rgba(255, 170, 60, 0.20)');
    gradient.addColorStop(1, 'rgba(255, 170, 60, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, LIGHT.campfire, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  drawWolfEyeGlow(ctx, state, camera, darkness);
}

/**
 * Wolf eyes shine through the dark: a small amber glow at each wolf's head, drawn
 * after the darkness overlay so the threat stays readable even outside the light.
 */
export function drawWolfEyeGlow(ctx, state, camera, darkness) {
  if (darkness <= 0.25) return;
  ctx.save();
  for (const creature of state.creatures) {
    if (creature.kind !== 'wolf') continue;
    const facing = creature.facing || 1;
    const eyeX = creature.x - camera.x + 27 * facing;
    const eyeY = creature.y - camera.y - 12;
    if (eyeX < -40 || eyeY < -40 || eyeX > VIEW.width + 40 || eyeY > VIEW.height + 40) continue;
    const halo = ctx.createRadialGradient(eyeX, eyeY, 0, eyeX, eyeY, 13);
    halo.addColorStop(0, 'rgba(255, 210, 62, 0.55)');
    halo.addColorStop(1, 'rgba(255, 210, 62, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(eyeX - 7 * facing, eyeY + 1, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
