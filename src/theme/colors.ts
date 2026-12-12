export interface ThemeColors {
  mode: 'light' | 'dark';
  background: string;
  surface: string;
  surfaceElevated: string;
  primary: string;
  primarySoft: string;
  secondary: string;
  secondarySoft: string;
  accent: string;
  accentSoft: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  shadow: string;
}

export const lightColors: ThemeColors = {
  mode: 'light',
  background: '#F6F7FB',
  surface: '#FFFFFF',
  surfaceElevated: '#F0F3FA',
  primary: '#5B67F1',
  primarySoft: '#EAECFE',
  secondary: '#2BB5A0',
  secondarySoft: '#E3F7F4',
  accent: '#F59E0B',
  accentSoft: '#FEF3C7',
  text: '#161B2E',
  textSecondary: '#4B5568',
  textMuted: '#8892A6',
  border: '#E5E9F2',
  success: '#16A34A',
  successSoft: '#DCFCE7',
  warning: '#D97706',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  shadow: '#161B2E',
};

export const darkColors: ThemeColors = {
  mode: 'dark',
  background: '#0F1320',
  surface: '#181E30',
  surfaceElevated: '#212942',
  primary: '#7884FF',
  primarySoft: '#252B4D',
  secondary: '#38D2BC',
  secondarySoft: '#163536',
  accent: '#FBBF24',
  accentSoft: '#3B2F13',
  text: '#F3F5FA',
  textSecondary: '#B8C1D6',
  textMuted: '#7E88A2',
  border: '#2A334D',
  success: '#4ADE80',
  successSoft: '#163626',
  warning: '#FBBF24',
  warningSoft: '#3B2F13',
  danger: '#F87171',
  dangerSoft: '#3C1B22',
  shadow: '#000000',
};
