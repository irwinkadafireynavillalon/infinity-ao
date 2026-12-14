import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useRef } from 'react';
import { ActivityIndicator, FlatList, Text, TextInput, View } from 'react-native';

import { BottomFade } from '@/components/bottom-fade';
import { Card } from '@/components/card';
import { Pressable, pressHaptic } from '@/components/pressable';
import { InstrumentHeader } from '@/features/core/components/instrument-header';
import { ResultPanel } from '@/features/core/components/result-panel';
import { useBrand } from '@/features/core/hooks/use-brand';
import { useOrchestratorScreen } from '@/features/core/hooks/use-orchestrator-screen';
import type { Message } from '@/features/core/types/core';

/**
 * The orchestrator console — the app's thesis, so it opens on the instrument itself: the
 * live plate at the top, the routed operations in the middle, the command bar anchored under
 * the thumb. Not a greeting, not a stat grid.
 */
export default function OrchestratorScreen() {
  const router = useRouter();
  const brand = useBrand();
  const { device, messages, draft, setDraft, submit, busy, suggestions, activeCount, totalModules } =
    useOrchestratorScreen();
  const listRef = useRef<FlatList<Message>>(null);

  const newestId = [...messages].reverse().find((message) => message.result)?.id;

  const renderMessage = ({ item }: { item: Message }) => {
    if (item.role === 'user') {
      return (
        <View className="items-end">
          <View className="max-w-[85%] rounded-xl rounded-br-sm bg-surface-secondary px-3.5 py-2.5">
            <Text className="text-sm text-foreground" selectable>
              {item.text}
            </Text>
          </View>
        </View>
      );
    }
    if (!item.result) {
      return (
        <View className="flex-row items-start gap-2">
          <View className="pt-1.5">
            <View className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: brand.accent }} />
          </View>
          <Text className="flex-1 text-sm leading-5 text-muted">{item.text}</Text>
        </View>
      );
    }
    return <ResultPanel message={item} isNewest={item.id === newestId} />;
  };

  const sendDraft = (): void => {
    pressHaptic();
    submit(draft);
  };

  const isEmpty = messages.length <= 1;

  return (
    <View className="flex-1 bg-background">
      <View className="flex-1">
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderMessage}
        className="flex-1"
        contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-6 gap-5"
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        ListHeaderComponent={
          <View className="gap-6">
            <InstrumentHeader
              plate="Orquestador central · KDF LUX"
              status={[
                { label: `núcleo 4.2`, tone: 'ok' },
                { label: `${activeCount}/${totalModules} módulos`, tone: activeCount > 0 ? 'ok' : 'warn' },
                { label: device.online === false ? 'sin red · local' : 'local-first', tone: device.online === false ? 'warn' : 'ok' },
              ]}
            />
            {isEmpty ? (
              <View className="gap-3">
                <Text className="text-2xl font-bold tracking-tight text-foreground">
                  ¿Qué operación ejecutamos?
                </Text>
                <Text className="text-sm leading-5 text-muted">
                  Escribe una petición en lenguaje natural. El núcleo elige el motor, ejecuta en el
                  dispositivo y te devuelve el resultado con su traza.
                </Text>
                <View className="gap-2">
                  {suggestions.map((item) => (
                    <Pressable
                      key={item.input}
                      onPress={() => submit(item.input)}
                      className="flex-row items-center justify-between rounded-xl border border-border bg-surface px-3.5 py-3">
                      <Text className="text-sm font-medium text-foreground">{item.label}</Text>
                      <Text className="font-mono text-2xs text-muted">{item.input}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        }
      />
        <BottomFade />
      </View>

      <View className="border-t border-border bg-background px-5 pb-safe-offset-24 pt-3 gap-2.5">
        <Card className="flex-row items-center gap-2 py-2">
          <Pressable
            onPress={() => router.push('/terminal')}
            accessibilityLabel="Abrir terminal"
            className="h-9 w-9 items-center justify-center rounded-full border border-border">
            <Ionicons name="terminal-outline" size={16} color={brand.muted} />
          </Pressable>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Plantea una operación…"
            placeholderTextColor={brand.muted}
            className="flex-1 py-1.5 text-base leading-none text-foreground"
            returnKeyType="send"
            onSubmitEditing={sendDraft}
            editable={!busy}
            accessibilityLabel="Entrada del orquestador"
          />
          <Pressable
            onPress={sendDraft}
            isDisabled={busy}
            accessibilityLabel="Enviar operación"
            className="h-9 w-9 items-center justify-center rounded-full"
            style={{ backgroundColor: brand.accent, opacity: busy ? 0.5 : 1 }}>
            {busy ? (
              <ActivityIndicator size="small" color={brand.background} />
            ) : (
              <Ionicons name="arrow-up" size={18} color={brand.background} />
            )}
          </Pressable>
        </Card>
        <View className="flex-row flex-wrap gap-1.5">
          {suggestions.slice(1, 4).map((item) => (
            <Pressable
              key={item.input}
              onPress={() => submit(item.input)}
              className="rounded-full border border-border px-2.5 py-1.5">
              <Text className="text-2xs text-muted">{item.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}
