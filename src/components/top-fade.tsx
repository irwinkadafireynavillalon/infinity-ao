import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';
import { useCSSVariable } from 'uniwind';

type TopFadeProps = {
  /** How many points the fade travels, measured down from the top of its container. */
  height?: number;
};

/**
 * The soft edge at the top of a scrolling area that sits directly under fixed chrome (a
 * screen header). Without it the first visible row is clipped on a hard line and reads as a
 * broken layout; with it, the log dissolves into the header the way content does under the
 * status bar.
 *
 * The app's own background fades in from the top, and `pointerEvents="none"` keeps anything
 * underneath tappable.
 */
export function TopFade({ height = 24 }: TopFadeProps) {
  const background = useCSSVariable('--color-background');
  if (typeof background !== 'string') return null;

  return (
    <LinearGradient
      pointerEvents="none"
      colors={[background, 'transparent'] as const}
      style={[styles.fade, { height }]}
    />
  );
}

const styles = StyleSheet.create({
  fade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});
