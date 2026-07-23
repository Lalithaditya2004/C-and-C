import {
  COIN_AD_REWARD,
  DIAMOND_AD_REWARD,
  DIAMOND_ADS_REQUIRED,
  DEFAULT_MARKER,
  DEFAULT_THEME,
  DEFAULT_TILE_PALETTE,
  getMarker,
  getTheme,
  getTilePalette,
  hintProducts,
  levelCoinReward,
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
  surveyAdProgress: number;
  trailAdProgress: number;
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
  coins: 0,
  diamonds: 0,
  adProgress: 0,
  surveyAdProgress: 0,
  trailAdProgress: 0,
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

export type ProgressAction =
  | { type: 'tick'; now: number }
  | { type: 'spend-heart'; now: number }
  | { type: 'complete-level'; level: number }
  | { type: 'spend-diamond' }
  | { type: 'watch-diamond-ad' }
  | { type: 'watch-heart-ad'; now: number }
  | { type: 'watch-coin-ad' }
  | { type: 'watch-hint-ad'; hint: HintKind }
  | { type: 'spend-hint'; hint: HintKind }
  | { type: 'buy-hint'; hint: HintKind }
  | { type: 'see-tutorial'; level: number }
  | { type: 'toggle-developer-mode' }
  | { type: 'toggle-setting'; key: keyof GameSettings }
  | { type: 'buy-marker'; marker: MarkerStyle }
  | { type: 'select-marker'; marker: MarkerStyle }
  | { type: 'buy-theme'; theme: ThemeStyle }
  | { type: 'select-theme'; theme: ThemeStyle }
  | { type: 'buy-tile-palette'; palette: TilePaletteStyle }
  | { type: 'select-tile-palette'; palette: TilePaletteStyle }
  | { type: 'reset' };

export function regenerateHearts(state: GameProgress, now: number): GameProgress {
  if (state.hearts >= MAX_HEARTS) {
    return state;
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
      if (
        levelCoinReward(action.level) === 0
        || state.completedLevels.includes(action.level)
        || (action.level > 1 && !state.completedLevels.includes(action.level - 1))
      ) return state;
      return {
        ...state,
        coins: state.coins + levelCoinReward(action.level),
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
      const inventoryKey = hintInventoryKey(action.hint);
      const progressKey = action.hint === 'survey' ? 'surveyAdProgress' : 'trailAdProgress';
      const nextProgress = state[progressKey] + 1;
      return nextProgress >= hintProducts[action.hint].adsRequired
        ? { ...state, [progressKey]: 0, [inventoryKey]: state[inventoryKey] + 1 }
        : { ...state, [progressKey]: nextProgress };
    }
    case 'spend-hint': {
      const key = hintInventoryKey(action.hint);
      return state[key] > 0 ? { ...state, [key]: state[key] - 1 } : state;
    }
    case 'buy-hint': {
      const key = hintInventoryKey(action.hint);
      const price = hintProducts[action.hint].diamondPrice;
      if (state.diamonds < price) return state;
      return {
        ...state,
        diamonds: state.diamonds - price,
        [key]: state[key] + 1,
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
    case 'buy-marker': {
      const offer = getMarker(action.marker);
      if (offer.id !== action.marker || state[offer.currency] < offer.price || state.ownedMarkers.includes(action.marker)) return state;
      return {
        ...state,
        [offer.currency]: state[offer.currency] - offer.price,
        ownedMarkers: [...state.ownedMarkers, action.marker],
        selectedMarker: action.marker,
      };
    }
    case 'select-marker':
      return state.ownedMarkers.includes(action.marker) ? { ...state, selectedMarker: action.marker } : state;
    case 'buy-theme': {
      const offer = getTheme(action.theme);
      if (offer.id !== action.theme || state.diamonds < offer.price || state.ownedThemes.includes(action.theme)) return state;
      return {
        ...state,
        diamonds: state.diamonds - offer.price,
        ownedThemes: [...state.ownedThemes, action.theme],
        selectedTheme: action.theme,
      };
    }
    case 'select-theme':
      return state.ownedThemes.includes(action.theme) ? { ...state, selectedTheme: action.theme } : state;
    case 'buy-tile-palette': {
      const offer = getTilePalette(action.palette);
      if (offer.id !== action.palette || state.diamonds < offer.price || state.ownedTilePalettes.includes(action.palette)) return state;
      return {
        ...state,
        diamonds: state.diamonds - offer.price,
        ownedTilePalettes: [...state.ownedTilePalettes, action.palette],
        selectedTilePalette: action.palette,
      };
    }
    case 'select-tile-palette':
      return state.ownedTilePalettes.includes(action.palette) ? { ...state, selectedTilePalette: action.palette } : state;
    case 'reset':
      return createDefaultProgress();
    default:
      return state;
  }
}
