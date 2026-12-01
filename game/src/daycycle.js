// The clock: one number that runs from 0 to 1 every day, and the light, tint and danger that
// follow from it. Days survived is the score.

import { DAY_LENGTH, DUSK_AT, NIGHT_AT, DAWN_AT } from './config.js';
import { clamp, lerp } from './rng.js';

export function createClock(startPhase = 0.18) {
  return { phase: startPhase, day: 1, justDawned: false, justFell: false };
}

export function advanceClock(clock, dt) {
  const before = clock.phase;
  clock.phase += dt / DAY_LENGTH;
  clock.justDawned = false;
  clock.justFell = false;
  if (before < NIGHT_AT && clock.phase >= NIGHT_AT) clock.justFell = true;
  if (clock.phase >= 1) {
    clock.phase -= 1;
    clock.day += 1;
    clock.justDawned = true;
  }
}

export const isNight = (clock) => clock.phase >= NIGHT_AT && clock.phase < DAWN_AT + 0.03;

/** How dark the world is, 0 at noon to about 0.9 at midnight. */
export function darkness(clock) {
  const p = clock.phase;
  if (p < DUSK_AT) return p < 0.06 ? lerp(0.55, 0, p / 0.06) : 0;
  if (p < NIGHT_AT) return lerp(0, 0.72, (p - DUSK_AT) / (NIGHT_AT - DUSK_AT));
  if (p < DAWN_AT) return lerp(0.72, 0.9, Math.sin(((p - NIGHT_AT) / (DAWN_AT - NIGHT_AT)) * Math.PI));
  return lerp(0.72, 0.55, (p - DAWN_AT) / (1 - DAWN_AT));
}

/** A colour wash for golden hour, blue night and pink dawn, as [r,g,b,a]. */
export function skyTint(clock) {
  const p = clock.phase;
  if (p >= DUSK_AT - 0.06 && p < NIGHT_AT) {
    const t = clamp(1 - Math.abs(p - (DUSK_AT + 0.02)) / 0.09, 0, 1);
    return [255, 120, 40, 0.22 * t];
  }
  if (p >= NIGHT_AT && p < DAWN_AT) return [20, 30, 90, 0.18];
  if (p >= DAWN_AT || p < 0.05) return [255, 150, 170, 0.12];
  return [0, 0, 0, 0];
}

/** "Day 3 · 14:20"-style label for the HUD; the day starts at 06:00. */
export function clockLabel(clock) {
  const minutes = Math.floor((clock.phase * 24 * 60 + 6 * 60) % (24 * 60));
  const hh = String(Math.floor(minutes / 60)).padStart(2, '0');
  const mm = String(minutes % 60 - (minutes % 10)).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function phaseName(clock) {
  const p = clock.phase;
  if (p < DUSK_AT) return 'Day';
  if (p < NIGHT_AT) return 'Dusk';
  if (p < DAWN_AT) return 'Night';
  return 'Dawn';
}
