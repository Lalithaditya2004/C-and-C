import { describe, expect, it } from 'vitest';

import { attemptMove, cellKey, routeEnergy } from './engine';
import { generateTimeTrialLevel, timeTrialSize } from './time-trial-generator';

describe('Time Trial terrain', () => {
  it('grows from 3×3 to 9×9 and stays endless at the largest size', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 40].map(timeTrialSize)).toEqual([3, 4, 5, 6, 7, 8, 9, 9]);
  });

  it('deterministically generates a solvable round with an exact hint route', () => {
    const level = generateTimeTrialLevel(3, 0x12345678);
    const repeated = generateTimeTrialLevel(3, 0x12345678);
    expect(repeated.terrain).toEqual(level.terrain);
    expect(repeated.targets).toEqual(level.targets);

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
  });

  it('keeps producing playable 9×9 terrain in later rounds', () => {
    const level = generateTimeTrialLevel(40, 0x5eedc0de);
    expect(level.terrain).toHaveLength(9);
    expect(level.targets.length).toBeGreaterThan(0);
    expect(level.minimumEnergy).toBeGreaterThan(0);
  });
});
