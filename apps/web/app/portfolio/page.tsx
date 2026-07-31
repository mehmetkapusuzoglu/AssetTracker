'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useI18n } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import { useCurrency } from '@/lib/currency';
import { Navigation } from '@/components/Navigation';
import { fetchMultiplePrices, PriceWithCurrency } from '@/lib/price-api';
import { getAllExchangeRates, getExchangeRate } from '@/lib/exchange-rates';
import { searchStockSymbols, getStockDetails, StockSymbol } from '@/lib/stock-api';
import { getGoldTypes, getGoldDetails, GoldType } from '@/lib/gold-api';
import { getCurrencyTypes, getCurrencyDetails, CurrencyType } from '@/lib/currency-api';
import { getFundList, getFundPrice, Fund, FundPrice } from '@/lib/fund-api';
import { getSilverData, SilverType } from '@/lib/silver-api';
import { getCryptoList, getCryptoPrice, Crypto, CryptoPrice } from '@/lib/crypto-api';
import { sendValuationNotification, requestNotificationPermission, registerServiceWorker } from '@/lib/notifications';
import { useAssets, useCreateAsset, useUpdateAsset, useDeleteAsset, Asset } from '@asset-tracker/api-client';
import { useToast } from '@/lib/toast';
import { validateAssetForm, getValidationErrorMessage, AssetFormData } from '@/lib/validation';

export default function PortfolioPage() {
  const { t } = useI18n();
  const { theme } = useTheme();
  const { currency: selectedCurrency } = useCurrency();
  const toast = useToast();
  
  // API hooks
  const { data: assetsData, isLoading: loadingAssets, refetch: refetchAssets } = useAssets();
  const createAssetMutation = useCreateAsset();
  const updateAssetMutation = useUpdateAsset();
  const deleteAssetMutation = useDeleteAsset();
  
  const [assets, setAssets] = useState<Asset[]>([]);
  const [totalValue, setTotalValue] = useState(0);
  const [totalGain, setTotalGain] = useState(0);
  const [totalGainPercent, setTotalGainPercent] = useState(0);
  const [totalPurchaseValueAtCurrentBuyPrice, setTotalPurchaseValueAtCurrentBuyPrice] = useState(0);
  const [loading, setLoading] = useState(true);
  const [updatingPrices, setUpdatingPrices] = useState(false);
  const [priceUpdateError, setPriceUpdateError] = useState<string | null>(null);
  const [exchangeRates, setExchangeRates] = useState<Map<string, number>>(new Map());
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [assetToDelete, setAssetToDelete] = useState<Asset | null>(null);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'gainPercent' | 'currentValue' | 'type'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  // Get today's date in YYYY-MM-DD format for initial state
  const getTodayDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [formData, setFormData] = useState({
    type: 'stock',
    symbol: '',
    name: '',
    quantity: '',
    purchasePrice: '',
    purchaseCurrency: 'USD', // Default currency
    purchaseDate: getTodayDate(), // Auto-set to today's date
  });
  const [symbolSearchQuery, setSymbolSearchQuery] = useState('');
  const [symbolSuggestions, setSymbolSuggestions] = useState<StockSymbol[]>([]);
  const [showSymbolSuggestions, setShowSymbolSuggestions] = useState(false);
  const [loadingStockDetails, setLoadingStockDetails] = useState(false);
  const isSelectingSymbolRef = useRef(false);
  const [goldTypes, setGoldTypes] = useState<GoldType[]>([]);
  const [loadingGoldTypes, setLoadingGoldTypes] = useState(false);
  const [currencyTypes, setCurrencyTypes] = useState<CurrencyType[]>([]);
  const [loadingCurrencyTypes, setLoadingCurrencyTypes] = useState(false);
  const [fundList, setFundList] = useState<Fund[]>([]);
  const [loadingFundList, setLoadingFundList] = useState(false);
  const [fundListError, setFundListError] = useState<string | null>(null);
  const fundListLoadedRef = useRef(false);
  const [fundSearchQuery, setFundSearchQuery] = useState('');
  const [fundSuggestions, setFundSuggestions] = useState<Fund[]>([]);
  const [showFundSuggestions, setShowFundSuggestions] = useState(false);
  const [cryptoList, setCryptoList] = useState<Crypto[]>([]);
  const [loadingCryptoList, setLoadingCryptoList] = useState(false);
  const [cryptoListError, setCryptoListError] = useState<string | null>(null);
  const cryptoListLoadedRef = useRef(false);
  const [cryptoSearchQuery, setCryptoSearchQuery] = useState('');
  const [cryptoSuggestions, setCryptoSuggestions] = useState<Crypto[]>([]);
  const [showCryptoSuggestions, setShowCryptoSuggestions] = useState(false);
  const [silverData, setSilverData] = useState<SilverType | null>(null);
  const [loadingSilverData, setLoadingSilverData] = useState(false);
  const [silverDataError, setSilverDataError] = useState<string | null>(null);
  const silverDataLoadedRef = useRef(false);

  // Fetch exchange rates on mount and when currency changes
  useEffect(() => {
    const fetchRates = async () => {
      try {
        // Always fetch rates with TRY as base, then we can convert to any currency
        const rates = await getAllExchangeRates('TRY');
        setExchangeRates(rates);
        console.log('✅ Exchange rates loaded:', Array.from(rates.entries()));
      } catch (error) {
        console.error('Error fetching exchange rates:', error);
      }
    };
    fetchRates();
  }, [selectedCurrency]);

  // Load assets from localStorage
  const loadAssetsFromStorage = (): Asset[] => {
    if (typeof window === 'undefined') {
      return [];
    }
    
    try {
      const stored = localStorage.getItem('portfolio_assets');
      if (stored) {
        const parsed = JSON.parse(stored);
        return Array.isArray(parsed) ? parsed : [];
      }
    } catch (error) {
      console.error('Error loading assets from localStorage:', error);
    }
    
    return [];
  };

  // Save assets to localStorage
  const saveAssetsToStorage = (assetsToSave: Asset[]) => {
    if (typeof window === 'undefined') {
      return;
    }
    
    try {
      localStorage.setItem('portfolio_assets', JSON.stringify(assetsToSave));
      console.log('✅ Assets saved to localStorage:', assetsToSave.length);
      
      // Dispatch custom event to notify dashboard of changes
      window.dispatchEvent(new Event('portfolio_assets_updated'));
    } catch (error) {
      console.error('Error saving assets to localStorage:', error);
    }
  };

  const convertToTRY = useCallback(async (amount: number, fromCurrency: string): Promise<number> => {
    if (fromCurrency === 'TRY') {
      return amount;
    }

    // Try to get rate from cache first
    const rateKey = `${fromCurrency}_TRY`;
    const cachedRate = exchangeRates.get(rateKey);
    if (cachedRate) {
      return amount * cachedRate;
    }

    // Fetch rate if not cached
    try {
      const rate = await getExchangeRate(fromCurrency, 'TRY');
      if (rate) {
        exchangeRates.set(rateKey, rate);
        setExchangeRates(new Map(exchangeRates));
        return amount * rate;
      }
    } catch (error) {
      console.error(`Error converting ${fromCurrency} to TRY:`, error);
    }

    return amount; // Fallback: return original amount if conversion fails
  }, [exchangeRates]);

  // Helper function to fix crypto assets (ensure USD currencies are set correctly)
  const fixCryptoAssets = useCallback(async (assets: Asset[]): Promise<Asset[]> => {
    const fixedAssets = await Promise.all(assets.map(async (asset) => {
      if (asset.type.toLowerCase() === 'crypto') {
        // For crypto, purchaseCurrency and currentCurrency should ALWAYS be USD
        // If purchasePrice is already in USD (correct value), just fix the currency
        // If purchasePrice is in TRY, convert it to USD
        
        const usdRate = exchangeRates.get('USD_TRY') || 1;
        let purchasePrice = asset.purchasePrice;
        const purchaseCurrency = asset.purchaseCurrency || 'USD';
        
        // Determine if price is likely in USD or TRY
        // If purchaseCurrency is TRY but price is high (likely USD), don't convert
        // If purchaseCurrency is TRY and price is low (likely TRY), convert to USD
        const isLikelyUSD = purchasePrice > 100 && usdRate > 1; // If price > 100, likely USD for crypto
        
        if (purchaseCurrency === 'TRY') {
          if (isLikelyUSD) {
            // Price is already in USD but marked as TRY - just fix the currency
            console.log(`🔧 Fixed crypto purchaseCurrency for ${asset.symbol}: TRY -> USD (price unchanged: ${purchasePrice}, was incorrectly marked as TRY)`);
          } else {
            // Price is actually in TRY, convert to USD
            purchasePrice = purchasePrice / usdRate;
            console.log(`🔧 Fixed crypto purchasePrice for ${asset.symbol}: converted from TRY (${asset.purchasePrice}) to USD (${purchasePrice})`);
          }
        } else if (purchaseCurrency !== 'USD') {
          // Currency is not USD, but price is already in USD (user said value is correct)
          // Just fix the currency without converting the price
          console.log(`🔧 Fixed crypto purchaseCurrency for ${asset.symbol}: ${purchaseCurrency} -> USD (price unchanged: ${purchasePrice})`);
        }
        
        // Fix currentPrice - if currency is TRY, convert from TRY to USD
        let currentPrice = asset.currentPrice;
        const currentCurrency = asset.currentCurrency || 'USD';
        if (currentCurrency === 'TRY' && usdRate > 1) {
          // Stored in TRY, convert to USD
          currentPrice = currentPrice / usdRate;
          console.log(`🔧 Fixed crypto currentPrice for ${asset.symbol}: converted from TRY (${asset.currentPrice}) to USD (${currentPrice})`);
        }
        
        // Recalculate values
        const currentValue = asset.quantity * currentPrice;
        const purchaseValue = asset.quantity * purchasePrice;
        const gain = currentValue - purchaseValue;
        const gainPercent = purchasePrice > 0 ? ((currentPrice - purchasePrice) / purchasePrice) * 100 : 0;
        
        // Recalculate TRY values
        const currentValueInTRY = await convertToTRY(currentValue, 'USD');
        const purchaseValueInTRY = await convertToTRY(purchaseValue, 'USD');
        const gainInTRY = currentValueInTRY - purchaseValueInTRY;
        
        console.log(`✅ Fixed crypto asset ${asset.symbol}:`, {
          purchasePrice: `${purchasePrice} USD (was ${asset.purchasePrice} ${purchaseCurrency})`,
          currentPrice: `${currentPrice} USD (was ${asset.currentPrice} ${currentCurrency})`,
          purchaseCurrency: `${purchaseCurrency} -> USD`,
          currentCurrency: `${currentCurrency} -> USD`,
        });
        
        return {
          ...asset,
          purchasePrice,
          purchaseCurrency: 'USD', // ALWAYS USD for crypto
          currentPrice,
          currentCurrency: 'USD', // ALWAYS USD for crypto
          currentValue,
          currentValueInTRY,
          gain,
          gainPercent,
          gainInTRY,
        };
      }
      return asset;
    }));
    
    return fixedAssets;
  }, [exchangeRates, convertToTRY]);

  // Helper function to calculate gain/loss for all assets
  const calculateAssetGains = useCallback(async (assets: Asset[]): Promise<Asset[]> => {
    const assetsWithGains = await Promise.all(assets.map(async (asset) => {
      // If currentPrice is not set or 0, use purchasePrice as currentPrice (no gain/loss yet)
      const currentPrice = asset.currentPrice > 0 ? asset.currentPrice : asset.purchasePrice;
      const currentCurrency = asset.currentCurrency || asset.purchaseCurrency;
      
      // Calculate current value
      const currentValue = asset.currentValue > 0 ? asset.currentValue : (asset.quantity * currentPrice);
      const purchaseValue = asset.quantity * asset.purchasePrice;
      const gain = currentValue - purchaseValue;
      const gainPercent = purchaseValue > 0 ? ((currentValue - purchaseValue) / purchaseValue) * 100 : 0;

      // Calculate TRY equivalents
      const currentValueInTRY = asset.currentValueInTRY > 0 
        ? asset.currentValueInTRY 
        : await convertToTRY(currentValue, currentCurrency);
      const purchaseValueInTRY = asset.purchaseCurrency === 'TRY' 
        ? purchaseValue 
        : await convertToTRY(purchaseValue, asset.purchaseCurrency);
      const gainInTRY = currentValueInTRY - purchaseValueInTRY;

      return {
        ...asset,
        currentPrice,
        currentCurrency,
        currentValue,
        currentValueInTRY,
        gain,
        gainPercent,
        gainInTRY,
      };
    }));

    return assetsWithGains;
  }, [convertToTRY]);

  // Load assets from API or localStorage fallback
  useEffect(() => {
    // If API is still loading, wait
    if (loadingAssets) {
      return;
    }

    // If API returned data, use it
    // Only update if the data is different from current state (to prevent overwriting manual deletions)
    if (assetsData?.assets && assetsData.assets.length > 0) {
      // Check if the data is actually different from current state
      const currentAssetIds = new Set(assets.map(a => a.id));
      const newAssetIds = new Set(assetsData.assets.map(a => a.id));
      const isDifferent = assetsData.assets.length !== assets.length || 
        ![...newAssetIds].every(id => currentAssetIds.has(id));
      
      if (isDifferent || assets.length === 0) {
        fixCryptoAssets(assetsData.assets).then(async (fixedAssets) => {
          // Calculate gains for all assets
          const assetsWithGains = await calculateAssetGains(fixedAssets);
          setAssets(assetsWithGains);
          calculateTotals(assetsWithGains, false);
          calculateTotalPurchaseValueAtCurrentBuyPrice(assetsWithGains);
          setLoading(false);
          console.log('✅ Loaded', assetsWithGains.length, 'assets from API with gains calculated');
        });
      }
      return;
    }

    // If API returned empty array or no data, try localStorage
    const storedAssets = loadAssetsFromStorage();
    if (storedAssets.length > 0) {
      fixCryptoAssets(storedAssets).then(async (fixedAssets) => {
        // Calculate gains for all assets
        const assetsWithGains = await calculateAssetGains(fixedAssets);
        setAssets(assetsWithGains);
        calculateTotals(assetsWithGains, false);
        calculateTotalPurchaseValueAtCurrentBuyPrice(assetsWithGains);
        setLoading(false);
        console.log('✅ Loaded', assetsWithGains.length, 'assets from localStorage (fallback) with gains calculated');
      });
      return;
    }

    // If no stored assets, use mock data only on first load
    if (assets.length === 0) {
      const mockAssets: Asset[] = [
        {
          id: '1',
          type: 'stock',
          symbol: 'AAPL',
          name: 'Apple Inc.',
          quantity: 10,
          purchasePrice: 150.00,
          purchaseCurrency: 'USD',
          purchaseDate: '2024-01-01',
          currentPrice: 175.50,
          currentCurrency: 'USD',
          currentValue: 1755.00,
          currentValueInTRY: 0, // Will be calculated
          gain: 255.00,
          gainPercent: 17.0,
          gainInTRY: 0, // Will be calculated
        },
        {
          id: '2',
          type: 'gold',
          symbol: 'GOLD',
          name: 'Gold',
          quantity: 30,
          purchasePrice: 1200.00,
          purchaseCurrency: 'TRY',
          purchaseDate: '2024-01-15',
          currentPrice: 1250.00,
          currentCurrency: 'TRY',
          currentValue: 37500.00,
          currentValueInTRY: 37500.00,
          gain: 1500.00,
          gainPercent: 4.17,
          gainInTRY: 1500.00,
        },
        {
          id: '3',
          type: 'currency',
          symbol: 'USD',
          name: 'US Dollar',
          quantity: 5000,
          purchasePrice: 32.50,
          purchaseCurrency: 'TRY',
          purchaseDate: '2024-02-01',
          currentPrice: 34.20,
          currentCurrency: 'TRY',
          currentValue: 171000.00,
          currentValueInTRY: 171000.00,
          gain: 8500.00,
          gainPercent: 5.23,
          gainInTRY: 8500.00,
        },
        {
          id: '4',
          type: 'cash',
          symbol: 'TRY',
          name: 'Turkish Lira',
          quantity: 50000,
          purchasePrice: 1.00,
          purchaseCurrency: 'TRY',
          purchaseDate: '2024-01-01',
          currentPrice: 1.00,
          currentCurrency: 'TRY',
          currentValue: 50000.00,
          currentValueInTRY: 50000.00,
          gain: 0,
          gainPercent: 0,
          gainInTRY: 0,
        },
      ];

      setAssets(mockAssets);
      calculateTotals(mockAssets, false);
      calculateTotalPurchaseValueAtCurrentBuyPrice(mockAssets);
      saveAssetsToStorage(mockAssets); // Save mock data initially
      console.log('✅ Loaded mock assets and saved to localStorage');
      setLoading(false);
    }
    
    // Don't fetch prices automatically on mount
    // Prices will be fetched only when "Güncel Fiyatlar" button is clicked
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assetsData, loadingAssets, fixCryptoAssets, calculateAssetGains, assets.length]);

  // Fix crypto assets when exchange rates are loaded
  useEffect(() => {
    if (assets.length > 0 && exchangeRates.size > 0) {
      const hasCrypto = assets.some(a => a.type.toLowerCase() === 'crypto');
      if (hasCrypto) {
        // Check if any crypto asset has wrong currency - always check and fix if needed
        const usdRate = exchangeRates.get('USD_TRY') || 1;
        const needsFix = assets.some(a => {
          if (a.type.toLowerCase() === 'crypto') {
            // Always fix if currency is TRY or if price seems too high (likely TRY)
            return a.purchaseCurrency === 'TRY' || a.currentCurrency === 'TRY' || 
                   (a.purchaseCurrency === 'USD' && a.purchasePrice > 1000 && usdRate > 1) ||
                   (a.currentCurrency === 'USD' && a.currentPrice > 1000 && usdRate > 1);
          }
          return false;
        });
        
        if (needsFix) {
          console.log('🔧 Exchange rates loaded, fixing crypto assets...');
          fixCryptoAssets(assets).then((fixedAssets) => {
            console.log('✅ Crypto assets fixed:', fixedAssets.filter(a => a.type.toLowerCase() === 'crypto').map(a => ({
              symbol: a.symbol,
              purchasePrice: a.purchasePrice,
              purchaseCurrency: a.purchaseCurrency,
              currentPrice: a.currentPrice,
              currentCurrency: a.currentCurrency,
            })));
            setAssets(fixedAssets);
            calculateTotals(fixedAssets, false);
            calculateTotalPurchaseValueAtCurrentBuyPrice(fixedAssets);
            saveAssetsToStorage(fixedAssets);
          });
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exchangeRates.size, fixCryptoAssets]);

  // Convert from TRY to selected currency
  const convertFromTRY = useCallback((amountInTRY: number, toCurrency: string): number => {
    if (toCurrency === 'TRY') {
      return amountInTRY;
    }

    // Try to get rate from cache first
    const rateKey = `TRY_${toCurrency}`;
    const cachedRate = exchangeRates.get(rateKey);
    if (cachedRate) {
      return amountInTRY * cachedRate;
    }

    // Try inverse rate
    const inverseRateKey = `${toCurrency}_TRY`;
    const inverseRate = exchangeRates.get(inverseRateKey);
    if (inverseRate) {
      return amountInTRY / inverseRate;
    }

    // Fallback: return original amount if conversion fails
    return amountInTRY;
  }, [exchangeRates]);

  const updatePrices = useCallback(async (assetList: Asset[]) => {
    setUpdatingPrices(true);
    setPriceUpdateError(null);
    
    // Store previous gain/loss state before valuation
    const previousTotalGain = totalGain;
    const previousTotalGainPercent = totalGainPercent;
    const previousTotalValue = totalValue;
    
    // Minimum loading time: 2-3 seconds
    const minLoadingTime = 2000 + Math.random() * 1000; // 2000-3000ms
    const startTime = Date.now();
    
    try {
      // Filter out CASH, FUND, SILVER, and CRYPTO assets - they use separate APIs
      // CASH: already in TRY, no price change
      // FUND: uses separate fund API
      // SILVER: uses Altın Kaynak API (same endpoint as gold)
      // CRYPTO: uses separate crypto API
      // STOCK: uses BIST API via backend (handled by fetchMultiplePrices)
      const assetsNeedingPriceUpdate = assetList.filter(a => {
        const type = a.type.toLowerCase();
        return type !== 'cash' && type !== 'fund' && type !== 'silver' && type !== 'crypto';
      });
      
      // Handle FUND assets separately
      const fundAssets = assetList.filter(a => a.type.toLowerCase() === 'fund');
      let fundUpdatedCount = 0;
      
      // Handle SILVER assets separately (uses Altın Kaynak API)
      const silverAssets = assetList.filter(a => a.type.toLowerCase() === 'silver');
      let silverUpdatedCount = 0;
      
      // Handle CRYPTO assets separately
      const cryptoAssets = assetList.filter(a => a.type.toLowerCase() === 'crypto');
      let cryptoUpdatedCount = 0;
      
      if (silverAssets.length > 0) {
        console.log('Fetching prices for silver assets:', silverAssets.map(a => a.symbol));
        
        for (const asset of silverAssets) {
          try {
            const silverData = await getSilverData();
            if (silverData && silverData.satisNumeric > 0) {
              const currentValue = asset.quantity * silverData.satisNumeric;
              const purchaseValue = asset.quantity * asset.purchasePrice;
              const gain = currentValue - purchaseValue;
              const gainPercent = asset.purchasePrice > 0 
                ? ((silverData.satisNumeric - asset.purchasePrice) / asset.purchasePrice) * 100 
                : 0;
              
              // Silver is always in TRY
              const currentValueInTRY = currentValue;
              const purchaseValueInTRY = purchaseValue;
              const gainInTRY = gain;
              
              // Update asset in state and API
              const updatedAsset = {
                ...asset,
                currentPrice: silverData.satisNumeric,
                currentCurrency: 'TRY',
                currentValue,
                currentValueInTRY,
                gain,
                gainPercent,
                gainInTRY,
              };
              
              // Update in API
              try {
                await updateAssetMutation.mutateAsync({
                  id: asset.id,
                  data: {
                    currentPrice: updatedAsset.currentPrice,
                    currentCurrency: updatedAsset.currentCurrency,
                    currentValue: updatedAsset.currentValue,
                    currentValueInTRY: updatedAsset.currentValueInTRY,
                    gain: updatedAsset.gain,
                    gainPercent: updatedAsset.gainPercent,
                    gainInTRY: updatedAsset.gainInTRY,
                  },
                });
              } catch (error) {
                console.error(`❌ Error updating silver asset ${asset.symbol} in API:`, error);
              }
              
              setAssets(prevAssets => {
                // Ensure we preserve all assets, including newly added ones
                const baseAssets = assetList.length >= prevAssets.length ? assetList : prevAssets;
                const updatedAssets = baseAssets.map(a => 
                  a.id === asset.id ? updatedAsset : a
                );
                // Preserve any assets from prevAssets that might not be in baseAssets
                prevAssets.forEach(prevAsset => {
                  if (!updatedAssets.find(a => a.id === prevAsset.id)) {
                    updatedAssets.push(prevAsset);
                  }
                });
                calculateTotals(updatedAssets, false);
                saveAssetsToStorage(updatedAssets);
                return updatedAssets;
              });
              
              silverUpdatedCount++;
              console.log(`✅ Updated silver ${asset.symbol} price:`, silverData.satisNumeric);
            }
          } catch (error) {
            console.error(`❌ Error fetching silver price for ${asset.symbol}:`, error);
          }
        }
      }
      
      if (fundAssets.length > 0) {
        console.log('Fetching prices for fund assets:', fundAssets.map(a => `${a.symbol} (${a.name})`));
        
        // Fetch all fund prices first, then update state once
        const fundPriceUpdates: Array<{ assetId: string; priceData: FundPrice }> = [];
        
        for (const asset of fundAssets) {
          try {
            console.log(`📞 Fetching fund price for: ${asset.symbol} (${asset.name})`);
            const priceData = await getFundPrice(asset.symbol);
            console.log(`📦 Fund price response for ${asset.symbol}:`, priceData);
            if (priceData && priceData.son_fiyat) {
              fundPriceUpdates.push({ assetId: asset.id, priceData });
              fundUpdatedCount++;
              console.log(`✅ Got fund price for ${asset.symbol}:`, priceData.son_fiyat);
            } else {
              console.warn(`⚠️ Fund price data invalid for ${asset.symbol}:`, priceData);
              console.warn(`⚠️ Expected son_fiyat field, got:`, Object.keys(priceData || {}));
            }
          } catch (error) {
            console.error(`❌ Error fetching fund price for ${asset.symbol}:`, error);
            if (error instanceof Error) {
              console.error(`❌ Error details:`, {
                message: error.message,
                stack: error.stack,
              });
            }
          }
        }
        
        // Update all fund assets in API and state
        if (fundPriceUpdates.length > 0) {
          // First, update all fund assets in API
          const fundUpdatePromises = fundPriceUpdates.map(async ({ assetId, priceData }) => {
            const asset = fundAssets.find(a => a.id === assetId);
            if (!asset) return;
            
            const currentValue = asset.quantity * priceData.son_fiyat;
            const purchaseValue = asset.quantity * asset.purchasePrice;
            const gain = currentValue - purchaseValue;
            const gainPercent = asset.purchasePrice > 0 
              ? ((priceData.son_fiyat - asset.purchasePrice) / asset.purchasePrice) * 100 
              : 0;
            
            // Funds are always in TRY
            const currentValueInTRY = currentValue;
            const gainInTRY = gain;
            
            try {
              await updateAssetMutation.mutateAsync({
                id: assetId,
                data: {
                  currentPrice: priceData.son_fiyat,
                  currentCurrency: 'TRY',
                  currentValue,
                  currentValueInTRY,
                  gain,
                  gainPercent,
                  gainInTRY,
                },
              });
            } catch (error) {
              console.error(`❌ Error updating fund asset ${asset.symbol} in API:`, error);
            }
          });
          
          await Promise.all(fundUpdatePromises);
          
          setAssets(prevAssets => {
            const updatedAssets = prevAssets.map(a => {
              const fundUpdate = fundPriceUpdates.find(u => u.assetId === a.id);
              if (fundUpdate && a.type.toLowerCase() === 'fund') {
                const priceData = fundUpdate.priceData;
                const currentValue = a.quantity * priceData.son_fiyat;
                const purchaseValue = a.quantity * a.purchasePrice;
                const gain = currentValue - purchaseValue;
                const gainPercent = a.purchasePrice > 0 
                  ? ((priceData.son_fiyat - a.purchasePrice) / a.purchasePrice) * 100 
                  : 0;
                
                // Funds are always in TRY
                const currentValueInTRY = currentValue;
                const purchaseValueInTRY = purchaseValue;
                const gainInTRY = gain;
                
                console.log(`🔄 Updating fund ${a.symbol} in state:`, {
                  oldPrice: a.currentPrice,
                  newPrice: priceData.son_fiyat,
                  oldValue: a.currentValue,
                  newValue: currentValue,
                });
                
                return {
                  ...a,
                  currentPrice: priceData.son_fiyat,
                  currentCurrency: 'TRY',
                  currentValue,
                  currentValueInTRY,
                  gain,
                  gainPercent,
                  gainInTRY,
                };
              }
              return a;
            });
            
            console.log(`✅ Updated ${fundPriceUpdates.length} fund assets in state`);
            calculateTotals(updatedAssets, false);
            saveAssetsToStorage(updatedAssets);
            return updatedAssets;
          });
        }
        
        if (fundUpdatedCount === 0 && fundAssets.length > 0) {
          console.warn(`⚠️ No fund prices were updated. Check API responses above.`);
        }
      }
      
      // Handle CRYPTO assets separately
      if (cryptoAssets.length > 0) {
        console.log('Fetching prices for crypto assets:', cryptoAssets.map(a => `${a.symbol} (${a.name})`));
        
        // Fetch all crypto prices first, then update state once
        const cryptoPriceUpdates: Array<{ assetId: string; priceData: CryptoPrice }> = [];
        
        for (const asset of cryptoAssets) {
          try {
            console.log(`📞 Fetching crypto price for: ${asset.symbol} (${asset.name})`);
            const priceData = await getCryptoPrice(asset.symbol);
            console.log(`📦 Crypto price response for ${asset.symbol}:`, priceData);
            if (priceData && priceData.last_price) {
              cryptoPriceUpdates.push({ assetId: asset.id, priceData });
              cryptoUpdatedCount++;
              console.log(`✅ Got crypto price for ${asset.symbol}:`, priceData.last_price);
            } else {
              console.warn(`⚠️ Crypto price data invalid for ${asset.symbol}:`, priceData);
            }
          } catch (error) {
            console.error(`❌ Error fetching crypto price for ${asset.symbol}:`, error);
            if (error instanceof Error) {
              console.error(`❌ Error details:`, {
                message: error.message,
                stack: error.stack,
              });
            }
          }
        }
        
        // Update all crypto assets in a single state update
        if (cryptoPriceUpdates.length > 0) {
          // Calculate TRY values for all crypto assets first (before state update)
          const cryptoUpdatesWithTRY = await Promise.all(cryptoPriceUpdates.map(async (cryptoUpdate) => {
            const asset = cryptoAssets.find(a => a.id === cryptoUpdate.assetId);
            if (!asset) return null;
            
            const priceData = cryptoUpdate.priceData;
            
            // For crypto, currencies should ALWAYS be USD
            const currentCurrency = 'USD';
            const purchaseCurrency = 'USD'; // ALWAYS USD for crypto
            
            // IMPORTANT: Preserve purchasePrice from asset - don't convert it
            // The purchasePrice should already be in USD (from form or fixCryptoAssets)
            // Only fix the currency, don't change the price value
            let purchasePrice = asset.purchasePrice;
            const usdRate = exchangeRates.get('USD_TRY') || 1;
            
            // Only convert if we're absolutely sure the price is in TRY
            // If purchasePrice is high (> 100), it's likely already in USD, just fix currency
            const isLikelyUSD = purchasePrice > 100 && usdRate > 1;
            
            if (asset.purchaseCurrency === 'TRY' && !isLikelyUSD && usdRate > 1) {
              // Price is actually in TRY, convert to USD
              purchasePrice = purchasePrice / usdRate;
              console.log(`🔧 Fixed crypto purchasePrice in updatePrices for ${asset.symbol}: converted from TRY (${asset.purchasePrice}) to USD (${purchasePrice})`);
            } else {
              // Price is likely already in USD, just preserve it
              console.log(`🔧 Preserving crypto purchasePrice in updatePrices for ${asset.symbol}: ${purchasePrice} USD (currency was: ${asset.purchaseCurrency})`);
            }
            
            // Current price is always in USD from API
            const currentPrice = priceData.last_price;
            const currentValue = asset.quantity * currentPrice;
            const purchaseValue = asset.quantity * purchasePrice;
            const gain = currentValue - purchaseValue;
            const gainPercent = purchasePrice > 0 
              ? ((currentPrice - purchasePrice) / purchasePrice) * 100 
              : 0;
            
            // Convert to TRY for display using convertToTRY function
            const currentValueInTRY = await convertToTRY(currentValue, currentCurrency);
            const purchaseValueInTRY = await convertToTRY(purchaseValue, purchaseCurrency);
            const gainInTRY = currentValueInTRY - purchaseValueInTRY;
            
            return {
              assetId: cryptoUpdate.assetId,
              priceData,
              currentValue,
              purchaseValue,
              purchasePrice,
              currentPrice,
              gain,
              gainPercent,
              currentCurrency,
              purchaseCurrency,
              currentValueInTRY,
              purchaseValueInTRY,
              gainInTRY,
            };
          }));
          
          // First, update all crypto assets in API
          const cryptoUpdatePromises = cryptoUpdatesWithTRY.map(async (cryptoUpdate) => {
            if (!cryptoUpdate) return;
            
            try {
              await updateAssetMutation.mutateAsync({
                id: cryptoUpdate.assetId,
                data: {
                  purchasePrice: cryptoUpdate.purchasePrice,
                  purchaseCurrency: 'USD', // ALWAYS USD for crypto
                  currentPrice: cryptoUpdate.currentPrice,
                  currentCurrency: 'USD', // ALWAYS USD for crypto
                  currentValue: cryptoUpdate.currentValue,
                  currentValueInTRY: cryptoUpdate.currentValueInTRY,
                  gain: cryptoUpdate.gain,
                  gainPercent: cryptoUpdate.gainPercent,
                  gainInTRY: cryptoUpdate.gainInTRY,
                },
              });
            } catch (error) {
              console.error(`❌ Error updating crypto asset ${cryptoUpdate.assetId} in API:`, error);
            }
          });
          
          await Promise.all(cryptoUpdatePromises);
          
          setAssets(prevAssets => {
            const updatedAssets = prevAssets.map(a => {
              const cryptoUpdate = cryptoUpdatesWithTRY.find(u => u && u.assetId === a.id);
              if (cryptoUpdate && a.type.toLowerCase() === 'crypto') {
                console.log(`🔄 Updating crypto ${a.symbol} in state:`, {
                  oldPrice: a.currentPrice,
                  newPrice: cryptoUpdate.priceData.last_price,
                  oldValue: a.currentValue,
                  newValue: cryptoUpdate.currentValue,
                  currentValueInTRY: cryptoUpdate.currentValueInTRY,
                  gainInTRY: cryptoUpdate.gainInTRY,
                });
                
                return {
                  ...a,
                  purchasePrice: cryptoUpdate.purchasePrice,
                  purchaseCurrency: 'USD', // ALWAYS USD for crypto
                  currentPrice: cryptoUpdate.currentPrice,
                  currentCurrency: 'USD', // ALWAYS USD for crypto
                  currentValue: cryptoUpdate.currentValue,
                  currentValueInTRY: cryptoUpdate.currentValueInTRY,
                  gain: cryptoUpdate.gain,
                  gainPercent: cryptoUpdate.gainPercent,
                  gainInTRY: cryptoUpdate.gainInTRY,
                };
              }
              return a;
            });
            
            console.log(`✅ Updated ${cryptoPriceUpdates.length} crypto assets in state`);
            calculateTotals(updatedAssets, false);
            saveAssetsToStorage(updatedAssets);
            return updatedAssets;
          });
        }
        
        if (cryptoUpdatedCount === 0 && cryptoAssets.length > 0) {
          console.warn(`⚠️ No crypto prices were updated. Check API responses above.`);
        }
      }
      
      if (assetsNeedingPriceUpdate.length === 0 && fundAssets.length === 0 && silverAssets.length === 0 && cryptoAssets.length === 0) {
        console.log('ℹ️ No assets need price updates (only CASH assets)');
        // Still wait for minimum loading time
        const elapsed = Date.now() - startTime;
        if (elapsed < minLoadingTime) {
          await new Promise(resolve => setTimeout(resolve, minLoadingTime - elapsed));
        }
        setUpdatingPrices(false);
        return;
      }
      
      let updatedCount = 0;
      let updatedAssetsFromList: Asset[] = [];
      
      if (assetsNeedingPriceUpdate.length > 0) {
        console.log('Fetching prices for assets:', assetsNeedingPriceUpdate.map(a => `${a.type}:${a.symbol}`));
        
        const prices = await fetchMultiplePrices(
          assetsNeedingPriceUpdate.map(a => ({ type: a.type, symbol: a.symbol }))
        );

        console.log('Received prices:', Array.from(prices.entries()));
        // Process only assets that need price updates (exclude fund and silver as they're already updated)
        updatedAssetsFromList = await Promise.all(assetList.map(async (asset) => {
          // CASH assets don't need price updates - just update TRY equivalents
          if (asset.type.toLowerCase() === 'cash') {
            const currentValueInTRY = await convertToTRY(asset.currentValue, asset.currentCurrency || asset.purchaseCurrency);
            const purchaseValueInTRY = await convertToTRY(asset.quantity * asset.purchasePrice, asset.purchaseCurrency);
            const gainInTRY = currentValueInTRY - purchaseValueInTRY;
            
            return {
              ...asset,
              currentValueInTRY,
              gainInTRY,
            };
          }
          
          // FUND, SILVER, and CRYPTO assets are handled separately above, preserve their updated state
          if (asset.type.toLowerCase() === 'fund' || asset.type.toLowerCase() === 'silver' || asset.type.toLowerCase() === 'crypto') {
            return asset; // Return current state (already updated above)
          }
          
          const key = `${asset.type.toUpperCase()}:${asset.symbol.toUpperCase()}`;
          const priceData = prices.get(key);
          
          // Only update if we got a new price from API
          if (priceData && priceData.value > 0) {
            updatedCount++;
            
            // Determine currency for current price
            const currentCurrency = priceData.currency || asset.currentCurrency || asset.purchaseCurrency;
            
            // Calculate current value in asset's currency
            const currentValue = asset.quantity * priceData.value;
            
            // Calculate gain in asset's currency (same as purchase currency)
            const purchaseValue = asset.quantity * asset.purchasePrice;
            const gain = currentValue - purchaseValue;
            const gainPercent = asset.purchasePrice > 0 
              ? ((priceData.value - asset.purchasePrice) / asset.purchasePrice) * 100 
              : 0;

            // Convert to TRY for display
            const currentValueInTRY = await convertToTRY(currentValue, currentCurrency);
            const purchaseValueInTRY = await convertToTRY(purchaseValue, asset.purchaseCurrency);
            const gainInTRY = currentValueInTRY - purchaseValueInTRY;

            return {
              ...asset,
              currentPrice: priceData.value,
              currentCurrency,
              currentValue,
              currentValueInTRY,
              gain,
              gainPercent,
              gainInTRY,
            };
          }
          // Keep existing price if API didn't return one, but update TRY equivalents
          const currentValueInTRY = await convertToTRY(asset.currentValue, asset.currentCurrency || asset.purchaseCurrency);
          const purchaseValueInTRY = await convertToTRY(asset.quantity * asset.purchasePrice, asset.purchaseCurrency);
          const gainInTRY = currentValueInTRY - purchaseValueInTRY;
          
          return {
            ...asset,
            currentValueInTRY,
            gainInTRY,
          };
        }));
      }
      if (updatedCount > 0) {
        // Merge updated assets with existing assets
        // IMPORTANT: Filter out fund, silver, and crypto from updatedAssetsFromList as they're already updated above
        const nonFundSilverCryptoUpdates = updatedAssetsFromList.filter(
          a => a.type.toLowerCase() !== 'fund' && a.type.toLowerCase() !== 'silver' && a.type.toLowerCase() !== 'crypto'
        );
        
        // Create a map of updated assets by ID for quick lookup (excluding fund/silver/crypto)
        const updatedAssetsMap = new Map(nonFundSilverCryptoUpdates.map(a => [a.id, a]));
        
        // First, update all non-fund/silver/crypto assets in API
        const regularUpdatePromises = nonFundSilverCryptoUpdates.map(async (updatedAsset) => {
          try {
            await updateAssetMutation.mutateAsync({
              id: updatedAsset.id,
              data: {
                currentPrice: updatedAsset.currentPrice,
                currentCurrency: updatedAsset.currentCurrency,
                currentValue: updatedAsset.currentValue,
                currentValueInTRY: updatedAsset.currentValueInTRY,
                gain: updatedAsset.gain,
                gainPercent: updatedAsset.gainPercent,
                gainInTRY: updatedAsset.gainInTRY,
              },
            });
          } catch (error) {
            console.error(`❌ Error updating asset ${updatedAsset.symbol} in API:`, error);
          }
        });
        
        await Promise.all(regularUpdatePromises);
        
        // Update existing assets array, replacing only the ones that were updated
        // IMPORTANT: Use assetList parameter to ensure we have the latest state (including newly added assets)
        setAssets(prevAssets => {
          // Start with assetList (which includes newly added assets) instead of prevAssets
          // This ensures newly added assets are preserved
          const baseAssets = assetList.length >= prevAssets.length ? assetList : prevAssets;
          
          const mergedAssets = baseAssets.map(asset => {
            // For fund, silver, and crypto, ALWAYS keep the already-updated version from prevAssets
            // (they were updated in the fund/silver/crypto section above)
            if (asset.type.toLowerCase() === 'fund' || asset.type.toLowerCase() === 'silver' || asset.type.toLowerCase() === 'crypto') {
              // Check if this asset was updated in prevAssets
              const prevAsset = prevAssets.find(a => a.id === asset.id);
              if (prevAsset && (prevAsset.currentPrice !== asset.currentPrice || prevAsset.currentValue !== asset.currentValue)) {
                console.log(`🔒 Preserving updated ${asset.type} ${asset.symbol} with price:`, prevAsset.currentPrice);
                return prevAsset; // Keep the already-updated version - DO NOT OVERRIDE
              }
              return asset;
            }
            
            // For other assets, use the updated version if available
            const updatedAsset = updatedAssetsMap.get(asset.id);
            return updatedAsset || asset; // Use updated version if exists, otherwise keep original
          });
          
          // Add any new assets that weren't in the base list (for new asset additions)
          nonFundSilverCryptoUpdates.forEach(updatedAsset => {
            if (!mergedAssets.find(a => a.id === updatedAsset.id)) {
              mergedAssets.push(updatedAsset);
            }
          });
          
          // Also preserve any assets from prevAssets that might not be in baseAssets (safety check)
          prevAssets.forEach(prevAsset => {
            if (!mergedAssets.find(a => a.id === prevAsset.id)) {
              mergedAssets.push(prevAsset);
            }
          });
          
          // Calculate totals and save to localStorage
          calculateTotals(mergedAssets, false);
          saveAssetsToStorage(mergedAssets);
          
          return mergedAssets;
        });
        
        console.log(`Updated ${updatedCount} asset prices`);
      }
      
      const totalUpdated = updatedCount + fundUpdatedCount + silverUpdatedCount + cryptoUpdatedCount;
      if (totalUpdated === 0 && assetsNeedingPriceUpdate.length === 0 && fundAssets.length === 0 && silverAssets.length === 0 && cryptoAssets.length === 0) {
        // Only CASH assets, no update needed
      } else if (totalUpdated === 0) {
        // Check if there are assets that need price updates
        const hasAssetsNeedingUpdate = assetsNeedingPriceUpdate.length > 0 || fundAssets.length > 0 || silverAssets.length > 0 || cryptoAssets.length > 0;
        if (hasAssetsNeedingUpdate) {
          setPriceUpdateError('No prices were updated. API may not be running or assets may not be supported.');
          console.warn('No prices updated from API');
        }
      } else {
        setPriceUpdateError(null); // Clear error on success
        console.log(`✅ Total updated: ${totalUpdated} assets (${updatedCount} regular including stocks, ${fundUpdatedCount} funds, ${silverUpdatedCount} silver, ${cryptoUpdatedCount} crypto)`);
      }
    } catch (error: any) {
      console.error('Error updating prices:', error);
      setPriceUpdateError(`Failed to update prices: ${error.message}`);
    } finally {
      // Ensure minimum loading time
      const elapsed = Date.now() - startTime;
      if (elapsed < minLoadingTime) {
        await new Promise(resolve => setTimeout(resolve, minLoadingTime - elapsed));
      }
      setUpdatingPrices(false);
    }
  }, [convertToTRY, selectedCurrency, exchangeRates, updateAssetMutation]);
  
  // Send notification after price update
  useEffect(() => {
    if (!updatingPrices && assets.length > 0) {
      // Calculate totals for notification
      const total = assets.reduce((sum, asset) => sum + asset.currentValueInTRY, 0);
      const totalPurchase = assets.reduce((sum, asset) => {
        const purchaseValueInTRY = asset.purchaseCurrency === 'TRY' 
          ? asset.quantity * asset.purchasePrice
          : asset.currentValueInTRY - asset.gainInTRY;
        return sum + purchaseValueInTRY;
      }, 0);
      const gain = total - totalPurchase;
      const gainPercent = totalPurchase > 0 ? (gain / totalPurchase) * 100 : 0;
      
      // Send notification asynchronously
      setTimeout(async () => {
        try {
          const currencySymbol = selectedCurrency === 'TRY' ? 'TRY' : selectedCurrency === 'USD' ? 'USD' : 'EUR';
          let displayTotal = total;
          let displayGain = gain;
          
          if (selectedCurrency !== 'TRY') {
            const rateKey = `TRY_${selectedCurrency}`;
            const rate = exchangeRates.get(rateKey) || 1;
            displayTotal = total / rate;
            displayGain = gain / rate;
          }
          
          await sendValuationNotification(
            displayGain, 
            gainPercent, 
            displayTotal, 
            currencySymbol,
            0,
            0,
            0
          );
        } catch (error) {
          console.error('Error sending valuation notification:', error);
        }
      }, 1000);
    }
  }, [assets, updatingPrices, selectedCurrency, exchangeRates]);

  const calculateTotals = useCallback((assetList: Asset[], showNotification: boolean = false) => {
    // Calculate totals in TRY
    // If currentValueInTRY is 0 or missing, calculate it from currentValue and currentCurrency
    const total = assetList.reduce((sum, asset) => {
      let valueInTRY = asset.currentValueInTRY;
      // If currentValueInTRY is 0 or missing, try to calculate it
      if (!valueInTRY || valueInTRY === 0) {
        if (asset.currentCurrency === 'TRY' || !asset.currentCurrency) {
          valueInTRY = asset.currentValue || asset.quantity * asset.currentPrice;
        } else {
          // Try to get exchange rate from cache
          const rateKey = `${asset.currentCurrency}_TRY`;
          const rate = exchangeRates.get(rateKey);
          if (rate) {
            valueInTRY = (asset.currentValue || asset.quantity * asset.currentPrice) * rate;
          } else {
            // Fallback: use currentValue if available
            valueInTRY = asset.currentValue || 0;
          }
        }
      }
      return sum + valueInTRY;
    }, 0);
    
    // Calculate total purchase value in TRY
    const totalPurchase = assetList.reduce((sum, asset) => {
      let purchaseValueInTRY = 0;
      if (asset.purchaseCurrency === 'TRY') {
        purchaseValueInTRY = asset.quantity * asset.purchasePrice;
      } else {
        // For non-TRY currencies, calculate purchase value in TRY
        // First try: use exchange rate (most reliable)
        const rateKey = `${asset.purchaseCurrency}_TRY`;
        const rate = exchangeRates.get(rateKey);
        if (rate) {
          purchaseValueInTRY = asset.quantity * asset.purchasePrice * rate;
        } else {
          // Second try: use gainInTRY if available and gain is not 0 (purchaseValue = currentValue - gain)
          // Only use this if gainInTRY is not 0, because if gainInTRY is 0, it might mean currentPrice wasn't set
          if (asset.gainInTRY !== undefined && asset.gainInTRY !== 0 && asset.currentValueInTRY) {
            purchaseValueInTRY = asset.currentValueInTRY - asset.gainInTRY;
          } else {
            // Fallback: approximate using currentValueInTRY if available
            if (asset.currentValueInTRY && asset.gainPercent !== undefined && asset.gainPercent !== 0) {
              // purchaseValue = currentValue / (1 + gainPercent/100)
              purchaseValueInTRY = asset.currentValueInTRY / (1 + asset.gainPercent / 100);
            } else {
              // Last resort: use quantity * purchasePrice (assume TRY)
              purchaseValueInTRY = asset.quantity * asset.purchasePrice;
            }
          }
        }
      }
      return sum + purchaseValueInTRY;
    }, 0);
    
    const gain = total - totalPurchase;
    const gainPercent = totalPurchase > 0 ? (gain / totalPurchase) * 100 : 0;

    setTotalValue(total);
    setTotalGain(gain);
    setTotalGainPercent(gainPercent);

    // Send notification if requested (after valuation)
    if (showNotification) {
      // Use setTimeout to avoid blocking the UI
      setTimeout(async () => {
        try {
          // Convert to selected currency for notification
          const currencySymbol = selectedCurrency === 'TRY' ? 'TRY' : selectedCurrency === 'USD' ? 'USD' : 'EUR';
          let displayTotal = total;
          let displayGain = gain;
          
          if (selectedCurrency !== 'TRY') {
            const rateKey = `TRY_${selectedCurrency}`;
            const rate = exchangeRates.get(rateKey) || 1;
            displayTotal = total / rate;
            displayGain = gain / rate;
          }
          
          await sendValuationNotification(displayGain, gainPercent, displayTotal, currencySymbol);
        } catch (error) {
          console.error('Error sending valuation notification:', error);
        }
      }, 100);
    }
  }, [selectedCurrency, exchangeRates]);

  // Calculate total purchase value at current buy prices (Alis)
  const calculateTotalPurchaseValueAtCurrentBuyPrice = useCallback(async (assetList: Asset[]) => {
    let total = 0;

    for (const asset of assetList) {
      try {
        let buyPriceInTRY = 0;

        if (asset.type.toLowerCase() === 'currency') {
          // Fetch currency buy price (Alis)
          const currencyDetails = await getCurrencyDetails(asset.symbol);
          if (currencyDetails && currencyDetails.alisNumeric) {
            buyPriceInTRY = currencyDetails.alisNumeric;
            total += asset.quantity * buyPriceInTRY;
          } else {
            // Fallback to current price if buy price not available
            total += asset.currentValueInTRY;
          }
        } else if (asset.type.toLowerCase() === 'gold') {
          // Fetch gold buy price (Alis)
          const goldDetails = await getGoldDetails(asset.symbol);
          if (goldDetails && goldDetails.alisNumeric) {
            buyPriceInTRY = goldDetails.alisNumeric;
            total += asset.quantity * buyPriceInTRY;
          } else {
            // Fallback to current price if buy price not available
            total += asset.currentValueInTRY;
          }
        } else if (asset.type.toLowerCase() === 'silver') {
          // Fetch silver buy price (Alis)
          const silverData = await getSilverData();
          if (silverData && silverData.alisNumeric) {
            buyPriceInTRY = silverData.alisNumeric;
            total += asset.quantity * buyPriceInTRY;
          } else {
            // Fallback to current price if buy price not available
            total += asset.currentValueInTRY;
          }
        } else if (asset.type.toLowerCase() === 'cash') {
          // Cash is always 1:1 for TRY
          if (asset.symbol === 'TRY' || asset.purchaseCurrency === 'TRY') {
            total += asset.quantity;
          } else {
            // For other currencies, use current value
            total += asset.currentValueInTRY;
          }
        } else if (asset.type.toLowerCase() === 'stock' || asset.type.toLowerCase() === 'fund' || asset.type.toLowerCase() === 'crypto') {
          // For stock, fund, and crypto, use purchase price converted to TRY
          if (asset.purchaseCurrency === 'TRY') {
            total += asset.quantity * asset.purchasePrice;
          } else {
            // Try to get exchange rate from cache
            const rateKey = `${asset.purchaseCurrency}_TRY`;
            const rate = exchangeRates.get(rateKey);
            if (rate) {
              total += asset.quantity * asset.purchasePrice * rate;
            } else {
              // Fallback: use currentValueInTRY if available, otherwise use purchasePrice as TRY
              if (asset.currentValueInTRY && asset.gainInTRY !== undefined) {
                // purchaseValue = currentValue - gain
                total += asset.currentValueInTRY - asset.gainInTRY;
              } else {
                total += asset.quantity * asset.purchasePrice; // Assume TRY
              }
            }
          }
        } else {
          // For other types, use current value in TRY
          total += asset.currentValueInTRY || 0;
        }
      } catch (error) {
        console.error(`Error calculating buy price for ${asset.type}:${asset.symbol}:`, error);
        // Fallback to current value on error
        total += asset.currentValueInTRY;
      }
    }

    setTotalPurchaseValueAtCurrentBuyPrice(total);
  }, [exchangeRates]);

  // Calculate total purchase value at current buy prices when assets change
  useEffect(() => {
    if (assets.length > 0) {
      calculateTotalPurchaseValueAtCurrentBuyPrice(assets);
    } else {
      setTotalPurchaseValueAtCurrentBuyPrice(0);
    }
  }, [assets, calculateTotalPurchaseValueAtCurrentBuyPrice]);

  const handleAddAsset = async () => {
    // Validate form
    const errors = validateAssetForm(formData);
    if (errors.length > 0) {
      const errorMap: Record<string, string> = {};
      errors.forEach(err => {
        errorMap[err.field] = err.message;
      });
      setFormErrors(errorMap);
      toast.show(t('portfolio.validationErrors') || 'Please fix the form errors', 'error');
      return;
    }

    setFormErrors({});
    const purchaseCurrency = formData.type === 'crypto' ? 'USD' : (formData.purchaseCurrency || 'TRY'); // Always USD for crypto

    try {
      const newAssetData = {
        type: formData.type,
        symbol: formData.symbol.toUpperCase(),
        name: formData.name,
        quantity: parseFloat(formData.quantity),
        purchasePrice: parseFloat(formData.purchasePrice),
        purchaseCurrency,
        purchaseDate: formData.purchaseDate,
      };

      const createdAsset = await createAssetMutation.mutateAsync(newAssetData);
      
      // For crypto, ensure both purchaseCurrency and currentCurrency are USD
      // IMPORTANT: Use the purchasePrice from form, not from API (API might return currentPrice)
      const finalPurchasePrice = formData.type === 'crypto' ? parseFloat(formData.purchasePrice) : (createdAsset.purchasePrice || parseFloat(formData.purchasePrice));
      const finalPurchaseCurrency = formData.type === 'crypto' ? 'USD' : (createdAsset.purchaseCurrency || purchaseCurrency);
      const currentCurrency = formData.type === 'crypto' ? 'USD' : (createdAsset.currentCurrency || purchaseCurrency);
      const currentValue = createdAsset.currentValue || (createdAsset.quantity * createdAsset.currentPrice);
      
      // Convert to TRY
      const currentValueInTRY = await convertToTRY(currentValue, currentCurrency);
      let updatedAsset = { 
        ...createdAsset, 
        purchasePrice: finalPurchasePrice, // Use form value for crypto, not API value
        purchaseCurrency: finalPurchaseCurrency, // Ensure purchaseCurrency is USD for crypto
        currentCurrency,
        currentValue,
        currentValueInTRY 
      };
      
      // For crypto, ALWAYS ensure purchaseCurrency and currentCurrency are USD
      if (formData.type === 'crypto') {
        // Check if API returned wrong currency but correct price
        // If purchaseCurrency is TRY but price is high (likely USD), don't convert
        const usdRate = exchangeRates.get('USD_TRY') || 1;
        const isLikelyUSD = updatedAsset.purchasePrice > 100 && usdRate > 1;
        
        // If API returned TRY currency but price is already in USD, just fix the currency
        if (updatedAsset.purchaseCurrency === 'TRY' && isLikelyUSD) {
          console.log(`🔧 API returned TRY currency but price (${updatedAsset.purchasePrice}) is likely USD - fixing currency only`);
          updatedAsset = {
            ...updatedAsset,
            purchaseCurrency: 'USD', // Fix currency without converting price
            currentCurrency: 'USD',
          };
        } else {
          // Force USD currencies regardless of what API returned
          updatedAsset = {
            ...updatedAsset,
            purchaseCurrency: 'USD',
            currentCurrency: 'USD',
          };
        }
        
        // Fix crypto assets to ensure currencies are correct (this will also handle price conversion if needed)
        const fixedAssets = await fixCryptoAssets([updatedAsset]);
        updatedAsset = fixedAssets[0];
        
        console.log('🔧 Fixed crypto asset after add:', {
          symbol: updatedAsset.symbol,
          purchasePrice: updatedAsset.purchasePrice,
          purchaseCurrency: updatedAsset.purchaseCurrency,
          currentPrice: updatedAsset.currentPrice,
          currentCurrency: updatedAsset.currentCurrency,
        });
      }
      
      // For crypto, set purchaseCurrency to USD immediately before state update
      // This ensures the currency is correct even if updatePrices modifies it
      if (formData.type === 'crypto') {
        updatedAsset = {
          ...updatedAsset,
          purchaseCurrency: 'USD',
          currentCurrency: 'USD',
        };
      }
      
      const finalAssets = [...assets, updatedAsset];
      console.log('📝 Adding asset to state:', {
        type: updatedAsset.type,
        symbol: updatedAsset.symbol,
        purchasePrice: updatedAsset.purchasePrice,
        purchaseCurrency: updatedAsset.purchaseCurrency,
      });
      
      // Update state first
      setAssets(finalAssets);
      calculateTotals(finalAssets, false);
      
      // Save initial state to localStorage (without prices yet)
      saveAssetsToStorage(finalAssets);
      
      // Close modal immediately to provide better UX
      resetForm();
      setShowAddModal(false);
      
      // Fetch real-time price for new asset (pass all assets to ensure state is correct)
      // For crypto, updatePrices will preserve purchasePrice and only update currentPrice
      // IMPORTANT: Wait for updatePrices to complete - it will save to localStorage and notify dashboard
      // Use setAssets callback to ensure we have the latest state
      try {
        await updatePrices(finalAssets);
        toast.show(t('portfolio.assetAdded') || 'Asset added successfully', 'success');
      } catch (priceError: any) {
        console.error('Error updating prices after adding asset:', priceError);
        // Asset was added successfully, just price update failed
        toast.show(t('portfolio.assetAdded') || 'Asset added successfully', 'success');
        // Price update error is non-critical, user can manually update prices later
      }
    } catch (error: any) {
      console.error('Error adding asset:', error);
      toast.show(
        error.message || t('portfolio.errorAddingAsset') || 'Failed to add asset',
        'error'
      );
      // Ensure modal is closed even on error
      setShowAddModal(false);
    }
  };

  const handleEditAsset = (asset: Asset) => {
    setEditingAsset(asset);
    setFormData({
      type: asset.type,
      symbol: asset.symbol,
      name: asset.name,
      quantity: asset.quantity.toString(),
      purchasePrice: asset.purchasePrice.toString(),
      purchaseCurrency: asset.type === 'crypto' ? 'USD' : asset.purchaseCurrency, // Always USD for crypto
      purchaseDate: asset.purchaseDate,
    });
    // Set fund search query if editing a fund
    if (asset.type === 'fund') {
      setFundSearchQuery(`${asset.symbol} - ${asset.name}`);
    } else {
      setFundSearchQuery('');
    }
    // Set crypto search query if editing a crypto
    if (asset.type === 'crypto') {
      setCryptoSearchQuery(`${asset.symbol} - ${asset.name}`);
    } else {
      setCryptoSearchQuery('');
    }
    setShowEditModal(true);
  };

  const handleUpdateAsset = async () => {
    if (!editingAsset) return;

    // Validate form
    const errors = validateAssetForm(formData);
    if (errors.length > 0) {
      const errorMap: Record<string, string> = {};
      errors.forEach(err => {
        errorMap[err.field] = err.message;
      });
      setFormErrors(errorMap);
      toast.show(t('portfolio.validationErrors') || 'Please fix the form errors', 'error');
      return;
    }

    setFormErrors({});
    const purchaseCurrency = formData.type === 'crypto' ? 'USD' : (formData.purchaseCurrency || editingAsset.purchaseCurrency); // Always USD for crypto
    
    // Check if symbol or type changed (especially for gold, this means we need to fetch new price)
    const symbolChanged = formData.symbol.toUpperCase() !== editingAsset.symbol.toUpperCase();
    const typeChanged = formData.type !== editingAsset.type;
    const needsPriceUpdate = symbolChanged || typeChanged;
    
    try {
      const updateData = {
        type: formData.type,
        symbol: formData.symbol.toUpperCase(),
        name: formData.name,
        quantity: parseFloat(formData.quantity),
        purchasePrice: parseFloat(formData.purchasePrice),
        purchaseCurrency,
        purchaseDate: formData.purchaseDate,
      };

      const updatedAsset = await updateAssetMutation.mutateAsync({
        id: editingAsset.id,
        data: updateData,
      });

      // For crypto, ensure both purchaseCurrency and currentCurrency are USD
      const finalPurchaseCurrency = formData.type === 'crypto' ? 'USD' : (updatedAsset.purchaseCurrency || purchaseCurrency);
      
      // Preserve current price and value from existing asset if not provided by API
      const currentPrice = updatedAsset.currentPrice ?? editingAsset.currentPrice ?? updatedAsset.purchasePrice;
      const currentCurrency = formData.type === 'crypto' ? 'USD' : (updatedAsset.currentCurrency ?? editingAsset.currentCurrency ?? purchaseCurrency);
      const currentValue = updatedAsset.currentValue ?? editingAsset.currentValue ?? (updatedAsset.quantity * currentPrice);

      // Update TRY equivalents and calculate gain/loss
      const currentValueInTRY = await convertToTRY(currentValue, currentCurrency);
      const purchaseValueInTRY = await convertToTRY(updatedAsset.quantity * updatedAsset.purchasePrice, finalPurchaseCurrency);
      const gainInTRY = currentValueInTRY - purchaseValueInTRY;
      
      // Calculate gain in purchase currency
      const purchaseValue = updatedAsset.quantity * updatedAsset.purchasePrice;
      const gain = currentValue - purchaseValue;
      const gainPercent = purchaseValue > 0 ? ((currentValue - purchaseValue) / purchaseValue) * 100 : 0;
      
      const finalAsset = {
        ...updatedAsset,
        purchaseCurrency: finalPurchaseCurrency, // Ensure purchaseCurrency is USD for crypto
        currentPrice,
        currentCurrency,
        currentValue,
        currentValueInTRY,
        gainInTRY,
        gain,
        gainPercent,
      };

      const updatedAssets = assets.map(asset => 
        asset.id === editingAsset.id ? finalAsset : asset
      );
      setAssets(updatedAssets);
      calculateTotals(updatedAssets, false);
      saveAssetsToStorage(updatedAssets);

      // If symbol or type changed, fetch new price (pass all assets to ensure state is correct)
      if (needsPriceUpdate) {
        console.log(`🔄 Symbol or type changed, fetching new price for ${finalAsset.type}:${finalAsset.symbol}`);
        await updatePrices(updatedAssets);
      }

      toast.show(t('portfolio.assetUpdated') || 'Asset updated successfully', 'success');
      resetForm();
      setShowEditModal(false);
      setEditingAsset(null);
    } catch (error: any) {
      console.error('Error updating asset:', error);
      toast.show(
        error.message || t('portfolio.errorUpdatingAsset') || 'Failed to update asset',
        'error'
      );
    }
  };

  const handleDeleteAsset = (asset: Asset) => {
    setAssetToDelete(asset);
    setShowDeleteModal(true);
  };

  const confirmDeleteAsset = async () => {
    if (!assetToDelete) return;

    try {
      await deleteAssetMutation.mutateAsync(assetToDelete.id);
      
      // Update state immediately (optimistic update)
      const updatedAssets = assets.filter(asset => asset.id !== assetToDelete.id);
      setAssets(updatedAssets);
      calculateTotals(updatedAssets, false);
      calculateTotalPurchaseValueAtCurrentBuyPrice(updatedAssets);
      
      // Note: localStorage is already updated by the mutation in api-client
      // But we'll also update it here to ensure consistency
      saveAssetsToStorage(updatedAssets);
      
      toast.show(t('portfolio.assetDeleted') || 'Asset deleted successfully', 'success');
      
      // Close modal
      setShowDeleteModal(false);
      setAssetToDelete(null);
    } catch (error: any) {
      console.error('Error deleting asset:', error);
      toast.show(
        error.message || t('portfolio.errorDeletingAsset') || 'Failed to delete asset',
        'error'
      );
      // Don't close modal on error, let user try again
    }
  };

  const handleRefreshPrices = () => {
    updatePrices(assets);
  };

  const getDefaultsForAssetType = (type: string) => {
    if (type === 'silver') {
      return { symbol: 'AG', name: 'KG Külçe Gümüş' };
    }
    return { symbol: '', name: '' };
  };

  const getPurchaseCurrencyForType = (type: string) => {
    if (type === 'stock' || type === 'currency' || type === 'crypto') return 'USD';
    return 'TRY';
  };

  const handleAssetTypeChange = (newType: string) => {
    const { symbol, name } = getDefaultsForAssetType(newType);
    setFormData((prev) => ({
      ...prev,
      type: newType,
      symbol,
      name,
      quantity: '',
      purchasePrice: '',
      purchaseCurrency: getPurchaseCurrencyForType(newType),
    }));
    setFormErrors({});
    setSymbolSearchQuery('');
    setSymbolSuggestions([]);
    setShowSymbolSuggestions(false);
    setFundSearchQuery('');
    setFundSuggestions([]);
    setShowFundSuggestions(false);
    setCryptoSearchQuery('');
    setCryptoSuggestions([]);
    setShowCryptoSuggestions(false);
  };

  const handleQuantityChange = (value: string) => {
    let next = value;
    // Browser spinner with tiny steps can emit scientific notation (e.g. 1e-8)
    if (next && /e/i.test(next)) {
      const num = Number(next);
      if (!Number.isNaN(num)) {
        next = num.toLocaleString('en-US', {
          useGrouping: false,
          maximumFractionDigits: 8,
        });
      }
    }
    setFormData((prev) => ({ ...prev, quantity: next }));
  };

  const resetForm = () => {
    // Get today's date in YYYY-MM-DD format
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const todayStr = `${year}-${month}-${day}`;
    
    setFormData({
      type: 'stock',
      symbol: '',
      name: '',
      quantity: '',
      purchasePrice: '',
      purchaseCurrency: 'USD',
      purchaseDate: todayStr, // Auto-set to today's date
    });
    setSymbolSearchQuery('');
    setSymbolSuggestions([]);
    setShowSymbolSuggestions(false);
    // Reset fund list loading ref when form is reset
    fundListLoadedRef.current = false;
    // Reset crypto list loading ref when form is reset
    cryptoListLoadedRef.current = false;
    setCryptoSearchQuery('');
    setCryptoSuggestions([]);
    setShowCryptoSuggestions(false);
  };

  // Symbol search handler with debounce
  useEffect(() => {
    if (formData.type !== 'stock') {
      setSymbolSuggestions([]);
      setShowSymbolSuggestions(false);
      return;
    }

    if (!symbolSearchQuery || symbolSearchQuery.length < 1) {
      setSymbolSuggestions([]);
      setShowSymbolSuggestions(false);
      return;
    }

    console.log('Searching for symbols:', symbolSearchQuery);

    const timeoutId = setTimeout(async () => {
      // Don't search if we're in the middle of selecting a symbol
      if (isSelectingSymbolRef.current) {
        return;
      }
      
      try {
        console.log('Calling searchStockSymbols with:', symbolSearchQuery);
        const results = await searchStockSymbols(symbolSearchQuery);
        console.log('Search results:', results);
        setSymbolSuggestions(results);
        // Only show suggestions if we're not selecting and there are results
        if (results.length > 0 && !isSelectingSymbolRef.current) {
          setShowSymbolSuggestions(true);
        }
      } catch (error) {
        console.error('Error searching symbols:', error);
        setSymbolSuggestions([]);
        setShowSymbolSuggestions(false);
      }
    }, 500); // Debounce 500ms

    return () => clearTimeout(timeoutId);
  }, [symbolSearchQuery, formData.type]);

  // Fetch gold types when GOLD is selected
  useEffect(() => {
    if (formData.type === 'gold' && goldTypes.length === 0 && !loadingGoldTypes) {
      setLoadingGoldTypes(true);
      getGoldTypes()
        .then((types) => {
          console.log('✅ Gold types loaded:', types);
          setGoldTypes(types);
        })
        .catch((error) => {
          console.error('❌ Error loading gold types:', error);
        })
        .finally(() => {
          setLoadingGoldTypes(false);
        });
    }
  }, [formData.type, goldTypes.length, loadingGoldTypes]);

  // Fetch currency types when CURRENCY is selected
  useEffect(() => {
    if (formData.type === 'currency' && currencyTypes.length === 0 && !loadingCurrencyTypes) {
      setLoadingCurrencyTypes(true);
      getCurrencyTypes()
        .then((types) => {
          console.log('✅ Currency types loaded:', types);
          setCurrencyTypes(types);
        })
        .catch((error) => {
          console.error('❌ Error loading currency types:', error);
        })
        .finally(() => {
          setLoadingCurrencyTypes(false);
        });
    }
  }, [formData.type, currencyTypes.length, loadingCurrencyTypes]);

  // Fetch fund list when FUND is selected
  useEffect(() => {
    if (formData.type === 'fund' && !fundListLoadedRef.current) {
      setLoadingFundList(true);
      setFundListError(null); // Clear previous errors
      fundListLoadedRef.current = true; // Mark as loading to prevent duplicate calls
      getFundList()
        .then((funds) => {
          console.log('✅ Fund list loaded:', funds.length, 'funds');
          if (funds.length === 0) {
            setFundListError(t('portfolio.fundListEmpty'));
          }
          setFundList(funds);
          setLoadingFundList(false);
        })
        .catch((error: any) => {
          console.error('❌ Error loading fund list:', error);
          const errorMessage = error.message || 'Fon listesi yüklenirken bir hata oluştu.';
          setFundListError(errorMessage);
          fundListLoadedRef.current = false; // Reset on error to allow retry
          setLoadingFundList(false);
        });
    } else if (formData.type !== 'fund') {
      // Reset ref when switching away from fund type
      fundListLoadedRef.current = false;
      setFundListError(null);
    }
  }, [formData.type]); // Only depend on formData.type to prevent re-renders

  // Filter fund suggestions based on search query
  useEffect(() => {
    if (formData.type === 'fund' && fundList.length > 0) {
      if (!fundSearchQuery || fundSearchQuery.length < 1) {
        setFundSuggestions([]);
        setShowFundSuggestions(false);
        return;
      }

      const query = fundSearchQuery.toLowerCase().trim();
      const filtered = fundList.filter(fund => 
        fund.fon_kodu.toLowerCase().includes(query) || 
        fund.fon_adi.toLowerCase().includes(query)
      );
      
      setFundSuggestions(filtered.slice(0, 10)); // Limit to 10 suggestions
      setShowFundSuggestions(filtered.length > 0);
    } else {
      setFundSuggestions([]);
      setShowFundSuggestions(false);
    }
  }, [fundSearchQuery, fundList, formData.type]);

  // Fetch crypto list when CRYPTO is selected
  useEffect(() => {
    if (formData.type === 'crypto' && !cryptoListLoadedRef.current) {
      setLoadingCryptoList(true);
      setCryptoListError(null); // Clear previous errors
      cryptoListLoadedRef.current = true; // Mark as loading to prevent duplicate calls
      // Set purchase currency to USD when crypto type is selected
      setFormData((prev) => ({
        ...prev,
        purchaseCurrency: 'USD',
      }));
      getCryptoList()
        .then((cryptos) => {
          console.log('✅ Crypto list loaded:', cryptos.length, 'cryptos');
          if (cryptos.length === 0) {
            setCryptoListError(t('portfolio.cryptoListEmpty'));
          }
          setCryptoList(cryptos);
          setLoadingCryptoList(false);
        })
        .catch((error: any) => {
          console.error('❌ Error loading crypto list:', error);
          const errorMessage = error.message || 'Kripto listesi yüklenirken bir hata oluştu.';
          setCryptoListError(errorMessage);
          cryptoListLoadedRef.current = false; // Reset on error to allow retry
          setLoadingCryptoList(false);
        });
    } else if (formData.type !== 'crypto') {
      // Reset ref when switching away from crypto type
      cryptoListLoadedRef.current = false;
      setCryptoListError(null);
    }
  }, [formData.type, t]); // Only depend on formData.type to prevent re-renders

  // Filter crypto suggestions based on search query
  useEffect(() => {
    if (formData.type === 'crypto' && cryptoList.length > 0) {
      if (!cryptoSearchQuery || cryptoSearchQuery.length < 1) {
        setCryptoSuggestions([]);
        setShowCryptoSuggestions(false);
        return;
      }

      const query = cryptoSearchQuery.toLowerCase().trim();
      const filtered = cryptoList.filter(crypto => 
        crypto.symbol.toLowerCase().includes(query) || 
        crypto.name.toLowerCase().includes(query)
      );
      
      setCryptoSuggestions(filtered.slice(0, 10)); // Limit to 10 suggestions
      setShowCryptoSuggestions(filtered.length > 0);
    } else {
      setCryptoSuggestions([]);
      setShowCryptoSuggestions(false);
    }
  }, [cryptoSearchQuery, cryptoList, formData.type]);

  // Fetch silver data when silver type is selected
  useEffect(() => {
    if (formData.type === 'silver' && !silverDataLoadedRef.current) {
      setLoadingSilverData(true);
      setSilverDataError(null);
      silverDataLoadedRef.current = true;
      getSilverData()
        .then((data) => {
          if (data) {
            console.log('✅ Silver data loaded:', data);
            setSilverData(data);
            // Auto-fill price; keep fixed silver symbol/name
            setFormData((prev) => {
              if (prev.type !== 'silver') return prev;
              return {
                ...prev,
                symbol: 'AG',
                name: 'KG Külçe Gümüş',
                purchasePrice: data.satisNumeric.toFixed(4),
                purchaseCurrency: 'TRY', // Silver is always in TRY
              };
            });
          } else {
            setSilverDataError(t('portfolio.silverDataNotFound'));
          }
          setLoadingSilverData(false);
        })
        .catch((error: any) => {
          console.error('❌ Error loading silver data:', error);
          const errorMessage = error.message || 'Gümüş verisi yüklenirken bir hata oluştu.';
          setSilverDataError(errorMessage);
          silverDataLoadedRef.current = false; // Reset on error to allow retry
          setLoadingSilverData(false);
        });
    } else if (formData.type !== 'silver') {
      // Reset ref when switching away from silver type
      silverDataLoadedRef.current = false;
      setSilverDataError(null);
    }
  }, [formData.type]);

  // Handle symbol selection
  const handleSymbolSelect = async (symbol: StockSymbol) => {
    console.log('🎯 Symbol selected:', symbol);
    const selectedSymbol = symbol.symbol;
    
    // Mark that we're selecting to prevent useEffect from reopening dropdown
    isSelectingSymbolRef.current = true;
    
    // Immediately close suggestions
    setShowSymbolSuggestions(false);
    
    // Immediately update symbol and name from suggestion
    setFormData((prev) => ({
      ...prev,
      symbol: selectedSymbol,
      name: symbol.name || selectedSymbol,
      purchaseCurrency: symbol.currency || 'TRY',
    }));
    
    // Update search query to match
    setSymbolSearchQuery(selectedSymbol);
    
    setLoadingStockDetails(true);

    try {
      console.log('📞 Fetching stock details for:', symbol.symbol);
      console.log('📞 getStockDetails function exists:', typeof getStockDetails);
      const details = await getStockDetails(symbol.symbol);
      console.log('✅ Stock details received:', details);
      console.log('✅ Details type:', typeof details);
      console.log('✅ Details currentPrice:', details?.currentPrice);
      
      if (details) {
        console.log('📊 Details object:', {
          symbol: details.symbol,
          name: details.name,
          currentPrice: details.currentPrice,
          currency: details.currency,
        });

        if (details.currentPrice !== undefined && details.currentPrice !== null && details.priceAvailable !== false) {
          const priceStr = typeof details.currentPrice === 'number' 
            ? details.currentPrice.toFixed(2)
            : String(details.currentPrice);
          
          setFormData((prev) => ({
            ...prev,
            symbol: details.symbol,
            name: details.name || symbol.name || symbol.symbol,
            purchasePrice: priceStr,
            purchaseCurrency: details.currency || symbol.currency || 'USD',
          }));
          
          console.log('✅ Form updated with price:', {
            symbol: details.symbol,
            name: details.name,
            price: priceStr,
            currency: details.currency,
          });
        } else {
          console.warn('⚠️ currentPrice is not available in details:', details);
          // Update without price - user will need to enter manually
          setFormData((prev) => ({
            ...prev,
            symbol: details.symbol,
            name: details.name || symbol.name || symbol.symbol,
            purchaseCurrency: details.currency || symbol.currency || 'USD',
            // Leave purchasePrice empty so user can enter manually
          }));
          
          // Show a message to user (optional - you can add a toast/notification here)
          if (details.message) {
            console.info('ℹ️', details.message);
            // You could show a toast notification here
            // toast.info(details.message);
          }
          
          // Show visual indicator that price needs manual entry
          // The purchasePrice field will be empty, so user knows to enter it
        }
      } else {
        // If details not available, use suggestion data
        console.warn('⚠️ Stock details not available, using suggestion data');
        setFormData((prev) => ({
          ...prev,
          symbol: selectedSymbol,
          name: symbol.name || selectedSymbol,
          purchaseCurrency: symbol.currency || 'TRY',
        }));
        console.log('✅ Form updated with suggestion data:', {
          symbol: selectedSymbol,
          name: symbol.name || selectedSymbol,
          currency: symbol.currency || 'TRY',
        });
      }
    } catch (error: any) {
      console.error('❌ Error fetching stock details:', error);
      // Fallback to suggestion data - ensure symbol is set
      setFormData((prev) => ({
        ...prev,
        symbol: selectedSymbol,
        name: symbol.name || selectedSymbol,
        purchaseCurrency: symbol.currency || 'TRY',
      }));
      console.log('✅ Form updated with fallback data:', {
        symbol: selectedSymbol,
        name: symbol.name || selectedSymbol,
        currency: symbol.currency || 'TRY',
      });
    } finally {
      setLoadingStockDetails(false);
      // Reset selection flag after all updates are done
      setTimeout(() => {
        isSelectingSymbolRef.current = false;
      }, 500);
    }
  };

  const getAssetTypeColor = useCallback((type: string) => {
    const colors: Record<string, { light: string; dark: string }> = {
      stock: { 
        light: 'bg-blue-100 text-blue-800 border-2 border-blue-300', 
        dark: 'bg-blue-600/60 text-blue-50 border-2 border-blue-400 shadow-lg shadow-blue-500/60' 
      },
      gold: { 
        light: 'bg-yellow-100 text-yellow-800 border-2 border-yellow-300', 
        dark: 'bg-yellow-600/60 text-yellow-50 border-2 border-yellow-400 shadow-lg shadow-yellow-500/60' 
      },
      currency: { 
        light: 'bg-green-100 text-green-800 border-2 border-green-300', 
        dark: 'bg-green-600/60 text-green-50 border-2 border-green-400 shadow-lg shadow-green-500/60' 
      },
      cash: { 
        light: 'bg-gray-100 text-gray-800 border-2 border-gray-300', 
        dark: 'bg-gray-600/60 text-gray-50 border-2 border-gray-400 shadow-lg shadow-gray-500/60' 
      },
      silver: { 
        light: 'bg-slate-100 text-slate-800 border-2 border-slate-300', 
        dark: 'bg-slate-600/60 text-slate-50 border-2 border-slate-400 shadow-lg shadow-slate-500/60' 
      },
      fund: { 
        light: 'bg-purple-100 text-purple-800 border-2 border-purple-300', 
        dark: 'bg-purple-600/60 text-purple-50 border-2 border-purple-400 shadow-lg shadow-purple-500/60' 
      },
      crypto: { 
        light: 'bg-orange-100 text-orange-800 border-2 border-orange-300', 
        dark: 'bg-orange-600/60 text-orange-50 border-2 border-orange-400 shadow-lg shadow-orange-500/60' 
      },
    };
    const colorSet = colors[type] || { 
      light: 'bg-gray-100 text-gray-800 border-2 border-gray-300', 
      dark: 'bg-gray-600/60 text-gray-50 border-2 border-gray-400 shadow-lg shadow-gray-500/60' 
    };
    return theme === 'dark' ? colorSet.dark : colorSet.light;
  }, [theme]);

  const getAssetTypeLabel = useCallback((type: string) => {
    const labels: Record<string, string> = {
      stock: t('assetType.stock'),
      gold: t('assetType.gold'),
      silver: t('assetType.silver'),
      currency: t('assetType.currency'),
      cash: t('assetType.cash'),
      fund: t('assetType.fund'),
      crypto: t('assetType.crypto'),
    };
    return labels[type] || type.toUpperCase();
  }, [t]);

  // Filter and sort assets
  const filteredAndSortedAssets = useMemo(() => {
    let filtered = assets;

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = assets.filter(
        (asset) => {
          const assetTypeLabel = getAssetTypeLabel(asset.type).toLowerCase();
          return (
            asset.name.toLowerCase().includes(query) ||
            asset.symbol.toLowerCase().includes(query) ||
            asset.type.toLowerCase().includes(query) ||
            assetTypeLabel.includes(query)
          );
        }
      );
    }

    // Apply sorting
    const sorted = [...filtered].sort((a, b) => {
      let comparison = 0;

      switch (sortBy) {
        case 'name':
          comparison = a.name.localeCompare(b.name);
          break;
        case 'gainPercent':
          comparison = a.gainPercent - b.gainPercent;
          break;
        case 'currentValue':
          comparison = a.currentValueInTRY - b.currentValueInTRY;
          break;
        case 'type':
          comparison = a.type.localeCompare(b.type);
          break;
        default:
          comparison = 0;
      }

      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return sorted;
  }, [assets, searchQuery, sortBy, sortOrder, getAssetTypeLabel]);

  const formatCurrency = useCallback((value: number, currency: string = 'TRY') => {
    // Convert to selected currency if needed
    let displayValue = value;
    let displayCurrency = currency;
    
    // If value is already in selected currency, no conversion needed
    if (currency === selectedCurrency) {
      displayCurrency = selectedCurrency;
    } else {
      // First convert to TRY if not already
      if (currency !== 'TRY') {
        const rateKey = `${currency}_TRY`;
        const rate = exchangeRates.get(rateKey);
        if (rate) {
          displayValue = value * rate; // Now in TRY
        }
      }
      // Then convert from TRY to selected currency if needed
      if (selectedCurrency !== 'TRY') {
        displayValue = convertFromTRY(displayValue, selectedCurrency);
      }
      displayCurrency = selectedCurrency;
    }
    
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: displayCurrency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(displayValue);
  }, [selectedCurrency, exchangeRates, convertFromTRY]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
        <Navigation />
        <div className="max-w-7xl mx-auto p-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-48 mb-8"></div>
            <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
      <Navigation />
      <div className="max-w-7xl mx-auto p-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
            {t('portfolio.title')}
          </h1>
          <div className="flex items-center gap-3">
            <button
              onClick={handleRefreshPrices}
              disabled={updatingPrices}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {updatingPrices ? (
                <>
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  {t('common.loading')}
                </>
              ) : (
                <>
                  🔄 {t('portfolio.currentPrice')}
                </>
              )}
            </button>
          </div>
        </div>
          
        {/* Loading Overlay for Price Update */}
        {updatingPrices && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[99999] pointer-events-auto" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 99999 }}>
            <div className="bg-white dark:bg-gray-800 backdrop-blur-md rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl" style={{ position: 'relative', zIndex: 99999 }}>
              <div className="text-center">
                {/* Currency Icons Dancing Animation */}
                <div className="relative h-32 flex items-center justify-center gap-8">
                  {/* Dollar Icon - Green */}
                  <div
                    className="text-6xl"
                    style={{
                      animation: 'dance 2s ease-in-out infinite',
                      animationDelay: '0s',
                      filter: 'drop-shadow(0 4px 8px rgba(16, 185, 129, 0.4))',
                    }}
                  >
                    💵
                  </div>
                  
                  {/* Gold Icon - Yellow/Amber */}
                  <div
                    className="text-6xl"
                    style={{
                      animation: 'dance 2s ease-in-out infinite',
                      animationDelay: '0.3s',
                      filter: 'drop-shadow(0 4px 8px rgba(245, 158, 11, 0.4))',
                    }}
                  >
                    🪙
                  </div>
                  
                  {/* Turkish Lira Icon - Red */}
                  <div
                    className="text-6xl font-bold"
                    style={{
                      animation: 'dance 2s ease-in-out infinite',
                      animationDelay: '0.6s',
                      color: '#ef4444',
                      filter: 'drop-shadow(0 4px 8px rgba(239, 68, 68, 0.4))',
                    }}
                  >
                    ₺
                  </div>
                </div>
                
                {/* Loading Text at Bottom */}
                <div className="mt-6">
                  <p className="text-sm text-gray-700 dark:text-gray-300 font-medium">
                    Varlıkların değerlemesi yapılıyor...
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Error message */}
        {priceUpdateError && (
          <div className="mt-4 p-4 bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <p className="text-sm text-yellow-800 dark:text-yellow-200">
              ⚠️ {priceUpdateError}
            </p>
            <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-1">
              {typeof window !== 'undefined' && window.location.hostname === 'localhost'
                ? 'Make sure the API server is running on http://localhost:3001'
                : 'API server is not configured. Please set NEXT_PUBLIC_API_URL environment variable.'}
            </p>
            {typeof window !== 'undefined' && window.location.hostname === 'localhost' && (
              <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-1">
                Test: <a href="http://localhost:3001/health" target="_blank" className="underline">http://localhost:3001/health</a>
              </p>
            )}
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
            <div className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
              {t('portfolio.totalPortfolioValue')}
            </div>
            <div className="text-3xl font-bold text-gray-900 dark:text-gray-100">
              {formatCurrency(totalValue, 'TRY')}
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
            <div className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
              {t('portfolio.totalGainLoss')}
            </div>
            <div
              className={`text-3xl font-bold ${
                totalGain >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
              }`}
            >
              {totalGain >= 0 ? '+' : ''}
              {formatCurrency(totalGain, 'TRY')}
            </div>
            <div
              className={`text-sm mt-1 ${
                totalGainPercent >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
              }`}
            >
              {totalGainPercent >= 0 ? '+' : ''}
              {totalGainPercent.toFixed(2)}%
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
            <div className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
              {t('portfolio.totalAssets')}
            </div>
            <div className="text-3xl font-bold text-gray-900 dark:text-gray-100">
              {assets.length}
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
            <div className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
              {t('portfolio.totalPurchaseValueAtCurrentBuyPrice')}
            </div>
            <div className="text-3xl font-bold text-gray-900 dark:text-gray-100">
              {formatCurrency(totalPurchaseValueAtCurrentBuyPrice, 'TRY')}
            </div>
          </div>
        </div>

        {/* Assets Table */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 pt-6 pb-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                {t('portfolio.assets')}
              </h2>
              <button
                onClick={() => {
                  resetForm();
                  setShowAddModal(true);
                  // Clear fund search when opening add modal
                  setFundSearchQuery('');
                  setFundSuggestions([]);
                  setShowFundSuggestions(false);
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium flex items-center gap-2 shadow-sm hover:shadow-md mt-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                {t('portfolio.addAsset')}
              </button>
            </div>
            
            {/* Search and Sort Controls */}
            <div className="mt-4 mb-6">
              <div className="flex items-center gap-4">
                {/* Search Input */}
                <div className="flex-1 flex items-center">
                  <div className="flex items-center justify-center text-gray-400 h-10 mr-[10px]">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                  <div className="flex-1 relative">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t('portfolio.searchAssets') || 'Varlık ara... (isim, sembol, tip)'}
                      className="w-full h-10 pl-4 pr-4 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>
                
                {/* Sort Controls */}
                <div className="flex items-center gap-2">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                    className="h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm"
                  >
                    <option value="name">{t('portfolio.sortByName') || 'İsme Göre'}</option>
                    <option value="gainPercent">{t('portfolio.sortByGain') || 'Kar Oranına Göre'}</option>
                    <option value="currentValue">{t('portfolio.sortByValue') || 'Değere Göre'}</option>
                    <option value="type">{t('portfolio.sortByType') || 'Tipe Göre'}</option>
                  </select>
                  <button
                    onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                    className="h-10 w-10 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors flex items-center justify-center"
                    title={sortOrder === 'asc' ? (t('portfolio.sortDesc') || 'Azalan') : (t('portfolio.sortAsc') || 'Artan')}
                  >
                    {sortOrder === 'asc' ? (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>
              
              {/* Results count */}
              {searchQuery && (
                <div className="mt-3 text-sm text-gray-600 dark:text-gray-400">
                  {filteredAndSortedAssets.length} {t('portfolio.results')} {t('portfolio.found') || 'bulundu'}
                </div>
              )}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {t('portfolio.assetType') || 'Varlık Tipi'}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {t('portfolio.asset')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {t('portfolio.quantity')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {t('portfolio.purchasePrice')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {t('portfolio.currentPrice')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {t('portfolio.currentValue')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {t('portfolio.gainLoss')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {t('portfolio.actions')}
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {filteredAndSortedAssets.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                      {searchQuery ? (
                        <div>
                          <p className="text-lg font-medium mb-2">{t('portfolio.noAssetsFound') || 'Varlık bulunamadı'}</p>
                          <p className="text-sm">{t('portfolio.tryDifferentSearch') || 'Farklı bir arama terimi deneyin'}</p>
                        </div>
                      ) : (
                        <div>
                          <p className="text-lg font-medium mb-2">{t('portfolio.noAssets') || 'Henüz varlık eklenmemiş'}</p>
                          <button
                            onClick={() => {
                              resetForm();
                              setShowAddModal(true);
                            }}
                            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                          >
                            {t('portfolio.addFirstAsset') || 'İlk Varlığı Ekle'}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ) : (
                  filteredAndSortedAssets.map((asset) => (
                  <tr key={asset.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center justify-center px-4 py-2 text-xs font-bold rounded-lg whitespace-nowrap transition-all duration-200 ${
                          asset.type.toLowerCase() === 'stock' 
                            ? 'bg-blue-500 text-white border-2 border-blue-400 shadow-lg shadow-blue-500/40 hover:shadow-blue-500/60'
                            : asset.type.toLowerCase() === 'gold'
                            ? 'bg-yellow-500 text-white border-2 border-yellow-400 shadow-lg shadow-yellow-500/40 hover:shadow-yellow-500/60'
                            : asset.type.toLowerCase() === 'currency'
                            ? 'bg-green-500 text-white border-2 border-green-400 shadow-lg shadow-green-500/40 hover:shadow-green-500/60'
                            : asset.type.toLowerCase() === 'cash'
                            ? 'bg-indigo-500 text-white border-2 border-indigo-300 shadow-lg shadow-indigo-500/50 hover:shadow-indigo-500/70'
                            : asset.type.toLowerCase() === 'silver'
                            ? 'bg-slate-500 text-white border-2 border-slate-400 shadow-lg shadow-slate-500/40 hover:shadow-slate-500/60'
                            : asset.type.toLowerCase() === 'fund'
                            ? 'bg-purple-500 text-white border-2 border-purple-400 shadow-lg shadow-purple-500/40 hover:shadow-purple-500/60'
                            : asset.type.toLowerCase() === 'crypto'
                            ? 'bg-orange-500 text-white border-2 border-orange-400 shadow-lg shadow-orange-500/40 hover:shadow-orange-500/60'
                            : 'bg-gray-500 text-white border-2 border-gray-400 shadow-lg shadow-gray-500/40 hover:shadow-gray-500/60'
                        }`}
                      >
                        {getAssetTypeLabel(asset.type)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-col">
                        <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {asset.name}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {asset.symbol}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                      {asset.quantity.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                      {(() => {
                        // For crypto, always use USD
                        const displayCurrency = asset.type.toLowerCase() === 'crypto' ? 'USD' : asset.purchaseCurrency;
                        const displayPrice = asset.type.toLowerCase() === 'crypto' && asset.purchaseCurrency === 'TRY' 
                          ? asset.purchasePrice / (exchangeRates.get('USD_TRY') || 1)
                          : asset.purchasePrice;
                        const usdTryRate = exchangeRates.get('USD_TRY') || 1;
                        return (
                          <>
                            <div>{formatCurrency(displayPrice, displayCurrency)}</div>
                            {displayCurrency !== 'TRY' && displayCurrency && usdTryRate > 1 && (
                              <div className="text-xs text-gray-500 dark:text-gray-400">
                                ≈ {formatCurrency(
                                  displayPrice * usdTryRate,
                                  'TRY'
                                )}
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                      {(() => {
                        // For crypto, always use USD
                        const displayCurrency = asset.type.toLowerCase() === 'crypto' ? 'USD' : (asset.currentCurrency || asset.purchaseCurrency);
                        const displayPrice = asset.type.toLowerCase() === 'crypto' && asset.currentCurrency === 'TRY'
                          ? asset.currentPrice / (exchangeRates.get('USD_TRY') || 1)
                          : asset.currentPrice;
                        const usdTryRate = exchangeRates.get('USD_TRY') || 1;
                        return (
                          <>
                            <div>{formatCurrency(displayPrice, displayCurrency)}</div>
                            {displayCurrency !== 'TRY' && displayCurrency && usdTryRate > 1 && (
                              <div className="text-xs text-gray-500 dark:text-gray-400">
                                ≈ {formatCurrency(
                                  displayPrice * usdTryRate,
                                  'TRY'
                                )}
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">
                      {(() => {
                        // For crypto, always use USD
                        const displayCurrency = asset.type.toLowerCase() === 'crypto' ? 'USD' : (asset.currentCurrency || asset.purchaseCurrency);
                        const displayValue = asset.type.toLowerCase() === 'crypto' && asset.currentCurrency === 'TRY'
                          ? asset.currentValue / (exchangeRates.get('USD_TRY') || 1)
                          : asset.currentValue;
                        const usdTryRate = exchangeRates.get('USD_TRY') || 1;
                        return (
                          <>
                            <div>{formatCurrency(displayValue, displayCurrency)}</div>
                            {displayCurrency !== 'TRY' && displayCurrency && usdTryRate > 1 && (
                              <div className="text-xs text-gray-500 dark:text-gray-400">
                                ≈ {formatCurrency(asset.currentValueInTRY || (displayValue * usdTryRate), 'TRY')}
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div
                        className={`text-sm font-medium ${
                          asset.gain >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {asset.gain >= 0 ? '+' : ''}
                        {formatCurrency(asset.gain, asset.purchaseCurrency)}
                      </div>
                      <div
                        className={`text-xs ${
                          asset.gainPercent >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {asset.gainPercent >= 0 ? '+' : ''}
                        {asset.gainPercent.toFixed(2)}%
                      </div>
                      {asset.purchaseCurrency !== 'TRY' && (
                        <div className={`text-xs text-gray-500 dark:text-gray-400 mt-1 ${
                          asset.gainInTRY >= 0 ? '' : 'text-red-600 dark:text-red-400'
                        }`}>
                          ≈ {asset.gainInTRY >= 0 ? '+' : ''}
                          {formatCurrency(
                            asset.gainInTRY || (asset.gain * (exchangeRates.get(`${asset.type.toLowerCase() === 'crypto' ? 'USD' : asset.purchaseCurrency}_TRY`) || 1)),
                            'TRY'
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEditAsset(asset)}
                          className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 transition-colors"
                          title={t('portfolio.editAsset')}
                        >
                          <svg
                            className="w-5 h-5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                            />
                          </svg>
                        </button>
                        <button
                          onClick={() => handleDeleteAsset(asset)}
                          className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 transition-colors"
                          title={t('portfolio.deleteAsset')}
                        >
                          <svg
                            className="w-5 h-5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add Asset Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999] p-4" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto modal-content shadow-2xl" style={{ overflowX: 'visible', position: 'relative' }}>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {t('portfolio.addNewAsset')}
              </h2>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  resetForm();
                }}
                className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 text-2xl"
              >
                ×
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAddAsset();
              }}
              className="space-y-6"
            >
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('portfolio.assetType')}
                </label>
                <select
                  value={formData.type}
                  onChange={(e) => handleAssetTypeChange(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  required
                >
                  <option value="" disabled>Varlık Tipi Seçin</option>
                  <option value="stock">{t('assetType.stock')}</option>
                  <option value="gold">{t('assetType.gold')}</option>
                  <option value="silver">{t('assetType.silver')}</option>
                  <option value="currency">{t('assetType.currency')}</option>
                  <option value="cash">{t('assetType.cash')}</option>
                  <option value="fund">{t('assetType.fund')}</option>
                  <option value="crypto">{t('assetType.crypto')}</option>
                </select>
              </div>

              <div className="relative mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('portfolio.symbol')}
                </label>
                {formData.type === 'stock' ? (
                  <>
                    <div className="relative">
                      <input
                        type="text"
                        value={formData.symbol || ''}
                        onChange={(e) => {
                          const value = e.target.value;
                          console.log('Symbol input changed:', value);
                          setSymbolSearchQuery(value);
                          setFormData((prev) => ({ ...prev, symbol: value }));
                          // Reset selection flag when user types
                          isSelectingSymbolRef.current = false;
                        }}
                        onFocus={() => {
                          console.log('Symbol input focused, suggestions:', symbolSuggestions.length);
                          if (symbolSuggestions.length > 0 && !isSelectingSymbolRef.current) {
                            setShowSymbolSuggestions(true);
                          }
                        }}
                        onBlur={(e) => {
                          // If we're selecting a symbol, don't hide suggestions
                          if (isSelectingSymbolRef.current) {
                            // Reset flag after a short delay
                            setTimeout(() => {
                              isSelectingSymbolRef.current = false;
                            }, 200);
                            return;
                          }
                          
                          // Use a delay to ensure click event fires first
                          setTimeout(() => {
                            // Only hide if we're not selecting and suggestions are still open
                            if (!isSelectingSymbolRef.current && showSymbolSuggestions) {
                              setShowSymbolSuggestions(false);
                            }
                          }, 250);
                        }}
                        className={`w-full px-3 pr-10 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 ${
                          formErrors.symbol 
                            ? 'border-red-500 dark:border-red-500' 
                            : 'border-gray-300 dark:border-gray-600'
                        }`}
                        placeholder={t('portfolio.searchStockPlaceholder')}
                        required
                        autoComplete="off"
                      />
                      {formErrors.symbol && (
                        <p className="mt-1 text-sm text-red-600 dark:text-red-400">{formErrors.symbol}</p>
                      )}
                      {/* Loading or Results Indicator */}
                      {loadingStockDetails ? (
                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                          <svg className="animate-spin h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                        </div>
                      ) : symbolSearchQuery.length > 0 && symbolSuggestions.length > 0 && (
                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                          <span className="text-xs text-gray-400">{symbolSuggestions.length} {t('portfolio.results')}</span>
                        </div>
                      )}
                    </div>
                    {showSymbolSuggestions && symbolSuggestions.length > 0 && (
                      <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg max-h-60 overflow-y-auto symbol-suggestion-list">
                        {symbolSuggestions.map((suggestion) => (
                          <button
                            key={suggestion.symbol}
                            type="button"
                            onMouseDown={(e) => {
                              // Mark that we're selecting - prevent blur from closing dropdown
                              isSelectingSymbolRef.current = true;
                              // Prevent default to stop blur, but allow click
                              e.preventDefault();
                              e.stopPropagation();
                              console.log('MouseDown on suggestion:', suggestion.symbol);
                            }}
                            onClick={async (e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              console.log('✅ Click on suggestion:', suggestion.symbol);
                              // Mark that we're done with mouse interaction
                              isSelectingSymbolRef.current = false;
                              // Close suggestions immediately
                              setShowSymbolSuggestions(false);
                              // Handle selection immediately
                              console.log('📞 Calling handleSymbolSelect with:', suggestion);
                              try {
                                await handleSymbolSelect(suggestion);
                                console.log('✅ handleSymbolSelect completed');
                              } catch (error) {
                                console.error('❌ Error in handleSymbolSelect:', error);
                              }
                            }}
                            className="symbol-suggestion-item w-full text-left px-4 py-3 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors border-b border-gray-100 dark:border-gray-700 last:border-b-0 cursor-pointer"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex-1">
                                <div className="font-medium text-gray-900 dark:text-gray-100">
                                  {suggestion.symbol}
                                </div>
                                <div className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                                  {suggestion.name}
                                </div>
                                <div className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                  {suggestion.exchange} • {suggestion.currency}
                                </div>
                              </div>
                              <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                              </svg>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                    {symbolSearchQuery.length > 0 && symbolSuggestions.length === 0 && !loadingStockDetails && (
                      <div className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        {t('portfolio.noResultsFound')}
                      </div>
                    )}
                  </>
                ) : formData.type === 'gold' ? (
                  // Gold symbol dropdown
                  <div className="relative z-50">
                    {loadingGoldTypes ? (
                      <div className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 flex items-center gap-2">
                        <svg className="animate-spin h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('portfolio.loadingGoldTypes')}</span>
                      </div>
                    ) : (
                      <select
                        value={formData.symbol}
                        onChange={async (e) => {
                          const kod = e.target.value;
                          console.log('🎯 Gold type selected:', kod);
                          
                          // Update symbol immediately
                          setFormData((prev) => ({
                            ...prev,
                            symbol: kod,
                          }));
                          
                          // Fetch gold details
                          if (kod) {
                            try {
                              const details = await getGoldDetails(kod);
                              if (details) {
                                console.log('✅ Gold details received:', details);
                                setFormData((prev) => ({
                                  ...prev,
                                  symbol: details.kod,
                                  name: details.mobilAciklama,
                                  purchasePrice: details.satisNumeric.toFixed(2),
                                  purchaseCurrency: 'TRY', // Gold is always in TRY
                                }));
                                console.log('✅ Form updated with gold details:', {
                                  symbol: details.kod,
                                  name: details.mobilAciklama,
                                  price: details.satisNumeric,
                                });
                              }
                            } catch (error) {
                              console.error('❌ Error fetching gold details:', error);
                            }
                          }
                        }}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                        style={{ 
                          maxHeight: '200px',
                          overflowY: 'auto'
                        }}
                        size={goldTypes.length > 8 ? 8 : undefined}
                        required
                      >
                        <option value="">{t('portfolio.selectGoldType')}</option>
                        {goldTypes.map((goldType) => (
                          <option key={goldType.kod} value={goldType.kod}>
                            {goldType.widgetAciklama}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                ) : formData.type === 'currency' ? (
                  // Currency symbol dropdown
                  <div className="relative">
                    {loadingCurrencyTypes ? (
                      <div className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 flex items-center gap-2">
                        <svg className="animate-spin h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('portfolio.loadingCurrencyTypes')}</span>
                      </div>
                    ) : (
                      <select
                        value={formData.symbol}
                        onChange={async (e) => {
                          const kod = e.target.value;
                          console.log('🎯 Currency type selected:', kod);
                          
                          // Update symbol immediately
                          setFormData((prev) => ({
                            ...prev,
                            symbol: kod,
                          }));
                          
                          // Fetch currency details
                          if (kod) {
                            try {
                              const details = await getCurrencyDetails(kod);
                              if (details) {
                                console.log('✅ Currency details received:', details);
                                setFormData((prev) => ({
                                  ...prev,
                                  symbol: details.kod,
                                  name: details.aciklama,
                                  purchasePrice: details.satisNumeric.toFixed(4),
                                  purchaseCurrency: 'TRY', // Currency prices are in TRY
                                }));
                                console.log('✅ Form updated with currency details:', {
                                  symbol: details.kod,
                                  name: details.aciklama,
                                  price: details.satisNumeric,
                                });
                              }
                            } catch (error) {
                              console.error('❌ Error fetching currency details:', error);
                            }
                          }
                        }}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                        style={{ 
                          maxHeight: '200px',
                          overflowY: 'auto'
                        }}
                        size={currencyTypes.length > 8 ? 8 : undefined}
                        required
                      >
                        <option value="">{t('portfolio.selectCurrencyType')}</option>
                        {currencyTypes.map((currencyType) => (
                          <option key={currencyType.kod} value={currencyType.kod}>
                            {currencyType.widgetAciklama}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                ) : formData.type === 'cash' ? (
                  // Cash symbol dropdown (USD, EUR, TRY)
                  <select
                    value={formData.symbol}
                    onChange={async (e) => {
                      const kod = e.target.value;
                      console.log('🎯 Cash currency selected:', kod);
                      
                      // Update symbol immediately
                      setFormData((prev) => ({
                        ...prev,
                        symbol: kod,
                        name: kod === 'USD' ? 'US Dollar' : kod === 'EUR' ? 'Euro' : 'Turkish Lira',
                        purchaseCurrency: 'TRY', // Cash always uses TRY as purchase currency
                      }));
                      
                      // For TRY, price is always 1.0 (base currency)
                      if (kod === 'TRY') {
                        setFormData((prev) => ({
                          ...prev,
                          symbol: 'TRY',
                          name: 'Turkish Lira',
                          purchasePrice: '1.0000',
                          purchaseCurrency: 'TRY',
                        }));
                        console.log('✅ TRY selected - price set to 1.0');
                      } else if (kod) {
                        // Fetch currency details for USD/EUR
                        // Note: Price will be in TRY (how many TRY for 1 USD/EUR)
                        try {
                          const details = await getCurrencyDetails(kod);
                          if (details) {
                            console.log('✅ Cash currency details received:', details);
                            setFormData((prev) => ({
                              ...prev,
                              symbol: details.kod,
                              name: details.aciklama,
                              purchasePrice: details.satisNumeric.toFixed(4), // Price in TRY
                              purchaseCurrency: 'TRY', // Always TRY for Cash
                            }));
                            console.log('✅ Form updated with cash currency details:', {
                              symbol: details.kod,
                              name: details.aciklama,
                              price: details.satisNumeric,
                              currency: 'TRY',
                            });
                          }
                        } catch (error) {
                          console.error('❌ Error fetching cash currency details:', error);
                        }
                      }
                    }}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    required
                  >
                    <option value="">{t('portfolio.selectCurrency')}</option>
                    <option value="USD">USD - US Dollar</option>
                    <option value="EUR">EUR - Euro</option>
                    <option value="TRY">TRY - Turkish Lira</option>
                  </select>
                ) : formData.type === 'fund' ? (
                  // Fund symbol dropdown
                  <div className="relative z-50">
                    {loadingFundList ? (
                      <div className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 flex items-center gap-2">
                        <svg className="animate-spin h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('portfolio.loadingFundList')}</span>
                      </div>
                    ) : fundListError ? (
                      <div className="w-full px-3 py-2 border border-red-300 dark:border-red-600 rounded-lg bg-red-50 dark:bg-red-900/20">
                        <p className="text-sm text-red-600 dark:text-red-400 font-medium">⚠️ {fundListError}</p>
                        <p className="text-xs text-red-500 dark:text-red-500 mt-1">
                          API: https://asset-api-three.vercel.app/api/funds
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            fundListLoadedRef.current = false;
                            setFundListError(null);
                            // Trigger useEffect by changing type and back
                            const currentType = formData.type;
                            setFormData({ ...formData, type: 'stock' });
                            setTimeout(() => {
                              setFormData({ ...formData, type: currentType });
                            }, 100);
                          }}
                          className="mt-2 text-xs text-red-600 dark:text-red-400 underline hover:text-red-800 dark:hover:text-red-300"
                        >
                          {t('portfolio.tryAgain')}
                        </button>
                      </div>
                    ) : fundList.length === 0 ? (
                      <div className="w-full px-3 py-2 border border-yellow-300 dark:border-yellow-600 rounded-lg bg-yellow-50 dark:bg-yellow-900/20">
                        <p className="text-sm text-yellow-600 dark:text-yellow-400">
                          ⚠️ {t('portfolio.fundListEmpty')}
                        </p>
                        <p className="text-xs text-yellow-500 dark:text-yellow-500 mt-1">
                          API: https://asset-api-three.vercel.app/api/funds
                        </p>
                      </div>
                    ) : (
                      <div className="relative">
                        <input
                          type="text"
                          value={fundSearchQuery}
                          onChange={(e) => {
                            setFundSearchQuery(e.target.value);
                            setShowFundSuggestions(true);
                          }}
                          onFocus={() => {
                            if (fundSuggestions.length > 0) {
                              setShowFundSuggestions(true);
                            }
                          }}
                          onBlur={() => {
                            // Delay hiding suggestions to allow click events
                            setTimeout(() => setShowFundSuggestions(false), 200);
                          }}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                          placeholder={t('portfolio.searchFundPlaceholder')}
                          required
                        />
                        {showFundSuggestions && fundSuggestions.length > 0 && (
                          <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                            {fundSuggestions.map((fund) => (
                              <div
                                key={fund.fon_kodu}
                                onMouseDown={(e) => {
                                  // Prevent onBlur from firing before onClick
                                  e.preventDefault();
                                }}
                                onClick={async () => {
                                  console.log('🎯 Fund selected:', fund.fon_kodu);
                                  setShowFundSuggestions(false);
                                  
                                  // Update symbol and name immediately
                                  setFormData((prev) => ({
                                    ...prev,
                                    symbol: fund.fon_kodu,
                                    name: fund.fon_adi,
                                    purchaseCurrency: 'TRY', // Funds are always in TRY
                                  }));
                                  
                                  // Update search query to show selected fund
                                  setFundSearchQuery(`${fund.fon_kodu} - ${fund.fon_adi}`);
                                  
                                  // Fetch fund price
                                  try {
                                    console.log('📞 Fetching fund price for:', fund.fon_kodu);
                                    const priceData = await getFundPrice(fund.fon_kodu);
                                    console.log('📦 Fund price response:', priceData);
                                    if (priceData && priceData.son_fiyat) {
                                      console.log('✅ Fund price received:', priceData);
                                      setFormData((prev) => ({
                                        ...prev,
                                        symbol: fund.fon_kodu,
                                        name: fund.fon_adi,
                                        purchasePrice: priceData.son_fiyat.toFixed(4),
                                        purchaseCurrency: 'TRY',
                                      }));
                                      console.log('✅ Form updated with fund details:', {
                                        symbol: fund.fon_kodu,
                                        name: fund.fon_adi,
                                        price: priceData.son_fiyat,
                                        tarih: priceData.tarih,
                                      });
                                    } else {
                                      console.warn('⚠️ Fund price not available or invalid format');
                                      console.warn('⚠️ Price data:', priceData);
                                    }
                                  } catch (error) {
                                    console.error('❌ Error fetching fund price:', error);
                                  }
                                }}
                                className="px-4 py-2 hover:bg-blue-50 dark:hover:bg-gray-700 cursor-pointer border-b border-gray-200 dark:border-gray-700 last:border-b-0"
                              >
                                <div className="font-medium text-gray-900 dark:text-gray-100">
                                  {fund.fon_kodu}
                                </div>
                                <div className="text-sm text-gray-600 dark:text-gray-400">
                                  {fund.fon_adi}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        {showFundSuggestions && fundSearchQuery && fundSuggestions.length === 0 && (
                          <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg p-4">
                            <div className="text-sm text-gray-500 dark:text-gray-400 text-center">
                              {t('portfolio.noFundResultsFound')}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : formData.type === 'crypto' ? (
                  // Crypto symbol dropdown
                  <div className="relative z-50">
                    {loadingCryptoList ? (
                      <div className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 flex items-center gap-2">
                        <svg className="animate-spin h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('portfolio.loadingCryptoList')}</span>
                      </div>
                    ) : cryptoListError ? (
                      <div className="w-full px-3 py-2 border border-red-300 dark:border-red-600 rounded-lg bg-red-50 dark:bg-red-900/20">
                        <p className="text-sm text-red-600 dark:text-red-400 font-medium">⚠️ {cryptoListError}</p>
                        <p className="text-xs text-red-500 dark:text-red-500 mt-1">
                          API: https://asset-api-three.vercel.app/api/crypto
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            cryptoListLoadedRef.current = false;
                            setCryptoListError(null);
                            const currentType = formData.type;
                            setFormData({ ...formData, type: 'stock' });
                            setTimeout(() => {
                              setFormData({ ...formData, type: currentType });
                            }, 100);
                          }}
                          className="mt-2 text-xs text-red-600 dark:text-red-400 underline hover:text-red-800 dark:hover:text-red-300"
                        >
                          {t('portfolio.tryAgain')}
                        </button>
                      </div>
                    ) : cryptoList.length === 0 ? (
                      <div className="w-full px-3 py-2 border border-yellow-300 dark:border-yellow-600 rounded-lg bg-yellow-50 dark:bg-yellow-900/20">
                        <p className="text-sm text-yellow-600 dark:text-yellow-400">
                          ⚠️ {t('portfolio.cryptoListEmpty')}
                        </p>
                        <p className="text-xs text-yellow-500 dark:text-yellow-500 mt-1">
                          API: https://asset-api-three.vercel.app/api/crypto
                        </p>
                      </div>
                    ) : (
                      <div className="relative">
                        <input
                          type="text"
                          value={cryptoSearchQuery}
                          onChange={(e) => {
                            setCryptoSearchQuery(e.target.value);
                            setShowCryptoSuggestions(true);
                          }}
                          onFocus={() => {
                            if (cryptoSuggestions.length > 0) {
                              setShowCryptoSuggestions(true);
                            }
                          }}
                          onBlur={() => {
                            setTimeout(() => setShowCryptoSuggestions(false), 200);
                          }}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                          placeholder={t('portfolio.searchCryptoPlaceholder')}
                          required
                        />
                        {showCryptoSuggestions && cryptoSuggestions.length > 0 && (
                          <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                            {cryptoSuggestions.map((crypto) => (
                              <div
                                key={crypto.symbol}
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={async () => {
                                  console.log('🎯 Crypto selected:', crypto.symbol);
                                  setShowCryptoSuggestions(false);
                                  setFormData((prev) => ({
                                    ...prev,
                                    symbol: crypto.symbol,
                                    name: crypto.name,
                                    purchaseCurrency: 'USD', // Always USD for crypto
                                  }));
                                  setCryptoSearchQuery(`${crypto.symbol} - ${crypto.name}`);
                                  try {
                                    const priceData = await getCryptoPrice(crypto.symbol);
                                    const lastPrice = priceData?.last_price != null
                                      ? Number(priceData.last_price)
                                      : NaN;
                                    if (!Number.isNaN(lastPrice) && lastPrice > 0) {
                                      setFormData((prev) => ({
                                        ...prev,
                                        symbol: crypto.symbol,
                                        name: crypto.name,
                                        purchasePrice: lastPrice.toFixed(8),
                                        purchaseCurrency: 'USD', // Always USD for crypto
                                      }));
                                      console.log('✅ Crypto price applied to form:', lastPrice);
                                    } else {
                                      console.warn('⚠️ Crypto price unavailable for:', crypto.symbol, priceData);
                                    }
                                  } catch (error) {
                                    console.error('❌ Error fetching crypto price:', error);
                                  }
                                }}
                                className="px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer border-b border-gray-200 dark:border-gray-700 last:border-b-0"
                              >
                                <div className="flex items-center justify-between">
                                  <div>
                                    <div className="font-medium text-gray-900 dark:text-gray-100">{crypto.symbol}</div>
                                    <div className="text-sm text-gray-500 dark:text-gray-400">{crypto.name}</div>
                                  </div>
                                  <div className="text-xs text-gray-400 dark:text-gray-500">
                                    {crypto.base_asset}/{crypto.quote_asset}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        {showCryptoSuggestions && cryptoSuggestions.length === 0 && cryptoSearchQuery && (
                          <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg p-4">
                            <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
                              {t('portfolio.noCryptoResultsFound')}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  // Other asset types
                  <input
                    type="text"
                    value={formData.symbol}
                    onChange={(e) =>
                      setFormData({ ...formData, symbol: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    placeholder="e.g., USD, GOLD"
                    required
                  />
                )}
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('portfolio.name')}
                </label>
                <input
                  type="text"
                  value={formData.name}
                  readOnly
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 cursor-not-allowed"
                />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('portfolio.quantity')}
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={formData.quantity}
                  onChange={(e) => handleQuantityChange(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  placeholder="0.00"
                  required
                />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('portfolio.purchasePriceTry')}
                  {formData.type === 'stock' && !formData.purchasePrice && formData.symbol && (
                    <span className="ml-2 text-xs text-amber-600 dark:text-amber-400">
                      ({t('portfolio.priceNotFound')})
                    </span>
                  )}
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="0.01"
                    value={formData.purchasePrice}
                    onChange={(e) =>
                      setFormData({ ...formData, purchasePrice: e.target.value })
                    }
                    className={`flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 ${
                      formData.type === 'stock' && !formData.purchasePrice && formData.symbol
                        ? 'border-amber-300 dark:border-amber-600'
                        : 'border-gray-300 dark:border-gray-600'
                    }`}
                    placeholder={formData.type === 'stock' && !formData.purchasePrice && formData.symbol ? t('portfolio.enterPriceManually') : "0.00"}
                    required
                  />
                  <select
                    value={formData.purchaseCurrency}
                    onChange={(e) =>
                      setFormData({ ...formData, purchaseCurrency: e.target.value })
                    }
                    className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    required
                  >
                    <option value="TRY">TRY</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="JPY">JPY</option>
                    <option value="CHF">CHF</option>
                  </select>
                </div>
                {formData.type === 'stock' && !formData.purchasePrice && formData.symbol && (
                  <p className="mt-1 text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    {t('portfolio.priceNotFoundWarning')}
                  </p>
                )}
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('portfolio.purchaseDate')}
                </label>
                <input
                  type="date"
                  value={formData.purchaseDate}
                  onChange={(e) =>
                    setFormData({ ...formData, purchaseDate: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  required
                />
              </div>

              <div className="flex gap-3 pt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    resetForm();
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  {t('portfolio.cancel')}
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  {t('portfolio.addAsset')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Asset Modal */}
      {showEditModal && editingAsset && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999] p-4" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto modal-content shadow-2xl" style={{ overflowX: 'visible', position: 'relative' }}>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {t('portfolio.editAssetTitle')}
              </h2>
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setEditingAsset(null);
                  resetForm();
                }}
                className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 text-2xl"
              >
                ×
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleUpdateAsset();
              }}
              className="space-y-6"
            >
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('portfolio.assetType')}
                </label>
                <select
                  value={formData.type}
                  onChange={(e) => handleAssetTypeChange(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  required
                >
                  <option value="" disabled>Varlık Tipi Seçin</option>
                  <option value="stock">{t('assetType.stock')}</option>
                  <option value="gold">{t('assetType.gold')}</option>
                  <option value="silver">{t('assetType.silver')}</option>
                  <option value="currency">{t('assetType.currency')}</option>
                  <option value="cash">{t('assetType.cash')}</option>
                  <option value="fund">{t('assetType.fund')}</option>
                  <option value="crypto">{t('assetType.crypto')}</option>
                </select>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('portfolio.symbol')}
                </label>
                {formData.type === 'gold' ? (
                  // Gold symbol dropdown
                  <div className="relative z-50">
                    {loadingGoldTypes ? (
                      <div className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 flex items-center gap-2">
                        <svg className="animate-spin h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('portfolio.loadingGoldTypes')}</span>
                      </div>
                    ) : (
                      <select
                        value={formData.symbol}
                        onChange={async (e) => {
                          const kod = e.target.value;
                          console.log('🎯 Gold type selected (edit):', kod);
                          
                          // Update symbol immediately
                          setFormData((prev) => ({
                            ...prev,
                            symbol: kod,
                          }));
                          
                          // Fetch gold details
                          if (kod) {
                            try {
                              const details = await getGoldDetails(kod);
                              if (details) {
                                console.log('✅ Gold details received (edit):', details);
                                setFormData((prev) => ({
                                  ...prev,
                                  symbol: details.kod,
                                  name: details.mobilAciklama,
                                  purchasePrice: details.satisNumeric.toFixed(2),
                                  purchaseCurrency: 'TRY', // Gold is always in TRY
                                }));
                                console.log('✅ Form updated with gold details (edit):', {
                                  symbol: details.kod,
                                  name: details.mobilAciklama,
                                  price: details.satisNumeric,
                                });
                              }
                            } catch (error) {
                              console.error('❌ Error fetching gold details (edit):', error);
                            }
                          }
                        }}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                        style={{ 
                          maxHeight: '200px',
                          overflowY: 'auto'
                        }}
                        size={goldTypes.length > 8 ? 8 : undefined}
                        required
                      >
                        <option value="">{t('portfolio.selectGoldType')}</option>
                        {goldTypes.map((goldType) => (
                          <option key={goldType.kod} value={goldType.kod}>
                            {goldType.widgetAciklama}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                ) : formData.type === 'currency' ? (
                  // Currency symbol dropdown
                  <div className="relative z-50">
                    {loadingCurrencyTypes ? (
                      <div className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 flex items-center gap-2">
                        <svg className="animate-spin h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('portfolio.loadingCurrencyTypes')}</span>
                      </div>
                    ) : (
                      <select
                        value={formData.symbol}
                        onChange={async (e) => {
                          const kod = e.target.value;
                          console.log('🎯 Currency type selected (edit):', kod);
                          
                          // Update symbol immediately
                          setFormData((prev) => ({
                            ...prev,
                            symbol: kod,
                          }));
                          
                          // Fetch currency details
                          if (kod) {
                            try {
                              const details = await getCurrencyDetails(kod);
                              if (details) {
                                console.log('✅ Currency details received (edit):', details);
                                setFormData((prev) => ({
                                  ...prev,
                                  symbol: details.kod,
                                  name: details.aciklama,
                                  purchasePrice: details.satisNumeric.toFixed(4),
                                  purchaseCurrency: 'TRY', // Currency prices are in TRY
                                }));
                                console.log('✅ Form updated with currency details (edit):', {
                                  symbol: details.kod,
                                  name: details.aciklama,
                                  price: details.satisNumeric,
                                });
                              }
                            } catch (error) {
                              console.error('❌ Error fetching currency details (edit):', error);
                            }
                          }
                        }}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                        style={{ 
                          maxHeight: '200px',
                          overflowY: 'auto'
                        }}
                        size={currencyTypes.length > 8 ? 8 : undefined}
                        required
                      >
                        <option value="">{t('portfolio.selectCurrencyType')}</option>
                        {currencyTypes.map((currencyType) => (
                          <option key={currencyType.kod} value={currencyType.kod}>
                            {currencyType.widgetAciklama}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                ) : formData.type === 'cash' ? (
                  // Cash symbol dropdown (USD, EUR, TRY)
                  <select
                    value={formData.symbol}
                    onChange={async (e) => {
                      const kod = e.target.value;
                      console.log('🎯 Cash currency selected (edit):', kod);
                      
                      // Update symbol immediately
                      setFormData((prev) => ({
                        ...prev,
                        symbol: kod,
                        name: kod === 'USD' ? 'US Dollar' : kod === 'EUR' ? 'Euro' : 'Turkish Lira',
                        purchaseCurrency: 'TRY', // Cash always uses TRY as purchase currency
                      }));
                      
                      // For TRY, price is always 1.0 (base currency)
                      if (kod === 'TRY') {
                        setFormData((prev) => ({
                          ...prev,
                          symbol: 'TRY',
                          name: 'Turkish Lira',
                          purchasePrice: '1.0000',
                          purchaseCurrency: 'TRY',
                        }));
                        console.log('✅ TRY selected (edit) - price set to 1.0');
                      } else if (kod) {
                        // Fetch currency details for USD/EUR
                        // Note: Price will be in TRY (how many TRY for 1 USD/EUR)
                        try {
                          const details = await getCurrencyDetails(kod);
                          if (details) {
                            console.log('✅ Cash currency details received (edit):', details);
                            setFormData((prev) => ({
                              ...prev,
                              symbol: details.kod,
                              name: details.aciklama,
                              purchasePrice: details.satisNumeric.toFixed(4), // Price in TRY
                              purchaseCurrency: 'TRY', // Always TRY for Cash
                            }));
                            console.log('✅ Form updated with cash currency details (edit):', {
                              symbol: details.kod,
                              name: details.aciklama,
                              price: details.satisNumeric,
                              currency: 'TRY',
                            });
                          }
                        } catch (error) {
                          console.error('❌ Error fetching cash currency details (edit):', error);
                        }
                      }
                    }}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    required
                  >
                    <option value="">{t('portfolio.selectCurrency')}</option>
                    <option value="USD">USD - US Dollar</option>
                    <option value="EUR">EUR - Euro</option>
                    <option value="TRY">TRY - Turkish Lira</option>
                  </select>
                ) : formData.type === 'fund' ? (
                  // Fund symbol dropdown
                  <div className="relative z-50">
                    {loadingFundList ? (
                      <div className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 flex items-center gap-2">
                        <svg className="animate-spin h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('portfolio.loadingFundList')}</span>
                      </div>
                    ) : fundListError ? (
                      <div className="w-full px-3 py-2 border border-red-300 dark:border-red-600 rounded-lg bg-red-50 dark:bg-red-900/20">
                        <p className="text-sm text-red-600 dark:text-red-400 font-medium">⚠️ {fundListError}</p>
                        <p className="text-xs text-red-500 dark:text-red-500 mt-1">
                          API: https://asset-api-three.vercel.app/api/funds
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            fundListLoadedRef.current = false;
                            setFundListError(null);
                            // Trigger useEffect by changing type and back
                            const currentType = formData.type;
                            setFormData({ ...formData, type: 'stock' });
                            setTimeout(() => {
                              setFormData({ ...formData, type: currentType });
                            }, 100);
                          }}
                          className="mt-2 text-xs text-red-600 dark:text-red-400 underline hover:text-red-800 dark:hover:text-red-300"
                        >
                          {t('portfolio.tryAgain')}
                        </button>
                      </div>
                    ) : fundList.length === 0 ? (
                      <div className="w-full px-3 py-2 border border-yellow-300 dark:border-yellow-600 rounded-lg bg-yellow-50 dark:bg-yellow-900/20">
                        <p className="text-sm text-yellow-600 dark:text-yellow-400">
                          ⚠️ {t('portfolio.fundListEmpty')}
                        </p>
                        <p className="text-xs text-yellow-500 dark:text-yellow-500 mt-1">
                          API: https://asset-api-three.vercel.app/api/funds
                        </p>
                      </div>
                    ) : (
                      <div className="relative">
                        <input
                          type="text"
                          value={fundSearchQuery}
                          onChange={(e) => {
                            setFundSearchQuery(e.target.value);
                            setShowFundSuggestions(true);
                          }}
                          onFocus={() => {
                            if (fundSuggestions.length > 0) {
                              setShowFundSuggestions(true);
                            }
                          }}
                          onBlur={() => {
                            // Delay hiding suggestions to allow click events
                            setTimeout(() => setShowFundSuggestions(false), 200);
                          }}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                          placeholder={t('portfolio.searchFundPlaceholder')}
                          required
                        />
                        {showFundSuggestions && fundSuggestions.length > 0 && (
                          <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                            {fundSuggestions.map((fund) => (
                              <div
                                key={fund.fon_kodu}
                                onMouseDown={(e) => {
                                  // Prevent onBlur from firing before onClick
                                  e.preventDefault();
                                }}
                                onClick={async () => {
                                  console.log('🎯 Fund selected (edit):', fund.fon_kodu);
                                  setShowFundSuggestions(false);
                                  
                                  // Update symbol and name immediately
                                  setFormData((prev) => ({
                                    ...prev,
                                    symbol: fund.fon_kodu,
                                    name: fund.fon_adi,
                                    purchaseCurrency: 'TRY', // Funds are always in TRY
                                  }));
                                  
                                  // Update search query to show selected fund
                                  setFundSearchQuery(`${fund.fon_kodu} - ${fund.fon_adi}`);
                                  
                                  // Fetch fund price
                                  try {
                                    console.log('📞 Fetching fund price for (edit):', fund.fon_kodu);
                                    const priceData = await getFundPrice(fund.fon_kodu);
                                    console.log('📦 Fund price response (edit):', priceData);
                                    if (priceData && priceData.son_fiyat) {
                                      console.log('✅ Fund price received (edit):', priceData);
                                      setFormData((prev) => ({
                                        ...prev,
                                        symbol: fund.fon_kodu,
                                        name: fund.fon_adi,
                                        purchasePrice: priceData.son_fiyat.toFixed(4),
                                        purchaseCurrency: 'TRY',
                                      }));
                                      console.log('✅ Form updated with fund details (edit):', {
                                        symbol: fund.fon_kodu,
                                        name: fund.fon_adi,
                                        price: priceData.son_fiyat,
                                        tarih: priceData.tarih,
                                      });
                                    } else {
                                      console.warn('⚠️ Fund price not available or invalid format (edit)');
                                      console.warn('⚠️ Price data:', priceData);
                                    }
                                  } catch (error) {
                                    console.error('❌ Error fetching fund price (edit):', error);
                                  }
                                }}
                                className="px-4 py-2 hover:bg-blue-50 dark:hover:bg-gray-700 cursor-pointer border-b border-gray-200 dark:border-gray-700 last:border-b-0"
                              >
                                <div className="font-medium text-gray-900 dark:text-gray-100">
                                  {fund.fon_kodu}
                                </div>
                                <div className="text-sm text-gray-600 dark:text-gray-400">
                                  {fund.fon_adi}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        {showFundSuggestions && fundSearchQuery && fundSuggestions.length === 0 && (
                          <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg p-4">
                            <div className="text-sm text-gray-500 dark:text-gray-400 text-center">
                              {t('portfolio.noFundResultsFound')}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <input
                    type="text"
                    value={formData.symbol}
                    onChange={(e) =>
                      setFormData({ ...formData, symbol: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    placeholder="e.g., AAPL, USD, GOLD"
                    required
                  />
                )}
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('portfolio.name')}
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  placeholder="e.g., Apple Inc., US Dollar"
                  required
                />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('portfolio.quantity')}
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={formData.quantity}
                  onChange={(e) => handleQuantityChange(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  placeholder="0.00"
                  required
                />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('portfolio.purchasePriceTry')}
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="0.01"
                    value={formData.purchasePrice}
                    onChange={(e) =>
                      setFormData({ ...formData, purchasePrice: e.target.value })
                    }
                    className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    placeholder="0.00"
                    required
                  />
                  <select
                    value={formData.purchaseCurrency}
                    onChange={(e) =>
                      setFormData({ ...formData, purchaseCurrency: e.target.value })
                    }
                    className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    required
                  >
                    <option value="TRY">TRY</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="JPY">JPY</option>
                    <option value="CHF">CHF</option>
                  </select>
                </div>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('portfolio.purchaseDate')}
                </label>
                <input
                  type="date"
                  value={formData.purchaseDate}
                  onChange={(e) =>
                    setFormData({ ...formData, purchaseDate: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  required
                />
              </div>

              <div className="flex gap-3 pt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setEditingAsset(null);
                    resetForm();
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  {t('portfolio.cancel')}
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  {t('portfolio.updateAsset')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && assetToDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999] p-4" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-md w-full shadow-2xl" style={{ position: 'relative' }}>
            <div className="flex items-center justify-center w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 dark:bg-red-900/30">
              <svg
                className="w-8 h-8 text-red-600 dark:text-red-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 text-center mb-2">
              {t('portfolio.deleteConfirmTitle') || 'Varlığı Sil'}
            </h2>
            <p className="text-gray-600 dark:text-gray-400 text-center mb-6">
              {t('portfolio.deleteConfirm') || 'Bu varlığı silmek istediğinizden emin misiniz?'}
            </p>
            {assetToDelete && (
              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 mb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-gray-100">
                      {assetToDelete.name}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {assetToDelete.symbol} • {getAssetTypeLabel(assetToDelete.type)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {formatCurrency(assetToDelete.currentValueInTRY, 'TRY')}
                    </p>
                    <p className={`text-sm font-medium ${
                      assetToDelete.gain >= 0 
                        ? 'text-green-600 dark:text-green-400' 
                        : 'text-red-600 dark:text-red-400'
                    }`}>
                      {assetToDelete.gain >= 0 ? '+' : ''}
                      {formatCurrency(assetToDelete.gainInTRY, 'TRY')} ({assetToDelete.gainPercent >= 0 ? '+' : ''}{assetToDelete.gainPercent.toFixed(2)}%)
                    </p>
                  </div>
                </div>
              </div>
            )}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setAssetToDelete(null);
                }}
                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors font-medium"
              >
                {t('portfolio.cancel') || 'İptal'}
              </button>
              <button
                type="button"
                onClick={confirmDeleteAsset}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
              >
                {t('portfolio.delete') || 'Sil'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
