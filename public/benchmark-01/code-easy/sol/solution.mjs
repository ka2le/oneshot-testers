/**
 * Score a run of perfect hits, good hits, and misses without modifying it.
 * @param {Array<'perfect' | 'good' | 'miss'>} events
 * @returns {{score: number, streak: number, bestStreak: number, multiplier: number}}
 * @throws {TypeError} If events is not an array or contains a hole or invalid event.
 */
export function scoreRun(events) {
  if (!Array.isArray(events)) {
    throw new TypeError('Expected an array of events.');
  }

  let score = 0;
  let streak = 0;
  let bestStreak = 0;
  let multiplier = 1;

  for (let index = 0; index < events.length; index += 1) {
    if (!Object.hasOwn(events, index)) {
      throw new TypeError(`Missing event at index ${index}.`);
    }

    const event = events[index];
    if (event === 'miss') {
      streak = 0;
      multiplier = 1;
      continue;
    }
    if (event !== 'perfect' && event !== 'good') {
      throw new TypeError(`Invalid event at index ${index}.`);
    }

    streak += 1;
    bestStreak = Math.max(bestStreak, streak);
    multiplier = Math.min(4, 1 + Math.floor(streak / 5));
    score += (event === 'perfect' ? 100 : 50) * multiplier;
  }

  return { score, streak, bestStreak, multiplier };
}
