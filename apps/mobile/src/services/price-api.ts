import {apiClient} from './client';
import type {PriceResponse, PriceWithCurrency} from '@/types';

export type {PriceResponse, PriceWithCurrency};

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

export async function fetchMultiplePrices(
  assets: Array<{type: string; symbol: string}>,
): Promise<Map<string, PriceWithCurrency>> {
  const prices = new Map<string, PriceWithCurrency>();
  const uniqueAssets: Array<{type: string; symbol: string}> = [];
  const seen = new Set<string>();

  for (const a of assets) {
    const key = `${a.type.toUpperCase()}:${a.symbol.toUpperCase()}`;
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
    );
    if (data.prices && Array.isArray(data.prices)) {
      data.prices.forEach(item => {
        const key = `${item.type.toUpperCase()}:${item.symbol.toUpperCase()}`;
        prices.set(key, {
          value: item.price.value,
          currency: item.price.currency,
        });
      });
    }
  } catch (error) {
    console.error('Error fetching bulk prices:', error);
  }

  return prices;
}
