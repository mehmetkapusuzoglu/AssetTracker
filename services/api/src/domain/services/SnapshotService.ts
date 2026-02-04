import { Portfolio } from '../aggregates/Portfolio';
import { PortfolioId } from '../entities/PortfolioId';
import { DateRange } from '../value-objects/DateRange';
import { ValuationSnapshot } from '../entities/ValuationSnapshot';
import { PortfolioRepository } from '../repositories/PortfolioRepository';
import { ValuationSnapshotRepository } from '../repositories/ValuationSnapshotRepository';
import { ValuationService } from './ValuationService';

/**
 * Snapshot Service
 * Creates and manages daily valuation snapshots
 */
export class SnapshotService {
  constructor(
    private portfolioRepository: PortfolioRepository,
    private valuationService: ValuationService,
    private snapshotRepository: ValuationSnapshotRepository
  ) {}

  async createDailySnapshots(date: Date): Promise<void> {
    const portfolios = await this.portfolioRepository.findAll();

    for (const portfolio of portfolios) {
      const snapshot = await this.valuationService.createValuationSnapshot(
        portfolio
      );
      await this.snapshotRepository.save(snapshot);
      await this.portfolioRepository.save(portfolio);
    }
  }

  async getValuationHistory(
    portfolioId: PortfolioId,
    dateRange: DateRange
  ): Promise<ValuationSnapshot[]> {
    return await this.snapshotRepository.findByPortfolioAndDateRange(
      portfolioId,
      dateRange
    );
  }
}
