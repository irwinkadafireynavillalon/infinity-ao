import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Presets } from 'react-native-pulsar';

import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { Pressable, pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { InstrumentHeader } from '@/features/core/components/instrument-header';
import { MODULES } from '@/features/core/modules';
import { PERMISSIONS } from '@/features/core/permissions';
import { useBrand } from '@/features/core/hooks/use-brand';
import { useDevice } from '@/features/core/hooks/use-device';
import { useCoreStore } from '@/features/core/store/core-store';
import { confirmDelete } from '@/lib/confirm';
import { durations, easings } from '@/lib/motion';

const levelTone = (level: string, brand: ReturnType<typeof useBrand>): string => {
  if (level === 'error') return brand.warning;
  if (level === 'warn') return brand.warning;
  if (level === 'ok') return brand.success;
  return brand.muted;
};

export default function SystemScreen() {
  const brand = useBrand();
  const device = useDevice();
  const router = useRouter();
  const enabled = useCoreStore((state) => state.enabled);
  const events = useCoreStore((state) => state.events);
  const report = useCoreStore((state) => state.report);
  const celebrated = useCoreStore((state) => state.celebrated);
  const runDiagnostics = useCoreStore((state) => state.runDiagnostics);
  const clearEvents = useCoreStore((state) => state.clearEvents);

  const [runAt, setRunAt] = useState<number | null>(null);
  const flash = useSharedValue(0);
  const activeCount = MODULES.filter((mod) => enabled[mod.id]).length;

  // The one-time celebration: the first full diagnostic seals the report in gold, once.
  useEffect(() => {
    if (runAt === null) return;
    const showFlash = !celebrated;
    if (!showFlash) return;
    flash.set(withTiming(1, { duration: durations.draw, easing: easings.enter }));
    Presets.System.notificationSuccess();
    const timer = setTimeout(() => flash.set(withTiming(0, { duration: durations.draw })), durations.draw * 2);
    return () => clearTimeout(timer);
  }, [runAt, celebrated, flash]);

  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.get() * 0.22 }));

  const runDiagnosticsNow = (): void => {
    pressHaptic();
    const wasCelebrated = celebrated;
    runDiagnostics(device, !wasCelebrated);
    setRunAt(Date.now());
  };

  const purge = (): void => {
    confirmDelete({
      title: '¿Purgar el registro?',
      message: 'Se borran los eventos de auditoría guardados en este dispositivo. No se puede deshacer.',
      confirmLabel: 'Purgar',
      onConfirm: clearEvents,
    });
  };

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-22 gap-6">
      <InstrumentHeader
        plate="Sistema · núcleo 4.2"
        status={[
          { label: `${activeCount}/${MODULES.length} módulos`, tone: 'ok' },
          { label: `${events.length} eventos`, tone: 'ok' },
          { label: device.online === false ? 'sin red' : device.connection.toLowerCase(), tone: device.online === false ? 'warn' : 'ok' },
        ]}
      />

      <Section title="Núcleo">
        <View className="flex-row gap-3">
          <Card className="flex-1 gap-1">
            <Text className="font-mono text-2xl tabular-nums text-foreground">
              {activeCount}/{MODULES.length}
            </Text>
            <Text className="text-2xs uppercase tracking-wide text-muted">módulos</Text>
          </Card>
          <Card className="flex-1 gap-1">
            <Text className="font-mono text-2xl tabular-nums text-foreground">{events.length}</Text>
            <Text className="text-2xs uppercase tracking-wide text-muted">eventos</Text>
          </Card>
          <Card className="flex-1 gap-1">
            <Text className="font-mono text-2xl tabular-nums text-foreground">4.2</Text>
            <Text className="text-2xs uppercase tracking-wide text-muted">versión</Text>
          </Card>
        </View>
      </Section>

      <Section title="Dispositivo">
        <View className="overflow-hidden rounded-2xl border border-border bg-surface">
          {[
            { key: 'Modelo', value: device.model },
            { key: 'Sistema', value: `${device.osName} ${device.osVersion}` },
            { key: 'Arquitectura', value: device.arch },
            {
              key: 'Memoria',
              value: device.totalMemoryMB ? `${(device.totalMemoryMB / 1024).toFixed(1)} GB` : 'sin dato',
            },
            { key: 'Conexión', value: device.connection },
          ].map((row, index) => (
            <View key={row.key}>
              {index > 0 ? <View className="h-px bg-border" /> : null}
              <View className="flex-row items-center justify-between px-3.5 py-3">
                <Text className="text-sm text-muted">{row.key}</Text>
                <Text className="max-w-[60%] text-right font-mono text-xs text-foreground" numberOfLines={1}>
                  {row.value}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </Section>

      <Section title="Permisos Android">
        <Card list>
          <ListRow
            title="Centro de auditoría de permisos"
            subtitle={`${PERMISSIONS.filter((entry) => entry.state === 'declarada').length} declarados de ${PERMISSIONS.length} revisados`}
            onPress={() => router.push('/permisos')}
            left={
              <View className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface">
                <Ionicons name="key-outline" size={17} color={brand.accent} />
              </View>
            }
          />
        </Card>
      </Section>

      <Section title="Diagnóstico">
        <View className="gap-3">
          <Pressable
            onPress={runDiagnosticsNow}
            className="flex-row items-center justify-center gap-2 rounded-2xl py-3.5"
            style={{ backgroundColor: brand.accent }}>
            <Ionicons name="pulse" size={17} color={brand.background} />
            <Text className="text-sm font-semibold" style={{ color: brand.background }}>
              Ejecutar diagnóstico completo
            </Text>
          </Pressable>

          {report ? (
            <Animated.View
              entering={FadeIn.duration(durations.base).easing(easings.enter)}>
              <Card className="gap-2 overflow-hidden">
              <Animated.View
                pointerEvents="none"
                className="absolute inset-0"
                style={[{ backgroundColor: brand.accent }, flashStyle]}
              />
              <View className="flex-row items-center justify-between">
                <Text className="text-2xs uppercase tracking-widest text-muted">Informe</Text>
                <Text className="font-mono text-2xs tabular-nums text-muted">
                  {report.modulesChecked} módulos · {report.findings.length} hallazgos
                </Text>
              </View>
              {report.findings.slice(0, 6).map((finding, index) => (
                <View key={`${finding.moduleId}-${index}`} className="flex-row items-start gap-2">
                  <View className="pt-1.5">
                    <View
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: levelTone(finding.level, brand) }}
                    />
                  </View>
                  <Text className="flex-1 text-xs leading-5 text-foreground">{finding.text}</Text>
                </View>
              ))}
              {report.findings.length > 6 ? (
                <Text className="text-2xs text-muted">
                  y {report.findings.length - 6} hallazgos más en la auditoría
                </Text>
              ) : null}
              {celebrated ? (
                <Text className="text-2xs font-semibold uppercase tracking-widest" style={{ color: brand.accent }}>
                  Núcleo verificado
                </Text>
              ) : null}
              </Card>
            </Animated.View>
          ) : (
            <Text className="px-1 text-sm text-muted">
              Aún no se ha ejecutado. Recorre los módulos y contrasta sus requisitos reales.
            </Text>
          )}
        </View>
      </Section>

      <Section title="Auditoría">
        <View className="gap-3">
          <View className="overflow-hidden rounded-2xl border border-border bg-surface">
            {events.length === 0 ? (
              <View className="px-3.5 py-6 items-center">
                <Text className="text-sm text-muted">El registro está vacío.</Text>
              </View>
            ) : (
              events.slice(0, 12).map((event, index) => (
                <View key={event.id}>
                  {index > 0 ? <View className="h-px bg-border" /> : null}
                  <View className="flex-row items-start gap-3 px-3.5 py-3">
                    <View className="pt-1.5">
                      <View
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: levelTone(event.level, brand) }}
                      />
                    </View>
                    <View className="flex-1 gap-0.5">
                      <Text className="text-sm text-foreground" numberOfLines={1}>
                        {event.title}
                      </Text>
                      <Text className="text-xs text-muted" numberOfLines={1}>
                        {event.detail}
                      </Text>
                    </View>
                    <Text className="font-mono text-2xs tabular-nums text-muted">
                      {new Date(event.at).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </View>

          <View className="flex-row gap-2">
            <Pressable
              onPress={() => {
                pressHaptic();
                router.push('/terminal');
              }}
              className="flex-1 items-center rounded-xl border border-border bg-surface py-3">
              <Text className="text-sm font-medium text-foreground">Abrir terminal</Text>
            </Pressable>
            <Pressable
              onPress={purge}
              className="flex-1 items-center rounded-xl border border-border bg-surface py-3">
              <Text className="text-sm font-medium" style={{ color: brand.warning }}>
                Purgar eventos
              </Text>
            </Pressable>
          </View>
        </View>
      </Section>
    </ScrollView>
  );
}
