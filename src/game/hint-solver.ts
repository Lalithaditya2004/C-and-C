import { directionDelta, moveCost } from './engine';
import type { Cell, Direction, Level } from './types';

const directions = Object.entries(directionDelta) as [Direction, Cell][];

export function isPerfectRoutePrefix(level: Level, moves: Direction[]): boolean {
  return moves.every((direction, index) => level.optimalMoves[index] === direction);
}

export function nextOptimalContinent(level: Level, collected: Set<string>): Cell | null {
  return level.optimalTargetOrder.find((target) => !collected.has(`${target.r},${target.c}`)) ?? null;
}

function dijkstra(level: Level, source: Cell) {
  const size = level.terrain.length;
  const total = size * size;
  const distances = new Float64Array(total);
  distances.fill(Number.POSITIVE_INFINITY);
  const previous = new Int32Array(total);
  previous.fill(-1);
  const used = new Uint8Array(total);
  distances[source.r * size + source.c] = 0;

  for (let step = 0; step < total; step += 1) {
    let current = -1;
    let best = Number.POSITIVE_INFINITY;
    for (let index = 0; index < total; index += 1) {
      if (!used[index] && distances[index] < best) {
        current = index;
        best = distances[index];
      }
    }
    if (current < 0) break;
    used[current] = 1;
    const from = { r: Math.floor(current / size), c: current % size };
    for (const [, delta] of directions) {
      const to = { r: from.r + delta.r, c: from.c + delta.c };
      if (to.r < 0 || to.c < 0 || to.r >= size || to.c >= size) continue;
      const next = to.r * size + to.c;
      const candidate = best + moveCost(level.terrain, from, to);
      if (candidate < distances[next]) {
        distances[next] = candidate;
        previous[next] = current;
      }
    }
  }
  return { distances, previous };
}

function firstDirection(previous: Int32Array, source: Cell, destination: Cell, size: number): Direction | null {
  const sourceIndex = source.r * size + source.c;
  let cursor = destination.r * size + destination.c;
  let child = cursor;
  while (cursor !== sourceIndex && cursor >= 0) {
    child = cursor;
    cursor = previous[cursor];
  }
  if (cursor < 0 || child === sourceIndex) return null;
  const next = { r: Math.floor(child / size), c: child % size };
  if (next.r < source.r) return 'up';
  if (next.r > source.r) return 'down';
  if (next.c < source.c) return 'left';
  return 'right';
}

export function getOptimalHint(level: Level, position: Cell, collected: Set<string>): Direction | null {
  const remaining = level.targets.filter((target) => !collected.has(`${target.r},${target.c}`));
  if (remaining.length === 0) return null;
  const points = [position, ...remaining];
  const runs = points.map((point) => dijkstra(level, point));
  const count = remaining.length;
  const fullMask = (1 << count) - 1;
  let firstTarget = 0;
  let best = Number.POSITIVE_INFINITY;
  const memo = new Map<string, number>();
  // Select the first waypoint by combining start→first with an exact remaining Held–Karp solve.
  for (let candidate = 0; candidate < count; candidate += 1) {
    if (count === 1) {
      firstTarget = 0;
      break;
    }
    const startDistance = runs[0].distances[remaining[candidate].r * level.terrain.length + remaining[candidate].c];
    const remainingMask = fullMask ^ (1 << candidate);
    const suffix = solveSuffix(candidate, remainingMask, remaining, runs, level.terrain.length, memo);
    if (startDistance + suffix < best) {
      best = startDistance + suffix;
      firstTarget = candidate;
    }
  }
  return firstDirection(runs[0].previous, position, remaining[firstTarget], level.terrain.length);
}

function solveSuffix(
  current: number,
  mask: number,
  targets: Cell[],
  runs: ReturnType<typeof dijkstra>[],
  size: number,
  memo: Map<string, number>,
): number {
  if (mask === 0) return 0;
  const cacheKey = `${current}:${mask}`;
  const cached = memo.get(cacheKey);
  if (cached !== undefined) return cached;
  let best = Number.POSITIVE_INFINITY;
  for (let next = 0; next < targets.length; next += 1) {
    if ((mask & (1 << next)) === 0) continue;
    const target = targets[next];
    const distance = runs[current + 1].distances[target.r * size + target.c];
    best = Math.min(best, distance + solveSuffix(next, mask ^ (1 << next), targets, runs, size, memo));
  }
  memo.set(cacheKey, best);
  return best;
}
