import { describe, expect, it } from 'vitest';

import { levels } from '@/data/levels';

import { attemptMove, cellKey, routeEnergy } from './engine';

describe('generated continental routes', () => {
  it('contains exactly 50 levels split 15/15/15/5', () => {
    expect(levels).toHaveLength(50);
    expect([1, 2, 3, 4].map((volume) => levels.filter((level) => level.volume === volume).length))
      .toEqual([15, 15, 15, 5]);
  });

  it('uses one timer per grid size from 1:00 through 10:00', () => {
    const expected = new Map([[3, 60], [4, 150], [5, 240], [6, 330], [7, 420], [8, 510], [9, 600]]);
    for (const level of levels) {
      expect(level.timeLimit).toBe(expected.get(level.terrain.length));
    }
  });

  it('stores valid optimal paths with exact energy and all targets visited', () => {
    for (const level of levels) {
      let position = { r: 0, c: 0 };
      const visited = new Set([cellKey(position)]);
      for (const direction of level.optimalMoves) {
        const result = attemptMove(level, position, direction);
        expect(result).not.toBeNull();
        position = result!.position;
        visited.add(cellKey(position));
      }
      expect(routeEnergy(level, level.optimalMoves)).toBe(level.minimumEnergy);
      expect(level.targets.every((target) => visited.has(cellKey(target)))).toBe(true);
    }
  });
});
