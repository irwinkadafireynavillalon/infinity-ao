import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import { pressHaptic, Pressable } from '@/components/pressable';
import { useBrand } from '../hooks/use-brand';
import { useCoreStore } from '../store/core-store';
import type { OrchestratorResult, ResultAction } from '../types/core';
import { TraceSeal } from './trace-seal';

type ResultPanelProps = {
  result: OrchestratorResult;
  /** The newest panel runs the seal; older ones render settled so history stays quiet. */
  isNewest: boolean;
  /** Opens this operation at full size — the document's task, sources and result detail. */
  onOpenDetail?: () => void;
};

/**
 * One core answer as an instrument panel, not a chat bubble: the sealed routing trace on top,
 * the verified body beneath it, and the follow-up operations along the bottom.
 */
export function ResultPanel({ result, isNewest, onOpenDetail }: ResultPanelProps) {
  const brand = useBrand();
  const router = useRouter();
  const queueCommand = useCoreStore((state) => state.queueCommand);

  const levelColor =
    result.level === 'error' || result.level === 'warn'
      ? brand.warning
      : result.level === 'ok'
        ? brand.success
        : brand.accent;

  const handleAction = (action: ResultAction): void => {
    pressHaptic();
    switch (action.kind) {
      case 'open-module':
        if (action.moduleId) router.push(`/modulo/${action.moduleId}`);
        else router.push('/modulos');
        break;
      case 'open-terminal':
        router.push('/terminal');
        break;
      case 'open-system':
        router.push('/sistema');
        break;
      case 'repeat':
        queueCommand('ayuda');
        router.push('/terminal');
        break;
      case 'copy':
        break;
    }
  };

  return (
    <View className="gap-2">
      <View className="flex-row items-center gap-2">
        <View className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: levelColor }} />
        <Text className="text-2xs font-semibold uppercase tracking-widest text-muted">Resultado</Text>
        <Text className="flex-1 text-right text-2xs tabular-nums text-muted">
          {result.local ? 'en dispositivo' : 'remoto'}
        </Text>
      </View>

      <TraceSeal stages={result.stages} engine={result.engine} level={result.level} animate={isNewest} />

      <View className="rounded-xl border border-border bg-surface p-3">
        <Text className="text-sm leading-5 text-foreground" selectable>
          {result.body}
        </Text>
      </View>

      {result.actions.length > 0 || onOpenDetail ? (
        <View className="flex-row flex-wrap gap-2">
          {onOpenDetail ? (
            <Pressable
              onPress={() => {
                pressHaptic();
                onOpenDetail();
              }}
              className="rounded-full border px-3 py-2 active:opacity-80"
              style={{ borderColor: brand.accent }}>
              <Text className="text-xs font-semibold" style={{ color: brand.accent }}>
                Ver detalle
              </Text>
            </Pressable>
          ) : null}
          {result.actions.map((action) => (
            <Pressable
              key={action.label}
              onPress={() => handleAction(action)}
              className="rounded-full border border-border bg-surface-secondary px-3 py-2 active:opacity-80">
              <Text className="text-xs font-medium text-foreground">{action.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}
