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

export function terrainColor(height: number): string {
  if (height <= 2) return '#0D9488';
  if (height <= 4) return '#0284C7';
  if (height <= 6) return '#6366F1';
  if (height <= 8) return '#A855F7';
  return '#EC4899';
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
