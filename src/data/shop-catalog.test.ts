import { describe, expect, it } from 'vitest';

import {
  COIN_AD_REWARD,
  DIAMOND_AD_REWARD,
  DIAMOND_ADS_REQUIRED,
  EXOTIC_MARKER_COUNT,
  LEVEL_COIN_REWARDS,
  hintProducts,
  levelCoinReward,
  markerCatalog,
  themeCatalog,
  tilePaletteCatalog,
} from './shop-catalog';

describe('scarcity economy contract', () => {
  it('awards five diamonds only at the end of a five-ad streak', () => {
    expect(DIAMOND_ADS_REQUIRED).toBe(5);
    expect(DIAMOND_AD_REWARD).toBe(5);
  });

  it('defines the exact slow coin drip for all 50 levels', () => {
    expect(LEVEL_COIN_REWARDS).toHaveLength(50);
    expect(LEVEL_COIN_REWARDS).toEqual([
      12, 12, 12, 12, 12, 13, 13, 13, 13, 13,
      14, 14, 14, 14, 14, 15, 15, 15, 15, 15,
      16, 16, 16, 16, 16, 17, 17, 17, 17, 17,
      18, 18, 18, 18, 18, 19, 19, 19, 19, 19,
      20, 20, 20, 20, 20, 21, 21, 21, 21, 21,
    ]);
    expect(Array.from({ length: 50 }, (_, index) => levelCoinReward(index + 1))).toEqual(LEVEL_COIN_REWARDS);
    expect(LEVEL_COIN_REWARDS.reduce((sum, reward) => sum + reward, 0)).toBe(825);
    expect(levelCoinReward(0)).toBe(0);
    expect(levelCoinReward(51)).toBe(0);
  });

  it('keeps every theme and tile palette diamond-only', () => {
    expect(themeCatalog).toHaveLength(25);
    expect(tilePaletteCatalog).toHaveLength(15);
    expect(themeCatalog.every((item) => item.currency === 'diamonds')).toBe(true);
    expect(tilePaletteCatalog.every((item) => item.currency === 'diamonds')).toBe(true);
  });

  it('gates exactly the final ten markers behind diamonds', () => {
    expect(markerCatalog).toHaveLength(50);
    const exotic = markerCatalog.filter((marker) => marker.tier === 'exotic');
    expect(exotic).toHaveLength(EXOTIC_MARKER_COUNT);
    expect(markerCatalog.slice(-EXOTIC_MARKER_COUNT)).toEqual(exotic);
    expect(exotic.every((marker) => marker.currency === 'diamonds')).toBe(true);
    expect(markerCatalog.slice(0, -EXOTIC_MARKER_COUNT).every((marker) => marker.currency === 'coins')).toBe(true);
  });

  it('prices both stored hints at one diamond with no Supplies ad path', () => {
    for (const product of Object.values(hintProducts)) {
      expect(product.diamondPrice).toBe(1);
      expect('adsRequired' in product).toBe(false);
    }
  });

  it('scales every paid diamond cosmetic by five while keeping free defaults', () => {
    const diamondCosmetics = [
      ...markerCatalog.filter((item) => item.currency === 'diamonds'),
      ...themeCatalog,
      ...tilePaletteCatalog,
    ];
    expect(diamondCosmetics.filter((item) => item.price > 0).every((item) => item.price % 5 === 0)).toBe(true);
    expect(themeCatalog.at(-1)?.price).toBe(90);
    expect(tilePaletteCatalog.at(-1)?.price).toBe(70);
    expect(markerCatalog.at(-1)?.price).toBe(60);
  });

  it('requires at least ten coin ads for the cheapest paid standard marker', () => {
    const cheapest = Math.min(...markerCatalog.filter((item) => item.price > 0 && item.currency === 'coins').map((item) => item.price));
    expect(Math.ceil(cheapest / COIN_AD_REWARD)).toBeGreaterThanOrEqual(10);
  });
});
