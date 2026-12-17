import '@/global.css';

import Constants from 'expo-constants';
import { useEffect } from 'react';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { HeroUINativeProvider } from 'heroui-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaListener } from 'react-native-safe-area-context';
import { Uniwind } from 'uniwind';
import { Newly } from '@newly/sdk-react-native';

import { StatusBarScrim } from '@/components/status-bar-scrim';
import { ThemeSwitchHost } from '@/components/theme-switch-host';
import { BootScreen } from '@/features/core/components/boot-screen';
import { useCoreStore } from '@/features/core/store/core-store';
import { hideExpoDeveloperUi } from '@/lib/dev-menu';
import generatedAnalytics from '@/lib/newly-analytics.json';
import { ensureSession } from '@/lib/session';

type NewlyAnalyticsExtra = {
  newlyAnalyticsEnabled?: unknown;
  newlyAnalyticsSamplingRate?: unknown;
  newlyApiUrl?: unknown;
  newlyIngestKey?: unknown;
};

// Newly writes this project's own analytics settings into src/lib/newly-analytics.json,
// which ships empty. They are deliberately NOT in app.json `expo.extra`: everything under
// `extra` is a native input, so a per-project value there gives the project its own
// fingerprint and costs it a full native build instead of the shared pre-built shell.
const generated = generatedAnalytics as {
  ingestKey?: string;
  apiUrl?: string;
  enabled?: boolean;
  samplingRate?: number | null;
};
const analyticsExtra = (Constants.expoConfig?.extra ?? {}) as NewlyAnalyticsExtra;
const analytics = generated.ingestKey
  ? {
      ingestKey: generated.ingestKey,
      apiUrl: generated.apiUrl,
      enabled: generated.enabled,
      sampling: generated.samplingRate,
    }
  : {
      ingestKey: analyticsExtra.newlyIngestKey,
      apiUrl: analyticsExtra.newlyApiUrl,
      enabled: analyticsExtra.newlyAnalyticsEnabled,
      sampling: analyticsExtra.newlyAnalyticsSamplingRate,
    };

const newlyIngestKey = typeof analytics.ingestKey === 'string' ? analytics.ingestKey : '';
const newlyApiUrl = typeof analytics.apiUrl === 'string' ? analytics.apiUrl : '';
const newlyAnalyticsSampling = typeof analytics.sampling === 'number' ? analytics.sampling : undefined;

hideExpoDeveloperUi();

// The instrument has ONE identity — obsidian and gold, per the master document. The phone's
// light mode is not a second product, so the app opts into its own theme before first paint.
Uniwind.setTheme('dark');

if (analytics.enabled !== false && newlyIngestKey && newlyApiUrl) {
  Newly.init({
    ingestKey: newlyIngestKey,
    apiUrl: newlyApiUrl,
    sampling: newlyAnalyticsSampling,
  });
}

/**
 * The shell. The app has a native tab bar (three sections) AND pushed screens (module detail,
 * terminal), and native tabs have no stack of their own — so the root is a headerless Stack:
 * the tab group is one route in it, and every pushed screen draws its own back control.
 *
 * Until the boot plate has been entered once, the stack is not mounted at all: the plate needs
 * the whole screen, and a JS overlay cannot cover the native tab bar underneath it. The flag is
 * persisted, so this happens once per install.
 */
export default function RootLayout() {
  const booted = useCoreStore((state) => state.booted);

  // The device's own session, created once in the background: the chat talks to the model
  // through the backend, which answers for a signed-in subject. Nothing is asked of the person.
  useEffect(() => {
    ensureSession().catch((error) => console.error('[session] unavailable', error));
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <HeroUINativeProvider>
          <ThemeProvider value={DarkTheme}>
            <SafeAreaListener
              onChange={({ insets }) => {
                Uniwind.updateInsets(insets);
              }}>
              <ThemeSwitchHost>
                {booted ? <Stack screenOptions={{ headerShown: false }} /> : <BootScreen />}
                <StatusBarScrim />
              </ThemeSwitchHost>
            </SafeAreaListener>
          </ThemeProvider>
        </HeroUINativeProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
