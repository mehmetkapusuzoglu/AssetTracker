import { Portfolio } from '../../domain/aggregates/Portfolio';
import { Currency } from '../../domain/value-objects/Currency';
import { GainCalculation, TimePeriod } from './types';

/**
 * Service for calculating gains over time periods
 */
export interface GainCalculationService {
  /**
   * Calculate daily gain
   */
  calculateDailyGain(
    portfolio: Portfolio,
    baseCurrency: Currency,
    date?: Date
  ): Promise<GainCalculation>;

  /**
   * Calculate weekly gain
   */
  calculateWeeklyGain(
    portfolio: Portfolio,
    baseCurrency: Currency,
    weekEndDate?: Date
  ): Promise<GainCalculation>;

  /**
   * Calculate monthly gain
   */
  calculateMonthlyGain(
    portfolio: Portfolio,
    baseCurrency: Currency,
    monthEndDate?: Date
  ): Promise<GainCalculation>;

  /**
   * Calculate gain for custom period
   */
  calculateGainForPeriod(
    portfolio: Portfolio,
    startDate: Date,
    endDate: Date,
    baseCurrency: Currency
  ): Promise<GainCalculation>;
}
