// app/capsules/index.tsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator,
} from 'react-native';
import Animated, {
  useSharedValue, useAnimatedStyle, withSpring, withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useThemeStore }     from '../../store/theme.store';
import { useAuthStore }      from '../../store/auth.store';
import { authFetch }         from '../../lib/firebase';
import { useCapsulesStore }  from '../../store/capsules.store';
import type { Capsule, CapsuleStatus } from '../../store/capsules.store';
import { Typography, Spacing, Radius, Duration } from '../../constants/design-tokens';
import { Header }            from '../../components/shared/Header';
import { InnerTabBar }       from '../../components/shared/InnerTabBar';
import { Card }              from '../../components/ui/Card';
import { Button }            from '../../components/ui/Button';
import { DatePicker }        from '../../components/ui/DatePicker';
import { PrivacySelector }   from '../../components/ui/PrivacySelector';
import { EmptyState }        from '../../components/shared/EmptyState';
import type { VisibilityMode } from '../../shared/types/privacy';

const OCCASIONS = [
  { key: 'anniversary', icon: '💕', label: 'ذكرى سنوية' },
  { key: 'birthday',    icon: '🎂', label: 'عيد ميلاد'  },
  { key: 'eid',         icon: '🌙', label: 'عيد'         },
  { key: 'new_year',    icon: '🎆', label: 'رأس السنة'   },
  { key: 'custom',      icon: '✨', label: 'مناسبة خاصة' },
];

// ── Capsule Card ──────────────────────────────────────────────────────────────
const CapsuleCard: React.FC<{
  capsule:  Capsule;
  status:   CapsuleStatus;
  onOpen:   () => void;
  onDelete: () => void;
}> = ({ capsule, status, onOpen, onDelete }) => {
  const { colors } = useThemeStore();
  const shakeX     = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shakeX.value }] }));

  const daysLeft = Math.ceil(
    (new Date(capsule.openDate).getTime() - Date.now()) / 86400000
  );

  const handleTap = () => {
    if (status === 'locked') {
      shakeX.value = withSpring(6, { damping: 2 });
      setTimeout(() => { shakeX.value = withSpring(0); }, 400);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
  };

  const statusColors: Record<CapsuleStatus, string> = {
    locked: colors.textMuted,
    ready:  colors.accent,
    opened: colors.success,
  };

  const statusIcons: Record<CapsuleStatus, string> = {
    locked: '🔒',
    ready:  '🔓',
    opened: '📖',
  };

  return (
    <Animated.View style={shakeStyle}>
      <TouchableOpacity onPress={handleTap} activeOpacity={0.85}>
        <Card style={{ marginHorizontal: Spacing[5], marginBottom: Spacing[3] }}>
          <View style={styles.capsuleHeader}>
            <Text style={{ fontSize: 24 }}>{statusIcons[status]}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.capsuleTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
                {capsule.title}
              </Text>
              <Text style={[styles.capsuleDate, { color: statusColors[status], fontFamily: Typography.fontFamily.arabic }]}>
                {status === 'locked'  && `تُفتح بعد ${daysLeft} يوم — ${new Date(capsule.openDate).toLocaleDateString('ar-SA')}`}
                {status === 'ready'   && '✨ حان وقت الفتح!'}
                {status === 'opened'  && `فُتحت: ${capsule.openedAt ? new Date(capsule.openedAt).toLocaleDateString('ar-SA') : ''}`}
              </Text>
            </View>
            <TouchableOpacity onPress={onDelete} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={{ color: colors.error, fontSize: Typography.fontSize.base }}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.occasionBadge, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
            <Text style={{ fontSize: 12 }}>
              {OCCASIONS.find((o) => o.key === capsule.occasion)?.icon ?? '✨'}
            </Text>
            <Text style={[styles.occasionLabel, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>
              {OCCASIONS.find((o) => o.key === capsule.occasion)?.label ?? capsule.occasion}
            </Text>
          </View>

          {status === 'opened' && (
            <View style={[styles.messagePreview, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
              <Text style={[styles.messageText, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
                {capsule.message}
              </Text>
            </View>
          )}

          {status === 'ready' && (
            <Button
              label="افتح الكبسولة 💫"
              variant="primary"
              size="sm"
              onPress={onOpen}
              style={{ marginTop: Spacing[3] }}
            />
          )}
        </Card>
      </TouchableOpacity>
    </Animated.View>
  );
};

// ── Add Capsule Form ──────────────────────────────────────────────────────────
const AddCapsuleForm: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { colors }            = useThemeStore();
  const { user, firebaseUid } = useAuthStore();
  const store                 = useCapsulesStore();

  const [title, setTitle]       = useState('');
  const [message, setMessage]   = useState('');
  const [openDate, setOpenDate] = useState('');
  const [occasion, setOccasion] = useState('anniversary');
  const [visibility, setVisibility] = useState<VisibilityMode>('shared');

  const save = () => {
    if (!title.trim() || !message.trim() || !openDate.trim()) {
      Alert.alert('', 'أدخل العنوان والرسالة وتاريخ الفتح');
      return;
    }
    const dateObj = new Date(openDate);
    if (isNaN(dateObj.getTime()) || dateObj <= new Date()) {
      Alert.alert('', 'تاريخ الفتح يجب أن يكون في المستقبل');
      return;
    }
    store.addCapsule({
      id:          Date.now().toString(),
      coupleId:    user?.coupleId ?? '',
      ownerId:     firebaseUid ?? '',
      title:       title.trim(),
      message:     message.trim(),
      imageUrl:    null,
      openDate:    dateObj.toISOString(),
      opened:      false,
      openedAt:    null,
      visibility,
      aiSuggested: false,
      occasion,
      createdAt:   Date.now(),
    });
    onClose();
  };

  return (
    <Card style={{ margin: Spacing[5] }}>
      <Text style={[styles.formTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
        ⏳ كبسولة زمنية جديدة
      </Text>

      <TextInput
        value={title} onChangeText={setTitle}
        placeholder="عنوان الكبسولة..." placeholderTextColor={colors.textMuted}
        style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, fontFamily: Typography.fontFamily.arabic }]}
        textAlign="right"
      />

      <DatePicker
        label="تاريخ الفتح"
        value={openDate}
        onChange={setOpenDate}
        icon={<Text style={{ fontSize: 16 }}>⏳</Text>}
        minYear={new Date().getFullYear()}
        maxYear={new Date().getFullYear() + 30}
        placeholder="اختر تاريخ فتح الكبسولة"
      />

      <Text style={[styles.label, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>المناسبة</Text>
      <View style={styles.chipRow}>
        {OCCASIONS.map((occ) => (
          <TouchableOpacity
            key={occ.key}
            onPress={() => setOccasion(occ.key)}
            style={[styles.chip, {
              backgroundColor: occasion === occ.key ? colors.primary : colors.bgSurface,
              borderColor:     occasion === occ.key ? colors.primary : colors.border,
            }]}
          >
            <Text style={{ fontSize: 14 }}>{occ.icon}</Text>
            <Text style={[styles.chipLabel, {
              color:      occasion === occ.key ? '#FFF' : colors.textPrimary,
              fontFamily: Typography.fontFamily.arabic,
            }]}>{occ.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TextInput
        value={message} onChangeText={setMessage}
        placeholder="اكتب رسالتك للمستقبل..." placeholderTextColor={colors.textMuted}
        style={[styles.input, {
          color: colors.textPrimary, borderColor: colors.border,
          fontFamily: Typography.fontFamily.arabic, height: 120,
        }]}
        textAlign="right" multiline
      />

      <PrivacySelector value={visibility} onChange={setVisibility} />

      <View style={styles.actionRow}>
        <Button label="إنشاء الكبسولة ⏳" variant="primary" size="sm" onPress={save} />
        <Button label="إلغاء" variant="secondary" size="sm" onPress={onClose} />
      </View>
    </Card>
  );
};

// ── Open Capsule Modal ────────────────────────────────────────────────────────
const OpenCapsuleModal: React.FC<{
  capsule:   Capsule;
  onClose:   () => void;
  onConfirm: () => void;
}> = ({ capsule, onClose, onConfirm }) => {
  const { colors } = useThemeStore();
  const scale      = useSharedValue(0.7);
  const opacity    = useSharedValue(0);

  React.useEffect(() => {
    scale.value   = withSpring(1, { damping: 12 });
    opacity.value = withTiming(1, { duration: Duration.medium });
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity:   opacity.value,
  }));

  return (
    <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
      <Animated.View style={[animStyle, styles.modalBox, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Text style={{ fontSize: 56, textAlign: 'center' }}>💫</Text>
        <Text style={[styles.modalTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
          {capsule.title}
        </Text>
        <Text style={[styles.modalMessage, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>
          {capsule.message}
        </Text>
        <View style={styles.actionRow}>
          <Button label="أغلق" variant="ghost" size="sm" onPress={onClose} />
          <Button label="فتح الكبسولة ✨" variant="primary" size="sm" onPress={onConfirm} />
        </View>
      </Animated.View>
    </View>
  );
};

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function CapsulesScreen() {
  const { colors } = useThemeStore();
  const store      = useCapsulesStore();
  const { user }   = useAuthStore();
  const [activeTab, setActiveTab]           = useState('ready');
  const [showAdd, setShowAdd]               = useState(false);
  const [openingCapsule, setOpeningCapsule] = useState<Capsule | null>(null);

  useEffect(() => {
    if (!user?.coupleId) return;
    authFetch(`/api/capsules?coupleId=${user.coupleId}`)
      .then((r) => r.json())
      .then((d) => { if (Array.isArray(d.data)) store.setCapsules(d.data); })
      .catch(() => {});
  }, [user?.coupleId]);

  const readyCapsules  = store.getReadyCapsules();
  const lockedCapsules = store.getLockedCapsules();
  const openedCapsules = store.getOpenedCapsules();

  const currentList =
    activeTab === 'ready'  ? readyCapsules  :
    activeTab === 'locked' ? lockedCapsules :
    openedCapsules;

  const TABS = [
    { key: 'ready',  icon: '🔓', label: `جاهزة (${readyCapsules.length})`  },
    { key: 'locked', icon: '🔒', label: `مغلقة (${lockedCapsules.length})` },
    { key: 'opened', icon: '📖', label: `مفتوحة (${openedCapsules.length})` },
  ];

  const confirmOpen = async (capsule: Capsule) => {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    store.updateCapsule(capsule.id, {
      opened:   true,
      openedAt: new Date().toISOString(),
    });
    setOpeningCapsule(null);
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgDeep }]}>
      <Header
        title="الكبسولات الزمنية ⏳"
        showBack={false}
        rightActions={
          <TouchableOpacity onPress={() => setShowAdd(true)} style={{ padding: Spacing[2] }}>
            <Text style={{ color: colors.primary, fontSize: 22, fontWeight: '700' }}>+</Text>
          </TouchableOpacity>
        }
      />

      <InnerTabBar tabs={TABS} activeKey={activeTab} onChange={setActiveTab} />

      <ScrollView
        contentContainerStyle={{ paddingBottom: Spacing[16], paddingTop: Spacing[4] }}
        showsVerticalScrollIndicator={false}
      >
        {showAdd && <AddCapsuleForm onClose={() => setShowAdd(false)} />}

        {store.isLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: Spacing[8] }} />
        ) : currentList.length === 0 ? (
          <EmptyState
            icon={activeTab === 'ready' ? '🔓' : activeTab === 'locked' ? '🔒' : '📖'}
            title={
              activeTab === 'ready'  ? 'لا توجد كبسولات جاهزة'  :
              activeTab === 'locked' ? 'لا توجد كبسولات مغلقة'  :
              'لم تُفتح أي كبسولة بعد'
            }
            subtitle={activeTab !== 'opened' ? 'اضغط + لإنشاء أول كبسولة زمنية لكما' : undefined}
          />
        ) : (
          currentList.map((capsule) => (
            <CapsuleCard
              key={capsule.id}
              capsule={capsule}
              status={store.getStatus(capsule)}
              onOpen={() => setOpeningCapsule(capsule)}
              onDelete={() =>
                Alert.alert('حذف الكبسولة', 'هل تريد حذف هذه الكبسولة؟', [
                  { text: 'إلغاء', style: 'cancel' },
                  { text: 'حذف', style: 'destructive', onPress: () => store.deleteCapsule(capsule.id) },
                ])
              }
            />
          ))
        )}
      </ScrollView>

      {openingCapsule && (
        <OpenCapsuleModal
          capsule={openingCapsule}
          onClose={() => setOpeningCapsule(null)}
          onConfirm={() => confirmOpen(openingCapsule)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen:         { flex: 1 },
  formTitle:      { fontSize: Typography.fontSize.md, fontWeight: '700', textAlign: 'right', marginBottom: Spacing[4] },
  input:          { borderWidth: 1, borderRadius: Radius.md, padding: Spacing[3], fontSize: Typography.fontSize.base, marginBottom: Spacing[3] },
  label:          { fontSize: Typography.fontSize.sm, fontWeight: '600', textAlign: 'right', marginBottom: Spacing[2] },
  chipRow:        { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing[2], justifyContent: 'flex-end', marginBottom: Spacing[3] },
  chip:           { flexDirection: 'row', alignItems: 'center', gap: Spacing[1], borderRadius: Radius.full, borderWidth: 1, paddingHorizontal: Spacing[3], paddingVertical: Spacing[2] },
  chipLabel:      { fontSize: Typography.fontSize.xs },
  actionRow:      { flexDirection: 'row', gap: Spacing[3], justifyContent: 'flex-end', marginTop: Spacing[3] },
  capsuleHeader:  { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing[3], marginBottom: Spacing[3] },
  capsuleTitle:   { fontSize: Typography.fontSize.base, fontWeight: '700' },
  capsuleDate:    { fontSize: Typography.fontSize.sm, marginTop: Spacing[1] },
  occasionBadge:  { flexDirection: 'row', alignItems: 'center', gap: Spacing[2], alignSelf: 'flex-end', borderRadius: Radius.full, borderWidth: 1, paddingHorizontal: Spacing[3], paddingVertical: Spacing[1] },
  occasionLabel:  { fontSize: Typography.fontSize.xs },
  messagePreview: { borderRadius: Radius.md, borderWidth: 1, padding: Spacing[4], marginTop: Spacing[3] },
  messageText:    { fontSize: Typography.fontSize.base, lineHeight: 26, textAlign: 'right' },
  modalOverlay:   { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', zIndex: 999 },
  modalBox:       { width: '88%', borderRadius: Radius['2xl'], borderWidth: 1, padding: Spacing[6], gap: Spacing[4] },
  modalTitle:     { fontSize: Typography.fontSize.xl, fontWeight: '800', textAlign: 'center' },
  modalMessage:   { fontSize: Typography.fontSize.base, lineHeight: 26, textAlign: 'center' },
});
