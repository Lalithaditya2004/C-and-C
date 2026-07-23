import { Heart, Play, TimerReset } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { useGameState } from '@/state/game-state';
import { HEART_REGEN_MS, MAX_HEARTS } from '@/state/progress-reducer';
import { colors, fonts } from '@/theme';
import { adUnits } from '@/ads/ad-units';
import { useRewardedAction } from '@/ads/use-rewarded-action';

export function LivesModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { progress, dispatch } = useGameState();
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (!visible) return;
    const kickoff = setTimeout(() => setNow(Date.now()), 0);
    const timer = setInterval(() => setNow(Date.now()), 1_000);
    return () => {
      clearTimeout(kickoff);
      clearInterval(timer);
    };
  }, [visible]);

  const countdown = useMemo(() => {
    if (progress.hearts >= MAX_HEARTS) return 'FULL';
    const remaining = Math.max(0, progress.heartAnchor + HEART_REGEN_MS - (now || progress.heartAnchor));
    const totalSeconds = Math.ceil(remaining / 1_000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }, [now, progress.heartAnchor, progress.hearts]);

  const watchAd = () => {
    if (progress.hearts >= MAX_HEARTS) return;
    dispatch({ type: 'watch-heart-ad', now: Date.now() });
  };
  const { showAd, isLoaded } = useRewardedAction(adUnits.hearts, watchAd);

  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.heartIcon}><Heart size={29} color={colors.heart} fill={colors.heart} /></View>
          <Text style={styles.eyebrow}>EXPEDITION LIVES</Text>
          <Text style={styles.title}>{progress.hearts} of {MAX_HEARTS} hearts</Text>
          <View style={styles.timerCard}>
            <TimerReset size={22} color={colors.purple} />
            <View style={styles.timerCopy}>
              <Text style={styles.timerLabel}>{countdown === 'FULL' ? 'HEARTS ARE FULL' : 'NEXT HEART IN'}</Text>
              <Text style={styles.timerValue}>{countdown}</Text>
            </View>
          </View>
          <View style={styles.info}>
            <Text style={styles.infoText}>• One heart refills automatically every 10 minutes.</Text>
            <Text style={styles.infoText}>• Watch an ad to get 1 heart immediately.</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: progress.hearts >= MAX_HEARTS }}
            disabled={progress.hearts >= MAX_HEARTS}
            onPress={showAd}
            style={({ pressed }) => [styles.adButton, progress.hearts >= MAX_HEARTS && styles.disabled, pressed && styles.pressed]}
          >
            {progress.hearts >= MAX_HEARTS ? (
              <Text style={styles.adButtonDisabledText}>ALL HEARTS RESTORED</Text>
            ) : (
              <>
                <View style={styles.playIcon}><Play size={15} color={colors.heart} fill={colors.heart} /></View>
                <View style={styles.adCopy}><Text style={styles.adButtonText}>{isLoaded ? 'Watch a short ad' : 'Loading ad…'}</Text><Text style={styles.adButtonSubtext}>Restore a heart after completion</Text></View>
                <View style={styles.rewardPill}><Heart size={13} color={colors.heart} fill={colors.heart} /><Text style={styles.rewardText}>+1</Text></View>
              </>
            )}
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
  heartIcon: { width: 66, height: 66, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFE4E6' },
  eyebrow: { color: colors.heart, fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.5, paddingTop: 16 },
  title: { color: colors.ink, fontFamily: fonts.bold, fontSize: 25, letterSpacing: -0.7, paddingTop: 5 },
  timerCard: { width: '100%', minHeight: 76, marginTop: 18, paddingHorizontal: 17, flexDirection: 'row', alignItems: 'center', gap: 13, borderRadius: 21, backgroundColor: '#EDE9FE' },
  timerCopy: { flex: 1 },
  timerLabel: { color: colors.purple, fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1.1 },
  timerValue: { color: colors.ink, fontFamily: fonts.bold, fontSize: 23, fontVariant: ['tabular-nums'], paddingTop: 2 },
  info: { width: '100%', gap: 7, paddingTop: 17 },
  infoText: { color: colors.muted, fontFamily: fonts.regular, fontSize: 11, lineHeight: 16 },
  adButton: { width: '100%', minHeight: 64, marginTop: 20, paddingHorizontal: 12, borderRadius: 21, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.heart },
  playIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  adCopy: { flex: 1 },
  adButtonText: { color: colors.white, fontFamily: fonts.bold, fontSize: 12 },
  adButtonSubtext: { color: 'rgba(255,255,255,0.76)', fontFamily: fonts.medium, fontSize: 8, paddingTop: 2 },
  rewardPill: { height: 32, minWidth: 52, paddingHorizontal: 9, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: colors.white },
  rewardText: { color: colors.heart, fontFamily: fonts.bold, fontSize: 11 },
  adButtonDisabledText: { flex: 1, color: colors.white, fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1, textAlign: 'center' },
  close: { paddingHorizontal: 18, paddingTop: 16, paddingBottom: 4 },
  closeText: { color: colors.muted, fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1 },
  disabled: { opacity: 0.42 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.99 }] },
});
