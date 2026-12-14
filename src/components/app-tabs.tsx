import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { useThemeColor } from 'heroui-native';
import { useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';

/**
 * The instrument's three sections. The selected tint tracks the brand ACCENT token (gold,
 * never iOS blue), so the native bar belongs to this app.
 *
 * ICON API — EXACT: `sf` prop (SF Symbol, iOS) + `md` prop (Material Symbol, Android). There
 * is no `sf:` URI protocol; a string in `src` renders a blank icon.
 *
 * `disableAutomaticContentInsets` on EVERY Trigger, without exception: expo-router turns on a
 * SECOND inset mechanism underneath the screens' safe-area utility classes and everything
 * gets padded twice.
 */
export default function AppTabs() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'unspecified' ? 'light' : scheme];
  const accent = useThemeColor('accent');

  return (
    <NativeTabs backgroundColor={colors.background} tintColor={accent}>
      <NativeTabs.Trigger name="index" disableAutomaticContentInsets>
        <NativeTabs.Trigger.Label>Orquestador</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="infinity" md="all_inclusive" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="modulos" disableAutomaticContentInsets>
        <NativeTabs.Trigger.Label>Módulos</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="square.grid.2x2.fill" md="grid_view" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="sistema" disableAutomaticContentInsets>
        <NativeTabs.Trigger.Label>Sistema</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="cpu" md="memory" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
