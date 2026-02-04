import { AssetIdentifier } from '../value-objects/AssetIdentifier';
import { Price } from '../value-objects/Price';
import { MarketPriceRepository } from '../repositories/MarketPriceRepository';
import { PortfolioRepository } from '../repositories/PortfolioRepository';
import { MarketPrice } from '../entities/MarketPrice';
import { MarketPriceId } from '../entities/MarketPriceId';

/**
 * Price Update Service
 * Handles market price updates and propagates to portfolios
 */
export class PriceUpdateService {
  constructor(
    private marketPriceRepository: MarketPriceRepository,
    private portfolioRepository: PortfolioRepository
  ) {}

  async updateMarketPrice(
    identifier: AssetIdentifier,
    newPrice: Price,
    source: string
  ): Promise<void> {
    const existingPrice = await this.marketPriceRepository.findByIdentifier(
      identifier
    );

    if (existingPrice) {
      existingPrice.update(newPrice);
      await this.marketPriceRepository.save(existingPrice);
    } else {
      const marketPrice = MarketPrice.create(
        MarketPriceId.generate(),
        identifier,
        newPrice,
        source
      );
      await this.marketPriceRepository.save(marketPrice);
    }

    // Propagate to all portfolios containing this asset
    await this.propagatePriceToPortfolios(identifier, newPrice);
  }

  private async propagatePriceToPortfolios(
    identifier: AssetIdentifier,
    price: Price
  ): Promise<void> {
    const portfolios = await this.portfolioRepository.findByAssetIdentifier(
      identifier
    );

    for (const portfolio of portfolios) {
      const assets = portfolio.findAssetsByIdentifier(identifier);

      for (const asset of assets) {
        portfolio.updateAssetPrice(asset.id, price);
      }

      await this.portfolioRepository.save(portfolio);
    }
  }
}
