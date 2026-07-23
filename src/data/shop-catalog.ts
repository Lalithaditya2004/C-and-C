export const COIN_AD_REWARD = 8;
export const DIAMOND_ADS_REQUIRED = 5;
export const DIAMOND_AD_REWARD = 1;
export const EXOTIC_MARKER_COUNT = 10;

export type EconomyCurrency = 'coins' | 'diamonds';

const markerSeeds = [
  { id: 'graphite', name: 'Cartographer', body: 'Classic expedition ink', color: '#1F2937', glow: '#CBD5E1' },
  { id: 'sun', name: 'Sun Compass', body: 'Warm golden trail', color: '#F59E0B', glow: '#FEF3C7' },
  { id: 'glacier', name: 'Glacier', body: 'Clear Pacific blue', color: '#0EA5E9', glow: '#E0F2FE' },
  { id: 'orchid', name: 'Orchid', body: 'Soft summit pink', color: '#EC4899', glow: '#FCE7F3' },
  { id: 'coral', name: 'Coral Path', body: 'Tropical coral', color: '#F97360', glow: '#FFE4E6' },
  { id: 'mint', name: 'Mint Current', body: 'Fresh sea mint', color: '#34D399', glow: '#D1FAE5' },
  { id: 'cobalt', name: 'Cobalt Ridge', body: 'Deep sky blue', color: '#2563EB', glow: '#DBEAFE' },
  { id: 'violet', name: 'Violet Peak', body: 'Alpine violet', color: '#8B5CF6', glow: '#EDE9FE' },
  { id: 'ember', name: 'Ember Trail', body: 'Campfire orange', color: '#F97316', glow: '#FFEDD5' },
  { id: 'lagoon', name: 'Lagoon', body: 'Bright island water', color: '#06B6D4', glow: '#CFFAFE' },
  { id: 'rose', name: 'Rose Atlas', body: 'Wild rose ink', color: '#F43F5E', glow: '#FFE4E6' },
  { id: 'lime', name: 'Lime Traverse', body: 'Electric meadow', color: '#84CC16', glow: '#ECFCCB' },
  { id: 'amber', name: 'Amber Relic', body: 'Ancient amber', color: '#D97706', glow: '#FEF3C7' },
  { id: 'teal', name: 'Teal Meridian', body: 'Ocean teal', color: '#0D9488', glow: '#CCFBF1' },
  { id: 'indigo', name: 'Indigo Route', body: 'Nightfall indigo', color: '#4F46E5', glow: '#E0E7FF' },
  { id: 'ruby', name: 'Ruby Beacon', body: 'Polished ruby', color: '#DC2626', glow: '#FEE2E2' },
  { id: 'jade', name: 'Jade Wayfinder', body: 'Carved jade', color: '#059669', glow: '#D1FAE5' },
  { id: 'sapphire', name: 'Sapphire Tide', body: 'Royal sapphire', color: '#1D4ED8', glow: '#DBEAFE' },
  { id: 'amethyst', name: 'Amethyst Map', body: 'Crystal purple', color: '#7E22CE', glow: '#F3E8FF' },
  { id: 'copper', name: 'Copper Needle', body: 'Burnished copper', color: '#B45309', glow: '#FFEDD5' },
  { id: 'seafoam', name: 'Seafoam', body: 'Pale coastal green', color: '#2DD4BF', glow: '#CCFBF1' },
  { id: 'periwinkle', name: 'Periwinkle', body: 'Calm twilight blue', color: '#818CF8', glow: '#E0E7FF' },
  { id: 'watermelon', name: 'Watermelon', body: 'Summer red', color: '#FB7185', glow: '#FFE4E6' },
  { id: 'moss', name: 'Moss Stone', body: 'Forest-floor green', color: '#4D7C0F', glow: '#ECFCCB' },
  { id: 'azure', name: 'Azure Arc', body: 'High-altitude blue', color: '#0284C7', glow: '#E0F2FE' },
  { id: 'magenta', name: 'Magenta Signal', body: 'Vivid expedition flare', color: '#DB2777', glow: '#FCE7F3' },
  { id: 'tangerine', name: 'Tangerine Sun', body: 'Bright citrus orange', color: '#EA580C', glow: '#FFEDD5' },
  { id: 'pine', name: 'Pine Surveyor', body: 'Evergreen compass', color: '#047857', glow: '#D1FAE5' },
  { id: 'iris', name: 'Iris Horizon', body: 'Blue-violet horizon', color: '#6366F1', glow: '#E0E7FF' },
  { id: 'crimson', name: 'Crimson Crest', body: 'Bold mountain red', color: '#BE123C', glow: '#FFE4E6' },
  { id: 'aquamarine', name: 'Aquamarine', body: 'Clear gemstone water', color: '#14B8A6', glow: '#CCFBF1' },
  { id: 'lilac', name: 'Lilac Drift', body: 'Dreamy lilac', color: '#A78BFA', glow: '#F3E8FF' },
  { id: 'marigold', name: 'Marigold Crown', body: 'Festival gold', color: '#EAB308', glow: '#FEF9C3' },
  { id: 'cerulean', name: 'Cerulean Chart', body: 'Rare ocean blue', color: '#0369A1', glow: '#E0F2FE' },
  { id: 'fuchsia', name: 'Fuchsia Pulse', body: 'Neon floral glow', color: '#C026D3', glow: '#FAE8FF' },
  { id: 'verdant', name: 'Verdant Crown', body: 'Lush highland green', color: '#15803D', glow: '#DCFCE7' },
  { id: 'ultramarine', name: 'Ultramarine', body: 'Explorer’s deep blue', color: '#3730A3', glow: '#E0E7FF' },
  { id: 'peach', name: 'Peach Aurora', body: 'Soft sunrise peach', color: '#FB923C', glow: '#FFEDD5' },
  { id: 'plum', name: 'Plum Passage', body: 'Rich twilight plum', color: '#86198F', glow: '#FAE8FF' },
  { id: 'malachite', name: 'Malachite', body: 'Rare mineral green', color: '#16A34A', glow: '#DCFCE7' },
  { id: 'electric-blue', name: 'Electric Ocean', body: 'Charged blue trail', color: '#00A7E1', glow: '#BAE6FD' },
  { id: 'solar-flare', name: 'Solar Flare', body: 'Radiant orange-gold', color: '#FFAA00', glow: '#FDE68A' },
  { id: 'aurora-pink', name: 'Aurora Rose', body: 'Polar rose light', color: '#E879F9', glow: '#FAE8FF' },
  { id: 'deep-space', name: 'Deep Space', body: 'Midnight blue-violet', color: '#312E81', glow: '#C7D2FE' },
  { id: 'opal', name: 'Opal Current', body: 'Luminous sea glass', color: '#67E8F9', glow: '#ECFEFF' },
  { id: 'dragonfruit', name: 'Dragonfruit', body: 'Exotic neon pink', color: '#F472B6', glow: '#FCE7F3' },
  { id: 'meteor', name: 'Meteor Iron', body: 'Metallic storm gray', color: '#475569', glow: '#E2E8F0' },
  { id: 'celestial', name: 'Celestial Blue', body: 'Starlit cyan', color: '#22D3EE', glow: '#CFFAFE' },
  { id: 'royal-prism', name: 'Royal Prism', body: 'Regal violet light', color: '#9333EA', glow: '#E9D5FF' },
  { id: 'continental-gold', name: 'Continental Gold', body: 'Legendary cartographer', color: '#FBBF24', glow: '#FEF3C7' },
] as const;

export type MarkerStyle = (typeof markerSeeds)[number]['id'];

function markerOffer(index: number): { price: number; currency: EconomyCurrency; tier: 'standard' | 'exotic' } {
  if (index === 0) return { price: 0, currency: 'coins', tier: 'standard' };
  if (index < 11) return { price: 80 + (index - 1) * 10, currency: 'coins', tier: 'standard' };
  if (index < 21) return { price: 200 + (index - 11) * 20, currency: 'coins', tier: 'standard' };
  if (index < 31) return { price: 450 + (index - 21) * 35, currency: 'coins', tier: 'standard' };
  if (index < 40) return { price: 900 + (index - 31) * 75, currency: 'coins', tier: 'standard' };
  const exoticPrices = [3, 3, 4, 4, 5, 6, 7, 8, 10, 12] as const;
  return { price: exoticPrices[index - 40], currency: 'diamonds', tier: 'exotic' };
}

export const markerCatalog = markerSeeds.map((marker, index) => ({ ...marker, ...markerOffer(index) }));

type ThemeSeed = {
  id: string;
  name: string;
  body: string;
  background: string;
  surface: string;
  primary: string;
  pacific: string;
  atlantic: string;
  terrain: readonly [string, string, string, string, string];
  hero: readonly [string, string, string];
};

const themeSeeds = [
  { id: 'atlas-light', name: 'Atlas Light', body: 'The original field-map colors', background: '#EEF1F4', surface: '#FFFFFF', primary: '#7C3AED', pacific: '#0EA5E9', atlantic: '#10B981', terrain: ['#0D9488', '#0284C7', '#6366F1', '#A855F7', '#EC4899'], hero: ['#DDEAFE', '#E9E5FF', '#DDF7EE'] },
  { id: 'coastal-mist', name: 'Coastal Mist', body: 'Airy blue and seafoam', background: '#EFF7F8', surface: '#FFFFFF', primary: '#287C8E', pacific: '#38A8D8', atlantic: '#38A88A', terrain: ['#3AAE9B', '#3D9FC5', '#657FD1', '#8D76C9', '#CB7193'], hero: ['#DDF3F6', '#E7F1FA', '#E4F7EF'] },
  { id: 'alpine-morning', name: 'Alpine Morning', body: 'Cool peaks and soft sky', background: '#F0F4F8', surface: '#FFFFFF', primary: '#5266B4', pacific: '#4E9BC5', atlantic: '#5A9D80', terrain: ['#5A9D80', '#4E9BC5', '#687BC0', '#9277B6', '#C47C96'], hero: ['#E3EDF7', '#E7E9F8', '#E8F3EC'] },
  { id: 'spring-chart', name: 'Spring Chart', body: 'Fresh garden cartography', background: '#F2F7F1', surface: '#FFFFFF', primary: '#657E3B', pacific: '#45A5C5', atlantic: '#65A85B', terrain: ['#61A96E', '#4B9CB4', '#7A83BF', '#A878B0', '#D47987'], hero: ['#E7F4E4', '#EEF2D9', '#E5F4F4'] },
  { id: 'lavender-coast', name: 'Lavender Coast', body: 'Calm lilac shoreline', background: '#F5F1F8', surface: '#FFFFFF', primary: '#8064A8', pacific: '#559BC4', atlantic: '#5AA786', terrain: ['#5AA786', '#559BC4', '#7D7FC8', '#A874C1', '#D477A2'], hero: ['#EEE5F7', '#E7ECFA', '#E5F5EF'] },
  { id: 'sandbar', name: 'Sandbar', body: 'Warm sand and turquoise', background: '#F7F4EC', surface: '#FFFFFF', primary: '#9A6F37', pacific: '#2E9FB5', atlantic: '#58A77D', terrain: ['#58A77D', '#2E9FB5', '#647EB8', '#9C78A9', '#CC776E'], hero: ['#F5EAD5', '#E2F2F3', '#E6F3EA'] },
  { id: 'rosewater', name: 'Rosewater', body: 'Blush maps and cool rivers', background: '#F8F1F3', surface: '#FFFFFF', primary: '#A95778', pacific: '#4A9BC1', atlantic: '#59A27D', terrain: ['#59A27D', '#4A9BC1', '#797DBD', '#A36FAE', '#D06482'], hero: ['#F7E3E9', '#E8ECFA', '#E5F3EB'] },
  { id: 'meadow-sky', name: 'Meadow Sky', body: 'Open fields after rain', background: '#F0F7F3', surface: '#FFFFFF', primary: '#4E806D', pacific: '#469AC6', atlantic: '#4FA66B', terrain: ['#4FA66B', '#469AC6', '#6F83C0', '#9A78B2', '#D17B8D'], hero: ['#E1F2E8', '#E0EFF8', '#EDF4D9'] },
  { id: 'peach-horizon', name: 'Peach Horizon', body: 'A gentle sunrise expedition', background: '#FAF2ED', surface: '#FFFFFF', primary: '#B6674D', pacific: '#5195BD', atlantic: '#62A178', terrain: ['#62A178', '#5195BD', '#7E7CB8', '#AA73A2', '#D77C6E'], hero: ['#F9E2D8', '#F2E7DA', '#E7F0E7'] },
  { id: 'island-glass', name: 'Island Glass', body: 'Clear lagoon colors', background: '#EEF8F7', surface: '#FFFFFF', primary: '#2B8585', pacific: '#239FC5', atlantic: '#36A98C', terrain: ['#36A98C', '#239FC5', '#5F85C5', '#8A78BC', '#C873A3'], hero: ['#DDF5F2', '#E1F3F8', '#E8E9FA'] },
  { id: 'violet-rain', name: 'Violet Rain', body: 'Rain-washed mountain violet', background: '#F3F1F8', surface: '#FFFFFF', primary: '#7357A6', pacific: '#4D91C1', atlantic: '#5B9C83', terrain: ['#5B9C83', '#4D91C1', '#6E76C8', '#9566BE', '#C9679A'], hero: ['#EAE4F7', '#E4EAF8', '#E5F2EC'] },
  { id: 'apricot-bay', name: 'Apricot Bay', body: 'Soft citrus and blue water', background: '#FAF5EC', surface: '#FFFFFF', primary: '#A8753D', pacific: '#3B98BF', atlantic: '#66A16B', terrain: ['#66A16B', '#3B98BF', '#6D80BC', '#A078AA', '#D48367'], hero: ['#F8E8D0', '#E4F0F7', '#EDF2DF'] },
  { id: 'juniper', name: 'Juniper Map', body: 'Muted evergreen trails', background: '#EFF5F2', surface: '#FFFFFF', primary: '#447762', pacific: '#428DAE', atlantic: '#4B946B', terrain: ['#4B946B', '#428DAE', '#6678AA', '#8A729D', '#B96D7D'], hero: ['#DDECE4', '#E0ECF2', '#E9E5EF'] },
  { id: 'berry-cloud', name: 'Berry Cloud', body: 'Playful berry pastels', background: '#F8F1F7', surface: '#FFFFFF', primary: '#9A4E8B', pacific: '#508FC0', atlantic: '#5D9D7D', terrain: ['#5D9D7D', '#508FC0', '#7776C4', '#A462B2', '#D45F8D'], hero: ['#F5E1F1', '#E7E8FA', '#E4F2EA'] },
  { id: 'golden-hour', name: 'Golden Hour', body: 'Late-afternoon mountain light', background: '#F9F5E9', surface: '#FFFFFF', primary: '#9D7828', pacific: '#438EBA', atlantic: '#659A66', terrain: ['#659A66', '#438EBA', '#7379B6', '#A06FA2', '#D17B56'], hero: ['#F5E9C6', '#F8E0C8', '#E8F0DE'] },
  { id: 'polar-bloom', name: 'Polar Bloom', body: 'Icy water and bright flora', background: '#F0F7FA', surface: '#FFFFFF', primary: '#5277A5', pacific: '#35A1D0', atlantic: '#49A68D', terrain: ['#49A68D', '#35A1D0', '#657FD0', '#9674C9', '#D16EA5'], hero: ['#DFF2FA', '#E4EBFB', '#E9E3F7'] },
  { id: 'terracotta-sea', name: 'Terracotta Sea', body: 'Earth pigments beside blue', background: '#F8F2EE', surface: '#FFFFFF', primary: '#A35F4C', pacific: '#468FB5', atlantic: '#67966E', terrain: ['#67966E', '#468FB5', '#7379AF', '#9D6E9B', '#C96B56'], hero: ['#F3DED5', '#E4EEF5', '#E9EFDF'] },
  { id: 'moonflower', name: 'Moonflower', body: 'Luminous lilac and mint', background: '#F4F3FA', surface: '#FFFFFF', primary: '#6E63AD', pacific: '#5594C6', atlantic: '#63A28C', terrain: ['#63A28C', '#5594C6', '#737BCD', '#9B72C5', '#D073AC'], hero: ['#E8E6F8', '#E5F0F7', '#E5F3ED'] },
  { id: 'prismatic-coast', name: 'Prismatic Coast', body: 'Bright but balanced spectrum', background: '#F5F3F8', surface: '#FFFFFF', primary: '#8057B2', pacific: '#299FCB', atlantic: '#43AA83', terrain: ['#43AA83', '#299FCB', '#6978D0', '#A25DC5', '#DE668F'], hero: ['#EAE2F7', '#DFF1F8', '#E2F3EA'] },
  { id: 'aurora-field', name: 'Aurora Field', body: 'Northern lights over terrain', background: '#EFF7F6', surface: '#FFFFFF', primary: '#5571B7', pacific: '#24A3CF', atlantic: '#35AD86', terrain: ['#35AD86', '#24A3CF', '#6175D2', '#9A61C8', '#D75F9C'], hero: ['#DDF5EE', '#E1EBFA', '#EEE1F7'] },
  { id: 'opal-atlas', name: 'Opal Atlas', body: 'Rare pearlescent pastels', background: '#F6F5F8', surface: '#FFFFFF', primary: '#7A68B0', pacific: '#4BA4C7', atlantic: '#5BAD91', terrain: ['#5BAD91', '#4BA4C7', '#7C83CC', '#AA77C2', '#DB7DA9'], hero: ['#ECF3F5', '#EEE7F7', '#E8F5EF'] },
  { id: 'solar-map', name: 'Solar Map', body: 'Radiant gold and clear water', background: '#F9F6EA', surface: '#FFFFFF', primary: '#A47718', pacific: '#2C9BC5', atlantic: '#4AA777', terrain: ['#4AA777', '#2C9BC5', '#6E7AC4', '#A467B2', '#DF775C'], hero: ['#F7EBC1', '#F9DFC9', '#E2F2E9'] },
  { id: 'celestial-chart', name: 'Celestial Chart', body: 'Starlight translated to pastel', background: '#F2F3FA', surface: '#FFFFFF', primary: '#5559A9', pacific: '#399BC8', atlantic: '#54A486', terrain: ['#54A486', '#399BC8', '#596CC8', '#8560BC', '#C45F9B'], hero: ['#E2E6F8', '#E9E2F5', '#E1F1EE'] },
  { id: 'crown-jewel', name: 'Crown Jewel', body: 'Rich gemstone cartography', background: '#F5F2F8', surface: '#FFFFFF', primary: '#7B4BA8', pacific: '#238FBF', atlantic: '#3E9F76', terrain: ['#3E9F76', '#238FBF', '#5F68C4', '#934FB6', '#CF5387'], hero: ['#E9DFF5', '#DDEDF7', '#DFF1E7'] },
  { id: 'worldlight', name: 'Worldlight', body: 'Legendary continental spectrum', background: '#F5F5F7', surface: '#FFFFFF', primary: '#6847B8', pacific: '#159FD1', atlantic: '#2EAA7C', terrain: ['#2EAA7C', '#159FD1', '#5E6ED2', '#9E55C9', '#E05D92'], hero: ['#E5DDF8', '#DDF2F8', '#DDF4E8'] },
] satisfies readonly ThemeSeed[];

export type ThemeStyle = (typeof themeSeeds)[number]['id'];

const themeDiamondPrices = [0, 2, 2, 3, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 11, 12, 13, 14, 16, 18] as const;

export const themeCatalog = themeSeeds.map((theme, index) => ({ ...theme, price: themeDiamondPrices[index], currency: 'diamonds' as const }));

const tilePaletteSeeds = [
  { id: 'continental', name: 'Continental', body: 'The original topographic spectrum', colors: ['#0D9488', '#0284C7', '#6366F1', '#A855F7', '#EC4899'] },
  { id: 'river-stone', name: 'River Stone', body: 'Cool slate, blue, and violet terrain', colors: ['#4B8F8C', '#477EAA', '#6875B7', '#8B6FAB', '#B06F91'] },
  { id: 'spring-meadow', name: 'Spring Meadow', body: 'Fresh greens rising into wildflowers', colors: ['#55A66F', '#64A783', '#7298B5', '#9A7FBC', '#D47D9A'] },
  { id: 'sunset-cliffs', name: 'Sunset Cliffs', body: 'Sea blue through warm sunset stone', colors: ['#3E9B91', '#438BB0', '#7677B5', '#B16F98', '#DD735F'] },
  { id: 'glacier-lake', name: 'Glacier Lake', body: 'Crisp cyan and ice-blue elevations', colors: ['#39AFA3', '#2D9FC1', '#4E88CB', '#7276C8', '#A56FC0'] },
  { id: 'orchard', name: 'Orchard', body: 'Leaf green, plum, and ripe berry', colors: ['#679B54', '#4F987B', '#668AAA', '#936FA6', '#C86482'] },
  { id: 'desert-bloom', name: 'Desert Bloom', body: 'Oasis teal with flowering sandstone', colors: ['#4A9B82', '#438EAA', '#797FAE', '#AA7493', '#D27B58'] },
  { id: 'coral-reef', name: 'Coral Reef', body: 'Tropical currents and living coral', colors: ['#24AA92', '#249DC0', '#5A83C8', '#A06DB8', '#E16E83'] },
  { id: 'lavender-ridge', name: 'Lavender Ridge', body: 'Gentle blue-violet mountain layers', colors: ['#5B9A87', '#5A8FB8', '#767CC3', '#9A70BC', '#C86FA9'] },
  { id: 'golden-valley', name: 'Golden Valley', body: 'Forest foothills to sunlit peaks', colors: ['#5C9661', '#578C91', '#737DAD', '#A57991', '#D28A45'] },
  { id: 'aurora', name: 'Aurora', body: 'Bright polar colors across every height', colors: ['#2EB592', '#27A3C6', '#5C7BD2', '#A25FCA', '#E15B9A'] },
  { id: 'opal-range', name: 'Opal Range', body: 'Pearlescent sea-glass elevations', colors: ['#62B79C', '#57A9C2', '#7B91CC', '#AA7DC3', '#DB82AD'] },
  { id: 'volcanic-gem', name: 'Volcanic Gem', body: 'Mineral green into molten jewel tones', colors: ['#33946B', '#287F9F', '#605FAF', '#9A4E9E', '#D25166'] },
  { id: 'prism-peak', name: 'Prism Peak', body: 'A vivid rare-spectrum ascent', colors: ['#1FB18B', '#179DCA', '#526FD5', '#A24FD0', '#EC4F91'] },
  { id: 'world-spectrum', name: 'World Spectrum', body: 'Legendary colors for master explorers', colors: ['#10B981', '#0EA5E9', '#5B5FEF', '#A83BE5', '#F43F75'] },
] as const;

export type TilePaletteStyle = (typeof tilePaletteSeeds)[number]['id'];

const tilePaletteDiamondPrices = [0, 2, 2, 3, 3, 4, 4, 5, 5, 6, 7, 8, 9, 11, 14] as const;

export const tilePaletteCatalog = tilePaletteSeeds.map((palette, index) => ({ ...palette, price: tilePaletteDiamondPrices[index], currency: 'diamonds' as const }));

export const DEFAULT_MARKER: MarkerStyle = 'graphite';
export const DEFAULT_THEME: ThemeStyle = 'atlas-light';
export const DEFAULT_TILE_PALETTE: TilePaletteStyle = 'continental';

export function getMarker(id: string) {
  return markerCatalog.find((marker) => marker.id === id) ?? markerCatalog[0];
}

export function getTheme(id: string) {
  return themeCatalog.find((theme) => theme.id === id) ?? themeCatalog[0];
}

export function getTilePalette(id: string) {
  return tilePaletteCatalog.find((palette) => palette.id === id) ?? tilePaletteCatalog[0];
}

export type HintKind = 'survey' | 'trail';

export const hintProducts = {
  survey: {
    name: 'Continent Survey',
    shortName: 'Survey',
    body: 'Reveals the next continent in the optimal visit order.',
    diamondPrice: 1,
    adsRequired: 5,
  },
  trail: {
    name: 'Trail Step',
    shortName: 'Step',
    body: 'Moves the marker one tile along the perfect route.',
    diamondPrice: 2,
    adsRequired: 10,
  },
} as const;

/** Exact, intentionally shallow coin drip for the 50-level campaign. */
export const LEVEL_COIN_REWARDS = [
  12, 12, 12, 12, 12,
  13, 13, 13, 13, 13,
  14, 14, 14, 14, 14,
  15, 15, 15, 15, 15,
  16, 16, 16, 16, 16,
  17, 17, 17, 17, 17,
  18, 18, 18, 18, 18,
  19, 19, 19, 19, 19,
  20, 20, 20, 20, 20,
  21, 21, 21, 21, 21,
] as const;

export function levelCoinReward(levelId: number): number {
  if (!Number.isInteger(levelId) || levelId < 1 || levelId > LEVEL_COIN_REWARDS.length) return 0;
  return LEVEL_COIN_REWARDS[levelId - 1];
}
