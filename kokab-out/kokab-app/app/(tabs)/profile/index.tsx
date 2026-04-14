// app/(tabs)/profile/index.tsx
import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
} from 'react-native';
import { useThemeStore }         from '../../../store/theme.store';
import { useAuthStore }          from '../../../store/auth.store';
import { useTasksStore }         from '../../../store/tasks.store';
import { useGoalsStore }         from '../../../store/goals.store';
import { useLibraryStore }       from '../../../store/library.store';
import { useMemoriesStore }      from '../../../store/memories.store';
import { useAchievementsStore }  from '../../../store/achievements.store';
import { Typography, Spacing, Radius } from '../../../constants/design-tokens';
import type { ThemeName }        from '../../../constants/design-tokens';
import { Card }                  from '../../../components/ui/Card';
import { ProgressBar }           from '../../../components/ui/ProgressBar';
import { InnerTabBar }           from '../../../components/shared/InnerTabBar';

// ── Level helpers ─────────────────────────────────────────────────────────────
const LEVEL_NAMES = ['مبتدئ', 'مواظب', 'ملتزم', 'نجم الحب', 'أسطورة'];
const LEVEL_STARS = ['⭐', '⭐⭐', '⭐⭐⭐', '⭐⭐⭐⭐', '⭐⭐⭐⭐⭐'];
const XP_PER_LEVEL = 100;

function getLevelFromXP(xp: number): {
  level: number; name: string; stars: string; progress: number;
} {
  const level    = Math.min(Math.floor(xp / XP_PER_LEVEL) + 1, 5);
  const progress = ((xp % XP_PER_LEVEL) / XP_PER_LEVEL) * 100;
  return {
    level,
    name:     LEVEL_NAMES[level - 1] ?? 'أسطورة',
    stars:    LEVEL_STARS[level - 1] ?? '⭐⭐⭐⭐⭐',
    progress: level >= 5 ? 100 : Math.round(progress),
  };
}

// ── Achievement Card ──────────────────────────────────────────────────────────
const AchievementCard: React.FC<{
  icon:        string;
  title:       string;
  description: string;
  current:     number;
  target:      number;
  unlocked:    boolean;
  xpReward:    number;
}> = ({ icon, title, description, current, target, unlocked, xpReward }) => {
  const { colors } = useThemeStore();
  const pct = Math.min(100, Math.round((current / target) * 100));

  return (
    <View style={[
      styles.achCard,
      {
        backgroundColor: colors.bgCard,
        borderColor:     unlocked ? colors.gold : colors.border,
        opacity:         unlocked ? 1 : 0.65,
      },
    ]}>
      <Text style={styles.achIcon}>{icon}</Text>
      <View style={styles.achBody}>
        <View style={styles.achHeader}>
          <Text style={[styles.achTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
            {title}
          </Text>
          {unlocked && (
            <Text style={[styles.achXP, { color: colors.gold, fontFamily: Typography.fontFamily.arabic }]}>
              +{xpReward} XP
            </Text>
          )}
        </View>
        <Text style={[styles.achDesc, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
          {description}
        </Text>
        <View style={styles.achProgressRow}>
          <ProgressBar
            value={pct}
            color={unlocked ? colors.gold : colors.primary}
            height={5}
            style={{ flex: 1 }}
          />
          <Text style={[styles.achCount, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
            {current}/{target}
          </Text>
        </View>
      </View>
    </View>
  );
};

// ── Stats Tab ─────────────────────────────────────────────────────────────────
const StatsTab: React.FC = () => {
  const { colors }    = useThemeStore();
  const { user }      = useAuthStore();
  const tasksStore    = useTasksStore();
  const goalsStore    = useGoalsStore();
  const libraryStore  = useLibraryStore();
  const memoriesStore = useMemoriesStore();

  const daysTogether = user?.stats?.daysTogetherStart
    ? Math.floor((Date.now() - new Date(user.stats.daysTogetherStart).getTime()) / 86400000)
    : 0;

  const stats = [
    { icon: '📅', label: 'يومًا معًا',  value: daysTogether,                                                   color: colors.primary },
    { icon: '✅', label: 'مهام أُنجزت', value: tasksStore.tasks.filter((t) => t.completed).length,             color: colors.success },
    { icon: '🏆', label: 'أهداف نشطة',  value: goalsStore.goals.filter((g) => g.status === 'active').length,   color: colors.accent  },
    { icon: '📚', label: 'كتاب قُرئ',   value: libraryStore.books.filter((b) => b.status === 'completed').length, color: colors.primary },
    { icon: '📸', label: 'ذكرى',        value: memoriesStore.memories.length,                                   color: colors.gold    },
    { icon: '🎯', label: 'هدف اكتمل',   value: goalsStore.goals.filter((g) => g.status === 'completed').length, color: colors.success },
  ];

  return (
    <View style={styles.statsGrid}>
      {stats.map((s) => (
        <View key={s.label} style={[styles.statTile, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={{ fontSize: 24 }}>{s.icon}</Text>
          <Text style={[styles.statValue, { color: s.color, fontFamily: Typography.fontFamily.arabic }]}>
            {s.value}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
            {s.label}
          </Text>
        </View>
      ))}
    </View>
  );
};

// ── Achievements Tab ──────────────────────────────────────────────────────────
const AchievementsTab: React.FC<{ filter: 'all' | 'unlocked' | 'locked' }> = ({ filter }) => {
  const store = useAchievementsStore();
  const list  =
    filter === 'unlocked' ? store.getUnlocked() :
    filter === 'locked'   ? store.getLocked()   :
    store.achievements;

  return (
    <View style={{ gap: Spacing[3], paddingHorizontal: Spacing[5] }}>
      {list.map((ach) => (
        <AchievementCard key={ach.id} {...ach} />
      ))}
    </View>
  );
};

// ── Main Screen ───────────────────────────────────────────────────────────────
const PROFILE_TABS = [
  { key: 'stats',    label: 'إحصائياتي', icon: '📊' },
  { key: 'unlocked', label: 'مُنجز',     icon: '🏆' },
  { key: 'locked',   label: 'قادم',      icon: '🔒' },
];

const THEMES: { key: ThemeName; icon: string; label: string; dark: boolean }[] = [
  { key: 'galaxy', icon: '🌌', label: 'مجرة', dark: true  },
  { key: 'ocean',  icon: '🌊', label: 'محيط', dark: true  },
  { key: 'pearl',  icon: '🪷', label: 'لؤلؤ', dark: false },
  { key: 'dawn',   icon: '🌸', label: 'فجر',  dark: false },
];

export default function ProfileScreen() {
  const { colors, themeName, setTheme } = useThemeStore();
  const { user }                        = useAuthStore();
  const achStore                        = useAchievementsStore();
  const [activeTab, setActiveTab]       = useState('stats');

  // XP حقيقي من الإنجازات + الـ store
  const baseXP    = user?.stats?.xp ?? 0;
  const bonusXP   = achStore.getTotalXP();
  const totalXP   = baseXP + bonusXP;
  const levelInfo = getLevelFromXP(totalXP);

  // تحديث تقدم الإنجازات تلقائياً من الـ stores
  const tasksStore    = useTasksStore();
  const goalsStore    = useGoalsStore();
  const libraryStore  = useLibraryStore();
  const memoriesStore = useMemoriesStore();
  useEffect(() => {
    const completedTasks = tasksStore.tasks.filter((t) => t.completed).length;
    achStore.updateProgress('ach_tasks_50',  completedTasks);
    achStore.updateProgress('ach_tasks_200', completedTasks);

    const completedGoals = goalsStore.goals.filter((g) => g.status === 'completed').length;
    achStore.updateProgress('ach_goals_5', completedGoals);

    const booksRead = libraryStore.books.filter((b) => b.status === 'completed').length;
    achStore.updateProgress('ach_books_5',  booksRead);
    achStore.updateProgress('ach_books_12', booksRead);

    achStore.updateProgress('ach_memories_10', memoriesStore.memories.length);
  }, [
    tasksStore.tasks.length,
    goalsStore.goals.length,
    libraryStore.books.length,
    memoriesStore.memories.length,
  ]);

  const unlockedCount = achStore.getUnlocked().length;
  const totalCount    = achStore.achievements.length;

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: colors.bgDeep }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Header Section */}
      <View style={styles.headerSection}>
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <Text style={{ fontSize: 40 }}>{user?.role === 'wife' ? '👩' : '👨'}</Text>
        </View>

        <Text style={[styles.name, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
          {user?.name ?? '—'}
        </Text>
        <Text style={[styles.roleText, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
          {user?.role === 'husband' ? 'زوج' : 'زوجة'} • {
            user?.stats?.daysTogetherStart
              ? `${Math.floor((Date.now() - new Date(user.stats.daysTogetherStart).getTime()) / 86400000)} يومًا معًا`
              : '—'
          }
        </Text>

        {/* Theme Quick Switcher */}
        <View style={styles.themeRow}>
          {THEMES.map((t) => (
            <TouchableOpacity
              key={t.key}
              onPress={() => setTheme(t.key)}
              style={[
                styles.themeBtn,
                {
                  backgroundColor: themeName === t.key ? colors.primary : colors.bgSurface,
                  borderColor:     themeName === t.key ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={{ fontSize: 18 }}>{t.icon}</Text>
              <Text style={{ fontSize: 9, color: themeName === t.key ? colors.primary : colors.textMuted, fontFamily: 'Cairo' }}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Level Card */}
      <Card style={{ marginHorizontal: Spacing[5], marginBottom: Spacing[4] }}>
        <View style={styles.levelRow}>
          <View>
            <Text style={[styles.levelName, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
              {levelInfo.stars} {levelInfo.name}
            </Text>
            <Text style={[styles.levelXP, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
              {totalXP} XP • مستوى {levelInfo.level}
            </Text>
          </View>
          <Text style={[styles.levelBadge, { color: colors.primary }]}>
            {levelInfo.progress}%
          </Text>
        </View>
        <ProgressBar value={levelInfo.progress} color={colors.gold} />
        <Text style={[styles.achSummary, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
          🏆 {unlockedCount} / {totalCount} إنجاز مفتوح
        </Text>
      </Card>

      {/* Tab Bar */}
      <InnerTabBar
        tabs={PROFILE_TABS}
        activeKey={activeTab}
        onChange={setActiveTab}
      />

      {/* Tab Content */}
      <View style={{ paddingTop: Spacing[4], paddingBottom: 120 }}>
        {activeTab === 'stats' && <StatsTab />}
        {(activeTab === 'unlocked' || activeTab === 'locked') && (
          <AchievementsTab filter={activeTab as 'unlocked' | 'locked'} />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen:         { flex: 1 },
  headerSection:  { alignItems: 'center', paddingTop: 60, paddingBottom: Spacing[5], paddingHorizontal: Spacing[5] },
  avatar:         { width: 100, height: 100, borderRadius: 50, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[3] },
  name:           { fontSize: Typography.fontSize.xl, fontWeight: '700' },
  roleText:       { fontSize: Typography.fontSize.base, marginTop: 4, marginBottom: Spacing[4] },
  themeRow:       { flexDirection: 'row', gap: Spacing[3] },
  themeBtn:       { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  levelRow:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing[3] },
  levelName:      { fontSize: Typography.fontSize.base, fontWeight: '700' },
  levelXP:        { fontSize: Typography.fontSize.sm, marginTop: 2 },
  levelBadge:     { fontSize: Typography.fontSize.lg, fontWeight: '800' },
  achSummary:     { fontSize: Typography.fontSize.xs, textAlign: 'right', marginTop: Spacing[3] },
  statsGrid:      { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: Spacing[5], gap: Spacing[3] },
  statTile:       { width: '47%', borderRadius: Radius.xl, borderWidth: 1, padding: Spacing[4], alignItems: 'center', gap: Spacing[2] },
  statValue:      { fontSize: Typography.fontSize.xl, fontWeight: '800' },
  statLabel:      { fontSize: Typography.fontSize.xs, textAlign: 'center' },
  achCard:        { flexDirection: 'row', gap: Spacing[3], padding: Spacing[4], borderRadius: Radius.lg, borderWidth: 1, alignItems: 'flex-start' },
  achIcon:        { fontSize: 30, marginTop: 2 },
  achBody:        { flex: 1, gap: Spacing[1] },
  achHeader:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  achTitle:       { fontSize: Typography.fontSize.base, fontWeight: '700', textAlign: 'right', flex: 1 },
  achXP:          { fontSize: Typography.fontSize.xs, fontWeight: '700' },
  achDesc:        { fontSize: Typography.fontSize.sm, textAlign: 'right' },
  achProgressRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], marginTop: Spacing[2] },
  achCount:       { fontSize: Typography.fontSize.xs, flexShrink: 0 },
});
