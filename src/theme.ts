import { useColorScheme } from 'react-native';

export interface Theme {
  dark: boolean;
  /** page background behind grouped lists */
  background: string;
  /** cards and rows sitting on that background */
  card: string;
  cardPressed: string;
  separator: string;
  label: string;
  secondary: string;
  tertiary: string;
  tint: string;
  tintSoft: string;
  destructive: string;
  pitch: string;
  pitchLine: string;
  attack: string;
  defence: string;
  cone: string;
  ball: string;
  stroke: string;
}

const light: Theme = {
  dark: false,
  background: '#F2F2F7',
  card: '#FFFFFF',
  cardPressed: '#E8E8ED',
  separator: '#E3E3E8',
  label: '#000000',
  secondary: '#6C6C70',
  tertiary: '#A1A1A6',
  tint: '#D61C22',
  tintSoft: '#FBE7E8',
  destructive: '#D7263D',
  pitch: '#EAF3EC',
  pitchLine: '#BFD8C6',
  attack: '#D61C22',
  defence: '#1C3F94',
  cone: '#E07A1F',
  ball: '#6B4423',
  stroke: '#1C1C1E',
};

const dark: Theme = {
  dark: true,
  background: '#000000',
  card: '#1C1C1E',
  cardPressed: '#2C2C2E',
  separator: '#2C2C2E',
  label: '#FFFFFF',
  secondary: '#9E9EA4',
  tertiary: '#6C6C70',
  tint: '#F25C61',
  tintSoft: '#2E1516',
  destructive: '#FF6B6B',
  pitch: '#14231A',
  pitchLine: '#27412F',
  attack: '#F25C61',
  defence: '#6E93F0',
  cone: '#F2A34E',
  ball: '#C08A5B',
  stroke: '#F2F2F7',
};

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

export const radius = { card: 18, control: 14, pill: 999 } as const;
export const spacing = { xs: 6, sm: 10, md: 16, lg: 22, xl: 32 } as const;
