import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import {useTheme} from '@/store/ThemeProvider';
import {bodyText, typography} from '@/theme';
import {ScreenBackground} from '@/components/ScreenBackground';
import {ContentWidth} from '@/components/ContentWidth';

export function Screen({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.screen, style]}>
      <ScreenBackground />
      <ContentWidth>{children}</ContentWidth>
    </View>
  );
}

export function Title({children}: {children: React.ReactNode}) {
  const {colors} = useTheme();
  return (
    <Text style={[typography.title, {color: colors.textPrimary}]}>
      {children}
    </Text>
  );
}

export function Subtitle({children}: {children: React.ReactNode}) {
  const {colors} = useTheme();
  return (
    <Text style={[bodyText, styles.subtitle, {color: colors.textSecondary}]}>
      {children}
    </Text>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  icon,
  style,
}: {
  label: string;
  onPress: () => void;
  /** `accent` = brand gold (pricing highlights etc.). */
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'accent';
  disabled?: boolean;
  loading?: boolean;
  icon?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const {colors} = useTheme();
  const bg =
    variant === 'primary'
      ? colors.primary
      : variant === 'danger'
        ? colors.error
        : variant === 'accent'
          ? colors.accent
          : variant === 'secondary'
            ? colors.primarySoft
            : 'transparent';
  const fg =
    variant === 'primary' || variant === 'danger'
      ? '#fff'
      : variant === 'accent'
        ? colors.gold[900]
        : variant === 'secondary'
          ? colors.primary
          : colors.textPrimary;

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        styles.button,
        {
          backgroundColor: bg,
          borderColor:
            variant === 'accent' ? `${colors.accent}88` : colors.border,
          opacity: disabled || loading ? 0.55 : 1,
        },
        variant === 'ghost' && styles.buttonGhost,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.buttonContent}>
          {icon ? <Icon name={icon as any} size={18} color={fg} /> : null}
          <Text
            numberOfLines={1}
            style={[styles.buttonText, {color: fg}]}>
            {label}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

/** Compact icon + label action for toolbars (portfolio refresh/sync/import/export). */
export function IconActionButton({
  icon,
  label,
  onPress,
  variant = 'ghost',
  disabled,
  loading,
  accessibilityLabel,
}: {
  icon: string;
  label: string;
  onPress: () => void;
  /** `accent` = brand gold (pricing highlights etc.). */
  variant?: 'secondary' | 'ghost' | 'accent';
  disabled?: boolean;
  loading?: boolean;
  accessibilityLabel?: string;
}) {
  const {colors, theme} = useTheme();
  const palette =
    variant === 'accent'
      ? {
          bg: colors.accentSoft,
          fg: theme === 'light' ? colors.gold[700] : colors.accent,
          border: `${colors.accent}55`,
        }
      : variant === 'secondary'
        ? {
            bg: colors.primarySoft,
            fg: colors.primary,
            border: colors.primarySoft,
          }
        : {
            bg: colors.card,
            fg: colors.textPrimary,
            border: colors.border,
          };

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      style={[
        styles.iconAction,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
          opacity: disabled || loading ? 0.55 : 1,
        },
      ]}>
      {loading ? (
        <ActivityIndicator color={palette.fg} size="small" />
      ) : (
        <Icon name={icon} size={20} color={palette.fg} />
      )}
      <Text
        style={[styles.iconActionLabel, {color: palette.fg}]}
        numberOfLines={1}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

export function Input(
  props: TextInputProps & {label?: string; error?: string},
) {
  const {colors} = useTheme();
  const {label, error, style, ...rest} = props;
  return (
    <View style={styles.inputWrap}>
      {label ? (
        <Text style={[styles.inputLabel, {color: colors.textSecondary}]}>
          {label}
        </Text>
      ) : null}
      <TextInput
        placeholderTextColor={colors.textTertiary}
        style={[
          styles.input,
          {
            color: colors.textPrimary,
            borderColor: error ? colors.error : colors.border,
            backgroundColor: colors.surface,
          },
          style,
        ]}
        {...rest}
      />
      {error ? (
        <Text style={[styles.inputError, {color: colors.error}]}>{error}</Text>
      ) : null}
    </View>
  );
}

export function Card({
  children,
  variant = 'default',
  style,
}: {
  children: React.ReactNode;
  variant?: 'default' | 'elevated' | 'hero' | 'glass';
  style?: StyleProp<ViewStyle>;
}) {
  const {getCard} = useTheme();
  const card = getCard(variant);
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: card.background,
          borderColor: card.border,
          borderRadius: card.borderRadius,
          padding: card.padding,
          shadowColor: card.shadowColor,
          shadowOpacity: card.shadowOpacity,
          shadowRadius: card.shadowRadius,
          shadowOffset: {width: 0, height: card.shadowOffsetY},
          elevation: card.elevation,
        },
        style,
      ]}>
      {children}
    </View>
  );
}

export function Banner({
  text,
  tone = 'info',
}: {
  text: string;
  tone?: 'info' | 'warning' | 'error';
}) {
  const {colors} = useTheme();
  const bg =
    tone === 'error'
      ? 'rgba(239,68,68,0.12)'
      : tone === 'warning'
        ? 'rgba(245,158,11,0.14)'
        : colors.primarySoft;
  const fg =
    tone === 'error'
      ? colors.error
      : tone === 'warning'
        ? colors.warning
        : colors.primary;
  return (
    <View style={[styles.banner, {backgroundColor: bg}]}>
      <Text style={[styles.bannerText, {color: fg}]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, overflow: 'hidden'},
  subtitle: {marginTop: 4},
  button: {
    minHeight: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    maxWidth: '100%',
  },
  buttonGhost: {borderWidth: 1},
  buttonText: {fontSize: 15, fontWeight: '600', flexShrink: 1},
  iconAction: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minHeight: 48,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 2,
    gap: 2,
  },
  iconActionLabel: {
    ...typography.caption,
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: 0,
  },
  inputWrap: {marginBottom: 12},
  inputLabel: {...typography.caption, marginBottom: 6},
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  inputError: {...typography.caption, marginTop: 4},
  card: {
    borderWidth: 1,
  },
  banner: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  bannerText: {...bodyText, fontSize: 13, lineHeight: 18},
});
