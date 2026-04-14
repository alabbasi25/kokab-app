// app/(auth)/welcome.tsx
import React, { useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, withDelay,
  withRepeat, withSequence,
} from 'react-native-reanimated';
import { useThemeStore } from '../../store/theme.store';
import { Typography, Spacing, Radius } from '../../constants/design-tokens';

// نُولّد النجوم مرة واحدة خارج المكوّن — لا تتغير عند إعادة الرندر
const STARS = Array.from({ length: 20 }, (_, i) => {
  // نستخدم قيم ثابتة مبنية على الـ index بدلاً من Math.random()
  const seed1 = ((i * 137.5) % 90);
  const seed2 = ((i * 97.3 + 13) % 90);
  const seed3 = ((i * 61.8 + 7) % 0.4) + 0.3;
  const seed4 = ((i * 43.2 + 3) % 3) + 1;
  return {
    top:     `${seed1.toFixed(1)}%`,
    left:    `${seed2.toFixed(1)}%`,
    opacity: 0.3 + (i % 5) * 0.07,
    size:    1 + (i % 3),
  };
});

export default function WelcomeScreen() {
  const { colors } = useThemeStore();
  const router = useRouter();

  const titleOpacity = useSharedValue(0);
  const titleSlide = useSharedValue(30);
  const btnOpacity = useSharedValue(0);
  const heartScale = useSharedValue(1);

  useEffect(() => {
    titleOpacity.value = withDelay(300, withTiming(1, { duration: 600 }));
    titleSlide.value = withDelay(300, withTiming(0, { duration: 600 }));
    btnOpacity.value = withDelay(800, withTiming(1, { duration: 500 }));
    heartScale.value = withRepeat(
      withSequence(withTiming(1.2, { duration: 700 }), withTiming(1, { duration: 700 })),
      -1, false
    );
  }, []);

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleSlide.value }],
  }));
  const btnStyle = useAnimatedStyle(() => ({ opacity: btnOpacity.value }));
  const heartStyle = useAnimatedStyle(() => ({ transform: [{ scale: heartScale.value }] }));

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgDeep }]}>
      {/* Stars background — ثابتة لا تتغير */}
      {STARS.map((star, i) => (
        <View key={i} style={[styles.star, {
          top:             star.top as any,
          left:            star.left as any,
          backgroundColor: colors.primary,
          opacity:         star.opacity,
          width:           star.size,
          height:          star.size,
        }]} />
      ))}

      {/* Planet */}
      <View style={[styles.planetWrap]}>
        <View style={[styles.planet, { backgroundColor: colors.primary, shadowColor: colors.primary }]}>
          <Text style={styles.planetText}>🌟</Text>
        </View>
      </View>

      {/* Title */}
      <Animated.View style={[styles.titleWrap, titleStyle]}>
        <Text style={[styles.appName, { color: colors.primary, fontFamily: Typography.fontFamily.arabic }]}>
          كـوكـب
        </Text>
        <Text style={[styles.tagline, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>
          رحلة حبكما معًا
        </Text>
        <Animated.Text style={[styles.hearts, heartStyle]}>💕</Animated.Text>
      </Animated.View>

      {/* Buttons */}
      <Animated.View style={[styles.buttons, btnStyle]}>
        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
          onPress={() => router.push('/(auth)/register')}
          activeOpacity={0.85}
        >
          <Text style={[styles.primaryBtnText, { fontFamily: Typography.fontFamily.arabic }]}>
            ابدأ رحلتك
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push('/(auth)/login')}
          style={styles.ghostBtn}
          activeOpacity={0.85}
        >
          <Text style={[styles.ghostBtnText, { color: colors.primary, fontFamily: Typography.fontFamily.arabic }]}>
            لديك حساب؟ تسجيل الدخول
          </Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing[6],
    overflow: 'hidden',
  },
  star: {
    position: 'absolute',
    borderRadius: 99,
  },
  planetWrap: {
    marginBottom: Spacing[8],
  },
  planet: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 30,
    elevation: 15,
  },
  planetText: {
    fontSize: 56,
  },
  titleWrap: {
    alignItems: 'center',
    marginBottom: Spacing[16],
    gap: Spacing[2],
  },
  appName: {
    fontSize: Typography.fontSize.display,
    fontWeight: '800',
    letterSpacing: 2,
  },
  tagline: {
    fontSize: Typography.fontSize.md,
    fontWeight: '500',
  },
  hearts: {
    fontSize: 32,
    marginTop: Spacing[4],
  },
  buttons: {
    width: '100%',
    gap: Spacing[4],
    position: 'absolute',
    bottom: 60,
    paddingHorizontal: Spacing[5],
  },
  primaryBtn: {
    height: 52,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#FFF',
    fontSize: Typography.fontSize.md,
    fontWeight: '700',
  },
  ghostBtn: {
    alignItems: 'center',
    paddingVertical: Spacing[3],
  },
  ghostBtnText: {
    fontSize: Typography.fontSize.base,
    fontWeight: '600',
  },
});
