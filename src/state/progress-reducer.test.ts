import { describe, expect, it } from 'vitest';

import { createDefaultProgress, ECONOMY_VERSION, HEART_REGEN_MS, migrateStoredProgress, progressReducer } from './progress-reducer';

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
  it('awards exactly five diamonds only after five completed ads', () => {
    let state = createDefaultProgress();
    for (let index = 0; index < 4; index += 1) state = progressReducer(state, { type: 'watch-diamond-ad' });
    expect(state).toMatchObject({ adProgress: 4, diamonds: 0 });
    state = progressReducer(state, { type: 'watch-diamond-ad' });
    expect(state).toMatchObject({ adProgress: 0, diamonds: 5 });
  });

  it('charges one diamond for either stored hint', () => {
    const funded = { ...createDefaultProgress(), diamonds: 2 };
    const survey = progressReducer(funded, { type: 'buy-hint', hint: 'survey' });
    expect(survey).toMatchObject({ diamonds: 1, surveyHints: 3, trailHints: 1 });
    const trail = progressReducer(survey, { type: 'buy-hint', hint: 'trail' });
    expect(trail).toMatchObject({ diamonds: 0, surveyHints: 3, trailHints: 2 });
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
    const funded = { ...createDefaultProgress(), coins: 1_000, diamonds: 100 };
    const standard = progressReducer(funded, { type: 'buy-marker', marker: 'sun' });
    expect(standard).toMatchObject({ coins: 920, diamonds: 100, selectedMarker: 'sun' });

    const exotic = progressReducer(standard, { type: 'buy-marker', marker: 'electric-blue' });
    expect(exotic).toMatchObject({ coins: 920, diamonds: 85, selectedMarker: 'electric-blue' });

    const themed = progressReducer(exotic, { type: 'buy-theme', theme: 'coastal-mist' });
    expect(themed).toMatchObject({ coins: 920, diamonds: 75, selectedTheme: 'coastal-mist' });

    const palette = progressReducer(themed, { type: 'buy-tile-palette', palette: 'river-stone' });
    expect(palette).toMatchObject({ coins: 920, diamonds: 65, selectedTilePalette: 'river-stone' });
  });

  it('migrates legacy purchasing power and retired hint-ad progress exactly once', () => {
    const migrated = migrateStoredProgress({
      diamonds: 3,
      adProgress: 4,
      surveyHints: 2,
      trailHints: 1,
      surveyAdProgress: 2,
      trailAdProgress: 7,
    });
    expect(migrated).toMatchObject({
      economyVersion: ECONOMY_VERSION,
      diamonds: 15,
      adProgress: 4,
      surveyHints: 4,
      trailHints: 8,
    });
    expect(migrateStoredProgress(migrated)).toMatchObject({
      diamonds: 15,
      surveyHints: 4,
      trailHints: 8,
    });
  });

  it('starts with a small onboarding hint allowance but no free currency', () => {
    expect(createDefaultProgress()).toMatchObject({ economyVersion: ECONOMY_VERSION, coins: 0, diamonds: 0, surveyHints: 2, trailHints: 1 });
  });
});

describe('local Time Trial records', () => {
  it('keeps the highest score and furthest round independently', () => {
    const defaults = createDefaultProgress();
    const first = progressReducer(defaults, { type: 'record-time-trial', score: 1_250, round: 4 });
    const higherScore = progressReducer(first, { type: 'record-time-trial', score: 1_800, round: 3 });
    const furtherRound = progressReducer(higherScore, { type: 'record-time-trial', score: 1_400, round: 6 });
    expect(furtherRound).toMatchObject({ timeTrialBestScore: 1_800, timeTrialBestRound: 6 });
  });

  it('migrates missing or invalid records safely', () => {
    expect(migrateStoredProgress({ timeTrialBestScore: -50, timeTrialBestRound: 3.9 }))
      .toMatchObject({ timeTrialBestScore: 0, timeTrialBestRound: 3 });
  });
});
