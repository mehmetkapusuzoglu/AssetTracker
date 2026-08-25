import React, {useState} from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import {Button, Card, Screen} from '@/components/ui';
import {ContactModal} from '@/components/ContactModal';
import {MembershipProfileCard} from '@/components/MembershipProfileCard';
import {useAuth} from '@/store/AuthProvider';
import {usePortfolio} from '@/store/PortfolioProvider';
import {useAlert} from '@/store/AlertProvider';
import {useToast} from '@/store/ToastProvider';
import {useI18n} from '@/store/I18nProvider';
import {useTheme} from '@/store/ThemeProvider';
import {DISPLAY_CURRENCIES, useCurrency} from '@/store/CurrencyProvider';
import type {DisplayCurrency, Language, ThemePreference} from '@/types';
import {membershipVisualFor} from '@/utils/membership';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {RootStackParamList} from '@/navigation/types';
import {LEGAL_URLS} from '@/config';

function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  labelFor,
}: {
  options: T[];
  value: T;
  onChange: (v: T) => void;
  labelFor: (v: T) => string;
}) {
  const {colors} = useTheme();
  return (
    <View
      style={[
        styles.segmentTrack,
        {backgroundColor: colors.surface, borderColor: colors.border},
      ]}>
      {options.map(opt => {
        const active = opt === value;
        return (
          <TouchableOpacity
            key={opt}
            accessibilityRole="button"
            accessibilityState={{selected: active}}
            onPress={() => onChange(opt)}
            style={[
              styles.segment,
              active && {
                backgroundColor: colors.primary,
                borderColor: colors.primary,
              },
            ]}>
            <Text
              numberOfLines={1}
              style={[
                styles.segmentLabel,
                {color: active ? '#fff' : colors.textSecondary},
                active && styles.segmentLabelActive,
              ]}>
              {labelFor(opt)}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export function SettingsScreen() {
  const {user, profile, signOut, deleteAccount, isPending, isAdmin} = useAuth();
  const {clearLocalData} = usePortfolio();
  const {t, language, setLanguage} = useI18n();
  const {preference, setTheme, colors} = useTheme();
  const {currency, setCurrency} = useCurrency();
  const {showAlert} = useAlert();
  const {show: showToast} = useToast();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [contactOpen, setContactOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const membershipVisual = membershipVisualFor({
    role: profile?.role,
    status: profile?.status,
    isGuest: !user,
  });

  const onDeleteAccount = async () => {
    const confirmLabel = t('auth.deleteAccountConfirm');
    const pressed = await showAlert({
      title: t('auth.deleteAccountTitle'),
      message: t('auth.deleteAccountMessage'),
      tone: 'warning',
      buttons: [
        {text: t('portfolio.cancel'), style: 'cancel'},
        {text: confirmLabel, style: 'destructive'},
      ],
    });
    if (pressed !== confirmLabel) return;

    setDeleting(true);
    try {
      await deleteAccount();
      await clearLocalData();
      showToast(t('auth.deleteAccountSuccess'), 'success');
    } catch {
      showToast(t('auth.deleteAccountError'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const openLegalUrl = async (url: string) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (!supported) {
        showToast(t('settings.openLinkError'), 'error');
        return;
      }
      await Linking.openURL(url);
    } catch {
      showToast(t('settings.openLinkError'), 'error');
    }
  };

  const legalLinks: Array<{
    key: keyof typeof LEGAL_URLS;
    labelKey: string;
    icon: string;
  }> = [
    {key: 'privacy', labelKey: 'settings.privacyPolicy', icon: 'shield'},
    {key: 'terms', labelKey: 'settings.termsOfUse', icon: 'file-text'},
    {key: 'kvkk', labelKey: 'settings.kvkk', icon: 'info'},
  ];

  return (
    <Screen>
      <SafeAreaView style={{flex: 1}} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content}>
        {user ? (
          <MembershipProfileCard
            displayName={profile?.displayName || user.email || ''}
            email={user.email || ''}
            visual={membershipVisual}
            isPending={isPending}
          />
        ) : (
          <MembershipProfileCard
            displayName=""
            email=""
            visual={membershipVisual}
            guest
            onLogin={() => navigation.navigate('Auth', {screen: 'Login'})}
          />
        )}

        <Card>
          <Pressable
            onPress={() => setAppearanceOpen(open => !open)}
            accessibilityRole="button"
            accessibilityState={{expanded: appearanceOpen}}
            style={styles.sectionHeader}>
            <View style={styles.sectionHeaderText}>
              <Text
                style={[styles.sectionLabel, {color: colors.textSecondary}]}>
                {t('settings.appearance')}
              </Text>
              {!appearanceOpen ? (
                <Text
                  numberOfLines={1}
                  style={[styles.sectionSummary, {color: colors.textTertiary}]}>
                  {t(`settings.${preference}`)} · {t(`settings.lang.${language}`)}{' '}
                  · {currency}
                </Text>
              ) : null}
            </View>
            <Icon
              name={appearanceOpen ? 'chevron-up' : 'chevron-down'}
              size={18}
              color={colors.textTertiary}
            />
          </Pressable>

          {appearanceOpen ? (
            <View style={styles.sectionBody}>
              <Text style={[styles.label, {color: colors.textSecondary}]}>
                {t('settings.theme')}
              </Text>
              <SegmentedControl<ThemePreference>
                options={['light', 'dark', 'navy']}
                value={preference}
                onChange={setTheme}
                labelFor={v => t(`settings.${v}`)}
              />

              <View
                style={[styles.divider, {backgroundColor: colors.border}]}
              />

              <Text style={[styles.label, {color: colors.textSecondary}]}>
                {t('settings.language')}
              </Text>
              <SegmentedControl<Language>
                options={['tr', 'en']}
                value={language}
                onChange={setLanguage}
                labelFor={v => t(`settings.lang.${v}`)}
              />

              <View
                style={[styles.divider, {backgroundColor: colors.border}]}
              />

              <Text style={[styles.label, {color: colors.textSecondary}]}>
                {t('settings.currency')}
              </Text>
              <Text style={[styles.hint, {color: colors.textTertiary}]}>
                {t('settings.currencyHint')}
              </Text>
              <SegmentedControl<DisplayCurrency>
                options={[...DISPLAY_CURRENCIES]}
                value={currency}
                onChange={setCurrency}
                labelFor={v => v}
              />
            </View>
          ) : null}
        </Card>

        {isAdmin ? (
          <View style={{gap: 10}}>
            <Pressable
              onPress={() => navigation.navigate('AdminUsers')}
              accessibilityRole="button"
              accessibilityLabel={t('nav.users')}
              style={[
                styles.adminRow,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.cardBorder,
                },
              ]}>
              <View
                style={[
                  styles.adminIcon,
                  {backgroundColor: colors.primarySoft},
                ]}>
                <Icon name="users" size={18} color={colors.primary} />
              </View>
              <View style={{flex: 1}}>
                <Text style={[styles.adminTitle, {color: colors.textPrimary}]}>
                  {t('nav.users')}
                </Text>
                <Text style={[styles.adminSub, {color: colors.textSecondary}]}>
                  {t('admin.usersSubtitle')}
                </Text>
              </View>
              <Icon name="chevron-right" size={18} color={colors.textTertiary} />
            </Pressable>
            <Pressable
              onPress={() => navigation.navigate('AdminAppOpens')}
              accessibilityRole="button"
              accessibilityLabel={t('admin.appOpensTitle')}
              style={[
                styles.adminRow,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.cardBorder,
                },
              ]}>
              <View
                style={[
                  styles.adminIcon,
                  {backgroundColor: colors.primarySoft},
                ]}>
                <Icon name="activity" size={18} color={colors.primary} />
              </View>
              <View style={{flex: 1}}>
                <Text style={[styles.adminTitle, {color: colors.textPrimary}]}>
                  {t('admin.appOpensTitle')}
                </Text>
                <Text style={[styles.adminSub, {color: colors.textSecondary}]}>
                  {t('admin.appOpensSubtitle')}
                </Text>
              </View>
              <Icon name="chevron-right" size={18} color={colors.textTertiary} />
            </Pressable>
          </View>
        ) : null}

        <View style={styles.actionRow}>
          <Button
            icon="award"
            label={t('nav.plans')}
            variant="secondary"
            style={styles.actionHalf}
            onPress={() => navigation.navigate('Plans')}
          />
          <Button
            icon="mail"
            label={t('nav.contact')}
            variant="secondary"
            style={styles.actionHalf}
            onPress={() => setContactOpen(true)}
          />
        </View>

        <Card>
          <Text style={[styles.sectionLabel, {color: colors.textSecondary}]}>
            {t('settings.legal')}
          </Text>
          <View style={styles.legalList}>
            {legalLinks.map((item, index) => (
              <Pressable
                key={item.key}
                onPress={() => openLegalUrl(LEGAL_URLS[item.key])}
                accessibilityRole="link"
                accessibilityLabel={t(item.labelKey)}
                style={[
                  styles.legalRow,
                  index > 0 && {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: colors.border,
                  },
                ]}>
                <View
                  style={[
                    styles.adminIcon,
                    {backgroundColor: colors.primarySoft},
                  ]}>
                  <Icon name={item.icon as any} size={18} color={colors.primary} />
                </View>
                <Text style={[styles.adminTitle, {color: colors.textPrimary, flex: 1}]}>
                  {t(item.labelKey)}
                </Text>
                <Icon name="external-link" size={16} color={colors.textTertiary} />
              </Pressable>
            ))}
          </View>
        </Card>

        {user ? (
          <View style={{gap: 10}}>
            <Button
              icon="log-out"
              label={t('auth.logout')}
              variant="secondary"
              onPress={() => signOut()}
              disabled={deleting}
            />
            <Button
              icon="trash-2"
              label={t('auth.deleteAccount')}
              variant="danger"
              loading={deleting}
              onPress={onDeleteAccount}
            />
          </View>
        ) : null}
      </ScrollView>
      </SafeAreaView>

      <ContactModal
        visible={contactOpen}
        onClose={() => setContactOpen(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {padding: 20, paddingBottom: 40, gap: 12},
  actionRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
    width: '100%',
  },
  actionHalf: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    paddingHorizontal: 10,
  },
  adminRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  adminIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adminTitle: {fontSize: 15, fontWeight: '700'},
  adminSub: {fontSize: 12, marginTop: 2, lineHeight: 16},
  legalList: {marginTop: 10},
  legalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 52,
    paddingVertical: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionHeaderText: {flex: 1, gap: 4},
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  sectionSummary: {fontSize: 13, lineHeight: 18},
  sectionBody: {marginTop: 14},
  label: {fontSize: 13, marginBottom: 8, fontWeight: '600'},
  hint: {fontSize: 12, lineHeight: 16, marginBottom: 10},
  divider: {height: StyleSheet.hairlineWidth, marginVertical: 16},
  segmentTrack: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 12,
    padding: 3,
    gap: 3,
  },
  segment: {
    flex: 1,
    minHeight: 36,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  segmentLabel: {fontSize: 13, fontWeight: '500'},
  segmentLabelActive: {fontWeight: '700'},
});
