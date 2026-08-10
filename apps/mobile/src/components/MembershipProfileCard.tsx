import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import {Banner, Button, Card} from '@/components/ui';
import {useTheme} from '@/store/ThemeProvider';
import {useI18n} from '@/store/I18nProvider';
import type {MembershipVisual} from '@/utils/membership';

type Props = {
  displayName: string;
  email: string;
  visual: MembershipVisual;
  isPending?: boolean;
  guest?: boolean;
  onLogin?: () => void;
};

/** Profile card with membership-colored border and corner badge. */
export function MembershipProfileCard({
  displayName,
  email,
  visual,
  isPending,
  guest,
  onLogin,
}: Props) {
  const {colors, getCard} = useTheme();
  const {t} = useI18n();
  const card = getCard('default');

  return (
    <View style={styles.wrap}>
      <Card
        style={[
          styles.card,
          {
            borderColor: visual.borderColor,
            borderWidth: 2,
            paddingTop: 18,
            paddingBottom: 18,
          },
        ]}>
        {guest ? (
          <>
            <Text style={[styles.name, {color: colors.textPrimary}]}>
              {t(visual.labelKey)}
            </Text>
            <Text style={[styles.email, {color: colors.textSecondary}]}>
              {t('auth.guestBanner')}
            </Text>
            {onLogin ? (
              <View style={styles.loginWrap}>
                <Button
                  icon="log-in"
                  label={t('auth.login')}
                  onPress={onLogin}
                />
              </View>
            ) : null}
          </>
        ) : (
          <>
            <Text style={[styles.name, {color: colors.textPrimary}]}>
              {displayName}
            </Text>
            <Text style={[styles.email, {color: colors.textSecondary}]}>
              {email}
            </Text>
            <View style={styles.planRow}>
              <Text style={[styles.planLabel, {color: colors.textTertiary}]}>
                {t('settings.membership')}
              </Text>
              <Text style={[styles.planValue, {color: visual.borderColor}]}>
                {t(visual.labelKey)}
              </Text>
            </View>
            {isPending ? (
              <View style={styles.pendingWrap}>
                <Banner text={t('auth.pendingBanner')} tone="warning" />
              </View>
            ) : null}
          </>
        )}
      </Card>

      <View
        pointerEvents="none"
        style={[
          styles.badge,
          {
            borderColor: visual.borderColor,
            backgroundColor: card.background,
          },
        ]}>
        <View
          style={[styles.badgeInner, {backgroundColor: visual.badgeBg}]}>
          <Icon name={visual.icon as any} size={14} color={visual.borderColor} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
    marginTop: 6,
  },
  card: {
    justifyContent: 'center',
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
  },
  email: {
    marginTop: 4,
    fontSize: 14,
    lineHeight: 20,
  },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  planLabel: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  planValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  pendingWrap: {
    marginTop: 12,
  },
  loginWrap: {
    marginTop: 12,
  },
  badge: {
    position: 'absolute',
    top: -12,
    right: 16,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    elevation: 4,
  },
  badgeInner: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
