import { Image as ExpoImage } from 'expo-image';
import { withUniwind } from 'uniwind';

/**
 * expo-image drops `className`, so the photo would collapse to nothing. Wrapping it once
 * here gives every image in the app the same styling surface as the rest of the UI.
 */
export const Image = withUniwind(ExpoImage);
