import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useRef } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Text, View } from 'react-native';

import { Pressable } from '@/components/pressable';
import { ChatBubble } from '@/features/core/components/chat-bubble';
import { ChatComposer } from '@/features/core/components/chat-composer';
import { InstrumentHeader } from '@/features/core/components/instrument-header';
import { ResultPanel } from '@/features/core/components/result-panel';
import { useBrand } from '@/features/core/hooks/use-brand';
import { useChat } from '@/features/core/hooks/use-chat';
import type { ChatMessage } from '@/features/core/types/chat';

/**
 * The Chatbot IA / Infinity — the document's main interface. It is a conversation with the
 * model, and the same conversation is where the orchestrator answers: an operation the core
 * recognises runs on the device and comes back with its sealed trace, and anything else the
 * model answers.
 */
export default function ChatScreen() {
  const router = useRouter();
  const brand = useBrand();
  const {
    device,
    messages,
    conversations,
    activeConversationId,
    draft,
    setDraft,
    send,
    stop,
    busy,
    suggestions,
    images,
    attachmentNote,
    clearAttachmentNote,
    detachImage,
    attachImage,
    attachFile,
    newConversation,
    openConversation,
    modelName,
    openModelPicker,
    openMemory,
    openReferences,
  } = useChat();
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const newestResultId = [...messages].reverse().find((message) => message.result)?.id;
  const others = conversations.filter((conversation) => conversation.id !== activeConversationId);

  const renderMessage = ({ item, index }: { item: ChatMessage; index: number }) => (
    <View className="gap-3">
      <ChatBubble message={item} animate={index >= messages.length - 2} />
      {item.result ? (
        <ResultPanel
          result={item.result}
          isNewest={item.id === newestResultId}
          onOpenDetail={() =>
            router.push({
              pathname: '/tarea',
              params: { conversationId: activeConversationId, messageId: item.id },
            })
          }
        />
      ) : null}
    </View>
  );

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderMessage}
        className="flex-1"
        contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-30 gap-5"
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        ListHeaderComponent={
          <View className="gap-5">
            <InstrumentHeader
              plate="Chatbot IA · Infinity"
              status={[
                { label: modelName, tone: 'ok' },
                { label: device.online === false ? 'sin red · local' : 'conectado', tone: device.online === false ? 'warn' : 'ok' },
              ]}
            />
            <View className="flex-row items-center gap-2">
              <Pressable
                onPress={newConversation}
                accessibilityLabel="Nueva conversación"
                className="flex-row items-center gap-1.5 rounded-full border border-border px-3 py-1.5">
                <Ionicons name="add" size={14} color={brand.accent} />
                <Text className="text-2xs text-foreground">Nueva</Text>
              </Pressable>
              {others.length > 0 ? (
                <View className="flex-1 flex-row gap-1.5">
                  {others.slice(0, 2).map((conversation) => (
                    <Pressable
                      key={conversation.id}
                      onPress={() => openConversation(conversation.id)}
                      className="flex-1 rounded-full border border-border px-3 py-1.5">
                      <Text className="text-2xs text-muted" numberOfLines={1}>
                        {conversation.title}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
              <Pressable
                onPress={() => router.push('/terminal')}
                accessibilityLabel="Abrir terminal"
                className="h-8 w-8 items-center justify-center rounded-full border border-border">
                <Ionicons name="terminal-outline" size={14} color={brand.muted} />
              </Pressable>
            </View>
            <View className="flex-row items-center gap-2">
              <Pressable
                onPress={openModelPicker}
                className="flex-1 items-center rounded-full border border-border px-3 py-2">
                <Text className="text-2xs text-foreground" numberOfLines={1}>
                  Modelo
                </Text>
              </Pressable>
              <Pressable
                onPress={openMemory}
                className="flex-1 items-center rounded-full border border-border px-3 py-2">
                <Text className="text-2xs text-foreground">Memoria</Text>
              </Pressable>
              <Pressable
                onPress={openReferences}
                className="flex-1 items-center rounded-full border border-border px-3 py-2">
                <Text className="text-2xs text-foreground">Referencias</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push('/historial')}
                className="flex-1 items-center rounded-full border border-border px-3 py-2">
                <Text className="text-2xs text-foreground">Historial</Text>
              </Pressable>
            </View>
          </View>
        }
        ListFooterComponent={
          messages.length <= 1 ? (
            <View className="gap-2">
              {suggestions.map((item) => (
                <Pressable
                  key={item.label}
                  onPress={() => void send(item.input)}
                  className="rounded-xl border border-border bg-surface px-3.5 py-3">
                  <Text className="text-sm font-medium text-foreground">{item.label}</Text>
                </Pressable>
              ))}
            </View>
          ) : null
        }
      />

      <ChatComposer
        draft={draft}
        setDraft={setDraft}
        send={() => void send(draft)}
        stop={stop}
        busy={busy}
        images={images}
        detachImage={detachImage}
        attachImage={() => void attachImage()}
        attachFile={() => void attachFile()}
        note={attachmentNote}
        dismissNote={clearAttachmentNote}
      />
    </KeyboardAvoidingView>
  );
}
