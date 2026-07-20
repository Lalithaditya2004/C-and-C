import { ArrowRight, BookOpenCheck, Footprints, Target } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MiniTerrain } from '@/components/mini-terrain';
import { ResourceBar } from '@/components/resource-bar';
import { ScreenShell } from '@/components/screen-shell';
import { getLevel } from '@/data/levels';
import { getTheme } from '@/data/shop-catalog';
import { useGameState } from '@/state/game-state';
import { colors, fonts } from '@/theme';

export function HomeScreen() {
  const router = useRouter();
  const { progress, nextLevel } = useGameState();
  const level = getLevel(nextLevel);
  const theme = getTheme(progress.selectedTheme);
  const completed = progress.completedLevels.length;

  const continueGame = () => {
    if (progress.hearts <= 0) {
      router.push('/shop');
      return;
    }
    router.push({ pathname: '/game/[level]', params: { level: String(nextLevel) } });
  };

  return (
    <ScreenShell>
      <ResourceBar />

      <View style={styles.brandRow}>
        <View>
          <Text style={styles.kicker}>A TOPOGRAPHIC PUZZLE</Text>
          <Text style={styles.brand}>Continental</Text>
          <Text style={styles.brandAccent}>Connect.</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Open How to Play guide" onPress={() => router.push('/how-to-play')} style={({ pressed }) => [styles.guideBadge, pressed && styles.pressed]}>
          <View style={styles.guideIcon}><BookOpenCheck size={20} color={colors.purple} strokeWidth={2} /></View>
          <Text style={styles.guideText}>GUIDE</Text>
        </Pressable>
      </View>

      <LinearGradient
        colors={[...theme.hero]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={styles.heroCopy}>
          <View style={styles.livePill}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>NEXT EXPEDITION</Text>
          </View>
          <Text style={styles.heroTitle}>{level.title}</Text>
          <Text style={styles.heroBody}>Find all perfect continents between two oceans.</Text>
          <View style={styles.heroStats}>
            <Text style={styles.heroStat}>LEVEL {level.id.toString().padStart(2, '0')}</Text>
            <Text style={styles.heroStat}>{level.terrain.length}×{level.terrain.length}</Text>
            <Text style={styles.heroStat}>{level.targets.length} CONTINENTS</Text>
          </View>
        </View>
        <View style={styles.terrainWrap}><MiniTerrain /></View>
      </LinearGradient>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={progress.hearts > 0 ? `Play level ${nextLevel}, costs one heart` : 'Open supply shop'}
        onPress={continueGame}
        style={({ pressed }) => [styles.continueButton, pressed && styles.pressed]}
      >
        <View>
          <Text style={styles.continueEyebrow}>{progress.hearts > 0 ? 'CONTINUE · 1 HEART' : 'OUT OF HEARTS'}</Text>
          <Text style={styles.continueTitle}>{progress.hearts > 0 ? level.title : 'Visit Supplies'}</Text>
        </View>
        <View style={styles.arrow}><ArrowRight size={20} color={colors.ink} /></View>
      </Pressable>

      <View style={styles.progressBlock}>
        <View style={styles.progressCopy}>
          <Text style={styles.progressLabel}>WORLD MAP</Text>
          <Text style={styles.progressValue}>{completed} / 50</Text>
        </View>
        <View style={styles.track}><View style={[styles.fill, { width: `${(completed / 50) * 100}%` }]} /></View>
      </View>

      <View style={styles.missionCard}>
        <Text style={styles.missionEyebrow}>HOW TO WIN</Text>
        <HomeStep number="1" Icon={Target} text="Find all valid continents." />
        <View style={styles.missionDivider} />
        <HomeStep number="2" Icon={Footprints} text="Visit every continent with the marker before energy or time runs out." />
      </View>
    </ScreenShell>
  );
}

function HomeStep({ number, Icon, text }: { number: string; Icon: typeof Target; text: string }) {
  return (
    <View style={styles.homeStep}>
      <View style={styles.stepNumber}><Text style={styles.stepNumberText}>{number}</Text></View>
      <View style={styles.stepIcon}><Icon size={17} color={colors.purple} /></View>
      <Text style={styles.stepText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  kicker: { color: colors.purple, fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.8 },
  brand: { color: colors.ink, fontFamily: fonts.bold, fontSize: 37, letterSpacing: -1.8, lineHeight: 40 },
  brandAccent: { color: colors.purple, fontFamily: fonts.bold, fontSize: 37, letterSpacing: -1.8, lineHeight: 38 },
  guideBadge: { minWidth: 62, minHeight: 66, paddingHorizontal: 8, borderRadius: 21, alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.82)', boxShadow: '0 8px 20px rgba(31,41,55,0.08)' },
  guideIcon: { width: 35, height: 31, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EDE9FE' },
  guideText: { color: colors.purple, fontFamily: fonts.bold, fontSize: 7, letterSpacing: 1 },
  hero: { minHeight: 382, borderRadius: 32, borderCurve: 'continuous', padding: 22, overflow: 'hidden', boxShadow: '0 20px 44px rgba(17,24,39,0.25)' },
  heroCopy: { zIndex: 2, gap: 8, maxWidth: 230 },
  livePill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 9, height: 24, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.68)' },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.atlantic },
  liveText: { color: colors.purple, fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1.2 },
  heroTitle: { color: colors.ink, fontFamily: fonts.bold, fontSize: 27, letterSpacing: -0.8 },
  heroBody: { color: colors.muted, fontFamily: fonts.regular, fontSize: 12, lineHeight: 17 },
  heroStats: { flexDirection: 'row', gap: 12, paddingTop: 3 },
  heroStat: { color: '#64748B', fontFamily: fonts.bold, fontSize: 7, letterSpacing: 0.8 },
  terrainWrap: { position: 'absolute', right: -7, bottom: -10 },
  continueButton: { minHeight: 78, borderRadius: 25, borderCurve: 'continuous', backgroundColor: colors.white, paddingHorizontal: 19, paddingVertical: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 12px 28px rgba(31,41,55,0.12)' },
  continueEyebrow: { color: colors.purple, fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1.4 },
  continueTitle: { color: colors.ink, fontFamily: fonts.semiBold, fontSize: 16, paddingTop: 3 },
  arrow: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#EDE9FE', alignItems: 'center', justifyContent: 'center' },
  progressBlock: { gap: 8 },
  progressCopy: { flexDirection: 'row', justifyContent: 'space-between' },
  progressLabel: { color: colors.muted, fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.3 },
  progressValue: { color: colors.ink, fontFamily: fonts.semiBold, fontSize: 11, fontVariant: ['tabular-nums'] },
  track: { height: 6, borderRadius: 3, backgroundColor: '#D7DCE2', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3, backgroundColor: colors.purple },
  missionCard: { padding: 15, gap: 8, borderRadius: 23, borderCurve: 'continuous', backgroundColor: 'rgba(255,255,255,0.72)' },
  missionEyebrow: { color: colors.purple, fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1.3, paddingBottom: 2 },
  homeStep: { minHeight: 43, flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepNumber: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.purple },
  stepNumberText: { color: colors.white, fontFamily: fonts.bold, fontSize: 9 },
  stepIcon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EDE9FE' },
  stepText: { flex: 1, color: colors.ink, fontFamily: fonts.semiBold, fontSize: 10, lineHeight: 14 },
  missionDivider: { height: StyleSheet.hairlineWidth, marginLeft: 30, backgroundColor: '#D7DCE2' },
  pressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
});
