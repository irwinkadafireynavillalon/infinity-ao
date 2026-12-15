import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { Card } from '@/components/card';
import { useBrand } from '../hooks/use-brand';
import { durations, easings } from '@/lib/motion';
import type { ChatMessage } from '../types/chat';

type ChatBubbleProps = {
  message: ChatMessage;
  /** The first message of a conversation opens the screen; it doesn't animate on every mount. */
  animate: boolean;
};

/** The three-dot pulse while the model is still writing its first words. */
function WritingDots() {
  const brand = useBrand();
  const pulse = useSharedValue(0.35);

  useEffect(() => {
    pulse.set(withRepeat(withTiming(1, { duration: durations.draw, easing: easings.move }), -1, true));
  }, [pulse]);

  const dotStyle = useAnimatedStyle(() => ({ opacity: pulse.get() }));

  return (
    <View className="flex-row items-center gap-1">
      {[0, 1, 2].map((index) => (
        <Animated.View
          key={index}
          style={[dotStyle, { backgroundColor: brand.accent }]}
          className="h-1.5 w-1.5 rounded-full"
        />
      ))}
    </View>
  );
}

/**
 * One turn in the conversation. The user's words sit in a recessed bubble on the right; Infinity
 * answers plainly on the left, on the app's own surface, with a gold hairline marking where the
 * voice comes from. An answer that carries an executed operation shows it underneath, so the
 * sentence and the evidence stay one message.
 */
export function ChatBubble({ message, animate }: ChatBubbleProps) {
  const brand = useBrand();

  const arrive = useSharedValue(animate ? 0 : 1);
  useEffect(() => {
    if (animate) arrive.set(withTiming(1, { duration: durations.base, easing: easings.enter }));
  }, [animate, arrive]);

  const arriveStyle = useAnimatedStyle(() => ({
    opacity: arrive.get(),
    transform: [{ translateY: (1 - arrive.get()) * 6 }],
  }));

  if (message.role === 'user') {
    return (
      <Animated.View style={arriveStyle} className="items-end">
        <Card variant="secondary" className="max-w-72 rounded-br-md">
          <Text className="text-sm leading-5 text-foreground" selectable>
            {message.text}
          </Text>
          {message.imageCount ? (
            <View className="flex-row items-center gap-1.5">
              <Ionicons name="image-outline" size={12} color={brand.muted} />
              <Text className="text-2xs text-muted">
                {message.imageCount === 1 ? '1 imagen adjunta' : `${message.imageCount} imágenes adjuntas`}
              </Text>
            </View>
          ) : null}
        </Card>
      </Animated.View>
    );
  }

  const waiting = message.streaming && !message.text;

  return (
    <Animated.View style={arriveStyle} className="flex-row items-start gap-2.5">
      <View
        className="pt-0.5 h-6 w-6 items-center justify-center rounded-full border"
        style={{ borderColor: brand.accent }}>
        <Text className="font-mono text-2xs" style={{ color: brand.accent }}>
          ∞
        </Text>
      </View>
      <View className="flex-1 gap-2">
        {waiting ? (
          <View className="py-1.5">
            <WritingDots />
          </View>
        ) : (
          <Text
            className="text-sm leading-6"
            style={{ color: message.failure ? brand.warning : brand.foreground }}
            selectable>
            {message.text}
          </Text>
        )}
        {message.result?.actions.length ? (
          <Text className="text-2xs text-muted">
            {message.result.actions.map((action) => action.label).join(' · ')}
          </Text>
        ) : null}
      </View>
    </Animated.View>
  );
}
