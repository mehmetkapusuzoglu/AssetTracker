import type {Asset} from '@/types';
import {
  backfillDealerBuyQuotes,
  enrichAssetMarketQuotes,
  sumAssetLiquidationValueInTRY,
} from '@/utils/market-quotes';

export function formatCurrency(
  value: number,
  currency: string = 'TRY',
  locale = 'tr-TR',
): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

export function formatPercent(value: number, digits = 2): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(digits)}%`;
}

export function convertAmount(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
  rates: Map<string, number>,
): number {
  if (fromCurrency === toCurrency) return amount;
  if (fromCurrency === 'TRY') {
    const direct = rates.get(`TRY_${toCurrency}`);
    if (direct) return amount * direct;
    const rate = rates.get(`${toCurrency}_TRY`);
    if (rate && rate > 0) return amount / rate;
    return amount;
  }
  if (toCurrency === 'TRY') {
    const rate = rates.get(`${fromCurrency}_TRY`);
    if (rate) return amount * rate;
    return amount;
  }
  const fromTry = rates.get(`${fromCurrency}_TRY`);
  const toTry = rates.get(`${toCurrency}_TRY`);
  if (fromTry && toTry && toTry > 0) {
    return (amount * fromTry) / toTry;
  }
  return amount;
}

export function convertToTRYSync(
  amount: number,
  fromCurrency: string,
  rates: Map<string, number>,
): number {
  return convertAmount(amount, fromCurrency, 'TRY', rates);
}

/** Web `convertFromTRY` equivalent */
export function convertFromTRY(
  amountInTRY: number,
  toCurrency: string,
  rates: Map<string, number>,
): number {
  return convertAmount(amountInTRY, 'TRY', toCurrency, rates);
}

/**
 * Display-aware formatter (web dashboard/portfolio parity):
 * converts into `selectedCurrency` using TRY as pivot.
 */
export function formatCurrencyForDisplay(
  value: number,
  valueCurrency: string,
  selectedCurrency: string,
  rates: Map<string, number>,
  locale = 'tr-TR',
): string {
  let displayValue = value;
  let displayCurrency = valueCurrency;

  if (valueCurrency === selectedCurrency) {
    displayCurrency = selectedCurrency;
  } else {
    if (valueCurrency !== 'TRY') {
      displayValue = convertToTRYSync(value, valueCurrency, rates);
    }
    if (selectedCurrency !== 'TRY') {
      displayValue = convertFromTRY(displayValue, selectedCurrency, rates);
    }
    displayCurrency = selectedCurrency;
  }

  return formatCurrency(displayValue, displayCurrency, locale);
}

/** Normalize crypto holdings to USD (web portfolio `fixCryptoAssets`). */
export function fixCryptoAssets(
  assets: Asset[],
  rates: Map<string, number>,
): Asset[] {
  const usdRate = rates.get('USD_TRY') || 1;

  return assets.map(asset => {
    if (asset.type.toLowerCase() !== 'crypto') return asset;

    let purchasePrice = asset.purchasePrice;
    const purchaseCurrency = asset.purchaseCurrency || 'USD';
    const isLikelyUSD = purchasePrice > 100 && usdRate > 1;

    if (purchaseCurrency === 'TRY' && !isLikelyUSD && usdRate > 1) {
      purchasePrice = purchasePrice / usdRate;
    }

    let currentPrice = asset.currentPrice;
    const currentCurrency = asset.currentCurrency || 'USD';
    if (currentCurrency === 'TRY' && usdRate > 1) {
      currentPrice = currentPrice / usdRate;
    }

    const currentValue = asset.quantity * currentPrice;
    const purchaseValue = asset.quantity * purchasePrice;
    const gain = currentValue - purchaseValue;
    const gainPercent =
      purchasePrice > 0 ? ((currentPrice - purchasePrice) / purchasePrice) * 100 : 0;
    const currentValueInTRY = convertToTRYSync(currentValue, 'USD', rates);
    const purchaseValueInTRY = convertToTRYSync(purchaseValue, 'USD', rates);

    return {
      ...asset,
      purchasePrice,
      purchaseCurrency: 'USD',
      currentPrice,
      currentCurrency: 'USD',
      currentValue,
      currentValueInTRY,
      gain,
      gainPercent,
      gainInTRY: currentValueInTRY - purchaseValueInTRY,
    };
  });
}

export function calculateAssetGains(
  assets: Asset[],
  rates: Map<string, number>,
): Asset[] {
  return assets.map(asset => {
    const currentPrice =
      asset.currentPrice > 0 ? asset.currentPrice : asset.purchasePrice;
    const currentCurrency = asset.currentCurrency || asset.purchaseCurrency;
    const purchaseCurrency = asset.purchaseCurrency || 'TRY';

    const currentValue =
      asset.currentValue > 0
        ? asset.currentValue
        : asset.quantity * currentPrice;
    const purchaseValue = asset.quantity * asset.purchasePrice;
    const gain = currentValue - purchaseValue;
    const gainPercent = purchaseValue > 0 ? (gain / purchaseValue) * 100 : 0;

    const hasPurchaseRate =
      purchaseCurrency === 'TRY' || rates.has(`${purchaseCurrency}_TRY`);
    const hasCurrentRate =
      !currentCurrency ||
      currentCurrency === 'TRY' ||
      rates.has(`${currentCurrency}_TRY`);

    if (
      (!hasPurchaseRate || !hasCurrentRate) &&
      typeof asset.currentValueInTRY === 'number' &&
      asset.currentValueInTRY > 0 &&
      typeof asset.gainInTRY === 'number'
    ) {
      return {
        ...asset,
        currentPrice,
        currentCurrency,
        currentValue,
        currentValueInTRY: asset.currentValueInTRY,
        gain,
        gainPercent,
        gainInTRY: asset.gainInTRY,
      };
    }

    const currentValueInTRY = convertToTRYSync(
      currentValue,
      currentCurrency,
      rates,
    );
    const purchaseValueInTRY = convertToTRYSync(
      purchaseValue,
      purchaseCurrency,
      rates,
    );
    const gainInTRY = currentValueInTRY - purchaseValueInTRY;

    return {
      ...asset,
      currentPrice,
      currentCurrency,
      currentValue,
      currentValueInTRY,
      gain,
      gainPercent,
      gainInTRY,
    };
  });
}

/** Apply crypto fixes then recompute gains — preferred entry for store. */
export function normalizePortfolioAssets(
  assets: Asset[],
  rates: Map<string, number>,
): Asset[] {
  return calculateAssetGains(fixCryptoAssets(assets, rates), rates).map(asset =>
    enrichAssetMarketQuotes(asset, rates),
  );
}

export {backfillDealerBuyQuotes};

export function portfolioTotals(
  assets: Asset[],
  rates: Map<string, number>,
) {
  const totalValue = assets.reduce(
    (sum, a) => sum + (a.currentValueInTRY || 0),
    0,
  );
  const totalGain = assets.reduce((sum, a) => sum + (a.gainInTRY || 0), 0);
  const totalCost = totalValue - totalGain;
  const gainPercent = totalCost > 0 ? (totalGain / totalCost) * 100 : 0;
  const totalPurchaseValueAtCurrentBuyPrice = sumAssetLiquidationValueInTRY(
    assets,
    rates,
  );
  return {
    totalValue,
    totalGain,
    totalCost,
    gainPercent,
    totalPurchaseValueAtCurrentBuyPrice,
  };
}

export function allocationByType(
  assets: Asset[],
): Array<{type: string; value: number; percent: number}> {
  const map = new Map<string, number>();
  let total = 0;
  for (const a of assets) {
    const t = a.type.toLowerCase();
    const v = a.currentValueInTRY || 0;
    map.set(t, (map.get(t) || 0) + v);
    total += v;
  }
  return Array.from(map.entries())
    .map(([type, value]) => ({
      type,
      value,
      percent: total > 0 ? (value / total) * 100 : 0,
    }))
    .sort((a, b) => b.value - a.value);
}

export function buildAssetCalcs(assets: Asset[]) {
  return assets.map(asset => {
    const currentValueTRY = asset.currentValueInTRY || 0;
    const purchaseValueTRY =
      typeof asset.gainInTRY === 'number'
        ? currentValueTRY - asset.gainInTRY
        : asset.quantity * asset.purchasePrice;
    return {asset, currentValueTRY, purchaseValueTRY};
  });
}
