import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import {useNavigation} from '@react-navigation/native';
import {Banner, Button, Card, Screen} from '@/components/ui';
import {ThemeCalendarField} from '@/components/ThemeCalendarField';
import {useAuth} from '@/store/AuthProvider';
import {useI18n} from '@/store/I18nProvider';
import {useTheme} from '@/store/ThemeProvider';
import {
  fetchAdminAppOpens,
  type DailyAppOpenRow,
} from '@/services/admin-api';
import {localCalendarDateKey} from '@/types';

function shiftDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return localCalendarDateKey(dt);
}

export function AdminAppOpensScreen() {
  const navigation = useNavigation();
  const {isAdmin, loading: authLoading} = useAuth();
  const {t} = useI18n();
  const {colors} = useTheme();
  const today = useMemo(() => localCalendarDateKey(), []);
  const [from, setFrom] = useState(() => shiftDateKey(today, -6));
  const [to, setTo] = useState(today);
  const [opens, setOpens] = useState<DailyAppOpenRow[]>([]);
  const [totalOpens, setTotalOpens] = useState(0);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!isAdmin) {
      navigation.goBack();
    }
  }, [authLoading, isAdmin, navigation]);

  const loadOpens = useCallback(async () => {
    setFetching(true);
    setError('');
    try {
      const data = await fetchAdminAppOpens({from, to});
      setOpens(data.opens);
      setTotalOpens(data.totalOpens);
    } catch {
      setError(t('admin.appOpensLoadError'));
      setOpens([]);
      setTotalOpens(0);
    } finally {
      setFetching(false);
    }
  }, [from, to, t]);

  useEffect(() => {
    if (!authLoading && isAdmin) {
      void loadOpens();
    }
  }, [authLoading, isAdmin, loadOpens]);

  const identityLabel = (row: DailyAppOpenRow) => {
    if (row.identityType === 'user') {
      const name = row.displayName?.trim();
      const email = row.email?.trim();
      if (name && email) return `${name} · ${email}`;
      return name || email || row.uid || '—';
    }
    return row.ipAddress || '—';
  };

  if (authLoading || !isAdmin) {
    return (
      <Screen style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </Screen>
    );
  }

  return (
    <Screen>
      <SafeAreaView style={{flex: 1}} edges={['top']}>
        <View style={styles.topBar}>
          <Pressable
            onPress={() => navigation.goBack()}
            accessibilityRole="button"
            hitSlop={8}
            style={styles.backBtn}>
            <Icon name="arrow-left" size={22} color={colors.textPrimary} />
          </Pressable>
          <View style={{flex: 1}}>
            <Text style={[styles.title, {color: colors.textPrimary}]}>
              {t('admin.appOpensTitle')}
            </Text>
            <Text style={[styles.subtitle, {color: colors.textSecondary}]}>
              {t('admin.appOpensSubtitle')}
            </Text>
          </View>
        </View>

        <FlatList
          data={opens}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.content}
          ListHeaderComponent={
            <View style={styles.headerBlock}>
              <Card>
                <ThemeCalendarField
                  label={t('admin.appOpensFrom')}
                  value={from}
                  onChange={setFrom}
                  maximumDate={new Date(to + 'T12:00:00')}
                />
                <View style={{height: 12}} />
                <ThemeCalendarField
                  label={t('admin.appOpensTo')}
                  value={to}
                  onChange={setTo}
                  minimumDate={new Date(from + 'T12:00:00')}
                  maximumDate={new Date(today + 'T12:00:00')}
                />
                <View style={styles.filterActions}>
                  <Button
                    label={t('admin.appOpensApply')}
                    onPress={() => void loadOpens()}
                    loading={fetching}
                    style={{flex: 1}}
                  />
                  <Button
                    label={t('admin.refresh')}
                    variant="secondary"
                    onPress={() => void loadOpens()}
                    disabled={fetching}
                    style={{flex: 1}}
                  />
                </View>
                <Text style={[styles.total, {color: colors.textSecondary}]}>
                  {t('admin.appOpensTotal')}:{' '}
                  <Text style={{color: colors.textPrimary, fontWeight: '700'}}>
                    {totalOpens}
                  </Text>
                </Text>
              </Card>
              {error ? <Banner text={error} tone="error" /> : null}
            </View>
          }
          ListEmptyComponent={
            fetching ? (
              <ActivityIndicator
                color={colors.primary}
                style={{marginTop: 24}}
              />
            ) : (
              <Text
                style={{
                  textAlign: 'center',
                  color: colors.textSecondary,
                  marginTop: 24,
                }}>
                {t('admin.appOpensEmpty')}
              </Text>
            )
          }
          renderItem={({item}) => (
            <Card style={styles.rowCard}>
              <View style={styles.rowTop}>
                <Text
                  style={[styles.identity, {color: colors.textPrimary}]}
                  numberOfLines={2}>
                  {identityLabel(item)}
                </Text>
                <Text style={[styles.count, {color: colors.primary}]}>
                  {item.openCount}
                </Text>
              </View>
              <Text style={[styles.meta, {color: colors.textSecondary}]}>
                {item.identityType === 'user'
                  ? t('admin.appOpensUser')
                  : t('admin.appOpensGuest')}{' '}
                · {item.date}
                {item.platform ? ` · ${item.platform}` : ''}
              </Text>
            </Card>
          )}
        />
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  backBtn: {padding: 4},
  title: {fontSize: 18, fontWeight: '700'},
  subtitle: {fontSize: 13, marginTop: 2},
  content: {padding: 16, paddingBottom: 40, gap: 10},
  headerBlock: {gap: 12, marginBottom: 4},
  filterActions: {flexDirection: 'row', gap: 10, marginTop: 14},
  total: {marginTop: 12, fontSize: 13},
  rowCard: {marginBottom: 2},
  rowTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  identity: {flex: 1, fontSize: 15, fontWeight: '600'},
  count: {fontSize: 20, fontWeight: '800', fontVariant: ['tabular-nums']},
  meta: {marginTop: 6, fontSize: 12},
});
