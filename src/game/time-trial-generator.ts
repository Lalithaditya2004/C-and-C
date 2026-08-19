import type { Cell, Difficulty, Direction, Level } from './types';

const NEIGHBORS: readonly [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

const ROUND_TITLES = [
  'First Front',
  'Rainline',
  'Rising Current',
  'Storm Shelf',
  'Cloudbreak',
  'Endless Ridge',
  'Worldspine',
] as const;

function randomSeed() {
  return (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
}

function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function smoothstep(value: number) {
  return value * value * (3 - 2 * value);
}

function latticeValue(x: number, y: number, seed: number) {
  let value = Math.imul(x + 0x632be5ab, 0x85157af5) ^ Math.imul(y + seed, 0x58f38ded);
  value = Math.imul(value ^ (value >>> 13), 0x5bd1e995);
  return ((value ^ (value >>> 15)) >>> 0) / 4294967295;
}

function valueNoise(x: number, y: number, frequency: number, seed: number) {
  const fx = x * frequency;
  const fy = y * frequency;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = smoothstep(fx - x0);
  const ty = smoothstep(fy - y0);
  const a = latticeValue(x0, y0, seed);
  const b = latticeValue(x0 + 1, y0, seed);
  const c = latticeValue(x0, y0 + 1, seed);
  const d = latticeValue(x0 + 1, y0 + 1, seed);
  const top = a + (b - a) * tx;
  const bottom = c + (d - c) * tx;
  return top + (bottom - top) * ty;
}

function synthesizeTerrain(size: number, seed: number) {
  const random = seededRandom(seed);
  const slopeX = (random() - 0.5) * 0.65;
  const slopeY = (random() - 0.5) * 0.65;
  return Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => {
      const nx = c / Math.max(1, size - 1);
      const ny = r / Math.max(1, size - 1);
      const broad = valueNoise(nx, ny, 2.15, seed);
      const detail = valueNoise(nx, ny, 4.4, seed ^ 0x9e3779b9);
      const grain = valueNoise(nx, ny, 8.2, seed ^ 0x85ebca6b);
      const ridge = 1 - Math.abs(2 * valueNoise(nx, ny, 1.35, seed ^ 0xc2b2ae35) - 1);
      const elevation = broad * 0.46 + detail * 0.24 + grain * 0.08 + ridge * 0.22
        + (nx - 0.5) * slopeX + (ny - 0.5) * slopeY + (random() - 0.5) * 0.16;
      return Math.max(1, Math.min(9, Math.round(1 + elevation * 8)));
    }),
  );
}

export function findTimeTrialTargets(terrain: number[][]) {
  const size = terrain.length;
  const visitFrom = (starts: [number, number][]) => {
    const visited = Array.from({ length: size }, () => Array(size).fill(false));
    const queue: [number, number][] = [];
    for (const [r, c] of starts) {
      if (visited[r][c]) continue;
      visited[r][c] = true;
      queue.push([r, c]);
    }
    for (let head = 0; head < queue.length; head += 1) {
      const [r, c] = queue[head];
      for (const [dr, dc] of NEIGHBORS) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nc < 0 || nr >= size || nc >= size || visited[nr][nc]) continue;
        if (terrain[nr][nc] < terrain[r][c]) continue;
        visited[nr][nc] = true;
        queue.push([nr, nc]);
      }
    }
    return visited;
  };

  const pacificStarts: [number, number][] = [];
  const atlanticStarts: [number, number][] = [];
  for (let index = 0; index < size; index += 1) {
    pacificStarts.push([index, 0], [0, index]);
    atlanticStarts.push([index, size - 1], [size - 1, index]);
  }
  const pacific = visitFrom(pacificStarts);
  const atlantic = visitFrom(atlanticStarts);
  const targets: Cell[] = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (pacific[r][c] && atlantic[r][c]) targets.push({ r, c });
    }
  }
  return targets;
}

function dijkstra(terrain: number[][], source: Cell) {
  const size = terrain.length;
  const count = size * size;
  const distances = new Float64Array(count);
  distances.fill(Number.POSITIVE_INFINITY);
  const previous = new Int32Array(count);
  previous.fill(-1);
  const used = new Uint8Array(count);
  distances[source.r * size + source.c] = 0;

  for (let step = 0; step < count; step += 1) {
    let current = -1;
    let best = Number.POSITIVE_INFINITY;
    for (let index = 0; index < count; index += 1) {
      if (!used[index] && distances[index] < best) {
        current = index;
        best = distances[index];
      }
    }
    if (current < 0) break;
    used[current] = 1;
    const r = Math.floor(current / size);
    const c = current % size;
    for (const [dr, dc] of NEIGHBORS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nc < 0 || nr >= size || nc >= size) continue;
      const next = nr * size + nc;
      const cost = terrain[nr][nc] > terrain[r][c] ? 2 : 1;
      if (best + cost >= distances[next]) continue;
      distances[next] = best + cost;
      previous[next] = current;
    }
  }
  return { distances, previous };
}

function pathTo(previous: Int32Array, destination: Cell, size: number) {
  const path: Cell[] = [];
  let cursor = destination.r * size + destination.c;
  while (cursor >= 0) {
    path.push({ r: Math.floor(cursor / size), c: cursor % size });
    cursor = previous[cursor];
  }
  return path.reverse();
}

function solveMinimumRoute(terrain: number[][], allTargets: Cell[]) {
  const start = { r: 0, c: 0 };
  const targets = allTargets.filter((target) => target.r !== 0 || target.c !== 0);
  if (targets.length === 0) return { minimumEnergy: 0, path: [start], targetOrder: [] };
  if (targets.length > 15) throw new Error('Time Trial target cap exceeded.');

  const points = [start, ...targets];
  const runs = points.map((point) => dijkstra(terrain, point));
  const count = targets.length;
  const maskCount = 1 << count;
  const dp = new Float64Array(maskCount * count);
  dp.fill(Number.POSITIVE_INFINITY);
  const parent = new Int16Array(maskCount * count);
  parent.fill(-1);

  for (let index = 0; index < count; index += 1) {
    const target = targets[index];
    dp[(1 << index) * count + index] = runs[0].distances[target.r * terrain.length + target.c];
  }
  for (let mask = 1; mask < maskCount; mask += 1) {
    for (let end = 0; end < count; end += 1) {
      if ((mask & (1 << end)) === 0) continue;
      const current = dp[mask * count + end];
      if (!Number.isFinite(current)) continue;
      for (let next = 0; next < count; next += 1) {
        if (mask & (1 << next)) continue;
        const target = targets[next];
        const nextMask = mask | (1 << next);
        const slot = nextMask * count + next;
        const candidate = current + runs[end + 1].distances[target.r * terrain.length + target.c];
        if (candidate >= dp[slot]) continue;
        dp[slot] = candidate;
        parent[slot] = end;
      }
    }
  }

  const fullMask = maskCount - 1;
  let finalTarget = 0;
  for (let index = 1; index < count; index += 1) {
    if (dp[fullMask * count + index] < dp[fullMask * count + finalTarget]) finalTarget = index;
  }
  const reversedOrder: number[] = [];
  let mask = fullMask;
  let cursor = finalTarget;
  while (cursor >= 0) {
    reversedOrder.push(cursor);
    const previousTarget = parent[mask * count + cursor];
    mask ^= 1 << cursor;
    cursor = previousTarget;
  }
  const order = reversedOrder.reverse();
  const path: Cell[] = [start];
  let sourcePoint = 0;
  for (const targetIndex of order) {
    const segment = pathTo(runs[sourcePoint].previous, targets[targetIndex], terrain.length);
    path.push(...segment.slice(1));
    sourcePoint = targetIndex + 1;
  }
  return {
    minimumEnergy: Math.round(dp[fullMask * count + finalTarget]),
    path,
    targetOrder: order.map((index) => targets[index]),
  };
}

function directionsForPath(path: Cell[]): Direction[] {
  return path.slice(1).map((cell, index) => {
    const previous = path[index];
    if (cell.r < previous.r) return 'up';
    if (cell.r > previous.r) return 'down';
    if (cell.c < previous.c) return 'left';
    return 'right';
  });
}

function difficultyForSize(size: number): Difficulty {
  if (size <= 3) return 'Easy';
  if (size <= 5) return 'Gentle';
  if (size <= 7) return 'Moderate';
  if (size === 8) return 'Hard';
  return 'Extreme';
}

export function timeTrialSize(round: number) {
  return Math.min(9, Math.max(3, Math.trunc(round) + 2));
}

export function generateTimeTrialLevel(round: number, initialSeed = randomSeed()): Level {
  const size = timeTrialSize(round);
  const minimumTargets = size <= 4 ? 2 : Math.ceil(size * 0.65);
  const maximumTargets = size === 3 ? 6 : size === 4 ? 8 : size === 9 ? 15 : Math.min(14, size + 5);

  for (let attempt = 0; attempt < 2_400; attempt += 1) {
    const seed = (initialSeed + Math.imul(attempt, 0x9e3779b1)) >>> 0;
    const terrain = synthesizeTerrain(size, seed);
    const targets = findTimeTrialTargets(terrain);
    if (targets.length < minimumTargets || targets.length > maximumTargets) continue;
    try {
      const solution = solveMinimumRoute(terrain, targets);
      if (solution.minimumEnergy <= 0) continue;
      return {
        id: round,
        volume: 0,
        title: ROUND_TITLES[Math.min(ROUND_TITLES.length - 1, round - 1)],
        subtitle: `${size}×${size} storm terrain`,
        difficulty: difficultyForSize(size),
        terrain,
        targets,
        minimumEnergy: solution.minimumEnergy,
        timeLimit: 0,
        optimalMoves: directionsForPath(solution.path),
        optimalTargetOrder: solution.targetOrder,
        rewardCoins: 0,
        generatorSeed: seed,
      };
    } catch {
      // Reject unusually large target sets and keep sampling.
    }
  }
  throw new Error('A playable Time Trial map could not be generated.');
}
