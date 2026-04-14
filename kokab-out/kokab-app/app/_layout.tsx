// app/_layout.tsx
import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { View, ActivityIndicator, I18nManager } from 'react-native';
import {
  useFonts,
  Cairo_400Regular,
  Cairo_600SemiBold,
  Cairo_700Bold,
  Cairo_800ExtraBold,
} from '@expo-google-fonts/cairo';
import { useThemeStore } from '../store/theme.store';
import { initDB }        from '../lib/sqlite/sqlite.service';
import { OfflineBanner } from '../components/shared/OfflineBanner';

// Force RTL — يُطبَّق عند أول تشغيل بعد التثبيت
I18nManager.forceRTL(true);

export default function RootLayout() {
  const { colors, isDark } = useThemeStore();

  const [fontsLoaded] = useFonts({
    Cairo: Cairo_400Regular,
    Cairo_Regular: Cairo_400Regular,
    Cairo_SemiBold: Cairo_600SemiBold,
    Cairo_Bold: Cairo_700Bold,
    Cairo_ExtraBold: Cairo_800ExtraBold,
    NotoNaskhArabic: Cairo_400Regular,
  });

  useEffect(() => {
    try { initDB(); } catch (e) { console.warn('SQLite init failed:', e); }
  }, []);

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bgDeep, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style={isDark ? 'light' : 'dark'} backgroundColor={colors.bgDeep} />
      <OfflineBanner />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bgDeep },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="finance/index" />
        <Stack.Screen name="health/index" />
        <Stack.Screen name="goals/index" />
        <Stack.Screen name="religious/index" />
        <Stack.Screen name="capsules/index" />
        <Stack.Screen name="memories/index" />
        <Stack.Screen name="children/index" />
        <Stack.Screen name="stats/index" />
        <Stack.Screen name="notifications/index" />
        <Stack.Screen name="settings/index" />
        <Stack.Screen name="library/index" />
      </Stack>
    </GestureHandlerRootView>
  );
}
