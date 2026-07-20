import { StyleSheet, Text, View } from 'react-native';

import { terrainColor } from '@/game/engine';
import { getMarker, getTheme, getTilePalette } from '@/data/shop-catalog';
import { useGameState } from '@/state/game-state';
import { fonts } from '@/theme';

const terrain = [[1, 2, 4, 6], [2, 4, 7, 5], [4, 7, 9, 3], [7, 5, 3, 1]];

export function MiniTerrain() {
  const { progress } = useGameState();
  const theme = getTheme(progress.selectedTheme);
  const tilePalette = getTilePalette(progress.selectedTilePalette);
  const marker = getMarker(progress.selectedMarker);
  return (
    <View style={[styles.oceanFrame, { borderTopColor: theme.pacific, borderLeftColor: theme.pacific, borderRightColor: theme.atlantic, borderBottomColor: theme.atlantic }]}>
      <View style={styles.grid}>
        {terrain.flatMap((row, r) => row.map((height, c) => (
          <View key={`${r}-${c}`} style={[styles.cell, { backgroundColor: terrainColor(height, tilePalette.colors) }]}>
            <Text style={styles.number}>{height}</Text>
            {(r === 0 && c === 3) || (r === 2 && c === 2) ? <View style={styles.target} /> : null}
          </View>
        )))}
      </View>
      <View style={[styles.marker, { borderColor: marker.color, backgroundColor: `${marker.color}18` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  oceanFrame: {
    width: 218,
    height: 218,
    padding: 9,
    borderRadius: 28,
    borderCurve: 'continuous',
    borderTopWidth: 5,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderBottomWidth: 5,
    borderTopColor: '#38BDF8',
    borderLeftColor: '#38BDF8',
    borderRightColor: '#34D399',
    borderBottomColor: '#34D399',
    backgroundColor: 'rgba(255,255,255,0.18)',
    transform: [{ rotate: '-4deg' }],
    boxShadow: '0 24px 48px rgba(17,24,39,0.20)',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  cell: { width: 44, height: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  number: { color: '#FFFFFF', fontFamily: fonts.bold, fontSize: 17 },
  target: { position: 'absolute', inset: 4, borderWidth: 2, borderColor: '#FBBF24', borderRadius: 8 },
  marker: { position: 'absolute', width: 38, height: 38, left: 13, top: 13, borderWidth: 3, borderRadius: 11 },
});
