import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';

import { BottomFade } from '@/components/bottom-fade';
import { TopFade } from '@/components/top-fade';
import { Card } from '@/components/card';
import { Pressable } from '@/components/pressable';
import { useBrand } from '@/features/core/hooks/use-brand';
import { useDevice } from '@/features/core/hooks/use-device';
import { useTerminal } from '@/features/core/hooks/use-terminal';
import { useCoreStore } from '@/features/core/store/core-store';
import type { LineTone } from '@/features/core/types/terminal';

/** `label` is what fits on a chip; `command` is what actually runs. */
const QUICK = [
  { label: 'status', command: 'status' },
  { label: 'modulos', command: 'modulos' },
  { label: 'sistema', command: 'sistema' },
  { label: 'eventos', command: 'eventos' },
  { label: 'diag', command: 'diagnostico' },
  { label: 'ayuda', command: 'ayuda' },
];

export default function TerminalScreen() {
  const router = useRouter();
  const brand = useBrand();
  const device = useDevice();
  const { lines, history, prompt, run } = useTerminal(device);
  const takeCommand = useCoreStore((state) => state.takeCommand);
  const [draft, setDraft] = useState('');
  const [cursor, setCursor] = useState(-1);
  const scrollRef = useRef<ScrollView>(null);

  // A command queued by the core (e.g. "modulos" from a module ficha) runs once on open.
  useEffect(() => {
    const pending = takeCommand();
    if (pending) run(pending);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toneColor = (tone: LineTone): string => {
    if (tone === 'ok') return brand.success;
    if (tone === 'warn') return brand.warning;
    if (tone === 'error') return brand.danger;
    if (tone === 'input') return brand.accent;
    if (tone === 'dim') return brand.muted;
    return brand.foreground;
  };

  const submit = (raw: string): void => {
    const command = raw.trim();
    if (!command) return;
    setCursor(-1);
    run(command);
    setDraft('');
  };

  // Walks the persisted history backwards, newest first, and stops on the empty draft.
  const recall = (): void => {
    if (history.length === 0) return;
    const next = Math.min(cursor + 1, history.length - 1);
    setCursor(next);
    setDraft(history[next]);
  };

  const clear = (): void => submit('limpiar');
  const isEmpty = lines.length === 0;

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View className="flex-row items-center gap-3 bg-background px-5 pb-2 pt-safe-offset-2">
        <Pressable
          onPress={() => router.back()}
          accessibilityLabel="Volver"
          className="h-10 w-10 items-center justify-center rounded-full border border-border">
          <Ionicons name="chevron-back" size={20} color={brand.foreground} />
        </Pressable>
        <View className="flex-1">
          <Text className="text-sm font-semibold text-foreground">Terminal local</Text>
          <Text className="text-2xs uppercase tracking-widest text-muted">
            intérprete del núcleo · sesión guardada
          </Text>
        </View>
        <Text className="font-mono text-2xs tabular-nums text-muted">{lines.length} líneas</Text>
      </View>

      <View className="flex-1">
        <ScrollView
          ref={scrollRef}
          className="flex-1"
          contentContainerClassName="px-5 pt-4 pb-4"
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive">
          <Card variant="secondary" className="gap-0">
            <Text className="pb-2 font-mono text-2xs uppercase tracking-widest text-muted">
              scrollback · {lines.length > 0 ? `${lines.length} líneas conservadas` : 'vacío'}
            </Text>
            {isEmpty ? (
              <Text className="font-mono text-xs leading-5 text-muted">
                Consola vacía. Escribe «ayuda» o toca un comando rápido.
              </Text>
            ) : null}
            {lines.map((item) => (
              <Text
                key={item.id}
                selectable
                className="font-mono text-xs leading-5"
                style={{ color: toneColor(item.tone) }}>
                {item.text}
              </Text>
            ))}
            <View className="flex-row items-center gap-1.5 pt-1">
              <Text className="font-mono text-xs" style={{ color: brand.accent }}>
                {prompt}
              </Text>
              <View className="h-3.5 w-1.5" style={{ backgroundColor: brand.accent }} />
            </View>
          </Card>
        </ScrollView>
        <TopFade />
        <BottomFade />
      </View>

      <View className="gap-2 px-5 pt-1 pb-safe-offset-4">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          <View className="flex-row gap-2">
            {QUICK.map((chip) => (
              <Pressable
                key={chip.command}
                onPress={() => submit(chip.command)}
                accessibilityLabel={`Ejecutar ${chip.command}`}
                className="rounded-full border border-border bg-surface px-3 py-1.5">
                <Text className="font-mono text-xs text-muted">{chip.label}</Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>

        <View className="flex-row items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2">
          <Text className="font-mono text-xs" style={{ color: brand.accent }}>
            {prompt}
          </Text>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={() => submit(draft)}
            placeholder="escribe un comando"
            placeholderTextColor={brand.muted}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            returnKeyType="send"
            submitBehavior="submit"
            className="flex-1 py-1 font-mono text-xs leading-none text-foreground"
          />
          <Pressable
            onPress={() => submit(draft)}
            accessibilityLabel="Ejecutar comando"
            className="h-8 w-8 items-center justify-center rounded-full"
            style={{ backgroundColor: brand.accent }}>
            <Ionicons name="arrow-up" size={16} color={brand.background} />
          </Pressable>
        </View>

        <View className="flex-row gap-2">
          <Pressable
            onPress={recall}
            isDisabled={history.length === 0}
            accessibilityLabel="Comando anterior"
            className="flex-1 flex-row items-center justify-center gap-1.5 rounded-lg border border-border py-2">
            <Ionicons name="chevron-up" size={13} color={brand.muted} />
            <Text className="text-xs text-muted">Anterior</Text>
          </Pressable>
          <Pressable
            onPress={clear}
            isDisabled={isEmpty}
            accessibilityLabel="Limpiar consola"
            className="flex-1 flex-row items-center justify-center gap-1.5 rounded-lg border border-border py-2">
            <Ionicons name="trash-outline" size={13} color={brand.muted} />
            <Text className="text-xs text-muted">Limpiar</Text>
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
