import type {ComparableAsset} from '@/types';
import {getAssetDisplayLabel} from '@/types';

type FormatCurrency = (value: number, currency?: string) => string;
type Translate = (key: string, vars?: Record<string, string | number>) => string;

/** Web AssetPairCompare insight logic — shared decision tree for pair narratives. */
export function buildPairInsight(
  left: ComparableAsset,
  right: ComparableAsset,
  t: Translate,
  formatCurrency: FormatCurrency,
): string {
  const fmtRet = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`;

  const a = {
    symbol: getAssetDisplayLabel(left),
    cost: formatCurrency(left.purchaseValueTRY, 'TRY'),
    ret: fmtRet(left.gainPercent),
    gain: formatCurrency(left.gainInTRY, 'TRY'),
    gainNum: left.gainInTRY,
    retNum: left.gainPercent,
    costNum: left.purchaseValueTRY,
  };
  const b = {
    symbol: getAssetDisplayLabel(right),
    cost: formatCurrency(right.purchaseValueTRY, 'TRY'),
    ret: fmtRet(right.gainPercent),
    gain: formatCurrency(right.gainInTRY, 'TRY'),
    gainNum: right.gainInTRY,
    retNum: right.gainPercent,
    costNum: right.purchaseValueTRY,
  };

  if (Math.abs(a.gainNum) < 0.01 && Math.abs(b.gainNum) < 0.01) {
    return t('dashboard.pairInsightBothFlat', {
      a: a.symbol,
      aCost: a.cost,
      b: b.symbol,
      bCost: b.cost,
    });
  }

  if (Math.abs(a.retNum - b.retNum) < 0.5) {
    return t('dashboard.pairInsightSimilar', {
      a: a.symbol,
      aCost: a.cost,
      aRet: a.ret,
      b: b.symbol,
      bCost: b.cost,
      bRet: b.ret,
    });
  }

  const better = a.retNum >= b.retNum ? a : b;
  const worse = better === a ? b : a;

  if (a.gainNum < -0.01 && b.gainNum < -0.01) {
    return t('dashboard.pairInsightBothLoss', {
      better: better.symbol,
      betterCost: better.cost,
      betterRet: better.ret,
      betterGain: better.gain,
      worse: worse.symbol,
      worseCost: worse.cost,
      worseRet: worse.ret,
      worseGain: worse.gain,
    });
  }

  if (better.gainNum < -0.01) {
    return t('dashboard.pairInsightBothLoss', {
      better: better.symbol,
      betterCost: better.cost,
      betterRet: better.ret,
      betterGain: better.gain,
      worse: worse.symbol,
      worseCost: worse.cost,
      worseRet: worse.ret,
      worseGain: worse.gain,
    });
  }

  if (better.costNum <= worse.costNum) {
    return t('dashboard.pairInsightBetterLowerCost', {
      better: better.symbol,
      betterCost: better.cost,
      betterRet: better.ret,
      betterGain: better.gain,
      worse: worse.symbol,
      worseCost: worse.cost,
      worseRet: worse.ret,
      worseGain: worse.gain,
    });
  }

  return t('dashboard.pairInsightBetterHigherCost', {
    better: better.symbol,
    betterCost: better.cost,
    betterRet: better.ret,
    betterGain: better.gain,
    worse: worse.symbol,
    worseCost: worse.cost,
    worseRet: worse.ret,
    worseGain: worse.gain,
  });
}
