import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNotification } from '@/store/notificationStore';
import { useTheme } from '@/theme/useTheme';
import { Txt } from './ui';
import messages from '@/messages/message.json';

export function NotificationRibbon() {
  const { c, radius } = useTheme();
  const notification = useNotification((state) => state.notification);
  const dismiss = useNotification((state) => state.dismiss);
  const [opacity] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(-12));
  const animatedId = useRef<number | null>(null);

  useEffect(() => {
    if (!notification) return;
    opacity.stopAnimation();
    translateY.stopAnimation();

    if (notification.phase === 'leaving') {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 0, duration: 240, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: -8, duration: 240, useNativeDriver: true }),
      ]).start();
      return;
    }

    if (animatedId.current !== notification.id) {
      animatedId.current = notification.id;
      opacity.setValue(0);
      translateY.setValue(-12);
    }
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 180, useNativeDriver: true }),
    ]).start();
  }, [notification, opacity, translateY]);

  if (!notification) return null;
  const accent = notification.kind === 'success' ? c.gold : c.danger;
  const title = notification.kind === 'success' ? messages.alerts.successTitle : messages.alerts.errorTitle;

  return (
    <SafeAreaView pointerEvents="box-none" edges={['top']}
      style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10000, elevation: 20, alignItems: 'center' }}>
      <Animated.View accessibilityRole="alert" accessibilityLiveRegion="polite"
        style={{
          width: '100%', maxWidth: 560, paddingHorizontal: 12, opacity,
          transform: [{ translateY }],
        }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${title}. ${notification.message}. Tap to dismiss`}
          onPress={dismiss}
          style={{
            borderWidth: 1, borderLeftWidth: 5, borderColor: accent, borderRadius: radius,
            paddingHorizontal: 16, paddingVertical: 10, backgroundColor: c.leather,
            shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 8,
          }}>
          <Txt bold style={{ color: accent, fontSize: 15 }}>{title}</Txt>
          <Txt style={{ fontSize: 16, lineHeight: 21 }}>{notification.message}</Txt>
          <Txt muted style={{ textAlign: 'right', fontSize: 12, lineHeight: 16 }}>{messages.alerts.dismissHint}</Txt>
        </Pressable>
      </Animated.View>
    </SafeAreaView>
  );
}
