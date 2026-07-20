import * as Haptics from 'expo-haptics';
import { useAudioPlayer, type AudioPlayer } from 'expo-audio';
import { useIsFocused, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Clock3, Footprints, Heart, HelpCircle, Play, RotateCcw, Sparkles, Target, X, Zap } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TerrainBoard } from '@/components/game/terrain-board';
import { NoticeModal } from '@/components/notice-modal';
import { TutorialModal } from '@/components/tutorial-modal';
import { getLevel } from '@/data/levels';
import { getMarker, getTheme, getTilePalette, hintProducts, type HintKind } from '@/data/shop-catalog';
import { attemptMove, cellKey } from '@/game/engine';
import { isPerfectRoutePrefix, nextOptimalContinent } from '@/game/hint-solver';
import type { Cell, Direction } from '@/game/types';
import { useGameState } from '@/state/game-state';
import { colors, fonts } from '@/theme';

type GameStatus = 'playing' | 'won' | 'energy' | 'time';

function startingCollection(targets: Cell[]) {
  const keys = new Set<string>();
  if (targets.some((target) => target.r === 0 && target.c === 0)) keys.add('0,0');
  return keys;
}

export function GameScreen() {
  const { level: levelParam } = useLocalSearchParams<{ level: string }>();
  const levelId = Math.max(1, Math.min(50, Number(levelParam) || 1));
  return <GameLevel key={levelId} levelId={levelId} />;
}

function GameLevel({ levelId }: { levelId: number }) {
  const level = getLevel(levelId);
  const router = useRouter();
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();
  const { progress, dispatch } = useGameState();
  const [position, setPosition] = useState<Cell>({ r: 0, c: 0 });
  const [energy, setEnergy] = useState(level.minimumEnergy);
  const [timeLeft, setTimeLeft] = useState(level.timeLimit);
  const [collected, setCollected] = useState(() => startingCollection(level.targets));
  const [status, setStatus] = useState<GameStatus>('playing');
  const [helpVisible, setHelpVisible] = useState(false);
  const [tutorialVisible, setTutorialVisible] = useState(levelId === 1 && !progress.tutorialLevelsSeen.includes(1));
  const [notice, setNotice] = useState<'exit' | 'wrong-path' | null>(null);
  const [hintOffer, setHintOffer] = useState<HintKind | null>(null);
  const [revealedContinent, setRevealedContinent] = useState<Cell | null>(null);
  const [flowCelebration, setFlowCelebration] = useState<{ id: number; cell: Cell } | null>(null);
  const [boardGestureActive, setBoardGestureActive] = useState(false);
  const [movesMade, setMovesMade] = useState<Direction[]>([]);
  const consumedLevel = useRef<number | null>(null);
  const finishedRef = useRef(false);
  const winTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flowTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stepPlayer = useAudioPlayer(require('../../assets/sounds/marker-step.wav'));
  const continentPlayer = useAudioPlayer(require('../../assets/sounds/continent-found.wav'));
  const blockedPlayer = useAudioPlayer(require('../../assets/sounds/blocked-step.wav'));

  useEffect(() => () => {
    if (winTimer.current) clearTimeout(winTimer.current);
    if (flowTimer.current) clearTimeout(flowTimer.current);
  }, []);

  const resetBoard = useCallback(() => {
    if (winTimer.current) clearTimeout(winTimer.current);
    if (flowTimer.current) clearTimeout(flowTimer.current);
    finishedRef.current = false;
    setPosition({ r: 0, c: 0 });
    setEnergy(level.minimumEnergy);
    setTimeLeft(level.timeLimit);
    setCollected(startingCollection(level.targets));
    setStatus('playing');
    setRevealedContinent(null);
    setFlowCelebration(null);
    setMovesMade([]);
  }, [level]);

  useEffect(() => {
    if (consumedLevel.current !== level.id) {
      consumedLevel.current = level.id;
      if (progress.hearts <= 0) {
        router.replace('/shop');
      } else {
        dispatch({ type: 'spend-heart', now: Date.now() });
      }
    }
  }, [dispatch, level, progress.hearts, progress.tutorialLevelsSeen, resetBoard, router]);

  const paused = !isFocused || tutorialVisible || helpVisible || notice !== null || hintOffer !== null || status !== 'playing';

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setTimeLeft((current) => {
        if (finishedRef.current) return current;
        if (current <= 1) {
          finishedRef.current = true;
          setStatus('time');
          return 0;
        }
        return current - 1;
      });
    }, 1_000);
    return () => clearInterval(timer);
  }, [paused]);

  const replaySound = useCallback(async (player: AudioPlayer) => {
    try {
      player.pause();
      await player.seekTo(0);
      player.play();
    } catch {
      // Audio feedback is optional and should never interrupt gameplay.
    }
  }, []);

  const feedback = useCallback((kind: 'step' | 'target' | 'error') => {
    if (progress.settings.sound) {
      const player = kind === 'target' ? continentPlayer : kind === 'error' ? blockedPlayer : stepPlayer;
      void replaySound(player);
    }
    if (!progress.settings.haptics) return;
    if (process.env.EXPO_OS === 'android') {
      const androidType = kind === 'target' ? Haptics.AndroidHaptics.Confirm : kind === 'error' ? Haptics.AndroidHaptics.Reject : Haptics.AndroidHaptics.Virtual_Key;
      void Haptics.performAndroidHapticsAsync(androidType);
    } else if (process.env.EXPO_OS === 'ios') {
      if (kind === 'target') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      else void Haptics.impactAsync(kind === 'error' ? Haptics.ImpactFeedbackStyle.Rigid : Haptics.ImpactFeedbackStyle.Soft);
    }
  }, [blockedPlayer, continentPlayer, progress.settings.haptics, progress.settings.sound, replaySound, stepPlayer]);

  const move = useCallback((direction: Direction) => {
    if (paused || finishedRef.current) return;
    const result = attemptMove(level, position, direction);
    if (!result) {
      feedback('error');
      return;
    }
    if (energy < result.cost) {
      feedback('error');
      finishedRef.current = true;
      setEnergy(0);
      setStatus('energy');
      return;
    }
    const nextEnergy = energy - result.cost;
    const nextCollected = new Set(collected);
    const nextKey = cellKey(result.position);
    const foundTarget = level.targets.some((target) => cellKey(target) === nextKey) && !nextCollected.has(nextKey);
    if (foundTarget) {
      nextCollected.add(nextKey);
      if (flowTimer.current) clearTimeout(flowTimer.current);
      setFlowCelebration({ id: Date.now(), cell: result.position });
      flowTimer.current = setTimeout(() => setFlowCelebration(null), progress.settings.reduceMotion ? 480 : 1_550);
    }
    setPosition(result.position);
    setEnergy(nextEnergy);
    setCollected(nextCollected);
    setMovesMade((current) => [...current, direction]);
    if (revealedContinent && cellKey(revealedContinent) === nextKey) setRevealedContinent(null);
    if (nextCollected.size === level.targets.length) {
      finishedRef.current = true;
      feedback('target');
      dispatch({ type: 'complete-level', level: level.id, reward: level.rewardCoins });
      winTimer.current = setTimeout(() => setStatus('won'), progress.settings.reduceMotion ? 240 : 1_350);
      return;
    }
    feedback(foundTarget ? 'target' : 'step');
    if (nextEnergy === 0) {
      finishedRef.current = true;
      setStatus('energy');
    }
  }, [collected, dispatch, energy, feedback, level, paused, position, progress.settings.reduceMotion, revealedContinent]);

  const useSurveyHint = () => {
    if (paused) return;
    if (progress.surveyHints <= 0) {
      setHintOffer('survey');
      return;
    }
    const continent = nextOptimalContinent(level, collected);
    if (!continent) return;
    dispatch({ type: 'spend-hint', hint: 'survey' });
    setRevealedContinent(continent);
  };

  const useTrailHint = () => {
    if (paused) return;
    const onPerfectRoute = isPerfectRoutePrefix(level, movesMade);
    if (!onPerfectRoute) {
      setNotice('wrong-path');
      return;
    }
    if (progress.trailHints <= 0) {
      setHintOffer('trail');
      return;
    }
    const direction = level.optimalMoves[movesMade.length];
    if (!direction) return;
    dispatch({ type: 'spend-hint', hint: 'trail' });
    move(direction);
  };

  const restart = () => {
    if (progress.hearts <= 0) return;
    dispatch({ type: 'spend-heart', now: Date.now() });
    resetBoard();
  };

  const closeTutorial = () => {
    setTutorialVisible(false);
    if (level.id === 1) dispatch({ type: 'see-tutorial', level: 1 });
  };

  const openHowToPlay = () => router.push('/how-to-play' as Href);

  const watchHeartAd = () => dispatch({ type: 'watch-heart-ad', now: Date.now() });

  const leaveForMenu = () => {
    setNotice(null);
    router.replace('/');
  };

  const watchHintAd = () => {
    if (!hintOffer) return;
    dispatch({ type: 'watch-hint-ad', hint: hintOffer });
    setHintOffer(null);
  };

  const nextLevel = () => {
    if (level.id >= 50) {
      router.replace('/levels');
      return;
    }
    if (progress.hearts <= 0) {
      router.replace('/shop');
      return;
    }
    router.replace({ pathname: '/game/[level]', params: { level: String(level.id + 1) } });
  };

  const markerColor = getMarker(progress.selectedMarker).color;
  const theme = getTheme(progress.selectedTheme);
  const tilePalette = getTilePalette(progress.selectedTilePalette);
  const energyPercent = (energy / level.minimumEnergy) * 100;
  const timeDanger = timeLeft <= 15;
  const timeMinutes = Math.floor(timeLeft / 60);
  const timeDisplay = `${timeMinutes}:${(timeLeft % 60).toString().padStart(2, '0')}`;

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <ScrollView
        scrollEnabled={!boardGestureActive}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 18 }]}
      >
        <View style={styles.topBar}>
          <Pressable accessibilityRole="button" accessibilityLabel="Leave level" onPress={() => setNotice('exit')} style={styles.roundButton}><X size={20} color={colors.ink} /></Pressable>
          <View style={styles.titleBlock}><Text style={styles.levelLabel}>LEVEL {level.id.toString().padStart(2, '0')} · {level.terrain.length}×{level.terrain.length}</Text><Text style={styles.levelTitle}>{level.title}</Text></View>
          <Pressable accessibilityRole="button" accessibilityLabel="Open field guide" onPress={() => setHelpVisible(true)} style={styles.roundButton}><HelpCircle size={20} color={colors.purple} /></Pressable>
        </View>

        <View style={styles.hud}>
          <HudItem Icon={Zap} label="ENERGY" value={energy} tint={colors.purple} danger={energy <= 3} />
          <HudItem Icon={Target} label="CONTINENTS" value={`${collected.size}/${level.targets.length}`} tint={colors.gold} />
          <HudItem Icon={Clock3} label="TIME" value={timeDisplay} tint={colors.atlantic} danger={timeDanger} />
        </View>
        <View style={styles.energyTrack}><View style={[styles.energyFill, { width: `${energyPercent}%` }, energy <= 3 && styles.energyDanger]} /></View>

        <TerrainBoard level={level} position={position} collected={collected} markerColor={markerColor} palette={tilePalette.colors} pacificColor={theme.pacific} atlanticColor={theme.atlantic} revealedContinent={revealedContinent} flowCelebration={flowCelebration} reduceMotion={progress.settings.reduceMotion} onSwipe={move} onGestureActive={setBoardGestureActive} />

        <View style={styles.legendRow}>
          <View style={styles.legendPill}><ArrowDown size={13} color={colors.pacific} /><Text style={styles.legendText}>downhill <Text style={styles.legendBold}>−1</Text></Text></View>
          <View style={styles.legendPill}><ArrowUp size={13} color={colors.pink} /><Text style={styles.legendText}>uphill <Text style={styles.legendBold}>−2</Text></Text></View>
        </View>

        {revealedContinent ? <View style={styles.hintBanner}><Target size={15} color={colors.gold} /><Text style={styles.hintBannerText}>Gold beacon: next continent in the perfect route</Text></View> : null}

        <View style={styles.hintTools}>
          <HintButton Icon={Target} title="CONTINENT SURVEY" body="Reveal next continent" count={progress.surveyHints} tint={colors.gold} onPress={useSurveyHint} />
          <HintButton Icon={Footprints} title="TRAIL STEP" body="Move one perfect tile" count={progress.trailHints} tint={colors.purple} onPress={useTrailHint} />
        </View>

        <View style={styles.controls}>
          <View style={styles.controlLabel}><Text style={styles.controlLabelText}>MOVE</Text></View>
          <View style={styles.dpad}>
            <DirectionButton direction="up" onPress={move} />
            <View style={styles.dpadRow}><DirectionButton direction="left" onPress={move} /><View style={styles.dpadCenter} /><DirectionButton direction="right" onPress={move} /></View>
            <DirectionButton direction="down" onPress={move} />
          </View>
          <View style={styles.swipeCopy}><Text style={styles.swipeTitle}>SWIPE</Text><Text style={styles.swipeBody}>or use arrows</Text></View>
        </View>
      </ScrollView>

      <TutorialModal visible={tutorialVisible} onClose={closeTutorial} onOpenHowToPlay={openHowToPlay} />
      <TutorialModal visible={helpVisible} onClose={() => setHelpVisible(false)} onOpenHowToPlay={openHowToPlay} />
      <NoticeModal
        visible={notice === 'exit'}
        eyebrow="EXPEDITION IN PROGRESS"
        title="Leave this level?"
        body="The heart used to start this level will not be returned. You will not lose another heart by leaving."
        icon={<Heart size={29} color={colors.heart} fill={colors.heart} />}
        iconBackground="#FFE4E6"
        primary={{ label: 'KEEP PLAYING', onPress: () => setNotice(null) }}
        secondary={{ label: 'GO TO MENU', onPress: leaveForMenu }}
        onRequestClose={() => setNotice(null)}
      />
      <NoticeModal
        visible={notice === 'wrong-path'}
        eyebrow="TRAIL STEP SAVED"
        title="Restart to use this hint"
        body="You have already left the perfect route. Restart the level and use Trail Step before making a different move. Your hint was not deducted."
        icon={<Footprints size={28} color={colors.purple} />}
        iconBackground="#EDE9FE"
        primary={{ label: 'GOT IT', onPress: () => setNotice(null) }}
        onRequestClose={() => setNotice(null)}
      />
      <NoticeModal
        visible={hintOffer !== null}
        eyebrow="HINT SUPPLY"
        title={`${hintOffer ? hintProducts[hintOffer].name : 'Hint'} is empty`}
        body="Watch one rewarded ad for a hint now, or visit Supplies to buy hint bundles with coins or diamonds."
        icon={hintOffer === 'trail' ? <Footprints size={28} color={colors.purple} /> : <Target size={28} color={colors.gold} />}
        iconBackground={hintOffer === 'trail' ? '#EDE9FE' : '#FEF3C7'}
        primary={{ label: 'WATCH AD · +1 HINT', onPress: watchHintAd }}
        secondary={{ label: 'OPEN SUPPLIES', onPress: () => { setHintOffer(null); router.push('/shop'); } }}
        onRequestClose={() => setHintOffer(null)}
      />
      <ResultModal status={status} level={level.id} reward={level.rewardCoins} hearts={progress.hearts} onWatchHeartAd={watchHeartAd} onRestart={restart} onMap={() => router.replace('/levels')} onNext={nextLevel} />
    </View>
  );
}

function HintButton({ Icon, title, body, count, tint, onPress }: { Icon: typeof Target; title: string; body: string; count: number; tint: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${title}, ${count} available`} onPress={onPress} style={({ pressed }) => [styles.hintTool, pressed && styles.pressed]}>
      <View style={[styles.hintToolIcon, { backgroundColor: `${tint}18` }]}><Icon size={19} color={tint} /></View>
      <View style={styles.hintToolCopy}><Text style={styles.hintToolTitle}>{title}</Text><Text style={styles.hintToolBody}>{body}</Text></View>
      <View style={[styles.hintCount, { borderColor: `${tint}55` }]}><Text style={[styles.hintCountText, { color: tint }]}>{count}</Text></View>
    </Pressable>
  );
}

function HudItem({ Icon, label, value, tint, danger = false }: { Icon: typeof Zap; label: string; value: string | number; tint: string; danger?: boolean }) {
  return <View style={styles.hudItem}><Icon size={16} color={danger ? colors.danger : tint} /><View><Text style={styles.hudLabel}>{label}</Text><Text style={[styles.hudValue, danger && { color: colors.danger }]}>{value}</Text></View></View>;
}

const arrowIcons = { up: ArrowUp, down: ArrowDown, left: ArrowLeft, right: ArrowRight };

function DirectionButton({ direction, onPress }: { direction: Direction; onPress: (direction: Direction) => void }) {
  const Icon = arrowIcons[direction];
  return <Pressable accessibilityRole="button" accessibilityLabel={`Move ${direction}`} onPress={() => onPress(direction)} style={({ pressed }) => [styles.directionButton, pressed && styles.directionPressed]}><Icon size={17} color={colors.ink} /></Pressable>;
}

function ResultModal({ status, level, reward, hearts, onWatchHeartAd, onRestart, onMap, onNext }: { status: GameStatus; level: number; reward: number; hearts: number; onWatchHeartAd: () => void; onRestart: () => void; onMap: () => void; onNext: () => void }) {
  if (status === 'playing') return null;
  const won = status === 'won';
  const needsHeart = level < 50 || !won;
  const offerAd = hearts <= 0 && needsHeart;
  return (
    <Modal transparent visible animationType="fade" statusBarTranslucent>
      <View style={styles.resultBackdrop}>
        <View style={styles.resultCard}>
          <View style={[styles.resultIcon, won ? styles.resultWin : styles.resultLost]}>{won ? <Sparkles size={29} color={colors.gold} /> : status === 'time' ? <Clock3 size={28} color={colors.danger} /> : <Zap size={28} color={colors.danger} />}</View>
          <Text style={styles.resultEyebrow}>{won ? 'CONTINENTS CHARTED' : status === 'time' ? 'TIME RAN OUT' : 'ENERGY DEPLETED'}</Text>
          <Text style={styles.resultTitle}>{won ? (level === 50 ? 'World connected.' : 'Perfect crossing!') : 'Energy Drained! Find more optimized route.'}</Text>
          <Text style={styles.resultBody}>{won ? `Level ${level} complete · +${reward} expedition coins` : 'Try again from the Pacific corner. Every unnecessary step spends energy you need later.'}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={offerAd ? 'Watch ad for one heart' : won ? (level === 50 ? 'View map' : 'Next level') : 'Restart level'} onPress={offerAd ? onWatchHeartAd : won ? onNext : onRestart} style={({ pressed }) => [styles.primaryResult, offerAd && styles.heartAdButton, pressed && styles.pressed]}>
            {offerAd ? <Play size={17} color={colors.white} fill={colors.white} /> : won ? <ArrowRight size={17} color={colors.white} /> : <RotateCcw size={17} color={colors.white} />}
            <Text style={styles.primaryResultText}>{offerAd ? 'WATCH AD TO GET A HEART' : won ? (level === 50 ? 'VIEW MAP' : 'NEXT LEVEL · 1 HEART') : 'RESTART · 1 HEART'}</Text>
          </Pressable>
          {offerAd ? <Text style={styles.adHelp}>Or wait for the 10-minute heart refill.</Text> : null}
          <Pressable accessibilityRole="button" accessibilityLabel="Return to map" onPress={onMap} style={styles.secondaryResult}><Text style={styles.secondaryResultText}>RETURN TO MAP</Text></Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  content: { paddingHorizontal: 14, gap: 12 },
  topBar: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  roundButton: { width: 43, height: 43, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background, borderWidth: 1, borderColor: colors.line },
  titleBlock: { alignItems: 'center' },
  levelLabel: { color: colors.muted, fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1.3 },
  levelTitle: { color: colors.ink, fontFamily: fonts.bold, fontSize: 19, letterSpacing: -0.5, paddingTop: 2 },
  hud: { flexDirection: 'row', gap: 7 },
  hudItem: { flex: 1, minHeight: 51, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderRadius: 18, borderCurve: 'continuous', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  hudLabel: { color: colors.faint, fontFamily: fonts.bold, fontSize: 6, letterSpacing: 0.7 },
  hudValue: { color: colors.ink, fontFamily: fonts.bold, fontSize: 14, fontVariant: ['tabular-nums'] },
  energyTrack: { height: 3, borderRadius: 2, backgroundColor: colors.line, overflow: 'hidden', marginHorizontal: 5, marginTop: -8 },
  energyFill: { height: '100%', backgroundColor: colors.purple },
  energyDanger: { backgroundColor: colors.danger },
  legendRow: { flexDirection: 'row', gap: 8, justifyContent: 'center' },
  legendPill: { height: 31, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, borderRadius: 16, backgroundColor: colors.background },
  legendText: { color: colors.muted, fontFamily: fonts.medium, fontSize: 9 },
  legendBold: { color: colors.ink, fontFamily: fonts.bold },
  hintBanner: { alignSelf: 'center', minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 13, borderRadius: 17, backgroundColor: '#FFFBEB' },
  hintBannerText: { color: '#B45309', fontFamily: fonts.bold, fontSize: 9, letterSpacing: 0.5 },
  hintTools: { flexDirection: 'row', gap: 8 },
  hintTool: { flex: 1, minHeight: 66, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 20, borderCurve: 'continuous', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  hintToolIcon: { width: 36, height: 36, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  hintToolCopy: { flex: 1 },
  hintToolTitle: { color: colors.ink, fontFamily: fonts.bold, fontSize: 7, letterSpacing: 0.7 },
  hintToolBody: { color: colors.muted, fontFamily: fonts.regular, fontSize: 7, lineHeight: 10, paddingTop: 2 },
  hintCount: { minWidth: 25, height: 25, paddingHorizontal: 5, borderRadius: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  hintCountText: { fontFamily: fonts.bold, fontSize: 9, fontVariant: ['tabular-nums'] },
  controls: { minHeight: 106, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 },
  controlLabel: { width: 82, alignItems: 'center' },
  controlLabelText: { color: colors.muted, fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1.2 },
  dpad: { width: 112, alignItems: 'center', gap: 3 },
  dpadRow: { flexDirection: 'row', gap: 3 },
  dpadCenter: { width: 34, height: 34 },
  directionButton: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.backgroundDeep },
  directionPressed: { backgroundColor: '#C4B5FD', transform: [{ scale: 0.94 }] },
  swipeCopy: { width: 82, alignItems: 'center' },
  swipeTitle: { color: colors.purple, fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1.5 },
  swipeBody: { color: colors.faint, fontFamily: fonts.medium, fontSize: 8, paddingTop: 3 },
  resultBackdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 22, backgroundColor: 'rgba(15,23,42,0.75)' },
  resultCard: { width: '100%', maxWidth: 390, borderRadius: 32, borderCurve: 'continuous', padding: 24, alignItems: 'center', backgroundColor: colors.surface, boxShadow: '0 28px 70px rgba(0,0,0,0.32)' },
  resultIcon: { width: 65, height: 65, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  resultWin: { backgroundColor: '#FEF3C7' },
  resultLost: { backgroundColor: '#FEE2E2' },
  resultEyebrow: { color: colors.purple, fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.5, paddingTop: 17 },
  resultTitle: { color: colors.ink, fontFamily: fonts.bold, fontSize: 25, letterSpacing: -0.7, paddingTop: 5, textAlign: 'center' },
  resultBody: { color: colors.muted, fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, textAlign: 'center', paddingTop: 8, paddingHorizontal: 8 },
  primaryResult: { width: '100%', minHeight: 53, borderRadius: 19, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.purple, marginTop: 21 },
  heartAdButton: { backgroundColor: colors.heart },
  primaryResultText: { color: colors.white, fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1 },
  adHelp: { color: colors.muted, fontFamily: fonts.regular, fontSize: 9, paddingTop: 9 },
  secondaryResult: { padding: 15 },
  secondaryResultText: { color: colors.muted, fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.99 }] },
});
