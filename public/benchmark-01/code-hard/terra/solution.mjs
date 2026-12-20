/** Return an optimal feasible schedule without modifying the inputs. */
export function schedule(tasks, windows, gap) {
  const n = tasks.length, size = 1 << n;
  const sorted = windows.map(([a, b]) => [a, b]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const merged = [];
  for (const [a, b] of sorted) {
    if (a >= b) continue;
    const last = merged[merged.length - 1];
    if (last && a <= last[1]) last[1] = Math.max(last[1], b);
    else merged.push([a, b]);
  }
  const ids = new Map(tasks.map((task, i) => [task.id, i]));
  const deps = tasks.map(task => {
    let mask = 0;
    for (const id of task.deps) {
      if (!ids.has(id)) return -1;
      mask |= 1 << ids.get(id);
    }
    return mask;
  });
  const priorities = new Array(size).fill(0), counts = new Array(size).fill(0);
  for (let mask = 1; mask < size; mask++) {
    const bit = mask & -mask, i = 31 - Math.clz32(bit), prev = mask ^ bit;
    priorities[mask] = priorities[prev] + tasks[i].priority;
    counts[mask] = counts[prev] + 1;
  }
  function place(i, finish, hasPrevious) {
    const earliest = hasPrevious ? finish + gap : 0;
    const task = tasks[i];
    for (const [a, b] of merged) {
      const start = Math.max(a, earliest), end = start + task.duration;
      if (end <= b && end <= task.deadline) return [start, end];
    }
    return null;
  }
  // Earliest finish dominates all later finishes for the same selected set.
  function extend(initialMask, initialFinish, goal) {
    const ends = new Float64Array(size); ends.fill(Infinity);
    ends[initialMask] = initialFinish;
    for (let mask = initialMask; mask < size; mask++) {
      if (!Number.isFinite(ends[mask]) || (mask & initialMask) !== initialMask) continue;
      if (goal && priorities[mask] === goal.priority && counts[mask] === goal.count && ends[mask] <= goal.finish) return true;
      if (goal && (priorities[mask] >= goal.priority || counts[mask] >= goal.count)) continue;
      for (let i = 0; i < n; i++) {
        const bit = 1 << i;
        if ((mask & bit) || deps[i] < 0 || (deps[i] & mask) !== deps[i]) continue;
        const slot = place(i, ends[mask], mask !== 0);
        if (slot && slot[1] < ends[mask | bit]) ends[mask | bit] = slot[1];
      }
    }
    return goal ? false : ends;
  }
  const ends = extend(0, 0, null);
  let best = 0;
  for (let mask = 1; mask < size; mask++) {
    if (!Number.isFinite(ends[mask])) continue;
    if (priorities[mask] > priorities[best] ||
        (priorities[mask] === priorities[best] && (counts[mask] > counts[best] ||
        (counts[mask] === counts[best] && ends[mask] < ends[best])))) best = mask;
  }
  const goal = { priority: priorities[best], count: counts[best], finish: ends[best] };
  const order = tasks.map((_, i) => i).sort((a, b) => tasks[a].id < tasks[b].id ? -1 : tasks[a].id > tasks[b].id ? 1 : 0);
  const scheduled = [];
  let mask = 0, finish = 0;
  while (scheduled.length < goal.count) {
    for (const i of order) {
      const bit = 1 << i;
      if ((mask & bit) || deps[i] < 0 || (deps[i] & mask) !== deps[i]) continue;
      const slot = place(i, finish, mask !== 0);
      if (!slot || slot[1] > goal.finish) continue;
      if (extend(mask | bit, slot[1], goal)) {
        scheduled.push({ id: tasks[i].id, start: slot[0], end: slot[1] });
        mask |= bit; finish = slot[1];
        break;
      }
    }
  }
  return { scheduled, unscheduled: tasks.filter((_, i) => !(mask & (1 << i))).map(task => task.id) };
}
