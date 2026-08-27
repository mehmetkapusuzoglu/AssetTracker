import type {Asset} from '@/types';
import type {CurrencyType, GoldType} from '@/types';
import {fetchMultiplePrices} from '@/services/price-api';
import {getGoldTypes, getGoldDetails} from '@/services/gold-api';
import {getCurrencyTypes, getCurrencyDetails} from '@/services/currency-api';

const SPREAD_ASSET_TYPES = new Set(['gold', 'silver', 'currency']);

export function isSpreadAsset(type: string): boolean {
  return SPREAD_ASSET_TYPES.has(type.toLowerCase());
}

function normalizeLabel(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase('tr-TR')
    .replace(/\s+/g, ' ');
}

export function spreadAssetSellValueInTRY(
  asset: Asset,
  exchangeRates: Map<string, number>,
): number {
  if (asset.currentValueInTRY > 0) {
    return asset.currentValueInTRY;
  }

  const currency = asset.currentCurrency || asset.purchaseCurrency || 'TRY';
  const price =
    asset.currentPrice > 0 ? asset.currentPrice : asset.purchasePrice;
  const value = asset.quantity * price;
  if (currency === 'TRY') {
    return value;
  }

  const rate = exchangeRates.get(`${currency}_TRY`);
  return rate ? value * rate : 0;
}

function spreadLiquidationFromBuyPrice(
  asset: Asset,
  exchangeRates: Map<string, number>,
): number | null {
  const buyPrice =
    asset.currentBuyPrice != null && asset.currentBuyPrice > 0
      ? asset.currentBuyPrice
      : null;
  if (buyPrice == null) {
    return null;
  }

  const currency = asset.currentCurrency || asset.purchaseCurrency || 'TRY';
  const liquidationValue = asset.quantity * buyPrice;
  if (currency === 'TRY') {
    return liquidationValue;
  }

  const rate = exchangeRates.get(`${currency}_TRY`);
  return rate ? liquidationValue * rate : null;
}

export function liquidationValueInTRYForAsset(
  asset: Asset,
  exchangeRates: Map<string, number>,
): number {
  if (isSpreadAsset(asset.type)) {
    const fromBuyPrice = spreadLiquidationFromBuyPrice(asset, exchangeRates);
    if (fromBuyPrice != null && fromBuyPrice > 0) {
      return fromBuyPrice;
    }

    // Never trust stale stored liquidation for spread assets — fallback to sell value
    return spreadAssetSellValueInTRY(asset, exchangeRates);
  }

  // Stocks, funds, crypto, cash — no meaningful bid/ask spread in our quotes
  return spreadAssetSellValueInTRY(asset, exchangeRates);
}

export function enrichAssetMarketQuotes(
  asset: Asset,
  exchangeRates: Map<string, number>,
): Asset {
  const liquidationValueInTRY = liquidationValueInTRYForAsset(
    asset,
    exchangeRates,
  );

  if (isSpreadAsset(asset.type)) {
    const buyPrice =
      asset.currentBuyPrice != null && asset.currentBuyPrice > 0
        ? asset.currentBuyPrice
        : undefined;
    return {
      ...asset,
      currentBuyPrice: buyPrice,
      liquidationValueInTRY,
    };
  }

  return {
    ...asset,
    currentBuyPrice: asset.currentBuyPrice ?? asset.currentPrice,
    liquidationValueInTRY,
  };
}

function findGoldTypeMatch(
  asset: Asset,
  goldTypes: GoldType[],
): GoldType | undefined {
  const symbol = asset.symbol.trim().toUpperCase();
  const name = normalizeLabel(asset.name || '');

  const byKod = goldTypes.find(
    item => item.kod.trim().toUpperCase() === symbol,
  );
  if (byKod) {
    return byKod;
  }

  if (name) {
    const byName = goldTypes.find(item => {
      const labels = [item.widgetAciklama, item.mobilAciklama]
        .map(label => normalizeLabel(label || ''))
        .filter(Boolean);
      return labels.some(
        label => label === name || label.includes(name) || name.includes(label),
      );
    });
    if (byName) {
      return byName;
    }
  }

  return undefined;
}

function findCurrencyTypeMatch(
  asset: Asset,
  currencyTypes: CurrencyType[],
): CurrencyType | undefined {
  const symbol = asset.symbol.trim().toUpperCase();
  const name = normalizeLabel(asset.name || '');

  const byKod = currencyTypes.find(
    item => item.kod.trim().toUpperCase() === symbol,
  );
  if (byKod) {
    return byKod;
  }

  if (name) {
    const byName = currencyTypes.find(item => {
      const labels = [item.widgetAciklama, item.mobilAciklama, item.aciklama]
        .map(label => normalizeLabel(label || ''))
        .filter(Boolean);
      return labels.some(
        label => label === name || label.includes(name) || name.includes(label),
      );
    });
    if (byName) {
      return byName;
    }
  }

  return undefined;
}

export function applyDealerQuoteToAsset(
  asset: Asset,
  sellPrice: number,
  buyPrice: number,
): Asset {
  const sell = sellPrice > 0 ? sellPrice : asset.currentPrice;
  const buy = buyPrice > 0 ? buyPrice : sell;
  return {
    ...asset,
    currentPrice: sell,
    currentBuyPrice: buy,
    currentCurrency: asset.currentCurrency || 'TRY',
    currentValue: asset.quantity * sell,
    currentValueInTRY: asset.quantity * sell,
  };
}

export function sumAssetLiquidationValueInTRY(
  assetList: Asset[],
  exchangeRates: Map<string, number>,
): number {
  return assetList.reduce(
    (sum, asset) => sum + liquidationValueInTRYForAsset(asset, exchangeRates),
    0,
  );
}

/** Backfill dealer buy (alış) quotes — web portfolio parity. */
export async function backfillDealerBuyQuotes(
  assets: Asset[],
  exchangeRates: Map<string, number>,
): Promise<Asset[]> {
  const needsQuote = assets.filter(
    asset =>
      isSpreadAsset(asset.type) &&
      (!asset.currentBuyPrice || asset.currentBuyPrice <= 0) &&
      asset.currentPrice > 0,
  );

  let withQuotes = assets;

  if (needsQuote.length > 0) {
    try {
      const prices = await fetchMultiplePrices(
        needsQuote.map(asset => ({type: asset.type, symbol: asset.symbol})),
      );

      withQuotes = withQuotes.map(asset => {
        if (
          !isSpreadAsset(asset.type) ||
          (asset.currentBuyPrice && asset.currentBuyPrice > 0)
        ) {
          return asset;
        }

        const key = `${asset.type.toUpperCase()}:${asset.symbol.toUpperCase()}`;
        const quote = prices.get(key);
        if (!quote || !(quote.buyValue > 0)) {
          return asset;
        }

        return applyDealerQuoteToAsset(asset, quote.value, quote.buyValue);
      });
    } catch (error) {
      console.error('Error backfilling dealer buy quotes (bulk):', error);
    }

    const stillNeedGold = withQuotes.filter(
      asset =>
        asset.type.toLowerCase() === 'gold' &&
        (!asset.currentBuyPrice || asset.currentBuyPrice <= 0),
    );

    if (stillNeedGold.length > 0) {
      try {
        const goldTypes = await getGoldTypes();
        withQuotes = withQuotes.map(asset => {
          if (
            asset.type.toLowerCase() !== 'gold' ||
            (asset.currentBuyPrice && asset.currentBuyPrice > 0)
          ) {
            return asset;
          }

          const match = findGoldTypeMatch(asset, goldTypes);
          if (!match || !(match.alisNumeric > 0)) {
            return asset;
          }

          return applyDealerQuoteToAsset(
            asset,
            match.satisNumeric > 0 ? match.satisNumeric : asset.currentPrice,
            match.alisNumeric,
          );
        });

        const stillNeedGoldDetails = withQuotes.filter(
          asset =>
            asset.type.toLowerCase() === 'gold' &&
            (!asset.currentBuyPrice || asset.currentBuyPrice <= 0) &&
            asset.symbol.trim(),
        );
        const uniqueGoldSymbols = Array.from(
          new Set(
            stillNeedGoldDetails.map(asset =>
              asset.symbol.trim().toUpperCase(),
            ),
          ),
        );

        const goldDetailsBySymbol = new Map<string, GoldType>();
        await Promise.all(
          uniqueGoldSymbols.map(async symbol => {
            const details = await getGoldDetails(symbol);
            if (details) {
              goldDetailsBySymbol.set(symbol, details);
            }
          }),
        );

        if (goldDetailsBySymbol.size > 0) {
          withQuotes = withQuotes.map(asset => {
            if (
              asset.type.toLowerCase() !== 'gold' ||
              (asset.currentBuyPrice && asset.currentBuyPrice > 0)
            ) {
              return asset;
            }

            const details = goldDetailsBySymbol.get(
              asset.symbol.trim().toUpperCase(),
            );
            if (!details || !(details.alisNumeric > 0)) {
              return asset;
            }

            return applyDealerQuoteToAsset(
              asset,
              details.satisNumeric > 0
                ? details.satisNumeric
                : asset.currentPrice,
              details.alisNumeric,
            );
          });
        }
      } catch (error) {
        console.error('Error backfilling gold buy quotes:', error);
      }
    }

    const stillNeedCurrency = withQuotes.filter(
      asset =>
        asset.type.toLowerCase() === 'currency' &&
        (!asset.currentBuyPrice || asset.currentBuyPrice <= 0),
    );

    if (stillNeedCurrency.length > 0) {
      try {
        const currencyTypes = await getCurrencyTypes();
        withQuotes = withQuotes.map(asset => {
          if (
            asset.type.toLowerCase() !== 'currency' ||
            (asset.currentBuyPrice && asset.currentBuyPrice > 0)
          ) {
            return asset;
          }

          const match = findCurrencyTypeMatch(asset, currencyTypes);
          if (!match || !(match.alisNumeric > 0)) {
            return asset;
          }

          return applyDealerQuoteToAsset(
            asset,
            match.satisNumeric > 0 ? match.satisNumeric : asset.currentPrice,
            match.alisNumeric,
          );
        });

        const stillNeedCurrencyDetails = withQuotes.filter(
          asset =>
            asset.type.toLowerCase() === 'currency' &&
            (!asset.currentBuyPrice || asset.currentBuyPrice <= 0) &&
            asset.symbol.trim(),
        );
        const uniqueCurrencySymbols = Array.from(
          new Set(
            stillNeedCurrencyDetails.map(asset =>
              asset.symbol.trim().toUpperCase(),
            ),
          ),
        );

        const currencyDetailsBySymbol = new Map<string, CurrencyType>();
        await Promise.all(
          uniqueCurrencySymbols.map(async symbol => {
            const details = await getCurrencyDetails(symbol);
            if (details) {
              currencyDetailsBySymbol.set(symbol, details);
            }
          }),
        );

        if (currencyDetailsBySymbol.size > 0) {
          withQuotes = withQuotes.map(asset => {
            if (
              asset.type.toLowerCase() !== 'currency' ||
              (asset.currentBuyPrice && asset.currentBuyPrice > 0)
            ) {
              return asset;
            }

            const details = currencyDetailsBySymbol.get(
              asset.symbol.trim().toUpperCase(),
            );
            if (!details || !(details.alisNumeric > 0)) {
              return asset;
            }

            return applyDealerQuoteToAsset(
              asset,
              details.satisNumeric > 0
                ? details.satisNumeric
                : asset.currentPrice,
              details.alisNumeric,
            );
          });
        }
      } catch (error) {
        console.error('Error backfilling currency buy quotes:', error);
      }
    }
  }

  return withQuotes.map(asset => enrichAssetMarketQuotes(asset, exchangeRates));
}
