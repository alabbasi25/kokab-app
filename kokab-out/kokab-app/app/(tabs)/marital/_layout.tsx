// app/(tabs)/marital/_layout.tsx
import { Stack } from 'expo-router';

export default function MaritalLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
    </Stack>
  );
}
