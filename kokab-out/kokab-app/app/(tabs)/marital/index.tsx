// app/(tabs)/marital/index.tsx
import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator,
} from 'react-native';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { io, Socket } from 'socket.io-client';
import { useThemeStore }    from '../../../store/theme.store';
import { authFetch }             from '../../../lib/firebase';
import { useAuthStore }     from '../../../store/auth.store';
import { useMaritalStore, RomanceCategory } from '../../../store/marital.store';
import { Typography, Spacing, Radius } from '../../../constants/design-tokens';
import { InnerTabBar }      from '../../../components/shared/InnerTabBar';
import { Card }             from '../../../components/ui/Card';
import { Button }           from '../../../components/ui/Button';
import { PrivacySelector }  from '../../../components/ui/PrivacySelector';
import { PrivacyBadge }     from '../../../components/ui/PrivacyBadge';
import { EmptyState }       from '../../../components/shared/EmptyState';

const API = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

const ROMANCE_CATEGORIES: { key: RomanceCategory; icon: string; label: string }[] = [
  { key: 'games',         icon: '🎮', label: 'ألعاب'   },
  { key: 'romance',       icon: '💌', label: 'رومانس'  },
  { key: 'entertainment', icon: '🎬', label: 'ترفيه'   },
  { key: 'questions',     icon: '❓', label: 'أسئلة'   },
  { key: 'jokes',         icon: '😂', label: 'نكت'     },
  { key: 'ideas',         icon: '💡', label: 'أفكار'   },
];

const TABS = [
  { key: 'romance',  icon: '💕', label: 'الرومانسية' },
  { key: 'problems', icon: '⚡', label: 'المشاكل'    },
];

// ── Love Counter ──────────────────────────────────────────────────────────────

const LoveCounter: React.FC = () => {
  const { colors } = useThemeStore();
  const { user }   = useAuthStore();
  const partnerLabel = user?.role === 'husband' ? 'زوجتك' : 'زوجك';
  const pulse      = useSharedValue(1);

  const days = user?.stats?.daysTogetherStart
    ? Math.floor((Date.now() - new Date(user.stats.daysTogetherStart).getTime()) / 86400000)
    : 0;

  useEffect(() => {
    pulse.value = withTiming(1.1, { duration: 900 }, () => {
      pulse.value = withTiming(1, { duration: 900 });
    });
    const id = setInterval(() => {
      pulse.value = withSpring(1.12, { damping: 4 }, () => {
        pulse.value = withSpring(1);
      });
    }, 2000);
    return () => clearInterval(id);
  }, []);

  const heartStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  return (
    <View style={[styles.loveCounter, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
      <Animated.Text style={[styles.heartEmoji, heartStyle]}>💕</Animated.Text>
      <Text style={[styles.daysNum, { color: colors.primary, fontFamily: Typography.fontFamily.arabic }]}>
        {days.toLocaleString('ar-SA')}
      </Text>
      <Text style={[styles.daysSub, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
        يومًا معًا
      </Text>
    </View>
  );
};

// ── Romance Tab ───────────────────────────────────────────────────────────────

const RomanceTab: React.FC = () => {
  const { colors } = useThemeStore();
  const store      = useMaritalStore();

  const handleSelectCategory = useCallback(async (cat: RomanceCategory) => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    store.setMyCategory(cat);
    if (store.partnerCategory === cat) fetchAiSuggestion(cat);
  }, [store.partnerCategory]);

  const fetchAiSuggestion = async (cat: RomanceCategory) => {
    store.setAiSuggestionLoading(true);
    try {
      const res  = await authFetch('/api/ai/romance', {
        method: 'POST',
        body: JSON.stringify({ category: cat }),
      });
      const data = await res.json();
      if (data.suggestion) store.setAiSuggestion(data.suggestion);
    } catch {
      // fallback — لا تغيير
    } finally {
      store.setAiSuggestionLoading(false);
    }
  };

  const sendLoveMessage = async () => {
    if (!store.loveMessage.trim()) return;
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    store.setLoveMessage('');
    Alert.alert('💌', 'تم إرسال عبارتك');
  };

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.tabContent} showsVerticalScrollIndicator={false}>
      <LoveCounter />

      <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic, paddingHorizontal: Spacing[5] }]}>
        اختر تصنيفًا
      </Text>
      <View style={styles.categoryGrid}>
        {ROMANCE_CATEGORIES.map((cat) => {
          const isSelected = store.myCategory === cat.key;
          const isMatched  = store.partnerCategory === cat.key;
          return (
            <TouchableOpacity
              key={cat.key}
              onPress={() => handleSelectCategory(cat.key)}
              style={[styles.categoryCard, {
                backgroundColor: isSelected ? colors.primary : colors.bgCard,
                borderColor:     isMatched  ? colors.accent : (isSelected ? colors.primary : colors.border),
                borderWidth:     isMatched  ? 2 : 1,
              }]}
              activeOpacity={0.85}
            >
              <Text style={{ fontSize: 28 }}>{cat.icon}</Text>
              <Text style={[styles.categoryLabel, {
                color:      isSelected ? '#FFF' : colors.textPrimary,
                fontFamily: Typography.fontFamily.arabic,
              }]}>{cat.label}</Text>
              {isMatched && <Text style={[styles.matchBadge, { color: colors.accent }]}>✓ تطابق!</Text>}
            </TouchableOpacity>
          );
        })}
      </View>

      {store.myCategory && !store.aiSuggestion && (
        <Card style={styles.waitingCard}>
          {store.aiSuggestionLoading ? (
            <><ActivityIndicator color={colors.primary} /><Text style={[styles.waitingText, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>🤖 يكتب الاقتراح...</Text></>
          ) : (
            <Text style={[styles.waitingText, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>{`⏳ في انتظار اختيار ${partnerLabel}...`}</Text>
          )}
        </Card>
      )}

      {store.aiSuggestion && (
        <Card style={{ marginHorizontal: Spacing[5] }}>
          <Text style={[styles.sectionTitle, { color: colors.accent, fontFamily: Typography.fontFamily.arabic }]}>✨ اقتراح كوكب</Text>
          <Text style={[styles.aiText, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>{store.aiSuggestion}</Text>
          <Button label="اقتراح آخر 🔄" variant="ghost" size="sm"
            onPress={() => store.myCategory && fetchAiSuggestion(store.myCategory)}
            style={{ marginTop: Spacing[3] }} />
        </Card>
      )}

      <View style={[styles.msgBox, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>أرسل عبارة 💌</Text>
        <View style={styles.msgRow}>
          <TextInput
            value={store.loveMessage} onChangeText={store.setLoveMessage}
            placeholder={`اكتب عبارة لـ${partnerLabel}...`} placeholderTextColor={colors.textMuted}
            style={[styles.msgInput, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic, borderColor: colors.border }]}
            textAlign="right" multiline
          />
          <Button label="إرسال" variant="primary" size="sm" onPress={sendLoveMessage} disabled={!store.loveMessage.trim()} />
        </View>
      </View>
    </ScrollView>
  );
};

// ── Problems Tab ──────────────────────────────────────────────────────────────

const ProblemsTab: React.FC = () => {
  const { colors }  = useThemeStore();
  const { user }    = useAuthStore();
  const store       = useMaritalStore();
  const socketRef   = useRef<Socket | null>(null);
  const [showAdd, setShowAdd]       = useState(false);
  const [newTitle, setNewTitle]     = useState('');
  const [newNotes, setNewNotes]     = useState('');
  const [visibility, setVisibility] = useState<'private' | 'visible' | 'shared'>('private');
  const [myStory, setMyStory]       = useState('');
  const [arbTopic, setArbTopic]     = useState('');
  const coupleId = user?.coupleId ?? '';
  const myUid    = user?.id ?? '';
  const apiUrl   = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

  // Load problems from API
  useEffect(() => {
    if (!coupleId) return;
    const load = async () => {
      store.setLoading(true);
      try {
        const [probRes, arbRes] = await Promise.all([
          authFetch(`/api/marital/problems/${coupleId}`),
          authFetch(`/api/marital/arbitrations/${coupleId}`),
        ]);
        const probData = await probRes.json();
        const arbData  = await arbRes.json();
        if (probData.problems) store.setProblems(probData.problems);
        if (arbData.arbitrationHistory) {
          arbData.arbitrationHistory.forEach((r: any) => store.addArbitrationRecord(r));
        }
      } catch {} finally { store.setLoading(false); }
    };
    load();
  }, [coupleId]);

  // Socket.io for arbitration
  useEffect(() => {
    if (!coupleId || !myUid) return;
    let socket: Socket;
    (async () => {
      const { firebaseAuth } = await import('../../../lib/firebase');
      const token = await firebaseAuth.currentUser?.getIdToken() ?? '';
      if (!token) return;
      socket = io(apiUrl, { auth: { token }, transports: ['websocket'], reconnectionAttempts: 5 });
      socketRef.current = socket;
      socket.emit('arbitration:request', { coupleId, userId: myUid });
      socket.on('arbitration:partner_submitted', () => store.setPartnerStorySubmitted(true));
      socket.on('arbitration:verdict', ({ verdict, record }: { verdict: string; record: any }) => {
        store.setVerdict(verdict);
        if (record) store.addArbitrationRecord(record);
      });
    })();
    return () => { socketRef.current?.disconnect(); socketRef.current = null; };
  }, [coupleId, myUid]);

  const saveProblem = async () => {
    if (!newTitle.trim()) return;
    try {
      const res  = await authFetch('/api/marital/problems', {
        method: 'POST',
        body: JSON.stringify({ coupleId, title: newTitle.trim(), notes: newNotes.trim(), visibility }),
      });
      const data = await res.json();
      if (data.problem) store.addProblem(data.problem);
      else store.addProblem({ id: Date.now().toString(), title: newTitle.trim(), notes: newNotes.trim(), visibility, aiAdvice: null, resolved: false, createdAt: Date.now() });
    } catch {
      store.addProblem({ id: Date.now().toString(), title: newTitle.trim(), notes: newNotes.trim(), visibility, aiAdvice: null, resolved: false, createdAt: Date.now() });
    }
    setNewTitle(''); setNewNotes(''); setShowAdd(false);
  };

  const requestArbitration = async () => {
    if (!arbTopic.trim()) { Alert.alert('', 'أدخل موضوع الخلاف'); return; }
    store.startArbitration(arbTopic);
    try {
      await authFetch('/api/marital/arbitration/start', {
        method: 'POST',
        body: JSON.stringify({ coupleId, topic: arbTopic.trim() }),
      });
    } catch {}
    setArbTopic('');
  };

  const submitStory = async () => {
    if (!myStory.trim()) return;
    store.setMyStorySubmitted(true);
    socketRef.current?.emit('arbitration:submit_story', { coupleId, userId: myUid, story: myStory.trim() });
    try {
      await authFetch('/api/marital/arbitration/story', {
        method: 'POST',
        body: JSON.stringify({ coupleId, userId: myUid, story: myStory.trim() }),
      });
    } catch {}
    setMyStory('');
    // If both submitted, trigger processing
    if (store.partnerStorySubmitted) store.setArbitrationProcessing(true);
  };

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.tabContent}>
      <View style={styles.actionRow}>
        <Button label="+ تسجيل مشكلة" variant="secondary" size="sm" onPress={() => setShowAdd(true)} />
      </View>

      {showAdd && (
        <Card style={{ margin: Spacing[5] }}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>مشكلة جديدة</Text>
          <TextInput value={newTitle} onChangeText={setNewTitle}
            placeholder="عنوان المشكلة..." placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, fontFamily: Typography.fontFamily.arabic }]}
            textAlign="right" />
          <TextInput value={newNotes} onChangeText={setNewNotes}
            placeholder="ملاحظات..." placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, fontFamily: Typography.fontFamily.arabic, height: 80 }]}
            textAlign="right" multiline />
          <PrivacySelector value={visibility} onChange={setVisibility} />
          <View style={[styles.actionRow, { marginTop: Spacing[3] }]}>
            <Button label="حفظ" variant="primary" size="sm" onPress={saveProblem} />
            <Button label="إلغاء" variant="secondary" size="sm" onPress={() => setShowAdd(false)} />
          </View>
        </Card>
      )}

      {!store.arbitrationActive && (
        <Card style={{ margin: Spacing[5] }}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>⚖️ طلب تحكيم</Text>
          <TextInput value={arbTopic} onChangeText={setArbTopic}
            placeholder="موضوع الخلاف..." placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, fontFamily: Typography.fontFamily.arabic }]}
            textAlign="right" />
          <Button label="طلب تحكيم" variant="primary" size="sm" onPress={requestArbitration} />
        </Card>
      )}

      {store.arbitrationActive && (
        <Card style={{ margin: Spacing[5] }}>
          <Text style={[styles.sectionTitle, { color: colors.accent, fontFamily: Typography.fontFamily.arabic }]}>⚖️ جلسة التحكيم</Text>
          <Text style={[styles.arbTopic, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>الموضوع: {store.arbitrationTopic}</Text>
          {!store.myStorySubmitted ? (
            <>
              <TextInput value={myStory} onChangeText={setMyStory}
                placeholder="اكتب روايتك للموضوع..." placeholderTextColor={colors.textMuted}
                style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, fontFamily: Typography.fontFamily.arabic, height: 100 }]}
                textAlign="right" multiline />
              <Button label="إرسال روايتي" variant="primary" size="sm" onPress={submitStory} />
            </>
          ) : (
            <Text style={[styles.waitingText, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
              {`✅ تم إرسال روايتك${!store.partnerStorySubmitted ? ' — في انتظار ' + partnerLabel + '...' : ''}`}
            </Text>
          )}
          {store.arbitrationProcessing && (
            <View style={styles.processingRow}>
              <ActivityIndicator color={colors.primary} />
              <Text style={[styles.waitingText, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>🤖 كوكب يحكم...</Text>
            </View>
          )}
          {store.verdict && (
            <View style={[styles.verdictBox, { backgroundColor: colors.bgSurface, borderColor: colors.accent }]}>
              <Text style={[styles.verdictTitle, { color: colors.accent, fontFamily: Typography.fontFamily.arabic }]}>📜 حكم كوكب</Text>
              <Text style={[styles.verdictText, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>{store.verdict}</Text>
              <Button label="إغلاق الجلسة" variant="ghost" size="sm" onPress={store.resetArbitration} style={{ marginTop: Spacing[3] }} />
            </View>
          )}
        </Card>
      )}

      {store.problems.length === 0 ? (
        <EmptyState icon="⚡" title="لا توجد مشاكل مسجّلة" subtitle="سجّل المشاكل لتتابعها وتحلّها معًا" />
      ) : (
        store.problems.map((p) => (
          <Card key={p.id} style={{ marginHorizontal: Spacing[5], marginBottom: Spacing[3] }}>
            <View style={styles.problemHeader}>
              <Text style={[styles.problemTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
                {p.resolved ? '✅ ' : '⚡ '}{p.title}
              </Text>
              <PrivacyBadge mode={p.visibility} />
            </View>
            {!!p.notes && (
              <Text style={[styles.problemNotes, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>{p.notes}</Text>
            )}
            <View style={[styles.actionRow, { marginTop: Spacing[2] }]}>
              {!p.resolved && (
                <Button label="✓ تم الحل" variant="secondary" size="sm"
                  onPress={() => store.updateProblem(p.id, { resolved: true })} />
              )}
              <Button label="حذف" variant="danger" size="sm"
                onPress={() => Alert.alert('حذف المشكلة', 'هل تريد الحذف؟', [
                  { text: 'إلغاء', style: 'cancel' },
                  { text: 'حذف', style: 'destructive', onPress: () => store.deleteProblem(p.id) },
                ])} />
            </View>
          </Card>
        ))
      )}

      {store.arbitrationHistory.length > 0 && (
        <>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic, marginHorizontal: Spacing[5] }]}>
            سجل التحكيم
          </Text>
          {store.arbitrationHistory.map((rec) => (
            <Card key={rec.id} style={{ marginHorizontal: Spacing[5], marginBottom: Spacing[3] }}>
              <Text style={[styles.problemTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>⚖️ {rec.topic}</Text>
              <Text style={[styles.problemNotes, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>{rec.verdict}</Text>
            </Card>
          ))}
        </>
      )}
    </ScrollView>
  );
};

// ── Main Screen ───────────────────────────────────────────────────────────────

export default function MaritalScreen() {
  const { colors }  = useThemeStore();
  const [activeTab, setActiveTab] = useState('romance');

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgDeep }]}>
      <View style={[styles.screenHeader, { backgroundColor: colors.bgCard, borderBottomColor: colors.border }]}>
        <Text style={[styles.screenTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
          💑 الحياة الزوجية
        </Text>
      </View>
      <InnerTabBar tabs={TABS} activeKey={activeTab} onChange={setActiveTab} />
      {activeTab === 'romance'  && <RomanceTab />}
      {activeTab === 'problems' && <ProblemsTab />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen:       { flex: 1 },
  screenHeader: { paddingTop: Spacing[12], paddingBottom: Spacing[4], paddingHorizontal: Spacing[5], borderBottomWidth: 1 },
  screenTitle:  { fontSize: Typography.fontSize.xl, fontWeight: '700', textAlign: 'right' },

  tabContent:   { paddingBottom: Spacing[16], gap: Spacing[4] },

  loveCounter:  { margin: Spacing[5], borderRadius: Radius.xl, borderWidth: 1, alignItems: 'center', paddingVertical: Spacing[8], gap: Spacing[2] },
  heartEmoji:   { fontSize: 48 },
  daysNum:      { fontSize: Typography.fontSize['2xl'], fontWeight: '800' },
  daysSub:      { fontSize: Typography.fontSize.base },

  sectionTitle: { fontSize: Typography.fontSize.md, fontWeight: '600', textAlign: 'right' },

  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing[3], paddingHorizontal: Spacing[5], justifyContent: 'flex-end' },
  categoryCard: { width: '30%', borderRadius: Radius.lg, alignItems: 'center', paddingVertical: Spacing[4], gap: Spacing[1] },
  categoryLabel:{ fontSize: Typography.fontSize.sm, fontWeight: '600', textAlign: 'center' },
  matchBadge:   { fontSize: Typography.fontSize.xs, fontWeight: '700' },

  waitingCard:  { marginHorizontal: Spacing[5], alignItems: 'center', gap: Spacing[3] },
  waitingText:  { fontSize: Typography.fontSize.base, textAlign: 'center' },
  aiText:       { fontSize: Typography.fontSize.base, lineHeight: 24, textAlign: 'right' },

  msgBox:       { marginHorizontal: Spacing[5], borderRadius: Radius.xl, borderWidth: 1, padding: Spacing[4], gap: Spacing[3] },
  msgRow:       { flexDirection: 'row', gap: Spacing[3], alignItems: 'flex-end' },
  msgInput:     { flex: 1, borderWidth: 1, borderRadius: Radius.md, padding: Spacing[3], fontSize: Typography.fontSize.base, minHeight: 44, maxHeight: 100 },

  actionRow:    { flexDirection: 'row', gap: Spacing[3], paddingHorizontal: Spacing[5], justifyContent: 'flex-end' },
  input:        { borderWidth: 1, borderRadius: Radius.md, padding: Spacing[3], fontSize: Typography.fontSize.base, marginBottom: Spacing[3] },

  arbTopic:     { fontSize: Typography.fontSize.sm, textAlign: 'right', marginBottom: Spacing[3] },
  processingRow:{ flexDirection: 'row', gap: Spacing[3], alignItems: 'center', justifyContent: 'center' },
  verdictBox:   { borderRadius: Radius.lg, borderWidth: 2, padding: Spacing[4], gap: Spacing[3], marginTop: Spacing[3] },
  verdictTitle: { fontSize: Typography.fontSize.md, fontWeight: '700', textAlign: 'right' },
  verdictText:  { fontSize: Typography.fontSize.base, lineHeight: 24, textAlign: 'right' },

  problemHeader:{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing[2] },
  problemTitle: { fontSize: Typography.fontSize.base, fontWeight: '600', flex: 1, textAlign: 'right' },
  problemNotes: { fontSize: Typography.fontSize.sm, textAlign: 'right', marginBottom: Spacing[2] },
});
