// components/shared/OfflineBanner.tsx
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { useThemeStore } from '../../store/theme.store';
import { Typography, Spacing } from '../../constants/design-tokens';
import { processQueue, getPendingCount } from '../../lib/sync/sync-queue';

export const OfflineBanner: React.FC = () => {
  const { colors }          = useThemeStore();
  const [offline, setOffline] = useState(false);
  const [pending, setPending] = useState(0);
  const opacity = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      const isOffline = !(state.isConnected && state.isInternetReachable !== false);
      setOffline(isOffline);

      if (!isOffline) {
        processQueue().then(({ processed }) => {
          if (processed > 0) setPending(0);
        });
      } else {
        setPending(getPendingCount());
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    Animated.timing(opacity, {
      toValue:         offline ? 1 : 0,
      duration:        300,
      useNativeDriver: true,
    }).start();
  }, [offline]);

  if (!offline) return null;

  return (
    <Animated.View style={[styles.banner, { backgroundColor: colors.warning, opacity }]}>
      <Text style={[styles.text, { fontFamily: Typography.fontFamily.arabic }]}>
        📡 لا يوجد اتصال{pending > 0 ? ` — ${pending} عملية معلقة` : ''}
      </Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  banner: {
    position:          'absolute',
    top:               0,
    left:              0,
    right:             0,
    zIndex:            9999,
    paddingVertical:   Spacing[2],
    paddingHorizontal: Spacing[4],
    alignItems:        'center',
  },
  text: {
    color:      '#000',
    fontSize:   Typography.fontSize.sm,
    fontWeight: '600',
  },
});
