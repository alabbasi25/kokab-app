// components/ui/PrivacySelector.tsx
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useThemeStore } from '../../store/theme.store';
import { Typography, Radius, Spacing } from '../../constants/design-tokens';
import { VisibilityMode } from '../../shared/types/privacy';

interface PrivacySelectorProps {
  value:    VisibilityMode;
  onChange: (mode: VisibilityMode) => void;
}

const OPTIONS: { mode: VisibilityMode; icon: string; label: string; tooltip: string }[] = [
  { mode: 'private',  icon: '🔒', label: 'خاص',   tooltip: 'أنت فقط من يرى هذا' },
  { mode: 'visible',  icon: '👁', label: 'مرئي', tooltip: 'شريكك/ـتك يرى ولا يعدّل' },
  { mode: 'shared',   icon: '🤝', label: 'مشترك', tooltip: 'تنفيذ مشترك بقواعد واضحة' },
];

export const PrivacySelector: React.FC<PrivacySelectorProps> = ({ value, onChange }) => {
  const { colors } = useThemeStore();

  return (
    <View>
      <View style={styles.row}>
        {OPTIONS.map((opt) => {
          const isActive = value === opt.mode;
          return (
            <TouchableOpacity
              key={opt.mode}
              onPress={() => onChange(opt.mode)}
              style={[
                styles.chip,
                {
                  backgroundColor: isActive ? colors.primary : colors.bgSurface,
                  borderColor:     isActive ? colors.primary : colors.border,
                },
              ]}
              activeOpacity={0.75}
            >
              <Text style={styles.icon}>{opt.icon}</Text>
              <Text
                style={[
                  styles.label,
                  {
                    color:      isActive ? '#FFF' : colors.textSecondary,
                    fontFamily: Typography.fontFamily.arabic,
                  },
                ]}
              >
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {/* Tooltip */}
      <Text
        style={[
          styles.tooltip,
          { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic },
        ]}
      >
        {OPTIONS.find((o) => o.mode === value)?.tooltip}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap:           Spacing[2],
  },
  chip: {
    flex:           1,
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'center',
    height:         40,
    borderRadius:   Radius.full,
    borderWidth:    1.5,
    gap:            Spacing[1],
    paddingHorizontal: Spacing[3],
  },
  icon: {
    fontSize: 14,
  },
  label: {
    fontSize:   Typography.fontSize.sm,
    fontWeight: '600',
  },
  tooltip: {
    fontSize:   Typography.fontSize.xs,
    textAlign:  'right',
    marginTop:  Spacing[2],
    paddingEnd: Spacing[2],
  },
});
