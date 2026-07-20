import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

export const TopographyBackground = memo(function TopographyBackground({ pacific = '#0EA5E9', atlantic = '#10B981', primary = '#6366F1' }: { pacific?: string; atlantic?: string; primary?: string }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[styles.ring, styles.one, { borderColor: `${primary}12` }]} />
      <View style={[styles.ring, styles.two, { borderColor: `${primary}12` }]} />
      <View style={[styles.ring, styles.three, { borderColor: `${primary}12` }]} />
      <View style={[styles.orb, styles.blue, { backgroundColor: pacific }]} />
      <View style={[styles.orb, styles.green, { backgroundColor: atlantic }]} />
    </View>
  );
});

const styles = StyleSheet.create({
  ring: { position: 'absolute', borderWidth: 1, borderColor: 'rgba(99,102,241,0.07)', borderRadius: 999 },
  one: { width: 280, height: 280, top: 110, right: -140 },
  two: { width: 390, height: 390, top: 55, right: -195 },
  three: { width: 510, height: 510, top: -5, right: -255 },
  orb: { position: 'absolute', width: 210, height: 210, borderRadius: 105, opacity: 0.08 },
  blue: { top: -120, left: -90 },
  green: { bottom: -110, right: -80 },
});
