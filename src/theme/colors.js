// C:\ezehub\src\theme\colors.js

export const LIGHT_THEME = {
  mode: 'light',
  background: '#F8FAFC',
  bg: '#F8FAFC',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  surfaceElevated: '#F1F5F9',
  heroStart: '#0F172A',
  heroEnd: '#1E293B',
  border: '#E2E8F0',
  text: '#0F172A',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#64748B',
  textInverse: '#FFFFFF',
  primary: '#10B981',
  primarySoft: 'rgba(16, 185, 129, 0.14)',
  primaryBorder: 'rgba(16, 185, 129, 0.30)',
  warning: '#F59E0B',
  warningSoft: 'rgba(245, 158, 11, 0.14)',
  danger: '#EF4444',
  dangerSoft: 'rgba(239, 68, 68, 0.14)',
  info: '#0EA5E9',
  infoSoft: 'rgba(14, 165, 233, 0.14)',
  violet: '#8B5CF6',
  violetSoft: 'rgba(139, 92, 246, 0.14)',
  tabBarBg: '#FFFFFF',
  tabInactive: '#94A3B8',
  tabActive: '#0F172A',
};

export const DARK_THEME = {
  mode: 'dark',
  background: '#090D16',
  bg: '#090D16',
  surface: '#111827',
  card: '#111827',
  surfaceElevated: '#1E293B',
  heroStart: '#0F172A',
  heroEnd: '#064E3B',
  border: '#1E293B',
  text: '#F8FAFC',
  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#94A3B8',
  textInverse: '#FFFFFF',
  primary: '#10B981',
  primarySoft: 'rgba(16, 185, 129, 0.16)',
  primaryBorder: 'rgba(16, 185, 129, 0.32)',
  warning: '#FBBF24',
  warningSoft: 'rgba(251, 191, 36, 0.16)',
  danger: '#F87171',
  dangerSoft: 'rgba(248, 113, 113, 0.16)',
  info: '#38BDF8',
  infoSoft: 'rgba(56, 189, 248, 0.16)',
  violet: '#A78BFA',
  violetSoft: 'rgba(167, 139, 250, 0.16)',
  tabBarBg: '#0F1623',
  tabInactive: '#64748B',
  tabActive: '#10B981',
};

// Required by ThemeContext.js
export const lightTheme = LIGHT_THEME;
export const darkTheme = DARK_THEME;
export const colors = LIGHT_THEME;

export default {
  light: LIGHT_THEME,
  dark: DARK_THEME,
  ...LIGHT_THEME,
};