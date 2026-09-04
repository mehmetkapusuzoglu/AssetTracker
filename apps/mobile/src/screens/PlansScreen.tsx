import React, {useState} from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type StyleProp,
  type TextStyle,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import {useNavigation} from '@react-navigation/native';
import {Banner, Button, Card, Screen, Subtitle, Title} from '@/components/ui';
import {useAuth} from '@/store/AuthProvider';
import {useI18n} from '@/store/I18nProvider';
import {useTheme} from '@/store/ThemeProvider';
import {useAlert} from '@/store/AlertProvider';
import {requestPlanChange} from '@/services/auth-api';
import {
  MEMBERSHIP_PLAN_LIST,
  planIdFromRole,
  type MembershipPlanId,
} from '@/utils/membership';

/** Bold numeric tokens (limits, prices) inside otherwise regular copy. */
function EmphasizedText({
  children,
  style,
  emphasizeStyle,
}: {
  children: string;
  style?: StyleProp<TextStyle>;
  emphasizeStyle?: StyleProp<TextStyle>;
}) {
  const parts = children.split(/(\d+(?:[.,]\d+)?)/g);
  return (
    <Text style={style}>
      {parts.map((part, index) =>
        /^\d/.test(part) ? (
          <Text key={`${part}-${index}`} style={emphasizeStyle}>
            {part}
          </Text>
        ) : (
          part
        ),
      )}
    </Text>
  );
}

export function PlansScreen() {
  const navigation = useNavigation();
  const {profile, isApproved, getIdToken} = useAuth();
  const {t} = useI18n();
  const {colors} = useTheme();
  const {showAlert} = useAlert();
  const [loadingId, setLoadingId] = useState<MembershipPlanId | null>(null);
  const [message, setMessage] = useState('');
  const current = planIdFromRole(profile?.role);

  const onRequest = async (toPlan: MembershipPlanId) => {
    if (!isApproved) {
      showAlert({
        title: t('common.error'),
        message: t('auth.pendingBanner'),
        tone: 'warning',
      });
      return;
    }
    setLoadingId(toPlan);
    setMessage('');
    try {
      await getIdToken();
      const ok = await requestPlanChange({
        fromPlan: current,
        toPlan,
      });
      setMessage(ok ? t('plans.changeSuccess') : t('plans.changeError'));
    } catch {
      setMessage(t('plans.changeError'));
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <Screen>
      <SafeAreaView style={{flex: 1}} edges={['top']}>
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backBtn}
            hitSlop={12}>
            <Icon name="arrow-left" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <View style={{flex: 1}}>
            <Title>{t('plans.title')}</Title>
            <Subtitle>{t('plans.subtitle')}</Subtitle>
          </View>
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          {message ? (
            <Banner
              text={message}
              tone={message === t('plans.changeSuccess') ? 'info' : 'error'}
            />
          ) : null}

          {MEMBERSHIP_PLAN_LIST.map(plan => {
            const isCurrent = plan.id === current;
            return (
              <Card key={plan.id} style={styles.planCard}>
                <Text style={[styles.planName, {color: colors.textPrimary}]}>
                  {t(`plans.${plan.id}.name`)}
                </Text>
                {isCurrent ? (
                  <View
                    style={[
                      styles.currentBadge,
                      {backgroundColor: colors.primarySoft},
                    ]}>
                    <Text
                      style={[styles.currentBadgeText, {color: colors.primary}]}>
                      {t('plans.current')}
                    </Text>
                  </View>
                ) : null}
                <Text style={[styles.price, {color: colors.accent}]}>
                  <Text style={styles.priceAmount}>${plan.priceUsdMonth}</Text>
                  <Text style={styles.priceUnit}>{t('plans.perMonth')}</Text>
                </Text>
                <Text style={[styles.tagline, {color: colors.textSecondary}]}>
                  {t(`plans.${plan.id}.tagline`)}
                </Text>
                <View style={styles.features}>
                  {(
                    (plan.id === 'premium'
                      ? (['f1', 'f2', 'f3', 'f4'] as const)
                      : (['f1', 'f2', 'f3'] as const)
                    )
                  ).map(feature => (
                    <EmphasizedText
                      key={feature}
                      style={[styles.feature, {color: colors.textSecondary}]}
                      emphasizeStyle={[
                        styles.featureEmphasis,
                        {color: colors.textPrimary},
                      ]}>
                      {t(`plans.${plan.id}.${feature}`)}
                    </EmphasizedText>
                  ))}
                </View>
                {!isCurrent ? (
                  <View style={styles.actionWrap}>
                    <Button
                      label={t('plans.requestChange')}
                      variant="secondary"
                      loading={loadingId === plan.id}
                      onPress={() => onRequest(plan.id)}
                    />
                  </View>
                ) : null}
              </Card>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  backBtn: {paddingTop: 6},
  content: {padding: 20, paddingBottom: 40, gap: 12},
  planCard: {
    alignItems: 'center',
  },
  planName: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  currentBadge: {
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  currentBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  price: {
    marginTop: 12,
    textAlign: 'center',
  },
  priceAmount: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  priceUnit: {
    fontSize: 15,
    fontWeight: '600',
  },
  tagline: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    fontWeight: '500',
  },
  features: {
    marginTop: 14,
    gap: 8,
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  feature: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  featureEmphasis: {
    fontWeight: '800',
  },
  actionWrap: {
    marginTop: 14,
    alignSelf: 'stretch',
  },
});
