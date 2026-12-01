// Seeded random number generation: the same seed always builds the same forest, so a
// screenshot staged with ?seed=1 is identical every time and a run can be replayed exactly.

/** A small fast PRNG (mulberry32). Returns a function giving floats in [0, 1). */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [min, max). */
export function randomRange(random, min, max) {
  return min + random() * (max - min);
}

/** An integer in [min, max] inclusive. */
export function randomInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/** One item from a list, chosen by the seeded random. */
export function randomPick(random, list) {
  return list[Math.floor(random() * list.length)];
}

/** True with the given probability (0..1). */
export function randomChance(random, probability) {
  return random() < probability;
}
