import { Text, View } from 'react-native';

import { useBrand } from '../hooks/use-brand';
import { InfinityMark } from './infinity-mark';

type StatusTone = 'ok' | 'warn' | 'violet';

type InstrumentHeaderProps = {
  /** The plate's section line, e.g. "ORQUESTADOR CENTRAL · KDF LUX". */
  plate: string;
  /** Live status entries, already resolved to real values. */
  status: { label: string; tone: StatusTone }[];
};

/**
 * The instrument plate every section carries: emblem, wordmark, the section's engraved label,
 * and a hairline of gold. Identical on all tabs, so the shell never shifts under your thumb.
 *
 * Deliberately not a large title over a subtitle: this app is a console, so the identity sits
 * on a plate with a rule under it, the way hardware labels its own face.
 */
export function InstrumentHeader({ plate, status }: InstrumentHeaderProps) {
  const brand = useBrand();

  const toneColor = (tone: StatusTone): string => {
    if (tone === 'ok') return brand.success;
    if (tone === 'violet') return brand.violet;
    return brand.warning;
  };

  return (
    <View className="gap-3">
      <View className="flex-row items-center gap-3">
        <InfinityMark size={36} />
        <View className="flex-1 gap-0.5">
          <Text className="text-xl font-bold tracking-tight text-foreground">INFINITY AO</Text>
          <Text className="text-2xs font-semibold uppercase tracking-widest text-muted">{plate}</Text>
        </View>
      </View>
      <View className="h-px opacity-40" style={{ backgroundColor: brand.accent }} />
      <View className="flex-row flex-wrap items-center gap-x-4 gap-y-1.5">
        {status.map((item) => (
          <View key={item.label} className="flex-row items-center gap-1.5">
            <View
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: toneColor(item.tone) }}
            />
            <Text className="text-xs tabular-nums text-muted">{item.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
