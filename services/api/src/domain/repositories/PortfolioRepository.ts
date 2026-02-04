import { Portfolio } from '../aggregates/Portfolio';
import { PortfolioId } from '../entities/PortfolioId';
import { UserId } from '../entities/UserId';
import { AssetIdentifier } from '../value-objects/AssetIdentifier';

/**
 * Portfolio Repository Interface
 * Defines data access operations for Portfolio aggregate
 */
export interface PortfolioRepository {
  findById(id: PortfolioId): Promise<Portfolio | null>;
  findByOwner(ownerId: UserId): Promise<Portfolio[]>;
  findByAssetIdentifier(identifier: AssetIdentifier): Promise<Portfolio[]>;
  findAll(): Promise<Portfolio[]>;
  save(portfolio: Portfolio): Promise<void>;
  delete(id: PortfolioId): Promise<void>;
}
