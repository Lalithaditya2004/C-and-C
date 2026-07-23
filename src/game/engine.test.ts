import { describe, expect, it } from 'vitest';

import { levels } from '@/data/levels';

import { attemptMove, cellKey, findDownhillOceanPath, routeEnergy } from './engine';
import { isPerfectRoutePrefix, nextOptimalContinent } from './hint-solver';

describe('generated continental routes', () => {
  it('contains exactly 50 levels split 15/15/15/5', () => {
    expect(levels).toHaveLength(50);
    expect([1, 2, 3, 4].map((volume) => levels.filter((level) => level.volume === volume).length))
      .toEqual([15, 15, 15, 5]);
  });

  it('increases timers from 0:45 to 4:00, with extra time for tutorials', () => {
    const expected = new Map([[3, 45], [4, 75], [5, 105], [6, 135], [7, 165], [8, 195], [9, 240]]);
    for (const level of levels) {
      expect(level.timeLimit).toBe(level.id === 1 || level.id === 6 ? 150 : expected.get(level.terrain.length));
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

  it('provides real downhill-or-level animation paths from every continent to both oceans', () => {
    for (const level of levels) {
      const size = level.terrain.length;
      for (const target of level.targets) {
        const pacific = findDownhillOceanPath(level.terrain, target, 'pacific');
        const atlantic = findDownhillOceanPath(level.terrain, target, 'atlantic');
        expect(pacific[0]).toEqual(target);
        expect(atlantic[0]).toEqual(target);
        expect(pacific.at(-1)!.r === 0 || pacific.at(-1)!.c === 0).toBe(true);
        expect(atlantic.at(-1)!.r === size - 1 || atlantic.at(-1)!.c === size - 1).toBe(true);
        for (const path of [pacific, atlantic]) {
          for (let index = 1; index < path.length; index += 1) {
            expect(level.terrain[path[index].r][path[index].c]).toBeLessThanOrEqual(level.terrain[path[index - 1].r][path[index - 1].c]);
          }
        }
      }
    }
  });
});

describe('hint route safeguards', () => {
  const level = levels[0];

  it('recognizes only prefixes of the stored perfect route', () => {
    expect(isPerfectRoutePrefix(level, [])).toBe(true);
    expect(isPerfectRoutePrefix(level, level.optimalMoves.slice(0, 3))).toBe(true);
    const wrong = level.optimalMoves[0] === 'right' ? 'down' : 'right';
    expect(isPerfectRoutePrefix(level, [wrong])).toBe(false);
  });

  it('reveals continents in optimal visit order', () => {
    const first = nextOptimalContinent(level, new Set());
    expect(first).toEqual(level.optimalTargetOrder[0]);
    const collected = new Set([`${first?.r},${first?.c}`]);
    expect(nextOptimalContinent(level, collected)).toEqual(level.optimalTargetOrder[1] ?? null);
  });
});
