import {apiClient} from './client';
import {getCurrencyDetails} from './currency-api';
import {getCryptoPrice} from './crypto-api';
import {getFundPrice} from './fund-api';
import type {PriceResponse, PriceWithCurrency} from '@/types';

export type {PriceResponse, PriceWithCurrency};

function priceKey(type: string, symbol: string): string {
  return `${type.toUpperCase()}:${symbol.toUpperCase()}`;
}

export async function fetchCurrentPrice(
  type: string,
  symbol: string,
): Promise<number | null> {
  try {
    const data = await apiClient.get<PriceResponse>(
      `/api/v1/prices/current?type=${type}&symbol=${symbol}`,
    );
    return data.price.value;
  } catch (error) {
    console.error(`Error fetching price for ${symbol}:`, error);
    return null;
  }
}

async function fillMissingPrices(
  missing: Array<{type: string; symbol: string}>,
  prices: Map<string, PriceWithCurrency>,
): Promise<void> {
  if (missing.length === 0) return;

  await Promise.all(
    missing.map(async asset => {
      const type = asset.type.toUpperCase();
      const key = priceKey(asset.type, asset.symbol);
      try {
        if (type === 'FUND') {
          const quote = await getFundPrice(asset.symbol);
          if (quote?.son_fiyat != null && Number(quote.son_fiyat) > 0) {
            const value = Number(quote.son_fiyat);
            prices.set(key, {value, buyValue: value, currency: 'TRY'});
          }
          return;
        }

        if (type === 'CRYPTO') {
          const quote = await getCryptoPrice(asset.symbol);
          if (quote?.last_price != null && Number(quote.last_price) > 0) {
            const currency =
              String(quote.quote_asset || '').toUpperCase() === 'TRY'
                ? 'TRY'
                : 'USD';
            const value = Number(quote.last_price);
            prices.set(key, {value, buyValue: value, currency});
          }
          return;
        }

        if (type === 'CASH') {
          if (asset.symbol.toUpperCase() === 'TRY') {
            prices.set(key, {value: 1, buyValue: 1, currency: 'TRY'});
            return;
          }
          const details = await getCurrencyDetails(asset.symbol);
          if (details?.satisNumeric != null && details.satisNumeric > 0) {
            const value = details.satisNumeric;
            const buyValue =
              details.alisNumeric > 0 ? details.alisNumeric : value;
            prices.set(key, {value, buyValue, currency: 'TRY'});
          }
        }
      } catch (error) {
        console.error(`Error filling price for ${key}:`, error);
      }
    }),
  );
}

export async function fetchMultiplePrices(
  assets: Array<{type: string; symbol: string}>,
): Promise<Map<string, PriceWithCurrency>> {
  const prices = new Map<string, PriceWithCurrency>();
  const uniqueAssets: Array<{type: string; symbol: string}> = [];
  const seen = new Set<string>();

  for (const a of assets) {
    const key = priceKey(a.type, a.symbol);
    if (seen.has(key)) continue;
    seen.add(key);
    uniqueAssets.push({type: a.type, symbol: a.symbol});
  }

  if (uniqueAssets.length === 0) return prices;

  try {
    const data = await apiClient.post<{prices?: PriceResponse[]}>(
      '/api/v1/prices/bulk',
      {
        assets: uniqueAssets.map(a => ({
          type: a.type.toUpperCase(),
          symbol: a.symbol.toUpperCase(),
        })),
      },
      {timeout: 45000},
    );
    if (data.prices && Array.isArray(data.prices)) {
      data.prices.forEach(item => {
        const key = priceKey(item.type, item.symbol);
        prices.set(key, {
          value: item.price.value,
          buyValue: item.price.buyValue ?? item.price.value,
          currency: item.price.currency,
        });
      });
    }
  } catch (error) {
    console.error('Error fetching bulk prices:', error);
  }

  const missing = uniqueAssets.filter(
    a => !prices.has(priceKey(a.type, a.symbol)),
  );
  await fillMissingPrices(missing, prices);

  return prices;
}
