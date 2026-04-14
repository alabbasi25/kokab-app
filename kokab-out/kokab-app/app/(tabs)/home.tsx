// app/(tabs)/home.tsx
import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  StatusBar, Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming,
  withDelay, withRepeat, withSequence,
} from 'react-native-reanimated';
import { useThemeStore }   from '../../store/theme.store';
import { useAuthStore }    from '../../store/auth.store';
import { useTasksStore }   from '../../store/tasks.store';
import { useHealthStore }  from '../../store/health.store';
import { useFinanceStore } from '../../store/finance.store';
import { Typography, Spacing, Radius } from '../../constants/design-tokens';
import { Card }           from '../../components/ui/Card';
import { ProgressBar }    from '../../components/ui/ProgressBar';
import { DrawerMenu }     from '../../components/shared/DrawerMenu';

const { width: SCREEN_W } = Dimensions.get('window');

// ── Love Counter Card ─────────────────────────────────────────────────────────
const LoveCounterCard: React.FC = () => {
  const { colors } = useThemeStore();
  const { user }   = useAuthStore();
  const pulse = useSharedValue(1);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(withTiming(1.1, { duration: 900 }), withTiming(1, { duration: 900 })),
      -1, false
    );
  }, []);

  const heartStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  const marriageDate = user?.marriageDate ? new Date(user.marriageDate) : new Date();
  const days   = Math.floor((Date.now() - marriageDate.getTime()) / 86400000);
  const myName = user?.name ?? 'أنا';
  const partnerRole = user?.role === 'husband' ? 'زوجتي' : 'زوجي';

  return (
    <View style={[styles.loveCard, {
      backgroundColor: colors.bgCard,
      borderColor: colors.primary + '88',
      shadowColor: colors.primary,
    }]}>
      <View style={[StyleSheet.absoluteFill, {
        backgroundColor: colors.primary,
        opacity: 0.06,
        borderRadius: Radius.xl,
      }]} />

      <View style={styles.loveCardInner}>
        <View style={styles.loveLeft}>
          <Text style={[styles.daysCount, { color: colors.primary, fontFamily: Typography.fontFamily.arabic }]}>
            {days.toLocaleString('ar')}
          </Text>
          <Text style={[styles.daysLabel, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>
            يومًا معًا
          </Text>
          <View style={[styles.namesBadge, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
            <Text style={[styles.namesText, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
              {myName} & {partnerRole}
            </Text>
          </View>
        </View>
        <Animated.Text style={[styles.heartEmoji, heartStyle]}>💕</Animated.Text>
      </View>
    </View>
  );
};

// ── Summary Widget ────────────────────────────────────────────────────────────
const SummaryWidget: React.FC<{
  icon: string; label: string; value: string; sub?: string; color?: string;
}> = ({ icon, label, value, sub, color }) => {
  const { colors } = useThemeStore();
  return (
    <View style={[styles.widget, {
      backgroundColor: colors.bgCard,
      borderColor: colors.border,
      shadowColor: colors.primary,
    }]}>
      <View style={[styles.widgetIconWrap, { backgroundColor: (color ?? colors.primary) + '18' }]}>
        <Text style={{ fontSize: 20 }}>{icon}</Text>
      </View>
      <Text style={[styles.widgetValue, { color: color ?? colors.primary, fontFamily: Typography.fontFamily.arabic }]}>
        {value}
      </Text>
      <Text style={[styles.widgetLabel, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>
        {label}
      </Text>
      {sub ? (
        <Text style={[styles.widgetSub, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
          {sub}
        </Text>
      ) : null}
    </View>
  );
};

// ── Prayers Card ──────────────────────────────────────────────────────────────
const PrayersCard: React.FC = () => {
  const { colors }  = useThemeStore();
  const { prayers } = useTasksStore();
  const done = prayers.filter((p) => p.done).length;
  const pct  = prayers.length ? Math.round((done / prayers.length) * 100) : 0;

  return (
    <Card style={[styles.prayersCard, { borderColor: colors.border }]}>
      <View style={styles.prayersHeader}>
        <View style={[styles.pctBadge, { backgroundColor: colors.success + '22' }]}>
          <Text style={[styles.pctText, { color: colors.success, fontFamily: Typography.fontFamily.arabic }]}>
            {pct}%
          </Text>
        </View>
        <Text style={[styles.cardTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
          🕌 الصلوات اليومية
        </Text>
      </View>
      <ProgressBar value={pct} height={8} style={{ marginVertical: Spacing[3] }} />
      <View style={styles.prayerDots}>
        {prayers.map((p) => (
          <View key={p.name} style={styles.prayerDotWrap}>
            <View style={[styles.prayerDot, {
              backgroundColor: p.done ? colors.success : colors.bgSurface,
              borderColor:     p.done ? colors.success : colors.border,
            }]}>
              {p.done ? <Text style={{ fontSize: 10 }}>✓</Text> : null}
            </View>
            <Text style={[styles.prayerDotLabel, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
              {p.arabicName.charAt(0)}
            </Text>
          </View>
        ))}
      </View>
    </Card>
  );
};

// ── Radar Card ────────────────────────────────────────────────────────────────
const RadarCard: React.FC = () => {
  const { colors } = useThemeStore();
  const axes = [
    { label: 'ديني',    value: 85, icon: '🕌' },
    { label: 'عاطفي',   value: 72, icon: '💕' },
    { label: 'تواصل',   value: 68, icon: '💬' },
    { label: 'مادي',    value: 78, icon: '💰' },
    { label: 'صحي',     value: 60, icon: '💪' },
  ];

  return (
    <Card style={[styles.radarCard, { borderColor: colors.border }]}>
      <Text style={[styles.cardTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic, marginBottom: Spacing[4] }]}>
        🎯 رادار التوافق
      </Text>
      {axes.map((ax) => (
        <View key={ax.label} style={styles.radarRow}>
          <Text style={[styles.radarPct, { color: colors.primary, fontFamily: Typography.fontFamily.arabic }]}>
            {ax.value}%
          </Text>
          <ProgressBar value={ax.value} height={7} style={{ flex: 1, marginHorizontal: Spacing[2] }} />
          <View style={styles.radarLabelWrap}>
            <Text style={{ fontSize: 14 }}>{ax.icon}</Text>
            <Text style={[styles.radarLabel, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>
              {ax.label}
            </Text>
          </View>
        </View>
      ))}
    </Card>
  );
};

// ── AI Suggestion Card ────────────────────────────────────────────────────────
const AiSuggestionCard: React.FC = () => {
  const { colors } = useThemeStore();
  const suggestions = [
    'جرّبا اليوم قراءة سورة الرحمن معًا بعد المغرب 🌙',
    'خطّطا لنزهة قصيرة هذا المساء، فالهواء الطلق يجدد المشاعر 💕',
    'اكتبا ثلاثة أشياء تحبّانها في بعضكما اليوم 📝',
    'جرّبا طبخ وجبة جديدة معًا، التعاون في المطبخ متعة 🍳',
  ];
  const suggestion = suggestions[new Date().getDay() % suggestions.length];

  return (
    <View style={[styles.aiCard, {
      backgroundColor: colors.accent + '14',
      borderColor: colors.accent + '40',
    }]}>
      <View style={styles.aiHeader}>
        <Text style={[styles.aiLabel, { color: colors.accent, fontFamily: Typography.fontFamily.arabic }]}>
          اقتراح اليوم
        </Text>
        <View style={[styles.aiBadge, { backgroundColor: colors.accent }]}>
          <Text style={{ fontSize: 14 }}>🤖</Text>
        </View>
      </View>
      <Text style={[styles.aiText, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
        {suggestion}
      </Text>
    </View>
  );
};

// ── Quick Access Grid ─────────────────────────────────────────────────────────
const QUICK_ITEMS = [
  { icon: '💰', label: 'المالية',    route: '/finance',       color: '#10B981' },
  { icon: '💪', label: 'الصحة',      route: '/health',        color: '#0EA5E9' },
  { icon: '🎯', label: 'الأهداف',    route: '/goals',         color: '#8B5CF6' },
  { icon: '🕌', label: 'الدينية',    route: '/religious',     color: '#D97706' },
  { icon: '📸', label: 'الذكريات',   route: '/memories',      color: '#EC4899' },
  { icon: '👶', label: 'الأطفال',    route: '/children',      color: '#F97316' },
  { icon: '📅', label: 'الكبسولات',  route: '/capsules',      color: '#6366F1' },
  { icon: '📚', label: 'المكتبة',    route: '/library',       color: '#14B8A6' },
  { icon: '🏆', label: 'الإنجازات',  route: '/stats',         color: '#F59E0B' },
];

// ── Main Home Screen ──────────────────────────────────────────────────────────
export default function HomeScreen() {
  const { colors, isDark }  = useThemeStore();
  const { user }            = useAuthStore();
  const { prayers, tasks }  = useTasksStore();
  const { waterCups, waterGoal } = useHealthStore();
  const { getTotalByType, monthlyIncome } = useFinanceStore();
  const router = useRouter();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const insets = useSafeAreaInsets();

  const headerOpacity = useSharedValue(0);
  const headerSlide   = useSharedValue(-16);

  useEffect(() => {
    headerOpacity.value = withDelay(100, withTiming(1, { duration: 400 }));
    headerSlide.value   = withDelay(100, withTiming(0, { duration: 400 }));
  }, []);

  const headerStyle = useAnimatedStyle(() => ({
    opacity:   headerOpacity.value,
    transform: [{ translateY: headerSlide.value }],
  }));

  const totalExpense  = getTotalByType('expense');
  const spendingPct   = monthlyIncome ? Math.round((totalExpense / monthlyIncome) * 100) : 0;
  const completedTasks = tasks.filter((t) => t.completed).length;

  const hour = new Date().getHours();
  const greeting     = hour < 12 ? 'صباح الخير' : hour < 18 ? 'مساء الخير' : 'مساء النور';
  const greetingIcon = hour < 12 ? '☀️' : hour < 18 ? '🌤️' : '🌙';

  const ITEM_W = (SCREEN_W - Spacing[5] * 2 - Spacing[3] * 2) / 3;

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgDeep }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.bgDeep} />

      {/* ── Top Header ── */}
      <Animated.View style={[styles.header, { backgroundColor: colors.bgDeep, borderBottomColor: colors.border, paddingTop: insets.top + Spacing[3] }, headerStyle]}>
        {/* Left: notification + settings */}
        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={() => router.push('/notifications')}
            style={[styles.iconBtn, { backgroundColor: colors.bgSurface }]}
          >
            <Text style={{ fontSize: 17 }}>🔔</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push('/settings')}
            style={[styles.iconBtn, { backgroundColor: colors.bgSurface }]}
          >
            <Text style={{ fontSize: 17 }}>⚙️</Text>
          </TouchableOpacity>
        </View>

        {/* Center: greeting */}
        <View style={styles.headerCenter}>
          <Text style={[styles.greetingText, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
            {greeting} {greetingIcon}
          </Text>
          <Text style={[styles.greetingName, { color: colors.primary, fontFamily: Typography.fontFamily.arabic }]}>
            {user?.name ?? 'مرحباً'}
          </Text>
        </View>

        {/* Right: hamburger */}
        <TouchableOpacity
          onPress={() => setDrawerOpen(true)}
          style={[styles.hamburgerBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
        >
          <View style={[styles.burger, { backgroundColor: colors.textPrimary }]} />
          <View style={[styles.burger, { backgroundColor: colors.textPrimary, width: 16 }]} />
          <View style={[styles.burger, { backgroundColor: colors.textPrimary }]} />
        </TouchableOpacity>
      </Animated.View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* Date strip */}
        <View style={[styles.dateStrip, { backgroundColor: colors.bgSurface }]}>
          <Text style={[styles.dateText, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
            {new Date().toLocaleDateString('ar-SA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </Text>
        </View>

        {/* Love Counter */}
        <LoveCounterCard />

        {/* Summary Widgets */}
        <View style={styles.widgetsRow}>
          <SummaryWidget icon="💧" label="الماء" value={`${waterCups}/${waterGoal}`}
            sub={`${Math.round((waterCups / waterGoal) * 100)}%`} color="#0EA5E9" />
          <SummaryWidget icon="💰" label="الإنفاق" value={`${spendingPct}%`}
            sub="من الميزانية" color="#10B981" />
          <SummaryWidget icon="✅" label="المهام" value={`${completedTasks}/${tasks.length}`}
            sub="اليوم" color="#8B5CF6" />
        </View>

        {/* Prayers */}
        <PrayersCard />

        {/* AI Suggestion */}
        <AiSuggestionCard />

        {/* Radar */}
        <RadarCard />

        {/* Quick Access */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionLabel, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
            وصول سريع
          </Text>
        </View>

        <View style={styles.quickGrid}>
          {QUICK_ITEMS.map((item) => (
            <TouchableOpacity
              key={item.route}
              style={[styles.quickItem, {
                width: ITEM_W,
                backgroundColor: colors.bgCard,
                borderColor: colors.border,
                shadowColor: item.color,
              }]}
              onPress={() => router.push(item.route as any)}
              activeOpacity={0.85}
            >
              <View style={[styles.quickIconWrap, { backgroundColor: item.color + '18' }]}>
                <Text style={{ fontSize: 26 }}>{item.icon}</Text>
              </View>
              <Text style={[styles.quickLabel, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={{ height: 110 }} />
      </ScrollView>

      {/* Drawer Menu */}
      <DrawerMenu visible={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },

  /* ── Header ── */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing[4],
    paddingBottom: Spacing[3],
    borderBottomWidth: 1,
  },
  hamburgerBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  burger: {
    width: 22,
    height: 2.5,
    borderRadius: 2,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  greetingText: {
    fontSize: Typography.fontSize.sm,
    fontWeight: '600',
    textAlign: 'center',
  },
  greetingName: {
    fontSize: Typography.fontSize.md,
    fontWeight: '800',
    textAlign: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    gap: Spacing[2],
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── Scroll ── */
  scroll: { paddingTop: 0 },

  dateStrip: {
    paddingVertical: Spacing[2],
    paddingHorizontal: Spacing[5],
    alignItems: 'flex-end',
    marginBottom: Spacing[4],
  },
  dateText: {
    fontSize: Typography.fontSize.xs,
    textAlign: 'right',
  },

  /* ── Love Card ── */
  loveCard: {
    marginHorizontal: Spacing[5],
    borderRadius: Radius.xl,
    borderWidth: 1.5,
    padding: Spacing[5],
    marginBottom: Spacing[4],
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 6,
  },
  loveCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  loveLeft: { gap: 6 },
  heartEmoji: { fontSize: 52 },
  daysCount: {
    fontSize: Typography.fontSize.display,
    fontWeight: '800',
    textAlign: 'right',
  },
  daysLabel: {
    fontSize: Typography.fontSize.md,
    fontWeight: '600',
    textAlign: 'right',
  },
  namesBadge: {
    alignSelf: 'flex-end',
    paddingHorizontal: Spacing[3],
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
    marginTop: Spacing[2],
  },
  namesText: {
    fontSize: Typography.fontSize.sm,
    fontWeight: '600',
  },

  /* ── Widgets ── */
  widgetsRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing[5],
    gap: Spacing[3],
    marginBottom: Spacing[4],
  },
  widget: {
    flex: 1,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing[3],
    alignItems: 'center',
    gap: 4,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  widgetIconWrap: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  widgetValue: {
    fontSize: Typography.fontSize.md,
    fontWeight: '800',
  },
  widgetLabel: {
    fontSize: Typography.fontSize.xs,
    fontWeight: '600',
  },
  widgetSub: {
    fontSize: 10,
  },

  /* ── Prayers ── */
  prayersCard: {
    marginHorizontal: Spacing[5],
    marginBottom: Spacing[4],
    borderWidth: 1,
  },
  prayersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize:      Typography.fontSize.md,
    fontWeight:    '700',
    textAlign:     'right',
    letterSpacing: 0.3,
  },
  pctBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  pctText: {
    fontSize: Typography.fontSize.sm,
    fontWeight: '700',
  },
  prayerDots: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: Spacing[2],
  },
  prayerDotWrap: { alignItems: 'center', gap: 4 },
  prayerDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prayerDotLabel: { fontSize: Typography.fontSize.xs },

  /* ── AI Card ── */
  aiCard: {
    marginHorizontal: Spacing[5],
    marginBottom: Spacing[4],
    borderRadius: Radius.xl,
    borderWidth: 1.5,
    padding: Spacing[4],
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing[3],
  },
  aiLabel: {
    fontSize: Typography.fontSize.sm,
    fontWeight: '700',
  },
  aiBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiText: {
    fontSize: Typography.fontSize.base,
    lineHeight: 26,
    textAlign: 'right',
  },

  /* ── Radar ── */
  radarCard: {
    marginHorizontal: Spacing[5],
    marginBottom: Spacing[4],
    borderWidth: 1,
  },
  radarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing[3],
  },
  radarLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    width: 64,
    justifyContent: 'flex-end',
  },
  radarLabel: {
    fontSize: Typography.fontSize.xs,
    fontWeight: '600',
  },
  radarPct: {
    width: 38,
    fontSize: Typography.fontSize.xs,
    fontWeight: '700',
    textAlign: 'right',
  },

  /* ── Quick Grid ── */
  sectionHeader: {
    paddingHorizontal: Spacing[5],
    marginBottom: Spacing[3],
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  sectionLabel: {
    fontSize:      Typography.fontSize.md,
    fontWeight:    '700',
    textAlign:     'right',
    letterSpacing: 0.5,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Spacing[5],
    gap: Spacing[3],
    justifyContent: 'flex-end',
  },
  quickItem: {
    aspectRatio:     1,
    borderRadius:    Radius.xl,
    borderWidth:     1,
    alignItems:      'center',
    justifyContent:  'center',
    gap:             Spacing[2],
    padding:         Spacing[4],
    shadowOffset:    { width: 0, height: 2 },
    shadowOpacity:   0.12,
    shadowRadius:    8,
    elevation:       2,
  },
  quickIconWrap: {
    width: 48,
    height: 48,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    fontSize: Typography.fontSize.xs,
    fontWeight: '600',
    textAlign: 'center',
  },
});
