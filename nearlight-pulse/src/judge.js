// Timing windows in seconds. Errors are (press time - note time), so early
// presses are negative. Early presses get the wider side of every window:
// players anticipate a beat they can see coming, and an anticipated press
// should still feel like a hit. Beyond the ALMOST window an early press is
// simply ignored (no penalty, the note stays alive).

export const WINDOW = {
  perfectEarly: 0.052, perfectLate: 0.042,
  greatEarly: 0.1, greatLate: 0.084,
  almostEarly: 0.17, almostLate: 0.14,
};

export function judge(error) {
  if (error < -WINDOW.almostEarly || error > WINDOW.almostLate) return null;
  if (error < -WINDOW.greatEarly) return 'almost';
  if (error < -WINDOW.perfectEarly) return 'great';
  if (error <= WINDOW.perfectLate) return 'perfect';
  if (error <= WINDOW.greatLate) return 'great';
  return 'almost';
}

export const POINTS = { perfect: 1000, great: 760, almost: 460 };
export const ACCURACY = { perfect: 1, great: 0.85, almost: 0.6, miss: 0 };
export const HULL = { perfect: 1.6, great: 1.2, almost: 0.7, miss: -7.5 };

// Boost: every hit scores three times as much while the streak lasts.
// Clearing another golden run during a boost pays this much per note.
export const BOOST = 3;
export const RUN_BONUS = 300;

export const LABEL = { perfect: 'PERFECT', great: 'GREAT', almost: 'ALMOST', miss: 'MISS' };

export function letter(accuracy, failed, misses) {
  if (failed) return 'F';
  if (accuracy >= 0.97 && misses === 0) return 'S+';
  if (accuracy >= 0.94) return 'S';
  if (accuracy >= 0.88) return 'A';
  if (accuracy >= 0.78) return 'B';
  if (accuracy >= 0.66) return 'C';
  return 'D';
}

// Combo multiplier: grows gently and caps so a late miss never wipes a run.
export function multiplier(combo) {
  return 1 + Math.min(combo, 64) / 64;
}

export function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
