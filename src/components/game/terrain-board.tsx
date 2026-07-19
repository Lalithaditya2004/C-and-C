import { useMemo } from 'react';
import { PanResponder, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { cellKey, directionDelta, terrainColor } from '@/game/engine';
import type { Cell, Direction, Level } from '@/game/types';
import { colors, fonts } from '@/theme';

type TerrainBoardProps = {
  level: Level;
  position: Cell;
  collected: Set<string>;
  markerColor: string;
  hintedDirection: Direction | null;
  onSwipe: (direction: Direction) => void;
};

export function TerrainBoard({ level, position, collected, markerColor, hintedDirection, onSwipe }: TerrainBoardProps) {
  const { width } = useWindowDimensions();
  const boardSize = Math.min(width - 28, 410);
  const size = level.terrain.length;
  const gap = size >= 8 ? 2 : size >= 6 ? 3 : 4;
  const chrome = 22;
  const cellSize = (boardSize - chrome - (size - 1) * gap) / size;
  const targetKeys = useMemo(() => new Set(level.targets.map(cellKey)), [level.targets]);
  const hintCell = hintedDirection ? {
    r: position.r + directionDelta[hintedDirection].r,
    c: position.c + directionDelta[hintedDirection].c,
  } : null;

  const panResponder = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dx) > 10 || Math.abs(gesture.dy) > 10,
    onPanResponderRelease: (_, gesture) => {
      if (Math.max(Math.abs(gesture.dx), Math.abs(gesture.dy)) < 22) return;
      if (Math.abs(gesture.dx) > Math.abs(gesture.dy)) onSwipe(gesture.dx > 0 ? 'right' : 'left');
      else onSwipe(gesture.dy > 0 ? 'down' : 'up');
    },
  }), [onSwipe]);

  return (
    <View style={styles.wrap}>
      <View style={styles.pacificLabel}><Text style={styles.pacificText}>≈ PACIFIC</Text></View>
      <View
        accessibilityLabel={`${size} by ${size} terrain grid. Swipe to move.`}
        style={[styles.board, { width: boardSize, height: boardSize }]}
        {...panResponder.panHandlers}
      >
        <View style={[styles.grid, { gap }]}> 
          {level.terrain.flatMap((row, r) => row.map((height, c) => {
            const key = `${r},${c}`;
            const found = targetKeys.has(key) && collected.has(key);
            const hinted = hintCell?.r === r && hintCell.c === c;
            const hasMarker = position.r === r && position.c === c;
            return (
              <View key={key} style={[styles.cell, { width: cellSize, height: cellSize, borderRadius: Math.max(5, cellSize * 0.2), backgroundColor: terrainColor(height) }]}>
                <Text style={[styles.height, { fontSize: Math.max(11, Math.min(22, cellSize * 0.43)) }]}>{height}</Text>
                {found ? <View style={[styles.found, { borderRadius: Math.max(4, cellSize * 0.16) }]} /> : null}
                {hinted ? <View style={styles.hinted} /> : null}
                {hasMarker ? <View pointerEvents="none" style={[styles.player, { borderRadius: Math.max(5, cellSize * 0.18), borderColor: markerColor }]} /> : null}
              </View>
            );
          }))}
        </View>
      </View>
      <View style={styles.atlanticLabel}><Text style={styles.atlanticText}>ATLANTIC ≈</Text></View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  board: { padding: 6, borderWidth: 4, borderTopColor: colors.pacific, borderLeftColor: colors.pacific, borderRightColor: colors.atlantic, borderBottomColor: colors.atlantic, borderRadius: 25, borderCurve: 'continuous', backgroundColor: '#DCE2E8', boxShadow: '0 18px 38px rgba(31,41,55,0.18)' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  height: { color: 'rgba(255,255,255,0.95)', fontFamily: fonts.bold, zIndex: 2 },
  found: { position: 'absolute', inset: 3, borderWidth: 2.5, borderColor: colors.gold, boxShadow: '0 0 9px rgba(245,158,11,0.8)' },
  hinted: { position: 'absolute', inset: 2, borderWidth: 3, borderColor: colors.white, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.2)' },
  player: { position: 'absolute', inset: 3, borderWidth: 3.5, backgroundColor: 'rgba(255,255,255,0.12)', boxShadow: '0 5px 12px rgba(17,24,39,0.28)', zIndex: 10 },
  pacificLabel: { width: '100%', paddingLeft: 6, paddingBottom: 6 },
  atlanticLabel: { width: '100%', alignItems: 'flex-end', paddingRight: 6, paddingTop: 6 },
  pacificText: { color: colors.pacific, fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.2 },
  atlanticText: { color: colors.atlantic, fontFamily: fonts.bold, fontSize: 9, letterSpacing: 1.2 },
});
