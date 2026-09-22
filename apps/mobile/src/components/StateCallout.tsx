import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import {useTheme} from '@/store/ThemeProvider';
import {quietLabel, typography} from '@/theme';

type Tone = 'info' | 'warning' | 'neutral';

type Props = {
  icon: string;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: Tone;
};

/** Designed empty / limit / guest callout: short copy + optional CTA. */
export function StateCallout({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  tone = 'neutral',
}: Props) {
  const {colors} = useTheme();
  const accent =
    tone === 'warning'
      ? colors.warning
      : tone === 'info'
        ? colors.primary
        : colors.textSecondary;
  const wash =
    tone === 'warning'
      ? 'rgba(245,158,11,0.12)'
      : tone === 'info'
        ? colors.primarySoft
        : colors.card;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: wash,
          borderColor:
            tone === 'neutral' ? colors.cardBorder : `${accent}44`,
        },
      ]}>
      <View style={[styles.iconWrap, {backgroundColor: `${accent}22`}]}>
        <Icon name={icon} size={18} color={accent} />
      </View>
      <View style={styles.copy}>
        <Text style={[typography.metric, styles.title, {color: colors.textPrimary}]}>
          {title}
        </Text>
        <Text style={[quietLabel, styles.body, {color: colors.textSecondary}]}>
          {description}
        </Text>
        {actionLabel && onAction ? (
          <Pressable
            onPress={onAction}
            accessibilityRole="button"
            accessibilityLabel={actionLabel}
            style={[styles.cta, {backgroundColor: colors.primary}]}>
            <Text style={styles.ctaLabel}>{actionLabel}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  copy: {
    flex: 1,
    gap: 6,
  },
  title: {
    fontSize: 15,
    lineHeight: 20,
  },
  body: {
    fontSize: 12,
    lineHeight: 17,
    letterSpacing: 0.1,
  },
  cta: {
    alignSelf: 'flex-start',
    marginTop: 4,
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaLabel: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
});
