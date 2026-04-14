// components/ui/RadarChart.tsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Polygon, Line, Circle } from 'react-native-svg';
import { useThemeStore } from '../../store/theme.store';
import { Typography, Spacing } from '../../constants/design-tokens';

export interface RadarAxis {
  label: string;
  value: number;  // 0-100
  icon:  string;
}

interface RadarChartProps {
  axes:   RadarAxis[];
  size?:  number;
  title?: string;
}

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

function getPoint(
  cx: number, cy: number, radius: number, angleIndex: number, total: number
): { x: number; y: number } {
  const angle = toRadians((360 / total) * angleIndex - 90);
  return { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) };
}

export const RadarChart: React.FC<RadarChartProps> = ({ axes, size = 260, title }) => {
  const { colors } = useThemeStore();

  if (!axes || axes.length < 3) return null;

  const cx     = size / 2;
  const cy     = size / 2;
  const maxR   = size * 0.36;
  const n      = axes.length;
  const levels = 4;

  const outerPoints = axes.map((_, i) => getPoint(cx, cy, maxR, i, n));
  const outerStr    = outerPoints.map((p) => `${p.x},${p.y}`).join(' ');

  const dataPoints = axes.map((axis, i) => {
    const r = (Math.min(100, Math.max(0, axis.value)) / 100) * maxR;
    return getPoint(cx, cy, r, i, n);
  });
  const dataStr = dataPoints.map((p) => `${p.x},${p.y}`).join(' ');

  const gridPolygons = Array.from({ length: levels }, (_, lvl) => {
    const r   = (maxR / levels) * (lvl + 1);
    const pts = axes.map((_, i) => getPoint(cx, cy, r, i, n));
    return pts.map((p) => `${p.x},${p.y}`).join(' ');
  });

  const labelRadius = maxR + 28;
  const labelPoints = axes.map((_, i) => getPoint(cx, cy, labelRadius, i, n));

  return (
    <View style={styles.container}>
      {title && (
        <Text style={[styles.title, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
          {title}
        </Text>
      )}

      <Svg width={size} height={size}>
        {gridPolygons.map((pts, i) => (
          <Polygon key={`grid-${i}`} points={pts} fill="none"
            stroke={colors.border} strokeWidth={1} strokeOpacity={0.6} />
        ))}
        {outerPoints.map((p, i) => (
          <Line key={`axis-${i}`} x1={cx} y1={cy} x2={p.x} y2={p.y}
            stroke={colors.border} strokeWidth={1} strokeOpacity={0.5} />
        ))}
        <Polygon points={dataStr} fill={colors.primary} fillOpacity={0.18}
          stroke={colors.primary} strokeWidth={2} />
        {dataPoints.map((p, i) => (
          <Circle key={`dot-${i}`} cx={p.x} cy={p.y} r={5}
            fill={colors.primary} stroke={colors.bgCard} strokeWidth={1.5} />
        ))}
      </Svg>

      {/* تسميات المحاور */}
      <View style={[StyleSheet.absoluteFill, { width: size, height: size }]} pointerEvents="none">
        {axes.map((axis, i) => {
          const lp   = labelPoints[i];
          const boxW = 52;
          const boxH = 36;
          return (
            <View key={`label-${i}`} style={[
              styles.labelBox,
              { left: lp.x - boxW / 2, top: lp.y - boxH / 2, width: boxW, height: boxH },
            ]}>
              <Text style={{ fontSize: 13, textAlign: 'center' }}>{axis.icon}</Text>
              <Text style={[styles.labelText, {
                color: colors.textSecondary,
                fontSize: Typography.fontSize.xs,
                fontFamily: Typography.fontFamily.arabic,
              }]}>
                {axis.label}
              </Text>
            </View>
          );
        })}
      </View>

      {/* قيم المحاور */}
      <View style={styles.valuesRow}>
        {axes.map((axis) => (
          <View key={axis.label} style={styles.valueItem}>
            <Text style={{ fontSize: 14 }}>{axis.icon}</Text>
            <Text style={[styles.valueNum, { color: colors.primary, fontFamily: Typography.fontFamily.arabic }]}>
              {axis.value}%
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container:  { alignItems: 'center', gap: Spacing[3] },
  title:      { fontSize: Typography.fontSize.md, fontWeight: '700', textAlign: 'center' },
  labelBox:   { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  labelText:  { textAlign: 'center', lineHeight: 14 },
  valuesRow:  { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing[3], justifyContent: 'center' },
  valueItem:  { alignItems: 'center', minWidth: 48 },
  valueNum:   { fontSize: Typography.fontSize.sm, fontWeight: '700' },
});
