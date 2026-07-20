import type { Cell, Direction, Level } from './types';

export const directionDelta: Record<Direction, Cell> = {
  up: { r: -1, c: 0 },
  down: { r: 1, c: 0 },
  left: { r: 0, c: -1 },
  right: { r: 0, c: 1 },
};

export const cellKey = (cell: Cell) => `${cell.r},${cell.c}`;

export function moveCost(terrain: number[][], from: Cell, to: Cell): 1 | 2 {
  return terrain[to.r][to.c] > terrain[from.r][from.c] ? 2 : 1;
}

export function attemptMove(level: Level, position: Cell, direction: Direction) {
  const delta = directionDelta[direction];
  const next = { r: position.r + delta.r, c: position.c + delta.c };
  const size = level.terrain.length;
  if (next.r < 0 || next.c < 0 || next.r >= size || next.c >= size) return null;
  return { position: next, cost: moveCost(level.terrain, position, next) };
}

export function terrainColor(height: number, palette: readonly string[] = ['#0D9488', '#0284C7', '#6366F1', '#A855F7', '#EC4899']): string {
  if (height <= 2) return palette[0];
  if (height <= 4) return palette[1];
  if (height <= 6) return palette[2];
  if (height <= 8) return palette[3];
  return palette[4];
}

export type Ocean = 'pacific' | 'atlantic';

export function findDownhillOceanPath(terrain: number[][], source: Cell, ocean: Ocean): Cell[] {
  const size = terrain.length;
  const sourceKey = cellKey(source);
  const queue: Cell[] = [source];
  const previous = new Map<string, string | null>([[sourceKey, null]]);
  const preferredDirections: Direction[] = ocean === 'pacific'
    ? ['up', 'left', 'right', 'down']
    : ['down', 'right', 'left', 'up'];
  const touchesOcean = (cell: Cell) => ocean === 'pacific'
    ? cell.r === 0 || cell.c === 0
    : cell.r === size - 1 || cell.c === size - 1;

  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const current = queue[cursor];
    if (touchesOcean(current)) {
      const path: Cell[] = [];
      let key: string | null = cellKey(current);
      while (key) {
        const [r, c] = key.split(',').map(Number);
        path.push({ r, c });
        key = previous.get(key) ?? null;
      }
      return path.reverse();
    }

    for (const direction of preferredDirections) {
      const delta = directionDelta[direction];
      const next = { r: current.r + delta.r, c: current.c + delta.c };
      if (next.r < 0 || next.c < 0 || next.r >= size || next.c >= size) continue;
      if (terrain[next.r][next.c] > terrain[current.r][current.c]) continue;
      const key = cellKey(next);
      if (previous.has(key)) continue;
      previous.set(key, cellKey(current));
      queue.push(next);
    }
  }

  return [];
}

export function routeEnergy(level: Level, directions: Direction[]): number {
  let position = { r: 0, c: 0 };
  let energy = 0;
  for (const direction of directions) {
    const result = attemptMove(level, position, direction);
    if (!result) throw new Error(`Invalid ${direction} move from ${cellKey(position)}.`);
    position = result.position;
    energy += result.cost;
  }
  return energy;
}
