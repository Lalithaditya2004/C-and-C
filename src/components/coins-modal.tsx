import { Coins, Play, Sparkles } from 'lucide-react-native';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { COIN_AD_REWARD } from '@/data/shop-catalog';
import { useGameState } from '@/state/game-state';
import { colors, fonts } from '@/theme';
import { adUnits } from '@/ads/ad-units';
import { useRewardedAction } from '@/ads/use-rewarded-action';

export function CoinsModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { progress, dispatch } = useGameState();
  const { showAd, isLoaded } = useRewardedAction(adUnits.coins, () => dispatch({ type: 'watch-coin-ad' }));

  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.icon}><Coins size={30} color={colors.coin} /></View>
          <Text style={styles.eyebrow}>EXPEDITION COINS</Text>
          <Text style={styles.title}>{progress.coins.toLocaleString()} coins</Text>
          <Text style={styles.body}>Complete new levels to earn coins, or watch a rewarded ad for a small bonus.</Text>

          <View style={styles.rewardCard}>
            <Sparkles size={20} color={colors.coin} />
            <View style={styles.rewardCopy}><Text style={styles.rewardLabel}>ONE REWARDED AD</Text><Text style={styles.rewardValue}>+{COIN_AD_REWARD} coins</Text></View>
          </View>

          

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Watch an ad to earn ${COIN_AD_REWARD} coins`}
            onPress={showAd}
            style={({ pressed }) => [styles.adButton, pressed && styles.pressed]}
          >
            <View style={styles.playIcon}><Play size={15} color={colors.coin} fill={colors.coin} /></View>
            <View style={styles.adCopy}><Text style={styles.adTitle}>{isLoaded ? 'Watch a short ad' : 'Loading ad…'}</Text><Text style={styles.adBody}>Add {COIN_AD_REWARD} coins after completion</Text></View>
            <View style={styles.amountPill}><Coins size={13} color={colors.coin} /><Text style={styles.amount}>+{COIN_AD_REWARD}</Text></View>
          </Pressable>

          <Pressable accessibilityRole="button" onPress={onClose} style={({ pressed }) => [styles.close, pressed && styles.pressed]}><Text style={styles.closeText}>CLOSE</Text></Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 22, backgroundColor: 'rgba(15,23,42,0.76)' },
  card: { width: '100%', maxWidth: 390, alignItems: 'center', padding: 25, borderRadius: 32, borderCurve: 'continuous', backgroundColor: colors.surface, boxShadow: '0 30px 72px rgba(0,0,0,0.34)' },
  icon: { width: 66, height: 66, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FEF3C7' },
  eyebrow: { color: '#B7791F', fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.5, paddingTop: 16 },
  title: { color: colors.ink, fontFamily: fonts.bold, fontSize: 25, letterSpacing: -0.7, paddingTop: 5 },
  body: { color: colors.muted, fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, textAlign: 'center', paddingHorizontal: 8, paddingTop: 8 },
  rewardCard: { width: '100%', minHeight: 72, marginTop: 18, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 21, backgroundColor: '#FFFBEB' },
  rewardCopy: { flex: 1 },
  rewardLabel: { color: '#A16207', fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1 },
  rewardValue: { color: colors.ink, fontFamily: fonts.bold, fontSize: 19, paddingTop: 2 },
  balanceNote: { color: colors.muted, fontFamily: fonts.medium, fontSize: 9, lineHeight: 14, textAlign: 'center', paddingHorizontal: 8, paddingTop: 14 },
  adButton: { width: '100%', minHeight: 64, marginTop: 18, paddingHorizontal: 12, borderRadius: 21, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#D99A16' },
  playIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  adCopy: { flex: 1 },
  adTitle: { color: colors.white, fontFamily: fonts.bold, fontSize: 12 },
  adBody: { color: 'rgba(255,255,255,0.78)', fontFamily: fonts.medium, fontSize: 8, paddingTop: 2 },
  amountPill: { minWidth: 51, height: 32, paddingHorizontal: 8, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: colors.white },
  amount: { color: '#A16207', fontFamily: fonts.bold, fontSize: 11 },
  close: { paddingHorizontal: 18, paddingTop: 16, paddingBottom: 4 },
  closeText: { color: colors.muted, fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
});
