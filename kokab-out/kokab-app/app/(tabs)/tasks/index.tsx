// app/(tabs)/tasks/index.tsx
import React, { useState, useCallback, useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useThemeStore } from '../../../store/theme.store';
import { useTasksStore, Task, TaskCategory, RepeatType } from '../../../store/tasks.store';
import { useAuthStore } from '../../../store/auth.store';
import { authFetch } from '../../../lib/firebase';
import { Typography, Spacing, Radius } from '../../../constants/design-tokens';
import { Card } from '../../../components/ui/Card';
import { Button, FAB } from '../../../components/ui/Button';
import { PrivacyBadge } from '../../../components/ui/PrivacyBadge';
import { PrivacySelector } from '../../../components/ui/PrivacySelector';
import { InnerTabBar } from '../../../components/shared/InnerTabBar';
import { VisibilityMode } from '../../../shared/types/privacy';

// ── Prayer Item ───────────────────────────────────────────────────────────────
const PrayerItem: React.FC<{ name: string; arabicName: string; time: string; done: boolean; onToggle: () => void }> = ({
  arabicName, time, done, onToggle,
}) => {
  const { colors } = useThemeStore();
  return (
    <TouchableOpacity
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onToggle();
      }}
      style={[
        styles.prayerItem,
        {
          backgroundColor: colors.bgSurface,
          borderColor: done ? colors.success : colors.border,
        },
      ]}
      activeOpacity={0.85}
    >
      <Text style={[styles.prayerTime, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
        {time}
      </Text>
      <Text style={[styles.prayerName, { color: done ? colors.textMuted : colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
        {arabicName}
      </Text>
      <View
        style={[
          styles.prayerCheck,
          { backgroundColor: done ? colors.success : 'transparent', borderColor: done ? colors.success : colors.border },
        ]}
      >
        {done ? <Text style={{ color: '#FFF', fontSize: 12 }}>✓</Text> : null}
      </View>
    </TouchableOpacity>
  );
};

// ── Task Item ─────────────────────────────────────────────────────────────────
const TaskItem: React.FC<{ task: Task; onToggle: () => void; onDelete: () => void }> = ({
  task, onToggle, onDelete,
}) => {
  const { colors } = useThemeStore();
  const [showMenu, setShowMenu] = useState(false);

  const categoryIcons: Record<TaskCategory, string> = {
    worship: '🕌',
    work: '💼',
    home: '🏠',
    personal: '👤',
  };

  const repeatLabels: Record<RepeatType, string> = {
    none: '',
    daily: 'يومي',
    weekly: 'أسبوعي',
    monthly: 'شهري',
  };

  return (
    <View
      style={[
        styles.taskItem,
        {
          backgroundColor: colors.bgCard,
          borderColor: task.completed ? colors.success : colors.border,
        },
      ]}
    >
      <TouchableOpacity
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onToggle();
        }}
        style={[
          styles.taskCheck,
          { backgroundColor: task.completed ? colors.success : 'transparent', borderColor: task.completed ? colors.success : colors.border },
        ]}
      >
        {task.completed ? <Text style={{ color: '#FFF', fontSize: 14 }}>✓</Text> : null}
      </TouchableOpacity>

      <View style={styles.taskBody}>
        <Text
          style={[
            styles.taskTitle,
            {
              color: task.completed ? colors.textMuted : colors.textPrimary,
              fontFamily: Typography.fontFamily.arabic,
              textDecorationLine: task.completed ? 'line-through' : 'none',
            },
          ]}
        >
          {categoryIcons[task.category]} {task.title}
        </Text>
        <View style={styles.taskMeta}>
          {task.time ? (
            <Text style={[styles.taskMetaText, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
              🕐 {task.time}
            </Text>
          ) : null}
          {task.repeat !== 'none' ? (
            <Text style={[styles.taskMetaText, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
              🔄 {repeatLabels[task.repeat]}
            </Text>
          ) : null}
          <PrivacyBadge mode={task.visibility} />
        </View>
      </View>

      <TouchableOpacity onPress={() => setShowMenu(true)} style={styles.taskMenu}>
        <Text style={{ color: colors.textMuted, fontSize: 20 }}>⋮</Text>
      </TouchableOpacity>

      {/* Simple inline menu */}
      <Modal visible={showMenu} transparent animationType="fade">
        <TouchableOpacity style={styles.menuOverlay} onPress={() => setShowMenu(false)}>
          <View style={[styles.menuBox, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => { setShowMenu(false); onDelete(); }}
            >
              <Text style={{ color: colors.error, fontFamily: Typography.fontFamily.arabic, fontSize: Typography.fontSize.base }}>
                🗑 حذف
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.menuItem} onPress={() => setShowMenu(false)}>
              <Text style={{ color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic, fontSize: Typography.fontSize.base }}>
                ✏️ تعديل
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

// ── Add Task Modal ────────────────────────────────────────────────────────────
interface AddTaskModalProps {
  visible: boolean;
  onClose: () => void;
  onAdd: (task: Omit<Task, 'id' | 'createdAt'>) => void;
}

const AddTaskModal: React.FC<AddTaskModalProps> = ({ visible, onClose, onAdd }) => {
  const { colors } = useThemeStore();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TaskCategory>('personal');
  const [time, setTime] = useState('');
  const [repeat, setRepeat] = useState<RepeatType>('none');
  const [visibility, setVisibility] = useState<VisibilityMode>('private');

  const categories: { key: TaskCategory; icon: string; label: string }[] = [
    { key: 'worship', icon: '🕌', label: 'عبادة' },
    { key: 'work',    icon: '💼', label: 'عمل' },
    { key: 'home',    icon: '🏠', label: 'منزل' },
    { key: 'personal',icon: '👤', label: 'شخصي' },
  ];

  const repeats: { key: RepeatType; label: string }[] = [
    { key: 'none',    label: 'مرة واحدة' },
    { key: 'daily',   label: 'يومي' },
    { key: 'weekly',  label: 'أسبوعي' },
    { key: 'monthly', label: 'شهري' },
  ];

  const handleAdd = () => {
    if (!title.trim()) {
      Alert.alert('تنبيه', 'يرجى إدخال اسم المهمة');
      return;
    }
    onAdd({
      title: title.trim(),
      category,
      time: time || undefined,
      repeat,
      completed: false,
      visibility,
      ownerId: 'user1',
      date: new Date().toISOString().split('T')[0],
    });
    setTitle('');
    setTime('');
    setRepeat('none');
    setVisibility('private');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <TouchableOpacity style={styles.modalOverlay} onPress={onClose} activeOpacity={1}>
        <TouchableOpacity activeOpacity={1} style={[styles.modalSheet, { backgroundColor: colors.bgCard }]}>
          {/* Drag Handle */}
          <View style={[styles.dragHandle, { backgroundColor: colors.border }]} />

          <Text style={[styles.modalTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
            مهمة جديدة
          </Text>

          {/* Title */}
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="اسم المهمة"
            placeholderTextColor={colors.textMuted}
            style={[
              styles.modalInput,
              {
                backgroundColor: colors.bgSurface,
                color: colors.textPrimary,
                borderColor: colors.border,
                fontFamily: Typography.fontFamily.arabic,
              },
            ]}
            textAlign="right"
          />

          {/* Category */}
          <Text style={[styles.fieldLabel, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
            الفئة
          </Text>
          <View style={styles.chipsRow}>
            {categories.map((c) => (
              <TouchableOpacity
                key={c.key}
                onPress={() => setCategory(c.key)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: category === c.key ? colors.primary : colors.bgSurface,
                    borderColor: category === c.key ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 14 }}>{c.icon}</Text>
                <Text style={[styles.chipLabel, { color: category === c.key ? '#FFF' : colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>
                  {c.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Time */}
          <TextInput
            value={time}
            onChangeText={setTime}
            placeholder="الوقت (مثال: 10:00)"
            placeholderTextColor={colors.textMuted}
            style={[
              styles.modalInput,
              {
                backgroundColor: colors.bgSurface,
                color: colors.textPrimary,
                borderColor: colors.border,
                fontFamily: Typography.fontFamily.arabic,
              },
            ]}
            textAlign="right"
            keyboardType="numeric"
          />

          {/* Repeat */}
          <Text style={[styles.fieldLabel, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
            التكرار
          </Text>
          <View style={styles.chipsRow}>
            {repeats.map((r) => (
              <TouchableOpacity
                key={r.key}
                onPress={() => setRepeat(r.key)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: repeat === r.key ? colors.primary : colors.bgSurface,
                    borderColor: repeat === r.key ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={[styles.chipLabel, { color: repeat === r.key ? '#FFF' : colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>
                  {r.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Privacy */}
          <Text style={[styles.fieldLabel, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
            الخصوصية
          </Text>
          <PrivacySelector value={visibility} onChange={setVisibility} />

          {/* Actions */}
          <View style={styles.modalActions}>
            <Button label="إلغاء" variant="secondary" onPress={onClose} style={{ flex: 1 }} />
            <Button label="حفظ"   variant="primary"   onPress={handleAdd} style={{ flex: 1 }} />
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function TasksScreen() {
  const { colors } = useThemeStore();
  const { user }   = useAuthStore();
  const { tasks, prayers, toggleTask, togglePrayer, addTask, deleteTask, setTasks } = useTasksStore();
  const [activeTab, setActiveTab] = useState('today');
  const [showAddModal, setShowAddModal] = useState(false);
  const [prayersOpen, setPrayersOpen] = useState(true);
  const [tasksOpen, setTasksOpen] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    const load = async () => {
      try {
        const today = new Date().toISOString().split('T')[0];
        const res   = await authFetch(`/api/tasks?date=${today}`);
        const data  = await res.json();
        if (Array.isArray(data.data)) setTasks(data.data);
      } catch {}
    };
    load();
  }, [user?.id]);

  const today = new Date().toISOString().split('T')[0];
  const todayTasks = tasks.filter((t) => t.date === today);
  const completedCount = todayTasks.filter((t) => t.completed).length + prayers.filter((p) => p.done).length;
  const totalCount = todayTasks.length + prayers.length;

  const tabs = [
    { key: 'today', label: 'اليوم' },
    { key: 'week',  label: 'الأسبوع' },
    { key: 'month', label: 'الشهر' },
  ];

  const dayName = new Date().toLocaleDateString('ar-SA', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgDeep }]}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.bgDeep, borderBottomColor: colors.border }]}>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={() => setShowAddModal(true)} style={[styles.headerBtn, { backgroundColor: colors.bgSurface }]}>
            <Text style={{ color: colors.primary, fontSize: 20, fontWeight: '700' }}>+</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.headerBtn, { backgroundColor: colors.bgSurface }]}>
            <Text style={{ fontSize: 18 }}>📊</Text>
          </TouchableOpacity>
        </View>
        <View>
          <Text style={[styles.screenTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
            المهام اليومية
          </Text>
          <Text style={[styles.screenSub, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
            {dayName}  ●{'●'.repeat(Math.min(completedCount, 5))}{'○'.repeat(Math.max(0, 5 - completedCount))}  {completedCount}/{totalCount}
          </Text>
        </View>
      </View>

      {/* Tabs */}
      <InnerTabBar tabs={tabs} activeKey={activeTab} onChange={setActiveTab} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* Worship Section */}
        <TouchableOpacity
          onPress={() => setPrayersOpen(!prayersOpen)}
          style={[styles.sectionHeader, { borderBottomColor: colors.border }]}
        >
          <Text style={{ color: colors.textMuted, fontSize: 16 }}>{prayersOpen ? '▼' : '▶'}</Text>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
            🕌 العبادة
          </Text>
        </TouchableOpacity>

        {prayersOpen && (
          <View style={styles.prayersList}>
            {prayers.map((p) => (
              <PrayerItem
                key={p.name}
                {...p}
                onToggle={() => togglePrayer(p.name)}
              />
            ))}
          </View>
        )}

        {/* Tasks Section */}
        <TouchableOpacity
          onPress={() => setTasksOpen(!tasksOpen)}
          style={[styles.sectionHeader, { borderBottomColor: colors.border, marginTop: Spacing[4] }]}
        >
          <Text style={{ color: colors.textMuted, fontSize: 16 }}>{tasksOpen ? '▼' : '▶'}</Text>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
            📋 المهام الشخصية
          </Text>
        </TouchableOpacity>

        {tasksOpen && (
          <View style={styles.tasksList}>
            {todayTasks.length === 0 ? (
              <Text style={[styles.emptyText, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
                لا توجد مهام لليوم 🎉
              </Text>
            ) : (
              todayTasks.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  onToggle={() => toggleTask(task.id)}
                  onDelete={() => deleteTask(task.id)}
                />
              ))
            )}
          </View>
        )}

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* FAB */}
      <FAB
        icon={<Text style={{ color: '#FFF', fontSize: 28, fontWeight: '300' }}>+</Text>}
        onPress={() => setShowAddModal(true)}
        style={styles.fab}
      />

      <AddTaskModal
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
        onAdd={addTask}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 52,
    paddingHorizontal: Spacing[5],
    paddingBottom: Spacing[4],
    borderBottomWidth: 1,
  },
  headerRight: { flexDirection: 'row', gap: Spacing[2] },
  headerBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  screenTitle: { fontSize: Typography.fontSize.xl, fontWeight: '700', textAlign: 'right' },
  screenSub: { fontSize: Typography.fontSize.sm, textAlign: 'right', marginTop: 3 },
  scroll: { paddingHorizontal: Spacing[5] },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    paddingVertical: Spacing[3],
    borderBottomWidth: 1,
    marginBottom: Spacing[3],
  },
  sectionTitle: { fontSize: Typography.fontSize.md, fontWeight: '700' },

  prayersList: { gap: Spacing[2], marginBottom: Spacing[3] },
  prayerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing[3],
    borderRadius: Radius.lg,
    borderWidth: 1,
    gap: Spacing[3],
  },
  prayerName: { flex: 1, fontSize: Typography.fontSize.base, fontWeight: '600', textAlign: 'right' },
  prayerTime: { fontSize: Typography.fontSize.sm, minWidth: 50 },
  prayerCheck: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },

  tasksList: { gap: Spacing[3] },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing[4],
    borderRadius: Radius.lg,
    borderWidth: 1,
    gap: Spacing[3],
  },
  taskCheck: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  taskBody: { flex: 1, gap: Spacing[2] },
  taskTitle: { fontSize: Typography.fontSize.base, fontWeight: '600', textAlign: 'right' },
  taskMeta: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], flexWrap: 'wrap' },
  taskMetaText: { fontSize: Typography.fontSize.xs },
  taskMenu: { padding: Spacing[1] },

  emptyText: { textAlign: 'center', fontSize: Typography.fontSize.base, paddingVertical: Spacing[8] },

  fab: { position: 'absolute', bottom: 100, end: Spacing[5] }, // RTL: end = يمين الشاشة

  // Modal styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalSheet: {
    borderTopLeftRadius: Radius['2xl'],
    borderTopRightRadius: Radius['2xl'],
    padding: Spacing[6],
    paddingBottom: Spacing[10],
    gap: Spacing[4],
  },
  dragHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: Spacing[2] },
  modalTitle: { fontSize: Typography.fontSize.xl, fontWeight: '700', textAlign: 'right' },
  modalInput: {
    height: 52,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    paddingHorizontal: Spacing[4],
    fontSize: Typography.fontSize.base,
  },
  fieldLabel: { fontSize: Typography.fontSize.sm, fontWeight: '600', textAlign: 'right' },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing[2] },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[2],
    borderRadius: Radius.full,
    borderWidth: 1.5,
  },
  chipLabel: { fontSize: Typography.fontSize.sm, fontWeight: '600' },
  modalActions: { flexDirection: 'row', gap: Spacing[3], marginTop: Spacing[2] },

  menuOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  menuBox: {
    width: 200,
    borderRadius: Radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  menuItem: { padding: Spacing[4], borderBottomWidth: 0.5, borderBottomColor: 'rgba(255,255,255,0.1)' },
});
