import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { Text, TextInput, View } from 'react-native';

import { Card } from '@/components/card';
import { Pressable, pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { useBrand } from '@/features/core/hooks/use-brand';
import { useCoreStore } from '@/features/core/store/core-store';
import { confirmDelete } from '@/lib/confirm';

const MAX_NOTE = 280;

/**
 * Memory and references — the document's "Memoria y referencias". Two halves that must not be
 * confused: notes are what the person wrote down and Infinity carries between conversations;
 * references are the live values the core reads from the device and hands over with every turn.
 */
export default function MemoryScreen() {
  const brand = useBrand();
  const router = useRouter();
  const memoryNotes = useCoreStore((state) => state.memoryNotes);
  const addMemoryNote = useCoreStore((state) => state.addMemoryNote);
  const deleteMemoryNote = useCoreStore((state) => state.deleteMemoryNote);
  const clearMemoryNotes = useCoreStore((state) => state.clearMemoryNotes);
  const [draft, setDraft] = useState('');

  const save = (): void => {
    const clean = draft.trim();
    if (!clean) return;
    pressHaptic();
    addMemoryNote(clean);
    setDraft('');
  };

  const purge = (): void => {
    confirmDelete({
      title: '¿Vaciar la memoria?',
      message: 'Se borran todas las notas guardadas para Infinity en este dispositivo. No se puede deshacer.',
      confirmLabel: 'Vaciar',
      onConfirm: clearMemoryNotes,
    });
  };

  return (
    <KeyboardAwareScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-4 gap-6">
      <Pressable
        onPress={() => router.back()}
        accessibilityLabel="Volver"
        className="h-10 w-10 items-center justify-center rounded-full border border-border">
        <Ionicons name="chevron-back" size={20} color={brand.foreground} />
      </Pressable>

      <View className="gap-2">
        <Text className="text-3xl font-bold tracking-tight text-foreground">Memoria</Text>
        <Text className="text-sm leading-5 text-muted">
          Lo que le cuentas a Infinity y quieres que recuerde en cualquier conversación. Se guarda en
          este dispositivo y viaja con cada turno que envías al modelo.
        </Text>
      </View>

      <Section title="Nueva nota">
        <Card className="gap-3">
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Ej.: Mi teléfono principal es un dispositivo de pruebas."
            placeholderTextColor={brand.muted}
            className="text-base leading-6 text-foreground"
            multiline
            maxLength={MAX_NOTE}
            accessibilityLabel="Texto de la nueva nota"
          />
          <View className="flex-row items-center justify-between">
            <Text className="font-mono text-2xs tabular-nums text-muted">
              {draft.length}/{MAX_NOTE}
            </Text>
            <Pressable
              onPress={save}
              isDisabled={draft.trim().length === 0}
              className="rounded-full px-4 py-2"
              style={{ backgroundColor: brand.accent, opacity: draft.trim().length === 0 ? 0.35 : 1 }}>
              <Text className="text-xs font-semibold" style={{ color: brand.background }}>
                Guardar en memoria
              </Text>
            </Pressable>
          </View>
        </Card>
      </Section>

      <Section title={`Guardado · ${memoryNotes.length}`}>
        <Card list>
          {memoryNotes.length === 0 ? (
            <View className="gap-1 py-3">
              <Text className="text-sm text-foreground">Todavía no hay notas</Text>
              <Text className="text-xs leading-5 text-muted">
                Infinity no inventa nada sobre ti: hasta que escribas algo, su memoria está vacía.
              </Text>
            </View>
          ) : (
            memoryNotes.map((note) => (
              <View key={note.id} className="flex-row items-start gap-3 py-3">
                <View className="pt-1">
                  <Ionicons name="bookmark-outline" size={14} color={brand.accent} />
                </View>
                <View className="flex-1 gap-1">
                  <Text className="text-sm leading-5 text-foreground">{note.text}</Text>
                  <Text className="text-2xs text-muted">
                    {new Date(note.at).toLocaleDateString('es', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                </View>
                <Pressable
                  onPress={() =>
                    confirmDelete({
                      title: '¿Borrar esta nota?',
                      message: 'Infinity dejará de recordarla en las siguientes conversaciones.',
                      confirmLabel: 'Borrar',
                      onConfirm: () => deleteMemoryNote(note.id),
                    })
                  }
                  accessibilityLabel="Borrar nota"
                  className="h-8 w-8 items-center justify-center rounded-full">
                  <Ionicons name="close" size={15} color={brand.muted} />
                </Pressable>
              </View>
            ))
          )}
        </Card>
        {memoryNotes.length > 0 ? (
          <Pressable
            onPress={purge}
            className="items-center rounded-xl border border-border bg-surface py-3">
            <Text className="text-sm font-medium" style={{ color: brand.warning }}>
              Vaciar toda la memoria
            </Text>
          </Pressable>
        ) : null}
      </Section>

      <Section title="Referencias">
        <Card
          list
          className="border border-border">
          <View className="gap-1 py-3">
            <Text className="text-sm text-foreground">Ver qué recibe el modelo</Text>
            <Text className="text-xs leading-5 text-muted">
              Los valores reales del dispositivo que acompañan a cada pregunta, sin nada inventado.
            </Text>
          </View>
        </Card>
        <Pressable
          onPress={() => {
            pressHaptic();
            router.push('/referencias');
          }}
          className="items-center rounded-xl border border-border bg-surface py-3">
          <Text className="text-sm font-medium text-foreground">Abrir referencias</Text>
        </Pressable>
      </Section>
    </KeyboardAwareScrollView>
  );
}
