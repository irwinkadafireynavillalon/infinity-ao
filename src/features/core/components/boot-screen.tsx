import { useEffect } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Presets } from 'react-native-pulsar';

import { Card } from '@/components/card';
import { Image } from '@/components/image';
import { Pressable, pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { useBrand } from '../hooks/use-brand';
import { PERMISSIONS } from '../permissions';
import { useCoreStore } from '../store/core-store';
import { timing } from '@/lib/motion';
import { PermissionAudit } from './permission-audit';

/**
 * The boot plate the document asks for: the Infinity emblem, the instrument's name, and — as
 * the last thing before you may enter — the Centro de Auditoría de Permisos. It shows once per
 * install (the store keeps the flag), and every entry stays reachable later from Sistema.
 *
 * The audit is shown in full, not summarized into "todo listo": three of these permissions have
 * no capability behind them in this build, so the plate says that on the way in.
 */
export function BootScreen() {
  const brand = useBrand();
  const enterCore = useCoreStore((state) => state.enterCore);

  const declared = PERMISSIONS.filter((entry) => entry.state === 'declarada').length;
  const pending = PERMISSIONS.length - declared;

  const plate = useSharedValue(0);
  useEffect(() => {
    plate.set(withTiming(1, timing.enter));
  }, [plate]);

  const plateStyle = useAnimatedStyle(() => ({
    opacity: plate.get(),
    transform: [{ translateY: (1 - plate.get()) * 12 }],
  }));

  const enter = (): void => {
    pressHaptic();
    Presets.System.notificationSuccess();
    enterCore();
  };

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pt-safe-offset-8 pb-8 gap-6">
        <Animated.View style={plateStyle} className="items-center gap-3">
          <Image
            source={require('../../../../assets/brand/emblem.png')}
            contentFit="contain"
            accessible
            accessibilityLabel="Emblema de Infinity AO"
            className="h-52 w-full"
          />
          <View className="items-center gap-1">
            <Text className="text-3xl font-bold tracking-[0.18em] text-foreground">INFINITY AO</Text>
            <Text className="text-2xs font-semibold uppercase tracking-[0.32em] text-muted">
              KDF LUX · orquestador central
            </Text>
          </View>
          <View className="h-px w-24 opacity-60" style={{ backgroundColor: brand.accent }} />
          <Text className="text-center text-sm leading-5 text-muted">
            Instrumento local-first: trece módulos, una consola y la auditoría de todo lo que se
            ejecuta en este dispositivo.
          </Text>
        </Animated.View>

        <Section title="Centro de auditoría de permisos">
          <View className="gap-3">
            <Card className="gap-2">
              <View className="flex-row items-center justify-between">
                <Text className="text-2xs uppercase tracking-widest text-muted">Revisión inicial</Text>
                <Text className="font-mono text-2xs tabular-nums" style={{ color: brand.accent }}>
                  {declared}/{PERMISSIONS.length} declarados
                </Text>
              </View>
              <Text className="text-sm leading-5 text-foreground">
                Android concede {declared} permisos al instalar la app. Los otros {pending} dependen de
                capacidades que esta build todavía no tiene: aparecen abajo con su estado real y lo
                que hace falta para conseguirlos.
              </Text>
            </Card>
            <PermissionAudit />
            <Text className="px-1 text-xs leading-4 text-muted">
              Puedes revisar esta auditoría cuando quieras desde Sistema · Permisos Android.
            </Text>
          </View>
        </Section>
      </ScrollView>

      <View className="border-t border-border bg-background px-5 pt-3 pb-safe-offset-4">
        <Pressable
          onPress={enter}
          accessibilityLabel="Entrar al núcleo"
          className="flex-row items-center justify-center gap-2 rounded-2xl py-3.5"
          style={{ backgroundColor: brand.accent }}>
          <Text className="text-sm font-semibold" style={{ color: brand.background }}>
            Entrar al núcleo
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
