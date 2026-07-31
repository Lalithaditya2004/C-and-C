import { useFocusEffect } from 'expo-router';
import { memo, useCallback, useState } from 'react';
import { Image, InteractionManager, StyleSheet, Text, View } from 'react-native';
import {
  NativeAd,
  NativeAdView,
  NativeAsset,
  NativeAssetType,
  NativeMediaView,
} from 'react-native-google-mobile-ads';

import { colors, fonts } from '@/theme';

export const NativeAdCard = memo(function NativeAdCard({ unitId, compact = false, loadDelay = 0 }: { unitId: string; compact?: boolean; loadDelay?: number }) {
  const [nativeAd, setNativeAd] = useState<NativeAd | null>(null);

  useFocusEffect(useCallback(() => {
    let active = true;
    let loadedAd: NativeAd | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    setNativeAd(null);
    const task = InteractionManager.runAfterInteractions(() => {
      timer = setTimeout(() => {
        NativeAd.createForAdRequest(unitId, { requestNonPersonalizedAdsOnly: true })
          .then((ad) => {
            loadedAd = ad;
            if (active) setNativeAd(ad);
            else ad.destroy();
          })
          .catch(() => undefined);
      }, loadDelay);
    });
    return () => {
      active = false;
      task.cancel();
      if (timer) clearTimeout(timer);
      loadedAd?.destroy();
    };
  }, [loadDelay, unitId]));

  if (!nativeAd) return null;

  return (
    <NativeAdView nativeAd={nativeAd} style={styles.card}>
      <View style={styles.header}>
        {nativeAd.icon ? (
          <NativeAsset assetType={NativeAssetType.ICON}>
            <Image source={{ uri: nativeAd.icon.url }} style={styles.icon} />
          </NativeAsset>
        ) : null}
        <View style={styles.copy}>
          <NativeAsset assetType={NativeAssetType.HEADLINE}>
            <Text numberOfLines={2} style={styles.headline}>{nativeAd.headline}</Text>
          </NativeAsset>
          <Text style={styles.sponsored}>SPONSORED</Text>
        </View>
      </View>
      {!compact && nativeAd.mediaContent ? <NativeMediaView resizeMode="cover" style={styles.media} /> : null}
      <NativeAsset assetType={NativeAssetType.BODY}>
        <Text numberOfLines={compact ? 2 : 3} style={styles.body}>{nativeAd.body}</Text>
      </NativeAsset>
      <NativeAsset assetType={NativeAssetType.CALL_TO_ACTION}>
        <Text style={styles.cta}>{nativeAd.callToAction}</Text>
      </NativeAsset>
    </NativeAdView>
  );
});

const styles = StyleSheet.create({
  card: { gap: 10, padding: 14, borderRadius: 24, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.92)', borderWidth: 1, borderColor: colors.white },
  header: { minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 10, paddingRight: 26 },
  icon: { width: 42, height: 42, borderRadius: 12 },
  copy: { flex: 1, gap: 3 },
  headline: { color: colors.ink, fontFamily: fonts.semiBold, fontSize: 13 },
  sponsored: { color: colors.faint, fontFamily: fonts.bold, fontSize: 7, letterSpacing: 1 },
  media: { width: '100%', aspectRatio: 1.8, borderRadius: 16, overflow: 'hidden' },
  body: { color: colors.muted, fontFamily: fonts.regular, fontSize: 9, lineHeight: 13 },
  cta: { minHeight: 38, paddingHorizontal: 14, borderRadius: 16, overflow: 'hidden', textAlign: 'center', textAlignVertical: 'center', color: colors.white, backgroundColor: colors.purple, fontFamily: fonts.bold, fontSize: 9, letterSpacing: 0.6 },
});
