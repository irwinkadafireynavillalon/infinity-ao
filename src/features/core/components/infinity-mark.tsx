import Svg, { Path } from 'react-native-svg';

import { useBrand } from '../hooks/use-brand';

type InfinityMarkProps = {
  /** Rendered size in points. */
  size?: number;
  /** Overrides the gold; Alpha Ω's contexts pass violet. */
  color?: string;
};

/**
 * The KDF LuX emblem: the lemniscate of the reference sheets, drawn as line-work with a
 * second, fainter inner stroke — an engraved plate, not clip art. The path crosses itself at
 * the centre so the two lobes read as one continuous form.
 */
const LEMNISCATE =
  'M50 26 C50 10 28 10 28 26 C28 42 50 42 50 26 C50 10 72 10 72 26 C72 42 50 42 50 26 Z';

export function InfinityMark({ size = 28, color }: InfinityMarkProps) {
  const brand = useBrand();
  const stroke = color ?? brand.accent;

  return (
    <Svg width={size} height={size * 0.56} viewBox="0 0 100 52" fill="none">
      <Path d={LEMNISCATE} stroke={stroke} strokeWidth={4.2} strokeLinecap="round" strokeLinejoin="round" />
      <Path
        d={LEMNISCATE}
        stroke={stroke}
        strokeWidth={1.2}
        strokeLinecap="round"
        opacity={0.45}
        transform="translate(50 26) scale(0.72) translate(-50 -26)"
      />
    </Svg>
  );
}
