import { Coins, Diamond, Heart } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LivesModal } from '@/components/lives-modal';
import { CoinsModal } from '@/components/coins-modal';
import { DiamondsModal } from '@/components/diamonds-modal';
import { useGameState } from '@/state/game-state';
import { colors, fonts } from '@/theme';

export function ResourceBar() {
  const { progress } = useGameState();
  const [livesVisible, setLivesVisible] = useState(false);
  const [coinsVisible, setCoinsVisible] = useState(false);
  const [diamondsVisible, setDiamondsVisible] = useState(false);
  return (
    <>
      <View style={styles.row} accessibilityLabel="Player resources">
        <Pressable accessibilityRole="button" accessibilityLabel={`${progress.hearts} of 10 hearts. Open heart information.`} onPress={() => setLivesVisible(true)} style={({ pressed }) => [styles.pill, pressed && styles.pressed]}>
          <Heart size={15} color={colors.heart} fill={colors.heart} strokeWidth={2.4} />
          <Text style={styles.value}>{progress.hearts}/10</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`${progress.coins} coins. Open coin information.`} onPress={() => setCoinsVisible(true)} style={({ pressed }) => [styles.pill, pressed && styles.pressed]}>
          <Coins size={15} color={colors.coin} strokeWidth={2.4} />
          <Text style={styles.value}>{progress.coins.toLocaleString()}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`${progress.diamonds} diamonds. Open diamond information.`} onPress={() => setDiamondsVisible(true)} style={({ pressed }) => [styles.pill, pressed && styles.pressed]}>
          <Diamond size={15} color={colors.diamond} strokeWidth={2.4} />
          <Text style={styles.value}>{progress.diamonds.toLocaleString()}</Text>
        </Pressable>
      </View>
      {livesVisible ? <LivesModal visible onClose={() => setLivesVisible(false)} /> : null}
      {coinsVisible ? <CoinsModal visible onClose={() => setCoinsVisible(false)} /> : null}
      {diamondsVisible ? <DiamondsModal visible onClose={() => setDiamondsVisible(false)} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'flex-end', gap: 7 },
  pill: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.82)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.96)',
    boxShadow: '0 6px 18px rgba(31,41,55,0.08)',
  },
  value: { color: colors.ink, fontFamily: fonts.semiBold, fontSize: 12, fontVariant: ['tabular-nums'] },
  pressed: { opacity: 0.75, transform: [{ scale: 0.97 }] },
});
