// app/(auth)/login.tsx
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from 'firebase/auth';
import { firebaseAuth, API_URL } from '../../lib/firebase';
import { useAuthStore } from '../../store/auth.store';
import { useThemeStore } from '../../store/theme.store';
import { Typography, Spacing } from '../../constants/design-tokens';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';

export default function LoginScreen() {
  const { colors } = useThemeStore();
  const { setUser, setFirebaseUid, setReady } = useAuthStore();
  const router = useRouter();
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading]   = useState(false);
  const [errors, setErrors]     = useState<{ email?: string; password?: string }>({});

  const validate = () => {
    const errs: typeof errors = {};
    if (!email.trim()) errs.email = 'البريد الإلكتروني مطلوب';
    else if (!/\S+@\S+\.\S+/.test(email)) errs.email = 'بريد إلكتروني غير صالح';
    if (!password) errs.password = 'كلمة المرور مطلوبة';
    else if (password.length < 6) errs.password = 'على الأقل 6 أحرف';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleLogin = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const credential = await signInWithEmailAndPassword(
        firebaseAuth,
        email.trim(),
        password,
      );
      const firebaseUser = credential.user;
      const token = await firebaseUser.getIdToken();

      // التحقق من وجود مستند المستخدم في Firestore
      const res = await fetch(`${API_URL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 404) {
        // حساب Firebase موجود لكن لم يتم إكمال التسجيل
        await signOut(firebaseAuth);
        Alert.alert(
          'تنبيه',
          'يجب إنشاء حساب أولاً قبل تسجيل الدخول.',
          [{ text: 'إنشاء حساب', onPress: () => router.replace('/(auth)/register') }],
        );
        return;
      }

      if (!res.ok) {
        await signOut(firebaseAuth);
        Alert.alert('خطأ', 'حدث خطأ في الخادم، حاول مجدداً');
        return;
      }

      const data = await res.json();
      setFirebaseUid(firebaseUser.uid);
      setUser(data.user);
      setReady(true);

      if (data.user.partnerConnected) {
        router.replace('/(tabs)/home');
      } else {
        router.replace('/(auth)/invite-partner');
      }
    } catch (e: unknown) {
      const code = (e as { code?: string }).code;
      if (
        code === 'auth/user-not-found' ||
        code === 'auth/wrong-password' ||
        code === 'auth/invalid-credential'
      ) {
        Alert.alert('خطأ', 'البريد أو كلمة المرور غير صحيحة');
      } else if (code === 'auth/too-many-requests') {
        Alert.alert('تنبيه', 'تم تجاوز عدد المحاولات، حاول لاحقاً');
      } else if (code === 'auth/network-request-failed') {
        Alert.alert('خطأ', 'تعذّر الاتصال بالإنترنت');
      } else {
        Alert.alert('خطأ', 'حدث خطأ، حاول مجدداً');
        console.error('Login error:', e);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      Alert.alert('تنبيه', 'أدخل بريدك الإلكتروني أولاً');
      return;
    }
    try {
      await sendPasswordResetEmail(firebaseAuth, email.trim());
      Alert.alert('تم الإرسال', 'تحقق من بريدك لإعادة تعيين كلمة المرور');
    } catch {
      Alert.alert('خطأ', 'تعذّر إرسال رسالة الاسترداد');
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
        تسجيل الدخول
      </Text>
      <Text style={[styles.subtitle, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
        مرحباً بعودتك 💕
      </Text>

      <View style={styles.form}>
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

        <TouchableOpacity style={styles.forgotWrap} onPress={handleForgotPassword}>
          <Text style={[styles.forgotText, { color: colors.primary, fontFamily: Typography.fontFamily.arabic }]}>
            نسيت كلمة المرور؟
          </Text>
        </TouchableOpacity>

        <Button label="تسجيل الدخول" onPress={handleLogin} loading={loading} style={{ marginTop: Spacing[4] }} />

        <View style={styles.registerRow}>
          <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
            <Text style={[styles.registerLink, { color: colors.primary, fontFamily: Typography.fontFamily.arabic }]}>
              إنشاء حساب جديد
            </Text>
          </TouchableOpacity>
          <Text style={[styles.registerText, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
            ليس لديك حساب؟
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
  forgotWrap:   { alignItems: 'flex-start' },
  forgotText:   { fontSize: Typography.fontSize.sm, fontWeight: '600' },
  registerRow:  { flexDirection: 'row', justifyContent: 'center', gap: Spacing[2], marginTop: Spacing[5] },
  registerText: { fontSize: Typography.fontSize.base },
  registerLink: { fontSize: Typography.fontSize.base, fontWeight: '700' },
});
