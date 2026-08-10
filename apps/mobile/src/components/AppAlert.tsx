import React from 'react';
import {Modal, Pressable, StyleSheet, Text, View} from 'react-native';
import {useTheme} from '@/store/ThemeProvider';
import {Button} from '@/components/ui';

export type AppAlertTone = 'info' | 'warning' | 'danger';

export type AppAlertButton = {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
};

export type AppAlertProps = {
  visible: boolean;
  title: string;
  message?: string;
  buttons: AppAlertButton[];
  tone?: AppAlertTone;
  onRequestClose: () => void;
};

function buttonVariant(
  style: AppAlertButton['style'],
): 'primary' | 'secondary' | 'danger' | 'ghost' {
  if (style === 'destructive') return 'danger';
  if (style === 'cancel') return 'ghost';
  return 'primary';
}

export function AppAlert({
  visible,
  title,
  message,
  buttons,
  tone = 'info',
  onRequestClose,
}: AppAlertProps) {
  const {colors, getCard} = useTheme();
  const card = getCard('elevated');

  const accent =
    tone === 'danger'
      ? colors.error
      : tone === 'warning'
        ? colors.warning
        : colors.primary;

  const ordered = [...buttons].sort((a, b) => {
    const rank = (s?: AppAlertButton['style']) =>
      s === 'cancel' ? 0 : s === 'destructive' ? 2 : 1;
    return rank(a.style) - rank(b.style);
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onRequestClose}
      statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable
          style={[
            StyleSheet.absoluteFillObject,
            {backgroundColor: 'rgba(15, 23, 42, 0.55)'},
          ]}
          onPress={onRequestClose}
          accessibilityRole="button"
          accessibilityLabel="Dismiss"
        />
        <View
          style={[
            styles.dialog,
            {
              backgroundColor: card.background,
              borderColor: card.border,
              borderRadius: card.borderRadius,
              shadowColor: card.shadowColor,
              shadowOpacity: card.shadowOpacity,
              shadowRadius: card.shadowRadius,
              shadowOffset: {width: 0, height: card.shadowOffsetY},
              elevation: Math.max(card.elevation, 8),
            },
          ]}>
          <View style={[styles.accentBar, {backgroundColor: accent}]} />
          <View style={styles.body}>
            <Text style={[styles.title, {color: colors.textPrimary}]}>
              {title}
            </Text>
            {message ? (
              <Text style={[styles.message, {color: colors.textSecondary}]}>
                {message}
              </Text>
            ) : null}
            <View style={styles.actions}>
              {ordered.map((btn, index) => (
                <Button
                  key={`${btn.text}-${index}`}
                  label={btn.text}
                  variant={buttonVariant(btn.style)}
                  onPress={() => btn.onPress?.()}
                />
              ))}
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  dialog: {
    width: '100%',
    maxWidth: 360,
    borderWidth: 1,
    overflow: 'hidden',
    zIndex: 1,
  },
  accentBar: {
    height: 3,
    width: '100%',
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
  },
  actions: {
    marginTop: 18,
    gap: 8,
  },
});
