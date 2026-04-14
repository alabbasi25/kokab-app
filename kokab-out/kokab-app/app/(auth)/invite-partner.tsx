// app/(auth)/invite-partner.tsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Alert, Share,
} from 'react-native';
import { useRouter } from 'expo-router';
import { signOut } from 'firebase/auth';
import { firebaseAuth } from '../../lib/firebase';
import { authFetch } from '../../lib/firebase';
import { useAuthStore } from '../../store/auth.store';
import { useThemeStore } from '../../store/theme.store';
import { Typography, Spacing, Radius } from '../../constants/design-tokens';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';

export default function InvitePartnerScreen() {
  const { colors } = useThemeStore();
  const { user, reset } = useAuthStore();
  const router = useRouter();
  const [partnerCode, setPartnerCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [myCode, setMyCode]   = useState(user?.inviteCode ?? '');

  useEffect(() => {
    if (user?.inviteCode) setMyCode(user.inviteCode);
  }, [user]);

  const handleShareCode = async () => {
    try {
      await Share.share({
        message: `انضم إلى تطبيق كوكب معي! كود الدعوة: ${myCode}`,
        title: 'دعوة لتطبيق كوكب 🌟',
      });
    } catch { /* ignored */ }
  };

  const handleConnect = async () => {
    if (!partnerCode.trim()) {
      Alert.alert('تنبيه', 'أدخل كود الشريك');
      return;
    }
    setLoading(true);
    try {
      const res = await authFetch('/api/auth/connect-partner', {
        method: 'POST',
        body: JSON.stringify({ inviteCode: partnerCode.trim().toUpperCase() }),
      });
      if (res.ok) {
        router.replace('/(tabs)/home');
      } else {
        const err = await res.json();
        Alert.alert('خطأ', err.error ?? 'كود غير صالح');
      }
    } catch {
      Alert.alert('خطأ', 'تعذّر الاتصال بالخادم');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut(firebaseAuth);
    reset();
    router.replace('/(auth)/welcome');
  };

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: colors.bgDeep }]}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.title, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
        ربط الشريك 💑
      </Text>
      <Text style={[styles.subtitle, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
        شارك الكود مع شريك/ـتك أو أدخل الكود لتبدأوا رحلتكم معاً
      </Text>

      {/* كودي */}
      <View style={[styles.codeBox, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
        <Text style={[styles.codeLabel, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
          كودك الشخصي
        </Text>
        <Text style={[styles.codeValue, { color: colors.primary, fontFamily: Typography.fontFamily.arabic }]}>
          {myCode || '...'}
        </Text>
        <TouchableOpacity
          onPress={handleShareCode}
          style={[styles.shareBtn, { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.shareBtnText, { fontFamily: Typography.fontFamily.arabic }]}>
            📤 مشاركة الكود
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.divider}>
        <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
        <Text style={[styles.dividerText, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>أو</Text>
        <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
      </View>

      {/* أدخل كود الشريك */}
      <Input
        label="كود الشريك"
        value={partnerCode}
        onChangeText={(t) => setPartnerCode(t.toUpperCase())}
        autoCapitalize="characters"
        icon={<Text style={{ fontSize: 18 }}>🔗</Text>}
      />

      <Button
        label="ربط الحساب"
        onPress={handleConnect}
        loading={loading}
        style={{ marginTop: Spacing[2] }}
      />

      <TouchableOpacity style={styles.logoutWrap} onPress={handleLogout}>
        <Text style={[styles.logoutText, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
          تسجيل الخروج
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen:       { flex: 1 },
  content:      { padding: Spacing[6], paddingTop: 60, minHeight: '100%' },
  title:        { fontSize: Typography.fontSize['2xl'], fontWeight: '800', textAlign: 'right', marginBottom: Spacing[2] },
  subtitle:     { fontSize: Typography.fontSize.sm, textAlign: 'right', marginBottom: Spacing[8] },
  codeBox:      { borderRadius: Radius.lg, borderWidth: 1, padding: Spacing[5], alignItems: 'center', gap: Spacing[3], marginBottom: Spacing[6] },
  codeLabel:    { fontSize: Typography.fontSize.sm },
  codeValue:    { fontSize: 28, fontWeight: '800', letterSpacing: 4 },
  shareBtn:     { borderRadius: Radius.md, paddingVertical: Spacing[2], paddingHorizontal: Spacing[5] },
  shareBtnText: { color: '#FFF', fontWeight: '700', fontSize: Typography.fontSize.sm },
  divider:      { flexDirection: 'row', alignItems: 'center', gap: Spacing[3], marginBottom: Spacing[6] },
  dividerLine:  { flex: 1, height: 1 },
  dividerText:  { fontSize: Typography.fontSize.sm },
  logoutWrap:   { alignItems: 'center', marginTop: Spacing[8] },
  logoutText:   { fontSize: Typography.fontSize.sm },
});
