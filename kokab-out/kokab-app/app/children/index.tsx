// app/children/index.tsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator,
} from 'react-native';
import { useThemeStore }     from '../../store/theme.store';
import { useAuthStore }      from '../../store/auth.store';
import { useChildrenStore, Child, ChildGender, GrowthRecord, Vaccine } from '../../store/children.store';
import { Typography, Spacing, Radius } from '../../constants/design-tokens';
import { Header }            from '../../components/shared/Header';
import { InnerTabBar }       from '../../components/shared/InnerTabBar';
import { Card }              from '../../components/ui/Card';
import { Button }            from '../../components/ui/Button';
import { DatePicker }        from '../../components/ui/DatePicker';
import { EmptyState }        from '../../components/shared/EmptyState';
import { authFetch }         from '../../lib/firebase';

const PROFILE_TABS = [
  { key: 'info',     label: 'المعلومات' },
  { key: 'growth',   label: 'النمو'     },
  { key: 'vaccines', label: 'التطعيمات' },
];

// ── Child Profile ─────────────────────────────────────────────────────────────

const ChildProfile: React.FC<{ child: Child; onBack: () => void }> = ({ child, onBack }) => {
  const { colors }  = useThemeStore();
  const store       = useChildrenStore();
  const [activeTab, setActiveTab] = useState('info');

  const daysUntilBirthday = store.getDaysUntilBirthday(child.birthdate);
  const age = (() => {
    const birthYear = new Date(child.birthdate).getFullYear();
    return new Date().getFullYear() - birthYear;
  })();

  // Growth form state
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [growthNotes, setGrowthNotes] = useState('');

  // Vaccine form state
  const [vaccineName, setVaccineName] = useState('');
  const [dueDate, setDueDate]         = useState('');

  const addGrowth = () => {
    if (!weight || !height) return;
    store.addGrowthRecord(child.id, {
      id:     Date.now().toString(),
      date:   new Date().toISOString().split('T')[0],
      weight: parseFloat(weight),
      height: parseFloat(height),
      notes:  growthNotes.trim(),
    });
    setWeight(''); setHeight(''); setGrowthNotes('');
  };

  const addVaccine = () => {
    if (!vaccineName.trim() || !dueDate.trim()) return;
    store.addVaccine(child.id, {
      id:      Date.now().toString(),
      name:    vaccineName.trim(),
      dueDate: dueDate.trim(),
      done:    false,
      doneAt:  null,
      notes:   '',
    });
    setVaccineName(''); setDueDate('');
  };

  return (
    <View style={{ flex: 1 }}>
      <Header
        title={`${child.gender === 'male' ? '👦' : '👧'} ${child.name}`}
        showBack={false}
        rightActions={
          <TouchableOpacity onPress={onBack} style={{ padding: Spacing[2] }}>
            <Text style={{ color: colors.primary, fontSize: Typography.fontSize.lg }}>→</Text>
          </TouchableOpacity>
        }
      />

      {/* Info Bar */}
      <View style={[styles.infoBanner, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <View style={styles.infoItem}>
          <Text style={[styles.infoVal, { color: colors.primary, fontFamily: Typography.fontFamily.arabic }]}>{age}</Text>
          <Text style={[styles.infoLbl, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>سنة</Text>
        </View>
        <View style={[styles.infoDivider, { backgroundColor: colors.border }]} />
        <View style={styles.infoItem}>
          <Text style={[styles.infoVal, { color: colors.accent, fontFamily: Typography.fontFamily.arabic }]}>{daysUntilBirthday}</Text>
          <Text style={[styles.infoLbl, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>يوم للعيد</Text>
        </View>
        {child.bloodType && (
          <>
            <View style={[styles.infoDivider, { backgroundColor: colors.border }]} />
            <View style={styles.infoItem}>
              <Text style={[styles.infoVal, { color: colors.gold, fontFamily: Typography.fontFamily.arabic }]}>{child.bloodType}</Text>
              <Text style={[styles.infoLbl, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>فصيلة الدم</Text>
            </View>
          </>
        )}
      </View>

      <InnerTabBar tabs={PROFILE_TABS} activeKey={activeTab} onChange={setActiveTab} />

      <ScrollView contentContainerStyle={{ paddingBottom: Spacing[16], paddingTop: Spacing[4] }}>
        {/* Info Tab */}
        {activeTab === 'info' && (
          <Card style={{ marginHorizontal: Spacing[5] }}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
              معلومات {child.name}
            </Text>
            <View style={styles.infoRow}>
              <Text style={[styles.infoKey, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>تاريخ الميلاد</Text>
              <Text style={[styles.infoValue, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>{child.birthdate}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={[styles.infoKey, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>الجنس</Text>
              <Text style={[styles.infoValue, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
                {child.gender === 'male' ? 'ولد 👦' : 'بنت 👧'}
              </Text>
            </View>
            {child.notes ? (
              <View style={styles.infoRow}>
                <Text style={[styles.infoKey, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>ملاحظات</Text>
                <Text style={[styles.infoValue, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>{child.notes}</Text>
              </View>
            ) : null}
            {child.achievements.length > 0 && (
              <View style={{ marginTop: Spacing[4] }}>
                <Text style={[styles.sectionTitle, { color: colors.accent, fontFamily: Typography.fontFamily.arabic }]}>🏆 الإنجازات</Text>
                {child.achievements.map((ach, i) => (
                  <Text key={i} style={[styles.achievement, { color: colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>
                    • {ach}
                  </Text>
                ))}
              </View>
            )}
          </Card>
        )}

        {/* Growth Tab */}
        {activeTab === 'growth' && (
          <>
            <Card style={{ marginHorizontal: Spacing[5] }}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>تسجيل نمو جديد</Text>
              <TextInput value={weight} onChangeText={setWeight}
                placeholder="الوزن (كجم)..." placeholderTextColor={colors.textMuted}
                style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, fontFamily: Typography.fontFamily.arabic }]}
                textAlign="right" keyboardType="numeric" />
              <TextInput value={height} onChangeText={setHeight}
                placeholder="الطول (سم)..." placeholderTextColor={colors.textMuted}
                style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, fontFamily: Typography.fontFamily.arabic }]}
                textAlign="right" keyboardType="numeric" />
              <TextInput value={growthNotes} onChangeText={setGrowthNotes}
                placeholder="ملاحظات..." placeholderTextColor={colors.textMuted}
                style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, fontFamily: Typography.fontFamily.arabic }]}
                textAlign="right" />
              <Button label="حفظ القياس" variant="primary" size="sm" onPress={addGrowth} />
            </Card>

            {child.growth.length === 0 ? (
              <EmptyState icon="📏" title="لا توجد قياسات" subtitle="ابدأ بتسجيل نمو طفلك" />
            ) : (
              child.growth.slice().reverse().map((rec) => (
                <Card key={rec.id} style={{ marginHorizontal: Spacing[5], marginBottom: Spacing[3] }}>
                  <Text style={[styles.growthDate, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>{rec.date}</Text>
                  <View style={styles.growthStats}>
                    <View style={styles.growthStat}>
                      <Text style={[styles.growthVal, { color: colors.primary, fontFamily: Typography.fontFamily.arabic }]}>{rec.weight} كجم</Text>
                      <Text style={[styles.growthLbl, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>الوزن</Text>
                    </View>
                    <View style={styles.growthStat}>
                      <Text style={[styles.growthVal, { color: colors.accent, fontFamily: Typography.fontFamily.arabic }]}>{rec.height} سم</Text>
                      <Text style={[styles.growthLbl, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>الطول</Text>
                    </View>
                  </View>
                  {!!rec.notes && (
                    <Text style={[styles.growthNoteText, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>{rec.notes}</Text>
                  )}
                </Card>
              ))
            )}
          </>
        )}

        {/* Vaccines Tab */}
        {activeTab === 'vaccines' && (
          <>
            <Card style={{ marginHorizontal: Spacing[5] }}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>إضافة تطعيم</Text>
              <TextInput value={vaccineName} onChangeText={setVaccineName}
                placeholder="اسم التطعيم..." placeholderTextColor={colors.textMuted}
                style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, fontFamily: Typography.fontFamily.arabic }]}
                textAlign="right" />
              <DatePicker
                label="التاريخ المقرر"
                value={dueDate}
                onChange={setDueDate}
                icon={<Text style={{ fontSize: 16 }}>💉</Text>}
                minYear={new Date().getFullYear()}
                maxYear={new Date().getFullYear() + 10}
              />
              <Button label="حفظ التطعيم" variant="primary" size="sm" onPress={addVaccine} />
            </Card>

            {child.vaccines.length === 0 ? (
              <EmptyState icon="💉" title="لا توجد تطعيمات" subtitle="أضف جدول تطعيمات طفلك" />
            ) : (
              child.vaccines.map((v) => (
                <Card key={v.id} style={{ marginHorizontal: Spacing[5], marginBottom: Spacing[3] }}>
                  <View style={styles.vaccineRow}>
                    <Text style={[styles.vaccineName, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>{v.name}</Text>
                    <TouchableOpacity
                      onPress={() => store.updateVaccine(child.id, v.id, !v.done)}
                      style={[styles.vaccineCheck, { backgroundColor: v.done ? colors.success : colors.bgSurface, borderColor: v.done ? colors.success : colors.border }]}>
                      <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '700' }}>{v.done ? '✓' : ''}</Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={[styles.vaccineDate, { color: v.done ? colors.success : colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
                    {v.done ? `✅ تم بتاريخ ${v.doneAt?.split('T')[0]}` : `📅 مقرر: ${v.dueDate}`}
                  </Text>
                </Card>
              ))
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
};

// ── Children List ─────────────────────────────────────────────────────────────

const ChildrenList: React.FC<{ onSelect: (id: string) => void }> = ({ onSelect }) => {
  const { colors }  = useThemeStore();
  const { user }    = useAuthStore();
  const store       = useChildrenStore();
  const [showAdd, setShowAdd]       = useState(false);
  const [name, setName]             = useState('');
  const [gender, setGender]         = useState<ChildGender>('male');
  const [birthdate, setBirthdate]   = useState('');
  const [bloodType, setBloodType]   = useState('');
  const [notes, setNotes]           = useState('');

  const saveChild = async () => {
    if (!name.trim() || !birthdate.trim()) { Alert.alert('', 'أدخل الاسم وتاريخ الميلاد'); return; }
    const payload = {
      coupleId:  user?.coupleId ?? '',
      name:      name.trim(),
      gender,
      birthdate: birthdate.trim(),
      bloodType: bloodType.trim() || null,
      notes:     notes.trim(),
    };
    try {
      const res  = await authFetch('/api/children', { method: 'POST', body: JSON.stringify(payload) });
      const data = await res.json();
      if (data.child) store.addChild(data.child);
      else store.addChild({ ...payload, id: Date.now().toString(), avatar: null, growth: [], vaccines: [], achievements: [], createdAt: Date.now() });
    } catch {
      store.addChild({ ...payload, id: Date.now().toString(), avatar: null, growth: [], vaccines: [], achievements: [], createdAt: Date.now() });
    }
    setName(''); setBirthdate(''); setBloodType(''); setNotes(''); setShowAdd(false);
  };

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: Spacing[16], paddingTop: Spacing[4] }}>
      <View style={[styles.actionRow, { paddingHorizontal: Spacing[5] }]}>
        <Button label="+ إضافة طفل" variant="secondary" size="sm" onPress={() => setShowAdd(true)} />
      </View>

      {showAdd && (
        <Card style={{ margin: Spacing[5] }}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>طفل جديد</Text>
          <TextInput value={name} onChangeText={setName}
            placeholder="اسم الطفل..." placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, fontFamily: Typography.fontFamily.arabic }]}
            textAlign="right" />
          <DatePicker
            label="تاريخ الميلاد"
            value={birthdate}
            onChange={setBirthdate}
            icon={<Text style={{ fontSize: 16 }}>🎂</Text>}
            minYear={new Date().getFullYear() - 20}
            maxYear={new Date().getFullYear()}
          />
          <TextInput value={bloodType} onChangeText={setBloodType}
            placeholder="فصيلة الدم (اختياري)..." placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, fontFamily: Typography.fontFamily.arabic }]}
            textAlign="right" />
          <TextInput value={notes} onChangeText={setNotes}
            placeholder="ملاحظات..." placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, fontFamily: Typography.fontFamily.arabic }]}
            textAlign="right" />
          <View style={styles.genderRow}>
            <TouchableOpacity
              onPress={() => setGender('male')}
              style={[styles.genderBtn, { backgroundColor: gender === 'male' ? colors.primary : colors.bgSurface, borderColor: gender === 'male' ? colors.primary : colors.border }]}>
              <Text style={[styles.genderLabel, { color: gender === 'male' ? '#FFF' : colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>👦 ولد</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setGender('female')}
              style={[styles.genderBtn, { backgroundColor: gender === 'female' ? colors.accent : colors.bgSurface, borderColor: gender === 'female' ? colors.accent : colors.border }]}>
              <Text style={[styles.genderLabel, { color: gender === 'female' ? '#FFF' : colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>👧 بنت</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.actionRow}>
            <Button label="حفظ" variant="primary" size="sm" onPress={saveChild} />
            <Button label="إلغاء" variant="secondary" size="sm" onPress={() => setShowAdd(false)} />
          </View>
        </Card>
      )}

      {store.children.length === 0 ? (
        <EmptyState icon="👨‍👩‍👧" title="لا يوجد أطفال مسجّلون" subtitle="أضف بيانات أطفالك لمتابعة نموهم" />
      ) : (
        store.children.map((child) => {
          const days = store.getDaysUntilBirthday(child.birthdate);
          return (
            <TouchableOpacity key={child.id} onPress={() => onSelect(child.id)} activeOpacity={0.85}>
              <Card style={{ marginHorizontal: Spacing[5], marginBottom: Spacing[3] }}>
                <View style={styles.childCardRow}>
                  <Text style={{ fontSize: 40 }}>{child.gender === 'male' ? '👦' : '👧'}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.childName, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>{child.name}</Text>
                    <Text style={[styles.childSub, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>{child.birthdate}</Text>
                    <Text style={[styles.childBday, { color: days <= 7 ? colors.accent : colors.textSecondary, fontFamily: Typography.fontFamily.arabic }]}>
                      🎂 {days === 0 ? 'عيد ميلاده اليوم! 🎉' : `${days} يوم للعيد`}
                    </Text>
                  </View>
                  <Text style={{ color: colors.textMuted, fontSize: Typography.fontSize.lg }}>›</Text>
                </View>
              </Card>
            </TouchableOpacity>
          );
        })
      )}
    </ScrollView>
  );
};

// ── Main Screen ───────────────────────────────────────────────────────────────

export default function ChildrenScreen() {
  const { colors } = useThemeStore();
  const { user }   = useAuthStore();
  const store      = useChildrenStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Auth guard
  useEffect(() => {
    if (!user?.coupleId) return;
    const load = async () => {
      store.setLoading(true);
      try {
        const res  = await authFetch(`/api/children/${user.coupleId}`);
        const data = await res.json();
        if (data.children) store.setChildren(data.children);
      } catch {} finally {
        store.setLoading(false);
      }
    };
    load();
  }, [user?.coupleId]);

  const selectedChild = selectedId ? store.children.find((c) => c.id === selectedId) ?? null : null;

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgDeep }]}>
      {selectedChild ? (
        <ChildProfile child={selectedChild} onBack={() => setSelectedId(null)} />
      ) : (
        <>
          <Header title="أطفالنا 👨‍👩‍👧" />
          <ChildrenList onSelect={setSelectedId} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen:        { flex: 1 },
  sectionTitle:  { fontSize: Typography.fontSize.md, fontWeight: '600', textAlign: 'right', marginBottom: Spacing[3] },
  input:         { borderWidth: 1, borderRadius: Radius.md, padding: Spacing[3], fontSize: Typography.fontSize.base, marginBottom: Spacing[3] },
  actionRow:     { flexDirection: 'row', gap: Spacing[3], justifyContent: 'flex-end', marginBottom: Spacing[4] },
  genderRow:     { flexDirection: 'row', gap: Spacing[3], justifyContent: 'flex-end', marginBottom: Spacing[4] },
  genderBtn:     { flex: 1, borderRadius: Radius.lg, borderWidth: 1, paddingVertical: Spacing[3], alignItems: 'center' },
  genderLabel:   { fontSize: Typography.fontSize.base, fontWeight: '600' },

  infoBanner:    { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', padding: Spacing[4], borderBottomWidth: 1, borderTopWidth: 1 },
  infoItem:      { alignItems: 'center' },
  infoVal:       { fontSize: Typography.fontSize.xl, fontWeight: '800' },
  infoLbl:       { fontSize: Typography.fontSize.xs, marginTop: Spacing[1] },
  infoDivider:   { width: 1, height: 40 },
  infoRow:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: Spacing[2], borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'transparent' },
  infoKey:       { fontSize: Typography.fontSize.sm },
  infoValue:     { fontSize: Typography.fontSize.sm, fontWeight: '600' },
  achievement:   { fontSize: Typography.fontSize.base, marginBottom: Spacing[2] },

  growthDate:    { fontSize: Typography.fontSize.xs, textAlign: 'right', marginBottom: Spacing[2] },
  growthStats:   { flexDirection: 'row', gap: Spacing[8], justifyContent: 'flex-end' },
  growthStat:    { alignItems: 'center' },
  growthVal:     { fontSize: Typography.fontSize.lg, fontWeight: '700' },
  growthLbl:     { fontSize: Typography.fontSize.xs, marginTop: Spacing[1] },
  growthNoteText:{ fontSize: Typography.fontSize.sm, textAlign: 'right', marginTop: Spacing[2] },

  vaccineRow:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing[2] },
  vaccineName:   { fontSize: Typography.fontSize.base, fontWeight: '600', flex: 1, textAlign: 'right' },
  vaccineCheck:  { width: 28, height: 28, borderRadius: Radius.full, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  vaccineDate:   { fontSize: Typography.fontSize.sm, textAlign: 'right' },

  childCardRow:  { flexDirection: 'row', alignItems: 'center', gap: Spacing[4] },
  childName:     { fontSize: Typography.fontSize.md, fontWeight: '700' },
  childSub:      { fontSize: Typography.fontSize.sm, marginTop: Spacing[1] },
  childBday:     { fontSize: Typography.fontSize.sm, marginTop: Spacing[1], fontWeight: '600' },
});
