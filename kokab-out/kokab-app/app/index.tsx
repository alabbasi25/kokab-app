// app/index.tsx
import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { firebaseAuth, API_URL } from '../lib/firebase';
import { useAuthStore } from '../store/auth.store';
import { useThemeStore } from '../store/theme.store';
import { Typography, Spacing } from '../constants/design-tokens';

// ─── Timeout helper ───────────────────────────────────────────────────────────
const TIMEOUT_MS = 10_000; // 10 ثوانٍ

function fetchWithTimeout(
  url: string,
  options: RequestInit,
  ms: number = TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return fetch(url, { ...options, signal: controller.signal }).finally(() =>
    clearTimeout(timer),
  );
}

// ─── Error types ──────────────────────────────────────────────────────────────
type BootError = 'offline' | 'timeout' | 'server';

/**
 * Entry point — يفحص حالة Firebase Auth ويوجّه وفقاً لها:
 * - غير مسجّل دخول      → /(auth)/welcome
 * - مسجّل + لا شريك     → /(auth)/invite-partner
 * - مسجّل + شريك موجود  → /(tabs)/home
 * - مسجّل + لا مستند    → /(auth)/register  (حساب Firebase بدون Firestore doc)
 * - Backend غير متاح    → شاشة Retry بدلاً من إرجاع المستخدم لـ Welcome
 */
export default function Index() {
  const router                                      = useRouter();
  const { setUser, setFirebaseUid, setReady }       = useAuthStore();
  const { colors }                                  = useThemeStore();
  const [bootError, setBootError]                   = useState<BootError | null>(null);
  const [retrying, setRetrying]                     = useState(false);

  // ── Core boot logic ──────────────────────────────────────────────────────────
  const runBoot = useCallback(
    async (firebaseUser: NonNullable<ReturnType<typeof firebaseAuth.currentUser>>) => {
      setBootError(null);
      try {
        const token = await firebaseUser.getIdToken();
        const res   = await fetchWithTimeout(
          `${API_URL}/api/auth/me`,
          { headers: { Authorization: `Bearer ${token}` } },
          TIMEOUT_MS,
        );

        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
          setReady(true);
          router.replace(data.user.partnerConnected ? '/(tabs)/home' : '/(auth)/invite-partner');
          return;
        }

        if (res.status === 404) {
          // حساب Firebase موجود لكن لا يوجد مستند Firestore
          setReady(true);
          router.replace('/(auth)/register');
          return;
        }

        // خطأ خادم (5xx)
        setBootError('server');

      } catch (err: unknown) {
        const isAbort   = err instanceof Error && err.name === 'AbortError';
        const isOffline =
          err instanceof TypeError &&
          (err.message.includes('Network request failed') ||
            err.message.includes('Failed to fetch'));

        setBootError(isAbort ? 'timeout' : isOffline ? 'offline' : 'offline');
      }
    },
    [router, setUser, setFirebaseUid, setReady],
  );

  // ── Auth state listener ───────────────────────────────────────────────────────
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(firebaseAuth, async (firebaseUser) => {
      if (firebaseUser) {
        setFirebaseUid(firebaseUser.uid);
        await runBoot(firebaseUser);
      } else {
        setUser(null);
        setFirebaseUid(null);
        setReady(true);
        router.replace('/(auth)/welcome');
      }
    });
    return () => unsubscribe();
  }, [runBoot]);

  // ── Retry handler ─────────────────────────────────────────────────────────────
  const handleRetry = async () => {
    const currentUser = firebaseAuth.currentUser;
    if (!currentUser) { router.replace('/(auth)/welcome'); return; }
    setRetrying(true);
    await runBoot(currentUser);
    setRetrying(false);
  };

  // ── Offline / Error UI ────────────────────────────────────────────────────────
  if (bootError) {
    const isTimeout = bootError === 'timeout';
    const isServer  = bootError === 'server';
    const icon      = isServer ? '⚠️' : '📡';
    const title     = isServer  ? 'خطأ في الخادم'
                    : isTimeout ? 'انتهى وقت الاتصال'
                    : 'لا يوجد اتصال بالإنترنت';
    const message   = isServer  ? 'حدث خطأ في الخادم، يرجى المحاولة لاحقاً'
                    : isTimeout ? 'استغرق الاتصال وقتاً طويلاً، تحقق من شبكتك'
                    : 'تعذّر الاتصال بالخادم، تحقق من اتصالك بالإنترنت';

    return (
      <View style={[styles.errorScreen, { backgroundColor: colors.bgDeep }]}>
        <Text style={styles.errorIcon}>{icon}</Text>
        <Text style={[styles.errorTitle, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
          {title}
        </Text>
        <Text style={[styles.errorMessage, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
          {message}
        </Text>

        <TouchableOpacity
          onPress={handleRetry}
          disabled={retrying}
          style={[styles.retryBtn, { backgroundColor: colors.primary, opacity: retrying ? 0.6 : 1 }]}
        >
          {retrying
            ? <ActivityIndicator color="#FFF" size="small" />
            : <Text style={[styles.retryText, { fontFamily: Typography.fontFamily.arabic }]}>إعادة المحاولة</Text>
          }
        </TouchableOpacity>

        {/* الذهاب لـ Welcome دون الحاجة للخادم */}
        <TouchableOpacity
          onPress={() => { setReady(true); router.replace('/(auth)/welcome'); }}
          style={styles.goToLoginWrap}
        >
          <Text style={[styles.goToLoginText, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
            الذهاب لصفحة الدخول
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ── Loading ───────────────────────────────────────────────────────────────────
  return (
    <View style={[styles.loadingScreen, { backgroundColor: colors.bgDeep }]}>
      <ActivityIndicator color={colors.primary} size="large" />
    </View>
  );
}

const styles = StyleSheet.create({
  loadingScreen:  { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorScreen:    { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing[8], gap: Spacing[4] },
  errorIcon:      { fontSize: 56, marginBottom: Spacing[2] },
  errorTitle:     { fontSize: 20, fontWeight: '700', textAlign: 'center' },
  errorMessage:   { fontSize: 14, textAlign: 'center', lineHeight: 22, marginBottom: Spacing[4] },
  retryBtn:       { borderRadius: 14, paddingVertical: Spacing[3], paddingHorizontal: Spacing[8], minWidth: 160, alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  retryText:      { color: '#FFF', fontSize: 16, fontWeight: '700' },
  goToLoginWrap:  { marginTop: Spacing[2], padding: Spacing[3] },
  goToLoginText:  { fontSize: 14 },
});
