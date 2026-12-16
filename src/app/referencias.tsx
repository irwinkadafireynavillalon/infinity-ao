import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { Pressable } from '@/components/pressable';
import { Section } from '@/components/section';
import { useBrand } from '@/features/core/hooks/use-brand';
import { useDevice } from '@/features/core/hooks/use-device';
import { referencesFor } from '@/features/core/lib/references';
import { useCoreStore } from '@/features/core/store/core-store';

/**
 * The references screen: every value the core reads from the device and sends with a question.
 * It is the same function the request uses, so this is not a description of what is sent — it
 * is the list itself.
 */
export default function ReferencesScreen() {
  const brand = useBrand();
  const router = useRouter();
  const device = useDevice();
  const enabled = useCoreStore((state) => state.enabled);
  const memoryNotes = useCoreStore((state) => state.memoryNotes);
  const references = referencesFor(device, enabled, memoryNotes);

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-4 gap-6">
      <Pressable
        onPress={() => router.back()}
        accessibilityLabel="Volver"
        className="h-10 w-10 items-center justify-center rounded-full border border-border">
        <Ionicons name="chevron-back" size={20} color={brand.foreground} />
      </Pressable>

      <View className="gap-2">
        <Text className="text-3xl font-bold tracking-tight text-foreground">Referencias</Text>
        <Text className="text-sm leading-5 text-muted">
          Esto es exactamente lo que el núcleo lee del dispositivo y adjunta a cada pregunta. Nada
          de esta lista se inventa: un valor ilegible aparece como «sin dato».
        </Text>
      </View>

      <Section title={`${references.length} referencias`}>
        <Card list>
          {references.map((reference) => (
            <ListRow
              key={reference.label}
              title={reference.label}
              subtitle={reference.value}
              onPress={
                reference.moduleId ? () => router.push(`/modulo/${reference.moduleId}`) : undefined
              }
            />
          ))}
        </Card>
      </Section>

      <Section title="Cómo viaja">
        <Card variant="secondary">
          <Text className="text-xs leading-5 text-muted">
            Las referencias se envían al backend del proyecto junto con la conversación, solo cuando
            el mensaje necesita al modelo. Una operación del núcleo nunca sale del dispositivo.
          </Text>
        </Card>
      </Section>
    </ScrollView>
  );
}
