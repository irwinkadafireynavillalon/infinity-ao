import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Platform, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Pressable } from '@/components/pressable';
import { useBrand } from '../hooks/use-brand';
import type { Module } from '../types/core';

type ModuleCardProps = {
  module: Module;
  active: boolean;
};

/**
 * One module's ficha in the grid. A 2-column grid, not a list row: thirteen short cards
 * compare faster side by side, and the document's own module number in monospace keeps the
 * official order without turning it into numbered steps.
 */
export function ModuleCard({ module, active }: ModuleCardProps) {
  const brand = useBrand();
  const router = useRouter();

  // "apagado", not "inactivo": the latter contains the word "activo", so at 10 pt in a grid
  // the two states read identically and the card contradicts the header count.
  const stateLabel = active ? 'activo' : 'apagado';
  const stateColor = active ? brand.success : brand.muted;
  const glyphColor = module.violet ? brand.violet : active ? brand.accent : brand.muted;

  return (
    <Pressable
      onPress={() => router.push(`/modulo/${module.id}`)}
      className="flex-1"
      accessibilityLabel={`${module.name}, ${stateLabel}`}>
      <Card className="flex-1 gap-3">
      <View className="flex-row items-center justify-between">
        <Text className="font-mono text-2xs tabular-nums text-muted">
          {String(module.number).padStart(2, '0')}
        </Text>
        <View className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: stateColor }} />
      </View>

      <View className="h-7 justify-center">
        {Platform.OS === 'ios' ? (
          <SymbolView name={module.sf as never} size={24} tintColor={glyphColor} />
        ) : (
          <Ionicons name={module.md as never} size={22} color={glyphColor} />
        )}
      </View>

      <View className="gap-0.5">
        <Text className="text-sm font-semibold text-foreground" numberOfLines={1}>
          {module.name}
        </Text>
        <Text className="text-2xs" style={{ color: stateColor }} numberOfLines={1}>
          {stateLabel}
        </Text>
      </View>
      </Card>
    </Pressable>
  );
}
