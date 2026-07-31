import 'expo-sqlite/localStorage/install';

import { createContext, use, useEffect, useMemo, useReducer, type ReactNode } from 'react';

import { levels } from '@/data/levels';

import {
  createDefaultProgress,
  HEART_REGEN_MS,
  MAX_HEARTS,
  progressReducer,
  type GameProgress,
  type ProgressAction,
} from './progress-reducer';

const STORAGE_KEY = 'continental-connect:v1:progress';

type GameStateValue = {
  progress: GameProgress;
  dispatch: React.Dispatch<ProgressAction>;
  nextLevel: number;
  isLevelUnlocked: (level: number) => boolean;
};

const GameStateContext = createContext<GameStateValue | null>(null);

function loadProgress(): GameProgress {
  const defaults = createDefaultProgress();
  try {
    const stored = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!stored) return defaults;
    const parsed = JSON.parse(stored) as Partial<GameProgress> & {
      ownedPalettes?: GameProgress['ownedThemes'];
      selectedPalette?: GameProgress['selectedTheme'];
    };
    return {
      ...defaults,
      ...parsed,
      ownedThemes: parsed.ownedThemes ?? parsed.ownedPalettes ?? defaults.ownedThemes,
      selectedTheme: parsed.selectedTheme ?? parsed.selectedPalette ?? defaults.selectedTheme,
      ownedTilePalettes: parsed.ownedTilePalettes ?? defaults.ownedTilePalettes,
      selectedTilePalette: parsed.selectedTilePalette ?? defaults.selectedTilePalette,
      settings: { ...defaults.settings, ...parsed.settings },
      heartAnchor: typeof parsed.heartAnchor === 'number' ? parsed.heartAnchor : Date.now(),
    };
  } catch {
    return defaults;
  }
}

export function GameStateProvider({ children }: { children: ReactNode }) {
  const [progress, dispatch] = useReducer(progressReducer, undefined, loadProgress);

  useEffect(() => {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(progress));
  }, [progress]);

  useEffect(() => {
    if (progress.hearts >= MAX_HEARTS) return;
    const now = Date.now();
    const nextHeartAt = progress.heartAnchor + HEART_REGEN_MS;
    const timer = setTimeout(
      () => dispatch({ type: 'tick', now: Date.now() }),
      Math.max(0, nextHeartAt - now),
    );
    return () => clearTimeout(timer);
  }, [progress.heartAnchor, progress.hearts]);

  const value = useMemo<GameStateValue>(() => {
    const completed = new Set(progress.completedLevels);
    const nextLevel = levels.find((level) => !completed.has(level.id))?.id ?? 50;
    return {
      progress,
      dispatch,
      nextLevel,
      isLevelUnlocked: (level) => progress.developerMode || level === 1 || completed.has(level - 1),
    };
  }, [progress]);

  return <GameStateContext.Provider value={value}>{children}</GameStateContext.Provider>;
}

export function useGameState() {
  const state = use(GameStateContext);
  if (!state) throw new Error('useGameState must be used inside GameStateProvider.');
  return state;
}
