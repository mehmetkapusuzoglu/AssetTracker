import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../client';

export interface Asset {
  id: string;
  type: string;
  symbol: string;
  name: string;
  quantity: number;
  purchasePrice: number;
  purchaseCurrency: string;
  purchaseDate: string;
  currentPrice: number;
  currentCurrency: string;
  currentValue: number;
  currentValueInTRY: number;
  /** Dealer buy (alış / bozdurma) unit price from last market refresh. */
  currentBuyPrice?: number;
  /** Portfolio value at current buy quotes (TRY). */
  liquidationValueInTRY?: number;
  gain: number;
  gainPercent: number;
  gainInTRY: number;
}

export interface CreateAssetDto {
  type: string;
  symbol: string;
  name: string;
  quantity: number;
  purchasePrice: number;
  purchaseCurrency: string;
  purchaseDate: string;
}

export interface UpdateAssetDto {
  type?: string;
  symbol?: string;
  name?: string;
  quantity?: number;
  purchasePrice?: number;
  purchaseCurrency?: string;
  purchaseDate?: string;
  currentPrice?: number;
  currentCurrency?: string;
  currentValue?: number;
  currentValueInTRY?: number;
  currentBuyPrice?: number;
  liquidationValueInTRY?: number;
  gain?: number;
  gainPercent?: number;
  gainInTRY?: number;
}

/**
 * Get all assets
 */
export function useAssets() {
  return useQuery<{ assets: Asset[] }>({
    queryKey: ['assets'],
    queryFn: async () => {
      try {
        const response = await apiClient.get<{ assets: Asset[] }>('/api/v1/assets');
        // If API returns empty array, try localStorage
        if (!response || !response.assets || response.assets.length === 0) {
          if (typeof window !== 'undefined') {
            const stored = localStorage.getItem('portfolio_assets');
            if (stored) {
              const parsed = JSON.parse(stored);
              return { assets: Array.isArray(parsed) ? parsed : [] };
            }
          }
          return { assets: [] };
        }
        return response;
      } catch (error) {
        console.warn('API failed, falling back to localStorage:', error);
        // Fallback to localStorage if API fails
        if (typeof window !== 'undefined') {
          const stored = localStorage.getItem('portfolio_assets');
          if (stored) {
            try {
              const parsed = JSON.parse(stored);
              return { assets: Array.isArray(parsed) ? parsed : [] };
            } catch (parseError) {
              console.error('Error parsing localStorage data:', parseError);
            }
          }
        }
        // Return empty array instead of throwing to prevent query from failing
        return { assets: [] };
      }
    },
    staleTime: 30000, // 30 seconds
    retry: false, // Don't retry on error, use localStorage fallback instead
  });
}

/**
 * Get asset by ID
 */
export function useAsset(id: string) {
  return useQuery<Asset>({
    queryKey: ['assets', id],
    queryFn: () => apiClient.get<Asset>(`/api/v1/assets/${id}`),
    enabled: !!id,
  });
}

/**
 * Create a new asset
 */
export function useCreateAsset() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (asset: CreateAssetDto) => {
      try {
        const created = await apiClient.post<Asset>('/api/v1/assets', asset);
        // Also save to localStorage as fallback
        if (typeof window !== 'undefined') {
          const stored = localStorage.getItem('portfolio_assets');
          const existing = stored ? JSON.parse(stored) : [];
          existing.push(created);
          localStorage.setItem('portfolio_assets', JSON.stringify(existing));
          window.dispatchEvent(new Event('portfolio_assets_updated'));
        }
        return created;
      } catch (error) {
        // If API fails, save to localStorage only
        const fallbackAsset: Asset = {
          id: Date.now().toString(),
          ...asset,
          currentPrice: asset.purchasePrice,
          currentCurrency: asset.purchaseCurrency,
          currentValue: asset.quantity * asset.purchasePrice,
          currentValueInTRY: 0,
          gain: 0,
          gainPercent: 0,
          gainInTRY: 0,
        };
        if (typeof window !== 'undefined') {
          const stored = localStorage.getItem('portfolio_assets');
          const existing = stored ? JSON.parse(stored) : [];
          existing.push(fallbackAsset);
          localStorage.setItem('portfolio_assets', JSON.stringify(existing));
          window.dispatchEvent(new Event('portfolio_assets_updated'));
        }
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
    },
  });
}

/**
 * Update an asset
 */
export function useUpdateAsset() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateAssetDto }) => {
      try {
        const updated = await apiClient.patch<Asset>(`/api/v1/assets/${id}`, data);
        // Also update localStorage
        if (typeof window !== 'undefined') {
          const stored = localStorage.getItem('portfolio_assets');
          if (stored) {
            const existing: Asset[] = JSON.parse(stored);
            const index = existing.findIndex(a => a.id === id);
            if (index !== -1) {
              existing[index] = { ...existing[index], ...updated };
              localStorage.setItem('portfolio_assets', JSON.stringify(existing));
              window.dispatchEvent(new Event('portfolio_assets_updated'));
            }
          }
        }
        return updated;
      } catch (error) {
        // If API fails, update localStorage only
        if (typeof window !== 'undefined') {
          const stored = localStorage.getItem('portfolio_assets');
          if (stored) {
            const existing: Asset[] = JSON.parse(stored);
            const index = existing.findIndex(a => a.id === id);
            if (index !== -1) {
              existing[index] = { ...existing[index], ...data };
              localStorage.setItem('portfolio_assets', JSON.stringify(existing));
              window.dispatchEvent(new Event('portfolio_assets_updated'));
            }
          }
        }
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
    },
  });
}

/**
 * Delete an asset (API when available, always sync localStorage for local-first UX)
 */
export function useDeleteAsset() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      let apiError: unknown = null;

      try {
        await apiClient.delete(`/api/v1/assets/${id}`);
      } catch (error) {
        // Local-only portfolios often have no matching API row — keep going with localStorage
        apiError = error;
        console.warn('API delete failed, removing from localStorage only:', error);
      }

      if (typeof window !== 'undefined') {
        const stored = localStorage.getItem('portfolio_assets');
        const existing: Asset[] = stored ? JSON.parse(stored) : [];
        const filtered = existing.filter((a) => a.id !== id);
        localStorage.setItem('portfolio_assets', JSON.stringify(filtered));
        window.dispatchEvent(new Event('portfolio_assets_updated'));
      }

      // Only fail the mutation if we could not update local storage either
      // (API failure alone is OK for local-first mode)
      return { id, apiError: apiError ? String(apiError) : null };
    },
    onSuccess: (_result, id) => {
      queryClient.setQueryData<{ assets: Asset[] }>(['assets'], (prev) => ({
        assets: (prev?.assets || []).filter((a) => a.id !== id),
      }));
      queryClient.invalidateQueries({ queryKey: ['assets'] });
    },
  });
}
