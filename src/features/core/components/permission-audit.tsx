import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { useBrand } from '../hooks/use-brand';
import { PERMISSIONS } from '../permissions';
import type { PermissionEntry } from '../types/permissions';

function toneFor(entry: PermissionEntry, brand: ReturnType<typeof useBrand>): string {
  if (entry.state === 'declarada') return brand.success;
  if (entry.state === 'requiere app externa') return brand.warning;
  return brand.muted;
}

/**
 * The document's Centro de Auditoría de Permisos, rendered from the real list. Each row states
 * the Android constant, what it is for, and what THIS build actually does — the boot screen and
 * the settings entry show the same component, so the audit can never disagree with itself.
 */
export function PermissionAudit() {
  const brand = useBrand();

  return (
    <Card list>
      {PERMISSIONS.map((entry) => {
        const tone = toneFor(entry, brand);
        return (
          <View key={entry.id} className="gap-1 py-3">
            <View className="flex-row items-center gap-2">
              <View className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: tone }} />
              <Text className="flex-1 text-sm text-foreground">{entry.label}</Text>
              <Text className="text-2xs uppercase tracking-widest" style={{ color: tone }}>
                {entry.state}
              </Text>
            </View>
            <Text className="font-mono text-2xs text-muted">{entry.constant}</Text>
            <Text className="text-xs leading-4 text-muted">{entry.purpose}</Text>
            {entry.note ? (
              <Text className="text-xs leading-4" style={{ color: brand.warning }}>
                {entry.note}
              </Text>
            ) : null}
          </View>
        );
      })}
    </Card>
  );
}
