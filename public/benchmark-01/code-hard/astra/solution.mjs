function mergeWindows(windows) {
  const merged = [];
  for (const [start, end] of [...windows].sort((a, b) => a[0] - b[0])) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
}

function canAppend(mask, task) {
  return !(mask & task.bit) && (mask & task.required) === task.required;
}

function firstStart(task, ready) {
  for (const [first, last] of task.starts) {
    if (ready <= last) return Math.max(ready, first);
  }
  return Infinity;
}

function lastStart(task, finishBy) {
  const limit = finishBy - task.duration;
  for (let i = task.starts.length - 1; i >= 0; --i) {
    const [first, last] = task.starts[i];
    if (first <= limit) return Math.min(last, limit);
  }
  return -Infinity;
}

// A positive result favors a. Defer ID order until we know all optimal sets.
function compare(a, b) {
  if (a.priority !== b.priority) return a.priority > b.priority ? 1 : -1;
  return a.count - b.count || b.finish - a.finish;
}

export function schedule(tasks, windows, gap) {
  const available = mergeWindows(windows);
  const size = 1 << tasks.length;
  const bits = new Map(tasks.map(({ id }, i) => [id, 1 << i]));
  const jobs = tasks.map(({ id, duration, priority, deadline, deps }) => {
    // Unknown prerequisites require a bit outside every possible mask.
    let required = 0;
    for (const dep of deps) required |= bits.get(dep) ?? size;

    // Each merged window gives an inclusive range of legal start minutes.
    const starts = [];
    for (const [first, end] of available) {
      const last = Math.min(end, deadline) - duration;
      if (first <= last) starts.push([first, last]);
    }
    return { id, bit: bits.get(id), duration, priority: BigInt(priority), required, starts };
  });
  jobs.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

  // For a fixed completed set, an earlier finish allows every continuation
  // of a later one. Adding a bit always leads to a larger mask.
  const earliest = Array(size).fill(Infinity);
  earliest[0] = 0;
  let best = { priority: 0n, count: 0, finish: 0 };
  const winners = [];
  for (let mask = 0; mask < size; ++mask) {
    const finish = earliest[mask];
    if (finish === Infinity) continue;
    const ready = mask ? finish + gap : 0;
    const score = { priority: 0n, count: 0, finish };
    for (const task of jobs) {
      if (mask & task.bit) {
        score.priority += task.priority;
        score.count++;
      } else if (canAppend(mask, task)) {
        const next = mask | task.bit;
        const end = firstStart(task, ready) + task.duration;
        earliest[next] = Math.min(earliest[next], end);
      }
    }
    const rank = compare(score, best);
    if (rank > 0) {
      best = score;
      winners.length = 0;
    }
    if (rank >= 0) winners.push(mask);
  }

  // A lexicographically smaller prefix may finish later and still catch up.
  // Find the latest finish of each nonempty prefix that permits an optimal
  // continuation. Each possible next task contributes one upper bound.
  const latest = Array(size).fill(-Infinity);
  for (const mask of winners) latest[mask] = best.finish;
  for (let mask = size - 1; mask > 0; --mask) {
    if (earliest[mask] === Infinity) continue;
    for (const task of jobs) {
      if (!canAppend(mask, task)) continue;
      const by = latest[mask | task.bit];
      if (by === -Infinity) continue;
      latest[mask] = Math.max(latest[mask], lastStart(task, by) - gap);
    }
  }

  // At each position take the first ID that can still reach a winner.
  const scheduled = [];
  let mask = 0;
  let ready = 0;
  while (scheduled.length < best.count) {
    for (const task of jobs) {
      if (!canAppend(mask, task)) continue;
      const start = firstStart(task, ready);
      const end = start + task.duration;
      const next = mask | task.bit;
      if (end > latest[next]) continue;
      scheduled.push({ id: task.id, start, end });
      mask = next;
      ready = end + gap;
      break;
    }
  }
  const unscheduled = tasks.filter(({ id }) => !(mask & bits.get(id))).map(({ id }) => id);
  return { scheduled, unscheduled };
}
