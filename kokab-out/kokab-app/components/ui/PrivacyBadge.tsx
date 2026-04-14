// components/ui/PrivacyBadge.tsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useThemeStore } from '../../store/theme.store';
import { Typography, Radius, Spacing } from '../../constants/design-tokens';
import { VisibilityMode } from '../../shared/types/privacy';

interface PrivacyBadgeProps {
  mode: VisibilityMode;
}

const BADGE_DATA: Record<VisibilityMode, { icon: string; label: string }> = {
  private: { icon: '🔒', label: 'خاص' },
  visible: { icon: '👁', label: 'مرئي' },
  shared:  { icon: '🤝', label: 'مشترك' },
};

export const PrivacyBadge: React.FC<PrivacyBadgeProps> = ({ mode }) => {
  const { colors } = useThemeStore();
  const data = BADGE_DATA[mode];

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: colors.bgSurface,
          borderColor: colors.border,
        },
      ]}
    >
      <Text style={styles.icon}>{data.icon}</Text>
      <Text style={[styles.label, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
        {data.label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing[2],
    paddingVertical: 3,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  icon: {
    fontSize: 10,
  },
  label: {
    fontSize: Typography.fontSize.xs,
    fontWeight: '600',
  },
});
