import { memo, useMemo } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';

import { cellKey, findDownhillOceanPath, terrainColor } from '@/game/engine';
import type { Cell, Direction, Level } from '@/game/types';
import { colors, fonts } from '@/theme';

type TerrainBoardProps = {
  level: Level;
  position: Cell;
  collected: Set<string>;
  identified: Set<string>;
  markerColor: string;
  palette: readonly string[];
  pacificColor: string;
  atlanticColor: string;
  revealedContinents: Cell[];
  flowCelebration: { id: number; cell: Cell } | null;
  reduceMotion: boolean;
  showMarker?: boolean;
  swipeEnabled?: boolean;
  suggestedContinent?: Cell | null;
  onCellPress?: (cell: Cell) => void;
  onSwipe: (direction: Direction) => void;
  onGestureActive?: (active: boolean) => void;
};

export const TerrainBoard = memo(function TerrainBoard({ level, position, collected, identified, markerColor, palette, pacificColor, atlanticColor, revealedContinents, flowCelebration, reduceMotion, showMarker = true, swipeEnabled = true, suggestedContinent, onCellPress, onSwipe, onGestureActive }: TerrainBoardProps) {
  const { width } = useWindowDimensions();
  const boardSize = Math.min(width - 28, 410);
  const size = level.terrain.length;
  const gap = size >= 8 ? 2 : size >= 6 ? 3 : 4;
  const chrome = 22;
  const cellSize = (boardSize - chrome - (size - 1) * gap) / size;
  const targetKeys = useMemo(() => new Set(level.targets.map(cellKey)), [level.targets]);
  const activeFlow = flowCelebration;

  const flowPaths = useMemo(() => {
    if (!activeFlow) return null;
    return {
      pacific: findDownhillOceanPath(level.terrain, activeFlow.cell, 'pacific'),
      atlantic: findDownhillOceanPath(level.terrain, activeFlow.cell, 'atlantic'),
    };
  }, [activeFlow, level.terrain]);

  const flowSteps = useMemo(() => {
    const steps = new Map<string, number>();
    if (!flowPaths) return steps;
    for (const path of [flowPaths.pacific, flowPaths.atlantic]) {
      path.forEach((cell, step) => {
        const key = cellKey(cell);
        steps.set(key, Math.min(steps.get(key) ?? Number.POSITIVE_INFINITY, step));
      });
    }
    return steps;
  }, [flowPaths]);

  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => showMarker && swipeEnabled,
    onStartShouldSetPanResponderCapture: () => showMarker && swipeEnabled,
    onMoveShouldSetPanResponder: () => showMarker && swipeEnabled,
    onMoveShouldSetPanResponderCapture: () => showMarker && swipeEnabled,
    onPanResponderGrant: () => onGestureActive?.(true),
    onPanResponderTerminationRequest: () => false,
    onPanResponderRelease: (_, gesture) => {
      onGestureActive?.(false);
      if (Math.max(Math.abs(gesture.dx), Math.abs(gesture.dy)) < 22) return;
      if (Math.abs(gesture.dx) > Math.abs(gesture.dy)) onSwipe(gesture.dx > 0 ? 'right' : 'left');
      else onSwipe(gesture.dy > 0 ? 'down' : 'up');
    },
    onPanResponderTerminate: () => onGestureActive?.(false),
  }), [onGestureActive, onSwipe, showMarker, swipeEnabled]);

  return (
    <View style={styles.wrap}>
      <View style={styles.pacificLabel}><Text style={[styles.pacificText, { color: pacificColor }]}>≈ PACIFIC</Text></View>
      <View
        accessibilityLabel={`${size} by ${size} terrain grid. ${showMarker ? 'Swipe to move.' : 'Tap valid continents.'}`}
        style={[styles.board, { width: boardSize, height: boardSize, borderTopColor: pacificColor, borderLeftColor: pacificColor, borderRightColor: atlanticColor, borderBottomColor: atlanticColor }]}
        {...panResponder.panHandlers}
      >
        <View style={[styles.grid, { gap }]}>
          {level.terrain.flatMap((row, r) => row.map((height, c) => {
            const key = `${r},${c}`;
            const found = targetKeys.has(key) && collected.has(key);
            const selected = targetKeys.has(key) && identified.has(key);
            const revealed = revealedContinents.some((target) => target.r === r && target.c === c) && !found;
            const suggested = suggestedContinent?.r === r && suggestedContinent.c === c;
            const hasMarker = showMarker && position.r === r && position.c === c;
            const isStartingMarker = hasMarker && r === 0 && c === 0;
            const flowStep = flowSteps.get(key);
            return (
              <Pressable accessibilityRole={showMarker ? undefined : 'button'} accessibilityLabel={`Row ${r + 1}, column ${c + 1}, height ${height}`} onPress={() => onCellPress?.({ r, c })} disabled={!onCellPress} key={key} style={({ pressed }) => [styles.cell, { width: cellSize, height: cellSize, borderRadius: Math.max(5, cellSize * 0.2), backgroundColor: terrainColor(height, palette) }, pressed && styles.cellPressed]}>
                <Text style={[styles.height, { fontSize: Math.max(11, Math.min(22, cellSize * 0.43)) }]}>{height}</Text>
                {selected && !found ? <View pointerEvents="none" style={[styles.identified, { borderRadius: Math.max(4, cellSize * 0.16) }]} /> : null}
                {suggested && !selected ? <View pointerEvents="none" style={[styles.suggested, { borderRadius: Math.max(4, cellSize * 0.16) }]} /> : null}
                {found ? <View style={[styles.found, { borderRadius: Math.max(4, cellSize * 0.16) }]} /> : null}
                {revealed ? <View style={styles.revealed}><View style={styles.revealDot} /></View> : null}
                {flowStep !== undefined ? <TileFlowGlow key={`flow-${activeFlow?.id}-${key}`} step={flowStep} reduceMotion={reduceMotion} borderRadius={Math.max(5, cellSize * 0.2)} /> : null}
                {isStartingMarker ? <View pointerEvents="none" style={[styles.player, { borderRadius: Math.max(5, cellSize * 0.18), borderColor: markerColor }]} /> : null}
                {hasMarker && !isStartingMarker ? <Animated.View key={`${position.r}-${position.c}`} entering={reduceMotion ? ZoomIn.duration(60) : ZoomIn.duration(135).damping(15)} pointerEvents="none" style={[styles.player, { borderRadius: Math.max(5, cellSize * 0.18), borderColor: markerColor }]} /> : null}
              </Pressable>
            );
          }))}
        </View>
      </View>
      <View style={styles.atlanticLabel}><Text style={[styles.atlanticText, { color: atlanticColor }]}>ATLANTIC ≈</Text></View>
    </View>
  );
});

function TileFlowGlow({ step, reduceMotion, borderRadius }: { step: number; reduceMotion: boolean; borderRadius: number }) {
  return (
    <Animated.View
      pointerEvents="none"
      entering={FadeIn.duration(reduceMotion ? 70 : 120).delay(reduceMotion ? step * 18 : step * 72)}
      exiting={FadeOut.duration(reduceMotion ? 70 : 220)}
      style={[styles.tileFlowGlow, { borderRadius }]}
    />
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  board: { padding: 6, borderWidth: 4, borderTopColor: colors.pacific, borderLeftColor: colors.pacific, borderRightColor: colors.atlantic, borderBottomColor: colors.atlantic, borderRadius: 25, borderCurve: 'continuous', backgroundColor: '#DCE2E8', boxShadow: '0 18px 38px rgba(31,41,55,0.18)' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  cellPressed: { opacity: 0.82, transform: [{ scale: 0.94 }] },
  height: { color: 'rgba(255,255,255,0.95)', fontFamily: fonts.bold, zIndex: 5 },
  found: { position: 'absolute', inset: 3, borderWidth: 2.5, borderColor: colors.gold, boxShadow: '0 0 9px rgba(245,158,11,0.8)' },
  identified: { position: 'absolute', inset: 2, zIndex: 4, borderWidth: 3, borderColor: '#22D3EE', backgroundColor: 'rgba(8,47,73,0.28)', boxShadow: '0 0 12px rgba(34,211,238,0.9)' },
  suggested: { position: 'absolute', inset: 2, zIndex: 4, borderWidth: 3, borderColor: '#A3E635', backgroundColor: 'rgba(20,83,45,0.3)', boxShadow: '0 0 14px rgba(163,230,53,0.95)' },
  revealed: { position: 'absolute', inset: 2, borderWidth: 3, borderColor: colors.gold, borderRadius: 999, backgroundColor: 'rgba(245,158,11,0.14)', alignItems: 'center', justifyContent: 'flex-start' },
  revealDot: { width: 8, height: 8, marginTop: 2, borderRadius: 4, backgroundColor: colors.gold, boxShadow: '0 0 8px rgba(245,158,11,0.9)' },
  tileFlowGlow: { position: 'absolute', inset: 1, zIndex: 4, borderWidth: 3, borderColor: '#ffffff', backgroundColor: 'rgba(180, 88, 191, 0.72)', boxShadow: '0 0 18px rgb(82, 168, 160), inset 0 0 10px rgba(255,255,255,0.9)' },
  player: { position: 'absolute', inset: 3, borderWidth: 3.5, backgroundColor: 'rgba(255,255,255,0.12)', boxShadow: '0 5px 12px rgba(17,24,39,0.28)', zIndex: 10 },
  pacificLabel: { width: '100%', paddingLeft: 6, paddingBottom: 6 },
  atlanticLabel: { width: '100%', alignItems: 'flex-end', paddingRight: 6, paddingTop: 6 },
  pacificText: { color: colors.pacific, fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.2 },
  atlanticText: { color: colors.atlantic, fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.2 },
});
