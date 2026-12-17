import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Text, TextInput, View } from 'react-native';

import { Card } from '@/components/card';
import { Image } from '@/components/image';
import { Pressable } from '@/components/pressable';
import { useBrand } from '../hooks/use-brand';
import type { ModelImage } from '../lib/model-client';

type ChatComposerProps = {
  draft: string;
  setDraft: (value: string) => void;
  send: () => void;
  stop: () => void;
  busy: boolean;
  images: ModelImage[];
  detachImage: (index: number) => void;
  attachImage: () => void;
  attachFile: () => void;
  note: string | null;
  dismissNote: () => void;
};

/**
 * The chat's input bar: attachments on the left, the field in the middle, send on the right.
 * Attachments are shown before they are sent — an image the model never received must not look
 * like it was read.
 */
export function ChatComposer({
  draft,
  setDraft,
  send,
  stop,
  busy,
  images,
  detachImage,
  attachImage,
  attachFile,
  note,
  dismissNote,
}: ChatComposerProps) {
  const brand = useBrand();
  const canSend = (draft.trim().length > 0 || images.length > 0) && !busy;

  return (
    <View className="gap-2 px-5 pb-safe-offset-24 pt-1">
      {note ? (
        <Pressable
          onPress={dismissNote}
          accessibilityLabel="Descartar aviso"
          className="flex-row items-start gap-2 rounded-xl border border-border bg-surface px-3 py-2">
          <Ionicons name="alert-circle-outline" size={14} color={brand.warning} />
          <Text className="flex-1 text-xs leading-4 text-muted">{note}</Text>
        </Pressable>
      ) : null}

      {images.length > 0 ? (
        <View className="flex-row gap-2">
          {images.map((image, index) => (
            <Pressable
              key={index}
              onPress={() => detachImage(index)}
              accessibilityLabel={`Quitar imagen ${index + 1}`}
              className="overflow-hidden rounded-xl border border-border">
              <Image
                source={{ uri: `data:${image.mime};base64,${image.data}` }}
                contentFit="cover"
                className="h-14 w-14"
              />
              <View
                className="absolute right-1 top-1 h-5 w-5 items-center justify-center rounded-full"
                style={{ backgroundColor: brand.background }}>
                <Ionicons name="close" size={12} color={brand.foreground} />
              </View>
            </Pressable>
          ))}
        </View>
      ) : null}

      <Card variant="secondary" className="flex-row items-end gap-1.5 border border-border px-2 py-1.5">
        <Pressable
          onPress={attachImage}
          accessibilityLabel="Adjuntar imagen"
          className="h-9 w-9 items-center justify-center rounded-full">
          <Ionicons name="image-outline" size={19} color={brand.muted} />
        </Pressable>
        <Pressable
          onPress={attachFile}
          accessibilityLabel="Adjuntar archivo de texto"
          className="h-9 w-9 items-center justify-center rounded-full">
          <Ionicons name="document-text-outline" size={19} color={brand.muted} />
        </Pressable>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="Habla con Infinity…"
          placeholderTextColor={brand.muted}
          className="max-h-28 flex-1 py-2 text-base leading-none text-foreground"
          multiline
          returnKeyType="default"
          editable={!busy}
          accessibilityLabel="Mensaje para Infinity"
        />
        <Pressable
          onPress={busy ? stop : send}
          isDisabled={!busy && !canSend}
          accessibilityLabel={busy ? 'Detener respuesta' : 'Enviar mensaje'}
          className="h-9 w-9 items-center justify-center rounded-full"
          style={{
            backgroundColor: busy ? undefined : brand.accent,
            opacity: !busy && !canSend ? 0.35 : 1,
            borderWidth: busy ? 1 : 0,
            borderColor: brand.border,
          }}>
          {busy ? (
            <Ionicons name="stop" size={15} color={brand.foreground} />
          ) : (
            <Ionicons name="arrow-up" size={18} color={brand.background} />
          )}
        </Pressable>
      </Card>

      {busy ? (
        <View className="flex-row items-center justify-center gap-2">
          <ActivityIndicator size="small" color={brand.accent} />
          <Text className="text-2xs text-muted">Infinity está respondiendo · pulsa para detener</Text>
        </View>
      ) : null}
    </View>
  );
}
