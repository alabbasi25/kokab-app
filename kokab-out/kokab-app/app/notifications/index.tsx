// app/notifications/index.tsx
import React, { useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { useThemeStore }         from '../../store/theme.store';
import { useAuthStore }          from '../../store/auth.store';
import { useNotificationsStore } from '../../store/notifications.store';
import type { AppNotification }  from '../../store/notifications.store';
import { authFetch }             from '../../lib/firebase';
import { Typography, Spacing, Radius } from '../../constants/design-tokens';
import { Header }                from '../../components/shared/Header';
import { Button }                from '../../components/ui/Button';
import { EmptyState }            from '../../components/shared/EmptyState';

const TYPE_ICONS: Record<string, string> = {
  azkar_reminder:  '🕌',
  partner_message: '💬',
  session_invite:  '🤲',
  capsule_opening: '⏳',
  task_reminder:   '✅',
  achievement:     '🏆',
  arbitration:     '⚖️',
  default:         '🔔',
};

// ── Notification Item ─────────────────────────────────────────────────────────
const NotifItem: React.FC<{
  notif:    AppNotification;
  onRead:   () => void;
  onDelete: () => void;
}> = ({ notif, onRead, onDelete }) => {
  const { colors } = useThemeStore();
  const icon = TYPE_ICONS[notif.type] ?? TYPE_ICONS.default;

  return (
    <TouchableOpacity
      onPress={onRead}
      activeOpacity={0.85}
      style={[
        styles.notifItem,
        {
          backgroundColor: notif.read ? colors.bgCard    : colors.bgSurface,
          borderColor:     notif.read ? colors.border    : colors.primary,
          borderWidth:     notif.read ? 1 : 1.5,
        },
      ]}
    >
      <Text style={{ fontSize: 24, flexShrink: 0 }}>{icon}</Text>
      <View style={{ flex: 1, gap: Spacing[1] }}>
        <Text style={[styles.notifTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
          {notif.title}
        </Text>
        <Text style={[styles.notifBody, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>
          {notif.body}
        </Text>
        <Text style={[styles.notifTime, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
          {new Date(notif.createdAt).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
      {!notif.read && (
        <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />
      )}
      <TouchableOpacity onPress={onDelete} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <Text style={{ color: colors.error, fontSize: Typography.fontSize.base }}>✕</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
};

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function NotificationsScreen() {
  const { colors }      = useThemeStore();
  const { firebaseUid } = useAuthStore();
  const store           = useNotificationsStore();

  const fetchNotifications = useCallback(async () => {
    if (!firebaseUid) return;
    store.setLoading(true);
    try {
      const res  = await authFetch('/api/notifications');
      const data = await res.json();
      if (res.ok && Array.isArray(data.data)) {
        store.setNotifications(data.data);
      }
    } catch {
      // استخدم الإشعارات المخزنة محلياً في حالة عدم الاتصال
    } finally {
      store.setLoading(false);
    }
  }, [firebaseUid]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgDeep }]}>
      <Header
        title={`الإشعارات${store.unreadCount > 0 ? ` (${store.unreadCount})` : ''}`}
        showBack={true}
        rightActions={
          store.unreadCount > 0 ? (
            <TouchableOpacity onPress={store.markAllRead} style={{ padding: Spacing[2] }}>
              <Text style={[styles.markAll, { color: colors.primary, fontFamily: Typography.fontFamily.arabic }]}>
                قراءة الكل
              </Text>
            </TouchableOpacity>
          ) : undefined
        }
      />

      {store.isLoading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: Spacing[10] }} />
      ) : store.notifications.length === 0 ? (
        <EmptyState
          icon="🔔"
          title="لا توجد إشعارات"
          subtitle="ستظهر هنا إشعاراتك الجديدة"
        />
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {store.notifications.map((notif) => (
            <NotifItem
              key={notif.id}
              notif={notif}
              onRead={() => store.markRead(notif.id)}
              onDelete={() => store.deleteNotification(notif.id)}
            />
          ))}
          <Button
            label="مسح كل الإشعارات"
            variant="ghost"
            size="sm"
            onPress={store.clearAll}
            style={{ marginTop: Spacing[4] }}
          />
          <View style={{ height: Spacing[8] }} />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen:     { flex: 1 },
  scroll:     { padding: Spacing[5], gap: Spacing[3] },
  notifItem:  { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing[3], borderRadius: Radius.lg, padding: Spacing[4] },
  notifTitle: { fontSize: Typography.fontSize.base, fontWeight: '700', textAlign: 'right' },
  notifBody:  { fontSize: Typography.fontSize.sm, textAlign: 'right' },
  notifTime:  { fontSize: Typography.fontSize.xs, textAlign: 'right' },
  unreadDot:  { width: 8, height: 8, borderRadius: Radius.full, marginTop: Spacing[2] },
  markAll:    { fontSize: Typography.fontSize.sm, fontWeight: '600' },
});
