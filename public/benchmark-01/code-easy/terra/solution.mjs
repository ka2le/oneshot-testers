export function scoreRun(events) {
  if (!Array.isArray(events)) {
    throw new TypeError('events must be an array');
  }

  let score = 0;
  let streak = 0;
  let bestStreak = 0;

  for (let i = 0; i < events.length; i++) {
    if (!Object.hasOwn(events, i)) {
      throw new TypeError('events must not contain holes');
    }
    const event = events[i];
    if (event === 'miss') {
      streak = 0;
    } else if (event === 'perfect' || event === 'good') {
      streak++;
      bestStreak = Math.max(bestStreak, streak);
      const multiplier = Math.min(4, 1 + Math.floor(streak / 5));
      score += (event === 'perfect' ? 100 : 50) * multiplier;
    } else {
      throw new TypeError('unknown event');
    }
  }

  return {
    score,
    streak,
    bestStreak,
    multiplier: Math.min(4, 1 + Math.floor(streak / 5)),
  };
}
