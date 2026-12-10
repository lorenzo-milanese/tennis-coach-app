import { useColorScheme } from 'react-native';
import { configureFonts, MD3DarkTheme, MD3LightTheme, type MD3Theme } from 'react-native-paper';

/**
 * Apple "Liquid Glass" look: grouped lists with large rounded corners on a light
 * grey background, large titles, floating glass bars and buttons, thin icons,
 * with the clay red as the tint colour.
 */

export const FONT = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  heavy: 'Inter_800ExtraBold',
};

export type Palette = {
  dark: boolean;
  bg: string;
  card: string;
  text: string;
  secondary: string;
  tertiary: string;
  separator: string;
  fill: string;
  pressed: string;
  track: string;
  thumb: string;
  tint: string;
  tintSoft: string;
  onTint: string;
  destructive: string;
  star: string;
  bar: string;
  barBorder: string;
  overlay: string;
  glassTint: string;
  glassSolid: string;
  glassBorder: string;
};

export const LIGHT: Palette = {
  dark: false,
  bg: '#F2F2F7',
  card: '#FFFFFF',
  text: '#000000',
  secondary: '#6C6C70',
  tertiary: '#A3A3A8',
  separator: '#C6C6C8',
  fill: '#E3E3E8',
  pressed: '#E5E5EA',
  track: '#E3E3E8',
  thumb: '#FFFFFF',
  tint: '#B4441C',
  tintSoft: '#F7E4DC',
  onTint: '#FFFFFF',
  destructive: '#D70015',
  star: '#E89B00',
  bar: 'rgba(249,249,249,0.97)',
  barBorder: '#B9B9BE',
  overlay: 'rgba(0,0,0,0.35)',
  glassTint: 'rgba(255,255,255,0.42)',
  glassSolid: 'rgba(255,255,255,0.86)',
  glassBorder: 'rgba(255,255,255,0.8)',
};

export const DARK: Palette = {
  dark: true,
  bg: '#000000',
  card: '#1C1C1E',
  text: '#FFFFFF',
  secondary: '#98989F',
  tertiary: '#5A5A5F',
  separator: '#38383A',
  fill: '#1C1C1E',
  pressed: '#2C2C2E',
  track: '#2C2C2E',
  thumb: '#636366',
  tint: '#FF8A5C',
  tintSoft: '#3D2219',
  onTint: '#000000',
  destructive: '#FF453A',
  star: '#FFC233',
  bar: 'rgba(22,22,24,0.97)',
  barBorder: '#38383A',
  overlay: 'rgba(0,0,0,0.55)',
  glassTint: 'rgba(44,44,48,0.42)',
  glassSolid: 'rgba(44,44,48,0.9)',
  glassBorder: 'rgba(255,255,255,0.14)',
};

export const usePalette = () => (useColorScheme() === 'dark' ? DARK : LIGHT);

// Paper is still the theme provider: keep it in tune.
const fonts = configureFonts({ config: { fontFamily: FONT.regular } });

const paper = (base: MD3Theme, p: Palette): MD3Theme => ({
  ...base,
  roundness: 3,
  fonts,
  colors: {
    ...base.colors,
    primary: p.tint,
    onPrimary: p.onTint,
    primaryContainer: p.tintSoft,
    onPrimaryContainer: p.text,
    secondaryContainer: p.tintSoft,
    onSecondaryContainer: p.text,
    background: p.bg,
    onBackground: p.text,
    surface: p.card,
    onSurface: p.text,
    surfaceVariant: p.fill,
    onSurfaceVariant: p.secondary,
    outline: p.separator,
    outlineVariant: p.separator,
    error: p.destructive,
    elevation: { ...base.colors.elevation, level2: p.card, level3: p.card },
  },
});

export const lightTheme = paper(MD3LightTheme, LIGHT);
export const darkTheme = paper(MD3DarkTheme, DARK);

export const COURT = {
  light: { outer: '#b3552e', clay: '#c8663c' },
  dark: { outer: '#8a4122', clay: '#a5502c' },
  ball: '#dff23d',
  ink: '#1d1d1f',
  cone: '#0a84ff',
};
