import { PriceProviderFactory } from '../../application/valuation/providers/PriceProviderFactory';
import { MarketPriceProvider } from '../../application/valuation/providers/MarketPriceProvider';
import { AssetType } from '../../domain/value-objects/AssetIdentifier';
import { AltinkaynakGoldProvider } from './AltinkaynakGoldProvider';
import { AltinkaynakCurrencyProvider } from './AltinkaynakCurrencyProvider';
// TwelveDataProvider removed - stocks now use BIST API via stock controller

/**
 * Implementation of PriceProviderFactory
 * Registers real API providers
 */
export class PriceProviderFactoryImpl implements PriceProviderFactory {
  private providers: Map<AssetType, MarketPriceProvider[]> = new Map();
  private fallbackProviders: Map<AssetType, MarketPriceProvider[]> = new Map();

  constructor() {
    this.initializeProviders();
  }

  private initializeProviders() {
    // Gold/Silver providers
    const goldProvider = new AltinkaynakGoldProvider();
    this.registerProvider(AssetType.GOLD, goldProvider);
    this.registerProvider(AssetType.SILVER, goldProvider); // Can use same provider

    // Currency providers
    const currencyProvider = new AltinkaynakCurrencyProvider();
    this.registerProvider(AssetType.CURRENCY, currencyProvider);
    this.registerProvider(AssetType.CASH, currencyProvider); // Cash uses currency provider

    // Stock/Index providers - REMOVED TwelveDataProvider
    // Stock prices are now handled via BIST API in stock.controller and price.controller
    // No provider registration needed for STOCK type
  }

  getProvider(assetType: AssetType): MarketPriceProvider {
    const providers = this.providers.get(assetType);
    if (!providers || providers.length === 0) {
      throw new Error(`No provider registered for asset type: ${assetType}`);
    }
    return providers[0]; // Return primary provider
  }

  getAllProviders(): MarketPriceProvider[] {
    const allProviders: MarketPriceProvider[] = [];
    for (const providers of this.providers.values()) {
      allProviders.push(...providers);
    }
    return allProviders;
  }

  registerProvider(assetType: AssetType, provider: MarketPriceProvider): void {
    if (!this.providers.has(assetType)) {
      this.providers.set(assetType, []);
    }
    this.providers.get(assetType)!.push(provider);
  }

  registerFallbackProvider(
    assetType: AssetType,
    provider: MarketPriceProvider
  ): void {
    if (!this.fallbackProviders.has(assetType)) {
      this.fallbackProviders.set(assetType, []);
    }
    this.fallbackProviders.get(assetType)!.push(provider);
  }

  getProvidersWithFallback(assetType: AssetType): MarketPriceProvider[] {
    const primary = this.providers.get(assetType) || [];
    const fallback = this.fallbackProviders.get(assetType) || [];
    return [...primary, ...fallback];
  }
}
