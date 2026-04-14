// app/(auth)/setup-profile.tsx
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, Image } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useThemeStore } from '../../store/theme.store';
import { Typography, Spacing, Radius } from '../../constants/design-tokens';
import { Button }     from '../../components/ui/Button';
import { Input }      from '../../components/ui/Input';
import { DatePicker } from '../../components/ui/DatePicker';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { authFetch } from '../../lib/firebase';
import { useAuthStore } from '../../store/auth.store';

export default function SetupProfileScreen() {
  const { colors }    = useThemeStore();
  const router        = useRouter();
  const { updateUser } = useAuthStore();
  const [displayName, setDisplayName]   = useState('');
  const [birthdate, setBirthdate]       = useState('');
  const [marriageDate, setMarriageDate] = useState('');
  const [avatarUri, setAvatarUri]       = useState<string | null>(null);
  const [loading, setLoading]           = useState(false);

  const handlePickAvatar = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('إذن مطلوب', 'يرجى السماح للتطبيق بالوصول إلى الصور');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]) {
      setAvatarUri(result.assets[0].uri);
    }
  };

  const handleNext = async () => {
    setLoading(true);
    try {
      const body: Record<string, string> = {};
      if (displayName.trim()) body.name = displayName.trim();
      if (birthdate.trim())   body.birthdate = birthdate.trim();
      if (marriageDate.trim()) body.marriageDate = marriageDate.trim();
      if (avatarUri)          body.avatarUri = avatarUri;

      if (Object.keys(body).length > 0) {
        const res = await authFetch('/api/users/profile', {
          method: 'PATCH',
          body: JSON.stringify(body),
        });
        if (!res.ok) throw new Error('Profile update failed');
        if (displayName.trim()) updateUser({ name: displayName.trim() });
      }
      router.push('/(auth)/invite-partner');
    } catch {
      Alert.alert('خطأ', 'تعذّر حفظ البيانات، حاول مجدداً');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={[styles.screen, { backgroundColor: colors.bgDeep }]} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.progressWrap}>
        <Text style={[styles.progressLabel, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>خطوة 1 من 2</Text>
        <ProgressBar value={50} height={6} />
      </View>
      <TouchableOpacity onPress={handlePickAvatar} style={[styles.avatarWrap, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}>
        {avatarUri ? (
          <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
        ) : (
          <Text style={{ fontSize: 48 }}>👤</Text>
        )}
        <View style={[styles.cameraBtn, { backgroundColor: colors.primary }]}>
          <Text style={{ fontSize: 14 }}>📷</Text>
        </View>
      </TouchableOpacity>
      <Text style={[styles.avatarHint, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>اضغط لإضافة صورة</Text>
      <View style={styles.form}>
        <Input label="اسم المعرض" value={displayName} onChangeText={setDisplayName} icon={<Text style={{ fontSize: 18 }}>✨</Text>} />
        <DatePicker
          label="تاريخ الميلاد"
          value={birthdate}
          onChange={setBirthdate}
          icon={<Text style={{ fontSize: 18 }}>🎂</Text>}
          minYear={1940}
          maxYear={new Date().getFullYear()}
        />
        <DatePicker
          label="تاريخ الزواج"
          value={marriageDate}
          onChange={setMarriageDate}
          icon={<Text style={{ fontSize: 18 }}>💍</Text>}
          minYear={1990}
          maxYear={new Date().getFullYear() + 1}
        />
        <Button label="التالي →" onPress={handleNext} loading={loading} style={{ marginTop: Spacing[4] }} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 }, content: { padding: Spacing[6], paddingTop: 40, minHeight: '100%', alignItems: 'center' },
  progressWrap: { width: '100%', gap: Spacing[2], marginBottom: Spacing[8] },
  progressLabel: { fontSize: Typography.fontSize.sm, textAlign: 'right' },
  avatarWrap: { width: 100, height: 100, borderRadius: 50, alignItems: 'center', justifyContent: 'center', borderWidth: 2, marginBottom: Spacing[2], overflow: 'hidden' },
  avatarImage: { width: 100, height: 100, borderRadius: 50 },
  cameraBtn: { position: 'absolute', bottom: 0, right: 0, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  avatarHint: { fontSize: Typography.fontSize.sm, marginBottom: Spacing[6] },
  form: { width: '100%', gap: Spacing[3] },
});
