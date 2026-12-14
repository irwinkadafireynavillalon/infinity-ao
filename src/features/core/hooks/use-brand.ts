import { useColorScheme } from 'react-native';

import { brandFor } from '@/constants/theme';

/**
 * The brand colors that NATIVE props need as real values (SVG strokes, dot fills, haptics).
 * Everything that takes a className uses the token utilities instead, so this hook exists
 * only for the handful of native-prop surfaces — and it stays in sync with global.css because
 * both read the same light/dark identity.
 *
 * Alpha Ω's violet lives here rather than in the theme tokens because it is a brand color of
 * a sister app, not one of this app's semantic states.
 */
export function useBrand() {
  const scheme = useColorScheme();
  return brandFor(scheme);
}
