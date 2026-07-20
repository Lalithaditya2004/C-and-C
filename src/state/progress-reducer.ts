import {
  COIN_AD_REWARD,
  DIAMOND_AD_REWARD,
  DIAMOND_ADS_REQUIRED,
  DEFAULT_MARKER,
  DEFAULT_THEME,
  DEFAULT_TILE_PALETTE,
  type HintKind,
  type MarkerStyle,
  type ThemeStyle,
  type TilePaletteStyle,
} from '@/data/shop-catalog';

export const MAX_HEARTS = 10;
export const HEART_REGEN_MS = 10 * 60_000;

export type { HintKind, MarkerStyle, ThemeStyle, TilePaletteStyle } from '@/data/shop-catalog';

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
  surveyHints: number;
  trailHints: number;
  completedLevels: number[];
  tutorialLevelsSeen: number[];
  developerMode: boolean;
  ownedMarkers: MarkerStyle[];
  selectedMarker: MarkerStyle;
  ownedThemes: ThemeStyle[];
  selectedTheme: ThemeStyle;
  ownedTilePalettes: TilePaletteStyle[];
  selectedTilePalette: TilePaletteStyle;
  settings: GameSettings;
};

export const createDefaultProgress = (): GameProgress => ({
  hearts: MAX_HEARTS,
  heartAnchor: Date.now(),
  coins: 240,
  diamonds: 0,
  adProgress: 0,
  surveyHints: 2,
  trailHints: 1,
  completedLevels: [],
  tutorialLevelsSeen: [],
  developerMode: false,
  ownedMarkers: [DEFAULT_MARKER],
  selectedMarker: DEFAULT_MARKER,
  ownedThemes: [DEFAULT_THEME],
  selectedTheme: DEFAULT_THEME,
  ownedTilePalettes: [DEFAULT_TILE_PALETTE],
  selectedTilePalette: DEFAULT_TILE_PALETTE,
  settings: { sound: true, haptics: true, reduceMotion: false },
});

type HintCurrency = 'coins' | 'diamonds';

export type ProgressAction =
  | { type: 'tick'; now: number }
  | { type: 'spend-heart'; now: number }
  | { type: 'complete-level'; level: number; reward: number }
  | { type: 'spend-diamond' }
  | { type: 'watch-diamond-ad' }
  | { type: 'watch-heart-ad'; now: number }
  | { type: 'watch-coin-ad' }
  | { type: 'watch-hint-ad'; hint: HintKind }
  | { type: 'spend-hint'; hint: HintKind }
  | { type: 'buy-hints'; hint: HintKind; currency: HintCurrency; price: number; quantity: number }
  | { type: 'see-tutorial'; level: number }
  | { type: 'toggle-developer-mode' }
  | { type: 'toggle-setting'; key: keyof GameSettings }
  | { type: 'buy-marker'; marker: MarkerStyle; price: number }
  | { type: 'select-marker'; marker: MarkerStyle }
  | { type: 'buy-theme'; theme: ThemeStyle; price: number }
  | { type: 'select-theme'; theme: ThemeStyle }
  | { type: 'buy-tile-palette'; palette: TilePaletteStyle; price: number }
  | { type: 'select-tile-palette'; palette: TilePaletteStyle }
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

function hintInventoryKey(hint: HintKind): 'surveyHints' | 'trailHints' {
  return hint === 'survey' ? 'surveyHints' : 'trailHints';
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
      return adProgress >= DIAMOND_ADS_REQUIRED
        ? { ...state, adProgress: 0, diamonds: state.diamonds + DIAMOND_AD_REWARD }
        : { ...state, adProgress };
    }
    case 'watch-heart-ad':
      if (state.hearts >= MAX_HEARTS) return state;
      return {
        ...state,
        hearts: state.hearts + 1,
        heartAnchor: state.hearts + 1 === MAX_HEARTS ? action.now : state.heartAnchor,
      };
    case 'watch-coin-ad':
      return { ...state, coins: state.coins + COIN_AD_REWARD };
    case 'watch-hint-ad': {
      const key = hintInventoryKey(action.hint);
      return { ...state, [key]: state[key] + 1 };
    }
    case 'spend-hint': {
      const key = hintInventoryKey(action.hint);
      return state[key] > 0 ? { ...state, [key]: state[key] - 1 } : state;
    }
    case 'buy-hints': {
      const key = hintInventoryKey(action.hint);
      if (action.price < 0 || action.quantity <= 0 || state[action.currency] < action.price) return state;
      return {
        ...state,
        [action.currency]: state[action.currency] - action.price,
        [key]: state[key] + action.quantity,
      };
    }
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
    case 'buy-theme':
      if (state.coins < action.price || state.ownedThemes.includes(action.theme)) return state;
      return {
        ...state,
        coins: state.coins - action.price,
        ownedThemes: [...state.ownedThemes, action.theme],
        selectedTheme: action.theme,
      };
    case 'select-theme':
      return state.ownedThemes.includes(action.theme) ? { ...state, selectedTheme: action.theme } : state;
    case 'buy-tile-palette':
      if (state.coins < action.price || state.ownedTilePalettes.includes(action.palette)) return state;
      return {
        ...state,
        coins: state.coins - action.price,
        ownedTilePalettes: [...state.ownedTilePalettes, action.palette],
        selectedTilePalette: action.palette,
      };
    case 'select-tile-palette':
      return state.ownedTilePalettes.includes(action.palette) ? { ...state, selectedTilePalette: action.palette } : state;
    case 'reset':
      return createDefaultProgress();
    default:
      return state;
  }
}
