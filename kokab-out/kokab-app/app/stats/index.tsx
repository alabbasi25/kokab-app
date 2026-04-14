// app/stats/index.tsx
import React, { useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { useThemeStore }    from '../../store/theme.store';
import { authFetch }             from '../../lib/firebase';
import { useAuthStore }     from '../../store/auth.store';
import { useTasksStore }    from '../../store/tasks.store';
import { useGoalsStore }    from '../../store/goals.store';
import { useFinanceStore }  from '../../store/finance.store';
import { useHealthStore }   from '../../store/health.store';
import { useMemoriesStore } from '../../store/memories.store';
import { useLibraryStore }  from '../../store/library.store';
import { useChildrenStore } from '../../store/children.store';
import { useMaritalStore }  from '../../store/marital.store';
import { useStatsStore }    from '../../store/stats.store';
import { Typography, Spacing, Radius } from '../../constants/design-tokens';
import { Header }           from '../../components/shared/Header';
import { Card }             from '../../components/ui/Card';
import { ProgressBar }      from '../../components/ui/ProgressBar';
import { RadarChart }      from '../../components/ui/RadarChart';
import type { RadarAxis }  from '../../components/ui/RadarChart';

// ── Stat Tile ─────────────────────────────────────────────────────────────────
const StatTile: React.FC<{
  icon:  string;
  label: string;
  value: string | number;
  color: string;
}> = ({ icon, label, value, color }) => {
  const { colors } = useThemeStore();
  return (
    <View style={[styles.tile, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
      <Text style={{ fontSize: 28 }}>{icon}</Text>
      <Text style={[styles.tileValue, { color, fontFamily: Typography.fontFamily.arabic }]}>
        {value}
      </Text>
      <Text style={[styles.tileLabel, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>
        {label}
      </Text>
    </View>
  );
};

// ── XP Level Bar ──────────────────────────────────────────────────────────────
const XPLevelBar: React.FC = () => {
  const { colors }      = useThemeStore();
  const { coupleStats } = useStatsStore();
  const level    = coupleStats?.level ?? 1;
  const xp       = coupleStats?.xp ?? 0;
  const xpNext   = coupleStats?.xpToNextLevel ?? 100;
  const pct      = Math.min(100, Math.round((xp / xpNext) * 100));
  const STARS    = ['مبتدئ ⭐', 'مواظب ⭐⭐', 'ملتزم ⭐⭐⭐', 'نجم ⭐⭐⭐⭐', 'أسطورة ⭐⭐⭐⭐⭐'];

  return (
    <Card style={{ marginHorizontal: Spacing[5] }}>
      <View style={styles.levelRow}>
        <View>
          <Text style={[styles.levelTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
            {STARS[Math.min(level - 1, 4)]}
          </Text>
          <Text style={[styles.levelSub, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
            {xp} / {xpNext} XP
          </Text>
        </View>
        <Text style={[styles.levelBadge, { color: colors.primary, fontFamily: Typography.fontFamily.arabic }]}>
          {level}
        </Text>
      </View>
      <ProgressBar value={pct} color={colors.gold} />
    </Card>
  );
};

// ── Weekly Activity Chart ─────────────────────────────────────────────────────
const WeeklyActivityChart: React.FC = () => {
  const { colors }         = useThemeStore();
  const { weeklyActivity } = useStatsStore();
  const maxTasks = Math.max(...weeklyActivity.map((w) => w.tasks), 1);

  return (
    <Card style={{ marginHorizontal: Spacing[5] }}>
      <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
        📅 النشاط الأسبوعي
      </Text>
      <View style={styles.chartRow}>
        {weeklyActivity.map((day, i) => {
          const h = Math.max(8, Math.round((day.tasks / maxTasks) * 64));
          return (
            <View key={i} style={styles.chartBar}>
              <View style={styles.barContainer}>
                <View style={[styles.barFill, { height: h, backgroundColor: colors.primary }]} />
              </View>
              <Text style={[styles.barLabel, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
                {day.day.slice(0, 3)}
              </Text>
            </View>
          );
        })}
      </View>
    </Card>
  );
};

// ── AI Insight Panel ──────────────────────────────────────────────────────────
const AIInsightPanel: React.FC = () => {
  const { colors }                                           = useThemeStore();
  const { coupleStats, aiInsight, insightLoading,
          setAiInsight, setInsightLoading }                  = useStatsStore();

  if (insightLoading) {
    return (
      <Card style={{ marginHorizontal: Spacing[5] }}>
        <View style={styles.loadingRow}>
          <ActivityIndicator color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>
            كوكب يحلّل إحصائياتكما...
          </Text>
        </View>
      </Card>
    );
  }

  if (aiInsight) {
    return (
      <Card style={{ marginHorizontal: Spacing[5] }}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
          🤖 تحليل كوكب
        </Text>
        <Text style={[styles.insightText, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>
          {aiInsight}
        </Text>
        <TouchableOpacity onPress={() => setAiInsight(null)} style={{ marginTop: Spacing[3] }}>
          <Text style={{ color: colors.textMuted, fontSize: Typography.fontSize.xs, textAlign: 'right', fontFamily: Typography.fontFamily.arabic }}>
            🔄 تحليل جديد
          </Text>
        </TouchableOpacity>
      </Card>
    );
  }

  return (
    <TouchableOpacity
      onPress={() => {
        if (!coupleStats) return;
        setInsightLoading(true);
        authFetch('/api/ai/stats-insight', {
          method: 'POST',
          body: JSON.stringify(coupleStats),
        })
          .then((r) => r.json())
          .then((d) => { if (d.insight) setAiInsight(d.insight); })
          .catch(() => {})
          .finally(() => setInsightLoading(false));
      }}
      style={[styles.insightBtn, { borderColor: colors.primary, marginHorizontal: Spacing[5] }]}
    >
      <Text style={{ fontSize: 32 }}>🤖</Text>
      <Text style={[styles.insightBtnLabel, { color: colors.primary, fontFamily: Typography.fontFamily.arabic }]}>
        اطلب تحليل AI لإحصائياتكما
      </Text>
    </TouchableOpacity>
  );
};

// ── Goals Progress ────────────────────────────────────────────────────────────
const GoalsProgress: React.FC = () => {
  const { colors }  = useThemeStore();
  const { goals }   = useGoalsStore();
  const active      = goals.filter((g) => g.status === 'active').slice(0, 3);

  if (active.length === 0) return null;

  return (
    <Card style={{ marginHorizontal: Spacing[5] }}>
      <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
        🏆 تقدّم الأهداف
      </Text>
      {active.map((goal) => (
        <View key={goal.id} style={styles.goalItem}>
          <View style={styles.goalHeader}>
            <Text style={[styles.goalTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
              {goal.icon} {goal.title}
            </Text>
            <Text style={[styles.goalPct, { color: colors.primary, fontFamily: Typography.fontFamily.arabic }]}>
              {goal.progress}%
            </Text>
          </View>
          <ProgressBar value={goal.progress} color={colors.primary} />
        </View>
      ))}
    </Card>
  );
};

// ── Main Screen ───────────────────────────────────────────────────────────────
// ── Compatibility Radar ─────────────────────────────────────────────────────
const CompatibilityRadar: React.FC = () => {
  const { colors }    = useThemeStore();
  const tasksStore    = useTasksStore();
  const goalsStore    = useGoalsStore();
  const libraryStore  = useLibraryStore();
  const memoriesStore = useMemoriesStore();
  const healthStore   = useHealthStore();
  const financeStore  = useFinanceStore();

  const completedTasks = tasksStore.tasks.filter((t) => t.completed).length;
  const totalTasks     = Math.max(tasksStore.tasks.length, 1);
  const tasksScore     = Math.round((completedTasks / totalTasks) * 100);

  const completedGoals = goalsStore.goals.filter((g) => g.status === 'completed').length;
  const totalGoals     = Math.max(goalsStore.goals.length, 1);
  const goalsScore     = Math.round((completedGoals / totalGoals) * 100);

  const booksRead      = libraryStore.books.filter((b) => b.status === 'completed').length;
  const readingScore   = Math.min(100, booksRead * 8);

  const memoriesScore  = Math.min(100, memoriesStore.memories.length * 5);

  const waterPct       = Math.min(100, Math.round((healthStore.waterCups / Math.max(healthStore.waterGoal, 1)) * 100));

  const totalIncome  = financeStore.transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalExpense = financeStore.transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const financeScore = totalIncome > 0
    ? Math.min(100, Math.round(((totalIncome - totalExpense) / totalIncome) * 100))
    : 50;

  const axes: RadarAxis[] = [
    { label: 'المهام',    icon: '✅', value: tasksScore   },
    { label: 'الأهداف',  icon: '🏆', value: goalsScore   },
    { label: 'القراءة',  icon: '📚', value: readingScore },
    { label: 'الذكريات', icon: '📸', value: memoriesScore},
    { label: 'الصحة',    icon: '💧', value: waterPct     },
    { label: 'المالية',  icon: '💰', value: financeScore },
  ];

  const overall = Math.round(axes.reduce((s, a) => s + a.value, 0) / axes.length);

  return (
    <Card style={{ marginHorizontal: Spacing[5] }}>
      <Text style={{
        fontSize:     Typography.fontSize.md,
        fontWeight:   '700',
        textAlign:    'right',
        color:        colors.textPrimary,
        fontFamily:   Typography.fontFamily.arabic,
        marginBottom: Spacing[4],
      }}>
        🎯 رادار التوافق — {overall}%
      </Text>
      <RadarChart axes={axes} size={260} />
    </Card>
  );
};
export default function StatsScreen() {
  const { colors }     = useThemeStore();
  const { user }       = useAuthStore();
  const tasksStore     = useTasksStore();
  const goalsStore     = useGoalsStore();
  const financeStore   = useFinanceStore();
  const libraryStore   = useLibraryStore();
  const memoriesStore  = useMemoriesStore();
  const childrenStore  = useChildrenStore();
  const maritalStore   = useMaritalStore();
  const statsStore     = useStatsStore();

  useEffect(() => {
    const completedTasks  = tasksStore.tasks.filter((t) => t.completed).length;
    const myTasks         = tasksStore.tasks.filter((t) => t.ownerId === user?.id && t.completed).length;
    const activeGoals     = goalsStore.goals.filter((g) => g.status === 'active').length;
    const completedGoals  = goalsStore.goals.filter((g) => g.status === 'completed').length;
    const booksRead       = libraryStore.books.filter((b) => b.status === 'completed').length;
    const savedAmount     = financeStore.transactions
      .filter((t) => t.type === 'saving')
      .reduce((sum, t) => sum + t.amount, 0);
    const resolvedProblems = maritalStore.problems.filter((p) => p.resolved).length;
    const daysTogether    = user?.stats?.daysTogetherStart
      ? Math.floor((Date.now() - new Date(user.stats.daysTogetherStart).getTime()) / 86400000)
      : 0;

    statsStore.setCoupleStats({
      daysTogether,
      tasksCompletedTotal: completedTasks,
      tasksCompletedMine:  myTasks,
      goalsActive:         activeGoals,
      goalsCompleted:      completedGoals,
      memoriesCount:       memoriesStore.memories.length,
      childrenCount:       childrenStore.children.length,
      azkarSessionsTotal:  0,
      problemsResolved:    resolvedProblems,
      booksRead,
      financeSaved:        savedAmount,
      healthStreak:        0,
      level:               user?.stats?.level ?? 1,
      xp:                  user?.stats?.xp    ?? 0,
      xpToNextLevel:       Math.max(100, ((user?.stats?.level ?? 1)) * 100),
    });

    const DAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const today   = new Date();
    const weekly  = Array.from({ length: 7 }, (_, i) => {
      const d       = new Date(today);
      d.setDate(today.getDate() - (6 - i));
      const dateStr = d.toISOString().split('T')[0];
      const dayTasks = tasksStore.tasks.filter((t) => t.date === dateStr && t.completed).length;
      return { day: DAYS_AR[d.getDay()], tasks: dayTasks, azkar: 0, mood: 3 };
    });
    statsStore.setWeeklyActivity(weekly);
  }, [
    tasksStore.tasks.length,
    goalsStore.goals.length,
    libraryStore.books.length,
    memoriesStore.memories.length,
  ]);

  const s = statsStore.coupleStats;

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgDeep }]}>
      <Header title="الإحصائيات 📊" showBack={true} />
      <ScrollView
        contentContainerStyle={{ paddingBottom: Spacing[16], paddingTop: Spacing[4], gap: Spacing[4] }}
        showsVerticalScrollIndicator={false}
      >
        <XPLevelBar />
        <CompatibilityRadar />

        <View style={styles.tileGrid}>
          <StatTile icon="📅" label="يومًا معًا"    value={s?.daysTogether ?? 0}                                                color={colors.primary} />
          <StatTile icon="✅" label="مهام أُنجزت"   value={s?.tasksCompletedTotal ?? 0}                                         color={colors.success} />
          <StatTile icon="🏆" label="أهداف نشطة"    value={s?.goalsActive ?? 0}                                                  color={colors.accent}  />
          <StatTile icon="📸" label="ذكريات"        value={s?.memoriesCount ?? 0}                                                color={colors.gold}    />
          <StatTile icon="📚" label="كتاب قُرئ"     value={s?.booksRead ?? 0}                                                    color={colors.primary} />
          <StatTile icon="💰" label="مدّخرات"       value={`${(s?.financeSaved ?? 0).toLocaleString('ar-SA')} ﷼`}              color={colors.success} />
          <StatTile icon="⚖️" label="مشكلة حُلّت"  value={s?.problemsResolved ?? 0}                                            color={colors.warning} />
          <StatTile icon="👨‍👩‍👧" label="أطفال"     value={s?.childrenCount ?? 0}                                              color={colors.accent}  />
        </View>

        <GoalsProgress />
        <WeeklyActivityChart />
        <AIInsightPanel />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen:          { flex: 1 },
  sectionTitle:    { fontSize: Typography.fontSize.md, fontWeight: '600', textAlign: 'right', marginBottom: Spacing[4] },
  tileGrid:        { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: Spacing[5], gap: Spacing[3] },
  tile:            { width: '47%', borderRadius: Radius.xl, borderWidth: 1, padding: Spacing[4], alignItems: 'center', gap: Spacing[2] },
  tileValue:       { fontSize: Typography.fontSize.xl, fontWeight: '800' },
  tileLabel:       { fontSize: Typography.fontSize.xs, textAlign: 'center' },
  levelRow:        { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing[4] },
  levelBadge:      { fontSize: Typography.fontSize.xl, fontWeight: '800' },
  levelTitle:      { fontSize: Typography.fontSize.md, fontWeight: '700' },
  levelSub:        { fontSize: Typography.fontSize.sm, marginTop: Spacing[1] },
  chartRow:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 80, marginTop: Spacing[3] },
  chartBar:        { alignItems: 'center', flex: 1 },
  barContainer:    { width: 24, height: 64, justifyContent: 'flex-end', borderRadius: Radius.sm, overflow: 'hidden' },
  barFill:         { borderRadius: Radius.sm },
  barLabel:        { fontSize: Typography.fontSize.xs, marginTop: Spacing[2] },
  loadingRow:      { flexDirection: 'row', gap: Spacing[3], alignItems: 'center', justifyContent: 'center', padding: Spacing[4] },
  loadingText:     { fontSize: Typography.fontSize.base },
  insightText:     { fontSize: Typography.fontSize.base, lineHeight: 26, textAlign: 'right' },
  insightBtn:      { borderRadius: Radius.xl, borderWidth: 1, padding: Spacing[5], alignItems: 'center', gap: Spacing[3] },
  insightBtnLabel: { fontSize: Typography.fontSize.base, textAlign: 'center' },
  goalItem:        { marginBottom: Spacing[4] },
  goalHeader:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing[2] },
  goalTitle:       { fontSize: Typography.fontSize.base, fontWeight: '600', flex: 1, textAlign: 'right' },
  goalPct:         { fontSize: Typography.fontSize.sm, fontWeight: '700' },
});
