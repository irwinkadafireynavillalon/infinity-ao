import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCSSVariable } from 'uniwind';

/**
 * The status-bar scrim. Every screen pads its content BELOW the status bar, but once it
 * scrolls, text travels up under the clock and becomes unreadable against it — on a dark
 * instrument that reads as a rendering bug, not as layering.
 *
 * So the shell paints a fade of the app's own background over the status-bar strip: opaque
 * down to the inset, then dissolving over the next few points. Solid where the system's
 * clock and battery live, soft where content passes, so nothing is cut with a hard edge.
 *
 * Lives at the root (not in a screen) because it is chrome, not content — and it covers the
 * pushed screens (module detail, terminal) the same way.
 */
export function StatusBarScrim() {
  const insets = useSafeAreaInsets();
  const background = useCSSVariable('--color-background');
  if (!insets.top || typeof background !== 'string') return null;

  const fade = 20;
  const height = insets.top + fade;

  return (
    <LinearGradient
      pointerEvents="none"
      colors={[background, background, 'transparent'] as const}
      locations={[0, insets.top / height, 1]}
      style={[styles.scrim, { height }]}
    />
  );
}

const styles = StyleSheet.create({
  scrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});
