// app/health/index.tsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, StatusBar, Alert,
} from 'react-native';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, withSequence,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useThemeStore } from '../../store/theme.store';
import { useAuthStore } from '../../store/auth.store';
import { authFetch } from '../../lib/firebase';
import { useHealthStore } from '../../store/health.store';
import { Typography, Spacing, Radius } from '../../constants/design-tokens';
import { Card } from '../../components/ui/Card';
import { Header } from '../../components/shared/Header';
import { InnerTabBar } from '../../components/shared/InnerTabBar';
import { ProgressBar } from '../../components/ui/ProgressBar';

// ── Water Tab ─────────────────────────────────────────────────────────────────
const WaterTab: React.FC = () => {
  const { colors } = useThemeStore();
  const { waterCups, waterGoal, waterLog, addWater, removeWater } = useHealthStore();
  const pct = Math.round((waterCups / waterGoal) * 100);

  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const handleAdd = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    scale.value = withSequence(withTiming(1.15, { duration: 150 }), withTiming(1, { duration: 150 }));
    addWater();
  };

  return (
    <View style={styles.tabContent}>
      {/* Big Counter */}
      <Card style={styles.waterCard}>
        <Animated.Text style={[styles.waterMain, { color: colors.primary, fontFamily: Typography.fontFamily.arabic }, animStyle]}>
          💧 {waterCups} / {waterGoal}
        </Animated.Text>
        <Text style={[styles.waterSub, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
          أكواب
        </Text>
        <ProgressBar value={pct} height={12} style={{ marginVertical: Spacing[4] }} />
        <Text style={[styles.waterPct, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>
          {pct}% من الهدف اليومي
        </Text>

        <View style={styles.waterButtons}>
          <TouchableOpacity
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); removeWater(); }}
            style={[styles.waterBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
          >
            <Text style={{ color: colors.textPrimary, fontSize: 22, fontWeight: '700' }}>−</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleAdd}
            style={[styles.waterMainBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={{ color: '#FFF', fontSize: Typography.fontSize.md, fontFamily: Typography.fontFamily.arabic, fontWeight: '700' }}>
              + كوب
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => Alert.alert('قريباً', 'إعداد الهدف اليومي')}
            style={[styles.waterBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
          >
            <Text style={{ color: colors.textPrimary, fontSize: 18 }}>🎯</Text>
          </TouchableOpacity>
        </View>
      </Card>

      {/* Log */}
      <Text style={[styles.subHeader, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
        سجل اليوم
      </Text>
      <View style={styles.waterLog}>
        {waterLog.map((entry, i) => (
          <View key={i} style={[styles.waterLogItem, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <Text style={[styles.waterLogTime, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
              {entry.time}
            </Text>
            <Text style={{ fontSize: 18 }}>💧</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

// ── Exercise Tab ──────────────────────────────────────────────────────────────
const ExerciseTab: React.FC = () => {
  const { colors } = useThemeStore();
  const { exercises, weeklyExerciseDays, toggleExercise } = useHealthStore();
  const completed = exercises.filter((e) => e.completed).length;
  const totalDuration = exercises.filter((e) => e.completed).reduce((s, e) => s + e.duration, 0);

  const dayNames = ['أحد', 'اثن', 'ثلا', 'أرب', 'خمس', 'جمع', 'سبت'];

  return (
    <View style={styles.tabContent}>
      {/* Weekly Progress */}
      <Card style={{ marginBottom: Spacing[4] }}>
        <Text style={[styles.subHeader, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic, marginBottom: Spacing[3] }]}>
          الأسبوع الحالي
        </Text>
        <View style={styles.weekRow}>
          {weeklyExerciseDays.map((done, i) => (
            <View key={i} style={styles.dayItem}>
              <View style={[styles.dayDot, { backgroundColor: done ? colors.success : colors.bgSurface, borderColor: done ? colors.success : colors.border }]}>
                {done ? <Text style={{ color: '#FFF', fontSize: 12 }}>✓</Text> : null}
              </View>
              <Text style={[styles.dayName, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
                {dayNames[i]}
              </Text>
            </View>
          ))}
        </View>
        <Text style={[styles.weekStat, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>
          {weeklyExerciseDays.filter(Boolean).length}/7 أيام  •  {totalDuration} دقيقة اليوم
        </Text>
      </Card>

      {/* Routine */}
      <View style={styles.routineHeader}>
        <TouchableOpacity style={[styles.startBtn, { backgroundColor: colors.primary }]}>
          <Text style={{ color: '#FFF', fontFamily: Typography.fontFamily.arabic, fontWeight: '700', fontSize: Typography.fontSize.sm }}>
            ▶ البدء
          </Text>
        </TouchableOpacity>
        <Text style={[styles.subHeader, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
          روتين اليوم
        </Text>
      </View>

      {exercises.map((ex) => (
        <TouchableOpacity
          key={ex.id}
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); toggleExercise(ex.id); }}
          style={[styles.exerciseItem, { backgroundColor: colors.bgCard, borderColor: ex.completed ? colors.success : colors.border }]}
          activeOpacity={0.85}
        >
          <View style={[styles.exCheck, { backgroundColor: ex.completed ? colors.success : 'transparent', borderColor: ex.completed ? colors.success : colors.border }]}>
            {ex.completed ? <Text style={{ color: '#FFF', fontSize: 12 }}>✓</Text> : null}
          </View>
          <View style={styles.exBody}>
            <Text style={[styles.exTitle, { color: ex.completed ? colors.textMuted : colors.textPrimary, fontFamily: Typography.fontFamily.arabic, textDecorationLine: ex.completed ? 'line-through' : 'none' }]}>
              {ex.icon} {ex.name}
            </Text>
            <Text style={[styles.exDuration, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
              ⏱ {ex.duration} دقيقة
            </Text>
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );
};

// ── Nutrition Tab ─────────────────────────────────────────────────────────────
const NutritionTab: React.FC = () => {
  const { colors } = useThemeStore();
  const { nutrition } = useHealthStore();
  const totalCalories = nutrition.reduce((s, n) => s + n.calories, 0);
  const calorieGoal = 2000;

  const mealIcons: Record<string, string> = {
    breakfast: '☀️', lunch: '🌤️', dinner: '🌙', snack: '🍎',
  };
  const mealLabels: Record<string, string> = {
    breakfast: 'الإفطار', lunch: 'الغداء', dinner: 'العشاء', snack: 'وجبة خفيفة',
  };

  return (
    <View style={styles.tabContent}>
      <Card style={{ marginBottom: Spacing[4] }}>
        <Text style={[styles.subHeader, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic, marginBottom: Spacing[2] }]}>
          السعرات الحرارية
        </Text>
        <Text style={[styles.calorieNum, { color: colors.primary, fontFamily: Typography.fontFamily.arabic }]}>
          {totalCalories} / {calorieGoal} سعر
        </Text>
        <ProgressBar value={Math.round((totalCalories / calorieGoal) * 100)} height={8} style={{ marginTop: Spacing[3] }} />
      </Card>

      {nutrition.map((entry) => (
        <View key={entry.id} style={[styles.nutritionItem, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={[styles.nutritionCal, { color: colors.primary, fontFamily: Typography.fontFamily.arabic }]}>
            {entry.calories}
          </Text>
          <View style={styles.nutritionBody}>
            <Text style={[styles.nutritionTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
              {entry.title}
            </Text>
            <Text style={[styles.nutritionMeal, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
              {mealIcons[entry.meal]} {mealLabels[entry.meal]}  •  {entry.time}
            </Text>
          </View>
          <Text style={{ fontSize: 22 }}>{mealIcons[entry.meal]}</Text>
        </View>
      ))}
    </View>
  );
};

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function HealthScreen() {
  const { user } = useAuthStore();

  const { colors } = useThemeStore();
  const { selectedTab, setSelectedTab, setExercises, setNutrition } = useHealthStore();

  useEffect(() => {
    if (!user?.id) return;
    const load = async () => {
      try {
        const [exRes, nuRes] = await Promise.all([
          authFetch('/api/health/exercises'),
          authFetch('/api/health/nutrition'),
        ]);
        const [exData, nuData] = await Promise.all([exRes.json(), nuRes.json()]);
        if (Array.isArray(exData.data)) setExercises(exData.data);
        if (Array.isArray(nuData.data)) setNutrition(nuData.data);
      } catch {}
    };
    load();
  }, [user?.id]);

  const tabs = [
    { key: 'water',     label: 'الماء',    icon: '💧' },
    { key: 'exercise',  label: 'تمارين',   icon: '💪' },
    { key: 'nutrition', label: 'تغذية',    icon: '🥗' },
    { key: 'general',   label: 'عامة',     icon: '🏥' },
  ];

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgDeep }]}>
      <StatusBar barStyle="light-content" />
      <Header title="الصحة" />
      <InnerTabBar tabs={tabs} activeKey={selectedTab} onChange={(k) => setSelectedTab(k as any)} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        {selectedTab === 'water'     && <WaterTab />}
        {selectedTab === 'exercise'  && <ExerciseTab />}
        {selectedTab === 'nutrition' && <NutritionTab />}
        {selectedTab === 'general'   && (
          <Text style={[styles.comingSoon, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
            🏥 قريباً: تتبع الصحة العامة
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  tabContent: { paddingHorizontal: Spacing[5], paddingTop: Spacing[3] },

  waterCard: { alignItems: 'center', marginBottom: Spacing[4] },
  waterMain: { fontSize: 48, fontWeight: '800' },
  waterSub:  { fontSize: Typography.fontSize.base, marginTop: 4 },
  waterPct:  { fontSize: Typography.fontSize.sm },
  waterButtons: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], marginTop: Spacing[4] },
  waterBtn: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  waterMainBtn: { flex: 1, height: 52, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },

  subHeader: { fontSize: Typography.fontSize.md, fontWeight: '700', textAlign: 'right' },
  waterLog: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing[2], marginTop: Spacing[2] },
  waterLogItem: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: Spacing[3], paddingVertical: Spacing[2], borderRadius: Radius.lg, borderWidth: 1 },
  waterLogTime: { fontSize: Typography.fontSize.xs },

  weekRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: Spacing[3] },
  dayItem: { alignItems: 'center', gap: Spacing[1] },
  dayDot: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  dayName: { fontSize: Typography.fontSize.xs },
  weekStat: { fontSize: Typography.fontSize.sm, textAlign: 'center' },

  routineHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing[3] },
  startBtn: { paddingHorizontal: Spacing[4], paddingVertical: Spacing[2], borderRadius: Radius.full },

  exerciseItem: { flexDirection: 'row', alignItems: 'center', padding: Spacing[4], borderRadius: Radius.lg, borderWidth: 1, marginBottom: Spacing[3], gap: Spacing[3] },
  exCheck: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  exBody: { flex: 1, gap: 4 },
  exTitle: { fontSize: Typography.fontSize.base, fontWeight: '600', textAlign: 'right' },
  exDuration: { fontSize: Typography.fontSize.xs, textAlign: 'right' },

  calorieNum: { fontSize: Typography.fontSize.xl, fontWeight: '800', textAlign: 'right' },
  nutritionItem: { flexDirection: 'row', alignItems: 'center', padding: Spacing[4], borderRadius: Radius.lg, borderWidth: 1, marginBottom: Spacing[3], gap: Spacing[3] },
  nutritionBody: { flex: 1, gap: 4 },
  nutritionTitle: { fontSize: Typography.fontSize.base, fontWeight: '600', textAlign: 'right' },
  nutritionMeal: { fontSize: Typography.fontSize.xs, textAlign: 'right' },
  nutritionCal: { fontSize: Typography.fontSize.md, fontWeight: '800', minWidth: 40, textAlign: 'right' },

  comingSoon: { textAlign: 'center', fontSize: Typography.fontSize.lg, paddingVertical: 80 },
});
