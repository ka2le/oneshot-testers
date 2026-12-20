/**
 * Exact single-day scheduling for at most 12 tasks.
 * Inputs are read only. Availability and all returned intervals are half-open.
 */
export function schedule(tasks, windows, gap) {
  const n = tasks.length;
  const size = 1 << n;
  const merged = [];
  for (const [start, end] of windows.map(w => [...w]).sort((a, b) => a[0] - b[0] || a[1] - b[1])) {
    if (start === end) continue;
    const last = merged[merged.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }

  const indices = new Map(tasks.map((task, i) => [task.id, i]));
  const requirements = new Int32Array(n);
  const blocked = new Uint8Array(n);
  const slots = tasks.map((task, i) => {
    for (const id of task.deps) {
      if (!indices.has(id)) blocked[i] = 1;
      else requirements[i] |= 1 << indices.get(id);
    }
    return merged.map(([start, end]) => [start, Math.min(end, task.deadline)])
      .filter(([start, end]) => end - start >= task.duration);
  });

  function eligible(mask, i) {
    return !(mask & (1 << i)) && !blocked[i] &&
      (mask & requirements[i]) === requirements[i];
  }

  // Find the first interval with enough room after ready. Slot ends are sorted.
  function earliestEnd(i, ready) {
    const available = slots[i];
    const duration = tasks[i].duration;
    let lo = 0, hi = available.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (available[mid][1] < ready + duration) lo = mid + 1;
      else hi = mid;
    }
    return lo === available.length ? Infinity : Math.max(ready, available[lo][0]) + duration;
  }

  // Symmetric query: the latest possible start when completion is due by limit.
  function latestStart(i, limit) {
    const available = slots[i];
    const duration = tasks[i].duration;
    let lo = 0, hi = available.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (available[mid][0] <= limit - duration) lo = mid + 1;
      else hi = mid;
    }
    return lo === 0 ? -Infinity : Math.min(limit, available[lo - 1][1]) - duration;
  }

  // Earlier completion dominates later completion for feasibility of a subset.
  const earliest = new Float64Array(size).fill(Infinity);
  earliest[0] = 0;
  const priority = Array(size).fill(0n);
  const count = new Uint8Array(size);
  const weights = tasks.map(task => BigInt(task.priority));
  let bestPriority = 0n, bestCount = 0, bestFinish = 0;
  for (let mask = 0; mask < size; mask++) {
    if (mask) {
      const bit = mask & -mask;
      const i = 31 - Math.clz32(bit);
      priority[mask] = priority[mask ^ bit] + weights[i];
      count[mask] = count[mask ^ bit] + 1;
    }
    if (!Number.isFinite(earliest[mask])) continue;
    if (priority[mask] > bestPriority ||
        (priority[mask] === bestPriority && (count[mask] > bestCount ||
          (count[mask] === bestCount && earliest[mask] < bestFinish)))) {
      bestPriority = priority[mask];
      bestCount = count[mask];
      bestFinish = earliest[mask];
    }
    const ready = mask === 0 ? 0 : earliest[mask] + gap;
    for (let i = 0; i < n; i++) {
      if (!eligible(mask, i)) continue;
      const next = mask | (1 << i);
      earliest[next] = Math.min(earliest[next], earliestEnd(i, ready));
    }
  }

  // Earliest-prefix DP alone cannot break sequence ties: a later prefix can
  // catch up during idle time. Work backward from every optimal final subset
  // to find the latest prefix completion that still permits an optimal result.
  const latest = new Float64Array(size).fill(-Infinity);
  for (let mask = size - 1; mask >= 0; mask--) {
    if (priority[mask] === bestPriority && count[mask] === bestCount &&
        earliest[mask] === bestFinish) latest[mask] = bestFinish;
    for (let i = 0; i < n; i++) {
      if (!eligible(mask, i)) continue;
      const next = mask | (1 << i);
      if (latest[next] === -Infinity) continue;
      const start = latestStart(i, latest[next]);
      latest[mask] = Math.max(latest[mask], start - gap);
    }
  }

  const order = Array.from({ length: n }, (_, i) => i)
    .sort((a, b) => tasks[a].id < tasks[b].id ? -1 : tasks[a].id > tasks[b].id ? 1 : 0);
  const scheduled = [];
  let mask = 0, finish = 0;
  while (scheduled.length < bestCount) {
    const ready = mask === 0 ? 0 : finish + gap;
    for (const i of order) {
      if (!eligible(mask, i)) continue;
      const next = mask | (1 << i);
      const end = earliestEnd(i, ready);
      if (!Number.isFinite(end) || end > latest[next]) continue;
      scheduled.push({ id: tasks[i].id, start: end - tasks[i].duration, end });
      mask = next;
      finish = end;
      break;
    }
  }
  return {
    scheduled,
    unscheduled: tasks.filter((_, i) => !(mask & (1 << i))).map(task => task.id),
  };
}
