'use client';

import Link from 'next/link';
import { useI18n } from '@/lib/i18n';

type Section = { heading: string; paragraphs: string[] };

type LegalDocumentProps = {
  title: string;
  updated: string;
  sections: Section[];
};

export function LegalDocument({ title, updated, sections }: LegalDocumentProps) {
  const { t, language } = useI18n();

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-14">
        <Link
          href="/"
          className="inline-flex text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← {t('nav.back')}
        </Link>
        <h1 className="mt-6 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          {language === 'tr' ? 'Son güncelleme' : 'Last updated'}: {updated}
        </p>
        <div className="mt-10 space-y-8">
          {sections.map(section => (
            <section key={section.heading}>
              <h2 className="text-lg font-semibold">{section.heading}</h2>
              <div className="mt-3 space-y-3 text-[15px] leading-7 text-slate-700 dark:text-slate-300">
                {section.paragraphs.map((p, i) => (
                  <p key={`${section.heading}-${i}`}>{p}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
