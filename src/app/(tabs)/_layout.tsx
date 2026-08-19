import { Clock3, Compass, House, Settings2, ShoppingBag } from 'lucide-react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts } from '@/theme';

const icons = { index: House, levels: Compass, 'time-trial': Clock3, shop: ShoppingBag, settings: Settings2 };

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      detachInactiveScreens
      screenOptions={({ route }) => {
        const Icon = icons[route.name as keyof typeof icons] ?? House;
        return {
          headerShown: false,
          animation: 'fade',
          lazy: true,
          freezeOnBlur: true,
          sceneStyle: { backgroundColor: colors.background },
          tabBarActiveTintColor: colors.purple,
          tabBarInactiveTintColor: '#8B93A1',
          tabBarLabelStyle: { fontFamily: fonts.semiBold, fontSize: 9, paddingTop: 1 },
          tabBarIcon: ({ color, focused }) => <Icon size={focused ? 21 : 19} color={color} strokeWidth={focused ? 2.5 : 2} />,
          tabBarStyle: {
            position: 'absolute',
            left: 18,
            right: 18,
            bottom: Math.max(insets.bottom, 12),
            height: 72,
            paddingTop: 9,
            paddingBottom: 8,
            borderTopWidth: 0,
            borderRadius: 27,
            backgroundColor: 'rgba(255,255,255,0.96)',
            boxShadow: '0 14px 34px rgba(31,41,55,0.17)',
          },
        };
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="levels" options={{ title: 'Levels' }} />
      <Tabs.Screen name="time-trial" options={{ title: 'Trial' }} />
      <Tabs.Screen name="shop" options={{ title: 'Supplies' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}
