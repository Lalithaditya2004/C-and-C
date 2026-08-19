import { BookOpenCheck, ChevronRight, ExternalLink, Gauge, Globe2, RotateCcw, ShieldCheck, Smartphone, Star, Volume2 } from 'lucide-react-native';
import Constants from 'expo-constants';
import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { NoticeModal } from '@/components/notice-modal';
import { ResourceBar } from '@/components/resource-bar';
import { ScreenShell } from '@/components/screen-shell';
import { SectionHeading } from '@/components/section-heading';
import { useGameState } from '@/state/game-state';
import type { GameSettings } from '@/state/progress-reducer';
import { colors, fonts } from '@/theme';

const rows: { key: keyof GameSettings; title: string; body: string; Icon: typeof Volume2 }[] = [
  { key: 'sound', title: 'Sound effects', body: 'Moves, continents, and rewards', Icon: Volume2 },
  { key: 'haptics', title: 'Haptic feedback', body: 'A small pulse for every step', Icon: Smartphone },
  { key: 'reduceMotion', title: 'Reduce motion', body: 'Shorter marker animations', Icon: Gauge },
];

const links = [
  {
    title: 'Rate the app',
    body: 'Enjoying the expedition? Leave a Play Store rating',
    url: 'https://play.google.com/store/apps/details?id=com.aditya.continentalconnect',
    Icon: Star,
  },
  {
    title: 'Privacy Policy',
    body: 'Learn how Two Oceans: Logic Puzzle handles your data',
    url: 'https://lalithaditya2004.github.io/C-C-privacy-policy/',
    Icon: ShieldCheck,
  },
  {
    title: 'Play online with unlimited lives',
    body: 'Play the free web version in your browser',
    url: 'https://cnc-puzzle-game.lalithadityakaja.workers.dev/',
    Icon: Globe2,
  },
] as const;

export function SettingsScreen() {
  const router = useRouter();
  const { progress, dispatch } = useGameState();
  const [resetVisible, setResetVisible] = useState(false);
  const appName = Constants.expoConfig?.name ?? 'Two Oceans: Logic Puzzle';
  const appVersion = Constants.expoConfig?.version ?? '1.1.1';

  return (
    <ScreenShell>
      <ResourceBar />
      <SectionHeading eyebrow="BASE CAMP" title="Settings" body="Tune the expedition to feel comfortable on your device." />
      <Pressable accessibilityRole="button" accessibilityLabel="Open How to Play" onPress={() => router.push('/how-to-play' as Href)} style={({ pressed }) => [styles.guideCard, pressed && styles.pressed]}>
        <View style={styles.guideIcon}><BookOpenCheck size={22} color={colors.purple} /></View>
        <View style={styles.guideCopy}><Text style={styles.guideEyebrow}>FIELD GUIDE</Text><Text style={styles.guideTitle}>How to Play</Text><Text style={styles.guideBody}>Continent examples, ocean paths, marker movement, and energy.</Text></View>
        <ChevronRight size={18} color={colors.purple} />
      </Pressable>
      <View style={styles.card}>
        {rows.map(({ key, title, body, Icon }, index) => (
          <View key={key} style={[styles.row, index < rows.length - 1 && styles.separator]}>
            <View style={styles.icon}><Icon size={19} color={colors.ink} /></View>
            <View style={styles.copy}><Text style={styles.title}>{title}</Text><Text style={styles.body}>{body}</Text></View>
            <Switch value={progress.settings[key]} onValueChange={() => dispatch({ type: 'toggle-setting', key })} trackColor={{ false: '#CBD5E1', true: '#C4B5FD' }} thumbColor={progress.settings[key] ? colors.purple : colors.white} />
          </View>
        ))}
      </View>
      <View style={styles.card}>
        {links.map(({ title, body, url, Icon }, index) => (
          <Pressable
            key={url}
            accessibilityRole="link"
            accessibilityLabel={title}
            accessibilityHint="Opens in your browser"
            onPress={() => void Linking.openURL(url)}
            style={({ pressed }) => [styles.row, index < links.length - 1 && styles.separator, pressed && styles.pressed]}
          >
            <View style={styles.icon}><Icon size={19} color={colors.ink} /></View>
            <View style={styles.copy}><Text style={styles.title}>{title}</Text><Text style={styles.body}>{body}</Text></View>
            <ExternalLink size={17} color={colors.purple} />
          </Pressable>
        ))}
      </View>
      <View style={styles.about}>
        <View><Text style={styles.aboutTitle}>{appName}</Text><Text style={styles.aboutBody}>Version {appVersion} · 50 deterministic expeditions</Text></View>
        <View style={styles.logo}><Text style={styles.logoText}>2O</Text></View>
      </View>
      <Pressable accessibilityRole="button" onPress={() => setResetVisible(true)} style={({ pressed }) => [styles.reset, pressed && styles.pressed]}>
        <RotateCcw size={15} color={colors.danger} /><Text style={styles.resetText}>Reset local progress</Text>
      </Pressable>
      <Text style={styles.credits}>Reverse-flow BFS · Dijkstra · Held–Karp DP</Text>
      <NoticeModal
        visible={resetVisible}
        eyebrow="RESET LOCAL DATA"
        title="Start over?"
        body="Coins, diamonds, completed levels, styles, and tutorial progress will return to their original state."
        icon={<RotateCcw size={28} color={colors.danger} />}
        iconBackground="#FEE2E2"
        primary={{ label: 'RESET EVERYTHING', tone: 'danger', onPress: () => { dispatch({ type: 'reset' }); setResetVisible(false); } }}
        secondary={{ label: 'KEEP MY PROGRESS', onPress: () => setResetVisible(false) }}
        onRequestClose={() => setResetVisible(false)}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 27, borderCurve: 'continuous', paddingHorizontal: 17, backgroundColor: 'rgba(255,255,255,0.78)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.96)', boxShadow: '0 10px 28px rgba(31,41,55,0.08)' },
  guideCard: { minHeight: 88, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 24, borderCurve: 'continuous', backgroundColor: '#EDE9FE' },
  guideIcon: { width: 47, height: 47, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  guideCopy: { flex: 1 },
  guideEyebrow: { color: colors.purple, fontFamily: fonts.bold, fontSize: 7, letterSpacing: 1.1 },
  guideTitle: { color: colors.ink, fontFamily: fonts.semiBold, fontSize: 15, paddingTop: 2 },
  guideBody: { color: colors.muted, fontFamily: fonts.regular, fontSize: 9, lineHeight: 13, paddingTop: 2 },
  row: { minHeight: 82, flexDirection: 'row', alignItems: 'center', gap: 13 },
  separator: { borderBottomWidth: 1, borderBottomColor: colors.line },
  icon: { width: 41, height: 41, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F1F5F9' },
  copy: { flex: 1 },
  title: { color: colors.ink, fontFamily: fonts.semiBold, fontSize: 14 },
  body: { color: colors.muted, fontFamily: fonts.regular, fontSize: 10, paddingTop: 3 },
  about: { minHeight: 82, borderRadius: 23, padding: 17, backgroundColor: '#EDE9FE', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  aboutTitle: { color: colors.ink, fontFamily: fonts.semiBold, fontSize: 14 },
  aboutBody: { color: colors.muted, fontFamily: fonts.regular, fontSize: 9, paddingTop: 4 },
  logo: { width: 45, height: 45, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.purple, transform: [{ rotate: '6deg' }] },
  logoText: { color: colors.white, fontFamily: fonts.bold, fontSize: 13 },
  reset: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12 },
  resetText: { color: colors.danger, fontFamily: fonts.medium, fontSize: 11 },
  credits: { color: colors.faint, fontFamily: fonts.medium, fontSize: 8, textAlign: 'center', marginTop: -12 },
  pressed: { opacity: 0.7 },
});
