import React, {useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {PieChart} from 'react-native-gifted-charts';
import {Banner, Card, Screen} from '@/components/ui';
import {usePortfolio} from '@/store/PortfolioProvider';
import {useI18n} from '@/store/I18nProvider';
import {useTheme} from '@/store/ThemeProvider';
import {useAuth} from '@/store/AuthProvider';
import {formatPercent} from '@/utils/pnl';
import {buildPortfolioAiInsight} from '@/utils/ai-insight';
import {AssetPairCompare} from '@/components/AssetPairCompare';
import {getAssetDisplayLabel, getTypeMeta} from '@/types';
import {getValueChangeColor} from '@/theme';

type AnalyticsLayer = 'summary' | 'scenarios' | 'risk' | 'pair';

export function DashboardScreen() {
  const {
    assets,
    loading,
    totals,
    comparisons,
    dateChanges,
    breakdown,
    formatDisplay,
  } = usePortfolio();
  const {t} = useI18n();
  const {colors, theme} = useTheme();
  const {user, isPending} = useAuth();
  const [layer, setLayer] = useState<AnalyticsLayer>('summary');


  const allocation = useMemo(() => {
    const rows = Object.entries(breakdown).map(([type, row]) => ({
      type: type.toLowerCase(),
      value: row.value,
      percent: row.percent,
      totalGain: row.totalGain,
      totalPurchase: row.totalPurchase,
    }));
    if (rows.length > 0) {
      return rows.sort((a, b) => b.value - a.value);
    }
    const map = new Map<string, number>();
    let total = 0;
    for (const a of assets) {
      const key = a.type.toLowerCase();
      const v = a.currentValueInTRY || 0;
      map.set(key, (map.get(key) || 0) + v);
      total += v;
    }
    return Array.from(map.entries())
      .map(([type, value]) => ({
        type,
        value,
        percent: total > 0 ? (value / total) * 100 : 0,
        totalGain: 0,
        totalPurchase: 0,
      }))
      .sort((a, b) => b.value - a.value);
  }, [assets, breakdown]);

  const pieData = allocation.map(item => ({
    value: Math.max(item.value, 0.01),
    color: getTypeMeta(item.type).color,
    text: `${item.percent.toFixed(0)}%`,
  }));

  const insight = useMemo(
    () =>
      buildPortfolioAiInsight(
        comparisons.comparableAssets.map(a => ({
          type: a.type,
          symbol: a.symbol,
          name: a.name,
          purchaseDate: a.purchaseDate,
          currentValueTRY: a.currentValueTRY,
          purchaseValueTRY: a.purchaseValueTRY,
          gainPercent: a.gainPercent,
          gainInTRY: a.gainInTRY,
        })),
        comparisons.concentration,
        totals.gainPercent,
        t,
        (value, currency = 'TRY') => formatDisplay(value, currency),
      ),
    [comparisons, totals.gainPercent, t, formatDisplay],
  );

  const concentrationCopy =
    comparisons.concentration?.level === 'high'
      ? t('dashboard.highConcentration')
      : comparisons.concentration?.level === 'moderate'
        ? t('dashboard.moderateConcentration')
        : t('dashboard.balancedConcentration');

  if (loading) {
    return (
      <Screen style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </Screen>
    );
  }

  return (
    <Screen>
      <SafeAreaView style={{flex: 1}} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content}>
        {!user ? <Banner text={t('auth.guestBanner')} tone="info" /> : null}
        {isPending ? (
          <Banner text={t('auth.pendingBanner')} tone="warning" />
        ) : null}

        {assets.length === 0 ? (
          <Card>
            <Text style={{color: colors.textSecondary}}>
              {t('dashboard.empty')}
            </Text>
          </Card>
        ) : (
          <>
            <View style={styles.storyNav}>
              <Text style={[styles.storyEyebrow, {color: colors.textTertiary}]}>
                {layer === 'summary'
                  ? t('dashboard.todaySummary')
                  : layer === 'scenarios'
                    ? t('dashboard.whatIfTitle')
                    : layer === 'pair'
                      ? t('dashboard.pairCompareTitle')
                      : t('dashboard.concentrationTitle')}
              </Text>
              <View
                style={[styles.storyTabs, {borderBottomColor: colors.border}]}>
                {(
                  [
                    ['summary', 'dashboard.tabSummary'],
                    ['scenarios', 'dashboard.tabScenarios'],
                    ['risk', 'dashboard.tabRisk'],
                    ['pair', 'dashboard.tabPair'],
                  ] as const
                ).map(([id, labelKey]) => {
                  const active = layer === id;
                  const isPrimaryStory = id === 'summary';
                  return (
                    <Pressable
                      key={id}
                      onPress={() => setLayer(id)}
                      accessibilityRole="tab"
                      accessibilityState={{selected: active}}
                      style={styles.storyTab}>
                      <Text
                        numberOfLines={1}
                        style={{
                          color: active
                            ? colors.textPrimary
                            : colors.textTertiary,
                          fontSize: active && isPrimaryStory ? 17 : 15,
                          fontWeight: active ? '700' : '500',
                          letterSpacing: active ? -0.3 : 0,
                        }}>
                        {t(labelKey)}
                      </Text>
                      <View
                        style={[
                          styles.storyUnderline,
                          {
                            backgroundColor: active
                              ? colors.primary
                              : 'transparent',
                            height: active && isPrimaryStory ? 3 : 2,
                          },
                        ]}
                      />
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {layer === 'summary' ? (
              <>
                <Card variant="hero">
                  <Text style={[styles.statLabel, {color: colors.textSecondary}]}>
                    {t('portfolio.totalValue')}
                  </Text>
                  <Text style={[styles.heroValue, {color: colors.textPrimary}]}>
                    {formatDisplay(totals.totalValue, 'TRY')}
                  </Text>
                  <Text
                    style={{
                      marginTop: 8,
                      color: getValueChangeColor(totals.totalGain, theme),
                      fontWeight: '700',
                    }}>
                    {formatDisplay(totals.totalGain, 'TRY')} (
                    {formatPercent(totals.gainPercent)})
                  </Text>
                  <View
                    style={[
                      styles.todayChip,
                      {
                        backgroundColor: `${getValueChangeColor(
                          dateChanges.daily.change,
                          theme,
                        )}22`,
                        borderColor: `${getValueChangeColor(
                          dateChanges.daily.change,
                          theme,
                        )}44`,
                      },
                    ]}>
                    <Text
                      style={{
                        color: getValueChangeColor(
                          dateChanges.daily.change,
                          theme,
                        ),
                        fontWeight: '700',
                        fontSize: 12,
                      }}>
                      {t('dashboard.period.day')}:{' '}
                      {formatPercent(dateChanges.daily.changePercent, 1)}
                    </Text>
                  </View>
                </Card>

                <View style={styles.periodRow}>
                  {(
                    [
                      ['dashboard.period.day', dateChanges.daily],
                      ['dashboard.period.week', dateChanges.weekly],
                      ['dashboard.period.month', dateChanges.monthly],
                      ['dashboard.period.year', dateChanges.yearly],
                    ] as const
                  ).map(([labelKey, period]) => {
                    const isDay = labelKey === 'dashboard.period.day';
                    return (
                      <Card
                        key={labelKey}
                        variant={isDay ? 'elevated' : 'glass'}
                        style={{
                          ...styles.periodCard,
                          ...(isDay
                            ? {borderColor: colors.primary, borderWidth: 1}
                            : {}),
                        }}>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.periodLabel,
                            {
                              color: isDay
                                ? colors.primary
                                : colors.textSecondary,
                            },
                          ]}>
                          {t(labelKey)}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.periodValue,
                            {color: getValueChangeColor(period.change, theme)},
                          ]}>
                          {formatPercent(period.changePercent, 1)}
                        </Text>
                      </Card>
                    );
                  })}
                </View>

                <Card variant="elevated">
                  <Text
                    style={[styles.sectionInline, {color: colors.textPrimary}]}>
                    {insight.title}
                  </Text>
                  <Text style={{color: colors.textSecondary, marginTop: 6}}>
                    {insight.body}
                  </Text>
                  <Text
                    style={[styles.confidence, {color: colors.textTertiary}]}>
                    {t('dashboard.confidence')}: {insight.confidence}%
                  </Text>
                </Card>

                <Text style={[styles.section, {color: colors.textPrimary}]}>
                  {t('dashboard.allocation')}
                </Text>
                <Card>
                  {pieData.length > 0 ? (
                    <View style={styles.chartCenter}>
                      <PieChart
                        data={pieData}
                        donut
                        radius={90}
                        innerRadius={55}
                        centerLabelComponent={() => (
                          <Text
                            style={{
                              color: colors.textPrimary,
                              fontWeight: '700',
                              fontSize: 13,
                            }}>
                            {assets.length}
                          </Text>
                        )}
                      />
                    </View>
                  ) : null}
                  {allocation.map(item => (
                    <View key={item.type} style={styles.legendRow}>
                      <View
                        style={[
                          styles.dot,
                          {backgroundColor: getTypeMeta(item.type).color},
                        ]}
                      />
                      <View style={{flex: 1}}>
                        <Text
                          style={{
                            color: colors.textPrimary,
                            fontWeight: '600',
                          }}>
                          {t(`assetType.${item.type}`)}
                        </Text>
                        <Text style={{color: colors.textTertiary, fontSize: 12}}>
                          {formatDisplay(item.value, 'TRY')}
                        </Text>
                      </View>
                      <Text
                        style={{
                          color: colors.textSecondary,
                          fontWeight: '700',
                        }}>
                        {item.percent.toFixed(1)}%
                      </Text>
                    </View>
                  ))}
                </Card>
              </>
            ) : null}

            {layer === 'scenarios' ? (
              <>
                <Text style={[styles.sectionInline, {color: colors.textPrimary}]}>
                  {t('dashboard.whatIfTitle')}
                </Text>
                <Text style={[styles.insight, {color: colors.textSecondary}]}>
                  {t('dashboard.whatIfDesc')}
                </Text>
                {comparisons.whatIfScenarios[0] ? (
                  <Text style={{color: colors.primary, fontWeight: '600'}}>
                    {t('dashboard.bestTypeInsight', {
                      type: t(
                        `assetType.${comparisons.whatIfScenarios[0].type}`,
                      ),
                    })}
                  </Text>
                ) : null}
                <Card>
                  <Text style={{color: colors.textSecondary}}>
                    {t('dashboard.whatIfActual')}
                  </Text>
                  <Text
                    style={{
                      color: colors.textPrimary,
                      fontWeight: '700',
                      fontSize: 18,
                      marginTop: 4,
                    }}>
                    {formatDisplay(totals.totalValue, 'TRY')}
                  </Text>
                </Card>
                {comparisons.whatIfScenarios.map(scenario => (
                  <Card key={scenario.type}>
                    <View style={styles.rowBetween}>
                      <View style={{flex: 1, paddingRight: 8}}>
                        <Text
                          style={{color: colors.textPrimary, fontWeight: '700'}}>
                          {t('dashboard.whatIfOnly', {
                            type: t(`assetType.${scenario.type}`),
                          })}
                        </Text>
                        <Text
                          style={{
                            color: colors.textSecondary,
                            marginTop: 4,
                            fontSize: 12,
                          }}>
                          {t('dashboard.returnLabel')}:{' '}
                          {formatPercent(scenario.returnPercent)}
                        </Text>
                      </View>
                      <View style={{alignItems: 'flex-end'}}>
                        <Text
                          style={{
                            color: colors.textPrimary,
                            fontWeight: '700',
                          }}>
                          {formatDisplay(scenario.hypotheticalValue, 'TRY')}
                        </Text>
                        <Text
                          style={{
                            marginTop: 4,
                            fontWeight: '600',
                            color: getValueChangeColor(
                              scenario.difference,
                              theme,
                            ),
                          }}>
                          {t('dashboard.whatIfDiff')}:{' '}
                          {formatDisplay(scenario.difference, 'TRY')}
                        </Text>
                      </View>
                    </View>
                  </Card>
                ))}
              </>
            ) : null}

            {layer === 'pair' ? (
              <AssetPairCompare
                assets={comparisons.comparableAssets}
                formatCurrency={(value, currency = 'TRY') =>
                  formatDisplay(value, currency)
                }
              />
            ) : null}

            {layer === 'risk' ? (
              <>
                <Text style={[styles.sectionInline, {color: colors.textPrimary}]}>
                  {t('dashboard.winnersLosersTitle')}
                </Text>
                <Text style={[styles.insight, {color: colors.textSecondary}]}>
                  {t('dashboard.winnersLosersInsight')}
                </Text>

                <Text style={[styles.subHead, {color: colors.textPrimary}]}>
                  {t('dashboard.winners')}
                </Text>
                {comparisons.topWinners.length === 0 &&
                comparisons.topLosers.length === 0 ? (
                  <Card>
                    <Text style={{color: colors.textSecondary}}>
                      {t('dashboard.noWinnersLosers')}
                    </Text>
                  </Card>
                ) : null}
                {comparisons.topWinners.map((asset, index) => (
                  <Card key={asset.id}>
                    <View style={styles.rowBetween}>
                      <View>
                        <Text
                          style={{color: colors.textPrimary, fontWeight: '600'}}>
                          #{index + 1} {getAssetDisplayLabel(asset)}
                        </Text>
                        <Text
                          style={{color: colors.textSecondary, marginTop: 2}}>
                          {t(`assetType.${asset.type.toLowerCase()}`)}
                        </Text>
                      </View>
                      <View style={{alignItems: 'flex-end'}}>
                        <Text
                          style={{
                            color: getValueChangeColor(asset.gainPercent, theme),
                            fontWeight: '700',
                          }}>
                          {formatPercent(asset.gainPercent)}
                        </Text>
                        <Text
                          style={{
                            color: getValueChangeColor(asset.gainInTRY, theme),
                            marginTop: 2,
                            fontSize: 12,
                          }}>
                          {formatDisplay(asset.gainInTRY, 'TRY')}
                        </Text>
                      </View>
                    </View>
                  </Card>
                ))}

                <Text style={[styles.subHead, {color: colors.textPrimary}]}>
                  {t('dashboard.losers')}
                </Text>
                {comparisons.topLosers.map((asset, index) => (
                  <Card key={asset.id}>
                    <View style={styles.rowBetween}>
                      <View>
                        <Text
                          style={{color: colors.textPrimary, fontWeight: '600'}}>
                          #{index + 1} {getAssetDisplayLabel(asset)}
                        </Text>
                        <Text
                          style={{color: colors.textSecondary, marginTop: 2}}>
                          {t(`assetType.${asset.type.toLowerCase()}`)}
                        </Text>
                      </View>
                      <View style={{alignItems: 'flex-end'}}>
                        <Text
                          style={{
                            color: getValueChangeColor(asset.gainPercent, theme),
                            fontWeight: '700',
                          }}>
                          {formatPercent(asset.gainPercent)}
                        </Text>
                        <Text
                          style={{
                            color: getValueChangeColor(asset.gainInTRY, theme),
                            marginTop: 2,
                            fontSize: 12,
                          }}>
                          {formatDisplay(asset.gainInTRY, 'TRY')}
                        </Text>
                      </View>
                    </View>
                  </Card>
                ))}

                <Text style={[styles.section, {color: colors.textPrimary}]}>
                  {t('dashboard.typeDuelsTitle')}
                </Text>
                <Text style={[styles.insight, {color: colors.textSecondary}]}>
                  {t('dashboard.typeDuelsDesc')}
                </Text>
                {comparisons.typeDuels.length === 0 ? (
                  <Card>
                    <Text style={{color: colors.textSecondary}}>
                      {t('dashboard.noDuels')}
                    </Text>
                  </Card>
                ) : (
                  comparisons.typeDuels.map(duel => (
                    <Card
                      key={`${duel.leftType}-${duel.rightType}`}>
                      <View style={styles.duelRow}>
                        <View style={styles.duelSide}>
                          <Text
                            style={{
                              color: colors.textPrimary,
                              fontWeight: '700',
                            }}>
                            {t(`assetType.${duel.leftType}`)}
                          </Text>
                          <Text
                            style={{
                              color: getValueChangeColor(
                                duel.leftReturn,
                                theme,
                              ),
                              fontWeight: '700',
                              marginTop: 4,
                            }}>
                            {formatPercent(duel.leftReturn)}
                          </Text>
                        </View>
                        <Text
                          style={{
                            color: colors.textTertiary,
                            fontWeight: '800',
                          }}>
                          {t('dashboard.duelMid')}
                        </Text>
                        <View style={[styles.duelSide, {alignItems: 'flex-end'}]}>
                          <Text
                            style={{
                              color: colors.textPrimary,
                              fontWeight: '700',
                            }}>
                            {t(`assetType.${duel.rightType}`)}
                          </Text>
                          <Text
                            style={{
                              color: getValueChangeColor(
                                duel.rightReturn,
                                theme,
                              ),
                              fontWeight: '700',
                              marginTop: 4,
                            }}>
                            {formatPercent(duel.rightReturn)}
                          </Text>
                        </View>
                      </View>
                      <Text
                        style={{
                          marginTop: 10,
                          color: colors.textSecondary,
                          fontSize: 12,
                          fontWeight: '600',
                        }}>
                        {duel.winner === 'tie'
                          ? t('dashboard.duelTie')
                          : `${t('dashboard.duelWinner')}: ${t(
                              `assetType.${
                                duel.winner === 'left'
                                  ? duel.leftType
                                  : duel.rightType
                              }`,
                            )}`}
                      </Text>
                    </Card>
                  ))
                )}

                <Text style={[styles.section, {color: colors.textPrimary}]}>
                  {t('dashboard.costVsCurrentTitle')}
                </Text>
                <Text style={[styles.insight, {color: colors.textSecondary}]}>
                  {t('dashboard.costVsCurrentInsight')}
                </Text>
                {comparisons.costVsCurrent.map(row => {
                  const max = Math.max(row.purchase, row.current, 1);
                  return (
                    <Card key={row.type}>
                      <Text
                        style={{color: colors.textPrimary, fontWeight: '700'}}>
                        {t(`assetType.${row.type}`)}
                      </Text>
                      <View style={styles.barBlock}>
                        <Text
                          style={[
                            styles.barLabel,
                            {color: colors.textSecondary},
                          ]}>
                          {t('dashboard.purchaseCost')}
                        </Text>
                        <View
                          style={[
                            styles.barTrack,
                            {backgroundColor: colors.border},
                          ]}>
                          <View
                            style={[
                              styles.barFill,
                              {
                                width: `${(row.purchase / max) * 100}%`,
                                backgroundColor: colors.textTertiary,
                              },
                            ]}
                          />
                        </View>
                        <Text style={{color: colors.textSecondary, fontSize: 12}}>
                          {formatDisplay(row.purchase, 'TRY')}
                        </Text>
                      </View>
                      <View style={styles.barBlock}>
                        <Text
                          style={[
                            styles.barLabel,
                            {color: colors.textSecondary},
                          ]}>
                          {t('dashboard.currentValueLabel')}
                        </Text>
                        <View
                          style={[
                            styles.barTrack,
                            {backgroundColor: colors.border},
                          ]}>
                          <View
                            style={[
                              styles.barFill,
                              {
                                width: `${(row.current / max) * 100}%`,
                                backgroundColor: getTypeMeta(row.type).color,
                              },
                            ]}
                          />
                        </View>
                        <Text style={{color: colors.textSecondary, fontSize: 12}}>
                          {formatDisplay(row.current, 'TRY')} ·{' '}
                          <Text
                            style={{
                              color: getValueChangeColor(row.gain, theme),
                              fontWeight: '700',
                            }}>
                            {formatDisplay(row.gain, 'TRY')}
                          </Text>
                        </Text>
                      </View>
                    </Card>
                  );
                })}

                <Text style={[styles.section, {color: colors.textPrimary}]}>
                  {t('dashboard.concentrationTitle')}
                </Text>
                <Text style={[styles.insight, {color: colors.textSecondary}]}>
                  {t('dashboard.concentrationInsight')}
                </Text>
                <Card>
                  <Text style={{color: colors.textPrimary, fontWeight: '600'}}>
                    {concentrationCopy}
                  </Text>
                  {comparisons.concentration?.largestAsset ? (
                    <View style={{marginTop: 12}}>
                      <Text style={{color: colors.textSecondary, fontSize: 12}}>
                        {t('dashboard.largestAsset')}
                      </Text>
                      <Text
                        style={{
                          color: colors.textPrimary,
                          fontWeight: '700',
                          marginTop: 2,
                        }}>
                        {getAssetDisplayLabel(
                          comparisons.concentration.largestAsset,
                        )}{' '}
                        · {comparisons.concentration.largestAsset.percent.toFixed(1)}
                        % {t('dashboard.ofPortfolio')}
                      </Text>
                      <Text style={{color: colors.textTertiary, marginTop: 2}}>
                        {formatDisplay(
                          comparisons.concentration.largestAsset.value,
                          'TRY',
                        )}
                      </Text>
                    </View>
                  ) : null}
                  {comparisons.concentration?.largestType ? (
                    <View style={{marginTop: 12}}>
                      <Text style={{color: colors.textSecondary, fontSize: 12}}>
                        {t('dashboard.largestType')}
                      </Text>
                      <Text
                        style={{
                          color: colors.textPrimary,
                          fontWeight: '700',
                          marginTop: 2,
                        }}>
                        {t(
                          `assetType.${comparisons.concentration.largestType.type}`,
                        )}{' '}
                        · {comparisons.concentration.largestType.percent.toFixed(1)}
                        % {t('dashboard.ofPortfolio')}
                      </Text>
                    </View>
                  ) : null}
                </Card>

                <Text style={[styles.section, {color: colors.textPrimary}]}>
                  {t('dashboard.ageCompareTitle')}
                </Text>
                <Text style={[styles.insight, {color: colors.textSecondary}]}>
                  {t('dashboard.ageCompareInsight')}
                </Text>
                {(
                  [
                    ['dashboard.newThisMonth', comparisons.newThisMonth],
                    ['dashboard.olderHoldings', comparisons.olderHoldings],
                  ] as const
                ).map(([labelKey, bucket]) => (
                  <Card key={labelKey}>
                    <Text
                      style={{color: colors.textPrimary, fontWeight: '700'}}>
                      {t(labelKey)}
                    </Text>
                    <Text
                      style={{color: colors.textSecondary, marginTop: 4}}>
                      {t('dashboard.assetsCount', {count: bucket.count})}
                    </Text>
                    <View style={[styles.rowBetween, {marginTop: 10}]}>
                      <View>
                        <Text
                          style={{color: colors.textTertiary, fontSize: 12}}>
                          {t('dashboard.purchaseCost')}
                        </Text>
                        <Text style={{color: colors.textPrimary, fontWeight: '600'}}>
                          {formatDisplay(bucket.purchase, 'TRY')}
                        </Text>
                      </View>
                      <View style={{alignItems: 'flex-end'}}>
                        <Text
                          style={{color: colors.textTertiary, fontSize: 12}}>
                          {t('dashboard.returnLabel')}
                        </Text>
                        <Text
                          style={{
                            color: getValueChangeColor(
                              bucket.returnPercent,
                              theme,
                            ),
                            fontWeight: '700',
                          }}>
                          {formatPercent(bucket.returnPercent)}
                        </Text>
                      </View>
                    </View>
                    <Text
                      style={{
                        color: colors.textSecondary,
                        marginTop: 8,
                        fontSize: 12,
                      }}>
                      {t('dashboard.currentValueLabel')}:{' '}
                      {formatDisplay(bucket.current, 'TRY')}
                    </Text>
                  </Card>
                ))}
              </>
            ) : null}
          </>
        )}
      </ScrollView>
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {alignItems: 'center', justifyContent: 'center'},
  content: {padding: 20, paddingBottom: 40, gap: 12},
  periodRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 8,
    width: '100%',
  },
  periodCard: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    alignItems: 'center',
  },
  periodLabel: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    width: '100%',
  },
  periodValue: {
    fontWeight: '700',
    marginTop: 4,
    fontSize: 14,
    textAlign: 'center',
    width: '100%',
  },
  statLabel: {fontSize: 13, marginBottom: 6},
  heroValue: {fontSize: 28, fontWeight: '800', letterSpacing: -0.4},
  section: {fontSize: 18, fontWeight: '700', marginTop: 8},
  sectionInline: {fontSize: 16, fontWeight: '700'},
  subHead: {fontSize: 14, fontWeight: '700', marginTop: 4},
  insight: {fontSize: 13, lineHeight: 18, marginTop: -4},
  confidence: {marginTop: 10, fontSize: 12, fontWeight: '600'},
  chartCenter: {alignItems: 'center', marginVertical: 8},
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
  },
  dot: {width: 10, height: 10, borderRadius: 5},
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  storyNav: {
    gap: 10,
    marginTop: 2,
    marginBottom: 2,
  },
  storyEyebrow: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  storyTabs: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 4,
  },
  storyTab: {
    flex: 1,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingTop: 4,
    paddingBottom: 10,
    minHeight: 40,
  },
  storyUnderline: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: -StyleSheet.hairlineWidth,
    borderRadius: 999,
  },
  todayChip: {
    alignSelf: 'flex-start',
    marginTop: 12,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  duelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  duelSide: {flex: 1},
  barBlock: {marginTop: 10, gap: 4},
  barLabel: {fontSize: 12, fontWeight: '600'},
  barTrack: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 999,
  },
  returnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  returnType: {
    width: 72,
    fontSize: 12,
    fontWeight: '600',
  },
  returnTrack: {
    flex: 1,
    height: 10,
    borderRadius: 999,
    overflow: 'hidden',
  },
  returnFill: {
    height: '100%',
    borderRadius: 999,
  },
});
