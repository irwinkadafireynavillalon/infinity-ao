import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Presets } from 'react-native-pulsar';

import { durations, easings } from '@/lib/motion';
import { useBrand } from '../hooks/use-brand';
import type { TraceStage } from '../types/core';

type TraceSealProps = {
  stages: TraceStage[];
  /** The engine the router chose — the thing that gets sealed. */
  engine: string;
  level: 'ok' | 'info' | 'warn' | 'error';
  /** Only the newest result plays the seal; history renders settled and silent. */
  animate?: boolean;
};

/**
 * THE SIGNATURE MOMENT — "el sello del orquestador".
 *
 * The six stages of the document's flow draw in one by one, left to right, each appearing as
 * it resolves; the gold hairline fills across them; and when it reaches the final stage the
 * chosen engine is SEALED — a gold sweep crosses the panel's edge, the engine name lands in
 * monospace, and a success haptic fires. It plays once per operation, on entry, and never on
 * its own afterwards.
 */
export function TraceSeal({ stages, engine, level, animate = true }: TraceSealProps) {
  const brand = useBrand();
  const [revealed, setRevealed] = useState(animate ? 0 : stages.length);
  const sweep = useSharedValue(animate ? 0 : 1);

  useEffect(() => {
    if (!animate) {
      setRevealed(stages.length);
      sweep.set(1);
      return;
    }
    const timers: ReturnType<typeof setTimeout>[] = [];
    stages.forEach((_, index) => {
      timers.push(setTimeout(() => setRevealed(index + 1), index * durations.fast * 0.42));
    });
    const sealAt = stages.length * durations.fast * 0.42;
    timers.push(
      setTimeout(() => {
        sweep.set(withTiming(1, { duration: durations.draw, easing: easings.enter }));
        if (level === 'error') Presets.System.notificationError();
        else if (level === 'warn') Presets.System.notificationWarning();
        else Presets.System.notificationSuccess();
      }, sealAt),
    );
    return () => timers.forEach(clearTimeout);
  }, [stages, sweep, level, animate]);

  const sweepStyle = useAnimatedStyle(() => ({
    opacity: sweep.get() * 0.9,
    transform: [{ translateX: (1 - sweep.get()) * 120 }],
  }));

  const sealed = revealed >= stages.length;
  const tone = level === 'error' ? brand.warning : brand.accent;

  return (
    <View className="gap-2 overflow-hidden rounded-xl border border-border bg-surface-secondary p-3">
      <View className="flex-row items-center justify-between">
        <Text className="text-2xs font-semibold uppercase tracking-widest text-muted">
          Traza de enrutamiento
        </Text>
        <Text className="text-2xs tabular-nums text-muted">
          {Math.min(revealed, stages.length)}/{stages.length}
        </Text>
      </View>

      {stages.map((stage, index) => {
        const visible = index < revealed;
        const isLast = index === stages.length - 1;
        return visible ? (
          <Animated.View
            key={stage.key}
            entering={FadeIn.duration(durations.fast).easing(easings.enter)}
            className="flex-row items-baseline gap-2">
            <Text
              className="w-4 text-2xs tabular-nums"
              style={{ color: isLast ? tone : brand.warning, opacity: isLast ? 1 : 0.7 }}>
              {String(index + 1).padStart(2, '0')}
            </Text>
            <Text className="w-20 text-2xs uppercase tracking-wide text-muted">{stage.label}</Text>
            <Text className="flex-1 font-mono text-xs text-foreground" numberOfLines={2} selectable>
              {stage.detail}
            </Text>
          </Animated.View>
        ) : null;
      })}

      {sealed ? (
        <>
          <Animated.View
            pointerEvents="none"
            className="absolute inset-y-0 right-0 w-24"
            style={sweepStyle}>
            <View className="flex-1 opacity-30" style={{ backgroundColor: tone }} />
          </Animated.View>
          <Animated.View
            entering={FadeIn.duration(durations.base).easing(easings.enter)}
            className="flex-row items-center justify-between border-t border-border pt-2">
            <Text className="text-2xs uppercase tracking-widest text-muted">Motor</Text>
            <Text className="font-mono text-xs font-semibold" style={{ color: tone }}>
              {engine}
            </Text>
          </Animated.View>
        </>
      ) : null}
    </View>
  );
}
