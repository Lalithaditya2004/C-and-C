import { Check, ChevronRight, Heart, LockKeyhole, Mountain, Zap } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useMemo, useState } from 'react';

import { NoticeModal } from '@/components/notice-modal';
import { ResourceBar } from '@/components/resource-bar';
import { ScreenShell } from '@/components/screen-shell';
import { SectionHeading } from '@/components/section-heading';
import { levels } from '@/data/levels';
import { useGameState } from '@/state/game-state';
import { colors, fonts, volumeColors } from '@/theme';
import { adUnits } from '@/ads/ad-units';
import { NativeAdCard } from '@/ads/native-ad-card';
import { useRewardedAction } from '@/ads/use-rewarded-action';

const volumeInfo = [
  { id: 1, title: 'First Shores', body: 'Small maps · learn the currents' },
  { id: 2, title: 'High Country', body: 'Medium maps · longer crossings' },
  { id: 3, title: 'Worldspine', body: 'Large maps · many continents' },
  { id: 4, title: 'The Summit', body: 'Massive 9×9 expeditions' },
];

export function LevelsScreen() {
  const [volume, setVolume] = useState(1);
  const [blockedLevel, setBlockedLevel] = useState<number | null>(null);
  const router = useRouter();
  const { progress, dispatch, isLevelUnlocked } = useGameState();
  const visible = useMemo(() => levels.filter((level) => level.volume === volume), [volume]);
  const completedLevels = useMemo(() => new Set(progress.completedLevels), [progress.completedLevels]);
  const [pendingHeartLevel, setPendingHeartLevel] = useState<number | null>(null);
  const { showAd: showHeartAd } = useRewardedAction(adUnits.hearts, () => {
    dispatch({ type: 'watch-heart-ad', now: Date.now() });
    const id = pendingHeartLevel;
    setPendingHeartLevel(null);
    setBlockedLevel(null);
    if (id) setTimeout(() => router.push({ pathname: '/game/[level]', params: { level: String(id) } }), 0);
  }, { preload: false });

  const openLevel = (id: number) => {
    if (!isLevelUnlocked(id)) return;
    if (progress.hearts <= 0) {
      setBlockedLevel(id);
      return;
    }
    router.push({ pathname: '/game/[level]', params: { level: String(id) } });
  };

  return (
    <ScreenShell>
      <ResourceBar />
      <View style={styles.headingRow}>
        <SectionHeading eyebrow="EXPEDITION MAP" title="50 crossings" body="Visit every continent to chart the next route." />
        {__DEV__ ? (
          <View style={styles.devControl}>
            <Text style={styles.devLabel}>DEV</Text>
            <Switch
              accessibilityLabel="Developer mode unlock all levels"
              value={progress.developerMode}
              onValueChange={() => dispatch({ type: 'toggle-developer-mode' })}
              trackColor={{ false: '#CBD5E1', true: '#C4B5FD' }}
              thumbColor={progress.developerMode ? colors.purple : colors.white}
              style={styles.devSwitch}
            />
          </View>
        ) : null}
      </View>

      <View style={styles.volumeTabs}>
        {volumeInfo.map((item) => (
          <Pressable
            key={item.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: volume === item.id }}
            onPress={() => setVolume(item.id)}
            style={({ pressed }) => [styles.volumeTab, volume === item.id && { backgroundColor: volumeColors[item.id - 1] }, pressed && styles.pressed]}
          >
            <Text style={[styles.volumeNumber, volume === item.id && styles.volumeSelected]}>V{item.id}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.volumeHeader}>
        <View style={[styles.volumeIcon, { backgroundColor: `${volumeColors[volume - 1]}18` }]}>
          <Mountain size={21} color={volumeColors[volume - 1]} />
        </View>
        <View>
          <Text style={styles.volumeTitle}>Volume {volume} · {volumeInfo[volume - 1].title}</Text>
          <Text style={styles.volumeBody}>{volumeInfo[volume - 1].body}</Text>
        </View>
      </View>

      <View style={styles.levelList}>
        {visible.map((level, index) => {
          const unlocked = isLevelUnlocked(level.id);
          const complete = completedLevels.has(level.id);
          return <View key={level.id} style={styles.levelItem}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !unlocked }}
              accessibilityLabel={`Level ${level.id}, ${level.title}, ${unlocked ? 'unlocked' : 'locked'}`}
              onPress={() => openLevel(level.id)}
              style={({ pressed }) => [styles.levelCard, !unlocked && styles.locked, pressed && unlocked && styles.pressed]}
            >
              <View style={[styles.levelNode, { borderColor: volumeColors[volume - 1] }, complete && { backgroundColor: volumeColors[volume - 1] }]}>
                {complete ? <Check size={18} color={colors.white} strokeWidth={3} /> : unlocked ? <Text style={styles.levelNumber}>{level.id}</Text> : <LockKeyhole size={15} color={colors.faint} />}
              </View>
              <View style={styles.levelCopy}>
                <View style={styles.levelTitleRow}>
                  <Text style={styles.levelTitle}>{level.title}</Text>
                  <Text style={styles.difficulty}>{level.difficulty.toUpperCase()}</Text>
                </View>
                <Text style={styles.levelMeta}>{level.terrain.length}×{level.terrain.length} · {level.targets.length} continents · {formatTime(level.timeLimit)}</Text>
                <View style={styles.energyRow}><Zap size={11} color={colors.purple} fill="#EDE9FE" /><Text style={styles.energy}>Exact energy {level.minimumEnergy}</Text></View>
              </View>
              <ChevronRight size={18} color={unlocked ? colors.muted : colors.faint} />
            </Pressable>
            {(index + 1) % 4 === 0 && index < visible.length - 1 ? (
              <NativeAdCard unitId={adUnits.levelsNative} compact loadDelay={350 + index * 80} />
            ) : null}
          </View>;
        })}
      </View>
      <NoticeModal
        visible={blockedLevel !== null}
        eyebrow="EXPEDITION LIVES"
        title="No hearts yet"
        body="One heart refills every 10 minutes, or you can restore one now with a rewarded ad."
        icon={<Heart size={29} color={colors.heart} fill={colors.heart} />}
        iconBackground="#FFE4E6"
        primary={{ label: 'WATCH AD · START LEVEL', onPress: () => { setPendingHeartLevel(blockedLevel); showHeartAd(); } }}
        secondary={{ label: 'WAIT FOR REFILL', onPress: () => setBlockedLevel(null) }}
        onRequestClose={() => setBlockedLevel(null)}
      />
    </ScreenShell>
  );
}

function formatTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${(seconds % 60).toString().padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  headingRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  devControl: { marginLeft: 'auto', alignItems: 'center', gap: 2, paddingTop: 3 },
  devLabel: { color: colors.faint, fontFamily: fonts.bold, fontSize: 7, letterSpacing: 1.2 },
  devSwitch: { transform: [{ scale: 0.72 }] },
  volumeTabs: { flexDirection: 'row', gap: 8, padding: 5, backgroundColor: 'rgba(255,255,255,0.68)', borderRadius: 21 },
  volumeTab: { flex: 1, height: 38, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  volumeNumber: { color: colors.muted, fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.6 },
  volumeSelected: { color: colors.white },
  volumeHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  volumeIcon: { width: 48, height: 48, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  volumeTitle: { color: colors.ink, fontFamily: fonts.semiBold, fontSize: 15 },
  volumeBody: { color: colors.muted, fontFamily: fonts.regular, fontSize: 10, paddingTop: 3 },
  levelList: { gap: 10 },
  levelItem: { gap: 10 },
  levelCard: { minHeight: 100, borderRadius: 24, borderCurve: 'continuous', flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, backgroundColor: 'rgba(255,255,255,0.78)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.96)', boxShadow: '0 8px 22px rgba(31,41,55,0.07)' },
  levelNode: { width: 46, height: 46, borderRadius: 16, borderWidth: 2, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  levelNumber: { color: colors.ink, fontFamily: fonts.bold, fontSize: 14 },
  levelCopy: { flex: 1, gap: 4 },
  levelTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 5 },
  levelTitle: { flex: 1, color: colors.ink, fontFamily: fonts.semiBold, fontSize: 14 },
  difficulty: { color: colors.faint, fontFamily: fonts.bold, fontSize: 7, letterSpacing: 0.8 },
  levelMeta: { color: colors.muted, fontFamily: fonts.regular, fontSize: 9 },
  energyRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  energy: { color: colors.purple, fontFamily: fonts.medium, fontSize: 9 },
  locked: { opacity: 0.48 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.99 }] },
});
