/**
 * Mobile client runtime config (public values only).
 * Never put Admin SDK keys, SMTP passwords, or bootstrap admin passwords here.
 */
export const API_PRIMARY_URL = 'https://www.assettracker.com.tr';
export const API_FALLBACK_URL = 'https://asset-tracker-sooty.vercel.app';

/** Default API origin (primary). Use getApiBaseUrl() for the active origin at runtime. */
export const API_BASE_URL = API_PRIMARY_URL;

/** Public legal pages hosted with the web app (Play / App Store disclosures). */
export const LEGAL_URLS = {
  privacy: `${API_PRIMARY_URL}/privacy_policy`,
  terms: `${API_PRIMARY_URL}/terms`,
  kvkk: `${API_PRIMARY_URL}/kvkk`,
} as const;

export const BIST_API_BASE_URL = 'https://asset-api-three.vercel.app';
export const BIST_API_KEY = '550e8400-e29b-41d4-a716-446655440000';

export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDTXcxv6PsfCXO3FEDxTNteSp9zwRHlrn0',
  authDomain: 'assettracker-ef56b.firebaseapp.com',
  projectId: 'assettracker-ef56b',
  storageBucket: 'assettracker-ef56b.appspot.com',
  messagingSenderId: '152023320402',
  appId: '152023320402:web:362e24cb5cd6a8eb1fdc8b',
};

export const STORAGE_KEYS = {
  portfolioAssets: 'portfolio_assets',
  currency: 'currency',
  theme: 'theme',
  language: 'language',
  authToken: 'auth_token',
  guestPriceRefresh: 'guest_price_refresh',
  activityLog: 'portfolio_activity_log',
  portfolioGroupByType: 'portfolio_group_by_type',
  portfolioSortBy: 'portfolio_sort_by',
  portfolioSortOrder: 'portfolio_sort_order',
  lastValuationDate: 'last_valuation_date',
  valuationReminderPrefs: 'valuation_reminder_prefs',
} as const;
