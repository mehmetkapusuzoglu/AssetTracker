import React, {useCallback, useEffect, useState} from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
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
import {canUseScheduledValuationReminder, membershipVisualFor} from '@/utils/membership';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {RootStackParamList} from '@/navigation/types';
import {LEGAL_URLS} from '@/config';
import {
  DEFAULT_VALUATION_REMINDER_PREFS,
  formatReminderTime,
  getValuationReminderPrefs,
  setValuationReminderPrefs,
  type ReminderFrequency,
  type ValuationReminderPrefs,
} from '@/services/valuation-reminder';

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
  const [remindersOpen, setRemindersOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [reminderPrefs, setReminderPrefs] = useState<ValuationReminderPrefs>(
    DEFAULT_VALUATION_REMINDER_PREFS,
  );
  const [reminderBusy, setReminderBusy] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [draftTime, setDraftTime] = useState<Date | null>(null);

  const canUseReminders = canUseScheduledValuationReminder(profile?.role, {
    isAdmin,
  });

  useEffect(() => {
    let cancelled = false;
    void getValuationReminderPrefs().then(prefs => {
      if (!cancelled) setReminderPrefs(prefs);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (canUseReminders) return;
    let cancelled = false;
    void (async () => {
      const prefs = await getValuationReminderPrefs();
      if (!prefs.enabled || cancelled) return;
      const next = await setValuationReminderPrefs({enabled: false});
      if (!cancelled) setReminderPrefs(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [canUseReminders]);

  const persistReminderPrefs = useCallback(
    async (partial: Partial<ValuationReminderPrefs>) => {
      if (!canUseReminders) {
        showToast(t('settings.remindersPremiumOnly'), 'error');
        return;
      }
      setReminderBusy(true);
      try {
        const next = await setValuationReminderPrefs(partial);
        setReminderPrefs(next);
        if (partial.enabled === true && !next.enabled) {
          showToast(t('settings.remindersPermissionDenied'), 'error');
          return;
        }
        showToast(t('settings.remindersSaved'), 'success');
      } catch {
        showToast(t('settings.remindersPermissionDenied'), 'error');
      } finally {
        setReminderBusy(false);
      }
    },
    [canUseReminders, showToast, t],
  );

  const onToggleReminders = useCallback(
    (enabled: boolean) => {
      void persistReminderPrefs({enabled});
    },
    [persistReminderPrefs],
  );

  const openTimePicker = useCallback(() => {
    const date = new Date();
    date.setHours(reminderPrefs.hour, reminderPrefs.minute, 0, 0);
    setDraftTime(date);
    setShowTimePicker(true);
  }, [reminderPrefs.hour, reminderPrefs.minute]);

  const onTimeChange = useCallback(
    (event: DateTimePickerEvent, date?: Date) => {
      if (Platform.OS === 'android') {
        setShowTimePicker(false);
        if (event.type === 'dismissed' || !date) {
          return;
        }
        void persistReminderPrefs({
          hour: date.getHours(),
          minute: date.getMinutes(),
        });
        return;
      }
      if (date) {
        setDraftTime(date);
      }
    },
    [persistReminderPrefs],
  );

  const confirmIosTime = useCallback(() => {
    if (draftTime) {
      void persistReminderPrefs({
        hour: draftTime.getHours(),
        minute: draftTime.getMinutes(),
      });
    }
    setShowTimePicker(false);
    setDraftTime(null);
  }, [draftTime, persistReminderPrefs]);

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

        <Card>
          <Pressable
            onPress={() => setRemindersOpen(open => !open)}
            accessibilityRole="button"
            accessibilityState={{expanded: remindersOpen}}
            style={styles.sectionHeader}>
            <View style={styles.sectionHeaderText}>
              <Text
                style={[styles.sectionLabel, {color: colors.textSecondary}]}>
                {t('settings.reminders')}
              </Text>
              {!remindersOpen ? (
                <Text
                  numberOfLines={1}
                  style={[styles.sectionSummary, {color: colors.textTertiary}]}>
                  {!canUseReminders
                    ? t('plans.premium.name')
                    : reminderPrefs.enabled
                      ? `${t(
                          reminderPrefs.frequency === 'weekly'
                            ? 'settings.remindersWeekly'
                            : 'settings.remindersDaily',
                        )} · ${formatReminderTime(
                          reminderPrefs.hour,
                          reminderPrefs.minute,
                        )}${
                          reminderPrefs.frequency === 'weekly'
                            ? ` · ${t(`settings.weekday.${reminderPrefs.weekday}`)}`
                            : ''
                        }`
                      : t('settings.remindersOff')}
                </Text>
              ) : null}
            </View>
            <Icon
              name={remindersOpen ? 'chevron-up' : 'chevron-down'}
              size={18}
              color={colors.textTertiary}
            />
          </Pressable>

          {remindersOpen ? (
            <View style={styles.sectionBody}>
              {!canUseReminders ? (
                <>
                  <Text style={[styles.hint, {color: colors.textTertiary}]}>
                    {t('settings.remindersPremiumOnly')}
                  </Text>
                  <Button
                    label={t('settings.remindersPremiumCta')}
                    onPress={() => navigation.navigate('Plans')}
                  />
                </>
              ) : (
                <>
                  <Text style={[styles.hint, {color: colors.textTertiary}]}>
                    {t('settings.remindersHint')}
                  </Text>

                  <View style={styles.switchRow}>
                    <Text
                      style={[styles.switchLabel, {color: colors.textPrimary}]}>
                      {t('settings.remindersEnabled')}
                    </Text>
                    <Switch
                      value={reminderPrefs.enabled}
                      onValueChange={onToggleReminders}
                      disabled={reminderBusy}
                      trackColor={{
                        false: colors.border,
                        true: colors.primarySoft,
                      }}
                      thumbColor={
                        reminderPrefs.enabled
                          ? colors.primary
                          : colors.textTertiary
                      }
                    />
                  </View>

                  {reminderPrefs.enabled ? (
                    <>
                      <View
                        style={[
                          styles.divider,
                          {backgroundColor: colors.border},
                        ]}
                      />

                      <Text
                        style={[styles.label, {color: colors.textSecondary}]}>
                        {t('settings.remindersFrequency')}
                      </Text>
                      <SegmentedControl<ReminderFrequency>
                        options={['daily', 'weekly']}
                        value={reminderPrefs.frequency}
                        onChange={frequency => {
                          void persistReminderPrefs({frequency});
                        }}
                        labelFor={v =>
                          t(
                            v === 'weekly'
                              ? 'settings.remindersWeekly'
                              : 'settings.remindersDaily',
                          )
                        }
                      />

                      {reminderPrefs.frequency === 'weekly' ? (
                        <>
                          <View
                            style={[
                              styles.divider,
                              {backgroundColor: colors.border},
                            ]}
                          />
                          <Text
                            style={[
                              styles.label,
                              {color: colors.textSecondary},
                            ]}>
                            {t('settings.remindersWeekday')}
                          </Text>
                          <View style={styles.weekdayRow}>
                            {[0, 1, 2, 3, 4, 5, 6].map(day => {
                              const active = reminderPrefs.weekday === day;
                              return (
                                <TouchableOpacity
                                  key={day}
                                  accessibilityRole="button"
                                  accessibilityState={{selected: active}}
                                  disabled={reminderBusy}
                                  onPress={() => {
                                    void persistReminderPrefs({weekday: day});
                                  }}
                                  style={[
                                    styles.weekdayChip,
                                    {
                                      borderColor: active
                                        ? colors.primary
                                        : colors.border,
                                      backgroundColor: active
                                        ? colors.primary
                                        : colors.surface,
                                    },
                                  ]}>
                                  <Text
                                    style={[
                                      styles.weekdayChipLabel,
                                      {
                                        color: active
                                          ? '#fff'
                                          : colors.textSecondary,
                                      },
                                    ]}>
                                    {t(`settings.weekday.${day}`)}
                                  </Text>
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        </>
                      ) : null}

                      <View
                        style={[
                          styles.divider,
                          {backgroundColor: colors.border},
                        ]}
                      />

                      <Text
                        style={[styles.label, {color: colors.textSecondary}]}>
                        {t('settings.remindersTime')}
                      </Text>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t('settings.remindersTime')}
                        disabled={reminderBusy}
                        onPress={openTimePicker}
                        style={[
                          styles.timeButton,
                          {
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                          },
                        ]}>
                        <Icon name="clock" size={16} color={colors.primary} />
                        <Text
                          style={[
                            styles.timeButtonText,
                            {color: colors.textPrimary},
                          ]}>
                          {formatReminderTime(
                            reminderPrefs.hour,
                            reminderPrefs.minute,
                          )}
                        </Text>
                      </Pressable>

                      {showTimePicker ? (
                        <DateTimePicker
                          value={
                            draftTime ??
                            (() => {
                              const d = new Date();
                              d.setHours(
                                reminderPrefs.hour,
                                reminderPrefs.minute,
                                0,
                                0,
                              );
                              return d;
                            })()
                          }
                          mode="time"
                          is24Hour
                          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                          onChange={onTimeChange}
                        />
                      ) : null}
                      {Platform.OS === 'ios' && showTimePicker ? (
                        <View style={styles.timeActions}>
                          <Button
                            label={t('portfolio.cancel')}
                            variant="secondary"
                            style={{flex: 1}}
                            onPress={() => {
                              setShowTimePicker(false);
                              setDraftTime(null);
                            }}
                          />
                          <Button
                            label={t('settings.remindersTimeConfirm')}
                            style={{flex: 1}}
                            onPress={confirmIosTime}
                          />
                        </View>
                      ) : null}
                    </>
                  ) : null}
                </>
              )}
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
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 44,
  },
  switchLabel: {flex: 1, fontSize: 15, fontWeight: '600'},
  weekdayRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  weekdayChip: {
    minWidth: 40,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  weekdayChipLabel: {fontSize: 12, fontWeight: '600'},
  timeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  timeButtonText: {fontSize: 18, fontWeight: '700', letterSpacing: 0.5},
  timeActions: {flexDirection: 'row', gap: 8, marginTop: 8},
});
