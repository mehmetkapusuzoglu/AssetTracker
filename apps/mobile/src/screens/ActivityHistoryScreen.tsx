import React, {useMemo, useState} from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import {useNavigation} from '@react-navigation/native';
import {Banner, Card, Screen, Subtitle, Title} from '@/components/ui';
import {usePortfolio} from '@/store/PortfolioProvider';
import {useI18n} from '@/store/I18nProvider';
import {useTheme} from '@/store/ThemeProvider';
import {getChipColors} from '@/theme';
import {mergeActivityTimeline} from '@/utils/activity';
import {formatCurrency} from '@/utils/pnl';
import {getTypeMeta} from '@/types';
import type {ActivityKind} from '@/types';

const FILTERS: Array<ActivityKind | 'all'> = [
  'all',
  'buy',
  'add',
  'edit',
  'delete',
  'import',
  'sync',
];

type Props = {
  /** When true (tab), omit Screen/back chrome — parent supplies chrome. */
  embedded?: boolean;
};

export function ActivityHistoryScreen({embedded = false}: Props) {
  const navigation = useNavigation();
  const {assets, activityLog, formatDisplay} = usePortfolio();
  const {t} = useI18n();
  const {colors} = useTheme();
  const [filter, setFilter] = useState<ActivityKind | 'all'>('all');

  const events = useMemo(() => {
    const all = mergeActivityTimeline(assets, activityLog);
    if (filter === 'all') return all;
    return all.filter(e => e.kind === filter);
  }, [assets, activityLog, filter]);

  const body = (
    <>
      {!embedded ? (
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backBtn}>
            <Icon name="arrow-left" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <View style={{flex: 1}}>
            <Title>{t('history.title')}</Title>
            <Subtitle>{t('history.subtitle')}</Subtitle>
          </View>
        </View>
      ) : null}

      <View style={styles.filters}>
        {FILTERS.map(item => {
          const active = filter === item;
          const chip = getChipColors(colors, active);
          return (
            <TouchableOpacity
              key={item}
              onPress={() => setFilter(item)}
              style={[
                styles.chip,
                {
                  backgroundColor: chip.backgroundColor,
                  borderColor: chip.borderColor,
                },
              ]}>
              <Text
                style={{
                  color: chip.color,
                  fontSize: 12,
                  fontWeight: '600',
                }}>
                {t(`history.kind.${item}`)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {events.length === 0 ? (
        <View style={{padding: 20}}>
          <Banner text={t('history.empty')} tone="info" />
        </View>
      ) : (
        <FlatList
          data={events}
          keyExtractor={item => item.id}
          contentContainerStyle={{padding: 20, paddingBottom: 40, gap: 10}}
          renderItem={({item}) => {
            const meta = getTypeMeta(item.type);
            return (
              <Card>
                <View style={styles.row}>
                  <View
                    style={[styles.dot, {backgroundColor: meta.color}]}
                  />
                  <View style={{flex: 1}}>
                    <Text
                      style={{
                        color: colors.textPrimary,
                        fontWeight: '700',
                      }}>
                      {t(`history.kind.${item.kind}`)} · {item.symbol}
                    </Text>
                    <Text
                      style={{
                        color: colors.textSecondary,
                        marginTop: 2,
                        fontSize: 13,
                      }}>
                      {item.name}
                    </Text>
                    <Text
                      style={{
                        color: colors.textSecondary,
                        marginTop: 4,
                        fontSize: 12,
                      }}>
                      {item.date.slice(0, 10)}
                      {item.quantity != null
                        ? ` · ${item.quantity} × ${formatCurrency(
                            item.price || 0,
                            item.currency || 'TRY',
                          )}`
                        : ''}
                    </Text>
                  </View>
                  {item.kind === 'buy' && item.assetId ? (
                    <Text
                      style={{
                        color: colors.textSecondary,
                        fontSize: 12,
                      }}>
                      {formatDisplay(
                        assets.find(a => a.id === item.assetId)
                          ?.currentValueInTRY || 0,
                        'TRY',
                      )}
                    </Text>
                  ) : null}
                </View>
              </Card>
            );
          }}
        />
      )}
    </>
  );

  if (embedded) {
    return <View style={{flex: 1}}>{body}</View>;
  }

  return (
    <Screen>
      <SafeAreaView style={{flex: 1}} edges={['top']}>
        {body}
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 8,
  },
  backBtn: {paddingTop: 6, paddingRight: 4},
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 20,
    marginBottom: 4,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  row: {flexDirection: 'row', alignItems: 'center', gap: 10},
  dot: {width: 10, height: 10, borderRadius: 5},
});
