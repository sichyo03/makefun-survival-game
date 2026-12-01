// Weather: rain comes and goes on a seeded schedule. Rain is a real trade-off, not just
// decoration: hunger drains faster and the player moves slower, but berry bushes regrow
// twice as fast while it falls. This module owns the schedule and the raindrops.
import { randomChance, randomRange } from './random.js';

/** Fresh weather state: dry, with the first shower some way off. */
export function createWeather(random) {
  return {
    raining: false,
    untilChange: randomRange(random, 35, 80),
    drops: [],
    ripples: [],
  };
}

/** Advance the rain schedule and the falling drops. Drops live in screen space. */
export function updateWeather(weather, random, dt, viewWidth, viewHeight) {
  weather.untilChange -= dt;
  if (weather.untilChange <= 0) {
    weather.raining = !weather.raining;
    weather.untilChange = weather.raining
      ? randomRange(random, 18, 40)
      : randomRange(random, 45, 110);
  }
  if (weather.raining) {
    for (let i = 0; i < 3; i += 1) {
      weather.drops.push({
        x: randomRange(random, -40, viewWidth + 40),
        y: randomRange(random, -30, -5),
        speed: randomRange(random, 620, 860),
        length: randomRange(random, 12, 22),
      });
    }
    if (randomChance(random, 0.3)) {
      weather.ripples.push({
        x: randomRange(random, 0, viewWidth),
        y: randomRange(random, 0, viewHeight),
        age: 0,
      });
    }
  }
  for (const drop of weather.drops) {
    drop.y += drop.speed * dt;
    drop.x -= 60 * dt;
  }
  weather.drops = weather.drops.filter((drop) => drop.y < viewHeight + 30);
  for (const ripple of weather.ripples) ripple.age += dt;
  weather.ripples = weather.ripples.filter((ripple) => ripple.age < 0.7);
}

/** Draw rain streaks and ground ripples over the world. */
export function drawRain(ctx, weather) {
  if (!weather.raining && weather.drops.length === 0) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(174, 205, 235, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (const drop of weather.drops) {
    ctx.moveTo(drop.x, drop.y);
    ctx.lineTo(drop.x - 3, drop.y + drop.length);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(174, 205, 235, 0.35)';
  for (const ripple of weather.ripples) {
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y, 4 + ripple.age * 16, 2 + ripple.age * 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
