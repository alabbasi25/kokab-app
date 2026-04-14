// components/ui/ProgressBar.tsx
import React, { useEffect } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { useThemeStore } from '../../store/theme.store';
import { Radius, Duration } from '../../constants/design-tokens';

interface ProgressBarProps {
  value: number; // 0-100
  height?: number;
  color?: string;
  style?: ViewStyle;
  animated?: boolean;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  height = 8,
  color,
  style,
  animated = true,
}) => {
  const { colors } = useThemeStore();
  const progress = useSharedValue(0);

  // Dynamic color: green → warning → error based on value
  const dynamicColor = color || (
    value >= 80 ? colors.success :
    value >= 50 ? colors.warning :
    colors.error
  );

  useEffect(() => {
    if (animated) {
      progress.value = withTiming(Math.min(100, Math.max(0, value)) / 100, {
        duration: Duration.slow,
      });
    } else {
      progress.value = Math.min(100, Math.max(0, value)) / 100;
    }
  }, [value]);

  const animStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  return (
    <View
      style={[
        styles.track,
        {
          height,
          backgroundColor: colors.bgSurface,
          borderRadius: Radius.full,
        },
        style,
      ]}
    >
      <Animated.View
        style={[
          styles.fill,
          {
            backgroundColor: dynamicColor,
            height,
            borderRadius: Radius.full,
          },
          animStyle,
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
});
