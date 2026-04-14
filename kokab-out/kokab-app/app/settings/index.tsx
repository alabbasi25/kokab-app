// app/settings/index.tsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Switch, Alert,
} from 'react-native';
import { useRouter }          from 'expo-router';
import { useThemeStore }      from '../../store/theme.store';
import { useAuthStore }       from '../../store/auth.store';
import { authFetch }          from '../../lib/firebase';
import { useTasksStore }      from '../../store/tasks.store';
import { useFinanceStore }    from '../../store/finance.store';
import { useGoalsStore }      from '../../store/goals.store';
import { useHealthStore }     from '../../store/health.store';
import { useMemoriesStore }   from '../../store/memories.store';
import { useLibraryStore }    from '../../store/library.store';
import { useCapsulesStore }   from '../../store/capsules.store';
import { useChildrenStore }   from '../../store/children.store';
import { useChatStore }       from '../../store/chat.store';
import { useMaritalStore }    from '../../store/marital.store';
import { useReligiousStore }  from '../../store/religious.store';
import { useAchievementsStore } from '../../store/achievements.store';
import { useStatsStore }      from '../../store/stats.store';
import { Typography, Spacing, Radius } from '../../constants/design-tokens';
import type { ThemeName }     from '../../constants/design-tokens';
import { Header }             from '../../components/shared/Header';
import { Button }             from '../../components/ui/Button';

// ── Row Switch ────────────────────────────────────────────────────────────────
const Row: React.FC<{ label: string; value: boolean; onChange: (v: boolean) => void }> = ({
  label, value, onChange,
}) => {
  const { colors } = useThemeStore();
  return (
    <View style={[styles.row, { borderBottomColor: colors.border }]}>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.bgSurface, true: colors.primary }}
        thumbColor="#FFF"
      />
      <Text style={[styles.rowLabel, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
        {label}
      </Text>
    </View>
  );
};

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function SettingsScreen() {
  const router                          = useRouter();
  const { colors, themeName, setTheme } = useThemeStore();
  const { user, updateUser, reset }     = useAuthStore();
  const partnerLabel = user?.role === 'husband' ? 'زوجتك' : 'زوجك';
  const partnerOnlineText = user?.role === 'husband' ? 'زوجتك متصلة 🟢' : 'زوجك متصل 🟢';
  const clearTasks        = useTasksStore((s) => s.clearAll);
  const clearFinance      = useFinanceStore((s) => s.clearAll);
  const clearGoals        = useGoalsStore((s) => s.clearAll);
  const clearHealth       = useHealthStore((s) => s.clearAll);
  const clearMemories     = useMemoriesStore((s) => s.clearAll);
  const clearLibrary      = useLibraryStore((s) => s.clearAll);
  const clearCapsules     = useCapsulesStore((s) => s.clearAll);
  const clearChildren     = useChildrenStore((s) => s.clearAll);
  const clearChat         = useChatStore((s) => s.clearAll);
  const clearMarital      = useMaritalStore((s) => s.clearAll);
  const clearReligious    = useReligiousStore((s) => s.clearAll);
  const clearAchievements = useAchievementsStore((s) => s.clearAll);
  const clearStats        = useStatsStore((s) => s.clearAll);

  const [notifs, setNotifs] = useState({
    morningAzkar:    user?.settings?.notifications?.azkarMorning    ?? true,
    eveningAzkar:    user?.settings?.notifications?.azkarEvening    ?? true,
    partnerMessages: user?.settings?.notifications?.partnerMessages ?? true,
    lateTasks:       user?.settings?.notifications?.lateTasks       ?? false,
    capsules:        user?.settings?.notifications?.capsules        ?? true,
  });

  const [sounds, setSounds] = useState({
    ui:            user?.settings?.sounds?.ui            ?? true,
    notifications: user?.settings?.sounds?.notifications ?? true,
  });

  const [isSaving, setIsSaving] = useState(false);

  // مزامنة الثيم من ملف المستخدم عند التحميل
  useEffect(() => {
    if (user?.theme && user.theme !== themeName) {
      setTheme(user.theme as ThemeName);
    }
  }, [user?.theme]);

  /** تغيير الثيم وحفظه في الخادم */
  const handleThemeChange = async (t: ThemeName) => {
    setTheme(t);
    updateUser({ theme: t });
    try {
      await authFetch('/api/users/profile', {
        method: 'PATCH',
        body: JSON.stringify({ theme: t }),
      });
    } catch {
      // لا يمنع التغيير المحلي
    }
  };

  /** حفظ إعدادات الإشعارات والأصوات */
  const saveSettings = async () => {
    setIsSaving(true);
    const newSettings = {
      notifications: {
        azkarMorning:    notifs.morningAzkar,
        azkarEvening:    notifs.eveningAzkar,
        partnerMessages: notifs.partnerMessages,
        lateTasks:       notifs.lateTasks,
        capsules:        notifs.capsules,
      },
      sounds: {
        ui:            sounds.ui,
        notifications: sounds.notifications,
        volume:        user?.settings?.sounds?.volume ?? 0.8,
      },
      privacy: user?.settings?.privacy ?? { defaultVisibility: 'private' },
    };

    try {
      updateUser({ settings: newSettings });
      await authFetch('/api/users/profile', {
        method: 'PATCH',
        body: JSON.stringify({ settings: newSettings }),
      });
      Alert.alert('✅', 'تم حفظ الإعدادات');
    } catch {
      Alert.alert('خطأ', 'فشل حفظ الإعدادات، حاول مجدداً');
    } finally {
      setIsSaving(false);
    }
  };

  /** تسجيل الخروج */
  const handleLogout = () => {
    Alert.alert('تسجيل الخروج', 'هل تريد تسجيل الخروج؟', [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'خروج',
        style: 'destructive',
        onPress: async () => {
          try {
            const { signOut } = await import('firebase/auth');
            const { firebaseAuth } = await import('../../lib/firebase');
            await signOut(firebaseAuth);
          } catch { /* تجاهل أخطاء signOut */ }
          clearTasks(); clearFinance(); clearGoals(); clearHealth();
          clearMemories(); clearLibrary(); clearCapsules(); clearChildren();
          clearChat(); clearMarital(); clearReligious(); clearAchievements(); clearStats();
          reset();
          router.replace('/(auth)/welcome');
        },
      },
    ]);
  };

  const DARK_THEMES: { key: ThemeName; icon: string; label: string }[] = [
    { key: 'galaxy', icon: '🌌', label: 'مجرة' },
    { key: 'ocean',  icon: '🌊', label: 'محيط' },
  ];
  const LIGHT_THEMES: { key: ThemeName; icon: string; label: string }[] = [
    { key: 'pearl',  icon: '🪷', label: 'لؤلؤ' },
    { key: 'dawn',   icon: '🌸', label: 'فجر'  },
  ];

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgDeep }]}>
      <Header title="الإعدادات" showBack={false} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Profile */}
        <View style={[styles.section, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <View style={styles.profileSection}>
            <View style={[styles.avatar, { backgroundColor: colors.bgSurface }]}>
              <Text style={{ fontSize: 36 }}>{user?.role === 'husband' ? '👨' : '👩'}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.profileName, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
                {user?.name ?? '—'}
              </Text>
              <Text style={[styles.profileRole, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>
                {user?.role === 'husband' ? 'الزوج' : 'الزوجة'}
              </Text>
              <Text style={[styles.inviteCode, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
                كود الدعوة: {user?.inviteCode ?? '—'}
              </Text>
            </View>
          </View>
        </View>

        {/* Theme */}
        <View style={[styles.section, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
            🎨 المظهر
          </Text>
          <Text style={[styles.themeModeLabel, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>🌙 الوضع الداكن</Text>
          <View style={styles.themeRow}>
            {DARK_THEMES.map((t) => (
              <TouchableOpacity
                key={t.key}
                style={[styles.themeChip, {
                  backgroundColor: themeName === t.key ? colors.primary + '22' : colors.bgSurface,
                  borderColor:     themeName === t.key ? colors.primary : colors.border,
                }]}
                onPress={() => handleThemeChange(t.key)}
              >
                <Text style={{ fontSize: 22 }}>{t.icon}</Text>
                <Text style={[styles.themeLabel, { color: themeName === t.key ? colors.primary : colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>{t.label}</Text>
                {themeName === t.key && <Text style={{ fontSize: 12 }}>✓</Text>}
              </TouchableOpacity>
            ))}
          </View>
          <Text style={[styles.themeModeLabel, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic, marginTop: 12 }]}>☀️ الوضع الفاتح</Text>
          <View style={styles.themeRow}>
            {LIGHT_THEMES.map((t) => (
              <TouchableOpacity
                key={t.key}
                style={[styles.themeChip, {
                  backgroundColor: themeName === t.key ? colors.primary + '22' : colors.bgSurface,
                  borderColor:     themeName === t.key ? colors.primary : colors.border,
                }]}
                onPress={() => handleThemeChange(t.key)}
              >
                <Text style={{ fontSize: 22 }}>{t.icon}</Text>
                <Text style={[styles.themeLabel, { color: themeName === t.key ? colors.primary : colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>{t.label}</Text>
                {themeName === t.key && <Text style={{ fontSize: 12 }}>✓</Text>}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Notifications */}
        <View style={[styles.section, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
            🔔 الإشعارات
          </Text>
          <Row label="أذكار الصباح"    value={notifs.morningAzkar}    onChange={(v) => setNotifs({ ...notifs, morningAzkar: v })} />
          <Row label="أذكار المساء"    value={notifs.eveningAzkar}    onChange={(v) => setNotifs({ ...notifs, eveningAzkar: v })} />
          <Row label="رسائل الشريك"   value={notifs.partnerMessages} onChange={(v) => setNotifs({ ...notifs, partnerMessages: v })} />
          <Row label="المهام المتأخرة" value={notifs.lateTasks}       onChange={(v) => setNotifs({ ...notifs, lateTasks: v })} />
          <Row label="الكبسولات"       value={notifs.capsules}        onChange={(v) => setNotifs({ ...notifs, capsules: v })} />
        </View>

        {/* Sounds */}
        <View style={[styles.section, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
            🔊 الأصوات
          </Text>
          <Row label="أصوات الواجهة"    value={sounds.ui}            onChange={(v) => setSounds({ ...sounds, ui: v })} />
          <Row label="أصوات الإشعارات" value={sounds.notifications} onChange={(v) => setSounds({ ...sounds, notifications: v })} />
        </View>

        {/* Partner */}
        {user?.partnerConnected && (
          <View style={[styles.section, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
              🔗 الشريك
            </Text>
            <View style={styles.partnerInfo}>
              <View style={[styles.partnerAvatar, { backgroundColor: colors.accent }]}>
                <Text style={{ fontSize: 24 }}>{user.role === 'husband' ? '👩' : '👨'}</Text>
              </View>
              <View>
                <Text style={[styles.partnerName, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
                  {partnerOnlineText}
                </Text>
                <Text style={[styles.partnerStatus, { color: colors.success, fontFamily: Typography.fontFamily.arabic }]}>
                  مرتبطان منذ {
                    user.stats?.daysTogetherStart
                      ? `${Math.floor((Date.now() - new Date(user.stats.daysTogetherStart).getTime()) / 86400000)} يوم`
                      : '—'
                  }
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Save */}
        <Button
          label={isSaving ? 'جاري الحفظ...' : 'حفظ الإعدادات ✓'}
          variant="primary"
          onPress={saveSettings}
          disabled={isSaving}
        />

        {/* Logout */}
        <View style={styles.dangerRow}>
          <TouchableOpacity
            style={[styles.dangerBtn, { borderColor: colors.error }]}
            onPress={handleLogout}
          >
            <Text style={{ color: colors.error, fontFamily: Typography.fontFamily.arabic, fontWeight: '600' }}>
              تسجيل الخروج
            </Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: Spacing[16] }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen:         { flex: 1 },
  scroll:         { paddingHorizontal: Spacing[5], paddingTop: Spacing[4], gap: Spacing[4] },
  profileSection: { flexDirection: 'row', alignItems: 'center', gap: Spacing[4] },
  avatar:         { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  profileName:    { fontSize: Typography.fontSize.lg, fontWeight: '700', textAlign: 'right' },
  profileRole:    { fontSize: Typography.fontSize.sm, textAlign: 'right' },
  inviteCode:     { fontSize: Typography.fontSize.xs, textAlign: 'right' },
  section:        { borderRadius: Radius.xl, borderWidth: 1, padding: Spacing[5] },
  sectionTitle:   { fontSize: Typography.fontSize.md, fontWeight: '700', textAlign: 'right', marginBottom: Spacing[4] },
  themeRow:       { flexDirection: 'row', gap: Spacing[2] },
  themeChip:      { flex: 1, alignItems: 'center', gap: Spacing[1], paddingVertical: Spacing[3], borderRadius: Radius.lg, borderWidth: 1.5 },
  themeLabel:     { fontSize: Typography.fontSize.xs, fontWeight: '600' },
  themeModeLabel: { fontSize: Typography.fontSize.xs, fontWeight: '700', textAlign: 'right', marginBottom: 8 },
  row:            { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: Spacing[3], borderBottomWidth: 0.5 },
  rowLabel:       { fontSize: Typography.fontSize.base, fontWeight: '500' },
  partnerInfo:    { flexDirection: 'row', alignItems: 'center', gap: Spacing[3] },
  partnerAvatar:  { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  partnerName:    { fontSize: Typography.fontSize.base, fontWeight: '700', textAlign: 'right' },
  partnerStatus:  { fontSize: Typography.fontSize.sm, marginTop: 2, textAlign: 'right' },
  dangerRow:      { flexDirection: 'row' },
  dangerBtn:      { flex: 1, height: 48, borderRadius: Radius.lg, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
