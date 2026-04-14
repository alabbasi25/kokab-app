// app/goals/index.tsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, StatusBar, Modal, TextInput, Alert,
} from 'react-native';
import { useThemeStore } from '../../store/theme.store';
import { useGoalsStore, Goal, GoalCategory } from '../../store/goals.store';
import { Typography, Spacing, Radius } from '../../constants/design-tokens';
import { Card } from '../../components/ui/Card';
import { Button, FAB } from '../../components/ui/Button';
import { PrivacyBadge } from '../../components/ui/PrivacyBadge';
import { PrivacySelector } from '../../components/ui/PrivacySelector';
import { Header } from '../../components/shared/Header';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { VisibilityMode } from '../../shared/types/privacy';
import { useAuthStore } from '../../store/auth.store';
import { authFetch } from '../../lib/firebase';

const CATEGORIES: { key: GoalCategory | 'all'; icon: string; label: string }[] = [
  { key: 'all',        icon: '🌟', label: 'الكل' },
  { key: 'spiritual',  icon: '🕌', label: 'ديني' },
  { key: 'health',     icon: '💪', label: 'صحي' },
  { key: 'financial',  icon: '💰', label: 'مالي' },
  { key: 'education',  icon: '📚', label: 'تعليم' },
  { key: 'family',     icon: '👨‍👩‍👧', label: 'عائلة' },
  { key: 'personal',   icon: '👤', label: 'شخصي' },
];

// ── Goal Card ─────────────────────────────────────────────────────────────────
const GoalCard: React.FC<{ goal: Goal; onToggleMilestone: (mId: string) => void; onDelete: () => void }> = ({
  goal, onToggleMilestone, onDelete,
}) => {
  const { colors } = useThemeStore();
  const [expanded, setExpanded] = useState(false);
  const statusColor = goal.status === 'completed' ? colors.success : goal.status === 'paused' ? colors.warning : colors.primary;

  return (
    <Card onPress={() => setExpanded(!expanded)} style={styles.goalCard}>
      {/* Header */}
      <View style={styles.goalHeader}>
        <View style={styles.goalHeaderLeft}>
          <PrivacyBadge mode={goal.visibility} />
          <Text style={[styles.goalPct, { color: statusColor, fontFamily: Typography.fontFamily.arabic }]}>
            {goal.progress}%
          </Text>
        </View>
        <View style={styles.goalHeaderRight}>
          <Text style={{ fontSize: 28 }}>{goal.icon}</Text>
          <View>
            <Text style={[styles.goalTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
              {goal.title}
            </Text>
            {goal.description ? (
              <Text style={[styles.goalDesc, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
                {goal.description}
              </Text>
            ) : null}
          </View>
        </View>
      </View>

      {/* Progress */}
      <ProgressBar value={goal.progress} height={8} color={statusColor} style={{ marginVertical: Spacing[3] }} />

      {/* Stats */}
      <View style={styles.goalStats}>
        <Text style={[styles.goalStat, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
          {goal.current} / {goal.target} {goal.unit}
        </Text>
        {goal.deadline ? (
          <Text style={[styles.goalStat, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
            📅 {goal.deadline}
          </Text>
        ) : null}
      </View>

      {/* Milestones (expanded) */}
      {expanded && goal.milestones.length > 0 && (
        <View style={[styles.milestones, { borderTopColor: colors.border }]}>
          <Text style={[styles.milestonesTitle, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>
            المراحل
          </Text>
          {goal.milestones.map((m) => (
            <TouchableOpacity
              key={m.id}
              onPress={() => onToggleMilestone(m.id)}
              style={styles.milestoneItem}
            >
              <Text style={[styles.milestoneText, {
                color: m.done ? colors.textMuted : colors.textPrimary,
                fontFamily: Typography.fontFamily.arabic,
                textDecorationLine: m.done ? 'line-through' : 'none',
              }]}>
                {m.title}
              </Text>
              <View style={[styles.mileCheck, { backgroundColor: m.done ? colors.success : 'transparent', borderColor: m.done ? colors.success : colors.border }]}>
                {m.done ? <Text style={{ color: '#FFF', fontSize: 10 }}>✓</Text> : null}
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Delete */}
      {expanded && (
        <TouchableOpacity onPress={onDelete} style={[styles.deleteBtn, { borderColor: colors.error }]}>
          <Text style={{ color: colors.error, fontFamily: Typography.fontFamily.arabic, fontSize: Typography.fontSize.sm, fontWeight: '600' }}>
            🗑 حذف الهدف
          </Text>
        </TouchableOpacity>
      )}
    </Card>
  );
};

// ── Add Goal Modal ────────────────────────────────────────────────────────────
interface AddGoalModalProps { visible: boolean; onClose: () => void }

const AddGoalModal: React.FC<AddGoalModalProps> = ({ visible, onClose }) => {
  const { colors } = useThemeStore();
  const { addGoal } = useGoalsStore();
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [category, setCategory] = useState<GoalCategory>('personal');
  const [target, setTarget] = useState('');
  const [unit, setUnit] = useState('');
  const [icon, setIcon] = useState('🎯');
  const [visibility, setVisibility] = useState<VisibilityMode>('private');

  const icons = ['🎯', '📖', '💪', '💰', '🕌', '🏃', '📚', '🌟', '🏠', '❤️'];

  const handleAdd = () => {
    if (!title.trim() || !target) { Alert.alert('تنبيه', 'يرجى تعبئة العنوان والهدف'); return; }
    addGoal({
      title: title.trim(),
      description: desc.trim() || undefined,
      category,
      status: 'active',
      target: parseFloat(target),
      current: 0,
      unit: unit || 'وحدة',
      visibility,
      ownerId: 'user1',
      milestones: [],
      icon,
    });
    setTitle(''); setDesc(''); setTarget(''); setUnit(''); setIcon('🎯');
    onClose();
  };

  const cats = CATEGORIES.filter((c) => c.key !== 'all');

  return (
    <Modal visible={visible} transparent animationType="slide">
      <TouchableOpacity style={styles.modalOverlay} onPress={onClose} activeOpacity={1}>
        <TouchableOpacity activeOpacity={1} style={[styles.modalSheet, { backgroundColor: colors.bgCard }]}>
          <View style={[styles.dragHandle, { backgroundColor: colors.border }]} />
          <Text style={[styles.modalTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
            هدف جديد 🎯
          </Text>

          {/* Icon picker */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing[2], paddingVertical: 4 }}>
            {icons.map((ic) => (
              <TouchableOpacity key={ic} onPress={() => setIcon(ic)}
                style={[styles.iconPick, { backgroundColor: icon === ic ? colors.primary : colors.bgSurface, borderColor: icon === ic ? colors.primary : colors.border }]}>
                <Text style={{ fontSize: 22 }}>{ic}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <TextInput value={title} onChangeText={setTitle} placeholder="عنوان الهدف" placeholderTextColor={colors.textMuted}
            style={[styles.modalInput, { backgroundColor: colors.bgSurface, color: colors.textPrimary, borderColor: colors.border, fontFamily: Typography.fontFamily.arabic }]}
            textAlign="right" />

          <TextInput value={desc} onChangeText={setDesc} placeholder="وصف اختياري" placeholderTextColor={colors.textMuted}
            style={[styles.modalInput, { backgroundColor: colors.bgSurface, color: colors.textPrimary, borderColor: colors.border, fontFamily: Typography.fontFamily.arabic }]}
            textAlign="right" />

          <View style={{ flexDirection: 'row', gap: Spacing[3] }}>
            <TextInput value={target} onChangeText={setTarget} placeholder="الهدف (رقم)" placeholderTextColor={colors.textMuted}
              style={[styles.modalInput, { flex: 1, backgroundColor: colors.bgSurface, color: colors.textPrimary, borderColor: colors.border, fontFamily: Typography.fontFamily.arabic }]}
              textAlign="right" keyboardType="numeric" />
            <TextInput value={unit} onChangeText={setUnit} placeholder="الوحدة" placeholderTextColor={colors.textMuted}
              style={[styles.modalInput, { flex: 1, backgroundColor: colors.bgSurface, color: colors.textPrimary, borderColor: colors.border, fontFamily: Typography.fontFamily.arabic }]}
              textAlign="right" />
          </View>

          {/* Category */}
          <Text style={[styles.fieldLabel, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>الفئة</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing[2], paddingVertical: 4 }}>
            {cats.map((c) => (
              <TouchableOpacity key={c.key} onPress={() => setCategory(c.key as GoalCategory)}
                style={[styles.chip, { backgroundColor: category === c.key ? colors.primary : colors.bgSurface, borderColor: category === c.key ? colors.primary : colors.border }]}>
                <Text style={{ fontSize: 14 }}>{c.icon}</Text>
                <Text style={[styles.chipLabel, { color: category === c.key ? '#FFF' : colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>{c.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Privacy */}
          <Text style={[styles.fieldLabel, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>الخصوصية</Text>
          <PrivacySelector value={visibility} onChange={setVisibility} />

          <View style={styles.modalActions}>
            <Button label="إلغاء" variant="secondary" onPress={onClose} style={{ flex: 1 }} />
            <Button label="إنشاء" variant="primary" onPress={handleAdd} style={{ flex: 1 }} />
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function GoalsScreen() {
  const { colors } = useThemeStore();
  const { user } = useAuthStore();
  const { goals, selectedCategory, setSelectedCategory, toggleMilestone, deleteGoal, setGoals } = useGoalsStore();
  const [showAddModal, setShowAddModal] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    const load = async () => {
      try {
        const res  = await authFetch('/api/goals');
        const data = await res.json();
        if (Array.isArray(data.data)) setGoals(data.data);
      } catch {}
    };
    load();
  }, [user?.id]);

  const filteredGoals = selectedCategory === 'all'
    ? goals
    : goals.filter((g) => g.category === selectedCategory);

  const activeCount = goals.filter((g) => g.status === 'active').length;
  const completedCount = goals.filter((g) => g.status === 'completed').length;
  const avgProgress = goals.length > 0
    ? Math.round(goals.reduce((s, g) => s + g.progress, 0) / goals.length)
    : 0;

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgDeep }]}>
      <StatusBar barStyle="light-content" />
      <Header
        title="الأهداف"
        rightActions={
          <TouchableOpacity onPress={() => setShowAddModal(true)} style={[styles.headerBtn, { backgroundColor: colors.bgSurface }]}>
            <Text style={{ color: colors.primary, fontSize: 20, fontWeight: '700' }}>+</Text>
          </TouchableOpacity>
        }
      />

      {/* Summary stats */}
      <View style={[styles.statsRow, { borderBottomColor: colors.border }]}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary, fontFamily: Typography.fontFamily.arabic }]}>{avgProgress}%</Text>
          <Text style={[styles.statLabel, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>متوسط التقدم</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>{activeCount}</Text>
          <Text style={[styles.statLabel, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>هدف نشط</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.success, fontFamily: Typography.fontFamily.arabic }]}>{completedCount}</Text>
          <Text style={[styles.statLabel, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>مكتمل</Text>
        </View>
      </View>

      {/* Category filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryRow}
      >
        {CATEGORIES.map((c) => (
          <TouchableOpacity
            key={c.key}
            onPress={() => setSelectedCategory(c.key)}
            style={[
              styles.catChip,
              {
                backgroundColor: selectedCategory === c.key ? colors.primary : colors.bgSurface,
                borderColor: selectedCategory === c.key ? colors.primary : colors.border,
              },
            ]}
          >
            <Text style={{ fontSize: 14 }}>{c.icon}</Text>
            <Text style={[styles.catLabel, { color: selectedCategory === c.key ? '#FFF' : colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>
              {c.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {filteredGoals.length === 0 ? (
          <View style={styles.empty}>
            <Text style={{ fontSize: 48 }}>🎯</Text>
            <Text style={[styles.emptyText, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
              لا توجد أهداف
            </Text>
            <Text style={[styles.emptySub, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
              ابدأ بإنشاء هدفك الأول!
            </Text>
            <Button label="إضافة هدف" onPress={() => setShowAddModal(true)} style={{ marginTop: Spacing[5] }} />
          </View>
        ) : (
          filteredGoals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              onToggleMilestone={(mId) => toggleMilestone(goal.id, mId)}
              onDelete={() => deleteGoal(goal.id)}
            />
          ))
        )}
        <View style={{ height: 120 }} />
      </ScrollView>

      <FAB
        icon={<Text style={{ color: '#FFF', fontSize: 28, fontWeight: '300' }}>+</Text>}
        onPress={() => setShowAddModal(true)}
        style={styles.fab}
      />

      <AddGoalModal visible={showAddModal} onClose={() => setShowAddModal(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  headerBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },

  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: Spacing[4],
    borderBottomWidth: 1,
    paddingHorizontal: Spacing[5],
  },
  statItem: { alignItems: 'center', gap: 4 },
  statValue: { fontSize: Typography.fontSize.xl, fontWeight: '800' },
  statLabel: { fontSize: Typography.fontSize.xs },
  statDivider: { width: 1, height: 36 },

  categoryRow: { flexDirection: 'row', paddingHorizontal: Spacing[5], paddingVertical: Spacing[3], gap: Spacing[2] },
  catChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: Spacing[3], paddingVertical: Spacing[2], borderRadius: Radius.full, borderWidth: 1.5 },
  catLabel: { fontSize: Typography.fontSize.sm, fontWeight: '600' },

  scroll: { paddingHorizontal: Spacing[5], paddingTop: Spacing[3] },

  goalCard: { marginBottom: Spacing[4] },
  goalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  goalHeaderRight: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing[3], flex: 1 },
  goalHeaderLeft: { alignItems: 'flex-end', gap: Spacing[2] },
  goalTitle: { fontSize: Typography.fontSize.md, fontWeight: '700', textAlign: 'right' },
  goalDesc: { fontSize: Typography.fontSize.sm, textAlign: 'right', marginTop: 2 },
  goalPct: { fontSize: Typography.fontSize.md, fontWeight: '800' },
  goalStats: { flexDirection: 'row', justifyContent: 'space-between' },
  goalStat: { fontSize: Typography.fontSize.sm },

  milestones: { marginTop: Spacing[4], paddingTop: Spacing[4], borderTopWidth: 1, gap: Spacing[3] },
  milestonesTitle: { fontSize: Typography.fontSize.sm, fontWeight: '700', textAlign: 'right', marginBottom: Spacing[1] },
  milestoneItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3] },
  milestoneText: { flex: 1, fontSize: Typography.fontSize.base, textAlign: 'right' },
  mileCheck: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  deleteBtn: { marginTop: Spacing[3], padding: Spacing[3], borderRadius: Radius.md, borderWidth: 1, alignItems: 'center' },

  empty: { alignItems: 'center', paddingVertical: 60, gap: Spacing[3] },
  emptyText: { fontSize: Typography.fontSize.xl, fontWeight: '700' },
  emptySub: { fontSize: Typography.fontSize.base },

  fab: { position: 'absolute', bottom: 100, end: Spacing[5] }, // RTL: end = يمين الشاشة

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: Radius['2xl'], borderTopRightRadius: Radius['2xl'], padding: Spacing[6], paddingBottom: Spacing[10], gap: Spacing[4] },
  dragHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: Spacing[2] },
  modalTitle: { fontSize: Typography.fontSize.xl, fontWeight: '700', textAlign: 'right' },
  iconPick: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  modalInput: { height: 52, borderRadius: Radius.lg, borderWidth: 1.5, paddingHorizontal: Spacing[4], fontSize: Typography.fontSize.base },
  fieldLabel: { fontSize: Typography.fontSize.sm, fontWeight: '600', textAlign: 'right' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: Spacing[3], paddingVertical: Spacing[2], borderRadius: Radius.full, borderWidth: 1.5 },
  chipLabel: { fontSize: Typography.fontSize.sm, fontWeight: '600' },
  modalActions: { flexDirection: 'row', gap: Spacing[3], marginTop: Spacing[2] },
});
