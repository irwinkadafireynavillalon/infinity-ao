import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Switch } from 'heroui-native';
import { Alert, Platform, ScrollView, Text, View } from 'react-native';

import { Pressable, pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { useBrand } from '@/features/core/hooks/use-brand';
import { useDevice } from '@/features/core/hooks/use-device';
import { findModule } from '@/features/core/modules';
import { useCoreStore } from '@/features/core/store/core-store';
import type { Requirement } from '@/features/core/types/core';

const requirementGlyph = (req: Requirement): { icon: keyof typeof Ionicons.glyphMap; label: string } => {
  if (req.state === 'ok') return { icon: 'checkmark-circle', label: 'listo' };
  if (req.state === 'offline') return { icon: 'cloud-offline', label: 'red' };
  if (req.state === 'runtime') return { icon: 'construct', label: 'runtime' };
  return { icon: 'alert-circle', label: 'pendiente' };
};

export default function ModuleDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const brand = useBrand();
  const device = useDevice();
  const module = findModule(id ?? '');
  const enabled = useCoreStore((state) => state.enabled);
  const setModule = useCoreStore((state) => state.setModule);
  const events = useCoreStore((state) => state.events);
  const runDiagnostics = useCoreStore((state) => state.runDiagnostics);
  const queueCommand = useCoreStore((state) => state.queueCommand);
  const send = useCoreStore((state) => state.send);

  if (!module) {
    return (
      <View className="flex-1 items-center justify-center gap-3 bg-background px-8">
        <Text className="text-base font-medium text-foreground">Módulo no encontrado</Text>
        <Pressable onPress={() => router.back()} className="rounded-full border border-border px-4 py-2">
          <Text className="text-sm text-foreground">Volver</Text>
        </Pressable>
      </View>
    );
  }

  const active = Boolean(enabled[module.id]);
  const moduleEvents = events.filter((event) => event.moduleId === module.id).slice(0, 5);
  const accent = module.violet ? brand.violet : brand.accent;

  const runPrimary = (): void => {
    pressHaptic();
    switch (module.primaryAction.kind) {
      case 'terminal':
        router.push('/terminal');
        return;
      case 'diagnostics':
        runDiagnostics(device, false);
        Alert.alert('Diagnóstico ejecutado', `${module.name} y los demás módulos han sido revisados.`);
        return;
      case 'events':
      case 'audit':
        router.push('/sistema');
        return;
      case 'chat':
        router.push('/');
        return;
      case 'catalog':
        queueCommand('modulos');
        router.push('/terminal');
        return;
      case 'resource':
        queueCommand('memoria');
        router.push('/terminal');
        return;
      case 'status':
        send(`estado de ${module.name}`, device);
        router.push('/');
        return;
    }
  };

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-4 gap-6">
      <Pressable
        onPress={() => router.back()}
        accessibilityLabel="Volver"
        className="h-10 w-10 items-center justify-center rounded-full border border-border">
        <Ionicons name="chevron-back" size={20} color={brand.foreground} />
      </Pressable>

      <View className="gap-3">
        <View className="flex-row items-center justify-between">
          <Text className="font-mono text-2xs tabular-nums" style={{ color: accent }}>
            MÓDULO {String(module.number).padStart(2, '0')}
          </Text>
          <View className="flex-row items-center gap-2">
            <Text className="text-2xs uppercase tracking-widest" style={{ color: active ? brand.success : brand.muted }}>
              {active ? 'activo' : 'apagado'}
            </Text>
            <Switch
              isSelected={active}
              onSelectedChange={(next) => setModule(module.id, next)}
              accessibilityLabel={`Activar ${module.name}`}
            />
          </View>
        </View>

        <View className="flex-row items-center gap-3">
          <View className="h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface">
            {Platform.OS === 'ios' ? (
              <SymbolView name={module.sf as never} size={24} tintColor={accent} />
            ) : (
              <Ionicons name={module.md as never} size={22} color={accent} />
            )}
          </View>
          <View className="flex-1">
            <Text className="text-2xl font-bold tracking-tight text-foreground">{module.name}</Text>
            <Text className="text-2xs uppercase tracking-widest text-muted">{module.category}</Text>
          </View>
        </View>

        <Text className="text-sm leading-5 text-muted">{module.summary}</Text>
      </View>

      <Section title="Capacidades">
        <View className="overflow-hidden rounded-2xl border border-border bg-surface">
          {module.capabilities.map((capability, index) => (
            <View key={capability}>
              {index > 0 ? <View className="h-px bg-border" /> : null}
              <View className="flex-row items-start gap-3 px-3.5 py-3">
                <Ionicons name="ellipse" size={6} color={accent} style={{ marginTop: 7 }} />
                <Text className="flex-1 text-sm leading-5 text-foreground">{capability}</Text>
              </View>
            </View>
          ))}
        </View>
      </Section>

      <Section title="Interfaces del módulo">
        <View className="gap-2">
          <Text className="px-1 text-xs leading-4 text-muted">
            Inventario mínimo que el documento maestro exige para este módulo, en su orden.
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {module.subInterfaces.map((sub) => (
              <View
                key={sub}
                className="rounded-full border border-border bg-surface px-3 py-1.5">
                <Text className="text-xs text-foreground">{sub}</Text>
              </View>
            ))}
          </View>
        </View>
      </Section>

      <Section title="Requisitos">
        <View className="overflow-hidden rounded-2xl border border-border bg-surface">
          {module.requirements.map((req, index) => {
            const glyph = requirementGlyph(req);
            const color =
              req.state === 'ok' ? brand.success : req.state === 'offline' ? brand.muted : brand.warning;
            return (
              <View key={req.label}>
                {index > 0 ? <View className="h-px bg-border" /> : null}
                <View className="flex-row items-start gap-3 px-3.5 py-3">
                  <Ionicons name={glyph.icon} size={16} color={color} style={{ marginTop: 2 }} />
                  <View className="flex-1 gap-0.5">
                    <Text className="text-sm text-foreground">{req.label}</Text>
                    {req.note ? <Text className="text-xs text-muted">{req.note}</Text> : null}
                  </View>
                  <Text className="font-mono text-2xs uppercase" style={{ color }}>
                    {glyph.label}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </Section>

      <Section title="Operación">
        <Pressable
          onPress={runPrimary}
          className="flex-row items-center justify-center gap-2 rounded-2xl py-3.5"
          style={{ backgroundColor: accent }}>
          <Text className="text-sm font-semibold" style={{ color: brand.background }}>
            {module.primaryAction.label}
          </Text>
          <Ionicons name="arrow-forward" size={16} color={brand.background} />
        </Pressable>
      </Section>

      <Section title="Actividad reciente">
        {moduleEvents.length === 0 ? (
          <Text className="px-1 text-sm text-muted">
            Sin operaciones registradas para este módulo todavía.
          </Text>
        ) : (
          <View className="overflow-hidden rounded-2xl border border-border bg-surface">
            {moduleEvents.map((event, index) => (
              <View key={event.id}>
                {index > 0 ? <View className="h-px bg-border" /> : null}
                <View className="flex-row items-center gap-3 px-3.5 py-3">
                  <View
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor:
                        event.level === 'error' || event.level === 'warn'
                          ? brand.warning
                          : event.level === 'ok'
                            ? brand.success
                            : brand.muted,
                    }}
                  />
                  <Text className="flex-1 text-sm text-foreground" numberOfLines={1}>
                    {event.title}
                  </Text>
                  <Text className="font-mono text-2xs tabular-nums text-muted">
                    {new Date(event.at).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </Section>
    </ScrollView>
  );
}
