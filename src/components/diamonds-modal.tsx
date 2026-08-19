import { Diamond, Play, Sparkles } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { DIAMOND_AD_REWARD, DIAMOND_ADS_REQUIRED } from '@/data/shop-catalog';
import { useGameState } from '@/state/game-state';
import { colors, fonts } from '@/theme';
import { adUnits } from '@/ads/ad-units';
import { useRewardedAction } from '@/ads/use-rewarded-action';

export function DiamondsModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { progress, dispatch } = useGameState();
  const [rewardEarned, setRewardEarned] = useState(false);
  const displayedProgress = rewardEarned ? DIAMOND_ADS_REQUIRED : progress.adProgress;

  const watchAd = () => {
    const completesStreak = progress.adProgress === DIAMOND_ADS_REQUIRED - 1;
    dispatch({ type: 'watch-diamond-ad' });
    setRewardEarned(completesStreak);
  };
  const { showAd, isLoaded } = useRewardedAction(adUnits.diamonds, watchAd);

  const close = () => {
    setRewardEarned(false);
    onClose();
  };

  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="fade" onRequestClose={close}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.icon}><Diamond size={31} color={colors.diamond} /></View>
          <Text style={styles.eyebrow}>EXPLORER DIAMONDS</Text>
          <Text style={styles.title}>{progress.diamonds.toLocaleString()} diamonds</Text>
          <Text style={styles.body}>Complete all five rewarded ads to receive five premium diamonds.</Text>

          <View style={[styles.streakCard, rewardEarned && styles.earnedCard]}>
            <View style={styles.streakHeader}>
              <View><Text style={styles.streakLabel}>{rewardEarned ? 'STREAK COMPLETE' : 'CURRENT STREAK'}</Text><Text style={styles.streakValue}>{displayedProgress} of {DIAMOND_ADS_REQUIRED} ads</Text></View>
              <View style={styles.rewardPill}><Sparkles size={14} color={colors.diamond} /><Text style={styles.rewardText}>+{DIAMOND_AD_REWARD}</Text></View>
            </View>
            <View style={styles.dots}>
              {Array.from({ length: DIAMOND_ADS_REQUIRED }, (_, index) => <View key={index} style={[styles.dot, index < displayedProgress && styles.dotActive]} />)}
            </View>
            <Text style={styles.streakHelp}>{rewardEarned ? `${DIAMOND_AD_REWARD} diamonds were added to your balance.` : `${DIAMOND_ADS_REQUIRED - progress.adProgress} more ad${DIAMOND_ADS_REQUIRED - progress.adProgress === 1 ? '' : 's'} to the reward.`}</Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Watch rewarded ad ${progress.adProgress + 1} of ${DIAMOND_ADS_REQUIRED}`}
            onPress={showAd}
            style={({ pressed }) => [styles.adButton, pressed && styles.pressed]}
          >
            <View style={styles.playIcon}><Play size={16} color={colors.diamond} fill={colors.diamond} /></View>
            <View style={styles.adCopy}><Text style={styles.adTitle}>{isLoaded ? (rewardEarned ? 'Start another streak' : 'Watch a short ad') : 'Loading ad…'}</Text><Text style={styles.adBody}>Ad {progress.adProgress + 1} of {DIAMOND_ADS_REQUIRED}</Text></View>
            <View style={styles.amountPill}><Diamond size={13} color={colors.diamond} /><Text style={styles.amount}>+{DIAMOND_AD_REWARD}</Text></View>
          </Pressable>

          <Pressable accessibilityRole="button" onPress={close} style={({ pressed }) => [styles.close, pressed && styles.pressed]}><Text style={styles.closeText}>CLOSE</Text></Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 22, backgroundColor: 'rgba(15,23,42,0.76)' },
  card: { width: '100%', maxWidth: 390, alignItems: 'center', padding: 25, borderRadius: 32, borderCurve: 'continuous', backgroundColor: colors.surface, boxShadow: '0 30px 72px rgba(0,0,0,0.34)' },
  icon: { width: 66, height: 66, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E0F2FE' },
  eyebrow: { color: colors.diamond, fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.5, paddingTop: 16 },
  title: { color: colors.ink, fontFamily: fonts.bold, fontSize: 25, letterSpacing: -0.7, paddingTop: 5, fontVariant: ['tabular-nums'] },
  body: { color: colors.muted, fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, textAlign: 'center', paddingHorizontal: 8, paddingTop: 8 },
  streakCard: { width: '100%', minHeight: 123, marginTop: 18, padding: 16, gap: 11, borderRadius: 21, borderCurve: 'continuous', backgroundColor: '#EFF8FC' },
  earnedCard: { backgroundColor: '#ECFDF5' },
  streakHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  streakLabel: { color: colors.diamond, fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1 },
  streakValue: { color: colors.ink, fontFamily: fonts.bold, fontSize: 18, paddingTop: 2, fontVariant: ['tabular-nums'] },
  rewardPill: { height: 34, paddingHorizontal: 11, borderRadius: 17, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.white },
  rewardText: { color: colors.diamond, fontFamily: fonts.bold, fontSize: 11 },
  dots: { flexDirection: 'row', gap: 5 },
  dot: { flex: 1, height: 7, borderRadius: 4, backgroundColor: '#CBDCE5' },
  dotActive: { backgroundColor: colors.diamond },
  streakHelp: { color: colors.muted, fontFamily: fonts.medium, fontSize: 9 },
  adButton: { width: '100%', minHeight: 64, marginTop: 18, paddingHorizontal: 12, borderRadius: 21, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.diamond },
  playIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  adCopy: { flex: 1 },
  adTitle: { color: colors.white, fontFamily: fonts.bold, fontSize: 12 },
  adBody: { color: 'rgba(255,255,255,0.78)', fontFamily: fonts.medium, fontSize: 8, paddingTop: 2 },
  amountPill: { minWidth: 51, height: 32, paddingHorizontal: 8, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: colors.white },
  amount: { color: colors.diamond, fontFamily: fonts.bold, fontSize: 11 },
  close: { paddingHorizontal: 18, paddingTop: 16, paddingBottom: 4 },
  closeText: { color: colors.muted, fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
});
