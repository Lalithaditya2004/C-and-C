import volume1 from './volume-1.json';
import volume2 from './volume-2.json';
import volume3 from './volume-3.json';
import volume4 from './volume-4.json';

import type { Level } from '@/game/types';

export const levels = [...volume1, ...volume2, ...volume3, ...volume4] as Level[];

export function getLevel(id: number): Level {
  return levels.find((level) => level.id === id) ?? levels[0];
}
