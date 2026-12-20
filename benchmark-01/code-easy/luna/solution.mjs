/**
 * Score a run of hit and miss events.
 *
 * @param {Array<"perfect" | "good" | "miss">} events
 * @returns {{score: number, streak: number, bestStreak: number, multiplier: number}}
 */
export function scoreRun(events) {
  if (!Array.isArray(events)) {
    throw new TypeError("events must be an array");
  }

  let score = 0;
  let streak = 0;
  let bestStreak = 0;

  for (let index = 0; index < events.length; index += 1) {
    if (!(index in events)) {
      throw new TypeError(`events[${index}] is missing`);
    }

    const event = events[index];
    if (event === "miss") {
      streak = 0;
      continue;
    }

    if (event !== "perfect" && event !== "good") {
      throw new TypeError(`events[${index}] is not a valid event`);
    }

    streak += 1;
    bestStreak = Math.max(bestStreak, streak);
    const multiplier = Math.min(4, 1 + Math.floor(streak / 5));
    score += (event === "perfect" ? 100 : 50) * multiplier;
  }

  return {
    score,
    streak,
    bestStreak,
    multiplier: Math.min(4, 1 + Math.floor(streak / 5)),
  };
}
