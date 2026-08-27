import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {useTheme} from '@/store/ThemeProvider';
import {formatPercent} from '@/utils/pnl';
import {
  getValueChangeBackground,
  getValueChangeColor,
  quietLabel,
  typography,
} from '@/theme';

type SummaryTotals = {
  totalValue: number;
  totalGain: number;
  totalCost: number;
  gainPercent: number;
  totalPurchaseValueAtCurrentBuyPrice: number;
};

type Props = {
  totals: SummaryTotals;
  assetCount: number;
  formatDisplay: (value: number, currency?: string) => string;
  labels: {
    totalValue: string;
    totalGain: string;
    totalAssets: string;
    totalPurchase: string;
  };
};

/** Single portfolio hero: value + P&L first, count/cost as meta. */
export function PortfolioSummaryCards({
  totals,
  assetCount,
  formatDisplay,
  labels,
}: Props) {
  const {colors, theme} = useTheme();
  const gainColor = getValueChangeColor(totals.totalGain, theme);
  const softBg = getValueChangeBackground(totals.totalGain, theme);
  const signedGain = `${totals.totalGain > 0 ? '+' : ''}${formatDisplay(
    totals.totalGain,
    'TRY',
  )}`;
  const signedPercent = formatPercent(totals.gainPercent);

  return (
    <View
      style={[
        styles.hero,
        {
          backgroundColor: softBg,
          borderColor: `${gainColor}33`,
        },
      ]}>
      <View style={[styles.accent, {backgroundColor: gainColor}]} />

      <View style={styles.body}>
        <Text style={[typography.caption, {color: colors.textSecondary}]}>
          {labels.totalValue}
        </Text>
        <Text
          style={[typography.display, {color: colors.textPrimary}]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}>
          {formatDisplay(totals.totalValue, 'TRY')}
        </Text>

        <View style={styles.pnlRow} accessibilityLabel={labels.totalGain}>
          <Text
            style={[typography.metric, {color: gainColor}]}
            numberOfLines={1}>
            {signedGain}
          </Text>
          <View
            style={[
              styles.percentPill,
              {backgroundColor: `${gainColor}22`, borderColor: `${gainColor}44`},
            ]}>
            <Text style={[styles.percentText, {color: gainColor}]}>
              {signedPercent}
            </Text>
          </View>
        </View>

        <View style={[styles.metaRow, {borderTopColor: colors.border}]}>
          <View style={styles.metaItem}>
            <Text style={[quietLabel, {color: colors.textTertiary}]}>
              {labels.totalAssets}
            </Text>
            <Text style={[styles.metaValue, {color: colors.textPrimary}]}>
              {assetCount}
            </Text>
          </View>
          <View style={[styles.metaItem, styles.metaItemEnd]}>
            <Text
              style={[quietLabel, {color: colors.textTertiary}]}
              numberOfLines={1}>
              {labels.totalPurchase}
            </Text>
            <Text
              style={[styles.metaValue, {color: colors.textPrimary}]}
              numberOfLines={1}>
              {formatDisplay(totals.totalPurchaseValueAtCurrentBuyPrice, 'TRY')}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    flexDirection: 'row',
    shadowColor: '#0f172a',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  accent: {
    width: 4,
  },
  body: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 16,
    gap: 6,
  },
  pnlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  percentPill: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  percentText: {
    ...typography.caption,
    fontWeight: '700',
    letterSpacing: 0,
  },
  metaRow: {
    marginTop: 10,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
  },
  metaItem: {
    flex: 1,
    gap: 4,
  },
  metaItemEnd: {
    alignItems: 'flex-end',
  },
  metaValue: {
    ...typography.metric,
    fontSize: 14,
    lineHeight: 18,
  },
});
