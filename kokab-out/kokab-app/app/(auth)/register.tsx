// app/(auth)/register.tsx
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  createUserWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import { firebaseAuth, API_URL } from '../../lib/firebase';
import { useAuthStore } from '../../store/auth.store';
import { useThemeStore } from '../../store/theme.store';
import { Typography, Spacing, Radius } from '../../constants/design-tokens';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { UserRole } from '../../shared/types/user';

export default function RegisterScreen() {
  const { colors } = useThemeStore();
  const router = useRouter();
  const { setUser, setFirebaseUid, setReady } = useAuthStore();
  const [name, setName]         = useState('');
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole]         = useState<UserRole>('husband');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading]   = useState(false);
  const [errors, setErrors]     = useState<Record<string, string>>({});

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = 'الاسم مطلوب';
    if (!email.trim()) errs.email = 'البريد الإلكتروني مطلوب';
    else if (!/\S+@\S+\.\S+/.test(email)) errs.email = 'بريد إلكتروني غير صالح';
    if (!password) errs.password = 'كلمة المرور مطلوبة';
    else if (password.length < 6) errs.password = 'على الأقل 6 أحرف';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      // 1) إنشاء الحساب في Firebase Auth
      const credential = await createUserWithEmailAndPassword(
        firebaseAuth,
        email.trim(),
        password,
      );
      const firebaseUser = credential.user;

      // 2) تحديث الاسم
      await updateProfile(firebaseUser, { displayName: name.trim() });

      // 3) إنشاء مستند المستخدم في Firestore عبر الـ Backend
      const token = await firebaseUser.getIdToken();
      const res = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: name.trim(), role }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? 'فشل إنشاء الحساب');
      }

      // ✅ حفظ بيانات المستخدم في الـ Store والانتقال لإعداد الملف الشخصي
      const data = await res.json();
      setFirebaseUid(firebaseUser.uid);
      setUser(data.user);
      setReady(true);

      router.replace('/(auth)/setup-profile');
    } catch (e: unknown) {
      const code = (e as { code?: string }).code;
      if (code === 'auth/email-already-in-use') {
        Alert.alert('خطأ', 'هذا البريد مستخدم بالفعل — سجّل الدخول بدلاً من ذلك.');
      } else if (code === 'auth/weak-password') {
        Alert.alert('خطأ', 'كلمة المرور ضعيفة جداً');
      } else if (code === 'auth/network-request-failed') {
        Alert.alert('خطأ', 'تعذّر الاتصال بالإنترنت، تحقق من اتصالك');
      } else {
        Alert.alert('خطأ', (e as Error).message ?? 'حدث خطأ أثناء إنشاء الحساب');
        console.error('Register error:', e);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: colors.bgDeep }]}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <TouchableOpacity
        onPress={() => router.back()}
        style={[styles.backBtn, { backgroundColor: colors.bgSurface }]}
      >
        <Text style={{ color: colors.primary, fontSize: 18 }}>→</Text>
      </TouchableOpacity>

      <Text style={[styles.title, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
        إنشاء حساب
      </Text>
      <Text style={[styles.subtitle, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
        ابدأ رحلتك الزوجية السعيدة 🌟
      </Text>

      <View style={styles.form}>
        <Input
          label="الاسم الكامل"
          value={name}
          onChangeText={setName}
          error={errors.name}
          icon={<Text style={{ fontSize: 18 }}>👤</Text>}
        />
        <Input
          label="البريد الإلكتروني"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          error={errors.email}
          icon={<Text style={{ fontSize: 18 }}>📧</Text>}
        />
        <Input
          label="كلمة المرور"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!showPass}
          error={errors.password}
          icon={<Text style={{ fontSize: 18 }}>🔒</Text>}
          rightIcon={<Text style={{ fontSize: 16 }}>{showPass ? '🙈' : '👁'}</Text>}
          onRightPress={() => setShowPass(!showPass)}
        />

        {/* اختيار الدور */}
        <View style={styles.roleSection}>
          <Text style={[styles.roleLabel, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
            أنا:
          </Text>
          <View style={styles.roleRow}>
            {(
              [
                { key: 'husband', label: 'زوج',  icon: '👨' },
                { key: 'wife',    label: 'زوجة', icon: '👩' },
              ] as { key: UserRole; label: string; icon: string }[]
            ).map((r) => (
              <TouchableOpacity
                key={r.key}
                onPress={() => setRole(r.key)}
                style={[
                  styles.roleChip,
                  {
                    backgroundColor: role === r.key ? colors.primary : colors.bgSurface,
                    borderColor:     role === r.key ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 24 }}>{r.icon}</Text>
                <Text
                  style={[
                    styles.roleChipText,
                    {
                      color:      role === r.key ? '#FFF' : colors.textSecondary,
                      fontFamily: Typography.fontFamily.arabic,
                    },
                  ]}
                >
                  {r.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <Button label="إنشاء الحساب" onPress={handleRegister} loading={loading} style={{ marginTop: Spacing[4] }} />

        <View style={styles.loginRow}>
          <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
            <Text style={[styles.loginLink, { color: colors.primary, fontFamily: Typography.fontFamily.arabic }]}>
              تسجيل الدخول
            </Text>
          </TouchableOpacity>
          <Text style={[styles.loginText, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
            لديك حساب؟
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen:       { flex: 1 },
  content:      { padding: Spacing[6], paddingTop: 60, minHeight: '100%' },
  backBtn:      { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start', marginBottom: Spacing[8] },
  title:        { fontSize: Typography.fontSize['2xl'], fontWeight: '800', textAlign: 'right', marginBottom: Spacing[2] },
  subtitle:     { fontSize: Typography.fontSize.base, textAlign: 'right', marginBottom: Spacing[8] },
  form:         { gap: Spacing[3] },
  roleSection:  { gap: Spacing[3] },
  roleLabel:    { fontSize: Typography.fontSize.base, fontWeight: '600', textAlign: 'right' },
  roleRow:      { flexDirection: 'row', gap: Spacing[3] },
  roleChip:     { flex: 1, flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: Spacing[2], paddingVertical: Spacing[4], borderRadius: Radius.lg, borderWidth: 2 },
  roleChipText: { fontSize: Typography.fontSize.md, fontWeight: '700' },
  loginRow:     { flexDirection: 'row', justifyContent: 'center', gap: Spacing[2], marginTop: Spacing[5] },
  loginText:    { fontSize: Typography.fontSize.base },
  loginLink:    { fontSize: Typography.fontSize.base, fontWeight: '700' },
});
