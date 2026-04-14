// app/(auth)/waiting.tsx
import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, {
  useSharedValue, useAnimatedStyle,
  withRepeat, withTiming, withSequence,
} from 'react-native-reanimated';
import { useThemeStore } from '../../store/theme.store';
import { Typography, Spacing } from '../../constants/design-tokens';
import { authFetch } from '../../lib/firebase';

export default function WaitingScreen() {
  const { colors } = useThemeStore();
  const router = useRouter();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const dot1 = useSharedValue(0.3);
  const dot2 = useSharedValue(0.3);
  const dot3 = useSharedValue(0.3);

  useEffect(() => {
    dot1.value = withRepeat(withSequence(withTiming(1, { duration: 400 }), withTiming(0.3, { duration: 400 })), -1);
    setTimeout(() => {
      dot2.value = withRepeat(withSequence(withTiming(1, { duration: 400 }), withTiming(0.3, { duration: 400 })), -1);
    }, 150);
    setTimeout(() => {
      dot3.value = withRepeat(withSequence(withTiming(1, { duration: 400 }), withTiming(0.3, { duration: 400 })), -1);
    }, 300);

    const checkConnection = async () => {
      try {
        const res = await authFetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          if (data?.user?.partnerConnected) {
            if (intervalRef.current) clearInterval(intervalRef.current);
            router.replace('/(tabs)/home');
          }
        }
      } catch {}
    };

    checkConnection();
    intervalRef.current = setInterval(checkConnection, 5000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const d1Style = useAnimatedStyle(() => ({ opacity: dot1.value }));
  const d2Style = useAnimatedStyle(() => ({ opacity: dot2.value }));
  const d3Style = useAnimatedStyle(() => ({ opacity: dot3.value }));

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgDeep }]}>
      <Text style={{ fontSize: 80 }}>⏳</Text>

      <Text style={[styles.title, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
        انتظار موافقة الشريك
      </Text>

      <View style={styles.dotsRow}>
        <Animated.View style={[styles.dot, { backgroundColor: colors.primary }, d3Style]} />
        <Animated.View style={[styles.dot, { backgroundColor: colors.primary }, d2Style]} />
        <Animated.View style={[styles.dot, { backgroundColor: colors.primary }, d1Style]} />
      </View>

      <Text style={[styles.subtitle, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
        أرسلنا الكود لشريكك/ـتك، سيتم الربط تلقائياً
      </Text>

      <TouchableOpacity
        onPress={() => router.replace('/(tabs)/home')}
        style={[styles.skipBtn, { borderColor: colors.border }]}
      >
        <Text style={[styles.skipText, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>
          استكشف التطبيق الآن →
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing[6], gap: Spacing[6] },
  title: { fontSize: Typography.fontSize.xl, fontWeight: '700', textAlign: 'center' },
  dotsRow: { flexDirection: 'row', gap: Spacing[3] },
  dot: { width: 12, height: 12, borderRadius: 6 },
  subtitle: { fontSize: Typography.fontSize.base, textAlign: 'center', lineHeight: 26 },
  skipBtn: { paddingHorizontal: Spacing[6], paddingVertical: Spacing[4], borderRadius: 99, borderWidth: 1.5, marginTop: Spacing[4] },
  skipText: { fontSize: Typography.fontSize.base, fontWeight: '600' },
});
