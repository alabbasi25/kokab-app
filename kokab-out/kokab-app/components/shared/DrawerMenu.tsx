// components/shared/DrawerMenu.tsx
import React, { useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  Animated, Dimensions, TouchableWithoutFeedback,
} from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useThemeStore } from '../../store/theme.store';
import { useAuthStore } from '../../store/auth.store';
import { Typography, Spacing, Radius } from '../../constants/design-tokens';

const { width: SCREEN_W } = Dimensions.get('window');
const DRAWER_W = SCREEN_W * 0.80;

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

const NAV_ITEMS: {
  section: string;
  items: { icon: IoniconsName; label: string; route: string }[];
}[] = [
  { section: 'الرئيسية', items: [
    { icon: 'home-outline',         label: 'الرئيسية',    route: '/(tabs)/home' },
    { icon: 'notifications-outline',label: 'الإشعارات',  route: '/notifications' },
    { icon: 'settings-outline',     label: 'الإعدادات',  route: '/settings' },
  ]},
  { section: 'الزوجية', items: [
    { icon: 'heart-outline',        label: 'زوجية',       route: '/(tabs)/marital' },
    { icon: 'chatbubbles-outline',  label: 'الدردشة',     route: '/(tabs)/chat' },
    { icon: 'flag-outline',         label: 'الأهداف',     route: '/goals' },
    { icon: 'time-outline',         label: 'الكبسولات',   route: '/capsules' },
    { icon: 'images-outline',       label: 'الذكريات',    route: '/memories' },
  ]},
  { section: 'الحياة اليومية', items: [
    { icon: 'checkmark-circle-outline', label: 'المهام',  route: '/(tabs)/tasks' },
    { icon: 'wallet-outline',       label: 'المالية',     route: '/finance' },
    { icon: 'fitness-outline',      label: 'الصحة',       route: '/health' },
    { icon: 'moon-outline',         label: 'الدينية',     route: '/religious' },
    { icon: 'people-outline',       label: 'الأطفال',     route: '/children' },
  ]},
  { section: 'المحتوى', items: [
    { icon: 'library-outline',      label: 'المكتبة',     route: '/library' },
    { icon: 'trophy-outline',       label: 'الإنجازات',   route: '/stats' },
    { icon: 'person-outline',       label: 'الملف الشخصي',route: '/(tabs)/profile' },
  ]},
];

interface DrawerMenuProps {
  visible:  boolean;
  onClose:  () => void;
}

export const DrawerMenu: React.FC<DrawerMenuProps> = ({ visible, onClose }) => {
  const { colors }   = useThemeStore();
  const { user }     = useAuthStore();
  const router       = useRouter();
  const pathname     = usePathname();
  const slideAnim    = useRef(new Animated.Value(DRAWER_W)).current;
  const overlayAnim  = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim,   { toValue: 0,        useNativeDriver: true, tension: 80, friction: 12 }),
        Animated.timing(overlayAnim, { toValue: 1,        duration: 250,         useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim,   { toValue: DRAWER_W, duration: 220,         useNativeDriver: true }),
        Animated.timing(overlayAnim, { toValue: 0,        duration: 220,         useNativeDriver: true }),
      ]).start();
    }
  }, [visible]);

  const navigate = (route: string) => {
    onClose();
    setTimeout(() => router.push(route as any), 200);
  };

  if (!visible) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View style={[
          StyleSheet.absoluteFill,
          { backgroundColor: 'rgba(0,0,0,0.55)', opacity: overlayAnim },
        ]} />
      </TouchableWithoutFeedback>

      <Animated.View style={[
        styles.drawer,
        {
          backgroundColor:  colors.bgCard,
          borderLeftWidth:  1,
          borderLeftColor:  colors.border,
          right: 0,
          transform: [{ translateX: slideAnim }],
        },
      ]}>
        {/* Header */}
        <View style={[styles.drawerHeader, { borderBottomColor: colors.border, backgroundColor: colors.bgSurface }]}>
          <TouchableOpacity
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: colors.bgCard }]}
            activeOpacity={0.85}
          >
            <Ionicons name="close" size={20} color={colors.textPrimary} />
          </TouchableOpacity>
          <View style={styles.userInfo}>
            <Text style={[styles.userName, { color: colors.textPrimary, fontFamily: Typography.fontFamily.arabic }]}>
              {user?.name ?? 'مرحباً'}
            </Text>
            <View style={[styles.roleBadge, { backgroundColor: colors.primary + '22' }]}>
              <Text style={[styles.roleText, { color: colors.primary, fontFamily: Typography.fontFamily.arabic }]}>
                {user?.role === 'husband' ? 'زوج' : 'زوجة'}
              </Text>
            </View>
          </View>
          <View style={[styles.avatarCircle, { backgroundColor: colors.primary }]}>
            <Ionicons
              name={user?.role === 'husband' ? 'man' : 'woman'}
              size={26}
              color="#FFFFFF"
            />
          </View>
        </View>

        {/* Nav */}
        <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
          {NAV_ITEMS.map((section) => (
            <View key={section.section}>
              <Text style={[styles.sectionTitle, {
                color:           colors.textMuted,
                fontFamily:      Typography.fontFamily.arabic,
                borderBottomColor: colors.border,
              }]}>
                {section.section}
              </Text>
              {section.items.map((item) => {
                const isActive = pathname === item.route || pathname.startsWith(item.route + '/');
                return (
                  <TouchableOpacity
                    key={item.route}
                    style={[
                      styles.navItem,
                      { borderBottomColor: colors.border + '44' },
                      isActive && { backgroundColor: colors.primary + '18', borderRadius: Radius.md },
                    ]}
                    onPress={() => navigate(item.route)}
                    activeOpacity={0.75}
                  >
                    <Text style={[styles.navLabel, {
                      color:      isActive ? colors.primary : colors.textPrimary,
                      fontFamily: Typography.fontFamily.arabic,
                      fontWeight: isActive ? '700' : '500',
                    }]}>
                      {item.label}
                    </Text>
                    <View style={[styles.navIconWrap, {
                      backgroundColor: isActive ? colors.primary + '22' : colors.bgSurface,
                    }]}>
                      <Ionicons
                        name={item.icon}
                        size={20}
                        color={isActive ? colors.primary : colors.textSecondary}
                      />
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
          <View style={{ height: 40 }} />
        </ScrollView>

        <View style={[styles.drawerFooter, { borderTopColor: colors.border }]}>
          <Text style={[styles.versionText, { color: colors.textMuted, fontFamily: Typography.fontFamily.arabic }]}>
            كوكب FB • الإصدار ٢.٠
          </Text>
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  drawer: {
    position:      'absolute',
    top:           0,
    bottom:        0,
    width:         DRAWER_W,
    zIndex:        999,
    elevation:     20,
    shadowColor:   '#000',
    shadowOffset:  { width: -4, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius:  20,
  },
  drawerHeader: {
    paddingTop:        56,
    paddingBottom:     Spacing[4],
    paddingHorizontal: Spacing[5],
    flexDirection:     'row',
    alignItems:        'center',
    justifyContent:    'space-between',
    borderBottomWidth: 1,
  },
  closeBtn: {
    width:          36,
    height:         36,
    borderRadius:   18,
    alignItems:     'center',
    justifyContent: 'center',
  },
  userInfo: {
    flex:        1,
    alignItems:  'flex-end',
    paddingEnd:  Spacing[3],
    gap:         6,
  },
  userName: {
    fontSize:   Typography.fontSize.md,
    fontWeight: '700',
    textAlign:  'right',
  },
  roleBadge: {
    paddingHorizontal: 10,
    paddingVertical:   3,
    borderRadius:      Radius.full,
  },
  roleText: {
    fontSize:   Typography.fontSize.xs,
    fontWeight: '600',
  },
  avatarCircle: {
    width:          52,
    height:         52,
    borderRadius:   26,
    alignItems:     'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize:          Typography.fontSize.xs,
    fontWeight:        '700',
    letterSpacing:     1,
    textAlign:         'right',
    paddingHorizontal: Spacing[5],
    paddingVertical:   Spacing[2],
    borderBottomWidth: 1,
    marginTop:         Spacing[2],
  },
  navItem: {
    flexDirection:     'row',
    alignItems:        'center',
    justifyContent:    'space-between',
    paddingHorizontal: Spacing[4],
    paddingVertical:   12,
    borderBottomWidth: 1,
    marginHorizontal:  Spacing[2],
  },
  navLabel: {
    fontSize:    Typography.fontSize.base,
    textAlign:   'right',
    flex:        1,
    marginEnd:   Spacing[3],
    lineHeight:  24,
    includeFontPadding: false,
  },
  navIconWrap: {
    width:          40,
    height:         40,
    borderRadius:   Radius.md,
    alignItems:     'center',
    justifyContent: 'center',
  },
  drawerFooter: {
    padding:       Spacing[4],
    borderTopWidth:1,
    alignItems:    'center',
  },
  versionText: {
    fontSize: Typography.fontSize.xs,
  },
});
