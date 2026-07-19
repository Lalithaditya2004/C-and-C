import { Check, Coins, Diamond, Heart, Play, Sparkles } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { NoticeModal } from '@/components/notice-modal';
import { ResourceBar } from '@/components/resource-bar';
import { ScreenShell } from '@/components/screen-shell';
import { SectionHeading } from '@/components/section-heading';
import { useGameState } from '@/state/game-state';
import type { MarkerStyle } from '@/state/progress-reducer';
import { colors, fonts } from '@/theme';

const markers: { id: MarkerStyle; name: string; body: string; price: number; color: string }[] = [
  { id: 'graphite', name: 'Cartographer', body: 'Classic ink', price: 0, color: '#1F2937' },
  { id: 'sun', name: 'Sun Compass', body: 'Golden trail', price: 240, color: '#F59E0B' },
  { id: 'glacier', name: 'Glacier', body: 'Pacific blue', price: 380, color: '#0EA5E9' },
  { id: 'orchid', name: 'Orchid', body: 'Summit pink', price: 520, color: '#EC4899' },
];

export function ShopScreen() {
  const { progress, dispatch } = useGameState();
  const [notice, setNotice] = useState<'ad-progress' | 'diamonds-earned' | 'heart-earned' | 'heart-full' | 'coins' | null>(null);

  const watchAd = () => {
    const earnsReward = progress.adProgress === 4;
    dispatch({ type: 'watch-diamond-ad' });
    setNotice(earnsReward ? 'diamonds-earned' : 'ad-progress');
  };

  const watchHeartAd = () => {
    if (progress.hearts >= 10) {
      setNotice('heart-full');
      return;
    }
    dispatch({ type: 'watch-heart-ad', now: Date.now() });
    setNotice('heart-earned');
  };

  const chooseMarker = (marker: (typeof markers)[number]) => {
    if (progress.ownedMarkers.includes(marker.id)) {
      dispatch({ type: 'select-marker', marker: marker.id });
      return;
    }
    if (progress.coins < marker.price) {
      setNotice('coins');
      return;
    }
    dispatch({ type: 'buy-marker', marker: marker.id, price: marker.price });
  };

  return (
    <ScreenShell>
      <ResourceBar />
      <SectionHeading eyebrow="SUPPLIES" title="Trail camp" body="Earn diamonds from ad streaks, or spend expedition coins on a new marker." />

      <View style={styles.adCard}>
        <View style={styles.adIcon}><Diamond color={colors.diamond} size={25} /></View>
        <View style={styles.adCopy}>
          <Text style={styles.adKicker}>5-AD REWARD</Text>
          <Text style={styles.adTitle}>Earn 5 diamonds</Text>
          <Text style={styles.adBody}>Diamonds are only earned here. One hint costs one diamond.</Text>
          <View style={styles.adDots}>
            {Array.from({ length: 5 }, (_, index) => <View key={index} style={[styles.adDot, index < progress.adProgress && styles.adDotActive]} />)}
          </View>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Simulate watching one rewarded ad" onPress={watchAd} style={({ pressed }) => [styles.playButton, pressed && styles.pressed]}>
          <Play size={18} color={colors.white} fill={colors.white} />
        </Pressable>
      </View>

      <View style={[styles.adCard, styles.heartCard]}>
        <View style={[styles.adIcon, styles.heartIcon]}><Heart color={colors.heart} fill={colors.heart} size={25} /></View>
        <View style={styles.adCopy}>
          <Text style={[styles.adKicker, styles.heartKicker]}>INSTANT REFILL</Text>
          <Text style={styles.adTitle}>Earn 1 heart</Text>
          <Text style={styles.adBody}>Watch one rewarded ad to restore a heart immediately.</Text>
          <Text style={styles.heartCount}>{progress.hearts}/10 HEARTS</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Simulate watching an ad for one heart" onPress={watchHeartAd} style={({ pressed }) => [styles.playButton, styles.heartPlayButton, pressed && styles.pressed]}>
          <Play size={18} color={colors.white} fill={colors.white} />
        </Pressable>
      </View>
      <Text style={styles.demoNote}>Rewarded-ad demo · connect your production ad unit before release</Text>

      <View style={styles.shopTitleRow}>
        <View><Text style={styles.shopKicker}>CARTOGRAPHER STYLES</Text><Text style={styles.shopTitle}>Choose your marker</Text></View>
        <View style={styles.coinPill}><Coins size={14} color={colors.coin} /><Text style={styles.coinValue}>{progress.coins}</Text></View>
      </View>

      <View style={styles.markerGrid}>
        {markers.map((marker) => {
          const owned = progress.ownedMarkers.includes(marker.id);
          const selected = progress.selectedMarker === marker.id;
          return (
            <Pressable key={marker.id} onPress={() => chooseMarker(marker)} style={({ pressed }) => [styles.markerCard, selected && styles.selected, pressed && styles.pressed]}>
              <View style={[styles.markerPreview, { backgroundColor: `${marker.color}12` }]}>
                <View style={[styles.markerShape, { borderColor: marker.color }]} />
                <Sparkles size={14} color={marker.color} style={styles.sparkle} />
                {selected ? <View style={styles.check}><Check size={13} color={colors.white} strokeWidth={3} /></View> : null}
              </View>
              <Text style={styles.markerName}>{marker.name}</Text>
              <Text style={styles.markerBody}>{marker.body}</Text>
              <View style={styles.priceRow}>
                {owned ? <Text style={styles.owned}>{selected ? 'EQUIPPED' : 'OWNED'}</Text> : <><Coins size={11} color={colors.coin} /><Text style={styles.price}>{marker.price}</Text></>}
              </View>
            </Pressable>
          );
        })}
      </View>
      <NoticeModal
        visible={notice !== null}
        eyebrow={notice === 'coins' ? 'COIN BALANCE' : notice?.startsWith('heart') ? 'HEART SUPPLY' : 'REWARDED AD'}
        title={notice === 'diamonds-earned' ? '5 diamonds earned!' : notice === 'ad-progress' ? 'Ad complete' : notice === 'heart-earned' ? '1 heart restored!' : notice === 'heart-full' ? 'Hearts already full' : 'Not enough coins'}
        body={notice === 'diamonds-earned' ? 'Your five-ad streak is complete. The diamonds are ready for exact-route hints.' : notice === 'ad-progress' ? `${progress.adProgress} of 5 ads complete. Finish the streak to earn 5 diamonds.` : notice === 'heart-earned' ? 'Your expedition supply increased by one heart.' : notice === 'heart-full' ? 'You already have all 10 hearts. Start an expedition before claiming another.' : 'Complete more levels to earn this marker style.'}
        icon={notice === 'coins' ? <Coins size={28} color={colors.coin} /> : notice?.startsWith('heart') ? <Heart size={28} color={colors.heart} fill={colors.heart} /> : <Diamond size={28} color={colors.diamond} />}
        iconBackground={notice === 'coins' ? '#FEF3C7' : notice?.startsWith('heart') ? '#FFE4E6' : '#E0F2FE'}
        primary={{ label: 'GOT IT', onPress: () => setNotice(null) }}
        onRequestClose={() => setNotice(null)}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  adCard: { minHeight: 156, borderRadius: 28, borderCurve: 'continuous', backgroundColor: '#111827', padding: 17, flexDirection: 'row', alignItems: 'center', gap: 12, boxShadow: '0 16px 34px rgba(17,24,39,0.2)' },
  heartCard: { minHeight: 132, backgroundColor: '#2D1721' },
  adIcon: { width: 48, height: 48, borderRadius: 18, backgroundColor: 'rgba(56,189,248,0.12)', alignItems: 'center', justifyContent: 'center' },
  adCopy: { flex: 1, gap: 3 },
  adKicker: { color: '#7DD3FC', fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1.3 },
  adTitle: { color: colors.white, fontFamily: fonts.semiBold, fontSize: 17 },
  adBody: { color: '#94A3B8', fontFamily: fonts.regular, fontSize: 9, lineHeight: 13 },
  adDots: { flexDirection: 'row', gap: 5, paddingTop: 8 },
  adDot: { width: 19, height: 5, borderRadius: 3, backgroundColor: '#334155' },
  adDotActive: { backgroundColor: colors.diamond },
  playButton: { width: 43, height: 43, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.purple },
  heartIcon: { backgroundColor: 'rgba(244,63,94,0.14)' },
  heartKicker: { color: '#FDA4AF' },
  heartPlayButton: { backgroundColor: colors.heart },
  heartCount: { color: '#FDA4AF', fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1, paddingTop: 7 },
  demoNote: { color: colors.faint, fontFamily: fonts.medium, fontSize: 8, textAlign: 'center', marginTop: -10 },
  shopTitleRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  shopKicker: { color: colors.purple, fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1.2 },
  shopTitle: { color: colors.ink, fontFamily: fonts.semiBold, fontSize: 20, paddingTop: 2 },
  coinPill: { height: 32, borderRadius: 16, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.white },
  coinValue: { color: colors.ink, fontFamily: fonts.semiBold, fontSize: 11 },
  markerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 11 },
  markerCard: { width: '48%', borderRadius: 22, borderCurve: 'continuous', padding: 10, backgroundColor: 'rgba(255,255,255,0.74)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.98)' },
  selected: { borderColor: '#A78BFA', backgroundColor: '#F5F3FF' },
  markerPreview: { height: 96, borderRadius: 16, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  markerShape: { width: 47, height: 47, borderRadius: 14, borderWidth: 4, transform: [{ rotate: '8deg' }] },
  sparkle: { position: 'absolute', right: 18, top: 17 },
  check: { position: 'absolute', right: 7, bottom: 7, width: 23, height: 23, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.purple },
  markerName: { color: colors.ink, fontFamily: fonts.semiBold, fontSize: 12, paddingTop: 9 },
  markerBody: { color: colors.muted, fontFamily: fonts.regular, fontSize: 9, paddingTop: 2 },
  priceRow: { minHeight: 19, flexDirection: 'row', alignItems: 'center', gap: 4, paddingTop: 5 },
  owned: { color: colors.purple, fontFamily: fonts.bold, fontSize: 8, letterSpacing: 0.8 },
  price: { color: colors.muted, fontFamily: fonts.medium, fontSize: 9 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
});
