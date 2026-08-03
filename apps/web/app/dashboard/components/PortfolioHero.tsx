'use client';

import Link from 'next/link';
import { ResponsiveContainer, AreaChart, Area } from 'recharts';
import { useCountUp } from '../hooks/useCountUp';

interface PortfolioHeroProps {
  title: string;
  subtitle: string;
  totalValueLabel: string;
  formattedValue: string;
  numericValue: number;
  /** ISO currency for formatting the animated total (already converted) */
  currencyCode?: string;
  isPositive: boolean;
  gainLabel: string;
  insight: string;
  loading: boolean;
  sparkline: Array<{ name: string; value: number }>;
  empty: boolean;
  emptyTitle: string;
  emptyDesc: string;
  emptyCta: string;
  loadingLabel: string;
}

export function PortfolioHero({
  title,
  subtitle,
  totalValueLabel,
  formattedValue,
  numericValue,
  currencyCode = 'TRY',
  isPositive,
  gainLabel,
  insight,
  loading,
  sparkline,
  empty,
  emptyTitle,
  emptyDesc,
  emptyCta,
  loadingLabel,
}: PortfolioHeroProps) {
  const animated = useCountUp(numericValue, 1100, !loading && !empty);

  const displayValue = loading
    ? loadingLabel
    : empty
      ? formattedValue
      : new Intl.NumberFormat('tr-TR', {
          style: 'currency',
          currency: currencyCode,
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format(animated);

  return (
    <section className="relative overflow-hidden rounded-2xl mb-8 border border-sky-200/60 dark:border-slate-700">
      {/* Atmosphere */}
      <div
        className="absolute inset-0"
        style={{
          background: isPositive
            ? 'linear-gradient(135deg, #f0f9ff 0%, #fffbeb 55%, #ffffff 100%)'
            : 'linear-gradient(135deg, #fef2f2 0%, #f0f9ff 50%, #ffffff 100%)',
        }}
      />
      <div className="dark:hidden absolute -right-16 -top-20 h-64 w-64 rounded-full bg-amber-300/30 blur-3xl" />
      <div className="dark:hidden absolute -left-10 bottom-0 h-48 w-48 rounded-full bg-sky-400/25 blur-3xl" />
      <div
        className="hidden dark:block absolute inset-0"
        style={{
          background: isPositive
            ? 'linear-gradient(135deg, #0c4a6e 0%, #1e293b 45%, #78350f33 100%)'
            : 'linear-gradient(135deg, #7f1d1d55 0%, #0f172a 50%, #0c4a6e 100%)',
        }}
      />
      {/* Ambient pulse */}
      <div
        className={`absolute inset-x-0 top-0 h-1 ${
          isPositive ? 'bg-gradient-to-r from-sky-500 via-amber-400 to-sky-500' : 'bg-gradient-to-r from-rose-500 via-sky-500 to-rose-400'
        } animate-pulse-soft`}
      />

      <div className="relative p-8 md:p-10">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium tracking-wide text-sky-800/80 dark:text-sky-200/80 mb-1">
              {title}
            </p>
            <h1 className="text-2xl md:text-3xl font-semibold text-slate-900 dark:text-white mb-6">
              {subtitle}
            </h1>

            {empty && !loading ? (
              <div className="max-w-lg">
                <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">{emptyTitle}</h2>
                <p className="text-slate-600 dark:text-slate-300 mb-4 text-sm leading-relaxed">{emptyDesc}</p>
                <Link
                  href="/portfolio"
                  className="inline-flex items-center gap-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white px-4 py-2.5 text-sm font-medium transition-colors"
                >
                  {emptyCta}
                  <span aria-hidden>→</span>
                </Link>
              </div>
            ) : (
              <>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
                  {totalValueLabel}
                </p>
                <div
                  className="text-4xl md:text-6xl font-bold tracking-tight text-slate-900 dark:text-white mb-4"
                  style={{ fontFamily: 'var(--font-mono), ui-monospace, monospace' }}
                >
                  {displayValue}
                </div>
                {!loading && (
                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold ${
                        isPositive
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      <span>{isPositive ? '↗' : '↘'}</span>
                      {gainLabel}
                    </span>
                    <span className="text-sm text-slate-600 dark:text-slate-300 max-w-md">
                      {insight}
                    </span>
                  </div>
                )}
              </>
            )}
          </div>

          {!empty && sparkline.length > 1 && (
            <div className="relative w-full lg:w-72">
              <div
                className={`absolute top-0 right-0 z-10 flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold shadow-md ${
                  isPositive
                    ? 'bg-emerald-500 text-white shadow-emerald-500/30'
                    : 'bg-rose-500 text-white shadow-rose-500/30'
                }`}
                aria-label={isPositive ? 'positive' : 'negative'}
                title={isPositive ? '+' : '−'}
              >
                {isPositive ? '↗' : '↘'}
              </div>
              <div className="h-28 opacity-90 pr-2 pt-1">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={sparkline}>
                    <defs>
                      <linearGradient id="pulseFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={isPositive ? '#10b981' : '#f43f5e'} stopOpacity={0.4} />
                        <stop offset="100%" stopColor={isPositive ? '#10b981' : '#f43f5e'} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke={isPositive ? '#059669' : '#e11d48'}
                      strokeWidth={2.5}
                      fill="url(#pulseFill)"
                      isAnimationActive
                      animationDuration={1200}
                      dot={false}
                      activeDot={{
                        r: 5,
                        fill: isPositive ? '#059669' : '#e11d48',
                        stroke: '#fff',
                        strokeWidth: 2,
                      }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
