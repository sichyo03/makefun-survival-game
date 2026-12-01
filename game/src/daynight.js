// The clock of Emberwild: one cycle runs dawn, day, dusk, night. This module owns the
// time of day, the phase names the HUD shows, how dark the world is, and when a new day
// begins (the moment wolves leave and the day counter rises).
import { DAY_LENGTH, PHASES } from './config.js';

export const PHASE_DAWN = 'dawn';
export const PHASE_DAY = 'day';
export const PHASE_DUSK = 'dusk';
export const PHASE_NIGHT = 'night';

/** Fresh clock state: the run begins just after sunrise on day 1. */
export function createClock() {
  return { time: PHASES.dawnEnd + 0.02, day: 1, nightSpawned: false };
}

/** Advance the clock; returns 'dawn' on the step a new day begins, 'night' when night falls, else null. */
export function advanceClock(clock, dt) {
  const before = clock.time;
  clock.time += dt / DAY_LENGTH;
  let event = null;
  if (clock.time >= 1) {
    clock.time -= 1;
    clock.day += 1;
    clock.nightSpawned = false;
    event = 'dawn';
  }
  if (before < PHASES.duskEnd && clock.time >= PHASES.duskEnd) event = 'night';
  return event;
}

/** The named phase for a time of day in [0, 1). */
export function phaseAt(time) {
  if (time < PHASES.dawnEnd) return PHASE_DAWN;
  if (time < PHASES.dayEnd) return PHASE_DAY;
  if (time < PHASES.duskEnd) return PHASE_DUSK;
  return PHASE_NIGHT;
}

/** True while wolves may hunt. */
export function isNight(clock) {
  return phaseAt(clock.time) === PHASE_NIGHT;
}

/**
 * Darkness of the sky overlay, 0 (bright day) to 1 (deep night), eased across dawn and dusk
 * so the light visibly drains away at sunset and returns at sunrise.
 */
export function darknessAt(time) {
  if (time < PHASES.dawnEnd) return 1 - time / PHASES.dawnEnd;
  if (time < PHASES.dayEnd) return 0;
  if (time < PHASES.duskEnd) return (time - PHASES.dayEnd) / (PHASES.duskEnd - PHASES.dayEnd);
  return 1;
}

/**
 * The tint colour of the sky overlay for a time of day: warm orange at dawn and dusk,
 * deep blue at night. Returns [r, g, b].
 */
export function skyTintAt(time) {
  const phase = phaseAt(time);
  if (phase === PHASE_DAWN || phase === PHASE_DUSK) return [58, 26, 48];
  if (phase === PHASE_NIGHT) return [6, 8, 34];
  return [6, 8, 34];
}

/** Position of the sun or moon on the HUD dial: 0 at sunrise, 0.5 at sunset, 1 at next sunrise. */
export function dialPosition(clock) {
  return clock.time;
}
