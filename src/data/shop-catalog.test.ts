import { describe, expect, it } from 'vitest';

import { createDefaultProgress } from '@/state/progress-reducer';

import { COIN_AD_REWARD, levelCoinReward, markerCatalog, themeCatalog, tilePaletteCatalog } from './shop-catalog';

describe('shop catalog and economy', () => {
  it('contains exactly 50 markers, 25 themes, and 15 tile palettes', () => {
    expect(markerCatalog).toHaveLength(50);
    expect(themeCatalog).toHaveLength(25);
    expect(tilePaletteCatalog).toHaveLength(15);
    expect(new Set(markerCatalog.map((marker) => marker.id)).size).toBe(50);
    expect(new Set(markerCatalog.map((marker) => marker.color)).size).toBe(50);
    expect(new Set(themeCatalog.map((theme) => theme.id)).size).toBe(25);
    expect(new Set(tilePaletteCatalog.map((palette) => palette.id)).size).toBe(15);
  });

  it('raises cosmetic prices as the collections become more special', () => {
    const markerPrices = markerCatalog.map((marker) => marker.price);
    const themePrices = themeCatalog.map((theme) => theme.price);
    const palettePrices = tilePaletteCatalog.map((palette) => palette.price);

    expect(markerPrices).toEqual([...markerPrices].sort((a, b) => a - b));
    expect(themePrices).toEqual([...themePrices].sort((a, b) => a - b));
    expect(palettePrices).toEqual([...palettePrices].sort((a, b) => a - b));
    expect(markerPrices.at(-1)).toBeGreaterThan(markerPrices[1]);
    expect(themePrices.at(-1)).toBeGreaterThan(themePrices[1]);
    expect(palettePrices.at(-1)).toBeGreaterThan(palettePrices[1]);
  });

  it('funds exactly 50 percent of the catalog from a complete run when buying cheapest first', () => {
    const completionCoins = Array.from({ length: 50 }, (_, index) => levelCoinReward(index + 1)).reduce((sum, reward) => sum + reward, 0);
    expect(completionCoins).toBeLessThan(8_125);

    let balance = createDefaultProgress().coins + completionCoins;
    let purchased = 0;
    const paidPrices = [...markerCatalog.slice(1), ...themeCatalog.slice(1), ...tilePaletteCatalog.slice(1)].map((item) => item.price).sort((a, b) => a - b);
    for (const price of paidPrices) {
      if (balance < price) break;
      balance -= price;
      purchased += 1;
    }

    expect(purchased + 3).toBe(45);
    expect((purchased + 3) / (markerCatalog.length + themeCatalog.length + tilePaletteCatalog.length)).toBe(0.5);
  });

  it('keeps rewarded coin ads small relative to the cheapest cosmetic', () => {
    const cheapest = Math.min(...markerCatalog.filter((item) => item.price > 0).map((item) => item.price));
    expect(Math.ceil(cheapest / COIN_AD_REWARD)).toBeGreaterThanOrEqual(10);
  });
});
