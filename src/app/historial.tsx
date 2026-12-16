import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';

import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { Pressable, pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { useBrand } from '@/features/core/hooks/use-brand';
import { useCoreStore } from '@/features/core/store/core-store';
import { confirmDelete } from '@/lib/confirm';

/** Strips accents so "diagnostico" finds "diagnóstico". */
const fold = (value: string): string =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

const when = (at: number): string =>
  new Date(at).toLocaleDateString('es', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

/**
 * The document's "Historial y búsqueda": every conversation, searched across both its title and
 * the words inside its messages, because a person remembers a phrase more often than a title.
 * Opening a result makes it the active conversation and returns to it.
 */
export default function HistoryScreen() {
  const brand = useBrand();
  const router = useRouter();
  const conversations = useCoreStore((state) => state.conversations);
  const activeConversationId = useCoreStore((state) => state.activeConversationId);
  const selectConversation = useCoreStore((state) => state.selectConversation);
  const deleteConversation = useCoreStore((state) => state.deleteConversation);
  const startConversation = useCoreStore((state) => state.startConversation);
  const [query, setQuery] = useState('');

  const needle = fold(query.trim());
  const ordered = [...conversations].sort((a, b) => b.updatedAt - a.updatedAt);
  const results = needle
    ? ordered
        .map((conversation) => {
          const inTitle = fold(conversation.title).includes(needle);
          const hit = conversation.messages.find((message) => fold(message.text).includes(needle));
          if (!inTitle && !hit) return null;
          return { conversation, hit: hit ? hit.text : null };
        })
        .filter((entry) => entry !== null)
    : ordered.map((conversation) => ({ conversation, hit: null }));

  const open = (id: string): void => {
    pressHaptic();
    selectConversation(id);
    router.back();
  };

  const remove = (id: string, title: string): void => {
    confirmDelete({
      title: '¿Borrar la conversación?',
      message: `«${title}» y todos sus mensajes se borran de este dispositivo.`,
      confirmLabel: 'Borrar',
      onConfirm: () => deleteConversation(id),
    });
  };

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-4 gap-6"
      keyboardShouldPersistTaps="handled">
      <Pressable
        onPress={() => router.back()}
        accessibilityLabel="Volver"
        className="h-10 w-10 items-center justify-center rounded-full border border-border">
        <Ionicons name="chevron-back" size={20} color={brand.foreground} />
      </Pressable>

      <View className="gap-2">
        <Text className="text-3xl font-bold tracking-tight text-foreground">Historial</Text>
        <Text className="text-sm leading-5 text-muted">
          Tus conversaciones con Infinity, guardadas en este dispositivo. Busca por el título o por
          cualquier frase que recuerdes.
        </Text>
      </View>

      <Card variant="secondary" className="flex-row items-center gap-2 border border-border px-3 py-1.5">
        <Ionicons name="search" size={16} color={brand.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar en conversaciones…"
          placeholderTextColor={brand.muted}
          className="flex-1 py-2 text-base leading-none text-foreground"
          returnKeyType="search"
          autoCorrect={false}
          accessibilityLabel="Buscar en el historial"
        />
        {query.length > 0 ? (
          <Pressable
            onPress={() => setQuery('')}
            accessibilityLabel="Limpiar búsqueda"
            className="h-7 w-7 items-center justify-center rounded-full">
            <Ionicons name="close-circle" size={16} color={brand.muted} />
          </Pressable>
        ) : null}
      </Card>

      <Section title={needle ? `${results.length} coincidencias` : `${results.length} conversaciones`}>
        <Card list>
          {results.length === 0 ? (
            <View className="gap-1 py-3">
              <Text className="text-sm text-foreground">Nada coincide con «{query.trim()}»</Text>
              <Text className="text-xs leading-5 text-muted">
                Prueba con una palabra del título o de lo que preguntaste.
              </Text>
            </View>
          ) : (
            results.map((entry) => (
              <View key={entry.conversation.id} className="flex-row items-center">
                <View className="flex-1">
                  <ListRow
                    title={entry.conversation.title}
                    subtitle={entry.hit ?? `${entry.conversation.messages.length} mensajes · ${when(entry.conversation.updatedAt)}`}
                    onPress={() => open(entry.conversation.id)}
                    right={
                      entry.conversation.id === activeConversationId ? (
                        <Text className="text-2xs uppercase tracking-wide" style={{ color: brand.accent }}>
                          actual
                        </Text>
                      ) : undefined
                    }
                  />
                </View>
                <Pressable
                  onPress={() => remove(entry.conversation.id, entry.conversation.title)}
                  accessibilityLabel={`Borrar ${entry.conversation.title}`}
                  className="h-9 w-9 items-center justify-center rounded-full">
                  <Ionicons name="trash-outline" size={15} color={brand.muted} />
                </Pressable>
              </View>
            ))
          )}
        </Card>
      </Section>

      <Pressable
        onPress={() => {
          pressHaptic();
          startConversation();
          router.back();
        }}
        className="flex-row items-center justify-center gap-2 rounded-2xl py-3.5"
        style={{ backgroundColor: brand.accent }}>
        <Ionicons name="add" size={17} color={brand.background} />
        <Text className="text-sm font-semibold" style={{ color: brand.background }}>
          Nueva conversación
        </Text>
      </Pressable>
    </ScrollView>
  );
}
