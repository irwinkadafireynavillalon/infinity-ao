import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { Pressable } from '@/components/pressable';
import { Section } from '@/components/section';
import { TraceSeal } from '@/features/core/components/trace-seal';
import { useBrand } from '@/features/core/hooks/use-brand';
import { useCoreStore } from '@/features/core/store/core-store';

/**
 * The document's "detalles de tarea, fuentes y resultados": one operation, opened at full size.
 * It shows the routing trace, the verified body, the references the operation read, and the
 * follow-up operations — the panel from the conversation, never a second answer about it.
 */
export default function TaskScreen() {
  const brand = useBrand();
  const router = useRouter();
  const { conversationId, messageId } = useLocalSearchParams<{ conversationId?: string; messageId?: string }>();
  const conversations = useCoreStore((state) => state.conversations);
  const selectConversation = useCoreStore((state) => state.selectConversation);
  const queueCommand = useCoreStore((state) => state.queueCommand);

  const conversation = conversations.find((entry) => entry.id === conversationId);
  const message = conversation?.messages.find((entry) => entry.id === messageId);
  const result = message?.result;

  const back = (): void => router.back();

  if (!result) {
    return (
      <View className="flex-1 items-center justify-center gap-3 bg-background px-8">
        <Text className="text-base font-medium text-foreground">Esta tarea ya no está</Text>
        <Text className="text-center text-sm text-muted">
          La conversación que la contenía se borró o cambió de dispositivo.
        </Text>
        <Pressable onPress={back} className="rounded-full border border-border px-4 py-2">
          <Text className="text-sm text-foreground">Volver</Text>
        </Pressable>
      </View>
    );
  }

  const runAction = (action: (typeof result.actions)[number]): void => {
    switch (action.kind) {
      case 'open-module':
        if (action.moduleId) router.push(`/modulo/${action.moduleId}`);
        else router.push('/modulos');
        return;
      case 'open-terminal':
        router.push('/terminal');
        return;
      case 'open-system':
        router.push('/sistema');
        return;
      case 'repeat':
        queueCommand('ayuda');
        router.push('/terminal');
        return;
      case 'copy':
        return;
    }
  };

  const sources = [
    { label: 'Motor', value: result.engine },
    { label: 'Ejecución', value: result.local ? 'En el dispositivo, sin red' : 'En el modelo, a través del backend' },
    { label: 'Nivel', value: result.level },
    { label: 'Etapas', value: `${result.stages.length} de la traza de enrutamiento` },
    {
      label: 'Conversación',
      value: conversation ? conversation.title : 'sin título',
    },
    {
      label: 'Momento',
      value: new Date(message.at).toLocaleString('es', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
    },
  ];

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-4 gap-6">
      <Pressable
        onPress={back}
        accessibilityLabel="Volver"
        className="h-10 w-10 items-center justify-center rounded-full border border-border">
        <Ionicons name="chevron-back" size={20} color={brand.foreground} />
      </Pressable>

      <View className="gap-2">
        <Text className="font-mono text-2xs uppercase tracking-widest" style={{ color: brand.accent }}>
          Tarea · {result.engine}
        </Text>
        <Text className="text-3xl font-bold tracking-tight text-foreground">Detalle del resultado</Text>
      </View>

      <Section title="Traza">
        <TraceSeal stages={result.stages} engine={result.engine} level={result.level} animate={false} />
      </Section>

      <Section title="Resultado">
        <Card>
          <Text className="text-sm leading-5 text-foreground" selectable>
            {result.body}
          </Text>
        </Card>
      </Section>

      <Section title="Fuentes">
        <Card list>
          {sources.map((source) => (
            <ListRow key={source.label} title={source.label} subtitle={source.value} />
          ))}
        </Card>
      </Section>

      {result.actions.length > 0 ? (
        <Section title="Siguientes pasos">
          <View className="flex-row flex-wrap gap-2">
            {result.actions.map((action) => (
              <Pressable
                key={action.label}
                onPress={() => runAction(action)}
                className="rounded-full border border-border bg-surface px-3.5 py-2.5">
                <Text className="text-xs font-medium text-foreground">{action.label}</Text>
              </Pressable>
            ))}
          </View>
        </Section>
      ) : null}

      {conversation ? (
        <Pressable
          onPress={() => {
            selectConversation(conversation.id);
            router.back();
          }}
          className="items-center rounded-xl border border-border bg-surface py-3">
          <Text className="text-sm font-medium text-foreground">Volver a la conversación</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}
