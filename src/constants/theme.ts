// src/constants/theme.ts
// Token desain terpusat untuk NdangTangi (terverifikasi kontras WCAG AA)

export const COLORS = {
  // Permukaan inti
  bg: '#0B0C10',
  surface: '#15171E',
  surfaceElevated: '#1C1F2A',
  surfaceRecessed: '#0F1118',

  // Garis tepi & pemisah
  border: '#232733',
  borderSubtle: '#1A1D27',
  borderInteractive: '#5E677D', // 3.16:1 pada #15171E (WCAG 1.4.11)
  borderFocus: '#FF6A1A',

  // Tipografi (seluruh pasangan >= 5.2:1 pada latar gelap)
  textPrimary: '#FFFFFF',
  textSecondary: '#8E97A8',
  textMuted: '#828C9E',
  textOnAccent: '#0B0C10', // 6.10:1 pada #FF5500

  // Aksen utama (Solar Blaze)
  accent: '#FF5500',
  accentText: '#FF6A1A', // 6.25:1 pada #15171E
  accentSoft: 'rgba(255, 85, 0, 0.14)',
  accentBorder: 'rgba(255, 106, 26, 0.45)',

  // Semantik status
  success: '#10B981',
  successSoft: 'rgba(16, 185, 129, 0.14)',
  successBorder: 'rgba(16, 185, 129, 0.4)',
  warning: '#F59E0B',
  warningSoft: 'rgba(245, 158, 11, 0.14)',
  warningBorder: 'rgba(245, 158, 11, 0.4)',
  danger: '#DC2626', // 4.83:1 dengan teks #FFFFFF
  dangerText: '#F87171', // 6.47:1 pada #15171E
  dangerSoft: 'rgba(220, 38, 38, 0.14)',
  dangerBorder: 'rgba(248, 113, 113, 0.4)',
  info: '#60A5FA', // 7.04:1 pada #15171E, 7.69:1 dengan #0B0C10
} as const;

export const RADIUS = {
  xs: 6,
  sm: 10,
  md: 12,
  lg: 16,
  xl: 20,
} as const;

export const HIT_SLOP = {
  top: 8,
  bottom: 8,
  left: 8,
  right: 8,
} as const;
