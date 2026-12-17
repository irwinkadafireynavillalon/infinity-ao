/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#000000',
    background: '#ffffff',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
    textSecondary: '#60646C',
  },
  dark: {
    text: '#ffffff',
    background: '#000000',
    backgroundElement: '#212225',
    backgroundSelected: '#2E3135',
    textSecondary: '#B0B4BA',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

/**
 * Native-prop palette. Exists ONLY for surfaces that take a real color value instead of a
 * className (SVG strokes, native tab bar, haptics/status props) — it mirrors the tokens in
 * src/global.css and is the one file the anti-slop lint allows raw values in. Screens and
 * components use token utilities; they never import this.
 */
export const Brand = {
  light: {
    accent: '#8a6a1e',
    background: '#f4f1ea',
    violet: '#6b3fd6',
    success: '#1e8a5a',
    warning: '#9a6c11',
    danger: '#b03a2e',
    foreground: '#141019',
    muted: '#6b6279',
    border: '#ded5c6',
  },
  dark: {
    accent: '#d9b45c',
    background: '#0a0710',
    violet: '#8c5cf0',
    success: '#42d68f',
    warning: '#e0a33c',
    danger: '#e0574c',
    foreground: '#f3efe6',
    muted: '#9c93ac',
    border: '#2e2740',
  },
} as const;

/** Native-prop values for the ACTIVE theme. Only an exact `light` uses the daylight palette —
 *  this app's identity is the dark instrument, so anything else resolves to it. */
export function brandFor(scheme: string | null | undefined) {
  return Brand[scheme === 'light' ? 'light' : 'dark'];
}

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
