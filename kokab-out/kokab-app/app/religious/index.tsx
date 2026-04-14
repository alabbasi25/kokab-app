// app/religious/index.tsx — Phase 3
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Alert, Animated as RNAnimated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Header }      from '../../components/shared/Header';
import { InnerTabBar } from '../../components/shared/InnerTabBar';
import { Button }      from '../../components/ui/Button';
import { Card }        from '../../components/ui/Card';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { useThemeStore }   from '../../store/theme.store';
import { useAuthStore }    from '../../store/auth.store';
import { useReligiousStore, DhikrItem } from '../../store/religious.store';
import { Typography, Spacing, Radius } from '../../constants/design-tokens';

const TABS = [
  { key:'morning', label:'الصباح', icon:'☀️' },
  { key:'evening', label:'المساء', icon:'🌙' },
  { key:'dua',     label:'أدعية',  icon:'🤲' },
  { key:'ai',      label:'AI',     icon:'🤖' },
];

const DUAS = [
  { id:'d1', title:'دعاء الكرب',      text:'اللَّهُمَّ رَحْمَتَكَ أَرْجُو، فَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ' },
  { id:'d2', title:'دعاء الزوجين',    text:'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا' },
  { id:'d3', title:'دعاء الرزق',      text:'اللَّهُمَّ اكْفِنِي بِحَلَالِكَ عَنْ حَرَامِكَ، وَأَغْنِنِي بِفَضْلِكَ عَمَّنْ سِوَاكَ' },
  { id:'d4', title:'دعاء الهداية',    text:'اللَّهُمَّ اهْدِنِي فِيمَنْ هَدَيْتَ، وَعَافِنِي فِيمَنْ عَافَيْتَ' },
  { id:'d5', title:'دعاء قضاء الدين', text:'اللَّهُمَّ اكْفِنِي بِحَلَالِكَ عَنْ حَرَامِكَ وَأَغْنِنِي بِفَضْلِكَ عَمَّنْ سِوَاكَ' },
];

function DhikrCounter({ dhikr, current, onTap, onNext }: {
  dhikr: DhikrItem; current: number; onTap: () => void; onNext: () => void;
}) {
  const { colors } = useThemeStore();
  const scale = useRef(new RNAnimated.Value(1)).current;
  const done  = current >= dhikr.count;
  const dots  = Math.min(dhikr.count, 20);
  const filled = Math.round((current / dhikr.count) * dots);

  const handleTap = useCallback(() => {
    if (done) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onTap();
    RNAnimated.sequence([
      RNAnimated.timing(scale, { toValue:1.14, duration:90,  useNativeDriver:true }),
      RNAnimated.timing(scale, { toValue:1,    duration:120, useNativeDriver:true }),
    ]).start();
  }, [done, onTap]);

  return (
    <View style={s.ctrWrap}>
      <Card style={s.dhikrCard}>
        <Text style={[s.dhikrText, { color:colors.textPrimary, fontFamily:Typography.fontFamily.quran }]}>
          {dhikr.text}
        </Text>
        <Text style={[s.dhikrCat, { color:colors.textMuted, fontFamily:Typography.fontFamily.arabic }]}>
          {dhikr.category}
        </Text>
        <View style={s.dots}>
          {Array.from({ length: dots }).map((_,i) => (
            <View key={i} style={[s.dot, { backgroundColor: i < filled ? colors.primary : colors.bgSurface, borderColor: colors.border }]} />
          ))}
        </View>
        <Text style={[s.countLbl, { color:colors.primary, fontFamily:Typography.fontFamily.arabic }]}>
          {current} / {dhikr.count}
        </Text>
      </Card>
      {done ? (
        <TouchableOpacity style={[s.nextBtn, { backgroundColor:colors.success }]} onPress={onNext}>
          <Text style={[s.nextBtnTxt, { fontFamily:Typography.fontFamily.arabic }]}>✅ تم — الذكر التالي →</Text>
        </TouchableOpacity>
      ) : (
        <RNAnimated.View style={{ transform:[{ scale }] }}>
          <TouchableOpacity style={[s.tapBtn, { backgroundColor:colors.primary }]} onPress={handleTap} activeOpacity={0.85}>
            <Text style={s.tapNum}>{current}</Text>
            <Text style={[s.tapLbl, { fontFamily:Typography.fontFamily.arabic }]}>اضغط للتسبيح</Text>
          </TouchableOpacity>
        </RNAnimated.View>
      )}
    </View>
  );
}

export default function ReligiousScreen() {
  const { colors } = useThemeStore();
  const { user } = useAuthStore();
  const partnerLabel = user?.role === 'husband' ? 'زوجتك' : 'زوجك';
  const {
    morningAzkar, eveningAzkar,
    activeType, currentDhikrIdx, myProgress,
    sharedSessionActive, partnerOnline, partnerProgress,
    setAzkar, startSoloSession, tap, nextDhikr, resetSession,
    aiGreeting, setAiGreeting,
  } = useReligiousStore();

  const [activeTab, setActiveTab] = useState('morning');
  const [loadingAzkar, setLoadingAzkar] = useState(false);
  const [aiLoading, setAiLoading]       = useState(false);

  const getToken = async () => {
    const { firebaseAuth } = await import('../../lib/firebase');
    return firebaseAuth.currentUser?.getIdToken() ?? '';
  };

  useEffect(() => {
    const load = async (type: 'morning' | 'evening') => {
      const list = type === 'morning' ? morningAzkar : eveningAzkar;
      if (list.length) return;
      setLoadingAzkar(true);
      try {
        const token = await getToken();
        const res   = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/api/religious/azkar-data?type=${type}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        setAzkar(type, data.azkar ?? []);
      } catch {
        setAzkar(type, [
          { id:`${type}1`, text:'سُبْحَانَ اللهِ وَبِحَمْدِهِ', count:100, category:'تسبيح' },
          { id:`${type}2`, text:'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ', count:10, category:'تهليل' },
          { id:`${type}3`, text:'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ', count:10, category:'صلاة النبي' },
        ]);
      } finally { setLoadingAzkar(false); }
    };
    load('morning');
    load('evening');
  }, []);

  const fetchAiGreeting = useCallback(async (type = 'morning_greeting') => {
    setAiLoading(true);
    try {
      const token = await getToken();
      const res   = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/api/ai/religious`, {
        method:'POST', headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${token}` },
        body: JSON.stringify({ type }),
      });
      const data = await res.json();
      setAiGreeting(data.text ?? 'تعذر الاتصال');
    } catch { setAiGreeting('تعذر الاتصال بـ AI'); }
    finally { setAiLoading(false); }
  }, []);

  useEffect(() => { if (activeTab === 'ai' && !aiGreeting) fetchAiGreeting(); }, [activeTab]);

  const currentList = activeType === 'morning' ? morningAzkar : eveningAzkar;
  const currentDhikr: DhikrItem | undefined = currentList[currentDhikrIdx];
  const totalDone = currentList.filter(d => (myProgress[d.id] ?? 0) >= d.count).length;
  const allDone   = activeType && totalDone >= currentList.length && currentList.length > 0;
  const isAzkarTab = activeTab === 'morning' || activeTab === 'evening';

  return (
    <View style={[s.screen, { backgroundColor: colors.bgDeep }]}>
      <SafeAreaView edges={['top']} style={{ flex:1 }}>
        <Header
          title="الدينية"
          rightActions={activeType ? (
            <TouchableOpacity onPress={resetSession}>
              <Text style={{ color:colors.error, fontFamily:Typography.fontFamily.arabic, fontSize:Typography.fontSize.sm }}>إيقاف</Text>
            </TouchableOpacity>
          ) : undefined}
        />
        <InnerTabBar tabs={TABS} activeKey={activeTab} onChange={(k) => { setActiveTab(k); if (activeType) resetSession(); }} />

        {/* DUA TAB */}
        {activeTab === 'dua' && (
          <ScrollView contentContainerStyle={{ padding:Spacing[5], gap:Spacing[4] }}>
            {DUAS.map(d => (
              <Card key={d.id} style={{ gap:Spacing[3] }}>
                <Text style={[s.duaTitle, { color:colors.primary, fontFamily:Typography.fontFamily.arabic }]}>{d.title}</Text>
                <Text style={[s.duaText, { color:colors.textPrimary, fontFamily:Typography.fontFamily.quran }]}>{d.text}</Text>
              </Card>
            ))}
            <View style={{ height:80 }} />
          </ScrollView>
        )}

        {/* AI TAB */}
        {activeTab === 'ai' && (
          <ScrollView contentContainerStyle={{ padding:Spacing[5], gap:Spacing[4] }}>
            <Card style={{ gap:Spacing[4] }}>
              <View style={{ flexDirection:'row', alignItems:'center', gap:Spacing[3] }}>
                <Text style={{ fontSize:28 }}>🤖</Text>
                <Text style={[s.aiTitle, { color:colors.primary, fontFamily:Typography.fontFamily.arabic }]}>كوكب AI الديني</Text>
              </View>
              {aiLoading
                ? <Text style={[{ color:colors.textMuted, fontFamily:Typography.fontFamily.arabic, textAlign:'right' }]}>جارٍ التحميل...</Text>
                : <Text style={[s.aiText, { color:colors.textPrimary, fontFamily:Typography.fontFamily.arabic }]}>{aiGreeting ?? '...'}</Text>
              }
              <Button label="🔄 تجديد" variant="ghost" size="sm" onPress={() => fetchAiGreeting()} loading={aiLoading} />
            </Card>
            {[
              { type:'dua_suggestion',   label:'🤲 اقتراح دعاء' },
              { type:'quran_reflection', label:'📖 تأمل قرآني' },
            ].map(item => (
              <Button key={item.type} label={item.label} variant="secondary" size="md" onPress={async () => {
                setAiLoading(true);
                try {
                  const token = await getToken();
                  const res   = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/api/ai/religious`, {
                    method:'POST', headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${token}` },
                    body: JSON.stringify({ type: item.type }),
                  });
                  const data = await res.json();
                  Alert.alert(item.label, data.text ?? 'تعذر الاتصال');
                } catch { Alert.alert('خطأ','تعذر الاتصال بـ AI'); }
                finally { setAiLoading(false); }
              }} loading={aiLoading} />
            ))}
            <View style={{ height:80 }} />
          </ScrollView>
        )}

        {/* AZKAR TABS */}
        {isAzkarTab && (
          <ScrollView contentContainerStyle={s.content}>
            {sharedSessionActive && (
              <View style={[s.partnerBar, { backgroundColor:colors.bgSurface }]}>
                <View style={s.pStatus}><View style={[s.dot2, { backgroundColor:colors.success }]} /><Text style={[s.pName, { color:colors.textPrimary, fontFamily:Typography.fontFamily.arabic }]}>أنت</Text></View>
                <Text style={{ color:colors.textMuted, fontSize:Typography.fontSize.xs }}>جلسة مشتركة</Text>
                <View style={s.pStatus}><Text style={[s.pName, { color:colors.textPrimary, fontFamily:Typography.fontFamily.arabic }]}>{partnerLabel}</Text><View style={[s.dot2, { backgroundColor:partnerOnline ? colors.success : colors.textMuted }]} /></View>
              </View>
            )}

            {!activeType && (
              <View style={s.startWrap}>
                <Text style={{ fontSize:72, textAlign:'center' }}>{activeTab === 'morning' ? '☀️' : '🌙'}</Text>
                <Text style={[s.startTitle, { color:colors.textPrimary, fontFamily:Typography.fontFamily.arabic }]}>
                  أذكار {activeTab === 'morning' ? 'الصباح' : 'المساء'}
                </Text>
                <Text style={[s.startSub, { color:colors.textSecondary, fontFamily:Typography.fontFamily.arabic }]}>
                  {(activeTab === 'morning' ? morningAzkar : eveningAzkar).length} ذكر
                </Text>
                <Button label="▶ ابدأ الأذكار" onPress={() => startSoloSession(activeTab as 'morning' | 'evening')} loading={loadingAzkar} size="lg" style={{ marginTop:Spacing[6], width:'100%' }} />
              </View>
            )}

            {activeType && currentDhikr && !allDone && (
              <>
                <View style={s.progSec}>
                  <Text style={[s.progLbl, { color:colors.textMuted, fontFamily:Typography.fontFamily.arabic }]}>{totalDone} / {currentList.length} أذكار مكتملة</Text>
                  <ProgressBar value={currentList.length > 0 ? Math.round((totalDone / currentList.length) * 100) : 0} style={{ marginTop:Spacing[2] }} />
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.stepsRow}>
                  {currentList.map((d,i) => {
                    const done2 = (myProgress[d.id] ?? 0) >= d.count;
                    const cur   = i === currentDhikrIdx;
                    return (
                      <View key={d.id} style={[s.stepDot, { backgroundColor: done2 ? colors.success : cur ? colors.primary : colors.bgSurface, borderColor: cur ? colors.primary : colors.border }]}>
                        <Text style={{ color: done2 || cur ? '#FFF' : colors.textMuted, fontSize:10, fontWeight:'700' }}>{i+1}</Text>
                      </View>
                    );
                  })}
                </ScrollView>
                <DhikrCounter dhikr={currentDhikr} current={myProgress[currentDhikr.id] ?? 0} onTap={() => tap(currentDhikr.id)} onNext={nextDhikr} />
                {sharedSessionActive && (
                  <Card style={s.partnerProg} variant="surface">
                    <Text style={[s.partnerProgTitle, { color:colors.textSecondary, fontFamily:Typography.fontFamily.arabic }]}>{`تقدم ${partnerLabel}`}</Text>
                    <Text style={[s.partnerProgCount, { color:colors.accent, fontFamily:Typography.fontFamily.arabic }]}>{partnerProgress[currentDhikr.id] ?? 0} / {currentDhikr.count}</Text>
                    <ProgressBar value={currentDhikr.count > 0 ? Math.round(((partnerProgress[currentDhikr.id] ?? 0) / currentDhikr.count) * 100) : 0} color="accent" />
                  </Card>
                )}
              </>
            )}

            {activeType && allDone && (
              <View style={s.completedWrap}>
                <Text style={{ fontSize:80, textAlign:'center' }}>🎉</Text>
                <Text style={[s.completedTxt, { color:colors.success, fontFamily:Typography.fontFamily.arabic }]}>
                  أتممت أذكار {activeType === 'morning' ? 'الصباح' : 'المساء'}!
                </Text>
                <Button label="العودة" variant="secondary" onPress={resetSession} style={{ marginTop:Spacing[6] }} />
              </View>
            )}
            <View style={{ height:100 }} />
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  screen:   { flex:1 },
  content:  { paddingHorizontal:Spacing[5], paddingTop:Spacing[4] },
  partnerBar:{ flexDirection:'row', alignItems:'center', justifyContent:'space-between', padding:Spacing[3], borderRadius:Radius.lg, marginBottom:Spacing[4] },
  pStatus:  { flexDirection:'row', alignItems:'center', gap:Spacing[2] },
  dot2:     { width:8, height:8, borderRadius:4 },
  pName:    { fontSize:Typography.fontSize.sm, fontWeight:'600' },
  startWrap:{ alignItems:'center', paddingTop:Spacing[10] },
  startTitle:{ fontSize:Typography.fontSize.xl, fontWeight:'700', marginTop:Spacing[4] },
  startSub: { fontSize:Typography.fontSize.base, marginTop:Spacing[2] },
  progSec:  { marginBottom:Spacing[4] },
  progLbl:  { fontSize:Typography.fontSize.sm, textAlign:'right' },
  stepsRow: { paddingBottom:Spacing[4], gap:Spacing[2] },
  stepDot:  { width:28, height:28, borderRadius:14, alignItems:'center', justifyContent:'center', borderWidth:1.5 },
  ctrWrap:  { alignItems:'center', gap:Spacing[5] },
  dhikrCard:{ width:'100%', gap:Spacing[4], alignItems:'center' },
  dhikrText:{ fontSize:Typography.fontSize.lg, fontWeight:'700', textAlign:'center', lineHeight:34 },
  dhikrCat: { fontSize:Typography.fontSize.sm },
  dots:     { flexDirection:'row', flexWrap:'wrap', justifyContent:'center', gap:4 },
  dot:      { width:10, height:10, borderRadius:5, borderWidth:1 },
  countLbl: { fontSize:Typography.fontSize.lg, fontWeight:'700' },
  tapBtn:   { width:160, height:160, borderRadius:80, alignItems:'center', justifyContent:'center', shadowColor:'#8B5CF6', shadowOffset:{width:0,height:0}, shadowOpacity:0.5, shadowRadius:24, elevation:14 },
  tapNum:   { fontSize:Typography.fontSize.display, fontWeight:'800', color:'#FFF' },
  tapLbl:   { fontSize:Typography.fontSize.sm, color:'rgba(255,255,255,0.8)', marginTop:4 },
  nextBtn:  { width:'100%', height:52, borderRadius:Radius.full, alignItems:'center', justifyContent:'center' },
  nextBtnTxt:{ fontSize:Typography.fontSize.md, fontWeight:'700', color:'#FFF' },
  partnerProg:{ width:'100%', gap:Spacing[3] },
  partnerProgTitle:{ fontSize:Typography.fontSize.sm, textAlign:'right' },
  partnerProgCount:{ fontSize:Typography.fontSize.xl, fontWeight:'700', textAlign:'center' },
  completedWrap:{ alignItems:'center', paddingTop:Spacing[10] },
  completedTxt: { fontSize:Typography.fontSize.xl, fontWeight:'700', marginTop:Spacing[4], textAlign:'center' },
  aiTitle: { fontSize:Typography.fontSize.md, fontWeight:'700' },
  aiText:  { fontSize:Typography.fontSize.base, lineHeight:26, textAlign:'right' },
  duaTitle:{ fontSize:Typography.fontSize.md, fontWeight:'700', textAlign:'right' },
  duaText: { fontSize:Typography.fontSize.base, lineHeight:28, textAlign:'right' },
});
