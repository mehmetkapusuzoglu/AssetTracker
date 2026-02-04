import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../client';

export interface Portfolio {
  id: string;
  name: string;
  totalValue: number;
  currency: string;
  dailyChange?: number;
  dailyChangePercent?: number;
}

export interface PortfolioDetail extends Portfolio {
  assets: Array<{
    id: string;
    type: string;
    symbol: string;
    name: string;
    quantity: number;
    currentPrice: number;
    currentValue: number;
  }>;
}

/**
 * Get all portfolios
 */
export function usePortfolios() {
  return useQuery<{ portfolios: Portfolio[] }>({
    queryKey: ['portfolios'],
    queryFn: () => apiClient.get('/api/v1/portfolios'),
  });
}

/**
 * Get portfolio by ID
 */
export function usePortfolio(id: string) {
  return useQuery<PortfolioDetail>({
    queryKey: ['portfolios', id],
    queryFn: () => apiClient.get(`/api/v1/portfolios/${id}`),
    enabled: !!id,
  });
}
