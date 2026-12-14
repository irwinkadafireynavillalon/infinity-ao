import { useUniwind } from 'uniwind';

import { brandFor } from '@/constants/theme';

/**
 * The brand colors that NATIVE props need as real values (SVG strokes, dot fills, haptics).
 * Everything that takes a className uses the token utilities instead, so this hook exists
 * only for the handful of native-prop surfaces.
 *
 * It reads Uniwind's ACTIVE theme, not the phone's preference: this app renders in its own
 * obsidian identity, so a phone in light mode must still get the dark native values or the
 * icons and dots would disagree with their own background.
 *
 * Alpha Ω's violet lives here rather than in the theme tokens because it is a brand color of
 * a sister app, not one of this app's semantic states.
 */
export function useBrand() {
  const { theme } = useUniwind();
  return brandFor(theme);
}
