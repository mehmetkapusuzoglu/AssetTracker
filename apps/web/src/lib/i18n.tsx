'use client';

import { createContext, useContext, useState, useEffect } from 'react';

type Language = 'en' | 'tr';

interface Translations {
  [key: string]: {
    [key: string]: string;
  };
}

const translations: Translations = {
  en: {
    // Navigation
    'nav.dashboard': 'Dashboard',
    'nav.portfolio': 'Portfolio',
    'nav.back': 'Back',
    'nav.backToDashboard': 'Back to Dashboard',
    
    // Dashboard
    'dashboard.title': 'Dashboard',
    'dashboard.totalPortfolioValue': 'Total Portfolio Value',
    'dashboard.today': 'Today',
    'dashboard.thisWeek': 'This Week',
    'dashboard.thisMonth': 'This Month',
    'dashboard.thisYear': 'This Year',
    'dashboard.assetBreakdown': 'Asset Breakdown',
    'dashboard.assetDistribution': 'Asset Type Distribution',
    'dashboard.performance': 'Performance (7 days)',
    'dashboard.chartPlaceholder': 'Chart will be displayed here',
    'dashboard.value': 'Value',
    'dashboard.returnComparison': 'Asset Type Return Comparison (%)',
    'dashboard.aiInsights': 'AI Insights',
    'dashboard.goldOffsetsCurrency': 'Gold offsets currency volatility',
    'dashboard.goldOffsetsCurrencyDesc': 'Based on historical data over the past 6 months, gold appears to move in the opposite direction of USD in your portfolio...',
    'dashboard.confidence': 'Confidence',
    
    // Portfolio
    'portfolio.title': 'Portfolio',
    'portfolio.totalPortfolioValue': 'Total Portfolio Value',
    'portfolio.totalGainLoss': 'Total Gain/Loss',
    'portfolio.totalAssets': 'Total Assets',
    'portfolio.assets': 'Assets',
    'portfolio.asset': 'Asset',
    'portfolio.quantity': 'Quantity',
    'portfolio.purchasePrice': 'Purchase Price',
    'portfolio.purchaseCurrency': 'Purchase Currency',
    'portfolio.currentPrice': 'Current Price',
    'portfolio.currentValue': 'Current Value',
    'portfolio.gainLoss': 'Gain/Loss',
    'portfolio.actions': 'Actions',
    'portfolio.addAsset': 'Add Asset',
    'portfolio.editAsset': 'Edit Asset',
    'portfolio.deleteAsset': 'Delete Asset',
    'portfolio.addNewAsset': 'Add New Asset',
    'portfolio.editAssetTitle': 'Edit Asset',
    'portfolio.assetType': 'Asset Type',
    'portfolio.symbol': 'Symbol',
    'portfolio.name': 'Name',
    'portfolio.purchaseDate': 'Purchase Date',
    'portfolio.purchasePriceTry': 'Purchase Price',
    'portfolio.cancel': 'Cancel',
    'portfolio.updateAsset': 'Update Asset',
    'portfolio.deleteConfirm': 'Are you sure you want to delete this asset?',
    'portfolio.deleteConfirmTitle': 'Delete Asset',
    'portfolio.delete': 'Delete',
    'portfolio.totalPurchaseValueAtCurrentBuyPrice': 'Total Asset Purchase Price',
    'portfolio.searchStockPlaceholder': 'Search for stock... (e.g.: THYAO, AKBNK, GARAN)',
    'portfolio.enterPriceManually': 'Enter price manually...',
    'portfolio.priceNotFound': 'Price not found',
    'portfolio.priceNotFoundWarning': 'Automatic price could not be found for this stock. Please enter the current price manually.',
    'portfolio.noResultsFound': 'No results found. Try a different symbol.',
    'portfolio.loadingGoldTypes': 'Loading gold types...',
    'portfolio.selectGoldType': '-- Select gold type --',
    'portfolio.loadingCurrencyTypes': 'Loading currency types...',
    'portfolio.selectCurrencyType': '-- Select currency type --',
    'portfolio.selectCurrency': '-- Select currency --',
    'portfolio.loadingFundList': 'Loading fund list...',
    'portfolio.searchFundPlaceholder': 'Search by fund code or name...',
    'portfolio.noFundResultsFound': 'No results found. Try a different fund code or name.',
    'portfolio.loadingCryptoList': 'Loading crypto list...',
    'portfolio.searchCryptoPlaceholder': 'Search by crypto symbol or name...',
    'portfolio.noCryptoResultsFound': 'No results found. Try a different crypto symbol or name.',
    'portfolio.cryptoListEmpty': 'Crypto list is empty. Please check the API service.',
    'portfolio.tryAgain': 'Try again',
    'portfolio.fundListEmpty': 'Fund list is empty. Please check the API service.',
    'portfolio.silverDataNotFound': 'Silver data not found. Please check the API service.',
    'portfolio.results': 'results',
    'portfolio.searchAssets': 'Search assets... (name, symbol, type)',
    'portfolio.sortByName': 'Sort by Name',
    'portfolio.sortByGain': 'Sort by Gain %',
    'portfolio.sortByValue': 'Sort by Value',
    'portfolio.sortByType': 'Sort by Type',
    'portfolio.sortAsc': 'Ascending',
    'portfolio.sortDesc': 'Descending',
    'portfolio.found': 'found',
    'portfolio.noAssetsFound': 'No assets found',
    'portfolio.tryDifferentSearch': 'Try a different search term',
    'portfolio.noAssets': 'No assets added yet',
    'portfolio.addFirstAsset': 'Add First Asset',
    'portfolio.validationErrors': 'Please fix the form errors',
    'portfolio.assetAdded': 'Asset added successfully',
    'portfolio.assetUpdated': 'Asset updated successfully',
    'portfolio.assetDeleted': 'Asset deleted successfully',
    'portfolio.errorAddingAsset': 'Failed to add asset',
    'portfolio.errorUpdatingAsset': 'Failed to update asset',
    'portfolio.errorDeletingAsset': 'Failed to delete asset',
    
    // Asset Types
    'assetType.stock': 'Stock',
    'assetType.gold': 'Gold',
    'assetType.silver': 'Silver',
    'assetType.currency': 'Currency',
    'assetType.cash': 'Cash',
    'assetType.fund': 'Fund',
    'assetType.crypto': 'Crypto',
    
    // Common
    'common.loading': 'Loading...',
    'common.error': 'Error',
  },
  tr: {
    // Navigation
    'nav.dashboard': 'Kontrol Paneli',
    'nav.portfolio': 'Portföy',
    'nav.back': 'Geri',
    'nav.backToDashboard': 'Kontrol Paneline Dön',
    
    // Dashboard
    'dashboard.title': 'Kontrol Paneli',
    'dashboard.totalPortfolioValue': 'Toplam Portföy Değeri',
    'dashboard.today': 'Bugün',
    'dashboard.thisWeek': 'Bu Hafta',
    'dashboard.thisMonth': 'Bu Ay',
    'dashboard.thisYear': 'Bu Yıl',
    'dashboard.assetBreakdown': 'Varlık Dağılımı',
    'dashboard.assetDistribution': 'Varlık Tipi Dağılımı',
    'dashboard.performance': 'Performans (7 gün)',
    'dashboard.chartPlaceholder': 'Grafik burada gösterilecek',
    'dashboard.value': 'Değer',
    'dashboard.returnComparison': 'Varlık Tipi Getiri Karşılaştırması (%)',
    'dashboard.aiInsights': 'AI İçgörüleri',
    'dashboard.goldOffsetsCurrency': 'Altın döviz volatilitesini dengeliyor',
    'dashboard.goldOffsetsCurrencyDesc': 'Son 6 aylık geçmiş verilere göre, altın portföyünüzde USD ile ters yönde hareket ediyor gibi görünüyor...',
    'dashboard.confidence': 'Güven',
    
    // Portfolio
    'portfolio.title': 'Portföy',
    'portfolio.totalPortfolioValue': 'Toplam Portföy Değeri',
    'portfolio.totalGainLoss': 'Toplam Kar/Zarar',
    'portfolio.totalAssets': 'Toplam Varlık',
    'portfolio.assets': 'Varlıklar',
    'portfolio.asset': 'Varlık',
    'portfolio.quantity': 'Miktar',
    'portfolio.purchasePrice': 'Alış Fiyatı',
    'portfolio.purchaseCurrency': 'Alış Dövizi',
    'portfolio.currentPrice': 'Güncel Fiyat',
    'portfolio.currentValue': 'Güncel Değer',
    'portfolio.gainLoss': 'Kar/Zarar',
    'portfolio.actions': 'İşlemler',
    'portfolio.addAsset': 'Varlık Ekle',
    'portfolio.editAsset': 'Varlık Düzenle',
    'portfolio.deleteAsset': 'Varlık Sil',
    'portfolio.addNewAsset': 'Yeni Varlık Ekle',
    'portfolio.editAssetTitle': 'Varlık Düzenle',
    'portfolio.assetType': 'Varlık Tipi',
    'portfolio.symbol': 'Sembol',
    'portfolio.name': 'İsim',
    'portfolio.purchaseDate': 'Alış Tarihi',
    'portfolio.purchasePriceTry': 'Alış Fiyatı',
    'portfolio.cancel': 'İptal',
    'portfolio.updateAsset': 'Varlığı Güncelle',
    'portfolio.deleteConfirm': 'Bu varlığı silmek istediğinizden emin misiniz?',
    'portfolio.deleteConfirmTitle': 'Varlığı Sil',
    'portfolio.delete': 'Sil',
    'portfolio.totalPurchaseValueAtCurrentBuyPrice': 'Varlık Alım Toplam Fiyatı',
    'portfolio.searchStockPlaceholder': 'Hisse senedi ara... (örn: THYAO, AKBNK, GARAN)',
    'portfolio.enterPriceManually': 'Fiyatı manuel girin...',
    'portfolio.priceNotFound': 'Fiyat bulunamadı',
    'portfolio.priceNotFoundWarning': 'Bu hisse için otomatik fiyat bulunamadı. Lütfen güncel fiyatı manuel olarak girin.',
    'portfolio.noResultsFound': 'Sonuç bulunamadı. Farklı bir sembol deneyin.',
    'portfolio.loadingGoldTypes': 'Altın tipleri yükleniyor...',
    'portfolio.selectGoldType': '-- Altın tipi seçin --',
    'portfolio.loadingCurrencyTypes': 'Döviz tipleri yükleniyor...',
    'portfolio.selectCurrencyType': '-- Döviz tipi seçin --',
    'portfolio.selectCurrency': '-- Para birimi seçin --',
    'portfolio.loadingFundList': 'Fon listesi yükleniyor...',
    'portfolio.searchFundPlaceholder': 'Fon kodu veya adı ile ara...',
    'portfolio.noFundResultsFound': 'Sonuç bulunamadı. Farklı bir fon kodu veya adı deneyin.',
    'portfolio.loadingCryptoList': 'Kripto listesi yükleniyor...',
    'portfolio.searchCryptoPlaceholder': 'Kripto sembolü veya adı ile ara...',
    'portfolio.noCryptoResultsFound': 'Sonuç bulunamadı. Farklı bir kripto sembolü veya adı deneyin.',
    'portfolio.cryptoListEmpty': 'Kripto listesi boş. Lütfen API servisini kontrol edin.',
    'portfolio.tryAgain': 'Tekrar dene',
    'portfolio.fundListEmpty': 'Fon listesi boş. API servisini kontrol edin.',
    'portfolio.silverDataNotFound': 'Gümüş verisi bulunamadı. API servisini kontrol edin.',
    'portfolio.results': 'sonuç',
    'portfolio.searchAssets': 'Varlık ara... (isim, sembol, tip)',
    'portfolio.sortByName': 'İsme Göre',
    'portfolio.sortByGain': 'Kar Oranına Göre',
    'portfolio.sortByValue': 'Değere Göre',
    'portfolio.sortByType': 'Tipe Göre',
    'portfolio.sortAsc': 'Artan',
    'portfolio.sortDesc': 'Azalan',
    'portfolio.found': 'bulundu',
    'portfolio.noAssetsFound': 'Varlık bulunamadı',
    'portfolio.tryDifferentSearch': 'Farklı bir arama terimi deneyin',
    'portfolio.noAssets': 'Henüz varlık eklenmemiş',
    'portfolio.addFirstAsset': 'İlk Varlığı Ekle',
    'portfolio.validationErrors': 'Lütfen form hatalarını düzeltin',
    'portfolio.assetAdded': 'Varlık başarıyla eklendi',
    'portfolio.assetUpdated': 'Varlık başarıyla güncellendi',
    'portfolio.assetDeleted': 'Varlık başarıyla silindi',
    'portfolio.errorAddingAsset': 'Varlık eklenirken hata oluştu',
    'portfolio.errorUpdatingAsset': 'Varlık güncellenirken hata oluştu',
    'portfolio.errorDeletingAsset': 'Varlık silinirken hata oluştu',
    
    // Asset Types
    'assetType.stock': 'Hisse Senedi',
    'assetType.gold': 'Altın',
    'assetType.silver': 'Gümüş',
    'assetType.currency': 'Döviz',
    'assetType.cash': 'Nakit',
    'assetType.fund': 'Fon',
    'assetType.crypto': 'Kripto',
    
    // Common
    'common.loading': 'Yükleniyor...',
    'common.error': 'Hata',
    'common.return': 'Getiri',
  },
};

interface I18nContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  // Always start with 'en' to avoid hydration mismatch
  // Then update from localStorage in useEffect
  const [language, setLanguage] = useState<Language>('en');
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    // Load language from localStorage after mount
    if (typeof window !== 'undefined') {
      const savedLang = localStorage.getItem('language') as Language;
      if (savedLang === 'en' || savedLang === 'tr') {
        setLanguage(savedLang);
      }
    }
  }, []);

  useEffect(() => {
    // Only save to localStorage if we're on client and language has been set
    if (isClient && typeof window !== 'undefined') {
      localStorage.setItem('language', language);
    }
  }, [language, isClient]);

  const t = (key: string): string => {
    return translations[language][key] || key;
  };

  return (
    <I18nContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return context;
}
