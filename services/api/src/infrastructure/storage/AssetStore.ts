/**
 * In-memory asset store
 * TODO: Replace with database implementation
 */

export interface AssetData {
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
  gain: number;
  gainPercent: number;
  gainInTRY: number;
}

class AssetStore {
  private assets: Map<string, AssetData> = new Map();

  getAll(): AssetData[] {
    return Array.from(this.assets.values());
  }

  getById(id: string): AssetData | undefined {
    return this.assets.get(id);
  }

  create(asset: Omit<AssetData, 'id'>): AssetData {
    const id = Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9);
    const newAsset: AssetData = {
      id,
      ...asset,
      // Initialize calculated fields if not provided
      currentPrice: asset.currentPrice ?? asset.purchasePrice,
      currentCurrency: asset.currentCurrency ?? asset.purchaseCurrency,
      currentValue: asset.currentValue ?? asset.quantity * asset.purchasePrice,
      currentValueInTRY: asset.currentValueInTRY ?? 0,
      gain: asset.gain ?? 0,
      gainPercent: asset.gainPercent ?? 0,
      gainInTRY: asset.gainInTRY ?? 0,
    };
    this.assets.set(id, newAsset);
    return newAsset;
  }

  update(id: string, updates: Partial<AssetData>): AssetData | null {
    const existing = this.assets.get(id);
    if (!existing) {
      return null;
    }
    const updated = { ...existing, ...updates, id }; // Ensure id doesn't change
    this.assets.set(id, updated);
    return updated;
  }

  delete(id: string): boolean {
    return this.assets.delete(id);
  }
}

// Singleton instance
export const assetStore = new AssetStore();
