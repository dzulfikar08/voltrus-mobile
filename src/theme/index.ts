import { useColorScheme } from 'react-native';

/** The console's design tokens (console/src/index.css), dark and light. */
export interface Palette {
  background: string;
  surface: string;
  surface2: string;
  border: string;
  borderStrong: string;
  foreground: string;
  muted: string;
  accent: string;
  accentForeground: string;
  accentInk: string;
  danger: string;
  warn: string;
  info: string;
  success: string;
  dark: boolean;
}

const dark: Palette = {
  background: '#080808',
  surface: '#0d0d0d',
  surface2: '#161616',
  border: '#2a2a2a',
  borderStrong: '#333333',
  foreground: '#e6e2db',
  muted: '#9a9690',
  accent: '#00e676',
  accentForeground: '#052e16',
  accentInk: '#00e676',
  danger: '#ff5470',
  warn: '#ffb454',
  info: '#5cc8ff',
  success: '#00e676',
  dark: true,
};

const light: Palette = {
  background: '#f7f7f4',
  surface: '#ffffff',
  surface2: '#f0efeb',
  border: '#e3e1da',
  borderStrong: '#cfccc3',
  foreground: '#17181a',
  muted: '#6f6c64',
  accent: '#00a34f',
  accentForeground: '#ffffff',
  accentInk: '#007a3d',
  danger: '#d92d54',
  warn: '#b45309',
  info: '#0069a8',
  success: '#007a3d',
  dark: false,
};

export const radius = { sm: 8, md: 10, lg: 14 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };

export function usePalette(): Palette {
  return useColorScheme() === 'light' ? light : dark;
}
