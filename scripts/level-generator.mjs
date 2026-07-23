import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outputDirectory = resolve(root, 'src/data/levels');
const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const volumePlans = [
  { volume: 1, count: 15, sizes: [3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5], minTargets: 2, maxTargets: 6 },
  { volume: 2, count: 15, sizes: [5, 5, 5, 6, 6, 6, 6, 6, 7, 7, 7, 7, 7, 7, 7], minTargets: 5, maxTargets: 9 },
  { volume: 3, count: 15, sizes: [7, 7, 7, 7, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8], minTargets: 8, maxTargets: 12 },
  { volume: 4, count: 5, sizes: [9, 9, 9, 9, 9], minTargets: 10, maxTargets: 14 },
];

const authoredTerrains = [
  [[1, 2, 2], [2, 3, 2], [2, 2, 1]],
  [[1, 2, 3], [2, 4, 3], [3, 3, 2]],
  [[1, 2, 3, 4], [2, 3, 4, 3], [3, 4, 5, 2], [4, 3, 2, 1]],
];

const titles = [
  'First Waters', 'Upstream', 'The Target', 'Teal Foothills', 'Rainshadow',
  'Blue Mesa', 'Quiet Tributary', 'Cloud Pass', 'Twin Estuaries', 'Indigo Steps',
  'Riverglass', 'Pink Ridge', 'Open Basin', 'Coastal Crown', 'Last Lowland',
  'Granite Current', 'Skyward Fork', 'Hidden Watershed', 'Cobalt Rise', 'Wild Confluence',
  'Highland Loop', 'Violet Shelf', 'Two Green Shores', 'Storm Plateau', 'Glacial Thread',
  'Sunset Escarpment', 'Long Rain', 'Atlas Spine', 'Windcut Valley', 'Emerald Reach',
  'Continental Drift', 'Cloudbreak', 'Rift Country', 'Alpine Signal', 'Northstar Basin',
  'Chromatic Range', 'Stone Labyrinth', 'Waterline', 'Prism Peaks', 'Target Eternal',
  'Stratosphere', 'Fault and Current', 'The Great Crossing', 'Endless Ridge', 'Worldspine',
  'Summit Gate', 'Orogeny', 'Crown of Rivers', 'Two Oceans', 'Continental Connect',
];

const difficulty = (id) => id <= 5 ? 'Easy' : id <= 15 ? 'Gentle' : id <= 30 ? 'Moderate' : id <= 45 ? 'Hard' : 'Extreme';
const key = (r, c) => `${r},${c}`;

function randomSource(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function smoothstep(value) {
  return value * value * (3 - 2 * value);
}

function latticeValue(x, y, seed) {
  let value = Math.imul(x + 0x632be5ab, 0x85157af5) ^ Math.imul(y + seed, 0x58f38ded);
  value = Math.imul(value ^ (value >>> 13), 0x5bd1e995);
  return ((value ^ (value >>> 15)) >>> 0) / 4294967295;
}

function valueNoise(x, y, frequency, seed) {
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

// Deterministic, multi-octave value noise gives Perlin-like rolling terrain.
function synthesizeTerrain(size, seed) {
  const random = randomSource(seed);
  const slopeX = (random() - 0.5) * 0.65;
  const slopeY = (random() - 0.5) * 0.65;
  const heights = [];
  for (let r = 0; r < size; r += 1) {
    const row = [];
    for (let c = 0; c < size; c += 1) {
      const nx = c / Math.max(1, size - 1);
      const ny = r / Math.max(1, size - 1);
      const broad = valueNoise(nx, ny, 2.15, seed);
      const detail = valueNoise(nx, ny, 4.4, seed ^ 0x9e3779b9);
      const grain = valueNoise(nx, ny, 8.2, seed ^ 0x85ebca6b);
      const ridge = 1 - Math.abs(2 * valueNoise(nx, ny, 1.35, seed ^ 0xc2b2ae35) - 1);
      const elevation = broad * 0.46 + detail * 0.24 + grain * 0.08 + ridge * 0.22
        + (nx - 0.5) * slopeX + (ny - 0.5) * slopeY;
      row.push(Math.max(1, Math.min(9, Math.round(1 + elevation * 8))));
    }
    heights.push(row);
  }
  return heights;
}

export function reverseFlowTargets(terrain) {
  const rows = terrain.length;
  const columns = terrain[0].length;
  const visitFrom = (starts) => {
    const visited = Array.from({ length: rows }, () => Array(columns).fill(false));
    const queue = [];
    for (const [r, c] of starts) {
      if (!visited[r][c]) {
        visited[r][c] = true;
        queue.push([r, c]);
      }
    }
    for (let head = 0; head < queue.length; head += 1) {
      const [r, c] = queue[head];
      for (const [dr, dc] of directions) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nc < 0 || nr >= rows || nc >= columns || visited[nr][nc]) continue;
        if (terrain[nr][nc] < terrain[r][c]) continue;
        visited[nr][nc] = true;
        queue.push([nr, nc]);
      }
    }
    return visited;
  };
  const pacificStarts = [];
  const atlanticStarts = [];
  for (let r = 0; r < rows; r += 1) {
    pacificStarts.push([r, 0]);
    atlanticStarts.push([r, columns - 1]);
  }
  for (let c = 0; c < columns; c += 1) {
    pacificStarts.push([0, c]);
    atlanticStarts.push([rows - 1, c]);
  }
  const pacific = visitFrom(pacificStarts);
  const atlantic = visitFrom(atlanticStarts);
  const targets = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < columns; c += 1) {
      if (pacific[r][c] && atlantic[r][c]) targets.push({ r, c });
    }
  }
  return targets;
}

function dijkstra(terrain, source) {
  const rows = terrain.length;
  const columns = terrain[0].length;
  const count = rows * columns;
  const distances = new Float64Array(count);
  distances.fill(Number.POSITIVE_INFINITY);
  const previous = new Int32Array(count);
  previous.fill(-1);
  const used = new Uint8Array(count);
  const sourceIndex = source.r * columns + source.c;
  distances[sourceIndex] = 0;
  for (let step = 0; step < count; step += 1) {
    let current = -1;
    let best = Number.POSITIVE_INFINITY;
    for (let index = 0; index < count; index += 1) {
      if (!used[index] && distances[index] < best) {
        best = distances[index];
        current = index;
      }
    }
    if (current < 0) break;
    used[current] = 1;
    const r = Math.floor(current / columns);
    const c = current % columns;
    for (const [dr, dc] of directions) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nc < 0 || nr >= rows || nc >= columns) continue;
      const next = nr * columns + nc;
      const moveCost = terrain[nr][nc] > terrain[r][c] ? 2 : 1;
      const candidate = best + moveCost;
      if (candidate < distances[next]) {
        distances[next] = candidate;
        previous[next] = current;
      }
    }
  }
  return { distances, previous };
}

function pathTo(run, destination, columns) {
  const result = [];
  let cursor = destination.r * columns + destination.c;
  while (cursor >= 0) {
    result.push({ r: Math.floor(cursor / columns), c: cursor % columns });
    cursor = run.previous[cursor];
  }
  return result.reverse();
}

export function solveMinimumRoute(terrain, allTargets) {
  const start = { r: 0, c: 0 };
  const targets = allTargets.filter((target) => target.r !== 0 || target.c !== 0);
  if (targets.length === 0) return { minimumEnergy: 0, optimalPath: [start], targetOrder: [] };
  if (targets.length > 18) throw new Error(`Held-Karp target cap exceeded: ${targets.length}`);
  const points = [start, ...targets];
  const runs = points.map((point) => dijkstra(terrain, point));
  const pointCount = targets.length;
  const maskCount = 1 << pointCount;
  const dp = new Float64Array(maskCount * pointCount);
  dp.fill(Number.POSITIVE_INFINITY);
  const parent = new Int16Array(maskCount * pointCount);
  parent.fill(-1);
  for (let index = 0; index < pointCount; index += 1) {
    const target = targets[index];
    dp[(1 << index) * pointCount + index] = runs[0].distances[target.r * terrain.length + target.c];
  }
  for (let mask = 1; mask < maskCount; mask += 1) {
    for (let end = 0; end < pointCount; end += 1) {
      if ((mask & (1 << end)) === 0) continue;
      const current = dp[mask * pointCount + end];
      if (!Number.isFinite(current)) continue;
      for (let next = 0; next < pointCount; next += 1) {
        if (mask & (1 << next)) continue;
        const destination = targets[next];
        const distance = runs[end + 1].distances[destination.r * terrain.length + destination.c];
        const nextMask = mask | (1 << next);
        const slot = nextMask * pointCount + next;
        if (current + distance < dp[slot]) {
          dp[slot] = current + distance;
          parent[slot] = end;
        }
      }
    }
  }
  const fullMask = maskCount - 1;
  let finalTarget = 0;
  for (let index = 1; index < pointCount; index += 1) {
    if (dp[fullMask * pointCount + index] < dp[fullMask * pointCount + finalTarget]) finalTarget = index;
  }
  const minimumEnergy = dp[fullMask * pointCount + finalTarget];
  const reversedOrder = [];
  let mask = fullMask;
  let cursor = finalTarget;
  while (cursor >= 0) {
    reversedOrder.push(cursor);
    const slot = mask * pointCount + cursor;
    const previousTarget = parent[slot];
    mask ^= 1 << cursor;
    cursor = previousTarget;
  }
  const order = reversedOrder.reverse();
  const optimalPath = [start];
  let sourcePoint = 0;
  for (const targetIndex of order) {
    const segment = pathTo(runs[sourcePoint], targets[targetIndex], terrain.length);
    optimalPath.push(...segment.slice(1));
    sourcePoint = targetIndex + 1;
  }
  const targetOrder = order.map((index) => targets[index]);
  return { minimumEnergy, optimalPath, targetOrder };
}

function directionsForPath(path) {
  return path.slice(1).map((cell, index) => {
    const previous = path[index];
    if (cell.r < previous.r) return 'up';
    if (cell.r > previous.r) return 'down';
    if (cell.c < previous.c) return 'left';
    return 'right';
  });
}

export function timeLimitForSize(size) {
  // Short, steadily increasing rounds: 3x3 = 0:45 through 9x9 = 4:00.
  return [45, 75, 105, 135, 165, 195, 240][Math.max(0, Math.min(6, size - 3))];
}

function createLevel(id, volume, terrain, attempt) {
  const targets = reverseFlowTargets(terrain);
  const solution = solveMinimumRoute(terrain, targets);
  const optimalMoves = directionsForPath(solution.optimalPath);
  return {
    id,
    volume,
    title: titles[id - 1],
    subtitle: volume === 4 ? 'A Summit expedition' : `${terrain.length}×${terrain.length} topographic route`,
    difficulty: difficulty(id),
    terrain,
    targets,
    minimumEnergy: solution.minimumEnergy,
    timeLimit: id === 1 || id === 6 ? 150 : timeLimitForSize(terrain.length),
    optimalMoves,
    optimalTargetOrder: solution.targetOrder,
    rewardCoins: 35 + id * 5,
    generatorSeed: attempt,
  };
}

async function generate() {
  await mkdir(outputDirectory, { recursive: true });
  let nextId = 1;
  const summaries = [];
  for (const plan of volumePlans) {
    const levels = [];
    const fingerprints = new Set();
    for (let index = 0; index < plan.count; index += 1) {
      const id = nextId;
      const size = plan.sizes[index];
      let accepted = null;
      for (let attemptIndex = 0; attemptIndex < 40000 && !accepted; attemptIndex += 1) {
        const attempt = (id * 0x9e3779b1 + attemptIndex * 0x85ebca77) >>> 0;
        const terrain = id <= authoredTerrains.length && attemptIndex === 0
          ? authoredTerrains[id - 1]
          : synthesizeTerrain(size, attempt);
        const targets = reverseFlowTargets(terrain);
        const easedMin = id <= 3 ? 1 : plan.minTargets;
        if (targets.length < easedMin || targets.length > plan.maxTargets) continue;
        const fingerprint = terrain.flat().join('');
        if (fingerprints.has(fingerprint)) continue;
        try {
          const candidate = createLevel(id, plan.volume, terrain, attempt);
          if (candidate.minimumEnergy <= 0 || candidate.optimalMoves.length > size * size * 4) continue;
          accepted = candidate;
          fingerprints.add(fingerprint);
        } catch {
          // Reject impractical target sets and continue deterministic sampling.
        }
      }
      if (!accepted) throw new Error(`Unable to generate level ${id}.`);
      levels.push(accepted);
      summaries.push({ id, size, targets: accepted.targets.length, energy: accepted.minimumEnergy, moves: accepted.optimalMoves.length });
      nextId += 1;
    }
    const output = resolve(outputDirectory, `volume-${plan.volume}.json`);
    await writeFile(output, `${JSON.stringify(levels, null, 2)}\n`, 'utf8');
  }
  console.table(summaries);
  console.log(`Generated ${summaries.length} verified levels in ${outputDirectory}`);
}

generate().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
