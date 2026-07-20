import { describe, expect, it } from 'vitest';

import { createDefaultProgress, HEART_REGEN_MS, progressReducer } from './progress-reducer';

describe('heart economy', () => {
  it('regenerates exactly one heart every ten minutes', () => {
    const state = { ...createDefaultProgress(), hearts: 4, heartAnchor: 1_000 };
    expect(progressReducer(state, { type: 'tick', now: 1_000 + HEART_REGEN_MS - 1 }).hearts).toBe(4);
    const regenerated = progressReducer(state, { type: 'tick', now: 1_000 + HEART_REGEN_MS });
    expect(regenerated.hearts).toBe(5);
    expect(regenerated.heartAnchor).toBe(1_000 + HEART_REGEN_MS);
  });

  it('restores one heart from a rewarded ad without exceeding ten', () => {
    const state = { ...createDefaultProgress(), hearts: 0, heartAnchor: 1_000 };
    expect(progressReducer(state, { type: 'watch-heart-ad', now: 2_000 }).hearts).toBe(1);
    const full = createDefaultProgress();
    expect(progressReducer(full, { type: 'watch-heart-ad', now: 2_000 }).hearts).toBe(10);
  });
});

describe('hint and cosmetic economy', () => {
  it('awards five diamonds after the same five-ad streak used in Supplies', () => {
    let state = createDefaultProgress();
    for (let index = 0; index < 4; index += 1) state = progressReducer(state, { type: 'watch-diamond-ad' });
    expect(state.adProgress).toBe(4);
    expect(state.diamonds).toBe(0);

    state = progressReducer(state, { type: 'watch-diamond-ad' });
    expect(state.adProgress).toBe(0);
    expect(state.diamonds).toBe(5);
  });

  it('adds one hint from an ad and spends only available hints', () => {
    const empty = { ...createDefaultProgress(), surveyHints: 0 };
    expect(progressReducer(empty, { type: 'spend-hint', hint: 'survey' }).surveyHints).toBe(0);
    const earned = progressReducer(empty, { type: 'watch-hint-ad', hint: 'survey' });
    expect(earned.surveyHints).toBe(1);
    expect(progressReducer(earned, { type: 'spend-hint', hint: 'survey' }).surveyHints).toBe(0);
  });

  it('buys hint bundles with either currency', () => {
    const state = { ...createDefaultProgress(), coins: 200, diamonds: 3, trailHints: 0 };
    const withCoins = progressReducer(state, { type: 'buy-hints', hint: 'trail', currency: 'coins', price: 140, quantity: 2 });
    expect(withCoins.coins).toBe(60);
    expect(withCoins.trailHints).toBe(2);
    const withDiamonds = progressReducer(withCoins, { type: 'buy-hints', hint: 'trail', currency: 'diamonds', price: 2, quantity: 3 });
    expect(withDiamonds.diamonds).toBe(1);
    expect(withDiamonds.trailHints).toBe(5);
  });

  it('keeps full-app themes separate from gameplay tile palettes', () => {
    const state = { ...createDefaultProgress(), coins: 500 };
    const themed = progressReducer(state, { type: 'buy-theme', theme: 'coastal-mist', price: 90 });
    expect(themed.selectedTheme).toBe('coastal-mist');
    expect(themed.selectedTilePalette).toBe('continental');

    const recolored = progressReducer(themed, { type: 'buy-tile-palette', palette: 'river-stone', price: 85 });
    expect(recolored.selectedTheme).toBe('coastal-mist');
    expect(recolored.selectedTilePalette).toBe('river-stone');
  });
});
