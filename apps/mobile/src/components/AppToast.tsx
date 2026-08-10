import React, {useEffect, useRef} from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import type {Toast, ToastType} from '@/types';
import {useTheme} from '@/store/ThemeProvider';
import {useI18n} from '@/store/I18nProvider';

type AppToastProps = {
  toasts: Toast[];
  onDismiss: (id: string) => void;
};

function toneColors(
  type: ToastType,
  colors: ReturnType<typeof useTheme>['colors'],
) {
  switch (type) {
    case 'success':
      return {bg: colors.success, icon: 'check-circle' as const};
    case 'error':
      return {bg: colors.error, icon: 'alert-circle' as const};
    case 'warning':
      return {bg: colors.warning, icon: 'alert-triangle' as const};
    default:
      return {bg: colors.info, icon: 'info' as const};
  }
}

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: Toast;
  onDismiss: (id: string) => void;
}) {
  const {colors} = useTheme();
  const {t} = useI18n();
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-12)).current;
  const {bg, icon} = toneColors(toast.type, colors);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, translateY]);

  return (
    <Animated.View
      style={[
        styles.toast,
        {
          backgroundColor: bg,
          opacity,
          transform: [{translateY}],
        },
      ]}>
      <Icon name={icon} size={18} color="#fff" />
      <Text style={styles.message} numberOfLines={3}>
        {toast.message}
      </Text>
      <Pressable
        onPress={() => onDismiss(toast.id)}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={t('common.ok')}>
        <Icon name="x" size={18} color="rgba(255,255,255,0.9)" />
      </Pressable>
    </Animated.View>
  );
}

export function AppToast({toasts, onDismiss}: AppToastProps) {
  const insets = useSafeAreaInsets();

  if (toasts.length === 0) {
    return null;
  }

  return (
    <View
      pointerEvents="box-none"
      style={[styles.host, {paddingTop: Math.max(insets.top, 8) + 4}]}>
      {toasts.map(toast => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    paddingHorizontal: 16,
    gap: 8,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: {width: 0, height: 4},
    elevation: 6,
  },
  message: {
    flex: 1,
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 18,
  },
});
