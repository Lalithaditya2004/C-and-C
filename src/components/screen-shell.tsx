import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/theme';
import { getTheme } from '@/data/shop-catalog';
import { useGameState } from '@/state/game-state';

import { TopographyBackground } from './topography-background';

export function ScreenShell({ children, contentStyle }: { children: ReactNode; contentStyle?: ViewStyle }) {
  const insets = useSafeAreaInsets();
  const { progress } = useGameState();
  const theme = getTheme(progress.selectedTheme);
  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <TopographyBackground pacific={theme.pacific} atlantic={theme.atlantic} primary={theme.primary} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 14, paddingBottom: insets.bottom + 112 },
          contentStyle,
        ]}
      >
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, gap: 18 },
});
