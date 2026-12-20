function multiplierFor(streak) {
  return Math.min(4, 1 + Math.floor(streak / 5));
}

export function scoreRun(events) {
  if (!Array.isArray(events)) {
    throw new TypeError("Expected an array of events");
  }

  let score = 0;
  let streak = 0;
  let bestStreak = 0;

  for (let i = 0; i < events.length; i++) {
    if (!Object.hasOwn(events, i)) {
      throw new TypeError(`Missing event at index ${i}`);
    }

    const event = events[i];
    if (event === "miss") {
      streak = 0;
      continue;
    }
    if (event !== "perfect" && event !== "good") {
      throw new TypeError(`Invalid event at index ${i}`);
    }

    streak++;
    bestStreak = Math.max(bestStreak, streak);
    const points = event === "perfect" ? 100 : 50;
    score += points * multiplierFor(streak);
  }

  return { score, streak, bestStreak, multiplier: multiplierFor(streak) };
}
