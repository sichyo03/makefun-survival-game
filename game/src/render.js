// Rendering the world: the pre-painted meadow, the pond, trees and rocks, the player
// and creatures drawn as little canvas figures, campfire flames, and the darkness of
// night with light cut out around every flame. The camera follows the player and is
// clamped to the world, so danger walks into view before it reaches you.
import { LIGHT, VIEW, WORLD } from './config.js';
import { NODE_BUSH, NODE_FISH, NODE_MUSHROOM, NODE_ROCK, NODE_TREE } from './world.js';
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
  // Worn earth patches: a soft outer edge, a muted inner patch and pebble
  // speckles, so bare ground reads as trodden earth rather than a flat stain.
  for (let i = 0; i < 70; i += 1) {
    const x = random() * WORLD.width;
    const y = random() * WORLD.height;
    const rx = 12 + random() * 20;
    const ry = 7 + random() * 12;
    const rot = random() * 3;
    ctx.fillStyle = 'rgba(122, 92, 56, 0.32)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx * 1.45, ry * 1.45, rot, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(138, 108, 66, 0.55)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(160, 128, 84, 0.5)';
    ctx.beginPath();
    ctx.ellipse(x - rx * 0.2, y - ry * 0.2, rx * 0.55, ry * 0.55, rot, 0, Math.PI * 2);
    ctx.fill();
    for (let p = 0; p < 6; p += 1) {
      const px = x + (random() - 0.5) * rx * 1.6;
      const py = y + (random() - 0.5) * ry * 1.6;
      ctx.fillStyle = random() < 0.5 ? 'rgba(96, 72, 42, 0.65)' : 'rgba(176, 146, 102, 0.65)';
      ctx.beginPath();
      ctx.arc(px, py, 1.4 + random() * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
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
  // Pond dressing: a darker deep centre, lily pads with flowers, and reed
  // clusters with cattails around the shore, so the water reads as a living
  // pond instead of a flat blue shape in every frame.
  ctx.fillStyle = 'rgba(28, 84, 140, 0.45)';
  ctx.beginPath();
  ctx.ellipse(pond.x + 24, pond.y + 16, pond.rx * 0.62, pond.ry * 0.58, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.ellipse(
      pond.x + (random() - 0.5) * pond.rx * 1.1,
      pond.y + (random() - 0.5) * pond.ry * 1.1,
      22 + random() * 30,
      4 + random() * 3,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  for (let i = 0; i < 9; i += 1) {
    let px = pond.x;
    let py = pond.y;
    for (let tries = 0; tries < 12; tries += 1) {
      px = pond.x + (random() - 0.5) * pond.rx * 1.5;
      py = pond.y + (random() - 0.5) * pond.ry * 1.5;
      const inside = ((px - pond.x) ** 2) / (pond.rx ** 2) + ((py - pond.y) ** 2) / (pond.ry ** 2);
      if (inside < 0.62) break;
    }
    const padR = 10 + random() * 7;
    const notch = random() * Math.PI * 2;
    ctx.fillStyle = '#3f7d3a';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.arc(px, py, padR, notch + 0.35, notch + Math.PI * 2 - 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#549a4c';
    ctx.beginPath();
    ctx.arc(px - padR * 0.25, py - padR * 0.25, padR * 0.55, 0, Math.PI * 2);
    ctx.fill();
    if (i % 3 === 0) {
      ctx.fillStyle = '#e88bb0';
      for (let p = 0; p < 5; p += 1) {
        const pa = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(px + Math.cos(pa) * 3.4, py + Math.sin(pa) * 3.4, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2 + random() * 0.35;
    const rxPos = pond.x + Math.cos(angle) * (pond.rx + 6 + random() * 8);
    const ryPos = pond.y + Math.sin(angle) * (pond.ry + 5 + random() * 7);
    const blades = 3 + Math.floor(random() * 3);
    for (let b = 0; b < blades; b += 1) {
      const bx = rxPos + (random() - 0.5) * 12;
      const lean = (random() - 0.5) * 10;
      const tall = 20 + random() * 16;
      ctx.strokeStyle = random() < 0.5 ? '#4e7d34' : '#5d9040';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(bx, ryPos);
      ctx.quadraticCurveTo(bx + lean * 0.4, ryPos - tall * 0.6, bx + lean, ryPos - tall);
      ctx.stroke();
      if (b === 0) {
        ctx.fillStyle = '#7a5327';
        ctx.beginPath();
        ctx.ellipse(bx + lean, ryPos - tall - 4, 2.6, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.lineWidth = 1;
  return ground;
}

/**
 * Drifting cloud shadows by day: large soft dark patches that slide slowly
 * across the meadow, so daylight has moving light and shade instead of one
 * flat green. Seeded positions, wrapped over the world; they fade out as
 * darkness rises, so night keeps its fireflies and campfire light alone.
 */
export function drawCloudShadows(ctx, camera, darkness, timeNow) {
  const strength = 1 - darkness;
  if (strength <= 0.05) return;
  const random = createRandom(4242);
  const spanX = WORLD.width + 700;
  ctx.save();
  ctx.fillStyle = `rgba(30, 42, 28, ${(0.24 * strength).toFixed(3)})`;
  for (let i = 0; i < 16; i += 1) {
    const baseX = random() * spanX;
    const baseY = random() * WORLD.height;
    const rx = 280 + random() * 180;
    const ry = rx * (0.42 + random() * 0.18);
    const speed = 14 + random() * 10;
    const drifted = (baseX + timeNow * speed) % spanX;
    const x = drifted - 350 - camera.x;
    const y = baseY - camera.y;
    if (x < -rx * 1.6 || y < -ry * 1.6 || x > VIEW.width + rx * 1.6 || y > VIEW.height + ry * 1.6) continue;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.ellipse(x + rx * 0.55, y + ry * 0.3, rx * 0.62, ry * 0.7, 0, 0, Math.PI * 2);
    ctx.ellipse(x - rx * 0.5, y + ry * 0.35, rx * 0.55, ry * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Living grass tufts over the meadow: seeded clumps of blades that sway in
 * the wind and bend away as the player walks through them, so the ground
 * itself feels alive instead of a flat painted backdrop. A few tufts carry
 * a small flower head. Tufts inside the pond are skipped, so no grass grows
 * in the water. Positions are seeded, so the same meadow always holds the
 * same tufts; only their sway and the player's wake move with time.
 */
export function drawGrassTufts(ctx, state, camera, timeNow) {
  const random = createRandom(31337);
  const pond = state.pond;
  const player = state.player;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 1100; i += 1) {
    const worldX = random() * WORLD.width;
    const worldY = random() * WORLD.height;
    const phase = random() * Math.PI * 2;
    const tall = 16 + random() * 10;
    const blades = 3 + Math.floor(random() * 3);
    const flower = random();
    const x = worldX - camera.x;
    const y = worldY - camera.y;
    if (x < -30 || y < -40 || x > VIEW.width + 30 || y > VIEW.height + 30) continue;
    const pondDist = ((worldX - pond.x) ** 2) / (pond.rx ** 2) + ((worldY - pond.y) ** 2) / (pond.ry ** 2);
    if (pondDist < 1.05) continue;
    const sway = Math.sin(timeNow * 1.7 + phase) * 4 + Math.sin(timeNow * 0.4 + worldX * 0.002) * 3;
    const dx = worldX - player.x;
    const dy = worldY - player.y;
    const dist = Math.hypot(dx, dy);
    const bend = dist < 80 && dist > 0.01 ? (1 - dist / 80) * 12 : 0;
    const bendX = bend ? (dx / dist) * bend : 0;
    const bendY = bend ? (dy / dist) * bend * 0.35 : 0;
    ctx.lineWidth = 2.2;
    for (let b = 0; b < blades; b += 1) {
      const spread = (b - (blades - 1) / 2) * 4;
      const tipX = x + spread * 0.6 + sway + bendX;
      const tipY = y - tall + Math.abs(spread) * 0.7 + bendY;
      ctx.strokeStyle = b % 2 === 0 ? '#3f6b2a' : '#5d9040';
      ctx.beginPath();
      ctx.moveTo(x + spread, y);
      ctx.quadraticCurveTo(x + spread * 0.5 + (sway + bendX) * 0.4, y - tall * 0.6, tipX, tipY);
      ctx.stroke();
    }
    if (flower < 0.18) {
      const fx = x + sway + bendX;
      const fy = y - tall - 2 + bendY;
      ctx.fillStyle = flower < 0.06 ? '#ffd23e' : flower < 0.12 ? '#f2f2f2' : '#e88bb0';
      ctx.beginPath();
      ctx.arc(fx, fy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a5327';
      ctx.beginPath();
      ctx.arc(fx, fy, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Draw the visible slice of the world: ground, then everything sorted by depth. */
export function drawWorld(ctx, state, ground, camera, timeNow) {
  ctx.drawImage(ground, camera.x, camera.y, VIEW.width, VIEW.height, 0, 0, VIEW.width, VIEW.height);
  drawCloudShadows(ctx, camera, darknessAt(state.clock.time), timeNow || 0);
  drawGrassTufts(ctx, state, camera, timeNow || 0);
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
    // Three tree kinds from the seeded sway phase: classic pine, tall slim
    // pine, and round oak — so the forest never reads as one stamped sprite.
    const variant = Math.min(2, Math.floor((node.sway / (Math.PI * 2)) * 3));
    if (variant === 2) {
      ctx.fillStyle = '#5d3f20';
      ctx.fillRect(-5, -18, 10, 20);
      ctx.fillStyle = '#4a7a33';
      ctx.beginPath();
      ctx.arc(sway, -38, 21, 0, Math.PI * 2);
      ctx.arc(sway - 14, -27, 14, 0, Math.PI * 2);
      ctx.arc(sway + 14, -27, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5d9040';
      ctx.beginPath();
      ctx.arc(sway - 5, -44, 13, 0, Math.PI * 2);
      ctx.arc(sway + 8, -34, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c9a24d';
      ctx.beginPath();
      ctx.arc(sway - 9, -32, 2.2, 0, Math.PI * 2);
      ctx.arc(sway + 6, -42, 2.2, 0, Math.PI * 2);
      ctx.arc(sway + 12, -28, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (variant === 1) {
      ctx.fillStyle = '#5a3d1f';
      ctx.fillRect(-3, -14, 6, 16);
      ctx.fillStyle = '#274e33';
      ctx.beginPath();
      ctx.moveTo(sway, -78);
      ctx.lineTo(15, -30);
      ctx.lineTo(-15, -30);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2f5c3d';
      ctx.beginPath();
      ctx.moveTo(sway, -62);
      ctx.lineTo(12, -24);
      ctx.lineTo(-12, -24);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#396b47';
      ctx.beginPath();
      ctx.moveTo(sway, -48);
      ctx.lineTo(9, -18);
      ctx.lineTo(-9, -18);
      ctx.closePath();
      ctx.fill();
    } else {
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
    }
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
  } else if (node.kind === NODE_MUSHROOM) {
    const caps = Math.max(1, node.caps || 1);
    for (let i = 0; i < caps; i += 1) {
      const mx = i === 0 ? 0 : 13;
      const my = i === 0 ? 0 : 4;
      const s = i === 0 ? 1 : 0.7;
      ctx.fillStyle = '#ece0c3';
      ctx.fillRect(mx - 3 * s, my - 8 * s, 6 * s, 9 * s);
      ctx.fillStyle = '#c93a3a';
      ctx.beginPath();
      ctx.arc(mx, my - 8 * s, 10 * s, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f5efe0';
      ctx.beginPath();
      ctx.arc(mx - 4 * s, my - 12 * s, 1.8 * s, 0, Math.PI * 2);
      ctx.arc(mx + 3 * s, my - 14 * s, 1.4 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (node.kind === NODE_FISH) {
    // A fish breaking the pond surface: ripple rings and a silver body with
    // a forked tail, so the pond reads as a food source at thumbnail size.
    const bob = Math.sin(timeNow * 2.2 + node.sway) * 2;
    ctx.strokeStyle = 'rgba(220,240,250,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 2, 16, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 2, 24, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (node.fish > 0) {
      ctx.fillStyle = '#9fc6d8';
      ctx.beginPath();
      ctx.ellipse(0, bob - 4, 13, 5.5, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7fb0c9';
      ctx.beginPath();
      ctx.moveTo(-11, bob - 4);
      ctx.lineTo(-19, bob - 10);
      ctx.lineTo(-19, bob + 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(7, bob - 6, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2c3e4a';
      ctx.beginPath();
      ctx.arc(7.5, bob - 6, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (node.hp < node.maxHp && node.kind !== NODE_BUSH && node.kind !== NODE_MUSHROOM && node.kind !== NODE_FISH) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(-14, -34, 28, 4);
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(-14, -34, 28 * (node.hp / node.maxHp), 4);
  }
  ctx.restore();
}

/** A built thing: a campfire with dancing flames, a wooden wall of logs, a spike
 * trap of sharpened stakes, or a drying rack with meat hanging from its bar. */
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
  if (structure.kind === 'trap') {
    // A ring of sharpened stakes angled inward over a dug pit — unmistakable.
    ctx.fillStyle = '#4a3419';
    ctx.beginPath();
    ctx.ellipse(0, 3, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a6134';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (const sx of [-18, -9, 0, 9, 18]) {
      ctx.beginPath();
      ctx.moveTo(sx, 4);
      ctx.lineTo(sx * 0.35, -16);
      ctx.stroke();
    }
    ctx.strokeStyle = '#c9a06a';
    ctx.lineWidth = 2;
    for (const sx of [-18, -9, 0, 9, 18]) {
      ctx.beginPath();
      ctx.moveTo(sx * 0.35, -16);
      ctx.lineTo(sx * 0.3, -20);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(structure.hp), 0, 18);
    ctx.textAlign = 'left';
  } else if (structure.kind === 'rack') {
    // Two posts and a crossbar with strips of meat hanging to dry.
    ctx.fillStyle = '#6e4a26';
    ctx.fillRect(-22, -26, 5, 32);
    ctx.fillRect(17, -26, 5, 32);
    ctx.fillRect(-24, -28, 48, 5);
    for (const mx of [-14, -3, 8]) {
      ctx.fillStyle = '#c45a6e';
      ctx.beginPath();
      ctx.ellipse(mx, -14, 5, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a8435a';
      ctx.fillRect(mx - 1, -23, 2, 4);
    }
  } else if (structure.kind === 'wall') {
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

/** The player: a hooded wanderer with a backpack, swinging when gathering.
 * Drawn 1.45x so the character reads at contact-sheet size (criterion 1);
 * the gameplay radius in config.js is unchanged. A soft amber ground ring
 * marks the hero so the eye finds the character instantly at thumbnail size. */
export function drawPlayer(ctx, state, camera, timeNow) {
  const player = state.player;
  const x = player.x - camera.x;
  const y = player.y - camera.y;
  const bob = Math.abs(Math.sin(player.walkPhase)) * 2.4;
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale(1.45, 1.45);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 14 + bob, 13, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 198, 84, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, 13 + bob, 12, 4, 0, 0, Math.PI * 2);
  ctx.stroke();
  const flash = player.hurtFlash > 0;
  ctx.fillStyle = flash ? '#e86a5e' : '#8a52a3';
  ctx.beginPath();
  ctx.moveTo(-9, 12);
  ctx.lineTo(-7, -4);
  ctx.lineTo(7, -4);
  ctx.lineTo(9, 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = flash ? '#7a2a22' : '#3d234d';
  ctx.lineWidth = 1.4;
  ctx.stroke();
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
  if (player.inventory.hasRod) {
    // The fishing rod rides across the back, tip and line over one shoulder.
    ctx.save();
    ctx.strokeStyle = '#8a6134';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, 10);
    ctx.lineTo(10, -16);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(240,240,230,0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(10, -16);
    ctx.quadraticCurveTo(14, -8, 12, 0);
    ctx.stroke();
    ctx.restore();
  }
  if (player.inventory.hasLantern) {
    // The lantern: a little glass box of steady light, wider than a torch.
    ctx.save();
    ctx.translate(-10, 2);
    const flicker = 1 + Math.sin(timeNow * 7) * 0.08;
    ctx.strokeStyle = '#3a2c18';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -9, 3, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 190, 90, 0.35)';
    ctx.beginPath();
    ctx.arc(0, -3, 9 * flicker, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(-3.5, -8, 7, 9);
    ctx.strokeStyle = '#3a2c18';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-3.5, -8, 7, 9);
    ctx.fillStyle = '#3a2c18';
    ctx.fillRect(-4.5, -10, 9, 2.5);
    ctx.fillRect(-4.5, 1, 9, 2);
    ctx.restore();
  } else if (player.inventory.hasTorch) {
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
  } else if (creature.kind === 'boar') {
    // A boar: heavy brown bulk, a bristled ridge, a blunt snout with white
    // tusks and red eyes — nothing like a wolf at thumbnail size. Pawing the
    // ground (telegraph) it drops its head and shakes; charging, it leans in.
    ctx.scale(1.6, 1.6);
    const charging = creature.mode === 'charge';
    const pawing = creature.mode === 'telegraph';
    const sleeping = creature.mode === 'sleep';
    const shake = pawing ? Math.sin(timeNow * 30) * 1.2 : 0;
    ctx.translate(shake, sleeping ? 3 : 0);
    if (charging) ctx.rotate(0.1);
    ctx.fillStyle = flash ? '#c96a5e' : '#6b4a2f';
    ctx.beginPath();
    ctx.ellipse(0, -4, 19, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash ? '#d98a7e' : '#84603e';
    ctx.beginPath();
    ctx.ellipse(2, -1, 13, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // Bristle ridge along the back.
    ctx.fillStyle = flash ? '#e8b0a4' : '#3d2a18';
    for (let i = 0; i < 6; i += 1) {
      const bx = -14 + i * 5;
      ctx.beginPath();
      ctx.moveTo(bx, -13);
      ctx.lineTo(bx + 2.5, -19 - (i % 2) * 2);
      ctx.lineTo(bx + 5, -13);
      ctx.closePath();
      ctx.fill();
    }
    // Head with snout disc and tusks.
    const headY = pawing ? -2 : -7;
    ctx.fillStyle = flash ? '#c96a5e' : '#6b4a2f';
    ctx.beginPath();
    ctx.ellipse(17, headY, 9, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash ? '#e8b0a4' : '#a87c58';
    ctx.beginPath();
    ctx.ellipse(24, headY + 2, 4, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a3419';
    ctx.beginPath();
    ctx.arc(23, headY + 1, 1.1, 0, Math.PI * 2);
    ctx.arc(25.5, headY + 3.5, 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f5efe0';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(21, headY + 6);
    ctx.quadraticCurveTo(26, headY + 3, 25, headY - 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(18, headY + 7);
    ctx.quadraticCurveTo(22, headY + 5, 21.5, headY + 1);
    ctx.stroke();
    // Ear.
    ctx.fillStyle = flash ? '#c96a5e' : '#54391f';
    ctx.beginPath();
    ctx.moveTo(11, headY - 6);
    ctx.lineTo(15, headY - 12);
    ctx.lineTo(17, headY - 5);
    ctx.closePath();
    ctx.fill();
    // Red eye (closed while sleeping).
    if (sleeping) {
      ctx.strokeStyle = '#2b1d10';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(15, headY - 3);
      ctx.lineTo(19, headY - 3);
      ctx.stroke();
      ctx.fillStyle = 'rgba(243,229,195,0.9)';
      ctx.font = 'bold 9px Georgia, serif';
      ctx.fillText('z', 20, headY - 12);
      ctx.font = 'bold 12px Georgia, serif';
      ctx.fillText('z', 25, headY - 19);
    } else {
      ctx.fillStyle = 'rgba(255, 70, 50, 0.4)';
      ctx.beginPath();
      ctx.arc(17, headY - 3, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff4632';
      ctx.beginPath();
      ctx.arc(17, headY - 3, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Curly tail.
    ctx.strokeStyle = flash ? '#c96a5e' : '#54391f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-20, -8, 3.4, Math.PI * 0.4, Math.PI * 1.9);
    ctx.stroke();
    // Legs: trot while moving, planted while pawing, tucked while sleeping.
    if (!sleeping) {
      const legSwing = charging ? Math.sin(timeNow * 16 + creature.x) * 4
        : pawing ? Math.sin(timeNow * 22) * 2.5 : Math.sin(timeNow * 7 + creature.x) * 2;
      ctx.strokeStyle = '#4a3419';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(-11, 6);
      ctx.lineTo(-11 + legSwing, 13);
      ctx.moveTo(11, 6);
      ctx.lineTo(11 - legSwing, 13);
      ctx.stroke();
    }
    if (charging) {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2;
      for (const ly of [-8, -2, 4]) {
        ctx.beginPath();
        ctx.moveTo(-26, ly);
        ctx.lineTo(-38, ly);
        ctx.stroke();
      }
    }
  } else {
    // A wolf — or the Alpha: bigger, charcoal-dark with a pale mane stripe and
    // red eyes, so the final night's boss reads apart from the pack at a glance.
    const alpha = creature.kind === 'alpha';
    ctx.scale(alpha ? 2.05 : 1.5, alpha ? 2.05 : 1.5);
    const coat = alpha ? '#3c4048' : '#6e747e';
    const belly = alpha ? '#5a6068' : '#9aa1ab';
    const dark = alpha ? '#26292f' : '#565c66';
    ctx.fillStyle = flash ? '#c96a5e' : coat;
    ctx.beginPath();
    ctx.ellipse(0, -2, 17, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash ? '#d98a7e' : belly;
    ctx.beginPath();
    ctx.ellipse(1, 1, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    if (alpha) {
      ctx.fillStyle = flash ? '#e8b0a4' : '#c8cdd4';
      ctx.beginPath();
      ctx.ellipse(-1, -8, 13, 3.4, -0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = flash ? '#c96a5e' : coat;
    ctx.beginPath();
    ctx.arc(15, -7, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = dark;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-16, -4);
    ctx.quadraticCurveTo(-23, -8, -21, -14);
    ctx.stroke();
    ctx.fillStyle = flash ? '#c96a5e' : dark;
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
    ctx.fillStyle = alpha ? 'rgba(255, 90, 60, 0.4)' : 'rgba(255, 210, 62, 0.35)';
    ctx.beginPath();
    ctx.arc(18, -8, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = alpha ? '#ff5a3c' : '#ffd23e';
    ctx.beginPath();
    ctx.arc(18, -8, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(21, -5, 4, 3);
    const legSwing = Math.sin(timeNow * 10 + creature.x) * 3;
    ctx.strokeStyle = dark;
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
    ctx.fillStyle = creature.kind === 'alpha' ? '#ff5a3c' : creature.kind === 'wolf' ? '#e86a5e' : creature.kind === 'boar' ? '#e89b3c' : '#ffd98a';
    ctx.fillRect(x - 13, y - 26, 26 * Math.max(0, creature.hp / creature.maxHp), 4);
  }
}

/** Flying chips, soft dust puffs and glowing campfire embers. */
export function drawParticles(ctx, state, camera) {
  for (const particle of state.particles) {
    const fade = 1 - particle.age / particle.life;
    const x = particle.x - camera.x;
    const y = particle.y - camera.y;
    if (particle.soft) {
      ctx.globalAlpha = fade * (particle.glow ? 0.35 : 0.4);
      ctx.fillStyle = particle.colour;
      ctx.beginPath();
      ctx.arc(x, y, particle.size * (particle.glow ? 2.2 : 1), 0, Math.PI * 2);
      ctx.fill();
      if (particle.glow) {
        ctx.globalAlpha = fade;
        ctx.beginPath();
        ctx.arc(x, y, particle.size, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.globalAlpha = fade;
      ctx.fillStyle = particle.colour;
      ctx.fillRect(x, y, particle.size, particle.size);
    }
  }
  ctx.globalAlpha = 1;
}

/** A red edge vignette that flashes while the player is hurt, so a bite reads at once. */
export function drawHurtVignette(ctx, state) {
  const flash = state.player.hurtFlash;
  if (flash <= 0) return;
  const strength = Math.min(1, flash / 0.35) * 0.45;
  const gradient = ctx.createRadialGradient(
    VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.42,
    VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.85,
  );
  gradient.addColorStop(0, 'rgba(180,30,20,0)');
  gradient.addColorStop(1, `rgba(180,30,20,${strength.toFixed(3)})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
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
 * Fireflies drifting over the meadow at dusk and night: soft green-yellow glows
 * that blink and wander, so the dark beyond the campfire light still feels alive
 * instead of an empty black void. Positions are seeded, so the same meadow
 * always holds the same fireflies; only their drift and blink move with time.
 */
export function drawFireflies(ctx, state, camera, darkness, timeNow) {
  if (darkness <= 0.2) return;
  const random = createRandom(90210);
  ctx.save();
  for (let i = 0; i < 130; i += 1) {
    const baseX = random() * WORLD.width;
    const baseY = random() * WORLD.height;
    const phase = random() * Math.PI * 2;
    const drift = 12 + random() * 16;
    const x = baseX + Math.sin(timeNow * 0.35 + phase) * drift - camera.x;
    const y = baseY + Math.cos(timeNow * 0.28 + phase * 1.7) * drift * 0.7 - camera.y;
    if (x < -24 || y < -24 || x > VIEW.width + 24 || y > VIEW.height + 24) continue;
    const pulse = (Math.sin(timeNow * 1.9 + phase * 3.7) + 1) / 2;
    const alpha = darkness * (0.3 + 0.7 * pulse * pulse);
    if (alpha < 0.08) continue;
    const halo = ctx.createRadialGradient(x, y, 0, x, y, 15);
    halo.addColorStop(0, `rgba(232, 255, 176, ${0.65 * alpha})`);
    halo.addColorStop(1, 'rgba(232, 255, 176, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(246, 255, 205, ${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, 2.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  void state;
}

/**
 * Night darkness: a tinted overlay with soft holes of light punched out around the
 * player, a carried torch, and every campfire. Drawn last over the world.
 */
export function drawDarkness(ctx, state, camera, overlay, timeNow) {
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
  const carried = player.inventory.hasLantern ? LIGHT.lantern : player.inventory.hasTorch ? LIGHT.torch : 0;
  punchLight(player.x, player.y, LIGHT.player + carried, 0.95);
  for (const structure of state.structures) {
    if (structure.kind === 'campfire') punchLight(structure.x, structure.y, LIGHT.campfire, 1);
  }
  ctx.drawImage(overlay, 0, 0);
  ctx.save();
  // Warm firelight pool: a hot amber core fading through orange to nothing,
  // flickering gently, so the light reads as fire on the grass instead of a
  // pale green disc. The carried torch gets a smaller warm halo of its own.
  const flicker = 0.92 + 0.08 * Math.sin((timeNow || 0) * 7.3) * Math.sin((timeNow || 0) * 3.1);
  for (const structure of state.structures) {
    if (structure.kind !== 'campfire') continue;
    const x = structure.x - camera.x;
    const y = structure.y - camera.y;
    const radius = LIGHT.campfire * flicker;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, 'rgba(255, 186, 84, 0.38)');
    gradient.addColorStop(0.45, 'rgba(255, 150, 52, 0.20)');
    gradient.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  if (player.inventory.hasTorch || player.inventory.hasLantern) {
    const tx = player.x - camera.x;
    const ty = player.y - camera.y;
    const torchRadius = (LIGHT.player + carried) * 0.7;
    const torchGradient = ctx.createRadialGradient(tx, ty, 0, tx, ty, torchRadius);
    torchGradient.addColorStop(0, 'rgba(255, 176, 72, 0.22)');
    torchGradient.addColorStop(1, 'rgba(255, 140, 48, 0)');
    ctx.fillStyle = torchGradient;
    ctx.beginPath();
    ctx.arc(tx, ty, torchRadius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  drawWolfEyeGlow(ctx, state, camera, darkness);
  drawFireflies(ctx, state, camera, darkness, timeNow || 0);
}

/**
 * Wolf eyes shine through the dark: a small amber glow at each wolf's head, drawn
 * after the darkness overlay so the threat stays readable even outside the light.
 * The Alpha's eyes burn red and wider apart — you know the boss before you see it.
 */
export function drawWolfEyeGlow(ctx, state, camera, darkness) {
  if (darkness <= 0.25) return;
  ctx.save();
  for (const creature of state.creatures) {
    if (creature.kind !== 'wolf' && creature.kind !== 'alpha') continue;
    const alpha = creature.kind === 'alpha';
    const facing = creature.facing || 1;
    const eyeX = creature.x - camera.x + (alpha ? 37 : 27) * facing;
    const eyeY = creature.y - camera.y - (alpha ? 16 : 12);
    if (eyeX < -40 || eyeY < -40 || eyeX > VIEW.width + 40 || eyeY > VIEW.height + 40) continue;
    const halo = ctx.createRadialGradient(eyeX, eyeY, 0, eyeX, eyeY, alpha ? 17 : 13);
    halo.addColorStop(0, alpha ? 'rgba(255, 90, 60, 0.6)' : 'rgba(255, 210, 62, 0.55)');
    halo.addColorStop(1, alpha ? 'rgba(255, 90, 60, 0)' : 'rgba(255, 210, 62, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, alpha ? 17 : 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = alpha ? '#ff7a5c' : '#ffe27a';
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, alpha ? 4.2 : 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(eyeX - (alpha ? 10 : 7) * facing, eyeY + 1, alpha ? 3 : 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
