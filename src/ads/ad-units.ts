import { TestIds } from 'react-native-google-mobile-ads';

const production = {
  coins: 'ca-app-pub-4109982475413839/6660277651',
  diamonds: 'ca-app-pub-4109982475413839/6427629351',
  hearts: 'ca-app-pub-4109982475413839/6907689661',
  hints: 'ca-app-pub-4109982475413839/6660277651',
  levelsNative: 'ca-app-pub-4109982475413839/6292611990',
  suppliesNative: 'ca-app-pub-4109982475413839/1407950978',
} as const;

// Google requires test inventory during development to protect the AdMob account.
export const adUnits = process.env.EXPO_PUBLIC_USE_TEST_ADS === 'true'
  ? {
      coins: TestIds.REWARDED,
      diamonds: TestIds.REWARDED,
      hearts: TestIds.REWARDED,
      hints: TestIds.REWARDED,
      levelsNative: TestIds.NATIVE,
      suppliesNative: TestIds.NATIVE,
    }
  : production;
