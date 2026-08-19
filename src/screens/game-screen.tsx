import * as Haptics from 'expo-haptics';
import { useAudioPlayer, type AudioPlayer } from 'expo-audio';
import { useIsFocused, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Clock3, Footprints, Heart, HelpCircle, Play, RotateCcw, Sparkles, Target, X, Zap } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TerrainBoard } from '@/components/game/terrain-board';
import { NoticeModal } from '@/components/notice-modal';
import { TutorialModal } from '@/components/tutorial-modal';
import { CoachBubble } from '@/components/coach-bubble';
import { adUnits } from '@/ads/ad-units';
import { useRewardedAction } from '@/ads/use-rewarded-action';
import { getLevel } from '@/data/levels';
import { getMarker, getTheme, getTilePalette, hintProducts, type HintKind } from '@/data/shop-catalog';
import { attemptMove, cellKey, findDownhillOceanPath } from '@/game/engine';
import { invalidContinentReason } from '@/game/continent-feedback';
import { isPerfectRoutePrefix, nextOptimalContinent } from '@/game/hint-solver';
import { isLessonHint } from '@/game/lesson-hints';
import type { Cell, Direction } from '@/game/types';
import { useGameState } from '@/state/game-state';
import { colors, fonts } from '@/theme';

type GameStatus = 'playing' | 'won' | 'energy' | 'time';
type GamePhase = 'select' | 'move';

function startingCollection(targets: Cell[]) {
  const keys = new Set<string>();
  if (targets.some((target) => target.r === 0 && target.c === 0)) keys.add('0,0');
  return keys;
}

function startingPhase(levelId: number): GamePhase {
  return levelId <= 5 || (levelId >= 7 && levelId <= 15) ? 'select' : 'move';
}

function startingIdentified(levelId: number, targets: Cell[]) {
  return levelId === 6 ? new Set(targets.map(cellKey)) : new Set<string>();
}

function guidedTime(levelId: number, normalTime: number) {
  return levelId === 1 ? Math.max(normalTime, 150) : normalTime;
}

function continentReason(level: ReturnType<typeof getLevel>, cell: Cell) {
  const height = level.terrain[cell.r][cell.c];
  const pacific = findDownhillOceanPath(level.terrain, cell, 'pacific').map((step) => level.terrain[step.r][step.c]).join(' → ');
  const atlantic = findDownhillOceanPath(level.terrain, cell, 'atlantic').map((step) => level.terrain[step.r][step.c]).join(' → ');
  return `Valid peak at Height ${height} (Row ${cell.r + 1}, Col ${cell.c + 1}):\n\n• Pacific Downhill Path:\n  ${pacific}\n\n• Atlantic Downhill Path:\n  ${atlantic}`;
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
  const { width } = useWindowDimensions();
  const { progress, dispatch } = useGameState();

  const [position, setPosition] = useState<Cell>({ r: 0, c: 0 });
  const [energy, setEnergy] = useState(level.minimumEnergy);
  const [timeLeft, setTimeLeft] = useState(guidedTime(levelId, level.timeLimit));
  const [collected, setCollected] = useState(() => startingCollection(level.targets));
  const [identified, setIdentified] = useState(() => startingIdentified(levelId, level.targets));
  const [phase, setPhase] = useState<GamePhase>(() => startingPhase(levelId));
  const [status, setStatus] = useState<GameStatus>('playing');
  const [helpVisible, setHelpVisible] = useState(false);
  const [tutorialVisible, setTutorialVisible] = useState(levelId === 1 && !progress.tutorialLevelsSeen.includes(1));
  const [level6IntroVisible, setLevel6IntroVisible] = useState(levelId === 6);
  const [notice, setNotice] = useState<'exit' | 'wrong-path' | null>(null);
  const [hintOffer, setHintOffer] = useState<HintKind | null>(null);
  
  const [revealedContinents, setRevealedContinents] = useState<Cell[]>([]);
  const [hintCooldown, setHintCooldown] = useState(false);
  
  const [flowCelebration, setFlowCelebration] = useState<{ id: number; cell: Cell } | null>(null);
  const [boardGestureActive, setBoardGestureActive] = useState(false);
  const [movesMade, setMovesMade] = useState<Direction[]>([]);
  const [coachStage, setCoachStage] = useState<number | null>(levelId === 1 || levelId === 6 || levelId === 16 ? 0 : null);
  const [coachMessage, setCoachMessage] = useState<string | null>(null);
  
  const [uiLayouts, setUiLayouts] = useState<Record<string, { x: number; y: number; width: number; height: number }>>({});

  const consumedLevel = useRef<number | null>(null);
  const finishedRef = useRef(false);
  const winTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flowTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hintCooldownTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hintAdKindRef = useRef<HintKind | null>(null);
  const stepPlayer = useAudioPlayer(require('../../assets/sounds/marker-step.wav'));
  const continentPlayer = useAudioPlayer(require('../../assets/sounds/continent-found.wav'));
  const blockedPlayer = useAudioPlayer(require('../../assets/sounds/blocked-step.wav'));

  useEffect(() => () => {
    if (winTimer.current) clearTimeout(winTimer.current);
    if (flowTimer.current) clearTimeout(flowTimer.current);
    if (hintCooldownTimer.current) clearTimeout(hintCooldownTimer.current);
  }, []);

  const startHintCooldown = useCallback(() => {
    if (hintCooldownTimer.current) clearTimeout(hintCooldownTimer.current);
    setHintCooldown(true);
    hintCooldownTimer.current = setTimeout(() => {
      hintCooldownTimer.current = null;
      setHintCooldown(false);
    }, 5_000);
  }, []);

  const setUiLayout = useCallback((key: string) => (e: any) => {
    const layout = e.nativeEvent.layout;
    setUiLayouts(prev => ({ ...prev, [key]: layout }));
  }, []);

  const resetBoard = useCallback(() => {
    if (winTimer.current) clearTimeout(winTimer.current);
    if (flowTimer.current) clearTimeout(flowTimer.current);
    if (hintCooldownTimer.current) clearTimeout(hintCooldownTimer.current);
    winTimer.current = null;
    flowTimer.current = null;
    hintCooldownTimer.current = null;
    finishedRef.current = false;
    setPosition({ r: 0, c: 0 });
    setEnergy(level.minimumEnergy);
    setTimeLeft(guidedTime(level.id, level.timeLimit));
    setCollected(startingCollection(level.targets));
    setIdentified(startingIdentified(level.id, level.targets));
    setPhase(startingPhase(level.id));
    setStatus('playing');
    setRevealedContinents([]);
    setHintCooldown(false);
    setFlowCelebration(null);
    setMovesMade([]);
    setCoachStage(level.id === 1 || level.id === 6 || level.id === 16 ? 0 : null);
    setCoachMessage(null);
  }, [level, setCoachMessage, setCoachStage, setCollected, setEnergy, setFlowCelebration, setHintCooldown, setIdentified, setMovesMade, setPhase, setPosition, setRevealedContinents, setStatus, setTimeLeft]);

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

  const coachNeedsReading = (level.id === 1 && coachStage !== null && [1, 4, 5, 6, 7].includes(coachStage))
    || (level.id === 6 && coachStage !== null && coachStage <= 3);
  const paused = !isFocused || tutorialVisible || level6IntroVisible || coachNeedsReading || helpVisible || notice !== null || hintOffer !== null || status !== 'playing';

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
    } catch {}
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

  const selectContinent = useCallback((cell: Cell) => {
    if (paused || phase !== 'select' || finishedRef.current) return;
    
    const key = cellKey(cell);
    const isTarget = level.targets.some((target) => cellKey(target) === key);

    // Guide strictly for early tutorial steps
    if (level.id === 1 && coachStage !== null && coachStage < 4) {
      const isAllowed = (coachStage === 0 && key === cellKey(level.optimalTargetOrder[0])) ||
                        (coachStage === 3 && revealedContinents.some(c => cellKey(c) === key));
      if (!isAllowed) {
        feedback('error');
        setCoachMessage(isTarget
          ? (coachStage === 0 ? `This lesson starts with the lime-highlighted tile at row ${level.optimalTargetOrder[0].r + 1}, column ${level.optimalTargetOrder[0].c + 1}.` : 'This lesson is using the lime-highlighted tile next.')
          : invalidContinentReason(level.terrain, cell));
        return;
      }
    } else if (level.id === 1 && coachStage !== null && ![0, 3, 8].includes(coachStage)) {
      feedback('error');
      return;
    }

    if (!isTarget) {
      feedback('error');
      setCoachMessage(invalidContinentReason(level.terrain, cell));
      return;
    }
    if (identified.has(key)) return;

    const nextIdentified = new Set(identified).add(key);
    setIdentified(nextIdentified);
    
    // Clear clicked continent from revealed array
    setRevealedContinents(prev => prev.filter(c => cellKey(c) !== key));
    setCoachMessage(continentReason(level, cell));
    feedback('target');
    
    if (level.id === 1 && coachStage === 0) setCoachStage(1);
    if (level.id === 1 && coachStage === 3) setCoachStage(4);

    if (nextIdentified.size !== level.targets.length) return;
    if (level.id <= 5) {
      finishedRef.current = true;
      dispatch({ type: 'complete-level', level: level.id });
      winTimer.current = setTimeout(() => setStatus('won'), progress.settings.reduceMotion ? 180 : 700);
      return;
    }

    setPhase('move');
    setCoachMessage('All valid continents are identified. Your marker is now active—visit every highlighted continent before energy runs out.');
  }, [coachStage, dispatch, feedback, identified, level, paused, phase, progress.settings.reduceMotion, revealedContinents]);

  // Idle Timer Highlight
  useEffect(() => {
    if (level.id !== 1 || phase !== 'select' || paused || finishedRef.current) return;
    if (level.id === 1 && coachStage !== null && coachStage <= 2) return; // Skip idle for early tutorial
    
    const timer = setTimeout(() => {
      const next = level.optimalTargetOrder.find((cell) => !identified.has(cellKey(cell)) && !revealedContinents.some(r => cellKey(r) === cellKey(cell)));
      if (!next) return;
      setRevealedContinents(prev => [...prev, next]);
      setCoachMessage(`Need a nudge? A possible valid continent is glowing lime at row ${next.r + 1}, column ${next.c + 1}. Tap it.`);
    }, 12_000);
    return () => clearTimeout(timer);
  }, [identified, level, paused, phase, coachStage, revealedContinents]);

  const move = useCallback((direction: Direction) => {
    if (paused || phase !== 'move' || finishedRef.current) return;
    const guidedRoute = level.id === 16;
    if (guidedRoute && level.id === 16 && coachStage === 0) {
      feedback('error');
      return;
    }
    const expected = level.optimalMoves[movesMade.length];
    if (guidedRoute && expected && direction !== expected) {
      feedback('error');
      setCoachMessage(`For this lesson, try ${expected.toUpperCase()}. It keeps us on the minimum-energy route.`);
      return;
    }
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
    if (guidedRoute) {
      const fromHeight = level.terrain[position.r][position.c];
      const toHeight = level.terrain[result.position.r][result.position.c];
      setCoachStage(1);
      setCoachMessage(`${direction.toUpperCase()} moves from ${fromHeight} to ${toHeight}. ${toHeight > fromHeight ? 'That is uphill, so it costs 2 energy.' : 'That move does not rise, so it costs 1 energy.'}`);
    }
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
    
    setRevealedContinents(prev => prev.filter(c => cellKey(c) !== nextKey));
    
    if (nextCollected.size === level.targets.length) {
      finishedRef.current = true;
      feedback('target');
      dispatch({ type: 'complete-level', level: level.id });
      winTimer.current = setTimeout(() => setStatus('won'), progress.settings.reduceMotion ? 240 : 1_350);
      return;
    }
    feedback(foundTarget ? 'target' : 'step');
    if (nextEnergy === 0) {
      finishedRef.current = true;
      setStatus('energy');
    }
  }, [coachStage, collected, dispatch, energy, feedback, level, movesMade.length, paused, phase, position, progress.settings.reduceMotion, setCoachMessage, setCoachStage, setCollected, setEnergy, setFlowCelebration, setMovesMade, setPosition, setRevealedContinents, setStatus]);

  const activateSurveyHint = (rewardedUse = false) => {
    if (paused || hintCooldown) return;
    const lessonSupply = isLessonHint(level.id, 'survey');
    if (!lessonSupply && !rewardedUse && progress.surveyHints <= 0) {
      setHintOffer('survey');
      return;
    }

    if (phase === 'select') {
      // Find the next un-identified target
      const continent = level.optimalTargetOrder.find((cell) => !identified.has(cellKey(cell)));
      if (!continent) return;

      if (!lessonSupply && !rewardedUse) dispatch({ type: 'spend-hint', hint: 'survey' });
      
      // Instantly identify it
      const key = cellKey(continent);
      const nextIdentified = new Set(identified).add(key);
      setIdentified(nextIdentified);
      
      // Remove it from the idle highlighted state if it was there
      setRevealedContinents(prev => prev.filter(c => cellKey(c) !== key));
      feedback('target');

      startHintCooldown();

      if (level.id === 1 && coachStage === 2) {
        // Skip stage 3 since they no longer need to manually tap it
        setCoachStage(4);
        setCoachMessage(continentReason(level, continent));
      } else {
        setCoachMessage(continentReason(level, continent));
      }

      // Check if we immediately won or moved to phase 2
      if (nextIdentified.size === level.targets.length) {
        if (level.id <= 5) {
          finishedRef.current = true;
          dispatch({ type: 'complete-level', level: level.id });
          winTimer.current = setTimeout(() => setStatus('won'), progress.settings.reduceMotion ? 180 : 700);
          return;
        }
        setPhase('move');
        setCoachMessage('All valid continents are identified. Your marker is now active—visit every highlighted continent before energy runs out.');
      }
    } else {
      // In move phase, it still just highlights the destination
      const continent = nextOptimalContinent(level, collected);
      if (!continent) return;

      if (!lessonSupply && !rewardedUse) dispatch({ type: 'spend-hint', hint: 'survey' });
      setRevealedContinents(prev => {
          if (!prev.some(c => cellKey(c) === cellKey(continent))) {
              return [...prev, continent];
          }
          return prev;
      });
      
      startHintCooldown();
    }
  };

  const activateTrailHint = (rewardedUse = false) => {
    if (paused || phase !== 'move') return;
    const onPerfectRoute = isPerfectRoutePrefix(level, movesMade);
    if (!onPerfectRoute) {
      setNotice('wrong-path');
      return;
    }
    const lessonSupply = isLessonHint(level.id, 'trail');
    if (!lessonSupply && !rewardedUse && progress.trailHints <= 0) {
      setHintOffer('trail');
      return;
    }
    const direction = level.optimalMoves[movesMade.length];
    if (!direction) return;
    if (!lessonSupply && !rewardedUse) dispatch({ type: 'spend-hint', hint: 'trail' });
    move(direction);
  };

  const hintAd = useRewardedAction(
    adUnits.hints,
    () => {
      const kind = hintAdKindRef.current;
      hintAdKindRef.current = null;
      if (kind === 'survey') activateSurveyHint(true);
      if (kind === 'trail') activateTrailHint(true);
    },
    { preload: false },
  );

  const watchHintAd = (kind: HintKind) => {
    hintAdKindRef.current = kind;
    setHintOffer(null);
    hintAd.showAd();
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
  const heartAd = useRewardedAction(
    adUnits.hearts,
    () => dispatch({ type: 'watch-heart-ad', now: Date.now() }),
    { preload: false },
  );
  const leaveForMenu = () => { setNotice(null); router.replace('/'); };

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
  
  const firstSuggested = level.id === 1 && coachStage === 0 ? level.optimalTargetOrder[0] : null;
  const nextGuidedDirection = (level.id === 6 || level.id === 16) ? level.optimalMoves[movesMade.length] : undefined;
  
  const allValidFound = phase === 'select' && level.optimalTargetOrder.every(t =>
    identified.has(cellKey(t)) || revealedContinents.some(r => cellKey(r) === cellKey(t))
  );
  const surveyDisabled = allValidFound || hintCooldown;
  const visibleRevealedContinents = useMemo(
    () => phase === 'move' && revealedContinents.length > 0 ? [revealedContinents[revealedContinents.length - 1]] : revealedContinents,
    [phase, revealedContinents],
  );

  // -- Layout Calculations for the Floating Bubble --
  const boardSize = Math.min(width - 28, 410);
  const size = level.terrain.length;
  const gap = size >= 8 ? 2 : size >= 6 ? 3 : 4;
  const chrome = 22;
  const cellSize = (boardSize - chrome - (size - 1) * gap) / size;

  const getTileLayout = (cell: Cell | null) => {
    if (!cell || !uiLayouts['board']) return null;
    const padding = 10;
    const headerSpace = 24; 
    return {
      x: uiLayouts['board'].x + padding + cell.c * (cellSize + gap),
      y: uiLayouts['board'].y + padding + headerSpace + cell.r * (cellSize + gap),
      width: cellSize,
      height: cellSize
    };
  };

  const coach = level.id === 1
    ? coachStage === 0
      ? { title: 'Select this valid continent', body: coachMessage ?? `Tap the lime-highlighted tile at row ${level.optimalTargetOrder[0].r + 1}, column ${level.optimalTargetOrder[0].c + 1}. After you tap it, the bright outline means “identified.” It is different from your marker and the gold visited outline.` }
      : coachStage === 1
        ? { title: 'Why that continent works', body: coachMessage ?? '', action: 'NEXT: TRY A HINT', onAction: () => setCoachStage(2) }
        : coachStage === 2
          ? { title: 'Use your lesson Survey', body: 'Tap CONTINENT SURVEY below. Lesson Surveys are available throughout level 1 and do not use your saved hint inventory.' }
          : coachStage === 3
            ? { title: 'Tap the highlighted square', body: coachMessage ?? 'The lime beacon marks the continent found by your hint.' }
            : coachStage === 4
              ? { title: 'Two downhill paths', body: coachMessage ?? '', action: 'NEXT: CHECK TIME', onAction: () => setCoachStage(5) }
              : coachStage === 5
                ? { title: 'Watch the clock', body: `The TIME card above counts down. This first lesson gives you ${timeDisplay}, much longer than usual, so you can study the grid.`, action: 'I FOUND THE TIMER', onAction: () => setCoachStage(6) }
                : coachStage === 6
                  ? { title: 'Every game costs one heart', body: 'Opening a level spends 1 heart. Hearts refill over time, and careful play helps each heart go further.', action: 'CONTINUE LESSON', onAction: () => { setCoachMessage(null); setCoachStage(7); } }
                  : coachStage === 7
                    ? { title: 'Track how many are selected', body: `The SELECTED card at the top shows your progress. ${identified.size}/${level.targets.length} means you have identified ${identified.size} of the ${level.targets.length} valid continents in this grid.`, action: 'SELECT THE NEXT CONTINENT', onAction: () => { setCoachMessage(null); setCoachStage(8); } }
                    : { title: coachMessage?.startsWith('Valid peak') ? 'Continent Validation' : 'Select the next valid continent', body: coachMessage ?? 'Select the next tile with descending paths to both oceans. Its validation will appear here after you select it.' }
    : level.id === 6
      ? coachStage === 0
        ? { title: 'Meet your marker', body: 'The outlined square in the top-left is your marker. Move it to every highlighted continent before you run out of energy.', action: 'NEXT: LEARN TO MOVE', onAction: () => setCoachStage(1) }
        : coachStage === 1
          ? { title: 'Swipe inside the grid', body: 'Swipe inside the grid to move your marker one tile in that direction. Swipe outside the grid when you want to scroll the page.', action: 'NEXT: OPTIONAL ARROWS', onAction: () => setCoachStage(2) }
          : coachStage === 2
            ? { title: 'Arrows are optional', body: 'Prefer tapping? Use the arrow controls below instead of swiping. While this message is open, swipe the page to reach those controls.', action: 'NEXT: TRAIL STEP', onAction: () => setCoachStage(3) }
            : coachStage === 3
              ? { title: 'Trail Step', body: 'Trail Step automatically moves your marker one tile along an energy-efficient route. Level 6 gives you unlimited lesson uses.', action: 'GOT IT', onAction: () => { setCoachMessage(null); setCoachStage(null); } }
              : null
      : level.id === 16
        ? coachStage === 0
          ? { title: 'Volume 2 changes the rules', body: 'You can no longer identify every continent first. From now on, discover continents by moving the marker while simultaneously finding the optimal path.', action: 'GUIDE ME THROUGH IT', onAction: () => setCoachStage(1) }
          : { title: 'Discover while moving', body: coachMessage ?? `Press ${nextGuidedDirection?.toUpperCase()}. This guided route will reveal every continent without wasting energy.` }
        // For all other levels, ONLY show Route Updates during the 'move' phase. Skip validation entirely.
        : (coachMessage && phase === 'move') ? { title: 'Route update', body: coachMessage } : null;
  const level1HudCoach = level.id === 1 && coach && coachStage !== null && [1, 4, 5, 6, 7, 8].includes(coachStage);
  const level1HintCoach = level.id === 1 && coach && coachStage === 2;
  const level6GridCoach = level.id === 6 && coach && (coachStage === 0 || coachStage === 1);
  const level6ArrowCoach = level.id === 6 && coach && coachStage === 2;
  const level6TrailCoach = level.id === 6 && coach && coachStage === 3;
  const floatingCoach = coach && (
    (level.id === 1 && (coachStage === 0 || coachStage === 3))
    || level.id === 16
  );
  let bubbleTarget = null;
  let bubblePos: 'top' | 'bottom' = 'bottom';

  if (floatingCoach) {
    if (coachStage === 0) {
      bubbleTarget = getTileLayout(level.optimalTargetOrder[0]);
      bubblePos = 'top';
    } else if (coachStage === 3 && revealedContinents.length > 0) {
      bubbleTarget = getTileLayout(revealedContinents[0]);
      bubblePos = 'top';
    }
  }

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <ScrollView
        scrollEnabled={!boardGestureActive}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 18 }]}
      >
        <View style={styles.topBar}>
          <Pressable accessibilityRole="button" accessibilityLabel="Leave level" onPress={() => setNotice('exit')} style={({ pressed }) => [styles.roundButton, pressed && styles.roundButtonPressed]}><X size={20} color={colors.ink} /></Pressable>
          <View style={styles.titleBlock}><Text style={styles.levelLabel}>LEVEL {level.id.toString().padStart(2, '0')} · {level.terrain.length}×{level.terrain.length}</Text><Text style={styles.levelTitle}>{level.title}</Text></View>
          <Pressable accessibilityRole="button" accessibilityLabel="Open field guide" onPress={() => setHelpVisible(true)} style={({ pressed }) => [styles.roundButton, pressed && styles.roundButtonPressed]}><HelpCircle size={20} color={colors.purple} /></Pressable>
        </View>

        <View style={styles.hud}>
          <View style={{ flex: 1 }} onLayout={setUiLayout('heartCard')}>
            <HudItem Icon={phase === 'select' ? Heart : Zap} label={phase === 'select' ? 'LEVEL COST' : 'ENERGY'} value={phase === 'select' ? '1 HEART' : energy} tint={phase === 'select' ? colors.heart : colors.purple} danger={phase === 'move' && energy <= 3} />
          </View>
          <View style={{ flex: 1 }}>
            <HudItem Icon={Target} label={phase === 'select' ? 'SELECTED' : 'VISITED'} value={`${phase === 'select' ? identified.size : collected.size}/${level.targets.length}`} tint={phase === 'select' ? '#0891B2' : colors.gold} />
          </View>
          <View style={{ flex: 1 }} onLayout={setUiLayout('timeCard')}>
            <HudItem Icon={Clock3} label="TIME" value={timeDisplay} tint={colors.atlantic} danger={timeDanger} />
          </View>
        </View>
        {phase === 'move' ? <View style={styles.energyTrack}><View style={[styles.energyFill, { width: `${energyPercent}%` }, energy <= 3 && styles.energyDanger]} /></View> : null}

        {level1HudCoach && coach ? (
          <CoachBubble
            {...coach}
            inline
            pointer={coachStage === 5 || coachStage === 6 || coachStage === 7 ? 'up' : 'none'}
            pointerAlign={coachStage === 5 ? 'right' : coachStage === 6 ? 'left' : 'center'}
          />
        ) : null}
        {level6GridCoach && coach ? <CoachBubble {...coach} inline pointer="down" pointerAlign={coachStage === 0 ? 'left' : 'center'} /> : null}

        <View onLayout={setUiLayout('board')}>
          <TerrainBoard level={level} position={position} collected={collected} identified={identified} markerColor={markerColor} palette={tilePalette.colors} pacificColor={theme.pacific} atlanticColor={theme.atlantic} revealedContinents={visibleRevealedContinents} suggestedContinent={phase === 'select' ? firstSuggested : null} flowCelebration={flowCelebration} reduceMotion={progress.settings.reduceMotion} showMarker={phase === 'move'} swipeEnabled={!(level.id === 6 && coachStage === 2)} onCellPress={phase === 'select' ? selectContinent : undefined} onSwipe={move} onGestureActive={setBoardGestureActive} />
        </View>

        {phase === 'move' ? <View style={styles.legendRow}>
          <View style={styles.legendPill}><ArrowDown size={13} color={colors.pacific} /><Text style={styles.legendText}>downhill <Text style={styles.legendBold}>−1</Text></Text></View>
          <View style={styles.legendPill}><ArrowUp size={13} color={colors.pink} /><Text style={styles.legendText}>uphill <Text style={styles.legendBold}>−2</Text></Text></View>
        </View> : <View style={styles.selectionLegend}><View style={styles.highlightedSwatch} /><Text style={styles.selectionLegendText}>Select every valid continent in the grid.</Text></View>}

        {revealedContinents.length > 0 ? <View style={[styles.hintBanner, phase === 'select' && styles.selectionHintBanner]}><Target size={15} color={phase === 'select' ? '#4D7C0F' : colors.gold} /><Text style={[styles.hintBannerText, phase === 'select' && styles.selectionHintText]}>{phase === 'select' ? 'Lime beacon: tap this valid continent' : 'Gold beacon: next continent in the perfect route'}</Text></View> : null}

        {level1HintCoach && coach ? <CoachBubble {...coach} inline pointer="down" pointerAlign="left" /> : null}
        {level6TrailCoach && coach ? <CoachBubble {...coach} inline pointer="down" pointerAlign="right" /> : null}

        <View style={styles.hintTools}>
          <View style={{ flex: 1 }} onLayout={setUiLayout('surveyHint')}>
            <HintButton Icon={Target} title="CONTINENT SURVEY" body={isLessonHint(level.id, 'survey') ? 'Free lesson supply' : 'Reveal next continent'} count={isLessonHint(level.id, 'survey') ? '∞' : progress.surveyHints} tint={colors.gold} onPress={() => activateSurveyHint()} disabled={surveyDisabled} />
          </View>
          {phase === 'move' ? <View style={{ flex: 1 }}><HintButton Icon={Footprints} title="TRAIL STEP" body={isLessonHint(level.id, 'trail') ? 'Free lesson supply' : 'Move one perfect tile'} count={isLessonHint(level.id, 'trail') ? '∞' : progress.trailHints} tint={colors.purple} onPress={() => activateTrailHint()} /></View> : null}
        </View>

        {level6ArrowCoach && coach ? <CoachBubble {...coach} inline pointer="down" /> : null}

        {phase === 'move' ? <View style={styles.controls}>
          <View style={styles.controlLabel}><Text style={styles.controlLabelText}>MOVE</Text></View>
          <View style={styles.dpad}>
            <DirectionButton direction="up" onPress={move} />
            <View style={styles.dpadRow}><DirectionButton direction="left" onPress={move} /><View style={styles.dpadCenter} /><DirectionButton direction="right" onPress={move} /></View>
            <DirectionButton direction="down" onPress={move} />
          </View>
          <View style={styles.swipeCopy}><Text style={styles.swipeTitle}>SWIPE</Text><Text style={styles.swipeBody}>or use arrows</Text></View>
        </View> : null}
        
        {floatingCoach && coach ? <CoachBubble {...coach} target={bubbleTarget} position={bubblePos} /> : null}
      </ScrollView>

      <TutorialModal visible={tutorialVisible} levelId={level.id} onClose={closeTutorial} onOpenHowToPlay={openHowToPlay} />
      <TutorialModal visible={helpVisible} levelId={level.id} onClose={() => setHelpVisible(false)} onOpenHowToPlay={openHowToPlay} />
      <NoticeModal visible={level6IntroVisible} eyebrow="TUTORIAL SETUP" title="Highlighted continents" body="Every valid continent is already highlighted in this lesson. Use your marker to visit them all while saving energy." icon={<Target size={29} color="#0891B2" />} iconBackground="#CFFAFE" primary={{ label: 'MEET THE MARKER', onPress: () => setLevel6IntroVisible(false) }} onRequestClose={() => setLevel6IntroVisible(false)} />
      <NoticeModal visible={notice === 'exit'} eyebrow="EXPEDITION IN PROGRESS" title="Leave this level?" body="The heart used to start this level will not be returned. You will not lose another heart by leaving." icon={<Heart size={29} color={colors.heart} fill={colors.heart} />} iconBackground="#FFE4E6" primary={{ label: 'KEEP PLAYING', onPress: () => setNotice(null) }} secondary={{ label: 'GO TO MENU', onPress: leaveForMenu }} onRequestClose={() => setNotice(null)} />
      <NoticeModal visible={notice === 'wrong-path'} eyebrow="TRAIL STEP SAVED" title="Restart to use this hint" body="You have already left the perfect route. Restart the level and use Trail Step before making a different move. Your hint was not deducted." icon={<Footprints size={28} color={colors.purple} />} iconBackground="#EDE9FE" primary={{ label: 'GOT IT', onPress: () => setNotice(null) }} onRequestClose={() => setNotice(null)} />
      <NoticeModal visible={hintOffer !== null} eyebrow="HINT SUPPLY" title={`${hintOffer ? hintProducts[hintOffer].name : 'Hint'} is empty`} body={hintOffer ? `Watch one rewarded ad to use one ${hintProducts[hintOffer].shortName} immediately, or get one in Supplies for 1 diamond.` : ''} icon={hintOffer === 'trail' ? <Footprints size={28} color={colors.purple} /> : <Target size={28} color={colors.gold} />} iconBackground={hintOffer === 'trail' ? '#EDE9FE' : '#FEF3C7'} primary={{ label: 'WATCH 1 AD · USE HINT', onPress: () => { if (hintOffer) watchHintAd(hintOffer); } }} secondary={{ label: 'OPEN SUPPLIES', onPress: () => { setHintOffer(null); router.push('/shop'); } }} onRequestClose={() => setHintOffer(null)} />
      <ResultModal status={status} level={level.id} reward={level.rewardCoins} hearts={progress.hearts} onWatchHeartAd={heartAd.showAd} onRestart={restart} onMap={() => router.replace('/levels')} onNext={nextLevel} />
    </View>
  );
}

function HintButton({ Icon, title, body, count, tint, onPress, disabled }: { Icon: typeof Target; title: string; body: string; count: number | string; tint: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable disabled={disabled} accessibilityRole="button" accessibilityLabel={`${title}, ${count} available`} onPress={onPress} style={({ pressed }) => [styles.hintTool, pressed && styles.pressed, disabled && { opacity: 0.5 }]}>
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
          <Text style={styles.resultTitle}>{won ? (level <= 5 ? 'Continents identified!' : level === 50 ? 'Two oceans mastered.' : 'Perfect crossing!') : status === 'time' ? 'Time ran out.' : 'Energy drained.'}</Text>
          <Text style={styles.resultBody}>{won ? `Level ${level} complete · +${reward} expedition coins` : status === 'time' ? 'Try again and use a Continent Survey if one tile keeps you searching.' : 'Try again from the Pacific corner. Every unnecessary step spends energy you need later.'}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={offerAd ? 'Watch ad for one heart' : won ? (level === 50 ? 'View map' : 'Next level') : 'Restart level'} onPress={offerAd ? onWatchHeartAd : won ? onNext : onRestart} style={({ pressed }) => [styles.primaryResult, offerAd && styles.heartAdButton, pressed && styles.pressed]}>
            {offerAd ? <Play size={17} color={colors.white} fill={colors.white} /> : won ? <ArrowRight size={17} color={colors.white} /> : <RotateCcw size={17} color={colors.white} />}
            <Text style={styles.primaryResultText}>{offerAd ? 'WATCH AD TO GET A HEART' : won ? (level === 50 ? 'VIEW MAP' : 'NEXT LEVEL · 1 HEART') : 'RESTART · 1 HEART'}</Text>
          </Pressable>
          {offerAd ? <Text style={styles.adHelp}>Or wait for the 10-minute heart refill.</Text> : null}
          <Pressable accessibilityRole="button" accessibilityLabel="Return to map" onPress={onMap} style={({ pressed }) => [styles.secondaryResult, pressed && styles.pressed]}><Text style={styles.secondaryResultText}>RETURN TO MAP</Text></Pressable>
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
  roundButtonPressed: { backgroundColor: '#EDE9FE', borderColor: '#C4B5FD', transform: [{ scale: 0.92 }] },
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
  selectionLegend: { minHeight: 31, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  highlightedSwatch: { width: 14, height: 14, borderRadius: 5, borderWidth: 3, borderColor: '#22D3EE', backgroundColor: '#164E63' },
  selectionLegendText: { color: colors.muted, fontFamily: fonts.medium, fontSize: 9 },
  hintBanner: { alignSelf: 'center', minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 13, borderRadius: 17, backgroundColor: '#FFFBEB' },
  hintBannerText: { color: '#B45309', fontFamily: fonts.bold, fontSize: 9, letterSpacing: 0.5 },
  selectionHintBanner: { backgroundColor: '#ECFCCB' },
  selectionHintText: { color: '#3F6212' },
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
