import { describe, expect, it } from 'vitest';

import { createDefaultProgress, HEART_REGEN_MS, progressReducer } from './progress-reducer';

describe('heart economy', () => {
  it('regenerates exactly one heart every ten minutes', () => {
    const state = { ...createDefaultProgress(), hearts: 4, heartAnchor: 1_000 };
    expect(progressReducer(state, { type: 'tick', now: 1_000 + HEART_REGEN_MS - 1 }).hearts).toBe(4);
    expect(progressReducer(state, { type: 'tick', now: 1_000 + HEART_REGEN_MS }).hearts).toBe(5);
  });

  it('does not refresh global state when full hearts have nothing to regenerate', () => {
    const state = createDefaultProgress();
    expect(progressReducer(state, { type: 'tick', now: state.heartAnchor + 5_000 })).toBe(state);
  });
});

describe('tamper-resistant economy transactions', () => {
  it('awards exactly one diamond only after five completed ads', () => {
    let state = createDefaultProgress();
    for (let index = 0; index < 4; index += 1) state = progressReducer(state, { type: 'watch-diamond-ad' });
    expect(state).toMatchObject({ adProgress: 4, diamonds: 0 });
    state = progressReducer(state, { type: 'watch-diamond-ad' });
    expect(state).toMatchObject({ adProgress: 0, diamonds: 1 });
  });

  it('requires five survey ads and ten trail ads per hint', () => {
    let survey = createDefaultProgress();
    for (let index = 0; index < 4; index += 1) survey = progressReducer(survey, { type: 'watch-hint-ad', hint: 'survey' });
    expect(survey).toMatchObject({ surveyAdProgress: 4, surveyHints: 2 });
    survey = progressReducer(survey, { type: 'watch-hint-ad', hint: 'survey' });
    expect(survey).toMatchObject({ surveyAdProgress: 0, surveyHints: 3 });

    let trail = createDefaultProgress();
    for (let index = 0; index < 10; index += 1) trail = progressReducer(trail, { type: 'watch-hint-ad', hint: 'trail' });
    expect(trail).toMatchObject({ trailAdProgress: 0, trailHints: 2 });
  });

  it('derives level rewards internally and never pays the same level twice', () => {
    const defaultState = createDefaultProgress();
    const paid = progressReducer(defaultState, { type: 'complete-level', level: 1 });
    expect(paid.coins).toBe(12);
    expect(progressReducer(paid, { type: 'complete-level', level: 1 })).toBe(paid);
    expect(progressReducer(defaultState, { type: 'complete-level', level: 50 })).toBe(defaultState);
    expect(progressReducer(defaultState, { type: 'complete-level', level: 999 })).toBe(defaultState);
  });

  it('charges authoritative catalog prices and currencies', () => {
    const funded = { ...createDefaultProgress(), coins: 1_000, diamonds: 20 };
    const standard = progressReducer(funded, { type: 'buy-marker', marker: 'sun' });
    expect(standard).toMatchObject({ coins: 920, diamonds: 20, selectedMarker: 'sun' });

    const exotic = progressReducer(standard, { type: 'buy-marker', marker: 'electric-blue' });
    expect(exotic).toMatchObject({ coins: 920, diamonds: 17, selectedMarker: 'electric-blue' });

    const themed = progressReducer(exotic, { type: 'buy-theme', theme: 'coastal-mist' });
    expect(themed).toMatchObject({ coins: 920, diamonds: 15, selectedTheme: 'coastal-mist' });

    const palette = progressReducer(themed, { type: 'buy-tile-palette', palette: 'river-stone' });
    expect(palette).toMatchObject({ coins: 920, diamonds: 13, selectedTilePalette: 'river-stone' });
  });

  it('starts with a small onboarding hint allowance but no free currency', () => {
    expect(createDefaultProgress()).toMatchObject({ coins: 0, diamonds: 0, surveyHints: 2, trailHints: 1 });
  });
});
