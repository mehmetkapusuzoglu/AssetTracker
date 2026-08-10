import type {
  ConcentrationInfo,
  InsightAssetInput,
  PortfolioAiInsight,
} from '@/types';
import {
  getAssetDisplayLabel,
  getHoldingDays,
  getTypeMeta,
} from '@/types';

export type {InsightAssetInput};

type Translate = (key: string) => string;

function fill(template: string, map: Record<string, string | number>): string {
  return Object.entries(map).reduce(
    (s, [k, v]) => s.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v)),
    template,
  );
}

function fmtPct(n: number): string {
  const sign = n > 0 ? '+' : '';
  return `${sign}${n.toFixed(1)}%`;
}

/**
 * Build a short insight from holdings (web `buildPortfolioAiInsight`).
 */
export function buildPortfolioAiInsight(
  assets: InsightAssetInput[],
  concentration: ConcentrationInfo | null,
  totalGainPercent: number,
  t: Translate,
  formatCurrencyFn: (value: number, currency?: string) => string,
): PortfolioAiInsight {
  if (assets.length === 0) {
    return {
      title: t('dashboard.aiEmptyTitle'),
      body: t('dashboard.aiEmptyBody'),
      confidence: 40,
    };
  }

  const totalCurrent = assets.reduce((s, a) => s + a.currentValueTRY, 0);
  const totalPurchase = assets.reduce((s, a) => s + a.purchaseValueTRY, 0);

  const byType: Record<
    string,
    {purchase: number; current: number; count: number}
  > = {};
  assets.forEach(asset => {
    const type = asset.type.toLowerCase();
    if (!byType[type]) byType[type] = {purchase: 0, current: 0, count: 0};
    byType[type].purchase += asset.purchaseValueTRY;
    byType[type].current += asset.currentValueTRY;
    byType[type].count += 1;
  });

  const typeReturn = (type: string) => {
    const row = byType[type];
    if (!row || row.purchase <= 0) return 0;
    return ((row.current - row.purchase) / row.purchase) * 100;
  };

  const ranked = [...assets].sort((a, b) => b.gainPercent - a.gainPercent);
  const best = ranked[0];
  const worst = ranked[ranked.length - 1];

  if (byType.gold && byType.currency) {
    const goldRet = typeReturn('gold');
    const curRet = typeReturn('currency');
    const goldBetter = goldRet >= curRet;
    const leader = goldBetter ? 'gold' : 'currency';
    const trailer = goldBetter ? 'currency' : 'gold';
    const leaderLabel = t(getTypeMeta(leader).labelKey) || leader;
    const trailerLabel = t(getTypeMeta(trailer).labelKey) || trailer;
    return {
      title: fill(t('dashboard.aiGoldFxTitle'), {
        leader: leaderLabel,
        trailer: trailerLabel,
      }),
      body: fill(t('dashboard.aiGoldFxBody'), {
        gold: t('assetType.gold'),
        currency: t('assetType.currency'),
        goldRet: fmtPct(goldRet),
        currencyRet: fmtPct(curRet),
        leader: leaderLabel,
        trailer: trailerLabel,
        goldValue: formatCurrencyFn(byType.gold.current, 'TRY'),
        currencyValue: formatCurrencyFn(byType.currency.current, 'TRY'),
      }),
      confidence: 78,
    };
  }

  if (concentration?.level === 'high' && concentration.largestAsset) {
    const label = getAssetDisplayLabel(concentration.largestAsset);
    return {
      title: fill(t('dashboard.aiConcentrationTitle'), {name: label}),
      body: fill(t('dashboard.aiConcentrationBody'), {
        name: label,
        weight: concentration.largestAsset.percent.toFixed(1),
        value: formatCurrencyFn(concentration.largestAsset.value, 'TRY'),
        type:
          t(getTypeMeta(concentration.largestAsset.type).labelKey) ||
          concentration.largestAsset.type,
      }),
      confidence: 88,
    };
  }

  if (
    best &&
    best.gainPercent >= 3 &&
    (!worst || best.gainPercent - worst.gainPercent >= 2)
  ) {
    const name = getAssetDisplayLabel(best);
    const days = getHoldingDays(best.purchaseDate);
    return {
      title: fill(t('dashboard.aiWinnerTitle'), {name}),
      body: fill(t('dashboard.aiWinnerBody'), {
        name,
        ret: fmtPct(best.gainPercent),
        gain: formatCurrencyFn(best.gainInTRY, 'TRY'),
        days,
        type: t(getTypeMeta(best.type).labelKey) || best.type,
        portfolioRet: fmtPct(totalGainPercent),
      }),
      confidence: 82,
    };
  }

  if (worst && worst.gainPercent <= -3) {
    const name = getAssetDisplayLabel(worst);
    return {
      title: fill(t('dashboard.aiLoserTitle'), {name}),
      body: fill(t('dashboard.aiLoserBody'), {
        name,
        ret: fmtPct(worst.gainPercent),
        loss: formatCurrencyFn(worst.gainInTRY, 'TRY'),
        type: t(getTypeMeta(worst.type).labelKey) || worst.type,
        portfolioRet: fmtPct(totalGainPercent),
      }),
      confidence: 80,
    };
  }

  const typeCount = Object.keys(byType).length;
  if (typeCount >= 3) {
    return {
      title: t('dashboard.aiDiversifiedTitle'),
      body: fill(t('dashboard.aiDiversifiedBody'), {
        types: typeCount,
        assets: assets.length,
        portfolioRet: fmtPct(totalGainPercent),
        value: formatCurrencyFn(totalCurrent, 'TRY'),
        cost: formatCurrencyFn(totalPurchase, 'TRY'),
      }),
      confidence: 74,
    };
  }

  return {
    title:
      totalGainPercent >= 0
        ? t('dashboard.aiPulsePositiveTitle')
        : t('dashboard.aiPulseNegativeTitle'),
    body: fill(
      totalGainPercent >= 0
        ? t('dashboard.aiPulsePositiveBody')
        : t('dashboard.aiPulseNegativeBody'),
      {
        portfolioRet: fmtPct(totalGainPercent),
        value: formatCurrencyFn(totalCurrent, 'TRY'),
        cost: formatCurrencyFn(totalPurchase, 'TRY'),
        assets: assets.length,
        types: typeCount,
      },
    ),
    confidence: 70,
  };
}
