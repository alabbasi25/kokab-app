// app/library/index.tsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator,
} from 'react-native';
import { useThemeStore }  from '../../store/theme.store';
import { useAuthStore } from '../../store/auth.store';
import { authFetch } from '../../lib/firebase';
import { useLibraryStore, Book, Course, Hobby, BookStatus } from '../../store/library.store';
import { Typography, Spacing, Radius } from '../../constants/design-tokens';
import { Header }         from '../../components/shared/Header';
import { InnerTabBar }    from '../../components/shared/InnerTabBar';
import { Card }           from '../../components/ui/Card';
import { Button }         from '../../components/ui/Button';
import { ProgressBar }    from '../../components/ui/ProgressBar';
import { EmptyState }     from '../../components/shared/EmptyState';

const TABS = [
  { key: 'books',   icon: '📖', label: 'الكتب'   },
  { key: 'courses', icon: '🎓', label: 'الدورات'  },
  { key: 'hobbies', icon: '🎨', label: 'الهوايات' },
];

const STATUS_LABELS: Record<BookStatus, string> = {
  reading:   '📖 أقرأ الآن',
  completed: '✅ أتممته',
  want:      '🔖 أريد القراءة',
};

// ── Books Tab ─────────────────────────────────────────────────────────────────

const BooksTab: React.FC = () => {
  const { colors } = useThemeStore();
  const store      = useLibraryStore();
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle]     = useState('');
  const [author, setAuthor]   = useState('');
  const [status, setStatus]   = useState<BookStatus>('want');

  const completed = store.books.filter((b) => b.status === 'completed').length;
  const progress  = store.yearlyGoal > 0 ? Math.round((completed / store.yearlyGoal) * 100) : 0;

  const saveBook = () => {
    if (!title.trim()) return;
    store.addBook({
      id: Date.now().toString(), title: title.trim(), author: author.trim(),
      coverUrl: null, progress: status === 'completed' ? 100 : 0,
      status, startDate: null, endDate: null, rating: 0, notes: '', createdAt: Date.now(),
    });
    setTitle(''); setAuthor(''); setShowAdd(false);
  };

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.tabContent} showsVerticalScrollIndicator={false}>
      {/* Yearly Goal */}
      <Card style={{ marginHorizontal: Spacing[5] }}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
          🎯 هدف القراءة السنوي
        </Text>
        <Text style={[styles.goalText, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>
          {completed} / {store.yearlyGoal} كتاب
        </Text>
        <ProgressBar value={progress} color={colors.primary} />
      </Card>

      <View style={[styles.actionRow, { justifyContent: 'flex-end' }]}>
        <Button label="+ إضافة كتاب" variant="secondary" size="sm" onPress={() => setShowAdd(true)} />
      </View>

      {showAdd && (
        <Card style={{ margin: Spacing[5] }}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>كتاب جديد</Text>
          <TextInput value={title} onChangeText={setTitle}
            placeholder="اسم الكتاب..." placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, fontFamily: Typography.fontFamily.arabic }]}
            textAlign="right" />
          <TextInput value={author} onChangeText={setAuthor}
            placeholder="المؤلف..." placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, fontFamily: Typography.fontFamily.arabic }]}
            textAlign="right" />
          <View style={styles.chipRow}>
            {(['want', 'reading', 'completed'] as BookStatus[]).map((s) => (
              <TouchableOpacity key={s}
                onPress={() => setStatus(s)}
                style={[styles.chip, { backgroundColor: status === s ? colors.primary : colors.bgSurface, borderColor: status === s ? colors.primary : colors.border }]}>
                <Text style={[styles.chipLabel, { color: status === s ? '#FFF' : colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
                  {STATUS_LABELS[s]}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.actionRow}>
            <Button label="حفظ" variant="primary" size="sm" onPress={saveBook} />
            <Button label="إلغاء" variant="secondary" size="sm" onPress={() => setShowAdd(false)} />
          </View>
        </Card>
      )}

      {store.books.length === 0 ? (
        <EmptyState icon="📚" title="مكتبتك فارغة" subtitle="أضف أول كتاب لتتابع قراءتك" />
      ) : (
        store.books.map((book) => (
          <Card key={book.id} style={{ marginHorizontal: Spacing[5], marginBottom: Spacing[3] }}>
            <View style={styles.bookHeader}>
              <Text style={[styles.bookTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
                {book.title}
              </Text>
              <Text style={[styles.bookStatus, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>
                {STATUS_LABELS[book.status]}
              </Text>
            </View>
            {!!book.author && (
              <Text style={[styles.bookAuthor, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
                {book.author}
              </Text>
            )}
            {book.status === 'reading' && (
              <View style={{ marginTop: Spacing[3] }}>
                <ProgressBar value={book.progress} color={colors.primary} />
                <Text style={[styles.progressLabel, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
                  {book.progress}%
                </Text>
              </View>
            )}
            <View style={[styles.actionRow, { marginTop: Spacing[3] }]}>
              {book.status !== 'completed' && (
                <Button label="✅ أتممته" variant="secondary" size="sm"
                  onPress={() => store.updateBook(book.id, { status: 'completed', progress: 100 })} />
              )}
              <Button label="حذف" variant="danger" size="sm"
                onPress={() => Alert.alert('حذف الكتاب', 'هل تريد الحذف؟', [
                  { text: 'إلغاء', style: 'cancel' },
                  { text: 'حذف', style: 'destructive', onPress: () => store.deleteBook(book.id) },
                ])} />
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
};

// ── Courses Tab ───────────────────────────────────────────────────────────────

const CoursesTab: React.FC = () => {
  const { colors } = useThemeStore();
  const store      = useLibraryStore();
  const [showAdd, setShowAdd]     = useState(false);
  const [title, setTitle]         = useState('');
  const [platform, setPlatform]   = useState('');

  const saveCourse = () => {
    if (!title.trim()) return;
    store.addCourse({
      id: Date.now().toString(), title: title.trim(),
      platform: platform.trim() || 'غير محدد', progress: 0, status: 'active', createdAt: Date.now(),
    });
    setTitle(''); setPlatform(''); setShowAdd(false);
  };

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.tabContent} showsVerticalScrollIndicator={false}>
      <View style={styles.actionRow}>
        <Button label="+ إضافة دورة" variant="secondary" size="sm" onPress={() => setShowAdd(true)} />
      </View>

      {showAdd && (
        <Card style={{ margin: Spacing[5] }}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>دورة جديدة</Text>
          <TextInput value={title} onChangeText={setTitle}
            placeholder="اسم الدورة..." placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, fontFamily: Typography.fontFamily.arabic }]}
            textAlign="right" />
          <TextInput value={platform} onChangeText={setPlatform}
            placeholder="المنصة (Udemy, Coursera...)" placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, fontFamily: Typography.fontFamily.arabic }]}
            textAlign="right" />
          <View style={styles.actionRow}>
            <Button label="حفظ" variant="primary" size="sm" onPress={saveCourse} />
            <Button label="إلغاء" variant="secondary" size="sm" onPress={() => setShowAdd(false)} />
          </View>
        </Card>
      )}

      {store.courses.length === 0 ? (
        <EmptyState icon="🎓" title="لا توجد دورات" subtitle="أضف أول دورة لتتابع تعلّمك" />
      ) : (
        store.courses.map((c) => (
          <Card key={c.id} style={{ marginHorizontal: Spacing[5], marginBottom: Spacing[3] }}>
            <Text style={[styles.bookTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>{c.title}</Text>
            <Text style={[styles.bookAuthor, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>{c.platform}</Text>
            <View style={{ marginTop: Spacing[3] }}>
              <ProgressBar value={c.progress} color={colors.primary} />
              <Text style={[styles.progressLabel, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>{c.progress}%</Text>
            </View>
            {c.status !== 'completed' && (
              <Button label="✅ اكتملت" variant="secondary" size="sm"
                onPress={() => store.updateCourse(c.id, { status: 'completed', progress: 100 })}
                style={{ marginTop: Spacing[3] }} />
            )}
          </Card>
        ))
      )}
    </ScrollView>
  );
};

// ── Hobbies Tab ───────────────────────────────────────────────────────────────

const HobbiesTab: React.FC = () => {
  const { colors } = useThemeStore();
  const store      = useLibraryStore();
  const [showAdd, setShowAdd]   = useState(false);
  const [name, setName]         = useState('');
  const [icon, setIcon]         = useState('🎨');
  const [hours, setHours]       = useState('');

  const saveHobby = () => {
    if (!name.trim()) return;
    store.addHobby({
      id: Date.now().toString(), name: name.trim(), icon,
      weeklyHours: parseFloat(hours) || 2, loggedHours: 0, createdAt: Date.now(),
    });
    setName(''); setHours(''); setShowAdd(false);
  };

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.tabContent} showsVerticalScrollIndicator={false}>
      <View style={styles.actionRow}>
        <Button label="+ إضافة هواية" variant="secondary" size="sm" onPress={() => setShowAdd(true)} />
      </View>

      {showAdd && (
        <Card style={{ margin: Spacing[5] }}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>هواية جديدة</Text>
          <TextInput value={icon} onChangeText={setIcon}
            placeholder="إيموجي..." placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, textAlign: 'center', fontSize: 24 }]} />
          <TextInput value={name} onChangeText={setName}
            placeholder="اسم الهواية..." placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, fontFamily: Typography.fontFamily.arabic }]}
            textAlign="right" />
          <TextInput value={hours} onChangeText={setHours}
            placeholder="الساعات الأسبوعية المستهدفة..." placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, fontFamily: Typography.fontFamily.arabic }]}
            textAlign="right" keyboardType="numeric" />
          <View style={styles.actionRow}>
            <Button label="حفظ" variant="primary" size="sm" onPress={saveHobby} />
            <Button label="إلغاء" variant="secondary" size="sm" onPress={() => setShowAdd(false)} />
          </View>
        </Card>
      )}

      {store.hobbies.length === 0 ? (
        <EmptyState icon="🎨" title="لا توجد هوايات" subtitle="سجّل هواياتك لتتابع وقتك معها" />
      ) : (
        store.hobbies.map((h) => {
          const pct = h.weeklyHours > 0 ? Math.min(100, Math.round((h.loggedHours / h.weeklyHours) * 100)) : 0;
          return (
            <Card key={h.id} style={{ marginHorizontal: Spacing[5], marginBottom: Spacing[3] }}>
              <View style={styles.hobbyHeader}>
                <Text style={{ fontSize: 28 }}>{h.icon}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.bookTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>{h.name}</Text>
                  <Text style={[styles.bookAuthor, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
                    {h.loggedHours}h / {h.weeklyHours}h أسبوعيًا
                  </Text>
                </View>
              </View>
              <ProgressBar value={pct} color={colors.accent} />
              <Button label="+ ساعة" variant="ghost" size="sm"
                onPress={() => store.updateHobby(h.id, { loggedHours: h.loggedHours + 1 })}
                style={{ marginTop: Spacing[3] }} />
            </Card>
          );
        })
      )}
    </ScrollView>
  );
};

// ── Main Screen ───────────────────────────────────────────────────────────────

export default function LibraryScreen() {
  const { user } = useAuthStore();
  const { colors } = useThemeStore();
  const store      = useLibraryStore();
  const { setBooks, setCourses, setHobbies } = store;
  const [loading, setLoading] = React.useState(false);

  useEffect(() => {
    if (!user?.id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [booksRes, coursesRes, hobbiesRes] = await Promise.all([
          authFetch('/api/library/books'),
          authFetch('/api/library/courses'),
          authFetch('/api/library/hobbies'),
        ]);
        const [booksData, coursesData, hobbiesData] = await Promise.all([
          booksRes.json(),
          coursesRes.json(),
          hobbiesRes.json(),
        ]);
        if (Array.isArray(booksData?.data))   setBooks(booksData.data);
        if (Array.isArray(coursesData?.data)) setCourses(coursesData.data);
        if (Array.isArray(hobbiesData?.data)) setHobbies(hobbiesData.data);
      } catch {}
      finally { setLoading(false); }
    };
    load();
  }, [user?.id]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgDeep }]}>
      <Header title="المكتبة 📚" />
      <InnerTabBar tabs={TABS} activeKey={store.activeTab} onChange={(k) => store.setActiveTab(k as any)} />
      {loading ? (
        <ActivityIndicator style={{ flex: 1 }} color={colors.primary} size="large" />
      ) : (
        <>
          {store.activeTab === 'books'   && <BooksTab />}
          {store.activeTab === 'courses' && <CoursesTab />}
          {store.activeTab === 'hobbies' && <HobbiesTab />}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen:        { flex: 1 },
  tabContent:    { paddingBottom: Spacing[16], gap: Spacing[4], paddingTop: Spacing[4] },
  sectionTitle:  { fontSize: Typography.fontSize.md, fontWeight: '600', textAlign: 'right', marginBottom: Spacing[3] },
  goalText:      { fontSize: Typography.fontSize.base, textAlign: 'right', marginBottom: Spacing[3] },
  input:         { borderWidth: 1, borderRadius: Radius.md, padding: Spacing[3], fontSize: Typography.fontSize.base, marginBottom: Spacing[3] },
  chipRow:       { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing[2], justifyContent: 'flex-end', marginBottom: Spacing[3] },
  chip:          { borderRadius: Radius.full, borderWidth: 1, paddingHorizontal: Spacing[3], paddingVertical: Spacing[2] },
  chipLabel:     { fontSize: Typography.fontSize.sm },
  actionRow:     { flexDirection: 'row', gap: Spacing[3], paddingHorizontal: Spacing[5], justifyContent: 'flex-end' },
  bookHeader:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: Spacing[2] },
  bookTitle:     { fontSize: Typography.fontSize.base, fontWeight: '700', textAlign: 'right', flex: 1 },
  bookStatus:    { fontSize: Typography.fontSize.xs },
  bookAuthor:    { fontSize: Typography.fontSize.sm, textAlign: 'right', marginBottom: Spacing[2] },
  progressLabel: { fontSize: Typography.fontSize.xs, textAlign: 'right', marginTop: Spacing[1] },
  hobbyHeader:   { flexDirection: 'row', gap: Spacing[3], alignItems: 'center', marginBottom: Spacing[3] },
});
