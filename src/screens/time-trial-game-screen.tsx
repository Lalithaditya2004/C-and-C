import * as Haptics from 'expo-haptics';
import { useAudioPlayer, type AudioPlayer } from 'expo-audio';
import { useIsFocused, useRouter, type Href } from 'expo-router';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Clock3, Footprints, HelpCircle, RotateCcw, Sparkles, Target, Trophy, X, Zap } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TerrainBoard } from '@/components/game/terrain-board';
import { NoticeModal } from '@/components/notice-modal';
import { getMarker, getTheme, getTilePalette } from '@/data/shop-catalog';
import { attemptMove, cellKey } from '@/game/engine';
import { getOptimalHint, nextOptimalContinent } from '@/game/hint-solver';
import { generateTimeTrialLevel } from '@/game/time-trial-generator';
import type { Cell, Direction, Level } from '@/game/types';
import { useGameState } from '@/state/game-state';
import { colors, fonts } from '@/theme';

type TrialPhase = 'select' | 'move';
type TrialStatus = 'playing' | 'time' | 'energy' | 'generation';
type Notice = 'exit' | 'help' | null;

const STARTING_TIME = 45;
const FIELD_KIT_COUNT = 2;

function startingCollection(level: Level) {
  return level.targets.some((target) => target.r === 0 && target.c === 0)
    ? new Set(['0,0'])
    : new Set<string>();
}

function energyFor(level: Level) {
  return level.minimumEnergy + Math.max(1, Math.floor(level.terrain.length / 3));
}

function formatTime(seconds: number) {
  const safe = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
}

function stormRate(round: number) {
  return 1 + Math.min(0.85, (round - 1) * 0.035);
}

export function TimeTrialGameScreen() {
  const router = useRouter();
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();
  const { progress, dispatch, isTimeTrialUnlocked } = useGameState();
  const initialLevel = useMemo(() => generateTimeTrialLevel(1), []);

  const [level, setLevel] = useState(initialLevel);
  const [round, setRound] = useState(1);
  const [phase, setPhase] = useState<TrialPhase>('select');
  const [status, setStatus] = useState<TrialStatus>('playing');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(STARTING_TIME);
  const [energy, setEnergy] = useState(() => energyFor(initialLevel));
  const [position, setPosition] = useState<Cell>({ r: 0, c: 0 });
  const [identified, setIdentified] = useState<Set<string>>(() => new Set());
  const [collected, setCollected] = useState(() => startingCollection(initialLevel));
  const [surveyHints, setSurveyHints] = useState(FIELD_KIT_COUNT);
  const [trailHints, setTrailHints] = useState(FIELD_KIT_COUNT);
  const [revealedContinents, setRevealedContinents] = useState<Cell[]>([]);
  const [flowCelebration, setFlowCelebration] = useState<{ id: number; cell: Cell } | null>(null);
  const [message, setMessage] = useState('Find every continent with downhill paths to both oceans.');
  const [lastBoost, setLastBoost] = useState(0);
  const [transitioning, setTransitioning] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [boardGestureActive, setBoardGestureActive] = useState(false);
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');

  const entryCharged = useRef(false);
  const finishedRef = useRef(false);
  const lastTickAt = useRef(0);
  const transitionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flowTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stepPlayer = useAudioPlayer(require('../../assets/sounds/marker-step.wav'));
  const continentPlayer = useAudioPlayer(require('../../assets/sounds/continent-found.wav'));
  const blockedPlayer = useAudioPlayer(require('../../assets/sounds/blocked-step.wav'));

  const theme = getTheme(progress.selectedTheme);
  const markerColor = getMarker(progress.selectedMarker).color;
  const tilePalette = getTilePalette(progress.selectedTilePalette);
  const bestScore = Math.max(progress.timeTrialBestScore, score);
  const paused = !isFocused || !appActive || notice !== null || status !== 'playing' || transitioning;

  useEffect(() => {
    if (!isTimeTrialUnlocked) router.replace('/time-trial' as Href);
  }, [isTimeTrialUnlocked, router]);

  useEffect(() => {
    if (!isTimeTrialUnlocked || entryCharged.current) return;
    entryCharged.current = true;
    if (progress.hearts <= 0) {
      router.replace('/shop');
      return;
    }
    dispatch({ type: 'spend-heart', now: Date.now() });
  }, [dispatch, isTimeTrialUnlocked, progress.hearts, router]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => setAppActive(state === 'active'));
    return () => subscription.remove();
  }, []);

  useEffect(() => () => {
    if (transitionTimer.current) clearTimeout(transitionTimer.current);
    if (flowTimer.current) clearTimeout(flowTimer.current);
  }, []);

  const replaySound = useCallback(async (player: AudioPlayer) => {
    try {
      player.pause();
      await player.seekTo(0);
      player.play();
    } catch {}
  }, []);

  const feedback = useCallback((kind: 'step' | 'target' | 'error') => {
    if (progress.settings.sound) {
      const player = kind === 'target' ? continentPlayer : kind === 'error' ? blockedPlayer : stepPlayer;
      void replaySound(player);
    }
    if (!progress.settings.haptics) return;
    if (process.env.EXPO_OS === 'android') {
      const type = kind === 'target' ? Haptics.AndroidHaptics.Confirm : kind === 'error' ? Haptics.AndroidHaptics.Reject : Haptics.AndroidHaptics.Virtual_Key;
      void Haptics.performAndroidHapticsAsync(type);
    } else if (process.env.EXPO_OS === 'ios') {
      if (kind === 'target') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      else void Haptics.impactAsync(kind === 'error' ? Haptics.ImpactFeedbackStyle.Rigid : Haptics.ImpactFeedbackStyle.Soft);
    }
  }, [blockedPlayer, continentPlayer, progress.settings.haptics, progress.settings.sound, replaySound, stepPlayer]);

  const endRun = useCallback((reason: Exclude<TrialStatus, 'playing'>) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setStatus(reason);
  }, []);

  useEffect(() => {
    if (paused) return;
    lastTickAt.current = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      const elapsed = (now - lastTickAt.current) / 1_000;
      lastTickAt.current = now;
      setTimeLeft((current) => {
        if (finishedRef.current) return current;
        const next = Math.max(0, current - elapsed * stormRate(round));
        if (next <= 0) endRun('time');
        return next;
      });
    }, 100);
    return () => clearInterval(timer);
  }, [endRun, paused, round]);

  useEffect(() => {
    if (status === 'playing') return;
    dispatch({ type: 'record-time-trial', score, round });
  }, [dispatch, round, score, status]);

  const loadRound = useCallback((nextRound: number) => {
    try {
      const next = generateTimeTrialLevel(nextRound);
      setLevel(next);
      setRound(nextRound);
      setPhase('select');
      setEnergy(energyFor(next));
      setPosition({ r: 0, c: 0 });
      setIdentified(new Set());
      setCollected(startingCollection(next));
      setRevealedContinents([]);
      setFlowCelebration(null);
      setMessage(`Round ${nextRound}: find all ${next.targets.length} valid continents.`);
      setTransitioning(false);
      lastTickAt.current = Date.now();
    } catch {
      setTransitioning(false);
      endRun('generation');
    }
  }, [endRun]);

  const clearRound = useCallback(() => {
    if (transitioning || finishedRef.current) return;
    const points = level.terrain.length * 100 + level.targets.length * 35 + Math.ceil(timeLeft) * 3;
    const boost = Math.max(5, Math.round(8 + level.terrain.length * 1.7 - (round - 1) * 0.7));
    const nextRound = round + 1;
    const nextSize = Math.min(9, level.terrain.length + 1);
    const clockCap = Math.max(24, 72 - (nextRound - 1) * 1.8);
    setScore((current) => current + points);
    setTimeLeft((current) => Math.min(clockCap, current + boost));
    setLastBoost(boost);
    setMessage(`Round clear · +${boost}s · preparing ${nextSize}×${nextSize}`);
    setTransitioning(true);
    feedback('target');
    transitionTimer.current = setTimeout(() => loadRound(nextRound), progress.settings.reduceMotion ? 100 : 600);
  }, [feedback, level, loadRound, progress.settings.reduceMotion, round, timeLeft, transitioning]);

  const selectContinent = useCallback((cell: Cell) => {
    if (paused || phase !== 'select' || finishedRef.current) return;
    const key = cellKey(cell);
    if (identified.has(key)) return;
    const valid = level.targets.some((target) => cellKey(target) === key);
    if (!valid) {
      feedback('error');
      setMessage('That tile cannot reach both oceans · 5 seconds lost.');
      setTimeLeft((current) => {
        const next = Math.max(0, current - 5);
        if (next === 0) endRun('time');
        return next;
      });
      return;
    }
    const next = new Set(identified).add(key);
    setIdentified(next);
    setRevealedContinents((current) => current.filter((target) => cellKey(target) !== key));
    feedback('target');
    if (next.size === level.targets.length) {
      setPhase('move');
      setMessage('Survey complete. Move from the Pacific corner and visit every highlighted continent.');
    } else {
      setMessage(`Valid continent · ${next.size}/${level.targets.length} found.`);
    }
  }, [endRun, feedback, identified, level.targets, paused, phase]);

  const move = useCallback((direction: Direction) => {
    if (paused || phase !== 'move' || finishedRef.current) return false;
    const result = attemptMove(level, position, direction);
    if (!result) {
      feedback('error');
      setMessage('Board edge reached. Choose another direction.');
      return false;
    }
    if (result.cost > energy) {
      setEnergy(0);
      feedback('error');
      endRun('energy');
      return false;
    }

    const nextEnergy = energy - result.cost;
    const nextCollected = new Set(collected);
    const nextKey = cellKey(result.position);
    const foundTarget = level.targets.some((target) => cellKey(target) === nextKey) && !nextCollected.has(nextKey);
    if (foundTarget) {
      nextCollected.add(nextKey);
      if (flowTimer.current) clearTimeout(flowTimer.current);
      setFlowCelebration({ id: Date.now(), cell: result.position });
      flowTimer.current = setTimeout(() => setFlowCelebration(null), progress.settings.reduceMotion ? 350 : 1_250);
    }
    setPosition(result.position);
    setEnergy(nextEnergy);
    setCollected(nextCollected);
    setRevealedContinents((current) => current.filter((target) => cellKey(target) !== nextKey));

    if (nextCollected.size === level.targets.length) {
      clearRound();
      return true;
    }
    feedback(foundTarget ? 'target' : 'step');
    setMessage(foundTarget ? `Continent visited · ${nextCollected.size}/${level.targets.length}.` : result.cost === 2 ? 'Uphill step · 2 energy.' : 'Downhill or level step · 1 energy.');
    if (nextEnergy === 0) endRun('energy');
    return true;
  }, [clearRound, collected, endRun, energy, feedback, level, paused, phase, position, progress.settings.reduceMotion]);

  const useSurvey = () => {
    if (paused || surveyHints <= 0) return;
    if (phase === 'select') {
      const next = level.targets.find((target) => !identified.has(cellKey(target)));
      if (!next) return;
      const nextIdentified = new Set(identified).add(cellKey(next));
      setIdentified(nextIdentified);
      setSurveyHints((current) => current - 1);
      feedback('target');
      if (nextIdentified.size === level.targets.length) {
        setPhase('move');
        setMessage('Survey complete. Your marker is active.');
      } else {
        setMessage(`Survey found row ${next.r + 1}, column ${next.c + 1}.`);
      }
      return;
    }
    const next = nextOptimalContinent(level, collected);
    if (!next) return;
    setRevealedContinents([next]);
    setSurveyHints((current) => current - 1);
    setMessage('Gold beacon: visit this continent next.');
  };

  const useTrail = () => {
    if (paused || phase !== 'move' || trailHints <= 0) return;
    const direction = getOptimalHint(level, position, collected);
    if (!direction) return;
    if (move(direction)) {
      setTrailHints((current) => current - 1);
      setMessage(`Trail Step moved ${direction.toUpperCase()} along an efficient route.`);
    }
  };

  const resetRun = () => {
    if (progress.hearts <= 0) {
      router.replace('/shop');
      return;
    }
    dispatch({ type: 'spend-heart', now: Date.now() });
    if (transitionTimer.current) clearTimeout(transitionTimer.current);
    if (flowTimer.current) clearTimeout(flowTimer.current);
    const first = generateTimeTrialLevel(1);
    finishedRef.current = false;
    setLevel(first);
    setRound(1);
    setPhase('select');
    setStatus('playing');
    setScore(0);
    setTimeLeft(STARTING_TIME);
    setEnergy(energyFor(first));
    setPosition({ r: 0, c: 0 });
    setIdentified(new Set());
    setCollected(startingCollection(first));
    setSurveyHints(FIELD_KIT_COUNT);
    setTrailHints(FIELD_KIT_COUNT);
    setRevealedContinents([]);
    setFlowCelebration(null);
    setLastBoost(0);
    setTransitioning(false);
    setNotice(null);
    setMessage('Find every continent with downhill paths to both oceans.');
    lastTickAt.current = Date.now();
  };

  const leaveRun = () => {
    dispatch({ type: 'record-time-trial', score, round });
    setNotice(null);
    router.replace('/time-trial' as Href);
  };

  const timeDanger = timeLeft <= 12;
  const foundCount = phase === 'select' ? identified.size : collected.size;
  const energyPercent = Math.min(100, (energy / energyFor(level)) * 100);

  if (!isTimeTrialUnlocked) return null;

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <ScrollView
        scrollEnabled={!boardGestureActive}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 22 }]}
      >
        <View style={styles.topBar}>
          <Pressable accessibilityRole="button" accessibilityLabel="Leave Time Trial" onPress={() => setNotice('exit')} style={({ pressed }) => [styles.roundButton, pressed && styles.pressed]}><X size={20} color={colors.ink} /></Pressable>
          <View style={styles.titleBlock}><Text style={styles.modeLabel}>TIME TRIAL · {level.terrain.length}×{level.terrain.length}</Text><Text style={styles.title}>{level.title}</Text></View>
          <Pressable accessibilityRole="button" accessibilityLabel="Open Time Trial rules" onPress={() => setNotice('help')} style={({ pressed }) => [styles.roundButton, pressed && styles.pressed]}><HelpCircle size={20} color={colors.purple} /></Pressable>
        </View>

        <View style={styles.hud}>
          <HudItem label="ROUND" value={round} Icon={Sparkles} tint={colors.purple} />
          <HudItem label="SCORE" value={score.toLocaleString()} Icon={Trophy} tint={colors.gold} />
          <HudItem label="TIME" value={formatTime(timeLeft)} Icon={Clock3} tint={colors.pacific} danger={timeDanger} />
          <HudItem label={phase === 'select' ? 'FOUND' : 'ENERGY'} value={phase === 'select' ? `${foundCount}/${level.targets.length}` : energy} Icon={phase === 'select' ? Target : Zap} tint={colors.atlantic} />
        </View>

        <View style={styles.scoreStrip}>
          <Text style={styles.scoreStripText}>BEST {bestScore.toLocaleString()}</Text>
          <Text style={styles.scoreStripText}>STORM ×{stormRate(round).toFixed(2)}</Text>
          <Text style={styles.scoreStripText}>{lastBoost ? `LAST +${lastBoost}s` : '45s START'}</Text>
        </View>

        {phase === 'move' ? <View style={styles.energyTrack}><View style={[styles.energyFill, timeDanger && styles.energyDanger, { width: `${energyPercent}%` }]} /></View> : null}

        <View>
          <TerrainBoard
            level={level}
            position={position}
            collected={collected}
            identified={identified}
            markerColor={markerColor}
            palette={tilePalette.colors}
            pacificColor={theme.pacific}
            atlanticColor={theme.atlantic}
            revealedContinents={revealedContinents}
            flowCelebration={flowCelebration}
            reduceMotion={progress.settings.reduceMotion}
            showMarker={phase === 'move'}
            swipeEnabled={!paused && phase === 'move'}
            onCellPress={phase === 'select' ? selectContinent : undefined}
            onSwipe={move}
            onGestureActive={setBoardGestureActive}
          />
          {transitioning ? <View style={styles.transitionOverlay}><Sparkles size={26} color={colors.gold} /><Text style={styles.transitionTitle}>ROUND CLEAR</Text><Text style={styles.transitionBody}>+{lastBoost}s storm boost</Text></View> : null}
        </View>

        <View style={[styles.messageCard, timeDanger && styles.messageDanger]}>
          <Text style={styles.messageText}>{message}</Text>
        </View>

        <View style={styles.hints}>
          <HintButton Icon={Target} title="SURVEY" body={phase === 'select' ? 'Find one continent' : 'Mark the next target'} count={surveyHints} tint={colors.gold} onPress={useSurvey} disabled={surveyHints <= 0 || transitioning} />
          <HintButton Icon={Footprints} title="TRAIL STEP" body="Move one efficient tile" count={trailHints} tint={colors.purple} onPress={useTrail} disabled={trailHints <= 0 || phase !== 'move' || transitioning} />
        </View>

        {phase === 'move' ? (
          <View style={styles.controls}>
            <View style={styles.controlCopy}><Text style={styles.controlTitle}>SWIPE</Text><Text style={styles.controlBody}>inside the grid</Text></View>
            <View style={styles.dpad}>
              <DirectionButton direction="up" onPress={move} />
              <View style={styles.dpadRow}><DirectionButton direction="left" onPress={move} /><View style={styles.dpadCenter} /><DirectionButton direction="right" onPress={move} /></View>
              <DirectionButton direction="down" onPress={move} />
            </View>
            <View style={styles.controlCopy}><Text style={styles.controlTitle}>ARROWS</Text><Text style={styles.controlBody}>tap to move</Text></View>
          </View>
        ) : null}
      </ScrollView>

      <NoticeModal visible={notice === 'exit'} eyebrow="RUN IN PROGRESS" title="Leave Time Trial?" body="Your current score will still be saved if it sets a local record." icon={<Clock3 size={29} color={colors.purple} />} primary={{ label: 'KEEP PLAYING', onPress: () => setNotice(null) }} secondary={{ label: 'SAVE & LEAVE', onPress: leaveRun }} onRequestClose={() => setNotice(null)} />
      <NoticeModal visible={notice === 'help'} eyebrow="FIELD NOTES" title="Stay ahead of the storm" body="Wrong survey taps cost 5 seconds. Completed rounds add score and time, but the storm runs faster each round. Your 2 Surveys and 2 Trail Steps are free for this run." icon={<Target size={29} color={colors.gold} />} iconBackground="#FEF3C7" primary={{ label: 'BACK TO THE RUN', onPress: () => setNotice(null) }} onRequestClose={() => setNotice(null)} />
      <TrialResultModal status={status} score={score} round={round} best={bestScore} canStart={progress.hearts > 0} onRetry={resetRun} onMenu={() => router.replace('/time-trial' as Href)} />
    </View>
  );
}

function HudItem({ label, value, Icon, tint, danger = false }: { label: string; value: string | number; Icon: typeof Clock3; tint: string; danger?: boolean }) {
  return <View style={[styles.hudItem, danger && styles.hudDanger]}><Icon size={15} color={danger ? colors.danger : tint} /><View><Text style={styles.hudLabel}>{label}</Text><Text style={[styles.hudValue, danger && styles.dangerText]}>{value}</Text></View></View>;
}

function HintButton({ Icon, title, body, count, tint, onPress, disabled }: { Icon: typeof Target; title: string; body: string; count: number; tint: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable disabled={disabled} accessibilityRole="button" accessibilityState={{ disabled }} accessibilityLabel={`${title}, ${count} remaining`} onPress={onPress} style={({ pressed }) => [styles.hintButton, disabled && styles.disabled, pressed && styles.pressed]}>
      <View style={[styles.hintIcon, { backgroundColor: `${tint}18` }]}><Icon size={19} color={tint} /></View>
      <View style={styles.hintCopy}><Text style={styles.hintTitle}>{title}</Text><Text style={styles.hintBody}>{body}</Text></View>
      <View style={[styles.hintCount, { borderColor: `${tint}66` }]}><Text style={[styles.hintCountText, { color: tint }]}>{count}</Text></View>
    </Pressable>
  );
}

const directionIcons = { up: ArrowUp, down: ArrowDown, left: ArrowLeft, right: ArrowRight };

function DirectionButton({ direction, onPress }: { direction: Direction; onPress: (direction: Direction) => unknown }) {
  const Icon = directionIcons[direction];
  return <Pressable accessibilityRole="button" accessibilityLabel={`Move ${direction}`} onPress={() => onPress(direction)} style={({ pressed }) => [styles.directionButton, pressed && styles.directionPressed]}><Icon size={17} color={colors.ink} /></Pressable>;
}

function TrialResultModal({ status, score, round, best, canStart, onRetry, onMenu }: { status: TrialStatus; score: number; round: number; best: number; canStart: boolean; onRetry: () => void; onMenu: () => void }) {
  if (status === 'playing') return null;
  const title = status === 'time' ? 'The storm caught up.' : status === 'energy' ? 'The trail ran dry.' : 'Terrain shifted.';
  const body = status === 'time' ? 'Clear the early maps quickly and save your field kit for the larger rounds.' : status === 'energy' ? 'A tighter route will preserve the energy needed to finish the round.' : 'The terrain generator hit a rare dead end. Your score is safe.';
  return (
    <Modal transparent visible animationType="fade" statusBarTranslucent>
      <View style={styles.resultBackdrop}>
        <View style={styles.resultCard}>
          <View style={styles.resultIcon}><Trophy size={31} color={colors.gold} /></View>
          <Text style={styles.resultEyebrow}>TIME TRIAL COMPLETE</Text>
          <Text style={styles.resultTitle}>{title}</Text>
          <Text style={styles.resultBody}>{body}</Text>
          <View style={styles.resultStats}>
            <RecordStat label="FINAL SCORE" value={score.toLocaleString()} />
            <View style={styles.resultDivider} />
            <RecordStat label="ROUND REACHED" value={String(round)} />
            <View style={styles.resultDivider} />
            <RecordStat label="LOCAL BEST" value={best.toLocaleString()} />
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={canStart ? 'Start a new Time Trial, costs one heart' : 'Open supply shop'} onPress={onRetry} style={({ pressed }) => [styles.primaryResult, pressed && styles.pressed]}><RotateCcw size={17} color={colors.white} /><Text style={styles.primaryResultText}>{canStart ? 'NEW RUN · 1 HEART' : 'GET HEARTS'}</Text></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Return to Time Trial menu" onPress={onMenu} style={({ pressed }) => [styles.secondaryResult, pressed && styles.pressed]}><Text style={styles.secondaryResultText}>RETURN TO TRIAL MENU</Text></Pressable>
        </View>
      </View>
    </Modal>
  );
}

function RecordStat({ label, value }: { label: string; value: string }) {
  return <View style={styles.resultStat}><Text style={styles.resultStatLabel}>{label}</Text><Text style={styles.resultStatValue}>{value}</Text></View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  content: { paddingHorizontal: 14, gap: 12 },
  topBar: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  roundButton: { width: 43, height: 43, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  titleBlock: { alignItems: 'center' },
  modeLabel: { color: colors.purple, fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1.2 },
  title: { color: colors.ink, fontFamily: fonts.bold, fontSize: 19, letterSpacing: -0.5, paddingTop: 2 },
  hud: { flexDirection: 'row', gap: 6 },
  hudItem: { flex: 1, minHeight: 51, paddingHorizontal: 5, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, borderRadius: 18, borderCurve: 'continuous', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  hudDanger: { borderColor: '#FCA5A5', backgroundColor: '#FFF1F2' },
  hudLabel: { color: colors.faint, fontFamily: fonts.bold, fontSize: 6, letterSpacing: 0.6 },
  hudValue: { color: colors.ink, fontFamily: fonts.bold, fontSize: 12, fontVariant: ['tabular-nums'] },
  dangerText: { color: colors.danger },
  scoreStrip: { minHeight: 29, paddingHorizontal: 12, borderRadius: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#EDE9FE' },
  scoreStripText: { color: colors.purple, fontFamily: fonts.bold, fontSize: 7, letterSpacing: 0.7, fontVariant: ['tabular-nums'] },
  energyTrack: { height: 4, marginHorizontal: 6, marginBottom: -7, borderRadius: 2, overflow: 'hidden', backgroundColor: colors.line },
  energyFill: { height: '100%', backgroundColor: colors.purple },
  energyDanger: { backgroundColor: colors.danger },
  transitionOverlay: { position: 'absolute', inset: 0, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(15,23,42,0.74)' },
  transitionTitle: { color: colors.white, fontFamily: fonts.bold, fontSize: 21, letterSpacing: 1.4, paddingTop: 10 },
  transitionBody: { color: '#FDE68A', fontFamily: fonts.semiBold, fontSize: 11, paddingTop: 4 },
  messageCard: { minHeight: 42, paddingHorizontal: 14, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.76)' },
  messageDanger: { backgroundColor: '#FFF1F2' },
  messageText: { color: colors.muted, fontFamily: fonts.medium, fontSize: 9, lineHeight: 13, textAlign: 'center' },
  hints: { flexDirection: 'row', gap: 8 },
  hintButton: { flex: 1, minHeight: 67, paddingHorizontal: 9, flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 20, borderCurve: 'continuous', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  hintIcon: { width: 35, height: 35, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  hintCopy: { flex: 1 },
  hintTitle: { color: colors.ink, fontFamily: fonts.bold, fontSize: 7, letterSpacing: 0.7 },
  hintBody: { color: colors.muted, fontFamily: fonts.regular, fontSize: 7, lineHeight: 10, paddingTop: 2 },
  hintCount: { minWidth: 25, height: 25, paddingHorizontal: 5, borderRadius: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  hintCountText: { fontFamily: fonts.bold, fontSize: 9, fontVariant: ['tabular-nums'] },
  disabled: { opacity: 0.43 },
  controls: { minHeight: 108, paddingHorizontal: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  controlCopy: { width: 82, alignItems: 'center' },
  controlTitle: { color: colors.purple, fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.2 },
  controlBody: { color: colors.faint, fontFamily: fonts.medium, fontSize: 7, paddingTop: 3 },
  dpad: { width: 112, alignItems: 'center', gap: 3 },
  dpadRow: { flexDirection: 'row', gap: 3 },
  dpadCenter: { width: 34, height: 34 },
  directionButton: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.backgroundDeep },
  directionPressed: { backgroundColor: '#C4B5FD', transform: [{ scale: 0.94 }] },
  resultBackdrop: { flex: 1, padding: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(15,23,42,0.78)' },
  resultCard: { width: '100%', maxWidth: 410, padding: 23, alignItems: 'center', borderRadius: 32, borderCurve: 'continuous', backgroundColor: colors.surface, boxShadow: '0 30px 72px rgba(0,0,0,0.34)' },
  resultIcon: { width: 66, height: 66, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FEF3C7' },
  resultEyebrow: { color: colors.purple, fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.4, paddingTop: 16 },
  resultTitle: { color: colors.ink, fontFamily: fonts.bold, fontSize: 24, lineHeight: 29, letterSpacing: -0.7, textAlign: 'center', paddingTop: 5 },
  resultBody: { color: colors.muted, fontFamily: fonts.regular, fontSize: 11, lineHeight: 17, textAlign: 'center', paddingHorizontal: 5, paddingTop: 8 },
  resultStats: { width: '100%', minHeight: 70, marginTop: 18, paddingHorizontal: 5, flexDirection: 'row', alignItems: 'center', borderRadius: 20, backgroundColor: colors.background },
  resultStat: { flex: 1, alignItems: 'center', gap: 4 },
  resultStatLabel: { color: colors.faint, fontFamily: fonts.bold, fontSize: 6, letterSpacing: 0.7, textAlign: 'center' },
  resultStatValue: { color: colors.ink, fontFamily: fonts.bold, fontSize: 14, fontVariant: ['tabular-nums'] },
  resultDivider: { width: 1, height: 34, backgroundColor: colors.line },
  primaryResult: { width: '100%', minHeight: 53, marginTop: 19, borderRadius: 19, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.purple },
  primaryResultText: { color: colors.white, fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1 },
  secondaryResult: { padding: 15 },
  secondaryResultText: { color: colors.muted, fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.98 }] },
});
