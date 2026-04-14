// components/ui/Card.tsx
import React, { useCallback } from 'react';
import { ViewStyle, StyleSheet, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { TouchableOpacity } from 'react-native';
import { useThemeStore } from '../../store/theme.store';
import { Radius, Spacing, Duration } from '../../constants/design-tokens';

interface CardProps {
  children:  React.ReactNode;
  onPress?:  () => void;
  style?:    ViewStyle;
  variant?:  'default' | 'surface' | 'gradient-border' | 'glass';
  padding?:  number;
  glow?:     boolean;
}

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export const Card: React.FC<CardProps> = ({
  children,
  onPress,
  style,
  variant = 'default',
  padding = Spacing[5],
  glow    = false,
}) => {
  const { colors } = useThemeStore();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = useCallback(() => {
    if (!onPress) return;
    scale.value = withTiming(0.98, { duration: Duration.fast });
  }, [onPress]);

  const handlePressOut = useCallback(() => {
    if (!onPress) return;
    scale.value = withTiming(1, { duration: Duration.fast });
  }, [onPress]);

  const bg =
    variant === 'surface' ? colors.bgSurface
    : variant === 'glass' ? colors.bgGlass
    : colors.bgCard;

  const cardStyle: ViewStyle = {
    backgroundColor: bg,
    borderRadius:    Radius.xl,
    padding,
    borderWidth:     1,
    borderColor:     variant === 'gradient-border' ? colors.primary + '88' : colors.border,
    shadowColor:     glow ? colors.primary : colors.primary,
    shadowOffset:    { width: 0, height: glow ? 0 : 4 },
    shadowOpacity:   glow ? 0.35 : 0.10,
    shadowRadius:    glow ? 16 : 12,
    elevation:       glow ? 10 : 4,
  };

  if (!onPress) {
    return (
      <Animated.View style={[cardStyle, style]}>
        {children}
      </Animated.View>
    );
  }

  return (
    <AnimatedTouchable
      style={[cardStyle, animStyle, style]}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      activeOpacity={0.85}
    >
      {children}
    </AnimatedTouchable>
  );
};
