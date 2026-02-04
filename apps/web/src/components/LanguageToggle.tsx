'use client';

import { useI18n } from '../lib/i18n';

export function LanguageToggle() {
  const { language, setLanguage } = useI18n();

  return (
    <button
      onClick={() => setLanguage(language === 'tr' ? 'en' : 'tr')}
      className="px-3 py-2 rounded-lg bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors text-sm font-medium"
      aria-label="Toggle language"
    >
      {language === 'tr' ? 'TR' : 'EN'}
    </button>
  );
}
