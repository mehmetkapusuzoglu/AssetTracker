import { AssetType } from '../../../domain/value-objects/AssetIdentifier';
import { MarketPriceProvider } from './MarketPriceProvider';

/**
 * Factory for creating appropriate price providers
 */
export interface PriceProviderFactory {
  /**
   * Get provider for asset type
   */
  getProvider(assetType: AssetType): MarketPriceProvider;

  /**
   * Get all providers
   */
  getAllProviders(): MarketPriceProvider[];

  /**
   * Register a provider
   */
  registerProvider(assetType: AssetType, provider: MarketPriceProvider): void;

  /**
   * Get primary and fallback providers for asset type
   */
  getProvidersWithFallback(assetType: AssetType): MarketPriceProvider[];
}

/**
 * Implementation of PriceProviderFactory
 */
export class PriceProviderFactoryImpl implements PriceProviderFactory {
  private providers: Map<AssetType, MarketPriceProvider[]> = new Map();
  private fallbackProviders: Map<AssetType, MarketPriceProvider[]> = new Map();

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
