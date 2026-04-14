// components/shared/InnerTabBar.tsx
import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useThemeStore } from '../../store/theme.store';
import { Typography, Spacing, Radius } from '../../constants/design-tokens';

interface Tab { key: string; label: string; icon?: string; }
interface InnerTabBarProps { tabs: Tab[]; activeKey: string; onChange: (key: string) => void; }

export const InnerTabBar: React.FC<InnerTabBarProps> = ({ tabs, activeKey, onChange }) => {
  const { colors } = useThemeStore();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.container, { flexDirection: 'row' }]}
    >
      {tabs.map((tab) => {
        const isActive = tab.key === activeKey;
        return (
          <TouchableOpacity
            key={tab.key}
            onPress={() => onChange(tab.key)}
            style={[styles.tab, {
              backgroundColor: isActive ? colors.primary : colors.bgSurface,
              borderColor:     isActive ? colors.primary : colors.border,
            }]}
            activeOpacity={0.75}
          >
            {tab.icon ? <Text style={styles.icon}>{tab.icon}</Text> : null}
            <Text style={[styles.label, {
              color:      isActive ? '#FFF' : colors.textSecondary,
              fontFamily: Typography.fontFamily.arabic,
            }]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing[5],
    paddingVertical:   Spacing[3],
    gap: Spacing[2],
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing[4],
    height: 38,
    borderRadius: Radius.full,
    borderWidth: 1.5,
  },
  icon:  { fontSize: 14 },
  label: { fontSize: Typography.fontSize.sm, fontWeight: '600' },
});
