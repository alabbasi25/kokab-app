// components/shared/Header.tsx
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useThemeStore } from '../../store/theme.store';
import { Typography, Spacing } from '../../constants/design-tokens';

interface HeaderProps {
  title: string;
  showBack?: boolean;
  rightActions?: React.ReactNode;
  subtitle?: string;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  showBack = true,
  rightActions,
  subtitle,
}) => {
  const { colors, isDark } = useThemeStore();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, {
      backgroundColor: colors.bgDeep,
      borderBottomColor: colors.border,
      paddingTop: insets.top + Spacing[3],
    }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.bgDeep} />
      <View style={styles.row}>
        {/* Right side: back button (RTL) */}
        <View style={styles.side}>
          {showBack && (
            <TouchableOpacity
              onPress={() => router.back()}
              style={[styles.backBtn, { backgroundColor: colors.bgSurface }]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              activeOpacity={0.85}
            >
              <Ionicons name="chevron-forward" size={22} color={colors.primary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Center: title */}
        <View style={styles.center}>
          <Text style={[styles.title, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        {/* Left side: extra actions */}
        <View style={styles.side}>
          {rightActions}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingBottom: Spacing[3],
    paddingHorizontal: Spacing[5],
    borderBottomWidth: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  side: {
    flex: 1,
    minWidth: 44,
    alignItems: 'flex-start',
  },
  center: {
    flex: 3,
    alignItems: 'center',
  },
  title: {
    fontSize: Typography.fontSize.lg,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: Typography.fontSize.sm,
    marginTop: 2,
    lineHeight: 20,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
