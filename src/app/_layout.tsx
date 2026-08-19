import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
  useFonts,
} from '@expo-google-fonts/space-grotesk';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { GameStateProvider } from '@/state/game-state';
import { colors } from '@/theme';
import { initializeMobileAds } from '../ads/initialize-mobile-ads';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded] = useFonts({
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
  });

  useEffect(() => {
    if (loaded) void SplashScreen.hideAsync();
  }, [loaded]);

  useEffect(() => {
    void initializeMobileAds();
  }, []);

  if (!loaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <GameStateProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background }, animation: 'fade' }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="game/[level]" options={{ gestureEnabled: false, animation: 'fade' }} />
          <Stack.Screen name="time-trial-play" options={{ gestureEnabled: false, animation: 'fade' }} />
          <Stack.Screen name="how-to-play" options={{ headerShown: true, title: 'How to Play', headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false, contentStyle: { backgroundColor: colors.background } }} />
        </Stack>
      </GameStateProvider>
    </GestureHandlerRootView>
  );
}
