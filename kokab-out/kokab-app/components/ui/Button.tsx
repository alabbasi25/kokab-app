// components/ui/Button.tsx
import React, { useCallback } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  View,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useThemeStore } from '../../store/theme.store';
import { Typography, Radius, Duration } from '../../constants/design-tokens';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'icon' | 'gradient';
type Size    = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label?:     string;
  onPress:    () => void;
  variant?:   Variant;
  size?:      Size;
  loading?:   boolean;
  disabled?:  boolean;
  icon?:      React.ReactNode;
  style?:     ViewStyle;
  textStyle?: TextStyle;
  haptic?:    boolean;
}

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export const Button: React.FC<ButtonProps> = ({
  label,
  onPress,
  variant  = 'primary',
  size     = 'md',
  loading  = false,
  disabled = false,
  icon,
  style,
  textStyle,
  haptic = true,
}) => {
  const { colors } = useThemeStore();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = useCallback(() => {
    scale.value = withTiming(0.96, { duration: Duration.fast });
  }, []);

  const handlePressOut = useCallback(() => {
    scale.value = withTiming(1, { duration: Duration.fast });
  }, []);

  const handlePress = useCallback(() => {
    if (disabled || loading) return;
    if (haptic) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  }, [disabled, loading, haptic, onPress]);

  const isGradient = variant === 'gradient';

  const containerStyle: ViewStyle = {
    ...styles.base,
    ...sizeStyles(size),
    ...(variant === 'primary'   && { backgroundColor: colors.primary }),
    ...(isGradient && {
      backgroundColor: colors.primary,
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.45,
      shadowRadius: 12,
      elevation: 8,
    }),
    ...(variant === 'secondary' && {
      backgroundColor: 'transparent',
      borderWidth: 1.5,
      borderColor: colors.primary,
    }),
    ...(variant === 'ghost'  && { backgroundColor: 'transparent' }),
    ...(variant === 'danger' && { backgroundColor: colors.error }),
    ...(variant === 'icon'   && {
      width: 44, height: 44, padding: 0,
      borderRadius: Radius.full,
      backgroundColor: colors.bgSurface,
    }),
    ...(disabled && { opacity: 0.38 }),
  };

  const labelStyle: TextStyle = {
    ...styles.label,
    fontSize: size === 'sm' ? Typography.fontSize.sm : Typography.fontSize.md,
    color:
      variant === 'primary' || variant === 'danger' || isGradient
        ? '#FFFFFF'
        : variant === 'ghost' || variant === 'secondary'
        ? colors.primary
        : colors.textPrimary,
    ...textStyle,
  };

  return (
    <AnimatedTouchable
      style={[containerStyle, animatedStyle, style]}
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      activeOpacity={0.85}
      disabled={disabled || loading}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === 'primary' || isGradient ? '#FFF' : colors.primary}
          size="small"
        />
      ) : (
        <View style={styles.content}>
          {icon && <View style={label ? styles.iconGap : undefined}>{icon}</View>}
          {label && <Text style={labelStyle}>{label}</Text>}
        </View>
      )}
    </AnimatedTouchable>
  );
};

// ── FAB ────────────────────────────────────────────────────────────────────────
interface FABProps {
  icon:    React.ReactNode;
  onPress: () => void;
  style?:  ViewStyle;
}

export const FAB: React.FC<FABProps> = ({ icon, onPress, style }) => {
  const { colors } = useThemeStore();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedTouchable
      style={[
        {
          width: 60, height: 60,
          borderRadius: Radius.full,
          backgroundColor: colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: colors.primary,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.55,
          shadowRadius: 20,
          elevation: 16,
        },
        animStyle,
        style,
      ]}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        onPress();
      }}
      onPressIn={() => { scale.value = withTiming(0.92, { duration: Duration.fast }); }}
      onPressOut={() => { scale.value = withTiming(1, { duration: Duration.fast }); }}
      activeOpacity={0.85}
    >
      {icon}
    </AnimatedTouchable>
  );
};

// ── Helpers ────────────────────────────────────────────────────────────────────
function sizeStyles(size: Size): ViewStyle {
  if (size === 'sm') return { height: 40, paddingHorizontal: 16 };
  if (size === 'lg') return { height: 56, paddingHorizontal: 28 };
  return { height: 52, paddingHorizontal: 24 };
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.full,
    alignItems:   'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: Typography.fontFamily.arabic,
    fontWeight: Typography.fontWeight.bold,
    textAlign:  'center',
    includeFontPadding: false,
  },
  content: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'center',
  },
  iconGap: {
    marginEnd: 8,
  },
});
