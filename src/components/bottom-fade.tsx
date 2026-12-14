import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';
import { useCSSVariable } from 'uniwind';

type BottomFadeProps = {
  /** How many points the fade travels, measured up from the bottom of its container. */
  height?: number;
};

/**
 * The soft edge at the bottom of a scrolling area that ends against fixed chrome (the
 * composer). Without it, content is clipped by a hard line and a half-visible text row reads
 * as a rendering bug instead of as "there is more above/below".
 *
 * The app's own background fades in toward the chrome, so the last row dissolves rather than
 * being sliced. `pointerEvents="none"` keeps every control underneath tappable.
 */
export function BottomFade({ height = 28 }: BottomFadeProps) {
  const background = useCSSVariable('--color-background');
  if (typeof background !== 'string') return null;

  return (
    <LinearGradient
      pointerEvents="none"
      colors={['transparent', background] as const}
      style={[styles.fade, { height }]}
    />
  );
}

const styles = StyleSheet.create({
  fade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
});
