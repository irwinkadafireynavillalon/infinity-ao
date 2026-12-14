import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Card } from '@/components/card';
import { Pressable } from '@/components/pressable';
import { useBrand } from '@/features/core/hooks/use-brand';
import { useDevice } from '@/features/core/hooks/use-device';
import { useTerminal } from '@/features/core/hooks/use-terminal';
import { useCoreStore } from '@/features/core/store/core-store';
import type { LineTone } from '@/features/core/types/terminal';

const QUICK = ['status', 'modulos', 'sistema', 'eventos', 'ayuda'];

export default function TerminalScreen() {
  const router = useRouter();
  const brand = useBrand();
  const device = useDevice();
  const { lines, prompt, run } = useTerminal(device);
  const takeCommand = useCoreStore((state) => state.takeCommand);
  const [draft, setDraft] = useState('');
  const [historyIndex, setHistoryIndex] = useState(-1);
  const scrollRef = useRef<ScrollView>(null);
  const historyRef = useRef<string[]>([]);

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
    historyRef.current = [command, ...historyRef.current].slice(0, 40);
    setHistoryIndex(-1);
    run(command);
    setDraft('');
  };

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View className="flex-row items-center gap-3 px-5 pt-safe-offset-2">
        <Pressable
          onPress={() => router.back()}
          accessibilityLabel="Volver"
          className="h-10 w-10 items-center justify-center rounded-full border border-border">
          <Ionicons name="chevron-back" size={20} color={brand.foreground} />
        </Pressable>
        <View className="flex-1">
          <Text className="text-sm font-semibold text-foreground">Terminal local</Text>
          <Text className="text-2xs uppercase tracking-widest text-muted">
            intérprete del núcleo · en dispositivo
          </Text>
        </View>
        <View className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: brand.success }} />
      </View>

      <ScrollView
        ref={scrollRef}
        className="flex-1"
        contentContainerClassName="px-5 pt-4 pb-4"
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        keyboardDismissMode="interactive">
        <Card variant="secondary" className="gap-0">
          {lines.map((item) => (
            <Text
              key={item.id}
              selectable
              className="font-mono text-xs leading-5"
              style={{ color: toneColor(item.tone) }}>
              {item.text}
            </Text>
          ))}
        </Card>
      </ScrollView>

      <View className="gap-2 px-5 pb-safe-offset-4">
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row gap-2">
            {QUICK.map((command) => (
              <Pressable
                key={command}
                onPress={() => submit(command)}
                className="rounded-full border border-border bg-surface px-3 py-1.5">
                <Text className="font-mono text-xs text-muted">{command}</Text>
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
            onPress={() => {
              const previous = historyRef.current[0];
              if (previous) setDraft(previous);
            }}
            className="flex-1 items-center rounded-lg border border-border py-2">
            <Text className="text-xs text-muted">Anterior</Text>
          </Pressable>
          <Pressable
            onPress={() => submit('limpiar')}
            className="flex-1 items-center rounded-lg border border-border py-2">
            <Text className="text-xs text-muted">Limpiar</Text>
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
