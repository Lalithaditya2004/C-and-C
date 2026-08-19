import { findDownhillOceanPath } from './engine';
import type { Cell } from './types';

export function invalidContinentReason(terrain: number[][], cell: Cell): string {
  const reachesPacific = findDownhillOceanPath(terrain, cell, 'pacific').length > 0;
  const reachesAtlantic = findDownhillOceanPath(terrain, cell, 'atlantic').length > 0;

  if (reachesPacific && !reachesAtlantic) return 'This tile reaches the Pacific, but not the Atlantic.';
  if (reachesAtlantic && !reachesPacific) return 'This tile reaches the Atlantic, but not the Pacific.';
  return 'This tile has no descending path to either ocean.';
}
