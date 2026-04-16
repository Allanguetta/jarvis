export const colors = {
  bg: '#0B0E17',
  surface: '#111827',
  card: '#1A1F35',
  elevated: '#232A45',
  text: '#E8E4DE',
  secondary: '#8B8A95',
  muted: '#5A5966',
  accent: '#818CF8',
  accentLight: 'rgba(129, 140, 248, 0.1)',
  accentGlow: 'rgba(129, 140, 248, 0.12)',
  teal: '#2DD4BF',
  coral: '#F97066',
  success: '#34D399',
  error: '#F87171',
  warning: '#FBBF24',
  border: 'rgba(255, 255, 255, 0.08)',
  borderSub: 'rgba(255, 255, 255, 0.04)',
  xp: '#FBBF24',
  white: '#FFFFFF',
} as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 24, full: 9999 } as const;
export const typography = {
  title: { fontSize: 24, fontWeight: '700' as const },
  heading: { fontSize: 18, fontWeight: '600' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  caption: { fontSize: 12, fontWeight: '500' as const },
  label: { fontSize: 11, fontWeight: '600' as const, textTransform: 'uppercase' as const, letterSpacing: 0.8 },
} as const;
