export const MAX_HEARTS = 10;
export const HEART_REGEN_MS = 10 * 60_000;

export type MarkerStyle = 'graphite' | 'sun' | 'glacier' | 'orchid';

export type GameSettings = {
  sound: boolean;
  haptics: boolean;
  reduceMotion: boolean;
};

export type GameProgress = {
  hearts: number;
  heartAnchor: number;
  coins: number;
  diamonds: number;
  adProgress: number;
  completedLevels: number[];
  tutorialLevelsSeen: number[];
  developerMode: boolean;
  ownedMarkers: MarkerStyle[];
  selectedMarker: MarkerStyle;
  settings: GameSettings;
};

export const createDefaultProgress = (): GameProgress => ({
  hearts: MAX_HEARTS,
  heartAnchor: Date.now(),
  coins: 180,
  diamonds: 0,
  adProgress: 0,
  completedLevels: [],
  tutorialLevelsSeen: [],
  developerMode: false,
  ownedMarkers: ['graphite'],
  selectedMarker: 'graphite',
  settings: { sound: true, haptics: true, reduceMotion: false },
});

export type ProgressAction =
  | { type: 'tick'; now: number }
  | { type: 'spend-heart'; now: number }
  | { type: 'complete-level'; level: number; reward: number }
  | { type: 'spend-diamond' }
  | { type: 'watch-diamond-ad' }
  | { type: 'watch-heart-ad'; now: number }
  | { type: 'see-tutorial'; level: number }
  | { type: 'toggle-developer-mode' }
  | { type: 'toggle-setting'; key: keyof GameSettings }
  | { type: 'buy-marker'; marker: MarkerStyle; price: number }
  | { type: 'select-marker'; marker: MarkerStyle }
  | { type: 'reset' };

export function regenerateHearts(state: GameProgress, now: number): GameProgress {
  if (state.hearts >= MAX_HEARTS) {
    return state.heartAnchor === now ? state : { ...state, heartAnchor: now };
  }
  const elapsed = Math.max(0, now - state.heartAnchor);
  const gained = Math.floor(elapsed / HEART_REGEN_MS);
  if (gained <= 0) return state;
  const hearts = Math.min(MAX_HEARTS, state.hearts + gained);
  return {
    ...state,
    hearts,
    heartAnchor: hearts === MAX_HEARTS ? now : state.heartAnchor + gained * HEART_REGEN_MS,
  };
}

export function progressReducer(state: GameProgress, action: ProgressAction): GameProgress {
  switch (action.type) {
    case 'tick':
      return regenerateHearts(state, action.now);
    case 'spend-heart': {
      const current = regenerateHearts(state, action.now);
      if (current.hearts <= 0) return current;
      return {
        ...current,
        hearts: current.hearts - 1,
        heartAnchor: current.hearts === MAX_HEARTS ? action.now : current.heartAnchor,
      };
    }
    case 'complete-level':
      if (state.completedLevels.includes(action.level)) return state;
      return {
        ...state,
        coins: state.coins + action.reward,
        completedLevels: [...state.completedLevels, action.level].sort((a, b) => a - b),
      };
    case 'spend-diamond':
      return state.diamonds > 0 ? { ...state, diamonds: state.diamonds - 1 } : state;
    case 'watch-diamond-ad': {
      const adProgress = state.adProgress + 1;
      return adProgress >= 5
        ? { ...state, adProgress: 0, diamonds: state.diamonds + 5 }
        : { ...state, adProgress };
    }
    case 'watch-heart-ad':
      if (state.hearts >= MAX_HEARTS) return state;
      return {
        ...state,
        hearts: state.hearts + 1,
        heartAnchor: state.hearts + 1 === MAX_HEARTS ? action.now : state.heartAnchor,
      };
    case 'see-tutorial':
      return state.tutorialLevelsSeen.includes(action.level)
        ? state
        : { ...state, tutorialLevelsSeen: [...state.tutorialLevelsSeen, action.level] };
    case 'toggle-developer-mode':
      return { ...state, developerMode: !state.developerMode };
    case 'toggle-setting':
      return { ...state, settings: { ...state.settings, [action.key]: !state.settings[action.key] } };
    case 'buy-marker':
      if (state.coins < action.price || state.ownedMarkers.includes(action.marker)) return state;
      return {
        ...state,
        coins: state.coins - action.price,
        ownedMarkers: [...state.ownedMarkers, action.marker],
        selectedMarker: action.marker,
      };
    case 'select-marker':
      return state.ownedMarkers.includes(action.marker) ? { ...state, selectedMarker: action.marker } : state;
    case 'reset':
      return createDefaultProgress();
    default:
      return state;
  }
}
