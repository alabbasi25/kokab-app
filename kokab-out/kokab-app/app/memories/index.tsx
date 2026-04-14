// app/memories/index.tsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, FlatList,
} from 'react-native';
import { useThemeStore }    from '../../store/theme.store';
import { authFetch }          from '../../lib/firebase';
import { useAuthStore }     from '../../store/auth.store';
import { useMemoriesStore, MemoryCategory, Memory } from '../../store/memories.store';
import { Typography, Spacing, Radius } from '../../constants/design-tokens';
import { Header }          from '../../components/shared/Header';
import { InnerTabBar }     from '../../components/shared/InnerTabBar';
import { Card }            from '../../components/ui/Card';
import { Button }          from '../../components/ui/Button';
import { PrivacySelector } from '../../components/ui/PrivacySelector';
import { PrivacyBadge }    from '../../components/ui/PrivacyBadge';
import { EmptyState }      from '../../components/shared/EmptyState';

const API = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

const CATEGORY_LABELS: Record<MemoryCategory, { icon: string; label: string }> = {
  romantic:    { icon: '💕', label: 'رومانسية' },
  trip:        { icon: '✈️', label: 'رحلة'     },
  achievement: { icon: '🏆', label: 'إنجاز'    },
  family:      { icon: '👨‍👩‍👧', label: 'عائلة'   },
  funny:       { icon: '😂', label: 'مضحكة'    },
  religious:   { icon: '🤲', label: 'دينية'    },
};

const FILTER_TABS = [
  { key: 'all',    label: 'الكل'    },
  { key: 'shared', label: 'مشتركة'  },
  { key: 'mine',   label: 'خاصتي'   },
];

const RATING_STARS = [1, 2, 3, 4, 5];

// ── Memory Card ───────────────────────────────────────────────────────────────

const MemoryCard: React.FC<{ memory: Memory; onDelete: () => void }> = ({ memory, onDelete }) => {
  const { colors } = useThemeStore();
  const cat = CATEGORY_LABELS[memory.category];
  return (
    <Card style={{ marginHorizontal: Spacing[5], marginBottom: Spacing[3] }}>
      <View style={styles.memCardHeader}>
        <View style={styles.memCatBadge}>
          <Text style={{ fontSize: 16 }}>{cat.icon}</Text>
          <Text style={[styles.memCatLabel, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>
            {cat.label}
          </Text>
        </View>
        <PrivacyBadge mode={memory.visibility} />
      </View>
      <Text style={[styles.memTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
        {memory.title}
      </Text>
      {!!memory.description && (
        <Text style={[styles.memDesc, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
          {memory.description}
        </Text>
      )}
      <View style={styles.memFooter}>
        <Text style={[styles.memRating, { color: colors.gold }]}>
          {'⭐'.repeat(memory.rating)}
        </Text>
        <Text style={[styles.memDate, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
          {new Date(memory.createdAt).toLocaleDateString('ar-SA')}
        </Text>
        <TouchableOpacity onPress={onDelete}>
          <Text style={{ color: colors.error, fontSize: Typography.fontSize.sm }}>حذف</Text>
        </TouchableOpacity>
      </View>
    </Card>
  );
};

// ── Add Memory Form ───────────────────────────────────────────────────────────

const AddMemoryForm: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { colors }   = useThemeStore();
  const { user, firebaseUid } = useAuthStore();
  const store        = useMemoriesStore();

  const [title, setTitle]           = useState('');
  const [desc, setDesc]             = useState('');
  const [category, setCategory]     = useState<MemoryCategory>('romantic');
  const [rating, setRating]         = useState<1|2|3|4|5>(5);
  const [visibility, setVisibility] = useState<'private'|'visible'|'shared'>('shared');

  const save = () => {
    if (!title.trim()) { Alert.alert('', 'أدخل عنوان الذكرى'); return; }
    const memory: Memory = {
      id:          Date.now().toString(),
      coupleId:    user?.coupleId ?? '',
      title:       title.trim(),
      description: desc.trim(),
      imageUrl:    null,
      category,
      rating,
      visibility,
      ownerId:     firebaseUid ?? '',
      createdAt:   Date.now(),
    };
    store.addMemory(memory);
    authFetch('/api/memories', {
      method: 'POST',
      body: JSON.stringify(memory),
    }).catch(() => {}); // الإضافة المحلية تسبق المزامنة
    onClose();
  };

  return (
    <Card style={{ margin: Spacing[5] }}>
      <Text style={[styles.formTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
        ذكرى جديدة 📸
      </Text>

      <TextInput value={title} onChangeText={setTitle}
        placeholder="عنوان الذكرى..." placeholderTextColor={colors.textMuted}
        style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, fontFamily: Typography.fontFamily.arabic }]}
        textAlign="right" />

      <TextInput value={desc} onChangeText={setDesc}
        placeholder="وصف..." placeholderTextColor={colors.textMuted}
        style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, fontFamily: Typography.fontFamily.arabic, height: 80 }]}
        textAlign="right" multiline />

      {/* Category Selector */}
      <Text style={[styles.label, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>التصنيف</Text>
      <View style={styles.chipRow}>
        {(Object.keys(CATEGORY_LABELS) as MemoryCategory[]).map((cat) => (
          <TouchableOpacity key={cat}
            onPress={() => setCategory(cat)}
            style={[styles.chip, {
              backgroundColor: category === cat ? colors.primary : colors.bgSurface,
              borderColor:     category === cat ? colors.primary : colors.border,
            }]}>
            <Text style={{ fontSize: 14 }}>{CATEGORY_LABELS[cat].icon}</Text>
            <Text style={[styles.chipLabel, { color: category === cat ? '#FFF' : colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
              {CATEGORY_LABELS[cat].label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Rating */}
      <Text style={[styles.label, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>التقييم</Text>
      <View style={styles.starsRow}>
        {RATING_STARS.map((s) => (
          <TouchableOpacity key={s} onPress={() => setRating(s as any)}>
            <Text style={{ fontSize: 28, opacity: s <= rating ? 1 : 0.3 }}>⭐</Text>
          </TouchableOpacity>
        ))}
      </View>

      <PrivacySelector value={visibility} onChange={setVisibility} />

      <View style={styles.actionRow}>
        <Button label="حفظ الذكرى" variant="primary" size="sm" onPress={save} />
        <Button label="إلغاء" variant="secondary" size="sm" onPress={onClose} />
      </View>
    </Card>
  );
};

// ── AI Journey Panel ──────────────────────────────────────────────────────────

const AIJourneyPanel: React.FC = () => {
  const { colors } = useThemeStore();
  const store      = useMemoriesStore();
  const { user }   = useAuthStore();

  const generateJourney = async () => {
    store.setNarrativeLoading(true);
    try {
      const res  = await authFetch('/api/ai/journey', { method: 'POST' });
      const data = await res.json();
      if (data.narrative) store.setNarrative(data.narrative);
    } catch {
      // fallback — لا تغيير
    } finally {
      store.setNarrativeLoading(false);
    }
  };

  return (
    <Card style={{ marginHorizontal: Spacing[5] }}>
      <Text style={[styles.formTitle, { color: colors.accent, fontFamily: Typography.fontFamily.arabic }]}>
        🗺️ رحلتنا المشتركة
      </Text>
      {store.narrativeLoading ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
            كوكب يكتب قصتكما...
          </Text>
        </View>
      ) : store.aiNarrative ? (
        <>
          <Text style={[styles.narrative, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
            {store.aiNarrative}
          </Text>
          <Button label="إعادة توليد ✨" variant="ghost" size="sm"
            onPress={generateJourney} style={{ marginTop: Spacing[3] }} />
        </>
      ) : (
        <Button label="توليد قصتنا ✨" variant="primary" size="sm" onPress={generateJourney} />
      )}
    </Card>
  );
};

// ── Main Screen ───────────────────────────────────────────────────────────────

export default function MemoriesScreen() {
  const { colors }   = useThemeStore();
  const { firebaseUid, user } = useAuthStore();
  const store        = useMemoriesStore();
  const [showAdd, setShowAdd] = useState(false);

  useEffect(() => {
    if (!user?.coupleId) return;
    authFetch(`/api/memories?coupleId=${user.coupleId}`)
      .then((r) => r.json())
      .then((d) => { if (Array.isArray(d.data)) store.setMemories(d.data); })
      .catch(() => {});
  }, [user?.coupleId]);

  const filtered = store.getFiltered(firebaseUid ?? '');

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgDeep }]}>
      <Header
        title="الذكريات 📸"
        rightActions={
          <TouchableOpacity onPress={() => setShowAdd(true)} style={{ padding: Spacing[2] }}>
            <Text style={{ color: colors.primary, fontSize: Typography.fontSize.base, fontFamily: Typography.fontFamily.arabic, fontWeight: '700' }}>+ ذكرى</Text>
          </TouchableOpacity>
        }
      />

      <InnerTabBar
        tabs={FILTER_TABS}
        activeKey={store.filter}
        onChange={(k) => store.setFilter(k as any)}
      />

      <ScrollView contentContainerStyle={{ paddingBottom: Spacing[16], paddingTop: Spacing[4] }}
        showsVerticalScrollIndicator={false}>

        {showAdd && <AddMemoryForm onClose={() => setShowAdd(false)} />}

        <AIJourneyPanel />

        <View style={{ height: Spacing[4] }} />

        {store.isLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: Spacing[8] }} />
        ) : filtered.length === 0 ? (
          <EmptyState icon="📸" title="لا توجد ذكريات بعد" subtitle="أضف أول ذكرى لكما معًا" />
        ) : (
          filtered.map((m) => (
            <MemoryCard
              key={m.id}
              memory={m}
              onDelete={() =>
                Alert.alert('حذف الذكرى', 'هل تريد حذف هذه الذكرى؟', [
                  { text: 'إلغاء', style: 'cancel' },
                  { text: 'حذف', style: 'destructive', onPress: () => store.removeMemory(m.id) },
                ])
              }
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen:      { flex: 1 },
  formTitle:   { fontSize: Typography.fontSize.md, fontWeight: '700', textAlign: 'right', marginBottom: Spacing[4] },
  input:       { borderWidth: 1, borderRadius: Radius.md, padding: Spacing[3], fontSize: Typography.fontSize.base, marginBottom: Spacing[3] },
  label:       { fontSize: Typography.fontSize.sm, fontWeight: '600', textAlign: 'right', marginBottom: Spacing[2] },
  chipRow:     { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing[2], justifyContent: 'flex-end', marginBottom: Spacing[3] },
  chip:        { flexDirection: 'row', alignItems: 'center', gap: Spacing[1], borderRadius: Radius.full, borderWidth: 1, paddingHorizontal: Spacing[3], paddingVertical: Spacing[2] },
  chipLabel:   { fontSize: Typography.fontSize.sm },
  starsRow:    { flexDirection: 'row', gap: Spacing[2], justifyContent: 'flex-end', marginBottom: Spacing[4] },
  actionRow:   { flexDirection: 'row', gap: Spacing[3], justifyContent: 'flex-end', marginTop: Spacing[3] },
  memCardHeader:{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing[2] },
  memCatBadge: { flexDirection: 'row', alignItems: 'center', gap: Spacing[1] },
  memCatLabel: { fontSize: Typography.fontSize.sm },
  memTitle:    { fontSize: Typography.fontSize.md, fontWeight: '700', textAlign: 'right', marginBottom: Spacing[2] },
  memDesc:     { fontSize: Typography.fontSize.sm, textAlign: 'right', marginBottom: Spacing[3] },
  memFooter:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  memRating:   { fontSize: Typography.fontSize.sm },
  memDate:     { fontSize: Typography.fontSize.xs },
  loadingRow:  { flexDirection: 'row', gap: Spacing[3], alignItems: 'center', justifyContent: 'center', padding: Spacing[4] },
  loadingText: { fontSize: Typography.fontSize.base },
  narrative:   { fontSize: Typography.fontSize.base, lineHeight: 26, textAlign: 'right' },
});
