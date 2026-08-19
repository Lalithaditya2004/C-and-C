import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, type Href } from 'expo-router';
import { ArrowRight, Clock3, Footprints, LockKeyhole, Sparkles, Target, Trophy } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ResourceBar } from '@/components/resource-bar';
import { ScreenShell } from '@/components/screen-shell';
import { SectionHeading } from '@/components/section-heading';
import { useGameState } from '@/state/game-state';
import { colors, fonts } from '@/theme';

export function TimeTrialScreen() {
  const router = useRouter();
  const { progress, isTimeTrialUnlocked } = useGameState();
  const completedThrough = Math.min(6, progress.completedLevels.filter((level) => level <= 6).length);

  const startRun = () => {
    if (progress.hearts <= 0) {
      router.push('/shop');
      return;
    }
    router.push('/time-trial-play' as Href);
  };

  return (
    <ScreenShell>
      <ResourceBar />
      <SectionHeading
        eyebrow="ENDLESS MODE"
        title="Time Trial"
        body="Race the storm across fresh terrain and build a record that stays on this device."
      />

      {isTimeTrialUnlocked ? (
        <>
          <LinearGradient colors={['#312E81', '#7C3AED', '#C026D3']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
            <View style={styles.heroTop}>
              <View style={styles.modePill}><Sparkles size={13} color="#FDE68A" /><Text style={styles.modePillText}>UNLOCKED</Text></View>
              <View style={styles.clockIcon}><Clock3 size={29} color={colors.white} /></View>
            </View>
            <Text style={styles.heroTitle}>Outrun the storm.</Text>
            <Text style={styles.heroBody}>Start small, clear round after round, and keep climbing once the maps reach 9×9.</Text>
            <View style={styles.recordRow}>
              <RecordStat label="LOCAL BEST" value={progress.timeTrialBestScore.toLocaleString()} />
              <View style={styles.recordDivider} />
              <RecordStat label="BEST ROUND" value={progress.timeTrialBestRound ? String(progress.timeTrialBestRound) : '—'} />
            </View>
          </LinearGradient>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={progress.hearts > 0 ? 'Start Time Trial, costs one heart' : 'Open supply shop'}
            onPress={startRun}
            style={({ pressed }) => [styles.startButton, pressed && styles.pressed]}
          >
            <View>
              <Text style={styles.startEyebrow}>{progress.hearts > 0 ? 'START · 1 HEART' : 'OUT OF HEARTS'}</Text>
              <Text style={styles.startTitle}>{progress.hearts > 0 ? 'Start a new run' : 'Visit Supplies'}</Text>
            </View>
            <View style={styles.startArrow}><ArrowRight size={20} color={colors.white} /></View>
          </Pressable>
        </>
      ) : (
        <View style={styles.lockedCard}>
          <View style={styles.lockIcon}><LockKeyhole size={30} color={colors.purple} /></View>
          <Text style={styles.lockedEyebrow}>LOCKED CHALLENGE</Text>
          <Text style={styles.lockedTitle}>Complete level 6 first</Text>
          <Text style={styles.lockedBody}>Level 6 teaches marker movement and Trail Steps. Finish it once, then Time Trial unlocks permanently.</Text>
          <View style={styles.unlockProgress}>
            <View style={styles.unlockCopy}><Text style={styles.unlockLabel}>TRAINING PROGRESS</Text><Text style={styles.unlockValue}>{completedThrough} / 6</Text></View>
            <View style={styles.track}><View style={[styles.fill, { width: `${(completedThrough / 6) * 100}%` }]} /></View>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Open expedition map" onPress={() => router.push('/levels')} style={({ pressed }) => [styles.mapButton, pressed && styles.pressed]}>
            <Text style={styles.mapButtonText}>OPEN EXPEDITION MAP</Text><ArrowRight size={17} color={colors.purple} />
          </Pressable>
        </View>
      )}

      <View style={styles.rulesCard}>
        <Text style={styles.rulesEyebrow}>HOW THE RUN WORKS</Text>
        <Rule Icon={Clock3} title="Beat the clock" body="Begin with 45 seconds. Clear rounds to earn a time boost while the storm accelerates." />
        <View style={styles.ruleDivider} />
        <Rule Icon={Trophy} title="Score every clear" body="Larger maps, more continents, and spare time are worth more points." />
        <View style={styles.ruleDivider} />
        <Rule Icon={Target} title="Carry a field kit" body="Each run includes 2 Surveys and 2 Trail Steps. Hints never use your saved supplies." />
        <View style={styles.ruleDivider} />
        <Rule Icon={Footprints} title="Keep going" body="Terrain grows from 3×3 to 9×9, then fresh 9×9 rounds continue until the run ends." />
      </View>
    </ScreenShell>
  );
}

function RecordStat({ label, value }: { label: string; value: string }) {
  return <View style={styles.recordStat}><Text style={styles.recordLabel}>{label}</Text><Text style={styles.recordValue}>{value}</Text></View>;
}

function Rule({ Icon, title, body }: { Icon: typeof Clock3; title: string; body: string }) {
  return (
    <View style={styles.rule}>
      <View style={styles.ruleIcon}><Icon size={18} color={colors.purple} /></View>
      <View style={styles.ruleCopy}><Text style={styles.ruleTitle}>{title}</Text><Text style={styles.ruleBody}>{body}</Text></View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { minHeight: 285, padding: 22, borderRadius: 32, borderCurve: 'continuous', overflow: 'hidden', boxShadow: '0 20px 42px rgba(76,29,149,0.28)' },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  modePill: { height: 27, paddingHorizontal: 10, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.16)' },
  modePillText: { color: '#FEF3C7', fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1.2 },
  clockIcon: { width: 55, height: 55, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.15)' },
  heroTitle: { color: colors.white, fontFamily: fonts.bold, fontSize: 29, letterSpacing: -1, paddingTop: 20 },
  heroBody: { color: 'rgba(255,255,255,0.78)', fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, paddingTop: 7, maxWidth: 310 },
  recordRow: { minHeight: 68, flexDirection: 'row', alignItems: 'center', marginTop: 20, paddingHorizontal: 16, borderRadius: 21, backgroundColor: 'rgba(15,23,42,0.2)' },
  recordStat: { flex: 1, alignItems: 'center', gap: 3 },
  recordLabel: { color: 'rgba(255,255,255,0.62)', fontFamily: fonts.bold, fontSize: 7, letterSpacing: 1 },
  recordValue: { color: colors.white, fontFamily: fonts.bold, fontSize: 19, fontVariant: ['tabular-nums'] },
  recordDivider: { width: 1, height: 32, backgroundColor: 'rgba(255,255,255,0.18)' },
  startButton: { minHeight: 78, paddingHorizontal: 19, borderRadius: 25, borderCurve: 'continuous', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.ink, boxShadow: '0 12px 28px rgba(31,41,55,0.18)' },
  startEyebrow: { color: '#C4B5FD', fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1.2 },
  startTitle: { color: colors.white, fontFamily: fonts.semiBold, fontSize: 16, paddingTop: 3 },
  startArrow: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.purple },
  lockedCard: { padding: 23, borderRadius: 30, borderCurve: 'continuous', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.82)', borderWidth: 1, borderColor: colors.white, boxShadow: '0 14px 34px rgba(31,41,55,0.09)' },
  lockIcon: { width: 65, height: 65, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EDE9FE' },
  lockedEyebrow: { color: colors.purple, fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1.4, paddingTop: 16 },
  lockedTitle: { color: colors.ink, fontFamily: fonts.bold, fontSize: 23, letterSpacing: -0.6, paddingTop: 5, textAlign: 'center' },
  lockedBody: { color: colors.muted, fontFamily: fonts.regular, fontSize: 11, lineHeight: 17, textAlign: 'center', paddingTop: 8, paddingHorizontal: 5 },
  unlockProgress: { width: '100%', gap: 8, paddingTop: 20 },
  unlockCopy: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  unlockLabel: { color: colors.muted, fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1 },
  unlockValue: { color: colors.ink, fontFamily: fonts.bold, fontSize: 11, fontVariant: ['tabular-nums'] },
  track: { height: 7, borderRadius: 4, overflow: 'hidden', backgroundColor: '#D7DCE2' },
  fill: { height: '100%', borderRadius: 4, backgroundColor: colors.purple },
  mapButton: { width: '100%', minHeight: 51, marginTop: 19, paddingHorizontal: 17, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#EDE9FE' },
  mapButtonText: { color: colors.purple, fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1 },
  rulesCard: { padding: 18, gap: 12, borderRadius: 25, borderCurve: 'continuous', backgroundColor: 'rgba(255,255,255,0.7)' },
  rulesEyebrow: { color: colors.purple, fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1.3 },
  rule: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 11 },
  ruleIcon: { width: 39, height: 39, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EDE9FE' },
  ruleCopy: { flex: 1, gap: 2 },
  ruleTitle: { color: colors.ink, fontFamily: fonts.semiBold, fontSize: 11 },
  ruleBody: { color: colors.muted, fontFamily: fonts.regular, fontSize: 9, lineHeight: 13 },
  ruleDivider: { height: StyleSheet.hairlineWidth, marginLeft: 50, backgroundColor: '#D7DCE2' },
  pressed: { opacity: 0.84, transform: [{ scale: 0.99 }] },
});
