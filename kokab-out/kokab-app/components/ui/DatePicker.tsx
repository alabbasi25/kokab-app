// components/ui/DatePicker.tsx
import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Modal,
  ScrollView, Pressable,
} from 'react-native';
import { useThemeStore } from '../../store/theme.store';
import { Typography, Spacing, Radius } from '../../constants/design-tokens';

// ─── Arabic month names ───────────────────────────────────────────────────────
const AR_MONTHS = [
  'يناير','فبراير','مارس','أبريل','مايو','يونيو',
  'يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر',
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function daysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}
function pad(n: number) { return n < 10 ? `0${n}` : `${n}`; }
function toISO(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function fromISO(s: string): Date | null {
  if (!s) return null;
  const parts = s.split('-');
  if (parts.length !== 3) return null;
  const [y, m, d] = parts.map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

// ─── Column scroll picker ─────────────────────────────────────────────────────
const ITEM_H = 44;

interface ColPickerProps {
  items: string[];
  selectedIndex: number;
  onSelect: (idx: number) => void;
}

const ColPicker: React.FC<ColPickerProps> = ({ items, selectedIndex, onSelect }) => {
  const { colors } = useThemeStore();
  return (
    <ScrollView
      style={{ height: ITEM_H * 5 }}
      showsVerticalScrollIndicator={false}
      snapToInterval={ITEM_H}
      decelerationRate="fast"
      contentOffset={{ x: 0, y: selectedIndex * ITEM_H }}
      onMomentumScrollEnd={(e) => {
        const idx = Math.round(e.nativeEvent.contentOffset.y / ITEM_H);
        onSelect(Math.max(0, Math.min(idx, items.length - 1)));
      }}
    >
      {/* padding top & bottom */}
      <View style={{ height: ITEM_H * 2 }} />
      {items.map((label, i) => (
        <TouchableOpacity
          key={label}
          style={[styles.colItem, { height: ITEM_H }]}
          onPress={() => onSelect(i)}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.colText,
              {
                color: i === selectedIndex ? colors.primary : colors.textSecondary,
                fontFamily: Typography.fontFamily.arabic,
                fontWeight: i === selectedIndex ? '700' : '400',
                fontSize: i === selectedIndex
                  ? Typography.fontSize.md
                  : Typography.fontSize.base,
              },
            ]}
          >
            {label}
          </Text>
        </TouchableOpacity>
      ))}
      <View style={{ height: ITEM_H * 2 }} />
    </ScrollView>
  );
};

// ─── Main DatePicker ──────────────────────────────────────────────────────────
interface DatePickerProps {
  label:       string;
  value:       string;           // ISO: YYYY-MM-DD
  onChange:    (iso: string) => void;
  icon?:       React.ReactNode;
  minYear?:    number;
  maxYear?:    number;
  placeholder?: string;
}

export const DatePicker: React.FC<DatePickerProps> = ({
  label, value, onChange, icon, minYear, maxYear, placeholder,
}) => {
  const { colors } = useThemeStore();
  const [visible, setVisible] = useState(false);

  // parse current value or default to today
  const parsed = fromISO(value) ?? new Date();
  const MIN_Y = minYear ?? 1940;
  const MAX_Y = maxYear ?? new Date().getFullYear() + 10;

  const [selYear,  setSelYear]  = useState(parsed.getFullYear());
  const [selMonth, setSelMonth] = useState(parsed.getMonth());
  const [selDay,   setSelDay]   = useState(parsed.getDate() - 1);

  const years  = Array.from({ length: MAX_Y - MIN_Y + 1 }, (_, i) => `${MAX_Y - i}`);
  const months = AR_MONTHS;
  const days   = Array.from({ length: daysInMonth(selYear, selMonth) }, (_, i) => `${i + 1}`);

  // ── إصلاح: تقليص selDay عند تغيير الشهر أو السنة لتفادي تواريخ خاطئة ──
  const maxDayIdx = days.length - 1;
  const safeDayIdx = Math.min(selDay, maxDayIdx);

  const yearIdx  = years.indexOf(`${selYear}`);
  const monthIdx = selMonth;
  const dayIdx   = safeDayIdx;

  const handleSetMonth = useCallback((idx: number) => {
    setSelMonth(idx);
    // تصحيح اليوم فورًا إذا تجاوز عدد أيام الشهر الجديد
    const maxDay = daysInMonth(selYear, idx) - 1;
    setSelDay((prev) => Math.min(prev, maxDay));
  }, [selYear]);

  const handleSetYear = useCallback((i: number) => {
    const yr = parseInt(years[i], 10);
    setSelYear(yr);
    // تصحيح اليوم فورًا (مهم لفبراير في السنوات الكبيسة)
    const maxDay = daysInMonth(yr, selMonth) - 1;
    setSelDay((prev) => Math.min(prev, maxDay));
  }, [years, selMonth]);

  const confirmDate = useCallback(() => {
    const d = new Date(selYear, selMonth, dayIdx + 1);
    onChange(toISO(d));
    setVisible(false);
  }, [selYear, selMonth, dayIdx, onChange]);

  const displayValue = value
    ? `${parseInt(value.split('-')[2], 10)} ${AR_MONTHS[parseInt(value.split('-')[1], 10) - 1]} ${value.split('-')[0]}`
    : placeholder ?? 'اختر التاريخ';

  return (
    <>
      {/* Trigger button */}
      <View style={styles.inputWrap}>
        <Text style={[styles.labelText, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
          {label}
        </Text>
        <TouchableOpacity
          onPress={() => {
            // sync state to current value
            const p = fromISO(value) ?? new Date();
            setSelYear(p.getFullYear());
            setSelMonth(p.getMonth());
            setSelDay(p.getDate() - 1);
            setVisible(true);
          }}
          style={[
            styles.trigger,
            {
              backgroundColor: colors.bgSurface,
              borderColor: value ? colors.primary : colors.border,
            },
          ]}
          activeOpacity={0.8}
        >
          {icon && <View style={styles.triggerIcon}>{icon}</View>}
          <Text
            style={[
              styles.triggerText,
              {
                color: value ? colors.textPrimary : colors.textMuted,
                fontFamily: Typography.fontFamily.arabic,
              },
            ]}
          >
            {displayValue}
          </Text>
          <Text style={{ fontSize: 16, marginStart: 6 }}>📅</Text>
        </TouchableOpacity>
      </View>

      {/* Modal */}
      <Modal transparent animationType="slide" visible={visible} onRequestClose={() => setVisible(false)}>
        <Pressable style={styles.overlay} onPress={() => setVisible(false)}>
          <Pressable
            style={[styles.sheet, { backgroundColor: colors.bgCard }]}
            onPress={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <View style={[styles.sheetHeader, { borderBottomColor: colors.border }]}>
              <TouchableOpacity onPress={() => setVisible(false)} style={styles.cancelBtn}>
                <Text style={[styles.cancelText, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>إلغاء</Text>
              </TouchableOpacity>
              <Text style={[styles.sheetTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>{label}</Text>
              <TouchableOpacity onPress={confirmDate} style={[styles.confirmBtn, { backgroundColor: colors.primary }]}>
                <Text style={[styles.confirmText, { fontFamily: Typography.fontFamily.arabic }]}>تأكيد</Text>
              </TouchableOpacity>
            </View>

            {/* Pickers row */}
            <View style={styles.pickersRow}>
              {/* Year */}
              <View style={styles.pickerCol}>
                <Text style={[styles.colLabel, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>السنة</Text>
                <ColPicker
                  items={years}
                  selectedIndex={yearIdx < 0 ? 0 : yearIdx}
                  onSelect={handleSetYear}
                />
              </View>
              {/* Month */}
              <View style={styles.pickerCol}>
                <Text style={[styles.colLabel, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>الشهر</Text>
                <ColPicker
                  items={months}
                  selectedIndex={monthIdx}
                  onSelect={handleSetMonth}
                />
              </View>
              {/* Day */}
              <View style={styles.pickerCol}>
                <Text style={[styles.colLabel, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>اليوم</Text>
                <ColPicker
                  items={days}
                  selectedIndex={dayIdx}
                  onSelect={setSelDay}
                />
              </View>
            </View>

            {/* Selection highlight stripe */}
            <View
              pointerEvents="none"
              style={[
                styles.selectionStripe,
                { borderColor: colors.primary, backgroundColor: colors.primary + '15' },
              ]}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  inputWrap:       { gap: Spacing[2] },
  labelText:       { fontSize: Typography.fontSize.sm, fontWeight: '600', textAlign: 'right' },
  trigger:         { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], borderRadius: Radius.lg, borderWidth: 1.5, paddingHorizontal: Spacing[4], paddingVertical: Spacing[3], minHeight: 52 },
  triggerIcon:     {},
  triggerText:     { flex: 1, fontSize: Typography.fontSize.base, textAlign: 'right' },
  overlay:         { flex: 1, backgroundColor: '#00000066', justifyContent: 'flex-end' },
  sheet:           { borderTopLeftRadius: Radius.xl * 1.5, borderTopRightRadius: Radius.xl * 1.5, paddingBottom: 40 },
  sheetHeader:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing[4], borderBottomWidth: 1 },
  sheetTitle:      { fontSize: Typography.fontSize.md, fontWeight: '700' },
  cancelBtn:       { padding: Spacing[2] },
  cancelText:      { fontSize: Typography.fontSize.base },
  confirmBtn:      { paddingHorizontal: Spacing[5], paddingVertical: Spacing[2], borderRadius: Radius.lg },
  confirmText:     { color: '#FFF', fontWeight: '700', fontSize: Typography.fontSize.base },
  pickersRow:      { flexDirection: 'row', paddingHorizontal: Spacing[4], paddingTop: Spacing[3] },
  pickerCol:       { flex: 1, alignItems: 'center' },
  colLabel:        { fontSize: Typography.fontSize.xs, fontWeight: '600', marginBottom: Spacing[2] },
  colItem:         { alignItems: 'center', justifyContent: 'center' },
  colText:         { textAlign: 'center' },
  selectionStripe: { position: 'absolute', left: 16, right: 16, top: 88 + ITEM_H * 2, height: ITEM_H, borderRadius: Radius.md, borderWidth: 1.5 },
});
