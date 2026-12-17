import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { Pressable } from '@/components/pressable';
import { Section } from '@/components/section';
import { useBrand } from '@/features/core/hooks/use-brand';
import { useDevice } from '@/features/core/hooks/use-device';
import { fetchModelCatalog, type ModelCatalog } from '@/features/core/lib/model-client';
import { useCoreStore } from '@/features/core/store/core-store';

const providerGlyph = (provider: string): keyof typeof Ionicons.glyphMap => {
  if (provider === 'Google') return 'logo-google';
  if (provider === 'OpenAI') return 'sparkles';
  return 'cube-outline';
};

/**
 * The document's "selector y estado de modelo y proveedor" for the Chatbot IA. It lists only the
 * models this installation can actually reach — read from the app's own backend, never typed
 * into the screen — and says which one answers, which provider stands behind it, and how many
 * images it accepts. The credits line is the honest reason a turn may be refused.
 */
export default function ModelScreen() {
  const brand = useBrand();
  const router = useRouter();
  const device = useDevice();
  const modelId = useCoreStore((state) => state.modelId);
  const setModelId = useCoreStore((state) => state.setModelId);
  const [catalog, setCatalog] = useState<ModelCatalog | null>(null);
  const [reading, setReading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    void fetchModelCatalog(controller.signal)
      .then((next) => {
        if (controller.signal.aborted) return;
        setCatalog(next);
      })
      .finally(() => {
        if (!controller.signal.aborted) setReading(false);
      });
    return () => controller.abort();
  }, []);

  const models = catalog?.modelos ?? [];
  const selected = models.find((model) => model.id === modelId) ?? models[0] ?? null;
  const reachable = models.some((model) => model.disponible);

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
        <Text className="text-3xl font-bold tracking-tight text-foreground">Modelo y proveedor</Text>
        <Text className="text-sm leading-5 text-muted">
          Quién conversa contigo cuando una petición no es una operación del núcleo. El núcleo
          local responde siempre, con o sin modelo.
        </Text>
      </View>

      <Section title="En uso">
        <Card>
          <View className="flex-row items-center gap-3">
            <View
              className="h-11 w-11 items-center justify-center rounded-xl border"
              style={{ borderColor: brand.accent }}>
              <Ionicons name="sparkles" size={20} color={brand.accent} />
            </View>
            <View className="flex-1 gap-0.5">
              <Text className="text-lg font-semibold text-foreground">
                {reading ? 'Leyendo la instalación…' : (selected?.name ?? 'Sin modelo disponible')}
              </Text>
              <Text className="text-2xs uppercase tracking-widest text-muted">
                {selected ? `${selected.provider} · ${selected.imagenes} imágenes por turno` : 'sin proveedor'}
              </Text>
            </View>
            <View
              className="rounded-full border px-2.5 py-1"
              style={{ borderColor: reachable ? brand.success : brand.warning }}>
              <Text
                className="text-2xs font-semibold uppercase tracking-wide"
                style={{ color: reachable ? brand.success : brand.warning }}>
                {reachable ? 'listo' : 'sin acceso'}
              </Text>
            </View>
          </View>
          <View className="h-px bg-border" />
          <Text className="text-xs leading-5 text-muted">
            El modelo elige el backend según la política del proyecto; esta pantalla solo elige cuál
            de los habilitados responde. La red del dispositivo está
            {device.online === null ? ' sin dato' : device.online ? ' conectada' : ' caída, así que una conversación no saldría'}.
          </Text>
        </Card>
      </Section>

      <Section title="Disponibles">
        <Card list>
          {models.map((model) => (
            <ListRow
              key={model.id}
              title={model.name}
              subtitle={`${model.provider} · ${model.imagenes} imágenes`}
              left={
                <View className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface">
                  <Ionicons name={providerGlyph(model.provider)} size={16} color={brand.accent} />
                </View>
              }
              right={
                model.id === modelId ? (
                  <Ionicons name="checkmark" size={18} color={brand.accent} />
                ) : (
                  <Text className="text-2xs text-muted">{model.id === catalog?.predeterminado ? 'predeterminado' : ''}</Text>
                )
              }
              onPress={() => setModelId(model.id)}
            />
          ))}
          {models.length === 0 ? (
            <ListRow
              title={reading ? 'Leyendo modelos…' : 'No pude leer los modelos'}
              subtitle={
                reading
                  ? 'Consultando el backend del proyecto'
                  : 'Sin conexión con el backend: el núcleo local sigue operativo.'
              }
            />
          ) : null}
        </Card>
      </Section>

      <Section title="Estado del servicio">
        <Card variant="secondary">
          <Text className="text-xs leading-5 text-muted">
            La conversación con el modelo se paga con los créditos de Newly de este proyecto, que se
            comparten con el resto de su uso. Cuando el saldo no alcanza, la respuesta lo dice en la
            propia conversación en lugar de inventar una contestación.
          </Text>
        </Card>
      </Section>
    </ScrollView>
  );
}
