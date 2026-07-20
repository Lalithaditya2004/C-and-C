import { CheckCircle2, Clock3, Coins, Diamond, Footprints, MapPin, MousePointer2, Play, Target, TrendingDown, TrendingUp } from 'lucide-react-native';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { OceanEdgeLabels, TargetPathExample, type TargetPathOrientation } from '@/components/target-path-example';
import { terrainColor } from '@/game/engine';
import { colors, fonts } from '@/theme';

const exampleCopy: Record<TargetPathOrientation, { title: string; pacific: string; atlantic: string }> = {
  'top-bottom': { title: 'Blue top → green bottom', pacific: '7 → 7 → 4 reaches the blue top side.', atlantic: '7 → 5 → 3 reaches the green bottom side.' },
  'top-right': { title: 'Blue top → green right', pacific: '7 → 7 → 4 reaches the blue top side.', atlantic: '7 → 5 → 3 reaches the green right side.' },
  'left-bottom': { title: 'Blue left → green bottom', pacific: '7 → 6 → 4 reaches the blue left side.', atlantic: '7 → 5 → 3 reaches the green bottom side.' },
  'left-right': { title: 'Blue left → green right', pacific: '7 → 6 → 4 reaches the blue left side.', atlantic: '7 → 5 → 3 reaches the green right side.' },
};

export function HowToPlayScreen() {
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <View style={styles.heroIcon}><Target size={28} color={colors.gold} /></View>
        <Text style={styles.eyebrow}>BEGINNER FIELD GUIDE</Text>
        <Text style={styles.heroTitle}>Two simple steps to win.</Text>
        <Text style={styles.heroBody}>Find every valid continent, then guide your marker onto each one before energy or time runs out.</Text>
      </View>

      <GuideSection number="01" title="First, know the pieces" body="You only need to recognize the marker, continents, and the four ocean edges." />

      <View style={styles.basicsCard}>
        <BasicItem Icon={MousePointer2} color={colors.ink} title="Marker" body="The dark outlined square is you. It always begins on the top-left tile." visual={<MarkerVisual />} />
        <View style={styles.basicDivider} />
        <BasicItem Icon={Target} color={colors.gold} title="Continent" body="A gold circle marks a continent you need to visit. Its height number stays visible inside the circle." visual={<TargetVisual />} />
      </View>

      <GuideSection number="02" title="Know the colored sides" body="Blue marks the top and left sides. Green marks the bottom and right sides. These colors are the destinations your number paths must reach." />

      <View style={styles.edgeCard}><OceanBoard /></View>

      <GuideSection number="03" title="What makes a continent valid?" body="Take a continent and follow neighboring tiles. If there exists 2 ascending order (same-or-smaller number) paths in which one can reach blue(PACIFIC) and another can reach green(ATLANTIC), then the continent is valid." />

      <FlowPrimer />

      {(Object.keys(exampleCopy) as TargetPathOrientation[]).map((orientation) => (
        <ExampleCard key={orientation} orientation={orientation} {...exampleCopy[orientation]} />
      ))}

      <GuideSection number="04" title="Move your marker" body="After finding the valid continents, swipe up, down, left, or right. Move the marker onto every valid continent in the grid." />

      <View style={styles.markerCallout}>
        <View style={styles.markerCalloutIcon}><MapPin size={23} color={colors.purple} /></View>
        <View style={styles.markerCalloutCopy}><Text style={styles.markerCalloutTitle}>Your starting point</Text><Text style={styles.markerCalloutBody}>Look for the dark marker outline on the top-left tile when a level begins.</Text></View>
      </View>

      <GuideSection number="05" title="Use energy carefully" body="Visit all continents without exhausting your energy. You can move onto any neighboring tile, but uphill moves cost more." />

      <View style={styles.ruleGrid}>
        <RuleCard Icon={TrendingDown} color={colors.pacific} title="DOWNHILL" value="−1 energy" body="Move to the same or a lower number" />
        <RuleCard Icon={TrendingUp} color={colors.pink} title="UPHILL" value="−2 energy" body="Move to a higher number" />
      </View>

      <GuideSection number="06" title="Choose the right hint" body="Hints live in your field kit. The number on each hint button shows how many are ready." />

      <View style={styles.hintGuideGrid}>
        <HintGuideCard Icon={Target} tint={colors.gold} title="Continent Survey" body="Reveals the next continent in the optimal visit order. Your marker does not move." />
        <HintGuideCard Icon={Footprints} tint={colors.purple} title="Trail Step" body="Moves your marker one tile along the perfect route. If you already left that route, it asks you to restart and does not use the hint." />
      </View>

      <View style={styles.hintSupplyNote}>
        <View style={styles.hintSupplyIcons}><Play size={15} color={colors.purple} /><Coins size={15} color={colors.coin} /><Diamond size={15} color={colors.diamond} /></View>
        <View style={styles.tipCopy}><Text style={styles.tipTitle}>Refill hints in Supplies</Text><Text style={styles.tipBody}>Watch an ad for one hint, or buy bundles with coins or diamonds.</Text></View>
      </View>

      <View style={styles.missionCard}>
        <Text style={styles.missionEyebrow}>REMEMBER THESE TWO STEPS</Text>
        <MissionLine Icon={Target} text="Find all valid continents." />
        <MissionLine Icon={Footprints} text="Visit every continent before energy or time runs out." />
      </View>

      <View style={styles.extra}><Clock3 size={17} color={colors.atlantic} /><Text style={styles.extraText}>The timer pauses while this guide is open during a level.</Text></View>
    </ScrollView>
  );
}

function MarkerVisual() {
  return <View style={[styles.miniTile, { backgroundColor: terrainColor(3) }]}><Text style={styles.miniNumber}>3</Text><View style={styles.markerOutline} /></View>;
}

function TargetVisual() {
  return <View style={[styles.miniTile, { backgroundColor: terrainColor(6) }]}><Text style={styles.miniNumber}>6</Text><View style={styles.targetCircle} /></View>;
}

function OceanBoard() {
  return (
    <View style={styles.oceanScale}>
      <OceanEdgeLabels>
        <View style={styles.oceanBoard}>{[5, 5, 4, 6, 8, 6, 6, 7, 5, 7, 4, 6, 7, 5, 3, 6, 5, 5, 4, 4, 8, 6, 3, 4, 5].map((number, index) => <View key={index} style={[styles.oceanCell, { backgroundColor: terrainColor(number) }]}><Text style={styles.oceanNumber}>{number}</Text></View>)}</View>
      </OceanEdgeLabels>
    </View>
  );
}

function BasicItem({ Icon, color, title, body, visual }: { Icon: typeof Target; color: string; title: string; body: string; visual: React.ReactNode }) {
  return <View style={styles.basicItem}>{visual}<View style={styles.basicCopy}><View style={styles.basicTitleRow}><Icon size={15} color={color} /><Text style={styles.basicTitle}>{title}</Text></View><Text style={styles.basicBody}>{body}</Text></View></View>;
}

function GuideSection({ number, title, body }: { number: string; title: string; body: string }) {
  return <View style={styles.section}><Text style={styles.sectionNumber}>{number}</Text><View style={styles.sectionCopy}><Text style={styles.sectionTitle}>{title}</Text><Text style={styles.sectionBody}>{body}</Text></View></View>;
}

function FlowPrimer() {
  return (
    <View style={styles.flowPrimer}>
      <Text style={styles.flowEyebrow}>READ A WATER PATH</Text>
      <Text style={styles.flowTitle}>Follow a same-or-smaller sequence.</Text>
      <Text style={styles.flowBody}>Start at the gold continent. Each next tile toward a colored side must have the same number or a smaller number:</Text>
      <View style={styles.flowRoute}>
        <View style={[styles.flowOceanDot, { backgroundColor: colors.pacific }]} />
        <View style={styles.flowRouteCopy}><Text style={styles.flowRouteLabel}>TO A BLUE SIDE</Text><Text style={styles.flowNumbers}>7 → 7 → 5 → 3 → 2</Text></View>
      </View>
      <View style={styles.flowRoute}>
        <View style={[styles.flowOceanDot, { backgroundColor: colors.atlantic }]} />
        <View style={styles.flowRouteCopy}><Text style={styles.flowRouteLabel}>TO A GREEN SIDE</Text><Text style={styles.flowNumbers}>7 → 6 → 4 → 4 → 1</Text></View>
      </View>
      <Text style={styles.flowNote}>Easy check: from gold to the colored side, numbers never rise. If you read backward from the side, they rise or stay the same—like stairs leading up to the continent.</Text>
    </View>
  );
}

function ExampleCard({ title, orientation, pacific, atlantic }: { title: string; orientation: TargetPathOrientation; pacific: string; atlantic: string }) {
  const steps = ['Start at the gold continent: number 7.', pacific, atlantic, 'Both sequences stay the same or get smaller, so continent 7 is valid.'];
  return (
    <View style={styles.exampleCard}>
      <Text style={styles.exampleEyebrow}>VALID CONTINENT EXAMPLE</Text>
      <Text style={styles.exampleTitle}>{title}</Text>
      <TargetPathExample orientation={orientation} />
      <View style={styles.steps}>{steps.map((step, index) => <View key={step} style={styles.stepRow}><View style={styles.stepNumber}><Text style={styles.stepNumberText}>{index + 1}</Text></View><Text style={styles.stepText}>{step}</Text></View>)}</View>
    </View>
  );
}

function RuleCard({ Icon, color, title, value, body }: { Icon: typeof TrendingDown; color: string; title: string; value: string; body: string }) {
  return <View style={styles.rule}><Icon size={23} color={color} /><Text style={styles.ruleTitle}>{title}</Text><Text style={styles.ruleValue}>{value}</Text><Text style={styles.ruleBody}>{body}</Text></View>;
}

function HintGuideCard({ Icon, tint, title, body }: { Icon: typeof Target; tint: string; title: string; body: string }) {
  return <View style={styles.hintGuideCard}><View style={[styles.hintGuideIcon, { backgroundColor: `${tint}18` }]}><Icon size={22} color={tint} /></View><Text style={styles.hintGuideTitle}>{title}</Text><Text style={styles.hintGuideBody}>{body}</Text></View>;
}

function MissionLine({ Icon, text }: { Icon: typeof Target; text: string }) {
  return <View style={styles.missionLine}><CheckCircle2 size={20} color={colors.atlantic} /><View style={styles.missionIcon}><Icon size={17} color={colors.purple} /></View><Text style={styles.missionText}>{text}</Text></View>;
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 46, gap: 18, backgroundColor: colors.background },
  hero: { alignItems: 'center', padding: 23, borderRadius: 29, borderCurve: 'continuous', backgroundColor: '#E9E5FF', boxShadow: '0 14px 32px rgba(76,57,130,0.12)' },
  heroIcon: { width: 58, height: 58, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF7DB' },
  eyebrow: { color: colors.purple, fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1.5, paddingTop: 13 },
  heroTitle: { color: colors.ink, fontFamily: fonts.bold, fontSize: 27, letterSpacing: -0.8, textAlign: 'center', paddingTop: 4 },
  heroBody: { color: colors.muted, fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, textAlign: 'center', maxWidth: 310, paddingTop: 8 },
  section: { flexDirection: 'row', gap: 13, alignItems: 'flex-start', paddingTop: 3 },
  sectionNumber: { color: colors.purple, fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1 },
  sectionCopy: { flex: 1, gap: 4 },
  sectionTitle: { color: colors.ink, fontFamily: fonts.bold, fontSize: 20, letterSpacing: -0.4 },
  sectionBody: { color: colors.muted, fontFamily: fonts.regular, fontSize: 12, lineHeight: 18 },
  basicsCard: { padding: 17, gap: 13, borderRadius: 26, borderCurve: 'continuous', backgroundColor: colors.white },
  basicItem: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  basicCopy: { flex: 1 },
  basicTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  basicTitle: { color: colors.ink, fontFamily: fonts.bold, fontSize: 14 },
  basicBody: { color: colors.muted, fontFamily: fonts.regular, fontSize: 10, lineHeight: 14, paddingTop: 4 },
  basicDivider: { height: StyleSheet.hairlineWidth, backgroundColor: '#E5E7EB' },
  miniTile: { width: 58, height: 58, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  miniNumber: { color: colors.white, fontFamily: fonts.bold, fontSize: 18, zIndex: 2 },
  markerOutline: { position: 'absolute', inset: 7, borderWidth: 3, borderColor: colors.ink, borderRadius: 10 },
  targetCircle: { position: 'absolute', width: 40, height: 40, borderRadius: 20, borderWidth: 4, borderColor: colors.gold },
  edgeCard: { minHeight: 250, alignItems: 'center', justifyContent: 'center', borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.72)' },
  oceanScale: { transform: [{ scale: 0.94 }] },
  oceanBoard: { width: 200, height: 200, padding: 6, flexDirection: 'row', flexWrap: 'wrap', gap: 4, borderWidth: 4, borderTopColor: colors.pacific, borderLeftColor: colors.pacific, borderRightColor: colors.atlantic, borderBottomColor: colors.atlantic, borderRadius: 22, backgroundColor: '#DCE2E8' },
  oceanCell: { width: 32, height: 32, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  oceanNumber: { color: colors.white, fontFamily: fonts.bold, fontSize: 12 },
  flowPrimer: { gap: 10, padding: 18, borderRadius: 26, borderCurve: 'continuous', backgroundColor: '#F8F7FF', borderWidth: 1, borderColor: '#E4DEFA', boxShadow: '0 10px 24px rgba(76,57,130,0.08)' },
  flowEyebrow: { color: colors.purple, fontFamily: fonts.bold, fontSize: 7, letterSpacing: 1.3 },
  flowTitle: { color: colors.ink, fontFamily: fonts.bold, fontSize: 18, letterSpacing: -0.3 },
  flowBody: { color: colors.muted, fontFamily: fonts.regular, fontSize: 10, lineHeight: 15 },
  flowRoute: { minHeight: 51, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, borderRadius: 17, backgroundColor: '#ECEAFA' },
  flowOceanDot: { width: 10, height: 10, borderRadius: 5 },
  flowRouteCopy: { flex: 1 },
  flowRouteLabel: { color: colors.muted, fontFamily: fonts.bold, fontSize: 7, letterSpacing: 1 },
  flowNumbers: { color: colors.ink, fontFamily: fonts.bold, fontSize: 15, letterSpacing: 0.3, paddingTop: 2, fontVariant: ['tabular-nums'] },
  flowNote: { color: colors.purple, fontFamily: fonts.medium, fontSize: 9, lineHeight: 14 },
  exampleCard: { alignItems: 'center', gap: 8, padding: 18, borderRadius: 28, borderCurve: 'continuous', backgroundColor: 'rgba(255,255,255,0.86)', borderWidth: 1, borderColor: colors.white, boxShadow: '0 10px 26px rgba(31,41,55,0.08)' },
  exampleEyebrow: { color: colors.purple, fontFamily: fonts.bold, fontSize: 7, letterSpacing: 1.2 },
  exampleTitle: { color: colors.ink, fontFamily: fonts.semiBold, fontSize: 17 },
  steps: { width: '100%', gap: 7 },
  stepRow: { minHeight: 31, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 9, borderRadius: 14, backgroundColor: 'rgba(237,233,254,0.48)' },
  stepNumber: { width: 21, height: 21, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.purple },
  stepNumberText: { color: colors.white, fontFamily: fonts.bold, fontSize: 8 },
  stepText: { flex: 1, color: colors.ink, fontFamily: fonts.medium, fontSize: 10, lineHeight: 14 },
  markerCallout: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 23, backgroundColor: '#EDE9FE' },
  markerCalloutIcon: { width: 46, height: 46, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  markerCalloutCopy: { flex: 1 },
  markerCalloutTitle: { color: colors.ink, fontFamily: fonts.bold, fontSize: 13 },
  markerCalloutBody: { color: colors.muted, fontFamily: fonts.regular, fontSize: 10, lineHeight: 14, paddingTop: 3 },
  ruleGrid: { flexDirection: 'row', gap: 11 },
  rule: { flex: 1, minHeight: 150, padding: 15, gap: 5, borderRadius: 23, borderCurve: 'continuous', backgroundColor: colors.white },
  ruleTitle: { color: colors.muted, fontFamily: fonts.bold, fontSize: 8, letterSpacing: 0.8, paddingTop: 4 },
  ruleValue: { color: colors.ink, fontFamily: fonts.bold, fontSize: 19 },
  ruleBody: { color: colors.muted, fontFamily: fonts.regular, fontSize: 9, lineHeight: 13 },
  hintGuideGrid: { flexDirection: 'row', gap: 10 },
  hintGuideCard: { flex: 1, minHeight: 180, padding: 15, borderRadius: 23, borderCurve: 'continuous', backgroundColor: colors.white },
  hintGuideIcon: { width: 43, height: 43, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  hintGuideTitle: { color: colors.ink, fontFamily: fonts.bold, fontSize: 13, paddingTop: 11 },
  hintGuideBody: { color: colors.muted, fontFamily: fonts.regular, fontSize: 9, lineHeight: 13, paddingTop: 5 },
  hintSupplyNote: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 23, backgroundColor: '#EEF2FF' },
  hintSupplyIcons: { width: 48, height: 48, borderRadius: 17, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 3, backgroundColor: colors.white },
  tipCopy: { flex: 1 },
  tipTitle: { color: colors.ink, fontFamily: fonts.semiBold, fontSize: 13 },
  tipBody: { color: colors.muted, fontFamily: fonts.regular, fontSize: 9, lineHeight: 13, paddingTop: 3 },
  missionCard: { gap: 12, padding: 20, borderRadius: 27, backgroundColor: '#EDE9FE' },
  missionEyebrow: { color: colors.purple, fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1.3 },
  missionLine: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 11, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.68)' },
  missionIcon: { width: 30, height: 30, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  missionText: { flex: 1, color: colors.ink, fontFamily: fonts.semiBold, fontSize: 11 },
  extra: { minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 13, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.58)' },
  extraText: { flex: 1, color: colors.muted, fontFamily: fonts.medium, fontSize: 9 },
});
