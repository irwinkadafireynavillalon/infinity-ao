import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { Segmented } from '@/components/segmented';
import { InstrumentHeader } from '@/features/core/components/instrument-header';
import { ModuleCard } from '@/features/core/components/module-card';
import { MODULES } from '@/features/core/modules';
import { useCoreStore } from '@/features/core/store/core-store';

type Filter = 'todos' | 'activos' | 'atencion';

export default function ModulesScreen() {
  const enabled = useCoreStore((state) => state.enabled);
  const [filter, setFilter] = useState<Filter>('todos');

  const activeCount = MODULES.filter((mod) => enabled[mod.id]).length;
  const needsCount = MODULES.filter(
    (mod) => enabled[mod.id] && mod.requirements.some((req) => req.state !== 'ok'),
  ).length;

  const visible = MODULES.filter((mod) => {
    if (filter === 'activos') return enabled[mod.id];
    if (filter === 'atencion') return mod.requirements.some((req) => req.state !== 'ok');
    return true;
  });

  const rows: (typeof MODULES)[] = [];
  for (let i = 0; i < visible.length; i += 2) rows.push(visible.slice(i, i + 2));

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-22 gap-5">
      <InstrumentHeader
        plate="Módulos · 13 oficiales"
        status={[
          { label: `${activeCount} activos`, tone: 'ok' },
          { label: `${needsCount} requieren atención`, tone: needsCount > 0 ? 'warn' : 'ok' },
        ]}
      />

      <View className="gap-1">
        <Text className="text-2xl font-bold tracking-tight text-foreground">
          {activeCount} de {MODULES.length} activos
        </Text>
        <Text className="text-sm text-muted">
          Cada ficha declara su estado real: nunca se muestra disponible lo que no está instalado.
        </Text>
      </View>

      <Segmented
        values={['todos', 'activos', 'atencion'] as const}
        labels={['Todos', 'Activos', 'Atención']}
        value={filter}
        onChange={setFilter}
      />

      <View className="gap-3">
        {rows.map((row) => (
          <View key={row[0].id} className="flex-row gap-3">
            {row.map((mod) => (
              <ModuleCard key={mod.id} module={mod} active={Boolean(enabled[mod.id])} />
            ))}
            {row.length === 1 ? <View className="flex-1" /> : null}
          </View>
        ))}
      </View>

      {visible.length === 0 ? (
        <View className="items-center gap-1 py-10">
          <Text className="text-base font-medium text-foreground">Nada en este filtro</Text>
          <Text className="text-sm text-muted">Cambia a «Todos» para ver los trece módulos.</Text>
        </View>
      ) : null}
    </ScrollView>
  );
}
