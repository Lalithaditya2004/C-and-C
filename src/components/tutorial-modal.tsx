import { BookOpenCheck, Footprints, MapPin, Target, TrendingDown, TrendingUp, X } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { OceanEdgeLabels, TargetPathExample } from '@/components/target-path-example';
import { terrainColor } from '@/game/engine';
import { colors, fonts } from '@/theme';

const pages = [
  { title: 'Meet the colored sides', body: 'Blue(PACIFIC) marks the top and left sides. Green(ATLANTIC) marks the bottom and right sides. Here tiles are called continents.', kind: 'oceans' },
  { title: 'Find a valid continent', body: '', kind: 'valid-target' },
  { title: 'Ascending Order', body: 'A valid path is a path in which each next number must be the same or smaller.\n Right example: 8 → 7 → 7 → 4 → 2 works.\n Wrong example: 8 → 4 → 6. A jump from 4 to 6 does not.', kind: 'numbers' },
  { title: 'Meet your marker', body: 'The dark outlined square is your marker. It starts on the top-left tile, beside a blue side. \n\n Using this marker you need to visit every valid continent in the grid.', kind: 'marker' },
  { title: 'Use energy carefully', body: 'You will have energy in the game. Visit every valid continent without exhausting your energy using your marker. Moving to the same or a lower number costs 1 energy. Moving uphill costs 2.', kind: 'energy' },
  { title: 'Your two-part mission', body: 'These are the only two things you need to remember.', kind: 'mission' },
] as const;

const validTargetSteps = [
  'Let gold circle be any tile eg: Number 7 in the center.',
  'Blue path: 7 → 7 → 4. The sequence goes down (Ascending Order).',
  'Green path: 7 → 5 → 3. The sequence goes down (Ascending Order).',
  'It is valid because a there exists 2 ascending order paths that reaches both colors (PACIFIC and ATLANTIC).',
];

type TutorialModalProps = {
  visible: boolean;
  levelId?: number;
  onClose: () => void;
  onOpenHowToPlay: () => void;
};

export function TutorialModal({ visible, levelId = 50, onClose, onOpenHowToPlay }: TutorialModalProps) {
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(width - 32, 410);
  const [page, setPage] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const visiblePages = levelId <= 5 ? pages.filter((item) => !['marker', 'energy', 'mission'].includes(item.kind)) : pages;

  const close = () => {
    setPage(0);
    scrollRef.current?.scrollTo({ x: 0, animated: false });
    onClose();
  };

  const goTo = (next: number) => {
    if (next >= visiblePages.length) {
      close();
      return;
    }
    setPage(next);
    scrollRef.current?.scrollTo({ x: next * cardWidth, animated: true });
  };

  const openFullGuide = () => {
    close();
    onOpenHowToPlay();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={close}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { width: cardWidth }]}>
          <View style={styles.modalHeader}>
            <View><Text style={styles.eyebrow}>HOW TO PLAY</Text><Text style={styles.step}>Lesson {page + 1} of {visiblePages.length}</Text></View>
            <Pressable accessibilityRole="button" accessibilityLabel="Close how to play" onPress={close} style={({ pressed }) => [styles.close, pressed && styles.pressed]}><X size={19} color={colors.ink} /></Pressable>
          </View>
          <ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(event) => setPage(Math.round(event.nativeEvent.contentOffset.x / cardWidth))}
          >
            {visiblePages.map((item) => (
              <View key={item.kind} style={{ width: cardWidth, paddingHorizontal: 20 }}>
                <TutorialArt kind={item.kind} />
                <Text style={styles.title}>{item.title}</Text>
                {item.kind === 'valid-target' ? (
                  <View style={styles.steps}>{validTargetSteps.map((text, index) => <Step key={text} number={index + 1} text={text} />)}</View>
                ) : <Text style={styles.body}>{item.body}</Text>}
                {item.kind === 'mission' ? (
                  <Pressable accessibilityRole="link" onPress={openFullGuide} style={({ pressed }) => [styles.fullGuideLink, pressed && styles.pressed]}>
                    <BookOpenCheck size={17} color={colors.purple} />
                    <View><Text style={styles.confused}>STILL CONFUSED?</Text><Text style={styles.fullGuideText}>Open the complete How to Play guide</Text></View>
                  </Pressable>
                ) : null}
              </View>
            ))}
          </ScrollView>
          <View style={styles.footer}>
            <View style={styles.dots}>{visiblePages.map((item, index) => <View key={item.kind} style={[styles.dot, index === page && styles.dotActive]} />)}</View>
            <Pressable accessibilityRole="button" onPress={() => goTo(page + 1)} style={({ pressed }) => [styles.next, pressed && styles.pressed]}>
              <Text style={styles.nextText}>{page === visiblePages.length - 1 ? 'START EXPLORING' : 'NEXT'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function Step({ number, text }: { number: number; text: string }) {
  return <View style={styles.stepRow}><View style={styles.stepNumber}><Text style={styles.stepNumberText}>{number}</Text></View><Text style={styles.stepText}>{text}</Text></View>;
}

function TutorialArt({ kind }: { kind: (typeof pages)[number]['kind'] }) {
  if (kind === 'oceans') {
    return (
      <View style={styles.art}>
        <View style={styles.oceanDiagram}>
          <OceanEdgeLabels><View style={styles.oceanBoard}>{[5, 5, 4, 6, 8, 6, 6, 7, 5, 7, 4, 6, 7, 5, 3, 6, 5, 5, 4, 4, 8, 6, 3, 4, 5].map((n, i) => <View key={i} style={[styles.artCell, { backgroundColor: terrainColor(n) }]}><Text style={styles.artNumber}>{n}</Text></View>)}</View></OceanEdgeLabels>
        </View>
      </View>
    );
  }
  if (kind === 'numbers') {
    return (
      <View style={styles.art}>
        <View style={styles.numberRuleGood}><Text style={styles.numberRuleLabel}>WORKS</Text><Text style={styles.numberRuleSequence}>8 → 7 → 7 → 4 → 2</Text><Text style={styles.numberRuleHelp}>same or smaller each step</Text></View>
        <View style={styles.numberRuleBad}><Text style={styles.numberRuleLabel}>DOES NOT WORK</Text><Text style={styles.numberRuleSequence}>8 → 4 → 6</Text><Text style={styles.numberRuleHelp}>6 goes back up</Text></View>
      </View>
    );
  }
  if (kind === 'valid-target') return <View style={styles.targetArt}><TargetPathExample orientation="top-bottom" compact /></View>;
  if (kind === 'marker') {
    const heights = [3, 4, 7, 5, 6, 4, 6, 5, 4, 7, 6, 7, 5, 3, 4, 7, 5, 4, 3, 2, 6, 4, 3, 2, 1];
    return (
      <View style={styles.art}>
        <View style={styles.markerBoard}>{heights.map((height, index) => <View key={index} style={[styles.markerCell, { backgroundColor: terrainColor(height) }]}><Text style={styles.markerNumber}>{height}</Text>{[12, 18].includes(index) ? <View style={styles.foundRing} /> : null}{index === 0 ? <View style={styles.markerRing} /> : null}</View>)}</View>
        <View style={styles.startPill}><MapPin size={13} color={colors.ink} /><Text style={styles.startText}>MARKER STARTS TOP-LEFT</Text></View>
      </View>
    );
  }
  if (kind === 'energy') {
    return <View style={styles.art}><View style={styles.costRow}><View style={styles.costPill}><TrendingDown size={26} color={colors.pacific} /><Text style={styles.costTitle}>DOWNHILL</Text><Text style={styles.costValue}>−1</Text><Text style={styles.costHelp}>same or lower tile</Text></View><View style={styles.costPill}><TrendingUp size={26} color={colors.pink} /><Text style={styles.costTitle}>UPHILL</Text><Text style={styles.costValue}>−2</Text><Text style={styles.costHelp}>higher tile</Text></View></View></View>;
  }
  return (
    <View style={styles.art}>
      <View style={[styles.missionLine, styles.findLine]}><View style={styles.missionIcon}><Target size={21} color={colors.gold} /></View><View style={styles.missionCopy}><Text style={styles.missionNumber}>STEP 1 · FIND</Text><Text style={styles.missionText}>Find every valid continent.</Text></View></View>
      <View style={[styles.missionLine, styles.visitLine]}><View style={styles.missionIcon}><Footprints size={21} color={colors.purple} /></View><View style={styles.missionCopy}><Text style={styles.missionNumber}>STEP 2 · VISIT</Text><Text style={styles.missionText}>Visit every continent with the marker before energy or time runs out.</Text></View></View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: 'rgba(15,23,42,0.74)' },
  card: { maxHeight: '93%', borderRadius: 32, borderCurve: 'continuous', backgroundColor: colors.surface, paddingVertical: 18, overflow: 'hidden', boxShadow: '0 28px 70px rgba(0,0,0,0.34)' },
  modalHeader: { paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  eyebrow: { color: colors.purple, fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.5 },
  step: { color: colors.muted, fontFamily: fonts.medium, fontSize: 9, paddingTop: 2 },
  close: { width: 39, height: 39, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.backgroundDeep },
  art: { height: 218, alignItems: 'center', justifyContent: 'center', gap: 9 },
  targetArt: { height: 218, alignItems: 'center', justifyContent: 'center' },
  oceanDiagram: { transform: [{ scale: 0.82 }] },
  oceanBoard: { width: 200, height: 200, padding: 6, flexDirection: 'row', flexWrap: 'wrap', gap: 4, borderWidth: 4, borderTopColor: colors.pacific, borderLeftColor: colors.pacific, borderRightColor: colors.atlantic, borderBottomColor: colors.atlantic, borderRadius: 22, backgroundColor: '#DCE2E8' },
  artCell: { width: 32, height: 32, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  artNumber: { color: colors.white, fontFamily: fonts.bold, fontSize: 12 },
  numberRuleGood: { width: '90%', minHeight: 78, padding: 13, borderRadius: 20, backgroundColor: '#ECFDF5', borderWidth: 2, borderColor: '#86EFAC' },
  numberRuleBad: { width: '90%', minHeight: 78, padding: 13, borderRadius: 20, backgroundColor: '#FFF1F2', borderWidth: 2, borderColor: '#FDA4AF' },
  numberRuleLabel: { color: colors.muted, fontFamily: fonts.bold, fontSize: 7, letterSpacing: 1 },
  numberRuleSequence: { color: colors.ink, fontFamily: fonts.bold, fontSize: 17, paddingTop: 3, fontVariant: ['tabular-nums'] },
  numberRuleHelp: { color: colors.muted, fontFamily: fonts.medium, fontSize: 8, paddingTop: 2 },
  markerBoard: { width: 173, height: 173, padding: 6, flexDirection: 'row', flexWrap: 'wrap', gap: 4, borderRadius: 22, backgroundColor: colors.backgroundDeep },
  markerCell: { width: 29, height: 29, alignItems: 'center', justifyContent: 'center', borderRadius: 7, overflow: 'hidden' },
  markerNumber: { color: colors.white, fontFamily: fonts.bold, fontSize: 11, zIndex: 2 },
  foundRing: { position: 'absolute', inset: 2, borderWidth: 2, borderColor: colors.gold, borderRadius: 8 },
  markerRing: { position: 'absolute', inset: 5, borderWidth: 3, borderColor: colors.ink, borderRadius: 8, zIndex: 4 },
  startPill: { height: 29, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 11, borderRadius: 15, backgroundColor: '#E5E7EB' },
  startText: { color: colors.ink, fontFamily: fonts.bold, fontSize: 7, letterSpacing: 0.8 },
  costRow: { flexDirection: 'row', gap: 13 },
  costPill: { width: 128, minHeight: 142, borderRadius: 25, alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: colors.white, boxShadow: '0 10px 26px rgba(31,41,55,0.1)' },
  costTitle: { color: colors.muted, fontFamily: fonts.bold, fontSize: 8, letterSpacing: 0.8, textAlign: 'center' },
  costValue: { color: colors.ink, fontFamily: fonts.bold, fontSize: 27 },
  costHelp: { color: colors.muted, fontFamily: fonts.medium, fontSize: 8 },
  missionLine: { width: '100%', minHeight: 78, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 21, backgroundColor: colors.white, borderLeftWidth: 4, boxShadow: '0 8px 20px rgba(31,41,55,0.07)' },
  findLine: { borderLeftColor: colors.gold },
  visitLine: { borderLeftColor: colors.purple },
  missionIcon: { width: 42, height: 42, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5F3FF' },
  missionCopy: { flex: 1 },
  missionNumber: { color: colors.purple, fontFamily: fonts.bold, fontSize: 7, letterSpacing: 1 },
  missionText: { color: colors.ink, fontFamily: fonts.semiBold, fontSize: 10, lineHeight: 14, paddingTop: 2 },
  title: { color: colors.ink, fontFamily: fonts.bold, fontSize: 22, letterSpacing: -0.7, textAlign: 'center' },
  body: { color: colors.muted, fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, textAlign: 'center', paddingHorizontal: 7, paddingTop: 7, minHeight: 63 },
  steps: { gap: 5, paddingTop: 8 },
  stepRow: { minHeight: 28, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, borderRadius: 13, backgroundColor: 'rgba(237,233,254,0.55)' },
  stepNumber: { width: 19, height: 19, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.purple },
  stepNumberText: { color: colors.white, fontFamily: fonts.bold, fontSize: 8 },
  stepText: { flex: 1, color: colors.ink, fontFamily: fonts.medium, fontSize: 9, lineHeight: 13 },
  fullGuideLink: { minHeight: 55, marginTop: 7, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, borderRadius: 18, backgroundColor: '#EDE9FE' },
  confused: { color: colors.purple, fontFamily: fonts.bold, fontSize: 7, letterSpacing: 1 },
  fullGuideText: { color: colors.ink, fontFamily: fonts.semiBold, fontSize: 10, paddingTop: 2 },
  footer: { paddingHorizontal: 20, paddingTop: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dots: { flexDirection: 'row', gap: 5 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#D1D5DB' },
  dotActive: { width: 19, backgroundColor: colors.purple },
  next: { width: 130, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.purple },
  nextText: { color: colors.white, fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1, textAlign: 'center' },
  pressed: { opacity: 0.82 },
});
