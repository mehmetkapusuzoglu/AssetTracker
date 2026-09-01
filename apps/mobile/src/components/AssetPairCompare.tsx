import React, {useMemo, useState} from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import {Card} from '@/components/ui';
import {useI18n} from '@/store/I18nProvider';
import {useTheme} from '@/store/ThemeProvider';
import {
  ComparableAsset,
  getAssetDisplayLabel,
  getAssetSecondaryLabel,
  getTypeMeta,
} from '@/types';
import {formatPercent} from '@/utils/pnl';
import {buildPairInsight} from '@/utils/pair-insight';
import {getValueChangeColor} from '@/theme';

type Props = {
  assets: ComparableAsset[];
  formatCurrency: (value: number, currency?: string) => string;
};

type PickerSide = 'left' | 'right' | null;

function MetricBar({
  label,
  leftLabel,
  rightLabel,
  leftValue,
  rightValue,
  leftColor,
  rightColor,
  formatValue,
}: {
  label: string;
  leftLabel: string;
  rightLabel: string;
  leftValue: number;
  rightValue: number;
  leftColor: string;
  rightColor: string;
  formatValue: (n: number) => string;
}) {
  const {colors, theme} = useTheme();
  const max = Math.max(Math.abs(leftValue), Math.abs(rightValue), 0.01);

  const renderRow = (
    name: string,
    value: number,
    color: string,
    align: 'left' | 'right',
  ) => (
    <View style={styles.metricRow}>
      <Text
        numberOfLines={1}
        style={[
          styles.metricAsset,
          {color: colors.textSecondary, textAlign: align},
        ]}>
        {name}
      </Text>
      <View style={[styles.metricTrack, {backgroundColor: colors.border}]}>
        <View
          style={[
            styles.metricFill,
            {
              width: `${(Math.abs(value) / max) * 100}%`,
              backgroundColor: color,
              alignSelf: align === 'right' ? 'flex-end' : 'flex-start',
            },
          ]}
        />
      </View>
      <Text
        style={{
          color: getValueChangeColor(value, theme),
          fontWeight: '700',
          fontSize: 12,
          minWidth: 72,
          textAlign: align === 'right' ? 'right' : 'left',
        }}>
        {formatValue(value)}
      </Text>
    </View>
  );

  return (
    <View style={styles.metricBlock}>
      <Text style={[styles.metricTitle, {color: colors.textPrimary}]}>
        {label}
      </Text>
      {renderRow(leftLabel, leftValue, leftColor, 'left')}
      {renderRow(rightLabel, rightValue, rightColor, 'right')}
    </View>
  );
}

function AssetCard({
  asset,
  side,
  bothSelected,
  peerReturn,
  formatCurrency,
}: {
  asset: ComparableAsset | null;
  side: 'left' | 'right';
  bothSelected: boolean;
  peerReturn: number | null;
  formatCurrency: (value: number, currency?: string) => string;
}) {
  const {t} = useI18n();
  const {colors, theme} = useTheme();

  if (!asset) {
    return (
      <Card style={styles.emptyCard}>
        <Text style={{color: colors.textTertiary, textAlign: 'center'}}>
          {t('dashboard.pairSelectPrompt')}
        </Text>
      </Card>
    );
  }

  const meta = getTypeMeta(asset.type);
  const winnerReturn =
    bothSelected &&
    peerReturn !== null &&
    (side === 'left'
      ? asset.gainPercent >= peerReturn
      : asset.gainPercent > peerReturn);

  const secondary = getAssetSecondaryLabel(asset);

  const statRow = (label: string, value: React.ReactNode) => (
    <View style={styles.statRow}>
      <Text style={[styles.statKey, {color: colors.textSecondary}]}>
        {label}
      </Text>
      <View style={{flexShrink: 1, alignItems: 'flex-end'}}>{value}</View>
    </View>
  );

  return (
    <Card
      style={[
        styles.assetCard,
        winnerReturn ? {borderColor: colors.warning, borderWidth: 1.5} : null,
        {borderTopColor: meta.color, borderTopWidth: 3},
      ]}>
      <View style={styles.assetHeader}>
        <View style={{flex: 1, minWidth: 0}}>
          <Text
            numberOfLines={1}
            style={{color: colors.textPrimary, fontWeight: '700', fontSize: 15}}>
            {getAssetDisplayLabel(asset)}
          </Text>
          {secondary ? (
            <Text
              numberOfLines={1}
              style={{color: colors.textTertiary, fontSize: 11, marginTop: 2}}>
              {secondary}
            </Text>
          ) : null}
          <Text style={{color: colors.textTertiary, fontSize: 11, marginTop: 2}}>
            {t(`assetType.${asset.type.toLowerCase()}`)}
          </Text>
        </View>
        {winnerReturn ? (
          <View
            style={[
              styles.winnerBadge,
              {backgroundColor: `${colors.warning}33`},
            ]}>
            <Text style={{color: colors.warning, fontSize: 10, fontWeight: '800'}}>
              {t('dashboard.pairBetterReturn')}
            </Text>
          </View>
        ) : null}
      </View>

      {statRow(
        t('dashboard.returnLabel'),
        <Text
          style={{
            color: getValueChangeColor(asset.gainPercent, theme),
            fontWeight: '700',
          }}>
          {formatPercent(asset.gainPercent)}
        </Text>,
      )}
      {statRow(
        t('dashboard.pairMetricDailyAvg'),
        <Text
          style={{
            color: getValueChangeColor(asset.avgDailyReturnPercent, theme),
            fontWeight: '700',
            fontSize: 13,
          }}>
          {asset.avgDailyReturnPercent >= 0 ? '+' : ''}
          {asset.avgDailyReturnPercent.toFixed(3)}%
          <Text style={{color: colors.textTertiary, fontWeight: '400'}}>
            {' '}
            /{asset.holdingDays}
            {t('dashboard.daysShort')}
          </Text>
        </Text>,
      )}
      {statRow(
        t('dashboard.pairMetricGain'),
        <Text
          style={{
            color: getValueChangeColor(asset.gainInTRY, theme),
            fontWeight: '600',
          }}>
          {asset.gainInTRY >= 0 ? '+' : ''}
          {formatCurrency(asset.gainInTRY, 'TRY')}
        </Text>,
      )}
      {statRow(
        t('dashboard.purchaseCost'),
        <Text style={{fontWeight: '600'}}>
          {formatCurrency(asset.purchaseValueTRY, 'TRY')}
        </Text>,
      )}
      {statRow(
        t('dashboard.currentValueLabel'),
        <Text style={{fontWeight: '600'}}>
          {formatCurrency(asset.currentValueTRY, 'TRY')}
        </Text>,
      )}
      {statRow(
        t('dashboard.pairMetricWeight'),
        <Text style={{fontWeight: '600'}}>
          {asset.portfolioWeightPercent.toFixed(1)}%
        </Text>,
      )}
      {statRow(
        t('portfolio.quantity'),
        <Text style={{fontWeight: '600'}}>
          {asset.quantity.toLocaleString('tr-TR')}
        </Text>,
      )}
      {statRow(
        t('portfolio.purchaseDate'),
        <Text style={{fontWeight: '600', fontSize: 12}}>
          {asset.purchaseDate || '—'}
        </Text>,
      )}
    </Card>
  );
}

export function AssetPairCompare({assets, formatCurrency}: Props) {
  const {t} = useI18n();
  const {colors} = useTheme();
  const [leftId, setLeftId] = useState('');
  const [rightId, setRightId] = useState('');
  const [pickerSide, setPickerSide] = useState<PickerSide>(null);

  const left = useMemo(
    () => assets.find(a => a.id === leftId) || null,
    [assets, leftId],
  );
  const right = useMemo(
    () => assets.find(a => a.id === rightId) || null,
    [assets, rightId],
  );

  const bothSelected = !!(left && right && left.id !== right.id);

  const pairInsight = useMemo(() => {
    if (!left || !right || left.id === right.id) return '';
    return buildPairInsight(left, right, t, formatCurrency);
  }, [left, right, t, formatCurrency]);

  const leftLabel = left ? getAssetDisplayLabel(left) : '';
  const rightLabel = right ? getAssetDisplayLabel(right) : '';
  const leftMeta = left ? getTypeMeta(left.type) : null;
  const rightMeta = right ? getTypeMeta(right.type) : null;

  const disabledId = pickerSide === 'left' ? rightId : leftId;

  if (assets.length < 2) {
    return (
      <Card style={styles.needTwoCard}>
        <Text style={{color: colors.textPrimary, fontWeight: '700'}}>
          {t('dashboard.pairNeedTwoTitle')}
        </Text>
        <Text style={{color: colors.textSecondary, marginTop: 6, fontSize: 13}}>
          {t('dashboard.pairNeedTwoDesc')}
        </Text>
      </Card>
    );
  }

  const renderSelector = (side: 'left' | 'right') => {
    const selected = side === 'left' ? left : right;
    const labelKey =
      side === 'left' ? 'dashboard.pairAssetA' : 'dashboard.pairAssetB';
    return (
      <View style={{flex: 1}}>
        <Text style={[styles.selectorLabel, {color: colors.textTertiary}]}>
          {t(labelKey)}
        </Text>
        <Pressable
          onPress={() => setPickerSide(side)}
          style={[
            styles.selector,
            {borderColor: colors.border, backgroundColor: colors.card},
          ]}>
          <Text
            numberOfLines={1}
            style={{
              flex: 1,
              color: selected ? colors.textPrimary : colors.textTertiary,
              fontWeight: selected ? '600' : '400',
            }}>
            {selected
              ? getAssetDisplayLabel(selected)
              : t('dashboard.pairSelectPlaceholder')}
          </Text>
          <Icon name="chevron-down" size={16} color={colors.textTertiary} />
        </Pressable>
      </View>
    );
  };

  return (
    <>
      <Text style={[styles.title, {color: colors.textPrimary}]}>
        {t('dashboard.pairCompareTitle')}
      </Text>
      <Text style={[styles.desc, {color: colors.textSecondary}]}>
        {t('dashboard.pairCompareDesc')}
      </Text>

      <View style={styles.selectorRow}>
        {renderSelector('left')}
        <Text style={[styles.vsLabel, {color: colors.warning}]}>VS</Text>
        {renderSelector('right')}
      </View>

      {leftId || rightId ? (
        <Pressable
          onPress={() => {
            setLeftId('');
            setRightId('');
          }}>
          <Text
            style={{
              color: colors.textTertiary,
              fontSize: 12,
              fontWeight: '600',
              textDecorationLine: 'underline',
            }}>
            {t('dashboard.pairClear')}
          </Text>
        </Pressable>
      ) : null}

      {leftId && rightId && leftId === rightId ? (
        <Card style={{borderColor: colors.warning}}>
          <Text style={{color: colors.warning, fontSize: 13}}>
            {t('dashboard.pairSameAsset')}
          </Text>
        </Card>
      ) : null}

      <AssetCard
        asset={left}
        side="left"
        bothSelected={bothSelected}
        peerReturn={right?.gainPercent ?? null}
        formatCurrency={formatCurrency}
      />
      <AssetCard
        asset={right}
        side="right"
        bothSelected={bothSelected}
        peerReturn={left?.gainPercent ?? null}
        formatCurrency={formatCurrency}
      />

      {bothSelected && left && right ? (
        <>
          <Card style={{backgroundColor: colors.primarySoft}}>
            <Text style={{color: colors.textPrimary, lineHeight: 20}}>
              {pairInsight}
            </Text>
          </Card>

          <Text style={[styles.chartSection, {color: colors.textPrimary}]}>
            {t('dashboard.pairChartPercent')}
          </Text>
          <Card>
            <MetricBar
              label={t('dashboard.pairMetricReturn')}
              leftLabel={leftLabel}
              rightLabel={rightLabel}
              leftValue={left.gainPercent}
              rightValue={right.gainPercent}
              leftColor={leftMeta?.color || colors.primary}
              rightColor={rightMeta?.color || colors.warning}
              formatValue={n => formatPercent(n, 2)}
            />
            <MetricBar
              label={t('dashboard.pairMetricDailyAvg')}
              leftLabel={leftLabel}
              rightLabel={rightLabel}
              leftValue={left.avgDailyReturnPercent}
              rightValue={right.avgDailyReturnPercent}
              leftColor={leftMeta?.color || colors.primary}
              rightColor={rightMeta?.color || colors.warning}
              formatValue={n => `${n >= 0 ? '+' : ''}${n.toFixed(3)}%`}
            />
            <MetricBar
              label={t('dashboard.pairMetricWeight')}
              leftLabel={leftLabel}
              rightLabel={rightLabel}
              leftValue={left.portfolioWeightPercent}
              rightValue={right.portfolioWeightPercent}
              leftColor={leftMeta?.color || colors.primary}
              rightColor={rightMeta?.color || colors.warning}
              formatValue={n => `${n.toFixed(1)}%`}
            />
          </Card>

          <Text style={[styles.chartSection, {color: colors.textPrimary}]}>
            {t('dashboard.pairChartValue')}
          </Text>
          <Card>
            <MetricBar
              label={t('dashboard.purchaseCost')}
              leftLabel={leftLabel}
              rightLabel={rightLabel}
              leftValue={left.purchaseValueTRY}
              rightValue={right.purchaseValueTRY}
              leftColor={leftMeta?.color || colors.primary}
              rightColor={rightMeta?.color || colors.warning}
              formatValue={n => formatCurrency(n, 'TRY')}
            />
            <MetricBar
              label={t('dashboard.currentValueLabel')}
              leftLabel={leftLabel}
              rightLabel={rightLabel}
              leftValue={left.currentValueTRY}
              rightValue={right.currentValueTRY}
              leftColor={leftMeta?.color || colors.primary}
              rightColor={rightMeta?.color || colors.warning}
              formatValue={n => formatCurrency(n, 'TRY')}
            />
            <MetricBar
              label={t('dashboard.pairMetricGain')}
              leftLabel={leftLabel}
              rightLabel={rightLabel}
              leftValue={left.gainInTRY}
              rightValue={right.gainInTRY}
              leftColor={leftMeta?.color || colors.primary}
              rightColor={rightMeta?.color || colors.warning}
              formatValue={n =>
                `${n >= 0 ? '+' : ''}${formatCurrency(n, 'TRY')}`
              }
            />
          </Card>
        </>
      ) : null}

      <Modal
        visible={pickerSide !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerSide(null)}>
        <View style={styles.sheetRoot}>
          <Pressable
            style={styles.sheetBackdrop}
            onPress={() => setPickerSide(null)}
          />
          <View
            style={[
              styles.sheet,
              {backgroundColor: colors.card, borderColor: colors.cardBorder},
            ]}>
            <Text style={[styles.sheetTitle, {color: colors.textSecondary}]}>
              {pickerSide === 'left'
                ? t('dashboard.pairAssetA')
                : t('dashboard.pairAssetB')}
            </Text>
            <ScrollView style={{maxHeight: 360}}>
              {assets.map(asset => {
                const disabled = asset.id === disabledId;
                const active =
                  pickerSide === 'left'
                    ? asset.id === leftId
                    : asset.id === rightId;
                return (
                  <Pressable
                    key={asset.id}
                    disabled={disabled}
                    style={[styles.sheetItem, disabled && {opacity: 0.35}]}
                    onPress={() => {
                      if (pickerSide === 'left') setLeftId(asset.id);
                      else setRightId(asset.id);
                      setPickerSide(null);
                    }}>
                    <Text
                      style={{
                        color: active ? colors.primary : colors.textPrimary,
                        fontWeight: active ? '700' : '600',
                      }}>
                      {getAssetDisplayLabel(asset)}
                    </Text>
                    <Text
                      style={{
                        color: colors.textTertiary,
                        fontSize: 11,
                        marginTop: 2,
                      }}>
                      {t(`assetType.${asset.type.toLowerCase()}`)}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <Pressable
              style={[styles.sheetCancel, {borderTopColor: colors.border}]}
              onPress={() => setPickerSide(null)}>
              <Text style={{color: colors.textSecondary, fontWeight: '600'}}>
                {t('common.close')}
              </Text>
            </Pressable>
            <SafeAreaView edges={['bottom']} />
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  title: {fontSize: 16, fontWeight: '700'},
  desc: {fontSize: 13, lineHeight: 18, marginTop: -4},
  selectorRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  selectorLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  vsLabel: {
    fontWeight: '900',
    fontSize: 11,
    letterSpacing: 1,
    paddingBottom: 12,
  },
  needTwoCard: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  emptyCard: {
    paddingVertical: 28,
    borderStyle: 'dashed',
  },
  assetCard: {gap: 0},
  assetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 10,
  },
  winnerBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 5,
  },
  statKey: {fontSize: 13},
  chartSection: {fontSize: 14, fontWeight: '700', marginTop: 4},
  metricBlock: {marginBottom: 14, gap: 6},
  metricTitle: {fontSize: 12, fontWeight: '700', marginBottom: 2},
  metricRow: {flexDirection: 'row', alignItems: 'center', gap: 6},
  metricAsset: {width: 56, fontSize: 10, fontWeight: '600'},
  metricTrack: {
    flex: 1,
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  metricFill: {height: '100%', borderRadius: 999},
  sheetRoot: {flex: 1, justifyContent: 'flex-end'},
  sheetBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderWidth: 1,
    paddingTop: 12,
  },
  sheetTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    paddingHorizontal: 16,
    marginBottom: 4,
  },
  sheetItem: {paddingHorizontal: 16, paddingVertical: 12},
  sheetCancel: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
});
