// components/ui/Input.tsx
import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  TextInput,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInputProps,
  ViewStyle,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  interpolate,
} from 'react-native-reanimated';
import { useThemeStore } from '../../store/theme.store';
import { Typography, Radius, Spacing, Duration } from '../../constants/design-tokens';

interface InputProps extends Omit<TextInputProps, 'style'> {
  label:          string;
  error?:         string;
  icon?:          React.ReactNode;
  rightIcon?:     React.ReactNode;
  onRightPress?:  () => void;
  containerStyle?: ViewStyle;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  icon,
  rightIcon,
  onRightPress,
  containerStyle,
  value,
  onFocus,
  onBlur,
  ...rest
}) => {
  const { colors } = useThemeStore();
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const floatAnim  = useSharedValue(value ? 1 : 0);
  const borderAnim = useSharedValue(0);

  const labelAnimStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(floatAnim.value, [0, 1], [0, -26]) },
      { scale:      interpolate(floatAnim.value, [0, 1], [1, 0.82]) },
    ],
    // لا نستخدم transformOrigin (غير مدعوم في RN) — نعوّض بـ translateX
    color: floatAnim.value === 1
      ? (isFocused ? colors.primary : colors.textMuted)
      : colors.textMuted,
  }));

  const borderColor = error
    ? colors.error
    : isFocused
    ? colors.primary
    : colors.border;

  const handleFocus = useCallback(
    (e: Parameters<NonNullable<TextInputProps['onFocus']>>[0]) => {
      setIsFocused(true);
      floatAnim.value  = withTiming(1, { duration: Duration.normal });
      borderAnim.value = withTiming(1, { duration: Duration.normal });
      onFocus?.(e);
    },
    [onFocus],
  );

  const handleBlur = useCallback(
    (e: Parameters<NonNullable<TextInputProps['onBlur']>>[0]) => {
      setIsFocused(false);
      if (!value) {
        floatAnim.value = withTiming(0, { duration: Duration.normal });
      }
      borderAnim.value = withTiming(0, { duration: Duration.normal });
      onBlur?.(e);
    },
    [value, onBlur],
  );

  return (
    <View style={[styles.wrapper, containerStyle]}>
      <TouchableOpacity
        activeOpacity={1}
        onPress={() => inputRef.current?.focus()}
        style={[
          styles.container,
          {
            backgroundColor: colors.bgSurface,
            borderColor,
            borderWidth: isFocused ? 1.5 : 1,
          },
        ]}
      >
        {icon && <View style={styles.leftIcon}>{icon}</View>}

        {/* Floating label */}
        <View style={styles.labelWrap} pointerEvents="none">
          <Animated.Text
            style={[
              styles.label,
              { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic },
              labelAnimStyle,
            ]}
          >
            {label}
          </Animated.Text>
        </View>

        <TextInput
          ref={inputRef}
          style={[
            styles.input,
            {
              color:      colors.textPrimary,
              fontFamily: Typography.fontFamily.arabic,
              paddingStart: icon ? 0 : Spacing[4],
              includeFontPadding: false,
            },
          ]}
          value={value}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.primary}
          textAlign="right"
          {...rest}
        />

        {rightIcon && (
          <TouchableOpacity
            onPress={onRightPress}
            style={styles.rightIcon}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            {rightIcon}
          </TouchableOpacity>
        )}
      </TouchableOpacity>

      {error ? (
        <Text
          style={[
            styles.error,
            { color: colors.error, fontFamily: Typography.fontFamily.arabic },
          ]}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: Spacing[4],
  },
  container: {
    height:        52,
    borderRadius:  Radius.lg,
    flexDirection: 'row',
    alignItems:    'center',
    paddingEnd:    Spacing[4],
    overflow:      'hidden',
  },
  labelWrap: {
    position:      'absolute',
    top:           16,
    right:         Spacing[4],
    left:          Spacing[4],
    pointerEvents: 'none',
  },
  label: {
    fontSize:  Typography.fontSize.base,
    textAlign: 'right',
    // transformOrigin removed — not supported in React Native
  },
  input: {
    flex:       1,
    height:     '100%',
    fontSize:   Typography.fontSize.base,
    paddingTop: 14,
  },
  leftIcon: {
    paddingStart: Spacing[4],
    paddingEnd:   Spacing[2],
  },
  rightIcon: {
    paddingStart: Spacing[3],
  },
  error: {
    fontSize:  Typography.fontSize.sm,
    marginTop: Spacing[1],
    textAlign: 'right',
  },
});
