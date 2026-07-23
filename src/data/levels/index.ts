import volume1 from './volume-1.json';
import volume2 from './volume-2.json';
import volume3 from './volume-3.json';
import volume4 from './volume-4.json';

import type { Level } from '@/game/types';
import { levelCoinReward } from '@/data/shop-catalog';

const generatedLevels = [...volume1, ...volume2, ...volume3, ...volume4] as Level[];

const standardTimeBySize = new Map([
  [3, 45],
  [4, 75],
  [5, 105],
  [6, 135],
  [7, 165],
  [8, 195],
  [9, 240],
]);

// Cosmetic progression is balanced independently from terrain generation.
export const levels = generatedLevels.map((level) => ({
  ...level,
  rewardCoins: levelCoinReward(level.id),
  timeLimit: level.id === 1 || level.id === 6
    ? level.timeLimit
    : (standardTimeBySize.get(level.terrain.length) ?? level.timeLimit),
}));

export function getLevel(id: number): Level {
  return levels.find((level) => level.id === id) ?? levels[0];
}
