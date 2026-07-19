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
