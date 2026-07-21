import mobileAds from 'react-native-google-mobile-ads';

export function initializeMobileAds() {
  return mobileAds().initialize();
}

