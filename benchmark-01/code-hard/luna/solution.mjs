/**
 * Schedule the best feasible subset of tasks inside the available windows.
 *
 * @param {Array<{id: string, duration: number, priority: number, deadline: number, deps: string[]}>} tasks
 * @param {Array<[number, number]>} windows
 * @param {number} gap
 * @returns {{scheduled: Array<{id: string, start: number, end: number}>, unscheduled: string[]}}
 */
export function schedule(tasks, windows, gap) {
  const byId = new Map(tasks.map((task, index) => [task.id, index]));
  const n = tasks.length;

  // Merge overlapping and touching availability intervals.
  const sortedWindows = windows.map(([start, end]) => [start, end])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const merged = [];
  for (const [start, end] of sortedWindows) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }

  // Build dependency bitmasks, marking tasks with missing dependencies.
  const deps = new Array(n).fill(0);
  const blocked = new Array(n).fill(false);
  for (let i = 0; i < n; i++) {
    for (const id of tasks[i].deps) {
      const depIndex = byId.get(id);
      if (depIndex === undefined) blocked[i] = true;
      else deps[i] |= 1 << depIndex;
    }
  }

  // Any task depending on an impossible task is impossible as well. Repeated
  // propagation also marks every member and descendant of a dependency cycle.
  let changed;
  do {
    changed = false;
    for (let i = 0; i < n; i++) {
      if (!blocked[i]) {
        for (let j = 0; j < n; j++) {
          if ((deps[i] & (1 << j)) && blocked[j]) {
            blocked[i] = true;
            changed = true;
            break;
          }
        }
      }
    }
  } while (changed);

  const fullMask = (1 << n) - 1;
  // Each mask keeps its earliest possible finish and lexicographically first
  // sequence attaining it. Earlier completion dominates every later one.
  const states = new Array(fullMask + 1);
  states[0] = { finish: 0, order: [], placements: [] };

  function place(duration, deadline, readyAt) {
    for (const [start, end] of merged) {
      const taskStart = Math.max(start, readyAt);
      const taskEnd = taskStart + duration;
      if (taskEnd <= end && taskEnd <= deadline) return [taskStart, taskEnd];
    }
    return null;
  }

  function compareOrders(a, b) {
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
      if (a[i] < b[i]) return -1;
      if (a[i] > b[i]) return 1;
    }
    return a.length - b.length;
  }

  for (let mask = 0; mask <= fullMask; mask++) {
    const state = states[mask];
    if (!state) continue;
    for (let i = 0; i < n; i++) {
      const bit = 1 << i;
      if ((mask & bit) || blocked[i] || (deps[i] & mask) !== deps[i]) continue;
      const readyAt = state.order.length === 0 ? 0 : state.finish + gap;
      const slot = place(tasks[i].duration, tasks[i].deadline, readyAt);
      if (!slot) continue;
      const nextMask = mask | bit;
      const next = {
        finish: slot[1],
        order: [...state.order, i],
        placements: [...state.placements, slot],
      };
      const current = states[nextMask];
      if (!current || next.finish < current.finish ||
          (next.finish === current.finish && compareOrders(next.order.map(k => tasks[k].id), current.order.map(k => tasks[k].id)) < 0)) {
        states[nextMask] = next;
      }
    }
  }

  function priorityOf(mask) {
    let total = 0;
    for (let i = 0; i < n; i++) if (mask & (1 << i)) total += tasks[i].priority;
    return total;
  }

  let bestMask = 0;
  let bestState = states[0];
  let bestPriority = 0;
  for (let mask = 1; mask <= fullMask; mask++) {
    const state = states[mask];
    if (!state) continue;
    const priority = priorityOf(mask);
    const count = state.order.length;
    const bestCount = bestState.order.length;
    const order = state.order.map(i => tasks[i].id);
    const bestOrder = bestState.order.map(i => tasks[i].id);
    if (priority > bestPriority ||
        (priority === bestPriority && count > bestCount) ||
        (priority === bestPriority && count === bestCount && state.finish < bestState.finish) ||
        (priority === bestPriority && count === bestCount && state.finish === bestState.finish && compareOrders(order, bestOrder) < 0)) {
      bestMask = mask;
      bestState = state;
      bestPriority = priority;
    }
  }

  const scheduled = bestState.order.map((index, position) => ({
    id: tasks[index].id,
    start: bestState.placements[position][0],
    end: bestState.placements[position][1],
  }));
  return {
    scheduled,
    unscheduled: tasks.filter((_, index) => !(bestMask & (1 << index))).map(task => task.id),
  };
}