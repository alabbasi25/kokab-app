// app/(tabs)/_layout.tsx
import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useThemeStore } from '../../store/theme.store';
import { Typography, Radius, Spacing } from '../../constants/design-tokens';

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

interface TabIconProps {
  iconActive:   IoniconsName;
  iconInactive: IoniconsName;
  label:        string;
  focused:      boolean;
  isCentral?:   boolean;
}

const TabIcon: React.FC<TabIconProps> = ({ iconActive, iconInactive, label, focused, isCentral }) => {
  const { colors } = useThemeStore();

  if (isCentral) {
    return (
      <View style={[styles.centralTab, {
        backgroundColor: focused ? colors.primary : colors.accent,
        shadowColor:     focused ? colors.primary : colors.accent,
      }]}>
        <Ionicons name={focused ? iconActive : iconInactive} size={28} color="#FFFFFF" />
      </View>
    );
  }

  return (
    <View style={styles.tabItem}>
      <View style={focused ? [styles.activeIndicator, { backgroundColor: colors.primary + '22' }] : styles.inactiveWrap}>
        <Ionicons
          name={focused ? iconActive : iconInactive}
          size={22}
          color={focused ? colors.primary : colors.textMuted}
        />
      </View>
      <Text style={[styles.tabLabel, {
        color:      focused ? colors.primary : colors.textMuted,
        fontFamily: Typography.fontFamily.arabic,
        fontWeight: focused ? '700' : '400',
        opacity:    focused ? 1 : 0.7,
      }]}>
        {label}
      </Text>
    </View>
  );
};

export default function TabLayout() {
  const { colors } = useThemeStore();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.bgCard,
          borderTopColor:  colors.border,
          borderTopWidth:  1,
          height:          Platform.OS === 'ios' ? 88 : 72,
          paddingBottom:   Platform.OS === 'ios' ? 24 : 8,
          paddingTop:      6,
          direction:       'rtl',
        },
        tabBarShowLabel: false,
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon iconActive="home" iconInactive="home-outline" label="الرئيسية" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon iconActive="checkmark-circle" iconInactive="checkmark-circle-outline" label="المهام" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="marital"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon iconActive="heart" iconInactive="heart-outline" label="زوجية" focused={focused} isCentral />
          ),
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon iconActive="chatbubbles" iconInactive="chatbubbles-outline" label="الدردشة" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon iconActive="person" iconInactive="person-outline" label="بروفايل" focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabItem: {
    alignItems:     'center',
    justifyContent: 'center',
    gap:            3,
    minWidth:       52,
  },
  tabLabel: {
    fontSize:   11,
    marginTop:  1,
    letterSpacing: 0.3,
  },
  activeIndicator: {
    borderRadius: Radius.lg,
    padding:      8,
  },
  inactiveWrap: {
    padding: 8,
  },
  centralTab: {
    width:         58,
    height:        58,
    borderRadius:  29,
    alignItems:    'center',
    justifyContent:'center',
    marginBottom:  22,
    shadowOffset:  { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius:  12,
    elevation:     12,
  },
});
