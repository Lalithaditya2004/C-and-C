import Svg, { Circle, Line } from 'react-native-svg';
import { StyleSheet, Text, View } from 'react-native';

import { terrainColor } from '@/game/engine';
import { colors, fonts } from '@/theme';

export type TargetPathOrientation = 'top-bottom' | 'top-right' | 'left-bottom' | 'left-right';

type Point = { x: number; y: number };
type Edge = 'top' | 'left' | 'right' | 'bottom';

const CENTER: Point = { x: 98, y: 98 };
const CELL_CENTERS = [26, 62, 98, 134, 170];
const BOARD_NEAR = 4;
const BOARD_FAR = 196;
const ROUTE_RADIUS = 9;
const TARGET_RADIUS = 13;

const examples: Record<TargetPathOrientation, {
  terrain: number[][];
  pacific: { cells: [number, number][]; edge: Edge };
  atlantic: { cells: [number, number][]; edge: Edge };
}> = {
  'top-bottom': {
    terrain: [[5, 5, 4, 6, 8], [6, 6, 7, 5, 7], [4, 6, 7, 5, 3], [6, 5, 5, 4, 4], [8, 6, 3, 4, 5]],
    pacific: { cells: [[1, 2], [0, 2]], edge: 'top' },
    atlantic: { cells: [[3, 2], [4, 2]], edge: 'bottom' },
  },
  'top-right': {
    terrain: [[5, 5, 4, 6, 8], [6, 6, 7, 5, 7], [4, 6, 7, 5, 3], [6, 5, 5, 4, 4], [8, 6, 3, 4, 5]],
    pacific: { cells: [[1, 2], [0, 2]], edge: 'top' },
    atlantic: { cells: [[2, 3], [2, 4]], edge: 'right' },
  },
  'left-bottom': {
    terrain: [[5, 5, 4, 6, 8], [6, 6, 7, 5, 7], [4, 6, 7, 5, 3], [6, 5, 5, 4, 4], [8, 6, 3, 4, 5]],
    pacific: { cells: [[2, 1], [2, 0]], edge: 'left' },
    atlantic: { cells: [[3, 2], [4, 2]], edge: 'bottom' },
  },
  'left-right': {
    terrain: [[5, 5, 4, 6, 8], [6, 6, 7, 5, 7], [4, 6, 7, 5, 3], [6, 5, 5, 4, 4], [8, 6, 3, 4, 5]],
    pacific: { cells: [[2, 1], [2, 0]], edge: 'left' },
    atlantic: { cells: [[2, 3], [2, 4]], edge: 'right' },
  },
};

function cellPoint([row, column]: [number, number]): Point {
  return { x: CELL_CENTERS[column], y: CELL_CENTERS[row] };
}

function edgePoint(edge: Edge, point: Point): Point {
  if (edge === 'top') return { x: point.x, y: BOARD_NEAR };
  if (edge === 'bottom') return { x: point.x, y: BOARD_FAR };
  if (edge === 'left') return { x: BOARD_NEAR, y: point.y };
  return { x: BOARD_FAR, y: point.y };
}

function pointTowards(from: Point, to: Point, distance: number): Point {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.sqrt(dx * dx + dy * dy);
  return { x: from.x + (dx / length) * distance, y: from.y + (dy / length) * distance };
}

function Route({ cells, edge, color }: { cells: [number, number][]; edge: Edge; color: string }) {
  const points = [CENTER, ...cells.map(cellPoint)];
  const endpoint = points[points.length - 1];
  const side = edgePoint(edge, endpoint);

  return (
    <>
      {points.slice(1).map((point, index) => {
        const previous = points[index];
        const from = pointTowards(previous, point, index === 0 ? TARGET_RADIUS : ROUTE_RADIUS);
        const to = pointTowards(point, previous, ROUTE_RADIUS);
        return <Line key={`${point.x}-${point.y}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={color} strokeWidth={4} strokeLinecap="round" />;
      })}
      <Line x1={pointTowards(endpoint, side, ROUTE_RADIUS).x} y1={pointTowards(endpoint, side, ROUTE_RADIUS).y} x2={side.x} y2={side.y} stroke={color} strokeWidth={4} strokeLinecap="round" />
      {points.slice(1).map((point) => <Circle key={`circle-${point.x}-${point.y}`} cx={point.x} cy={point.y} r={ROUTE_RADIUS} fill="transparent" stroke={colors.ink} strokeWidth={2.5} />)}
    </>
  );
}

export function OceanEdgeLabels({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.stage}>
      <Text style={[styles.edgeLabel, styles.topLabel, styles.pacificLabel]}>PACIFIC</Text>
      <Text style={[styles.edgeLabel, styles.leftLabel, styles.pacificLabel]}>PACIFIC</Text>
      <Text style={[styles.edgeLabel, styles.rightLabel, styles.atlanticLabel]}>ATLANTIC</Text>
      <Text style={[styles.edgeLabel, styles.bottomLabel, styles.atlanticLabel]}>ATLANTIC</Text>
      {children}
    </View>
  );
}

export function TargetPathExample({ orientation, compact = false }: { orientation: TargetPathOrientation; compact?: boolean }) {
  const example = examples[orientation];
  return (
    <View style={[styles.wrap, compact && styles.compactWrap]}>
      <OceanEdgeLabels>
        <View style={styles.board}>
          {example.terrain.flatMap((row, r) => row.map((height, c) => (
            <View key={`${r}-${c}`} style={[styles.cell, { backgroundColor: terrainColor(height) }]}>
              <Text style={styles.number}>{height}</Text>
            </View>
          )))}
          <Svg pointerEvents="none" width={200} height={200} style={styles.paths}>
            <Route cells={example.pacific.cells} edge={example.pacific.edge} color={colors.pacific} />
            <Route cells={example.atlantic.cells} edge={example.atlantic.edge} color={colors.atlantic} />
            <Circle cx={CENTER.x} cy={CENTER.y} r={TARGET_RADIUS} fill="transparent" stroke={colors.gold} strokeWidth={4} />
          </Svg>
        </View>
      </OceanEdgeLabels>
      <View style={styles.keyRow}>
        <View style={styles.key}><View style={[styles.keyDot, { backgroundColor: colors.pacific }]} /><Text style={styles.keyText}>path to blue side</Text></View>
        <View style={styles.key}><View style={[styles.keyDot, { backgroundColor: colors.atlantic }]} /><Text style={styles.keyText}>path to green side</Text></View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 5 },
  compactWrap: { transform: [{ scale: 0.86 }] },
  stage: { width: 268, height: 244, alignItems: 'center', justifyContent: 'center' },
  board: { width: 200, height: 200, padding: 6, flexDirection: 'row', flexWrap: 'wrap', gap: 4, borderWidth: 4, borderTopColor: colors.pacific, borderLeftColor: colors.pacific, borderRightColor: colors.atlantic, borderBottomColor: colors.atlantic, borderRadius: 22, borderCurve: 'continuous', backgroundColor: '#DCE2E8', overflow: 'hidden' },
  cell: { width: 32, height: 32, borderRadius: 7, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  number: { color: colors.white, fontFamily: fonts.bold, fontSize: 12, zIndex: 5 },
  // Absolute children are laid out from the board's padded content box on native.
  // Cancel that six-pixel padding so SVG coordinates match the tile coordinates.
  paths: { position: 'absolute', left: -4, top: -3, zIndex: 4 },
  edgeLabel: { position: 'absolute', fontFamily: fonts.bold, fontSize: 7, letterSpacing: 1.1, zIndex: 8, paddingHorizontal: 5, backgroundColor: colors.background },
  pacificLabel: { color: colors.pacific },
  atlanticLabel: { color: colors.atlantic },
  topLabel: { top: 4 },
  bottomLabel: { bottom: 3 },
  leftLabel: { left: 1, top: 118, transform: [{ rotate: '-90deg' }] },
  rightLabel: { right: -5, top: 118, transform: [{ rotate: '90deg' }] },
  keyRow: { flexDirection: 'row', gap: 15 },
  key: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  keyDot: { width: 7, height: 7, borderRadius: 4 },
  keyText: { color: colors.muted, fontFamily: fonts.medium, fontSize: 8 },
});
