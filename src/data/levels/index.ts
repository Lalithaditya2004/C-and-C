import volume1 from './volume-1.json';
import volume2 from './volume-2.json';
import volume3 from './volume-3.json';
import volume4 from './volume-4.json';

import type { Level } from '@/game/types';
import { levelCoinReward } from '@/data/shop-catalog';

const generatedLevels = [...volume1, ...volume2, ...volume3, ...volume4] as Level[];

// Cosmetic progression is balanced independently from terrain generation.
export const levels = generatedLevels.map((level) => ({ ...level, rewardCoins: levelCoinReward(level.id) }));

export function getLevel(id: number): Level {
  return levels.find((level) => level.id === id) ?? levels[0];
}
