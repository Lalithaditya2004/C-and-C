import Svg, { Circle, Line } from 'react-native-svg';
import { StyleSheet, Text, View } from 'react-native';

import { terrainColor } from '@/game/engine';
import { colors, fonts } from '@/theme';

export type TargetPathOrientation = 'top-bottom' | 'top-right' | 'left-bottom' | 'left-right';

type Point = { x: number; y: number };
type Edge = 'top' | 'left' | 'right' | 'bottom';

const CENTER: Point = { x: 98, y: 98 };
const CELL_CENTERS = [38, 98, 158];
const BOARD_NEAR = 4;
const BOARD_FAR = 196;
const ROUTE_RADIUS = 12;
const TARGET_RADIUS = 16;

const examples: Record<TargetPathOrientation, {
  terrain: number[][];
  pacific: { cell: [number, number]; edge: Edge };
  atlantic: { cell: [number, number]; edge: Edge };
}> = {
  'top-bottom': {
    terrain: [[4, 3, 5], [5, 6, 4], [4, 2, 3]],
    pacific: { cell: [0, 1], edge: 'top' },
    atlantic: { cell: [2, 1], edge: 'bottom' },
  },
  'top-right': {
    terrain: [[4, 3, 5], [5, 6, 2], [4, 4, 3]],
    pacific: { cell: [0, 1], edge: 'top' },
    atlantic: { cell: [1, 2], edge: 'right' },
  },
  'left-bottom': {
    terrain: [[4, 5, 4], [3, 6, 4], [5, 2, 3]],
    pacific: { cell: [1, 0], edge: 'left' },
    atlantic: { cell: [2, 1], edge: 'bottom' },
  },
  'left-right': {
    terrain: [[4, 5, 4], [3, 6, 2], [5, 4, 3]],
    pacific: { cell: [1, 0], edge: 'left' },
    atlantic: { cell: [1, 2], edge: 'right' },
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

function Route({ point, edge, color }: { point: Point; edge: Edge; color: string }) {
  const ocean = edgePoint(edge, point);
  const routeToOcean = pointTowards(point, ocean, ROUTE_RADIUS);
  const routeToTarget = pointTowards(point, CENTER, ROUTE_RADIUS);
  const targetToRoute = pointTowards(CENTER, point, TARGET_RADIUS);

  return (
    <>
      <Line x1={ocean.x} y1={ocean.y} x2={routeToOcean.x} y2={routeToOcean.y} stroke={color} strokeWidth={5} strokeLinecap="round" />
      <Line x1={routeToTarget.x} y1={routeToTarget.y} x2={targetToRoute.x} y2={targetToRoute.y} stroke={color} strokeWidth={5} strokeLinecap="round" />
      <Circle cx={point.x} cy={point.y} r={ROUTE_RADIUS} fill="transparent" stroke={colors.ink} strokeWidth={3} />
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
  const pacificPoint = cellPoint(example.pacific.cell);
  const atlanticPoint = cellPoint(example.atlantic.cell);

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
            <Route point={pacificPoint} edge={example.pacific.edge} color={colors.pacific} />
            <Route point={atlanticPoint} edge={example.atlantic.edge} color={colors.atlantic} />
            <Circle cx={CENTER.x} cy={CENTER.y} r={TARGET_RADIUS} fill="transparent" stroke={colors.gold} strokeWidth={4} />
          </Svg>
        </View>
      </OceanEdgeLabels>
      <View style={styles.keyRow}>
        <View style={styles.key}><View style={[styles.keyDot, { backgroundColor: colors.pacific }]} /><Text style={styles.keyText}>path to Pacific</Text></View>
        <View style={styles.key}><View style={[styles.keyDot, { backgroundColor: colors.atlantic }]} /><Text style={styles.keyText}>path to Atlantic</Text></View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 5 },
  compactWrap: { transform: [{ scale: 0.86 }] },
  stage: { width: 268, height: 244, alignItems: 'center', justifyContent: 'center' },
  board: { width: 200, height: 200, padding: 6, flexDirection: 'row', flexWrap: 'wrap', gap: 4, borderWidth: 4, borderTopColor: colors.pacific, borderLeftColor: colors.pacific, borderRightColor: colors.atlantic, borderBottomColor: colors.atlantic, borderRadius: 22, borderCurve: 'continuous', backgroundColor: '#DCE2E8', overflow: 'hidden' },
  cell: { width: 56, height: 56, borderRadius: 11, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  number: { color: colors.white, fontFamily: fonts.bold, fontSize: 18, zIndex: 5 },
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
