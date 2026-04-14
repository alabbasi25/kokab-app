// constants/design-tokens.ts

export const Colors = {
  // ── DARK 1: Galaxy ──────────────────────────────────────────────────────────
  galaxy: {
    isDark:        true,
    bgDeep:        '#0D0618',
    bgCard:        '#1A0F2E',
    bgSurface:     '#231545',
    primary:       '#8B5CF6',
    primaryLight:  '#C4B5FD',
    accent:        '#EC4899',
    accentLight:   '#FBCFE8',
    gold:          '#F59E0B',
    success:       '#10B981',
    warning:       '#F59E0B',
    error:         '#EF4444',
    textPrimary:   '#F3F0FF',
    textSecondary: '#A78BFA',
    textMuted:     '#6D5FA0',
    border:        '#2D1B4E',
    overlay:       'rgba(13,6,24,0.85)',
    bgGlass:       'rgba(13,6,24,0.70)',
    primaryGlow:   'rgba(139,92,246,0.25)',
  },
  // ── DARK 2: Ocean ───────────────────────────────────────────────────────────
  ocean: {
    isDark:        true,
    bgDeep:        '#020B18',
    bgCard:        '#0A1628',
    bgSurface:     '#0F2040',
    primary:       '#0EA5E9',
    primaryLight:  '#7DD3FC',
    accent:        '#38BDF8',
    accentLight:   '#BAE6FD',
    gold:          '#F59E0B',
    success:       '#10B981',
    warning:       '#F59E0B',
    error:         '#EF4444',
    textPrimary:   '#F0F9FF',
    textSecondary: '#7DD3FC',
    textMuted:     '#075985',
    border:        '#0C4A6E',
    overlay:       'rgba(2,11,24,0.85)',
    bgGlass:       'rgba(2,11,24,0.70)',
    primaryGlow:   'rgba(14,165,233,0.25)',
  },
  // ── LIGHT 1: Pearl ──────────────────────────────────────────────────────────
  pearl: {
    isDark:        false,
    bgDeep:        '#F5F3FF',
    bgCard:        '#FFFFFF',
    bgSurface:     '#EDE9FF',
    primary:       '#7C3AED',
    primaryLight:  '#DDD6FE',
    accent:        '#EC4899',
    accentLight:   '#FCE7F3',
    gold:          '#D97706',
    success:       '#059669',
    warning:       '#D97706',
    error:         '#DC2626',
    textPrimary:   '#1E1B4B',
    textSecondary: '#4C1D95',
    textMuted:     '#8B5CF6',
    border:        '#DDD6FE',
    overlay:       'rgba(245,243,255,0.92)',
    bgGlass:       'rgba(245,243,255,0.80)',
    primaryGlow:   'rgba(124,58,237,0.20)',
  },
  // ── LIGHT 2: Dawn ───────────────────────────────────────────────────────────
  dawn: {
    isDark:        false,
    bgDeep:        '#FFF8F0',
    bgCard:        '#FFFFFF',
    bgSurface:     '#FEE2E2',
    primary:       '#E11D48',
    primaryLight:  '#FECDD3',
    accent:        '#F97316',
    accentLight:   '#FED7AA',
    gold:          '#D97706',
    success:       '#059669',
    warning:       '#D97706',
    error:         '#DC2626',
    textPrimary:   '#1C0A0A',
    textSecondary: '#9F1239',
    textMuted:     '#BE123C',
    border:        '#FECDD3',
    overlay:       'rgba(255,248,240,0.92)',
    bgGlass:       'rgba(255,248,240,0.80)',
    primaryGlow:   'rgba(225,29,72,0.20)',
  },
} as const;

export type ThemeName = keyof typeof Colors;

// ── Typography ─────────────────────────────────────────────────────────────────
export const Typography = {
  fontFamily: {
    arabic:  'Cairo',
    quran:   'NotoNaskhArabic',
  },
  fontSize: {
    xs:      11,
    sm:      13,
    base:    15,
    md:      17,
    lg:      20,
    xl:      24,
    '2xl':   30,
    display: 38,
  },
  fontWeight: {
    regular:   '400' as const,
    medium:    '500' as const,
    semibold:  '600' as const,
    bold:      '700' as const,
    extrabold: '800' as const,
  },
  lineHeight: {
    tight:  1.3,
    normal: 1.6,
    loose:  2.0,
  },
} as const;

// ── Spacing ────────────────────────────────────────────────────────────────────
export const Spacing = {
  0.5: 2,
  1:  4,
  2:  8,
  3:  12,
  4:  16,
  5:  20,
  6:  24,
  7:  28,
  8:  32,
  10: 40,
  12: 48,
  14: 56,
  16: 64,
} as const;

// ── Border Radius ──────────────────────────────────────────────────────────────
export const Radius = {
  sm:   8,
  md:   12,
  lg:   16,
  xl:   20,
  '2xl': 24,
  full: 9999,
} as const;

// ── Shadows ────────────────────────────────────────────────────────────────────
export const Shadows = {
  sm: {
    shadowOffset:  { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius:  8,
    elevation:     3,
  },
  md: {
    shadowOffset:  { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius:  16,
    elevation:     6,
  },
  lg: {
    shadowOffset:  { width: 0, height: 8 },
    shadowOpacity: 0.20,
    shadowRadius:  32,
    elevation:     10,
  },
} as const;

// ── Animation Durations ────────────────────────────────────────────────────────
export const Duration = {
  fast:   100,
  normal: 200,
  medium: 300,
  slow:   400,
  page:   350,
} as const;
